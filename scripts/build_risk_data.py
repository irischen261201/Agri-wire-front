"""由 ETL repo（irischen261201/Agri-wire）的官方資料產生 src/data/risk.json。

用法：python scripts/build_risk_data.py <ETL repo 路徑>
- 價格：國產合計（in_domestic_total）臺北一＋臺北二加權週均價
- ratios[h]：過去資料中「h 週後週均價 ÷ 當週週均價」的 0–100 百分位
- history：最近 52 週的實際週均價，畫趨勢圖用
- forecast：未來 12 週的參考價。從最新週均價出發，逐週靠向往年同週的平均。
  2026-12-28 回測比較過沿用現價、往年同週、ETS 等方法，這個做法在 5–8 週後大致最準或接近最準。
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

HORIZONS = range(1, 13)
PRODUCTS = {"CABBAGE": "C0K390", "CHN_CABBAGE": "C0G720", "CAULIFLOWER": "C0G800", "SCALLION": "C0G800"}


def predict(y: np.ndarray) -> np.ndarray:
    """y 是週均價的對數；回傳之後 12 週。"""
    steps = len(HORIZONS)
    past = [y[len(y) - 52 * k:][:steps] for k in (1, 2) if len(y) >= 52 * k]
    weight = np.arange(1, steps + 1) / steps
    return y[-1] * (1 - weight) + np.mean(past, axis=0) * weight


def forecast(price: pd.Series) -> list[dict]:
    """每一週只用當時已有的資料重算一次，由誤差得到範圍（10–90 百分位）與平均誤差。"""
    y = np.log(price.to_numpy())
    errors = {h: [] for h in HORIZONS}
    for t in range(56, len(y)):
        guess = predict(y[:t])
        for h in HORIZONS:
            if t + h - 1 < len(y):
                errors[h].append(y[t + h - 1] - guess[h - 1])
    out = []
    for h, center in zip(HORIZONS, predict(y)):
        e = np.array(errors[h])
        low, high = np.exp(center + np.quantile(e, [0.1, 0.9]))
        out.append({"weekEnd": str((price.index[-1] + pd.Timedelta(weeks=h)).date()), "price": round(float(np.exp(center)), 1),
                    "low": round(float(low), 1), "high": round(float(high), 1),
                    "error": round(float(np.abs(np.exp(-e) - 1).mean() * 100)), "tests": len(e)})
    return out


def main(etl: Path) -> None:
    data = etl / "etl" / "data"
    silver = data / "silver" / "market_prices.csv"
    # A 組的行情目前只交到 bronze；silver 補上後自動改讀 silver
    path = silver if silver.exists() else sorted((data / "bronze" / "DS01").glob("*/market_prices.csv"))[-1]
    prices = pd.read_csv(path, parse_dates=["trade_date"])
    prices = prices[prices["in_domestic_total"].astype(str).str.lower() == "true"]
    prices["value"] = prices["avg_price"] * prices["volume_kg"]
    seed = pd.read_csv(data / "silver" / "seedling_reports.csv", encoding="utf-8-sig")
    weather = pd.read_csv(data / "silver" / "weather_daily.csv", encoding="utf-8-sig", parse_dates=["obs_date"])
    stations = pd.read_csv(data / "silver" / "weather_stations.csv", encoding="utf-8-sig").set_index("station_id")

    out = {"dataEnd": str(prices["trade_date"].max().date()), "products": {}}
    for pid, station in PRODUCTS.items():
        daily = prices[prices["product_id"] == pid].set_index("trade_date")[["value", "volume_kg"]]
        week = daily.resample("W").sum()
        price = week["value"] / week["volume_kg"]
        ratios, samples = {}, {}
        for h in HORIZONS:
            r = (price.shift(-h) / price).dropna()
            ratios[h] = [round(float(r.quantile(q / 100)), 3) for q in range(101)]
            samples[h] = len(r)

        s = seed[(seed["product_id"] == pid) & (seed["harvest_end"] >= "2026-12-21")]
        rain = weather[(weather["station_id"] == station) & (weather["obs_date"].dt.month == 11)]
        rain = rain.groupby(rain["obs_date"].dt.year)["precip_mm"].sum(min_count=1).round(1)
        out["products"][pid] = {
            "lastPrice": round(float(price.dropna().iloc[-1]), 1),
            "prev4Price": round(float(price.dropna().iloc[-5]), 1),
            "forecast": forecast(price.dropna()),
            "history": [[str(d.date()), round(float(v), 1)] for d, v in price.dropna().iloc[-52:].items()],
            "ratios": ratios,
            "samples": samples,
            "seedlings": [
                {"start": r.harvest_start, "end": r.harvest_end, "count": int(r.seedling_count),
                 "avg3yr": int(r.avg_3yr_count), "pct": float(r.comparison_pct), "light": r.warning_level}
                for r in s.itertuples()
            ],
            "rain": {"station": stations.loc[station, "station_name"], "county": stations.loc[station, "county"],
                     "november": {str(k): float(v) for k, v in rain.items()}},
        }
    target = Path(__file__).resolve().parent.parent / "src" / "data" / "risk.json"
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    # 推播後端只需要供苗增減，另存一份小檔；更新後要重新部署 supabase/functions/push
    news = {"dataEnd": out["dataEnd"],
            "products": {k: [{"start": s["start"], "pct": s["pct"]} for s in p["seedlings"]] for k, p in out["products"].items()}}
    news_file = target.parents[2] / "supabase" / "functions" / "push" / "seedlings.json"
    news_file.write_text(json.dumps(news, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    for pid, p in out["products"].items():
        print(pid, p["lastPrice"], p["prev4Price"], p["samples"][4], [p["ratios"][h][10] for h in (2, 4, 6)],
              [p["ratios"][h][90] for h in (2, 4, 6)], p["rain"], [(x["start"], x["pct"], x["light"]) for x in p["seedlings"]])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
