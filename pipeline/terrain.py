"""Altın sahne arazisi: FABDEM V1-2 → EPSG:32635, 5 m ızgara (terrain.bin + terrain.json).

terrain.bin: little-endian float32, satır-major; satır 0 = en güney, sütun 0 = en batı.
Hücre (i, j) merkezi değil ÖRNEK NOKTASIDIR: x = origin_x + j*cell, y = origin_y + i*cell.
Izgara, golden.py'deki sahne orijinine (kutu merkezinin UTM karşılığı) hizalıdır.
"""
import hashlib
import json
import struct
import subprocess
import urllib.parse
import zipfile
import zlib
from pathlib import Path

import numpy as np
import rasterio
from rasterio.crs import CRS as RioCRS
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform, transform_bounds
from rasterio.windows import Window, from_bounds

from .sources import (
    E, FABDEM_CITATION, FABDEM_LICENSE, FABDEM_TILE, FABDEM_VERSION, FABDEM_ZIP_URL,
    N, OSM_SNAPSHOT, PROFILE_END, PROFILE_START, S, TERRAIN_BUFFER, TERRAIN_CELL, W,
)

RAW = Path("data/raw")
OUT = Path("data/canonical/golden")
CRS = "EPSG:32635"
PAD = 60.0  # m; yumuşatma kenar etkisi için fazladan örnek
SIGMA = 12.0  # m; 30 m basamakları yumuşatan Gauss (doğrusal eğimi korur)
COAST_RAMP = 20.0  # m; kıyıdan itibaren karanın 0 m'den kaynağa geçiş mesafesi


def to_utm(lon, lat):
    x, y = transform("EPSG:4326", CRS, np.atleast_1d(lon).tolist(), np.atleast_1d(lat).tolist())
    return np.array(x), np.array(y)


def scene_origin() -> tuple[float, float]:
    x, y = to_utm((W + E) / 2, (S + N) / 2)
    return float(x[0]), float(y[0])


def grid_spec(cell: float = TERRAIN_CELL) -> dict:
    ox, oy = scene_origin()
    xs, ys = to_utm([W, E, E, W], [S, S, N, N])
    i0, i1 = np.floor((xs.min() - ox) / cell), np.ceil((xs.max() - ox) / cell)
    j0, j1 = np.floor((ys.min() - oy) / cell), np.ceil((ys.max() - oy) / cell)
    return {
        "width": int(i1 - i0) + 1, "height": int(j1 - j0) + 1, "cell_size_m": cell,
        "origin_x": float(ox + i0 * cell), "origin_y": float(oy + j0 * cell),
        "scene_origin_x": ox, "scene_origin_y": oy,
    }


def _range(url: str, start: int, end: int) -> bytes:
    cmd = ["curl", "-sSfL", "-m", "300", "-r", f"{start}-{end}", url]
    data = subprocess.run(cmd, capture_output=True, check=True).stdout
    if len(data) != end - start + 1:
        raise RuntimeError(f"Range yanıtı eksik: {len(data)} bayt")
    return data


class _RangeFile:
    """zipfile'ın merkez dizini okuması için salt-okunur, Range destekli dosya."""

    def __init__(self, url: str, size: int):
        self.url, self.size, self.pos = url, size, 0

    def seek(self, offset, whence=0):
        self.pos = (offset, self.pos + offset, self.size + offset)[whence]
        return self.pos

    def tell(self):
        return self.pos

    def read(self, n=-1):
        end = self.size if n is None or n < 0 else min(self.size, self.pos + n)
        if end <= self.pos:
            return b""
        data = _range(self.url, self.pos, end - 1)
        self.pos = end
        return data


def _remote_size(url: str) -> int:
    head = subprocess.run(["curl", "-sSfLI", "-m", "60", url], capture_output=True, check=True).stdout
    return int([l.split(":")[1] for l in head.decode().splitlines() if l.lower().startswith("content-length:")][-1])


