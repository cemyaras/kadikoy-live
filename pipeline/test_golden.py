import unittest

from .golden import height


class HeightTest(unittest.TestCase):
    def test_osm_precedes_estimates(self):
        tags = {"building": "yes", "height": "12,5 m", "building:levels": "4"}
        self.assertEqual(height("way/1", tags, 15)[:2], (12.5, "osm_height"))
        tags["height"] = "unknown"
        self.assertEqual(height("way/1", tags, 15)[:2], (12.8, "osm_levels"))
        tags["building:levels"] = "0"
        self.assertEqual(height("way/1", tags, 15)[:2], (15, "gba"))

    def test_rule_is_stable_per_feature_and_varies_by_type(self):
        tags = {"building": "apartments"}
        values = [height(f"way/{i}", tags) for i in range(20)]
        self.assertEqual(values, [height(f"way/{i}", tags, 0) for i in range(20)])
        self.assertGreater(len(set(values)), 1)
        garage, source, _ = height("way/1", {"building": "garage"})
        self.assertEqual(source, "rule")
        self.assertTrue(all(h > garage and src == "rule" for h, src, _ in values))
