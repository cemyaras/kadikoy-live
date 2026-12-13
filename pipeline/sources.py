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
