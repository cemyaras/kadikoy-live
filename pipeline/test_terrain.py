import tempfile
import unittest
from pathlib import Path

import numpy as np

from .terrain import RAW, build_terrain, grid_spec, load_terrain, sample_at, write_terrain
from .sources import FABDEM_TILE

TILE = RAW / FABDEM_TILE
COAST_CACHE = sorted(RAW.glob("golden-geom-*.json"))


@unittest.skipUnless(TILE.exists() and COAST_CACHE, "önce python -m pipeline.terrain çalıştırın")
class TerrainTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import json

        cls.elements = json.loads(COAST_CACHE[0].read_text())["elements"]
        cls.spec = grid_spec()
        cls.z, cls.extra = build_terrain(TILE, cls.elements, cls.spec)

    def test_grid_is_aligned_to_scene_origin(self):
        s = self.spec
        for axis in ("x", "y"):
            steps = (s[f"scene_origin_{axis}"] - s[f"origin_{axis}"]) / s["cell_size_m"]
            self.assertAlmostEqual(steps, round(steps), places=6)
        self.assertEqual(self.z.shape, (s["height"], s["width"]))

    def test_sea_is_not_above_zero_and_land_starts_at_zero(self):
        self.assertLessEqual(self.z[self.z <= 0].max(), 0)
        self.assertTrue(0.05 < self.extra["land_fraction"] < 0.95)
        self.assertGreater(self.z.max(), 5)

    def test_same_input_same_output(self):
        again, _ = build_terrain(TILE, self.elements, self.spec)
        self.assertEqual(again.tobytes(), self.z.tobytes())
        with tempfile.TemporaryDirectory() as tmp:
            first = write_terrain(self.z, self.spec, self.extra, Path(tmp))
            second = write_terrain(again, self.spec, self.extra, Path(tmp))
            self.assertEqual(first, second)
            loaded, meta = load_terrain(Path(tmp))
            self.assertTrue(np.array_equal(loaded, self.z))
            x = meta["origin_x"] + 5 * 10
            y = meta["origin_y"] + 5 * 20
            self.assertAlmostEqual(float(sample_at(loaded, meta, x, y)), float(loaded[20, 10]), places=4)


if __name__ == "__main__":
    unittest.main()