def fetch_tile() -> Path:
    """FABDEM karosunu data/raw altına önbellekler; zip'in tamamı indirilmez."""
    path = RAW / FABDEM_TILE
    if path.exists() and path.stat().st_size > 0:
        return path
    remote = _RangeFile(FABDEM_ZIP_URL, _remote_size(FABDEM_ZIP_URL))
    with zipfile.ZipFile(remote) as archive:
        info = archive.getinfo(FABDEM_TILE)
        if info.compress_type != zipfile.ZIP_STORED:
            raise RuntimeError("Karo sıkıştırılmış; Range ile doğrudan okunamaz")
        head = _range(FABDEM_ZIP_URL, info.header_offset, info.header_offset + 29)
        name_len, extra_len = struct.unpack("<HH", head[26:30])
        start = info.header_offset + 30 + name_len + extra_len
        data = _range(FABDEM_ZIP_URL, start, start + info.file_size - 1)
    if zlib.crc32(data) != info.CRC:
        raise RuntimeError("CRC uyuşmuyor")
    RAW.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".part")
    tmp.write_bytes(data)
    tmp.replace(path)
    return path


def _gauss(values: np.ndarray, sigma_cells: float) -> np.ndarray:
    radius = int(np.ceil(3 * sigma_cells))
    k = np.exp(-0.5 * (np.arange(-radius, radius + 1) / sigma_cells) ** 2)
    k /= k.sum()
    for axis in (0, 1):
        values = np.apply_along_axis(
            lambda row: np.convolve(np.pad(row, radius, mode="edge"), k, mode="valid"), axis, values
        )
    return values


def sample_dem(tile: Path, spec: dict, pad_cells: int) -> np.ndarray:
    """Karoyu (en az TERRAIN_BUFFER tamponla kırpıp) ızgaraya bilineer örnekler. Satır 0 = güney."""
    cell = spec["cell_size_m"]
    x0, y0 = spec["origin_x"] - pad_cells * cell, spec["origin_y"] - pad_cells * cell
    w, h = spec["width"] + 2 * pad_cells, spec["height"] + 2 * pad_cells
    x1, y1 = x0 + (w - 1) * cell, y0 + (h - 1) * cell
    west, south, east, north = transform_bounds(
        CRS, "EPSG:4326", x0 - TERRAIN_BUFFER, y0 - TERRAIN_BUFFER, x1 + TERRAIN_BUFFER, y1 + TERRAIN_BUFFER
    )
    with rasterio.open(tile) as src:
        window = from_bounds(west, south, east, north, src.transform).round_offsets().round_lengths()
        window = window.intersection(Window(0, 0, src.width, src.height))
        crop, crop_tf = src.read(1, window=window).astype("float64"), src.window_transform(window)
        if src.nodata is not None:
            crop[crop == src.nodata] = 0.0  # nodata = deniz
    crop[~np.isfinite(crop)] = 0.0
    dst = np.zeros((h, w))
    # Hedef kuzey-yukarı; ızgara güneyden başladığı için sonra ters çevrilir.
    dst_tf = from_origin(x0 - cell / 2, y1 + cell / 2, cell, cell)
    reproject(
        crop, dst, src_transform=crop_tf, src_crs=RioCRS.from_epsg(4326),
        dst_transform=dst_tf, dst_crs=RioCRS.from_string(CRS), resampling=Resampling.bilinear,
    )
    return dst[::-1]


def coast_lines(elements) -> list[np.ndarray]:
    """Kıyı yollarını uç uca birleştirir (köşe normali için zincir sürekliliği gerekir)."""
    chains = []
    for el in elements:
        tags = el.get("tags", {})
        if el["type"] == "way" and tags.get("natural") == "coastline" and len(el.get("geometry", [])) > 1:
            x, y = to_utm([p["lon"] for p in el["geometry"]], [p["lat"] for p in el["geometry"]])
            chains.append(np.column_stack([x, y]))
    merged = True
    while merged and len(chains) > 1:
        merged = False
        for i, a in enumerate(chains):
            j = next((j for j, b in enumerate(chains) if j != i and np.array_equal(a[-1], b[0])), None)
            if j is not None:
                chains[i] = np.vstack([a, chains[j][1:]])
                del chains[j]
                merged = True
                break
    return chains


