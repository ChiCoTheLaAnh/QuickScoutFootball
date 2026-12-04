"""Independently recompute reference and similarity results from the frozen raw-count export."""
import csv
import hashlib
import json
import math
import statistics
import sys
from collections import Counter
from pathlib import Path

SOURCE = Path(".tmp/wyscout/derived/player_seasons.csv")
SNAPSHOT = Path(".tmp/statistical-foundation/wyscout.big-five.2017-18.v1.json")
FROZEN = {
    Path("research/wyscout2017/release/wyscout-salah-2017-18.v1.json"):
        "08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254",
    Path("app/dashboard/recruitment/v3/synthetic.json"):
        "d0a279644b5a7026a693360ae9507b41b49d0a18f5a2db42af168f8ebc610d46",
}
FEATURES = ("npg90", "np_shots90", "sot90", "key_passes90", "progressive90", "completion_pct", "interceptions90")
# Six equal categories; shots and shots on target share the shooting weight.
WEIGHTS = (1/6, 1/12, 1/12, 1/6, 1/6, 1/6, 1/6)
METHODS = ("category", "euclidean", "cosine")


def metrics(row):
    def per_ninety(key):
        if not row[key] or not int(row["minutes"] or 0):
            return None
        return round(90 * int(row[key]) / int(row["minutes"]), 6)

    return tuple(
        (round(100 * int(row["completed"]) / int(row["passes"]), 6) if int(row["passes"]) else None)
        if key == "completion_pct" else per_ninety(key[:-2])
        for key in FEATURES
    )


def close(left, right):
    if left is None or right is None:
        assert left is right, (left, right)
    else:
        assert math.isclose(left, right, abs_tol=1e-10, rel_tol=1e-10), (left, right)


def eligible(rows, position, wide):
    return {
        "wyscout:" + row["player_id"]: metrics(row)
        for row in rows if row["role"] == position and int(row["minutes"] or 0) >= 1200
        and (not wide or row["eligible"] == "1")
    }


def similarity(method, target, candidate, target_norm, candidate_norm):
    if method == "cosine":
        distance = 1 - math.fsum(a*b for a, b in zip(target, candidate)) / (target_norm * candidate_norm)
        terms = tuple((a / target_norm - b / candidate_norm)**2 / 2 for a, b in zip(target, candidate))
    else:
        weights = WEIGHTS if method == "category" else (1,) * len(FEATURES)
        terms = tuple(weight * (a-b)**2 for a, b, weight in zip(target, candidate, weights))
        distance = math.sqrt(math.fsum(terms))
    return distance, terms


def compare_group(rows, result, position, wide):
    population = eligible(rows, position, wide)
    assert len(population) == result["eligible"]
    complete = {pid: values for pid, values in population.items() if None not in values}
    assert len(complete) == result["complete"]
    columns = list(zip(*complete.values()))
    centers = list(map(statistics.mean, columns))
    spreads = list(map(statistics.pstdev, columns))
    standardized = {
        pid: tuple((x - mean) / sd for x, mean, sd in zip(values, centers, spreads))
        for pid, values in complete.items()
    }
    norms = {pid: math.sqrt(math.fsum(x*x for x in row)) for pid, row in standardized.items()}
    per_metric = [sorted(x for x in column if x is not None) for column in zip(*population.values())]
    seen = set()
    for query in result["queries"]:
        pid = query["playerId"]
        assert pid in population and pid not in seen
        seen.add(pid)
        for observed, raw, reference in zip(query["percentiles"], population[pid], per_metric):
            expected = None if raw is None else 100 * (
                sum(value < raw for value in reference) + 0.5 * reference.count(raw)
            ) / len(reference)
            close(observed[0], expected)
            assert observed[1] == len(reference)
        for method, observed in zip(METHODS, query["rankings"]):
            if pid not in complete:
                assert observed == "incomplete_profile"
                continue
            assert observed["count"] == len(complete) - 1
            expected = sorted(
                (distance, other, terms)
                for other, candidate in standardized.items() if other != pid
                for distance, terms in [similarity(method, standardized[pid], candidate, norms[pid], norms[other])]
            )[:10]
            assert len(observed["neighbors"]) == len(expected)
            for (observed_id, actual, contributions), (distance, other, terms) in zip(observed["neighbors"], expected):
                assert observed_id == other, (pid, method, observed_id, other)
                close(actual, distance)
                assert len(contributions) == len(FEATURES)
                for a, b in zip(contributions, terms):
                    close(a, b)
    assert seen == set(population)
    assert result["filterChecks"] == len(complete) * len(METHODS)
    return result["eligible"] * len(FEATURES), len(complete) * 10 * len(METHODS)


def compare_frozen(wide_group):
    release = json.loads(next(iter(FROZEN)).read_text())
    frozen = {f"wyscout:{row['id']}": row for row in release["profiles"]}
    target = next(query for query in wide_group["queries"] if query["playerId"] == "wyscout:120353")
    for method, ranking in zip(METHODS, target["rankings"]):
        for rank, (pid, distance, _) in enumerate(ranking["neighbors"], start=1):
            assert frozen[pid]["ranks"][method] == rank
            assert math.isclose(frozen[pid]["scores"][method], distance, abs_tol=5.1e-9)
    for query in wide_group["queries"]:
        for key, measured in zip(FEATURES, query["percentiles"]):
            score = frozen[query["playerId"]]["percentiles"][key]
            if score is not None:
                assert math.isclose(score, measured[0], abs_tol=5.1e-9)
            else:
                assert measured[0] is None


def main(path):
    for path_to_verify, expected in FROZEN.items():
        assert hashlib.sha256(path_to_verify.read_bytes()).hexdigest() == expected
    with SOURCE.open(newline="") as handle:
        rows = list(csv.DictReader(handle))
    snapshot = json.loads(SNAPSHOT.read_text())
    assert len(rows) == len(snapshot["profiles"]) == 2571
    assert len({row["player_id"] for row in rows}) == 2571
    flags = Counter()
    for raw, serialized in zip(rows, snapshot["profiles"]):
        assert serialized["playerId"] == "wyscout:" + raw["player_id"]
        assert len(serialized["stints"]) == len(set(raw["stints"].split("|")))
        for key, expected in zip(FEATURES, metrics(raw)):
            measured = serialized["metrics"][f"wyscout2017.{key}.v1"]
            close(measured.get("value"), expected)
            flags[("zero" if expected == 0 else "positive") if expected is not None else measured["reason"]] += 1
    ts = json.loads(path.read_text())
    assert len(ts["result"]) == 3
    checked = [compare_group(rows, group, position, wide) for group, (position, wide) in zip(
        ts["result"], (("Forward", False), ("Midfielder", False), ("Forward", True))
    )]
    compare_frozen(ts["result"][2])
    print(json.dumps({
        "node": ts["node"], "platform": ts["platform"], "arch": ts["arch"],
        "observations": dict(flags),
        "percentile_checks": sum(group[0] for group in checked),
        "neighbor_checks": sum(group[1] for group in checked),
        "groups": [{key: val for key, val in group.items() if key != "queries"} for group in ts["result"]],
    }, indent=2))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
