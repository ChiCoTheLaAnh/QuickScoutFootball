"""Rebuild the private V5 snapshot from the independently pinned Wyscout event pipeline."""
import argparse
import csv
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEASON = "wyscout:2017-18"
DATASET = "wyscout.big-five.2017-18.v1"
EXPECTED_CSV_SHA256 = "6e37e395927a7550d87a4933ccc6713516b4625eb778ed9cbc2182ddff71af48"
COMPETITIONS = {
    "England": (364, 181150),
    "France": (412, 181189),
    "Germany": (426, 181137),
    "Italy": (524, 181248),
    "Spain": (795, 181144),
}


def observed(value):
    return {"status": "observed", "value": value}


def missing(reason):
    return {"status": "missing", "reason": reason}


def identity(value):
    return f"wyscout:{value}"


def metric(row, key):
    if row[key] != "":
        return observed(float(row[key]))
    if key == "completion_pct":
        return missing("zero_denominator")
    if key == "npg90" and int(row["team_score_flags"]):
        return missing("unreconciled_score")
    if key == "progressive90" and row["progressive"] == "":
        return missing("missing_event_coordinates")
    if row["minutes"] == "":
        return missing("quarantined_exposure")
    if int(row["minutes"]) == 0:
        return missing("zero_exposure")
    raise ValueError(f"Unclassified missing rate {key}")


def build(source, output):
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    if digest != EXPECTED_CSV_SHA256:
        raise ValueError(f"Historical rebuild checksum mismatch: {digest}")
    registry = json.loads((HERE / "wyscout-registry.v1.json").read_text())
    metric_ids = [item["id"] for item in registry["metrics"]]
    profiles = []
    with source.open(newline="") as handle:
        for row in csv.DictReader(handle):
            stints = []
            for stint in row["stints"].split("|"):
                league, club = stint.split("/")
                competition, season = COMPETITIONS[league]
                stints.append({
                    "clubId": identity(club), "competitionId": identity(competition),
                    "competitionSeasonId": identity(season),
                })
            profiles.append({
                "playerId": identity(row["player_id"]), "seasonId": SEASON,
                "name": row["name"], "position": row["role"],
                "positionTags": ["wide-forward"] if row["eligible"] == "1" else [],
                "minutes": observed(int(row["minutes"])) if row["minutes"] else missing("quarantined_exposure"),
                "stints": stints,
                "metrics": {key: metric(row, key.split(".")[1]) for key in metric_ids},
            })
    if len(profiles) != 2571 or len({row["playerId"] for row in profiles}) != len(profiles):
        raise ValueError("Unexpected profile count or duplicate player identity")

    data = {
        "schemaVersion": 1, "datasetId": DATASET, "provider": "wyscout", "sourceDigest": digest,
        "publication": "research-only", "registry": registry,
        "seasons": [{"id": SEASON, "label": "2017/18"}],
        "competitionSeasons": [
            {"competitionId": identity(competition), "id": identity(season), "seasonId": SEASON}
            for competition, season in COMPETITIONS.values()
        ],
        "profiles": profiles,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.with_suffix(".tmp").open("w") as handle:
        json.dump(data, handle, separators=(",", ":"), allow_nan=False)
        handle.write("\n")
    output.with_suffix(".tmp").replace(output)
    print(f"{len(profiles)} profiles; {sum(len(row['stints']) for row in profiles)} club stints")
    print(f"Snapshot SHA-256: {hashlib.sha256(output.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=Path(".tmp/wyscout/derived/player_seasons.csv"))
    parser.add_argument("--output", type=Path, default=Path(".tmp/statistical-foundation/wyscout.big-five.2017-18.v1.json"))
    args = parser.parse_args()
    build(args.source, args.output)