def coast_distance(lines, xs, ys) -> tuple[np.ndarray, np.ndarray]:
    """Her hücre için kıyıya işaretli uzaklık. OSM yönü: kara solda, deniz sağda (> 0 = kara).

    En yakın nokta köşedeyse işaret, komşu iki segment normalinin toplamından alınır;
    aksi halde dar girintilerde işaret yanlış çıkar.
    """
    gx, gy = np.meshgrid(xs, ys)
    best = np.full(gx.shape, np.inf)
    sign = np.ones(gx.shape)
    for line in lines:
        seg = np.diff(line, axis=0)
        length = np.hypot(seg[:, 0], seg[:, 1])
        unit = seg / np.where(length == 0, 1, length)[:, None]
        normal = np.column_stack([-unit[:, 1], unit[:, 0]])
        vertex = np.vstack([normal[:1], normal[:-1] + normal[1:], normal[-1:]])
        weak = np.hypot(vertex[:, 0], vertex[:, 1]) < 1e-9
        vertex[weak] = np.vstack([normal[:1], normal[:-1], normal[-1:]])[weak]
        for k in range(len(seg)):
            if length[k] == 0:
                continue
            (ax, ay), (dx, dy) = line[k], seg[k]
            t = np.clip(((gx - ax) * dx + (gy - ay) * dy) / length[k] ** 2, 0, 1)
            px, py = ax + t * dx, ay + t * dy
            dist = np.hypot(gx - px, gy - py)
            nx = np.where(t <= 0, vertex[k, 0], np.where(t >= 1, vertex[k + 1, 0], normal[k, 0]))
            ny = np.where(t <= 0, vertex[k, 1], np.where(t >= 1, vertex[k + 1, 1], normal[k, 1]))
            closer = dist < best
            best = np.where(closer, dist, best)
            sign = np.where(closer, np.where((gx - px) * nx + (gy - py) * ny >= 0, 1.0, -1.0), sign)
    return best, sign


def build_terrain(tile: Path, elements, spec: dict | None = None) -> tuple[np.ndarray, dict]:
    spec = spec or grid_spec()
    cell = spec["cell_size_m"]
    pad = int(np.ceil(PAD / cell))
    smooth = _gauss(sample_dem(tile, spec, pad), SIGMA / cell)[pad:-pad, pad:-pad]
    xs = spec["origin_x"] + np.arange(spec["width"]) * cell
    ys = spec["origin_y"] + np.arange(spec["height"]) * cell
    lines = coast_lines(elements)
    if not lines:
        raise RuntimeError("OSM kıyı çizgisi yok; deniz/kara ayrımı yapılamaz")
    dist, sign = coast_distance(lines, xs, ys)
    land = sign > 0
    blend = np.clip(dist / COAST_RAMP, 0.0, 1.0)
    z = np.where(land, np.maximum(smooth, 0.0) * blend, np.minimum(smooth, 0.0))
    z = z.astype("<f4")
    return z, {"land_fraction": float(land.mean()), "coast_lines": len(lines)}


