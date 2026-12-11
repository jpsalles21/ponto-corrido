#!/usr/bin/env python3
"""
Computes exact `fromRound` for every external Libertadores qualifier (2006-2026)
by matching each final's date against the round dates in data/serie-a/YYYY.json,
and writes data/serie-a/external-qualifiers.json.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERIE_A_DIR = os.path.join(ROOT, "data", "serie-a")

# External Libertadores qualifiers by season (Brazilian clubs qualifying via
# Copa do Brasil, Copa Libertadores, or Copa Sul-Americana from 2010 onwards).
RAW_QUALIFIERS = {
    2006: [
        {"teamId": "flamengo", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2006-07-26", "reason": "Campeão da Copa do Brasil 2006"},
        {"teamId": "internacional", "competition": "Libertadores", "stage": "libertadores", "date": "2006-08-16", "reason": "Campeão da Libertadores 2006"},
    ],
    2007: [
        {"teamId": "fluminense", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2007-06-06", "reason": "Campeão da Copa do Brasil 2007"},
    ],
    2008: [
        {"teamId": "sport", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2008-06-11", "reason": "Campeão da Copa do Brasil 2008"},
    ],
    2009: [
        {"teamId": "corinthians", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2009-07-01", "reason": "Campeão da Copa do Brasil 2009"},
    ],
    2010: [
        {"teamId": "santos", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2010-08-04", "reason": "Campeão da Copa do Brasil 2010"},
        {"teamId": "internacional", "competition": "Libertadores", "stage": "libertadores", "date": "2010-08-18", "reason": "Campeão da Libertadores 2010"},
    ],
    2011: [
        {"teamId": "vasco", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2011-06-08", "reason": "Campeão da Copa do Brasil 2011"},
        {"teamId": "santos", "competition": "Libertadores", "stage": "libertadores", "date": "2011-06-22", "reason": "Campeão da Libertadores 2011"},
    ],
    2012: [
        {"teamId": "corinthians", "competition": "Libertadores", "stage": "libertadores", "date": "2012-07-04", "reason": "Campeão da Libertadores 2012"},
        {"teamId": "palmeiras", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2012-07-11", "reason": "Campeão da Copa do Brasil 2012"},
        {"teamId": "sao-paulo", "competition": "Sul-Americana", "stage": "pre-libertadores", "date": "2012-12-12", "reason": "Campeão da Sul-Americana 2012"},
    ],
    2013: [
        {"teamId": "atletico-mg", "competition": "Libertadores", "stage": "libertadores", "date": "2013-07-24", "reason": "Campeão da Libertadores 2013"},
        {"teamId": "flamengo", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2013-11-27", "reason": "Campeão da Copa do Brasil 2013"},
    ],
    2014: [
        {"teamId": "atletico-mg", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2014-11-26", "reason": "Campeão da Copa do Brasil 2014"},
    ],
    2015: [
        {"teamId": "palmeiras", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2015-12-02", "reason": "Campeão da Copa do Brasil 2015"},
    ],
    2016: [
        {"teamId": "chapecoense", "competition": "Sul-Americana", "stage": "libertadores", "date": "2016-12-05", "reason": "Campeã da Sul-Americana 2016"},
        {"teamId": "gremio", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2016-12-07", "reason": "Campeão da Copa do Brasil 2016"},
    ],
    2017: [
        {"teamId": "cruzeiro", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2017-09-27", "reason": "Campeão da Copa do Brasil 2017"},
        {"teamId": "gremio", "competition": "Libertadores", "stage": "libertadores", "date": "2017-11-29", "reason": "Campeão da Libertadores 2017"},
    ],
    2018: [
        {"teamId": "cruzeiro", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2018-10-17", "reason": "Campeão da Copa do Brasil 2018"},
        {"teamId": "athletico-pr", "competition": "Sul-Americana", "stage": "libertadores", "date": "2018-12-12", "reason": "Campeão da Sul-Americana 2018"},
    ],
    2019: [
        {"teamId": "athletico-pr", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2019-09-18", "reason": "Campeão da Copa do Brasil 2019"},
        {"teamId": "flamengo", "competition": "Libertadores", "stage": "libertadores", "date": "2019-11-23", "reason": "Campeão da Libertadores 2019"},
    ],
    2020: [
        {"teamId": "palmeiras", "competition": "Libertadores", "stage": "libertadores", "date": "2021-01-30", "reason": "Campeão da Libertadores 2020"},
    ],
    2021: [
        {"teamId": "athletico-pr", "competition": "Sul-Americana", "stage": "libertadores", "date": "2021-11-20", "reason": "Campeão da Sul-Americana 2021"},
        {"teamId": "palmeiras", "competition": "Libertadores", "stage": "libertadores", "date": "2021-11-27", "reason": "Campeão da Libertadores 2021"},
        {"teamId": "atletico-mg", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2021-12-15", "reason": "Campeão da Copa do Brasil 2021"},
    ],
    2022: [
        {"teamId": "flamengo", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2022-10-19", "reason": "Campeão da Copa do Brasil 2022 e Libertadores 2022"},
    ],
    2023: [
        {"teamId": "sao-paulo", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2023-09-24", "reason": "Campeão da Copa do Brasil 2023"},
        {"teamId": "fluminense", "competition": "Libertadores", "stage": "libertadores", "date": "2023-11-04", "reason": "Campeão da Libertadores 2023"},
    ],
    2024: [
        {"teamId": "flamengo", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2024-11-10", "reason": "Campeão da Copa do Brasil 2024"},
        {"teamId": "botafogo", "competition": "Libertadores", "stage": "libertadores", "date": "2024-11-30", "reason": "Campeão da Libertadores 2024"},
    ],
    2025: [
        {"teamId": "flamengo", "competition": "Libertadores", "stage": "libertadores", "date": "2025-11-29", "reason": "Campeão da Libertadores 2025"},
        {"teamId": "corinthians", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2025-12-21", "reason": "Campeão da Copa do Brasil 2025"},
    ],
    2026: [
        {"teamId": "palmeiras", "competition": "Libertadores", "stage": "libertadores", "date": "2026-11-28", "reason": "Campeão da Libertadores 2026 e Copa do Brasil 2026"},
        {"teamId": "gremio", "competition": "Copa do Brasil", "stage": "libertadores", "date": "2026-12-06", "reason": "Vice-campeão da Copa do Brasil 2026"},
    ],
}

def find_from_round(season_data, target_date: str) -> int:
    # Find the first round whose median/latest match date is >= target_date
    for r in season_data["rounds"]:
        dates = sorted(m["date"] for m in r["matches"] if m.get("date"))
        if not dates:
            continue
        mid_date = dates[len(dates) // 2]
        if mid_date >= target_date:
            return r["round"]
    return season_data["totalRounds"]

def main():
    out = {}
    for year in sorted(RAW_QUALIFIERS.keys()):
        season = json.load(open(os.path.join(SERIE_A_DIR, f"{year}.json"), encoding="utf-8"))
        items = []
        for q in RAW_QUALIFIERS[year]:
            fr = find_from_round(season, q["date"])
            items.append({**q, "fromRound": fr})
            print(f"{year} {q['teamId']:14s} ({q['competition']:15s}) {q['date']} -> fromRound R{fr}")
        out[str(year)] = items

    out_path = os.path.join(SERIE_A_DIR, "external-qualifiers.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("\nSaved data/serie-a/external-qualifiers.json")

if __name__ == "__main__":
    main()
