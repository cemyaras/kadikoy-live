"""Sabitlenmiş kaynak sürümleri ve altın sahne kutusu."""

W, E, S, N = 29.0215, 29.0300, 40.9885, 40.9940
OSM_SNAPSHOT = "2026-12-13T00:00:00Z"
OVERTURE_RELEASE = "2026-11-18.0"
OVERTURE_URL = (
    f"s3://overturemaps-us-west-2/release/{OVERTURE_RELEASE}"
    "/theme=buildings/type=building/*"
)
OVERPASS_MIRRORS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
GBA_REPO = "https://github.com/zhu-xlab/GlobalBuildingAtlas"
GBA_README = "https://raw.githubusercontent.com/zhu-xlab/GlobalBuildingAtlas/main/README.md"
GBA_LICENSE = "https://raw.githubusercontent.com/zhu-xlab/GlobalBuildingAtlas/main/LICENSE"

BBOX = f"{S},{W},{N},{E}"  # Overpass: güney,batı,kuzey,doğu

# ad -> Overpass seçicisi; çıktı `out tags center`
OSM_QUERIES = {
    "buildings": f'nwr["building"]({BBOX});',
    "roads": f'way["highway"]({BBOX});',
    "coast": f'way["natural"="coastline"]({BBOX});',
    "trees": f'(node["natural"="tree"]({BBOX});way["natural"="tree_row"]({BBOX}););',
    "tram": f'nwr["railway"~"^(tram|light_rail|station|tram_stop)$"]({BBOX});',
    "shops": f'nwr["shop"]({BBOX});',
}

FABDEM_VERSION = "V1-2"
FABDEM_TILE = f"N40E029_FABDEM_{FABDEM_VERSION}.tif"
FABDEM_ZIP_URL = (
    "https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/"
    f"N40E020-N50E030_FABDEM_{FABDEM_VERSION}.zip"
)
FABDEM_LICENSE = "CC BY-NC-SA 4.0"
FABDEM_CITATION = (
    "Hawker, L. ve ark. (2022), Environmental Research Letters 17, 024016, "
    "doi:10.1088/1748-9326/ac4d4f"
)
TERRAIN_CELL = 5.0  # m
TERRAIN_BUFFER = 150.0  # m, kırpma tamponu
# Rıhtım–Altıyol yükseliş profili uç noktaları (boylam, enlem); yaklaşık.
PROFILE_START = (29.0232, 40.9909)
PROFILE_END = (29.0289, 40.9924)