def write_terrain(z: np.ndarray, spec: dict, extra: dict, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    raw = z.astype("<f4").tobytes()
    (out / "terrain.bin").write_bytes(raw)
    meta = {
        "format": "float32-le row-major; row 0 = south, col 0 = west; sample at origin + (col, row) * cell_size_m",
        "crs": CRS, "unit": "m", "vertical_datum": "FABDEM (EGM2008 geoid yüksekliği), deniz = 0",
        **spec, "sha256": hashlib.sha256(raw).hexdigest(),
        "min": float(z.min()), "max": float(z.max()),
        "source": {
            "name": "FABDEM", "version": FABDEM_VERSION, "tile": FABDEM_TILE,
            "url": FABDEM_ZIP_URL, "citation": FABDEM_CITATION,
            "derived_from": "Copernicus GLO-30",
        },
        "license": FABDEM_LICENSE,
        "license_note": "Arazi katmanı CC BY-NC-SA 4.0'dır; ODbL katmanlarla aynı dosyada birleştirilmez (K7).",
        "coast_reference": f"OSM natural=coastline, snapshot {OSM_SNAPSHOT} (yalnızca deniz/kara ayrımı)",
        "processing": {
            "resampling": "bilinear", "smoothing_sigma_m": SIGMA, "coast_ramp_m": COAST_RAMP,
            "crop_buffer_m": TERRAIN_BUFFER,
        },
        **extra,
    }
    (out / "terrain.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False, sort_keys=True) + "\n")
    return meta


def load_terrain(out: Path = OUT) -> tuple[np.ndarray, dict]:
    meta = json.loads((out / "terrain.json").read_text())
    z = np.fromfile(out / "terrain.bin", dtype="<f4").reshape(meta["height"], meta["width"])
    return z, meta


def sample_at(z: np.ndarray, spec: dict, x, y) -> np.ndarray:
    c = spec["cell_size_m"]
    fx = np.clip((np.asarray(x) - spec["origin_x"]) / c, 0, spec["width"] - 1.001)
    fy = np.clip((np.asarray(y) - spec["origin_y"]) / c, 0, spec["height"] - 1.001)
    j, i = fx.astype(int), fy.astype(int)
    tx, ty = fx - j, fy - i
    return ((z[i, j] * (1 - tx) + z[i, j + 1] * tx) * (1 - ty)
            + (z[i + 1, j] * (1 - tx) + z[i + 1, j + 1] * tx) * ty)


def osm_control_points() -> tuple[list[dict], str]:
    """OSM `ele` düğümleri ve `incline` yolları; mirror'lar yanıt vermezse ([], neden)."""
    from .fetch import _curl
    from .sources import BBOX, OVERPASS_MIRRORS

    query = (f'[out:json][timeout:60];(node["ele"]({BBOX});way["incline"]({BBOX}););out tags center;')
    data = urllib.parse.urlencode({"data": query}).encode()
    errors = []
    for mirror in OVERPASS_MIRRORS:
        try:
            return json.loads(_curl(mirror, 90, data))["elements"], ""
        except Exception as err:
            errors.append(f"{mirror.split('/')[2]}: {type(err).__name__}")
    return [], "Overpass mirror'larına erişilemedi (" + "; ".join(errors) + ")"


def positive_float(text: str) -> float | None:
    try:
        return float(text.split()[0].replace(",", "."))
    except (ValueError, IndexError):
        return None


def _fmt(values) -> str:
    v = np.asarray(values, dtype=float)
    return f"{v.min():.2f} / {v.max():.2f} / {v.mean():.2f}" if v.size else "—"


def write_report(z, raw, meta, elements, path: Path = Path("reports/a2-terrain-data.md")):
    c = meta["cell_size_m"]
    gy, gx = np.gradient(z.astype(float), c)
    pct = np.hypot(gx, gy) * 100
    slope = np.degrees(np.arctan(pct / 100))
    land = z > 0
    box = (meta["origin_x"], meta["origin_x"] + (meta["width"] - 1) * c,
           meta["origin_y"], meta["origin_y"] + (meta["height"] - 1) * c)
    pts = []
    for line in coast_lines(elements):
        for (ax, ay), (bx, by) in zip(line[:-1], line[1:]):
            n = max(int(np.hypot(bx - ax, by - ay) // c), 1)
            t = np.linspace(0, 1, n + 1)
            pts.append(np.column_stack([ax + t * (bx - ax), ay + t * (by - ay)]))
    pts = np.vstack(pts)
    inside = (pts[:, 0] >= box[0]) & (pts[:, 0] <= box[1]) & (pts[:, 1] >= box[2]) & (pts[:, 1] <= box[3])
    coast_z = sample_at(z, meta, pts[inside, 0], pts[inside, 1])
    coast_src = sample_at(raw, meta, pts[inside, 0], pts[inside, 1])
    ctrl, reason = osm_control_points()
    ele_rows, incline = [], []
    for el in ctrl:
        tags = el.get("tags", {})
        center = el if el["type"] == "node" else el.get("center")
        if not center:
            continue
        x, y = to_utm(center["lon"], center["lat"])
        if not (box[0] <= x[0] <= box[1] and box[2] <= y[0] <= box[3]):
            continue
        if "ele" in tags:
            ele = positive_float(tags["ele"])
            if ele is not None:
                ele_rows.append((f"{el['type']}/{el['id']}", ele, float(sample_at(z, meta, x, y)[0])))
        else:
            incline.append((f"{el['type']}/{el['id']}", tags["incline"]))
    px0, py0 = to_utm(*PROFILE_START)
    px1, py1 = to_utm(*PROFILE_END)
    t = np.linspace(0, 1, 12)
    prof = sample_at(z, meta, px0 + t * (px1 - px0), py0 + t * (py1 - py0))
    length = float(np.hypot(px1 - px0, py1 - py0)[0])
    lines = [
        "# A2 arazi verisi (FABDEM V1-2)", "",
        f"Üretim: `uv run --with-requirements pipeline/requirements.txt python -m pipeline.terrain`. "
        f"Kaynak: {FABDEM_TILE} ({FABDEM_ZIP_URL}), zip'ten HTTP Range ile çekildi. Lisans {FABDEM_LICENSE} "
        "(ODbL katmanlardan ayrı dosya, K7).", "",
        "## Çıktı", "",
        f"- `data/canonical/golden/terrain.bin` + `terrain.json`; {meta['width']}×{meta['height']} float32, "
        f"hücre {c:g} m, {meta['crs']}, birim m.",
        f"- Orijin (güneybatı örnek noktası): ({meta['origin_x']:.1f}, {meta['origin_y']:.1f}); "
        f"sahne orijini ({meta['scene_origin_x']:.3f}, {meta['scene_origin_y']:.3f}) ızgara düğümüdür.",
        f"- Yükseklik {meta['min']:.1f}…{meta['max']:.1f} m; kara oranı {meta['land_fraction']:.2f}; "
        f"sha256 `{meta['sha256'][:16]}…`.",
        f"- İşlem: {TERRAIN_BUFFER:g} m tamponlu kırpma, bilineer örnekleme, Gauss σ={SIGMA:g} m yumuşatma, "
        f"kıyıdan {COAST_RAMP:g} m içinde kara 0 m'den başlar; deniz ≤ 0 m.", "",
        "## Kıyı çizgisi", "",
        f"{int(inside.sum())} kıyı örneğinde (en küçük / en büyük / ortalama):", "",
        f"- Ham FABDEM yüksekliği: {_fmt(coast_src)} m (0 m'den sapma, ham kaynak–kıyı farkı).",
        f"- Üretilen arazi: {_fmt(coast_z)} m (hedef 0 m).", "",
        "## Eğim (kara hücreleri)", "",
        "| Birim | En küçük | En büyük | Ortalama |", "|---|---|---|---|",
        f"| derece | {slope[land].min():.2f} | {slope[land].max():.2f} | {slope[land].mean():.2f} |",
        f"| % | {pct[land].min():.2f} | {pct[land].max():.2f} | {pct[land].mean():.2f} |", "",
        "## OSM kontrol noktaları (`ele`, `incline`)", "",
    ]
    if reason:
        lines.append(f"Denetlenemedi: {reason}.")
    else:
        lines.append(f"Sahne kutusunda {len(ele_rows)} `ele` düğümü, {len(incline)} `incline` yolu bulundu.")
        if ele_rows:
            lines += ["", "| OSM | ele (m) | arazi (m) | fark (m) |", "|---|---|---|---|"]
            lines += [f"| {i} | {e:.1f} | {a:.1f} | {a - e:+.1f} |" for i, e, a in ele_rows]
        if incline:
            lines += ["", "`incline` yolları: " + ", ".join(f"{i} ({v})" for i, v in incline) +
                      " (yalnızca kaydedildi; eğimle eşleştirilmedi)."]
    lines += [
        "", "## Rıhtım–Altıyol yükseliş profili", "",
        f"Uç noktalar yaklaşık: {PROFILE_START} → {PROFILE_END} (boylam, enlem); düz hat {length:.0f} m, "
        f"toplam yükseliş {prof[-1] - prof[0]:+.1f} m, ortalama eğim %{(prof[-1] - prof[0]) / length * 100:.1f}.", "",
        "| Mesafe (m) | Yükseklik (m) |", "|---|---|",
        *[f"| {d:.0f} | {h:.1f} |" for d, h in zip(t * length, prof)], "",
        "## Bilinen sınırlamalar", "",
        "- Kaynak çözünürlüğü 30 m; örnekleme ve yumuşatma ayrıntı eklemez, kaldırım/rampa/istinat kotları yoktur.",
        "- ML bina/ağaç çıkarımı artıklar bırakabilir (yoğun binalı hücrelerde tümsek/çukur); rıhtım ve mendirek kaba kalır.",
        f"- Kıyı kotu OSM çizgisine göre {COAST_RAMP:g} m içinde 0 m'ye eritilir; orada eğim yapay olabilir.",
        "- Profil uç noktaları yaklaşık koordinatlardır; gerçek Rıhtım/Altıyol noktalarıyla doğrulanmadı.", "",
    ]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines))


def main():
    from .fetch import golden_geometry

    tile = fetch_tile()
    spec = grid_spec()
    z, extra = build_terrain(tile, golden_geometry(), spec)
    meta = write_terrain(z, spec, extra)
    print(f"terrain: {meta['width']}x{meta['height']} @ {meta['cell_size_m']} m, "
          f"{meta['min']:.1f}..{meta['max']:.1f} m, sha256 {meta['sha256'][:12]}")
    write_report(z, sample_dem(tile, spec, 0), meta, golden_geometry())


if __name__ == "__main__":
    main()
