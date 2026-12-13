# Veri denetimi — altın sahne (29.0215–29.03 E, 40.9885–40.994 N)

Üretici: `python -m pipeline.audit`. Ham veri `data/raw/` altında (git dışı).

## OSM (Overpass)
| Katman | Adet |
|---|---|
| Bina | 1311 |
| Yol (highway) | 302 |
| Kıyı çizgisi | 3 |
| Ağaç/ağaç sırası | 8 |
| Tramvay/istasyon | 7 |
| Dükkân POI | 273 |

### Öznitelik kapsamı
| Alan | Adet | Kapsam |
|---|---|---|
| building:levels | 87 | 7% |
| height | 1 | 0% |
| kat veya yükseklik | 87 | 7% |
| roof:shape | 1 | 0% |
roof:shape dağılımı: flat=1

Yol: lanes 35 (12%), width 0 (0%) / 302.

## Overture 2026-11-18.0 bina teması
- Bina: 1329
- height: 1 (0%); num_floors: 77 (6%); roof_shape: 1 (0%)
- Kaynak: OpenStreetMap=1308, Microsoft ML Buildings=21

### OSM ↔ Overture çakışması (OSM merkez noktası Overture ayak izi içinde)
- OSM binası Overture ile eşleşen: 1301/1311 (99%)
- Overture'de OSM karşılığı olan: 1298/1329 (98%)
- Yalnızca Overture (ek ayak izi): 31

## Dükkân POI
- OSM `shop=*`: 273

## GlobalBuildingAtlas (indirilmedi)
- Repo: https://github.com/zhu-xlab/GlobalBuildingAtlas — erişim: var
- README lisans satırı: `⚠️This dataset is provided in three parts: **ODbL-licensed polygons** (`GBA.ODbLPolygon`), **CC BY-NC 4.0 polygons and LoD1 building models** (`GBA.Polygon` and `GBA.LoD1`), and **CC BY-NC 4.0 height maps** (`GBA.Height`). ⚠️Users may combine these datasets for analysis or downstream applications, but doing so **may create license implications**.`
- LICENSE başlığı: `MIT License with Commons Clause Restriction`
- Erişim: GBA.ODbLPolygon/GBA.LoD1 HuggingFace, GBA.Height mediaTUM (README). Yükseklikler CC BY-NC 4.0; poligon parçaları ODbL/CC BY-NC karışık — birleştirme lisans etkisi yaratabilir (insan onayı gerekir).

## Bilinen eksikler
- OSM kat/yükseklik kapsamı düşük (7%); kural/GBA yedeği gerekli.
- Erişim eksiği yok.
