import unittest

from sensitivity import agreement, category_weights, percentile
from validate import WEIGHTS


class SensitivityTests(unittest.TestCase):
    def test_weight_perturbation_is_renormalized_by_category(self):
        high = category_weights("shooting", 1.2)
        self.assertAlmostEqual(sum(high), 1)
        self.assertAlmostEqual(high[1], high[2])
        self.assertAlmostEqual(high[1] / high[0], WEIGHTS[1] * 1.2 / WEIGHTS[0])

    def test_ties_use_midranks_and_overlap_uses_score_then_id(self):
        ordered = [(i // 2, str(i)) for i in range(12)]
        reverse = sorted((-value, pid) for value, pid in ordered)
        self.assertEqual(agreement(ordered, ordered), (1, 1, 1))
        self.assertEqual(agreement(ordered, reverse), (0, 0.8, -1))
        self.assertEqual(percentile(0, [0, 0, 1, 2]), 25)
