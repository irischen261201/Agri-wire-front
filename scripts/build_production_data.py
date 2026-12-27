"""把農業部兩份年度生產資料整理成 API 載入用的 CSV。

用法：python3 scripts/build_production_data.py <原始檔.json>
原始檔是 {"ds03": [...], "ds04": [...]}，內容為官方 API 原封不動的回應列：
- ds03 農情調查：https://data.moa.gov.tw/Service/OpenData/FromM/TownCropData.aspx?year=<民國年>&crop=<作物>
- ds04 臺灣地區果品生產概況：https://data.moa.gov.tw/Service/OpenData/DataFileService.aspx?UnitId=135（取柳橙）
農業部網站只接受臺灣的網路。
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

OUT = Path(__file__).parent.parent / 'supabase' / 'data'
CROPS = {'419': 'CABBAGE', '421': 'CHN_CABBAGE', '471': 'CAULIFLOWER', '438': 'SCALLION', '604': 'ORANGE', '640': 'APPLE'}
SEASONS = {'全年', '裡作', '一期作', '二期作'}


def write(name, rows):
    with open(OUT / name, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, rows[0].keys(), lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
    print(name, len(rows))


def main(path):
    raw = json.loads(Path(path).read_text(encoding='utf-8'))
    survey, seen = [], set()
    for r in raw['ds03']:
        assert r['收量單位'] == '公斤' and r['期作'] in SEASONS, r
        assert 0 <= r['收穫面積/栽培量'] <= r['種植面積/栽培量'] and r['收量'] >= 0, r
        row = {
            'product_id': CROPS[r['作物代碼'].strip()], 'year': int(r['年度']) + 1911, 'season': r['期作'],
            'county': r['縣市'].replace('台', '臺'), 'township': r['鄉鎮'],
            'planted_ha': r['種植面積/栽培量'], 'harvested_ha': r['收穫面積/栽培量'], 'production_kg': r['收量'],
        }
        key = tuple(row.values())[:5]
        assert key not in seen, key
        seen.add(key)
        survey.append(row)

    fruit = []
    for r in raw['ds04']:
        assert r['果品類別'] == '柳橙', r
        if not r['產量_公噸']:
            continue  # 沒有種的縣市，官方留空，不補 0
        fruit.append({
            'product_id': 'ORANGE', 'year': int(r['年度']), 'county': r['地區別'],
            'planted_trees': int(r['種植株數']), 'harvested_trees': int(r['收穫株數']),
            'planted_ha': float(r['種植面積_公頃']), 'harvested_ha': float(r['收穫面積_公頃']), 'production_kg': round(float(r['產量_公噸']) * 1000),
        })

    # 各期作加起來要等於全年；水果只有全年
    total, parts = defaultdict(int), defaultdict(int)
    for r in survey:
        (total if r['season'] == '全年' else parts)[r['product_id'], r['year'], r['county'], r['township']] += r['production_kg']
    for key, kg in parts.items():
        assert abs(total[key] - kg) <= max(5, total[key] * 0.001), (key, total[key], kg)
    # 兩份資料的柳橙縣市產量要一致
    counties = defaultdict(int)
    for (product, year, county, _), kg in total.items():
        if product == 'ORANGE':
            counties[year, county] += kg
    assert {(r['year'], r['county']) for r in fruit} == set(counties)
    for r in fruit:
        assert abs(counties[r['year'], r['county']] - r['production_kg']) <= 1000, r

    OUT.mkdir(exist_ok=True)
    write('crop_survey.csv', sorted(survey, key=lambda r: tuple(r.values())[:5]))
    write('fruit_production.csv', sorted(fruit, key=lambda r: tuple(r.values())[:3]))


main(sys.argv[1])
