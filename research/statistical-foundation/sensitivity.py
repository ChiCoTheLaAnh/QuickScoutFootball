"""Research-only stability experiments. The protocol is fixed in sensitivity-plan.v1.json."""
import csv
import hashlib
import json
import math
import random
import statistics
import sys
from bisect import bisect_left, bisect_right
from itertools import groupby, product
from pathlib import Path
from zipfile import ZipFile

from build_snapshot import EXPECTED_CSV_SHA256
from validate import GROUPS, SOURCE, WEIGHTS, checked_zip, metrics, transpose

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE / "sensitivity-plan.v1.json").read_text())
CATEGORIES = ("scoring", "shooting", "shooting", "creation", "progression", "passing", "defending")


def wide_members(rows):
    """Recover the origin completeness flag for the wide rule independently of minutes."""
    research = HERE.parent / "wyscout2017"
    sys.path.insert(0, str(research))
    from pipeline import LEAGUES, events

    archive = SOURCE.parents[1] / "raw/events.zip"
    source = next(item for item in json.loads((research / "sources.json").read_text())
                  if item["file"] == archive.name)
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == source["sha256"]
    candidates = {int(row["player_id"]) for row in rows if row["role"] == "Forward"
                  and int(row["minutes"] or 0) >= min(PLAN["exposure_minutes"])
                  and int(row["att_half"]) >= 100 and float(row["wide_share"]) >= 0.60}
    with ZipFile(archive) as files:
        for league in LEAGUES:
            with files.open(f"events_{league}.json") as data:
                for event in events(data):
                    if not event["positions"] and (event["eventId"] in (8, 10) or event["subEventId"] in (11, 70, 72)):
                        candidates.discard(event["playerId"])
    assert {int(row["player_id"]) for row in rows if int(row["minutes"] or 0) >= PLAN["baseline_minutes"]
            and int(row["player_id"]) in candidates} == {
        int(row["player_id"]) for row in rows if row["eligible"] == "1"
    }, "Wide rule does not reproduce the frozen membership"
    return candidates


def category_weights(category, factor):
    weights = [weight * (factor if group == category else 1) for group, weight in checked_zip(CATEGORIES, WEIGHTS)]
    total = math.fsum(weights)
    return [weight / total for weight in weights]


def distance_weights(reference, weights):
    return [weight / statistics.pvariance(column) for column, weight in checked_zip(transpose(reference.values()), weights)]


def ranking(target, candidates, coefficients):
    # Centering cancels in subtracting two z-scores from the same fitted population.
    x0, x1, x2, x3, x4, x5, x6 = candidates[target]
    w0, w1, w2, w3, w4, w5, w6 = coefficients
    return sorted(
        (w0*(a-x0)**2 + w1*(b-x1)**2 + w2*(c-x2)**2 + w3*(d-x3)**2 +
         w4*(e-x4)**2 + w5*(f-x5)**2 + w6*(g-x6)**2, pid)
        for pid, (a, b, c, d, e, f, g) in candidates.items() if pid != target
    )


def average_ranks(ordered):
    ranks = {}
    start = 0
    for _, tied in groupby(ordered, key=lambda row: row[0]):
        group = list(tied)
        midpoint = start + (len(group) + 1) / 2
        ranks.update((pid, midpoint) for _, pid in group)
        start += len(group)
    return ranks


def agreement(left, right):
    a, b = average_ranks(left), average_ranks(right)
    assert a.keys() == b.keys()
    overlap = [
        len({pid for _, pid in left[:size]} & {pid for _, pid in right[:size]}) / size
        for size in PLAN["top_k"]
    ]
    center = (len(a) + 1) / 2
    covariance = sum((a[pid] - center) * (b[pid] - center) for pid in a)
    denominator = math.sqrt(sum((rank - center)**2 for rank in a.values()) *
                            sum((rank - center)**2 for rank in b.values()))
    return (*overlap, covariance / denominator)


