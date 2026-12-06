"""Compare offline engine evidence with an independent calculation and frozen release."""
import argparse
import csv
import hashlib
import json
import math
import re
import statistics
from collections import Counter
from pathlib import Path

from build_snapshot import COMPETITIONS

HERE = Path(__file__).parent
PROTOCOL = json.loads((HERE / "similarity-protocol.v1.json").read_text())
KEYS = PROTOCOL["metricKeys"]
CATEGORIES = PROTOCOL["categories"]
METRIC_IDS = [f"wyscout2017.{key}.v1" for key in KEYS]
WEIGHTS = [1 / (len(set(CATEGORIES)) * CATEGORIES.count(category)) for category in CATEGORIES]
TOL = PROTOCOL["arithmeticTolerance"]
EPS = PROTOCOL["inputRoundingBound"]
OUTPUT_EPS = PROTOCOL["publishedOutputRoundingBound"]


def verified(path, digest):
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != PROTOCOL[digest]:
        raise ValueError(f"Unexpected checksum for {path}")
    return data


def raw_value(row, key):
    if not row[key]:
        return None
    if key == "completion_pct":
        return 100 * int(row["completed"]) / int(row["passes"])
    return 90 * float(row[key[:-2]]) / int(row["minutes"])


def fit(rows):
    complete = {key: values for key, values in rows.items() if None not in values}
    columns = list(zip(*complete.values()))
    return complete, list(map(statistics.mean, columns)), list(map(statistics.pstdev, columns))


def rank(target, rows, spreads):
    candidates = []
    for candidate, values in rows.items():
        if candidate == target:
            continue
        deltas = [(a-b)/sd for a,b,sd in zip(values, rows[target], spreads)]
        terms = [weight * delta**2 for weight,delta in zip(WEIGHTS,deltas)]
        candidates.append((candidate, math.sqrt(math.fsum(terms)), terms, deltas))
    candidates.sort(key=lambda item: (item[1], int(item[0])))
    previous = None
    rank_number = None
    ranking = {}
    for index, (candidate, distance, terms, deltas) in enumerate(candidates, 1):
        if distance != previous:
            rank_number = index
        ranking[candidate] = (distance, terms, deltas, rank_number)
        previous = distance
    return ranking


def lineage(release, snapshot, csv_rows):
    registry = json.loads((HERE / "wyscout-registry.v1.json").read_text())
    assert snapshot["registry"] == registry
    assert [(row["id"], row["unit"], row["category"]) for row in registry["metrics"]] == [
        (metric_id, "percent" if key == "completion_pct" else "events/90", category)
        for metric_id, key, category in zip(METRIC_IDS, KEYS, CATEGORIES)
    ]
    assert [(metric["key"], metric["unit"], metric["dimension"]) for metric in release["metrics"]] == [
        (key, "%" if key == "completion_pct" else "per 90", group)
        for key, group in zip(KEYS, PROTOCOL["releaseDimensionGroups"])
    ]
    def wide(row):
        return (row["role"] == "Forward" and not int(row["interval_flags"])
                and int(row["minutes"] or 0) >= PROTOCOL["minimumMinutes"]
                and int(row["att_half"]) >= PROTOCOL["minimumOrigins"]
                and int(row["wide"]) / int(row["att_half"]) >= PROTOCOL["minimumWideShare"])

    raw = {row["player_id"]: row for row in csv_rows if wide(row)}
    assert set(raw) == {row["player_id"] for row in csv_rows if row["eligible"] == "1"}
    research = {row["playerId"].split(":")[1]: row for row in snapshot["profiles"]
                if "wide-forward" in row.get("positionTags", [])}
    players = {str(player["id"]): player for player in release["profiles"]}
    assert len(players) == PROTOCOL["eligible"] == len(release["profiles"])
    assert set(players) == set(raw) == set(research)
    full, published = {}, {}
    for key, player in players.items():
        row, profile = raw[key], research[key]
        assert row["name"] == profile["name"]
        assert player["name"] == re.sub(r"\\u([0-9a-fA-F]{4})", lambda match: chr(int(match[1], 16)), row["name"])
        assert profile["position"] == "Forward" and profile["seasonId"] == "wyscout:2017-18"
        assert player["minutes"] == int(row["minutes"]) == profile["minutes"]["value"]
        assert player["wideActions"] == int(row["wide"]) and player["attackingHalfActions"] == int(row["att_half"])
        assert {f"{club['league']}/{club['id']}" for club in player["clubs"]} == set(row["stints"].split("|"))
        expected_stints = {
            (f"wyscout:{club['id']}", *(f"wyscout:{value}" for value in COMPETITIONS[club["league"]]))
            for club in player["clubs"]
        }
        assert {(s["clubId"], s["competitionId"], s["competitionSeasonId"])
                for s in profile["stints"]} == expected_stints
        full[key] = [raw_value(row, metric) for metric in KEYS]
        published[key] = [player["values"][metric] for metric in KEYS]
        for metric_id, value, unrounded in zip(METRIC_IDS, published[key], full[key]):
            observation = profile["metrics"][metric_id]
            if value is None:
                assert unrounded is None and player["name"] == "R. Sterling" and metric_id == METRIC_IDS[0]
                assert observation == {"status": "missing", "reason": "unreconciled_score"}
            else:
                assert observation == {"status": "observed", "value": value}
                assert abs(value-unrounded) <= EPS + TOL
    assert [metric["n"] for metric in release["metrics"]] == [
        sum(value is not None for value in column) for column in zip(*published.values())
    ]
    return players, full, published


