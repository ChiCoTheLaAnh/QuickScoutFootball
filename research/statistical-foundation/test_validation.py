import unittest

from validate import FEATURES, METHODS, checked_zip, compare_group, validate_groups


def fixture():
    rows = []
    queries = []
    size = 3
    for index in range(size):
        row = {"player_id": str(index), "role": "Forward", "minutes": "1200",
               "passes": "0", "completed": "0"}
        row.update({key[:-2]: str(index) for key in FEATURES if key.endswith("90")})
        rows.append(row)
        queries.append({
            "playerId": f"wyscout:{index}",
            "percentiles": [[100 * (index + 0.5) / size, size] if key.endswith("90") else [None, 0]
                            for key in FEATURES],
            "rankings": ["incomplete_profile"] * len(METHODS),
        })
    return rows, {"eligible": size, "complete": 0, "queries": queries, "filterChecks": 0}


class ValidationEvidenceTests(unittest.TestCase):
    def test_truncated_or_nonsequence_arrays_fail_before_comparison(self):
        for bad in ([], [1, 2, 3], "x", {"x": 1}):
            with self.subTest(bad=bad), self.assertRaises(AssertionError):
                checked_zip([1], bad)

    def test_missing_or_extra_cohorts_fail(self):
        for groups in ([], [{}] * 4):
            with self.assertRaisesRegex(AssertionError, "lengths"):
                validate_groups([], groups)

    def test_missing_queries_fail(self):
        rows, result = fixture()
        result["queries"].clear()
        result["complete"] = len(rows)
        for row in rows:
            row.update(passes="3", completed=row["npg"])
        with self.assertRaises(AssertionError):
            compare_group(rows, result, "Forward", False)

    def test_truncated_percentiles_or_methods_fail(self):
        for field in ("percentiles", "rankings"):
            with self.subTest(field=field):
                rows, result = fixture()
                result["complete"] = len(rows)
                for row in rows:
                    row.update(passes="3", completed=row["npg"])
                query = result["queries"][0]
                query["percentiles"] = [query["percentiles"][0][:] for _ in FEATURES]
                query[field].pop()
                with self.assertRaisesRegex(AssertionError, "lengths"):
                    compare_group(rows, result, "Forward", False)

    def test_truncated_neighbors_fail(self):
        rows, result = fixture()
        result["complete"] = len(rows)
        for row in rows:
            row.update(passes="3", completed=row["npg"])
        query = result["queries"][0]
        query["percentiles"] = [query["percentiles"][0][:] for _ in FEATURES]
        query["rankings"][0] = {"count": 2, "neighbors": []}
        with self.assertRaises(AssertionError):
            compare_group(rows, result, "Forward", False)