def evaluate(reference, variant, weights, baseline_cache):
    common = {pid: values for pid, values in reference.items() if pid in variant}
    assert len(common) > max(PLAN["top_k"])
    key = tuple(common)
    if key not in baseline_cache:
        base = distance_weights(reference, WEIGHTS)
        baseline_cache[key] = {target: ranking(target, common, base) for target in common}
    fitted = distance_weights(variant, weights)
    comparisons = [agreement(baseline_cache[key][target], ranking(target, common, fitted)) for target in common]
    assert all(len(row) == 3 for row in comparisons)
    columns = list(zip(*comparisons))
    medians = list(map(statistics.median, columns))
    return {
        "targets": len(common), "median": medians, "worst": list(map(min, columns)),
        "screen": min(medians[:2]) >= PLAN["screening_median_overlap"] and medians[2] >= PLAN["screening_median_spearman"],
    }


def percentile(value, ordered):
    return 50 * (bisect_left(ordered, value) + bisect_right(ordered, value)) / len(ordered)


def percentile_errors(population):
    rng = random.Random(PLAN["seed"])
    shuffled = list(population.values())
    rng.shuffle(shuffled)
    count = math.ceil(len(shuffled) * PLAN["holdout_fraction"])
    targets, reference = shuffled[:count], shuffled[count:]
    results = {}
    for size in PLAN["subsample_sizes"]:
        if size > len(reference):
            continue
        per_metric = []
        for target_col, reference_col in checked_zip(transpose(targets), transpose(reference)):
            available = sorted(value for value in reference_col if value is not None)
            if len(available) < size:
                break
            expected = [(value, percentile(value, available)) for value in target_col if value is not None]
            errors = []
            for _ in range(PLAN["subsample_draws"]):
                sample = sorted(rng.sample(available, size))
                errors.extend(abs(percentile(value, sample) - full) for value, full in expected)
            errors.sort()
            per_metric.append(errors[math.ceil(0.95 * len(errors)) - 1])
        if len(per_metric) == len(WEIGHTS):
            results[size] = max(per_metric)
    return {"holdout": count, "p95_worst_metric": results,
            "first_passing_size": next((n for n, error in results.items() if error <= PLAN["percentile_p95_error_points"]), None)}


def run(rows, wide):
    result = {}
    values = {int(row["player_id"]): metrics(row) for row in rows}
    for label, position, is_wide in GROUPS:
        populations = {
            threshold: {pid: values[pid] for row in rows if row["role"] == position
                        and int(row["minutes"] or 0) >= threshold
                        and (not is_wide or int(row["player_id"]) in wide)
                        for pid in [int(row["player_id"])]}
            for threshold in PLAN["exposure_minutes"]
        }
        complete = {n: {pid: v for pid, v in group.items() if None not in v} for n, group in populations.items()}
        baseline = PLAN["baseline_minutes"]
        cache = {}
        result[label] = {
            "coverage": {n: {"eligible": len(group), "complete": len(complete[n]),
                             "minimum_metric": min(sum(x is not None for x in col) for col in transpose(group.values())),
                             "complete_case_coverage": len(complete[n]) / len(group),
                             "minimum_metric_coverage": min(sum(x is not None for x in col) for col in transpose(group.values())) / len(group)}
                         for n, group in populations.items()},
            "exposure": {n: evaluate(complete[baseline], group, WEIGHTS, cache)
                         for n, group in complete.items() if n != baseline},
            "weights": {f"{category} {factor:.1f}": evaluate(complete[baseline], complete[baseline],
                                                           category_weights(category, factor), cache)
                        for category, factor in product(dict.fromkeys(CATEGORIES), PLAN["weight_factors"])},
            "percentile": percentile_errors(populations[baseline]),
        }
    return result


if __name__ == "__main__":
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == EXPECTED_CSV_SHA256
    with SOURCE.open(newline="") as handle:
        data = list(csv.DictReader(handle))
    print(json.dumps(run(data, wide_members(data)), indent=2))