def validate(release, snapshot, csv_rows, ts):
    players, raw, released = lineage(release, snapshot, csv_rows)
    reference, means, spreads = fit(released)
    raw_reference, raw_means, raw_spreads = fit(raw)
    assert set(reference) == set(raw_reference) == set(ts["rows"])
    assert len(reference) == PROTOCOL["complete"]
    assert len(ts["columns"]) == len(KEYS)
    assert math.isclose(math.fsum(WEIGHTS), 1, abs_tol=TOL, rel_tol=TOL)

    maxima, failures = Counter(), Counter()
    def check(name, actual, expected, bound=None):
        error = abs(actual - expected)
        maxima[name] = max(maxima[name], error)
        passes = (math.isclose(actual, expected, abs_tol=TOL, rel_tol=TOL)
                  if bound is None else error <= bound)
        if not passes:
            failures[name] += 1

    for mean, sd, raw_mean, raw_sd, column in zip(means, spreads, raw_means, raw_spreads, ts["columns"]):
        check("python_ts_mean", mean, column["center"])
        check("python_ts_sd", sd, column["spread"])
        check("release_raw_mean", mean, raw_mean, EPS+TOL)
        check("release_raw_sd", sd, raw_sd, EPS+TOL)

    changes, moved_targets, top5, top10, near, ties = [], 0, 0, 0, 0, 0
    raw_serialization_exceedances = Counter()
    salah = str(release["targetId"])
    for target in reference:
        public_rank = rank(target,reference,spreads)
        raw_rank = rank(target,raw_reference,raw_spreads)
        ts_rows = ts["rows"][target]
        assert len(ts_rows) == len(public_rank)
        if list(public_rank) != [entry["playerId"] for entry in ts_rows]:
            failures["python_ts_order"] += 1
        ts_rank = {entry["playerId"]: entry for entry in ts_rows}
        assert set(ts_rank) == set(public_rank)
        moved = [candidate for candidate in public_rank if public_rank[candidate][3] != raw_rank[candidate][3]]
        moved_targets += bool(moved)
        changes.extend([target,candidate,raw_rank[candidate][3],public_rank[candidate][3]] for candidate in moved)
        top5 += set(list(public_rank)[:5]) != set(list(raw_rank)[:5])
        top10 += set(list(public_rank)[:10]) != set(list(raw_rank)[:10])
        intervals = {}
        for candidate, (distance, terms, deltas, rank_number) in public_rank.items():
            record = ts_rank[candidate]
            check("python_ts_distance", distance, record["distance"])
            if record["rank"] != rank_number:
                failures["python_ts_rank"] += 1
            assert len(record["features"]) == len(KEYS)
            for index, feature in enumerate(record["features"]):
                assert feature["metricId"] == METRIC_IDS[index]
                check("python_ts_contribution", terms[index], feature["contribution"])
                check("python_ts_delta", deltas[index], feature["standardizedDelta"])
            raw_distance, raw_terms, raw_deltas, _ = raw_rank[candidate]
            # Centering is an orthogonal projection, so population SD changes by at most EPS.
            delta_bounds = [(2*EPS + abs(delta)*EPS)/(sd-EPS) for delta,sd in zip(raw_deltas,raw_spreads)]
            distance_bound = math.sqrt(math.fsum(w*b*b for w,b in zip(WEIGHTS,delta_bounds)))
            intervals[candidate] = distance_bound
            check("release_raw_distance", distance, raw_distance, distance_bound+TOL)
            for weight, bound, raw_delta, term, raw_term in zip(WEIGHTS,delta_bounds,raw_deltas,terms,raw_terms):
                check("release_raw_contribution", term, raw_term, weight*bound*(2*abs(raw_delta)+bound)+TOL)
            if target == salah:
                frozen = players[candidate]
                frozen_distance = frozen["scores"]["category"]
                check("release_frozen_distance", distance, frozen_distance, OUTPUT_EPS+TOL)
                check("raw_frozen_distance", raw_distance, frozen_distance, distance_bound+OUTPUT_EPS+TOL)
                raw_serialization_exceedances["distance"] += abs(raw_distance-frozen_distance) > OUTPUT_EPS+TOL
                if rank_number != frozen["ranks"]["category"]:
                    failures["release_frozen_rank"] += 1
                if raw_rank[candidate][3] != frozen["ranks"]["category"]:
                    failures["raw_frozen_rank"] += 1
                for index,key in enumerate(KEYS):
                    frozen_term = frozen["squaredContributions"][key]
                    bound, raw_delta = delta_bounds[index], raw_deltas[index]
                    input_bound = WEIGHTS[index]*bound*(2*abs(raw_delta)+bound)
                    check("release_frozen_contribution", terms[index], frozen_term, OUTPUT_EPS+TOL)
                    check("raw_frozen_contribution", raw_terms[index], frozen_term, input_bound+OUTPUT_EPS+TOL)
                    raw_serialization_exceedances["contribution"] += abs(raw_terms[index]-frozen_term) > OUTPUT_EPS+TOL
        for a,b in zip(raw_rank,list(raw_rank)[1:]):
            gap = raw_rank[b][0] - raw_rank[a][0]
            near += gap <= intervals[a] + intervals[b]
            ties += gap == 0
    return {
        "eligible":len(players), "targets":len(reference), "directedPairs":len(reference)*(len(reference)-1),
        "coverage":len(reference)/len(players), "weights":dict(zip(KEYS,WEIGHTS)),
        "referenceFit":dict(zip(KEYS,zip(means,spreads))), "maxAbsoluteErrors":maxima,
        "failures":failures, "unroundedAgainstSerializationOnly":raw_serialization_exceedances, "changedRanks":changes, "movedTargets":moved_targets,
        "top5Changes":top5, "top10Changes":top10, "nearAdjacentPairs":near, "exactAdjacentTies":ties,
        "typescriptChecks":{key:value for key,value in ts.items() if key not in {"rows","columns"}},
    }


def main():
    if not __debug__:
        raise RuntimeError("Validation requires assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot")
    parser.add_argument("csv")
    parser.add_argument("typescript")
    args = parser.parse_args()
    release = json.loads(verified("research/wyscout2017/release/wyscout-salah-2017-18.v1.json","releaseSha256"))
    verified("app/dashboard/recruitment/v3/synthetic.json","syntheticSha256")
    snapshot = json.loads(verified(args.snapshot,"snapshotSha256"))
    csv_rows = list(csv.DictReader(verified(args.csv,"csvSha256").decode().splitlines()))
    result = validate(release,snapshot,csv_rows,json.loads(Path(args.typescript).read_text()))
    print(json.dumps(result,indent=2,sort_keys=True))
    return bool(result["failures"] or result["changedRanks"])


if __name__ == "__main__":
    raise SystemExit(main())
