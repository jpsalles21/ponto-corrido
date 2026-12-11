#!/usr/bin/env python3
"""
Enriches data/serie-a/*.json and data/serie-b/*.json with official yellow and
red card counts per match (homeYellow, awayYellow, homeRed, awayRed) from:
  - /tmp/brasileirao-cartoes.csv + /tmp/brasileirao-full.csv (Serie A 2014-2024)
  - /tmp/brasileirao-2025.json (Serie A 2025)
  - /tmp/br_raw/Serie_A_2026.json & Serie_B_2013..2026.json (BF dataset)
"""
import csv
import json
import os
import re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")

CSV_NAME_TO_ID = {
    "America-MG": "america-mg", "America-RN": "america-rn", "Athletico-PR": "athletico-pr",
    "Atletico-GO": "atletico-go", "Atletico-MG": "atletico-mg", "Avai": "avai",
    "Bahia": "bahia", "Barueri": "barueri", "Botafogo-RJ": "botafogo",
    "Bragantino": "bragantino", "CSA": "csa", "Ceara": "ceara",
    "Chapecoense": "chapecoense", "Corinthians": "corinthians", "Coritiba": "coritiba",
    "Criciuma": "criciuma", "Cruzeiro": "cruzeiro", "Cuiaba": "cuiaba",
    "Figueirense": "figueirense", "Flamengo": "flamengo", "Fluminense": "fluminense",
    "Fortaleza": "fortaleza", "Goias": "goias", "Gremio": "gremio",
    "Gremio Prudente": "gremio-prudente", "Guarani": "guarani", "Internacional": "internacional",
    "Ipatinga": "ipatinga", "Joinville": "joinville", "Juventude": "juventude",
    "Mirassol": "mirassol", "Nautico": "nautico", "Palmeiras": "palmeiras",
    "Parana": "parana", "Ponte Preta": "ponte-preta", "Portuguesa": "portuguesa",
    "Santa Cruz": "santa-cruz", "Santo Andre": "santo-andre", "Santos": "santos",
    "Sao Caetano": "sao-caetano", "Sao Paulo": "sao-paulo", "Sport": "sport",
    "Vasco": "vasco", "Vitoria": "vitoria",
    # 2025 JSON
    "Atlético-MG": "atletico-mg", "Botafogo": "botafogo", "Ceará SC": "ceara",
    "EC Vitória": "vitoria", "Grêmio": "gremio", "Sport Recife": "sport",
    "São Paulo": "sao-paulo", "Vasco da Gama": "vasco",
}

def norm_str(s: str) -> str:
    s = s.lower()
    for a, b in [("á","a"),("à","a"),("ã","a"),("â","a"),("é","e"),("ê","e"),("í","i"),("ó","o"),("ô","o"),("õ","o"),("ú","u"),("ç","c")]:
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]", "", s)


def enrich_serie_a_2014_2024():
    # Map partida_id -> (season, round, home_id, away_id)
    match_info = {}
    with open("/tmp/brasileirao-full.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            day, month, year = [int(x) for x in row["data"].split("/")]
            season = 2020 if (year == 2021 and month <= 2) else year
            if season < 2006:
                continue
            match_info[row["ID"]] = (
                season,
                int(row["rodata"]),
                CSV_NAME_TO_ID[row["mandante"]],
                CSV_NAME_TO_ID[row["visitante"]],
            )

    # Aggregate cards by (season, round, home_id, away_id)
    cards_by_key = defaultdict(lambda: [0, 0, 0, 0])  # hy, ay, hr, ar
    with open("/tmp/brasileirao-cartoes.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            pid = row["partida_id"]
            if pid not in match_info:
                continue
            season, r_num, home_id, away_id = match_info[pid]
            club_id = CSV_NAME_TO_ID.get(row["clube"])
            if not club_id:
                continue
            is_yellow = row["cartao"].strip().lower().startswith("amarel")
            is_red = row["cartao"].strip().lower().startswith("vermelh")
            key = (season, r_num, home_id, away_id)
            if club_id == home_id:
                if is_yellow: cards_by_key[key][0] += 1
                elif is_red: cards_by_key[key][2] += 1
            elif club_id == away_id:
                if is_yellow: cards_by_key[key][1] += 1
                elif is_red: cards_by_key[key][3] += 1

    updated_seasons = 0
    for year in range(2006, 2025):
        path = os.path.join(DATA_DIR, "serie-a", f"{year}.json")
        d = json.load(open(path, encoding="utf-8"))
        matched = 0
        for r in d["rounds"]:
            for m in r["matches"]:
                key = (year, r["round"], m["home"], m["away"])
                if key in cards_by_key:
                    hy, ay, hr, ar = cards_by_key[key]
                    m["homeYellow"] = hy
                    m["awayYellow"] = ay
                    m["homeRed"] = hr
                    m["awayRed"] = ar
                    matched += 1
        if matched > 0:
            with open(path, "w", encoding="utf-8") as f:
                json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
            updated_seasons += 1
    print(f"Serie A 2006-2024: enriched {updated_seasons} seasons with cards.")


def enrich_serie_a_2025():
    raw = json.load(open("/tmp/brasileirao-2025.json", encoding="utf-8"))
    cards_map = {}
    for r_str, matches in raw.items():
        r_num = int(r_str)
        for m in matches:
            h = CSV_NAME_TO_ID[m["clubs"]["home"]]
            a = CSV_NAME_TO_ID[m["clubs"]["away"]]
            c = m.get("cards", {})
            hy = len(c.get("home", {}).get("yellow", []))
            hr = len(c.get("home", {}).get("red", []))
            ay = len(c.get("away", {}).get("yellow", []))
            ar = len(c.get("away", {}).get("red", []))
            cards_map[(r_num, h, a)] = (hy, ay, hr, ar)

    path = os.path.join(DATA_DIR, "serie-a", "2025.json")
    d = json.load(open(path, encoding="utf-8"))
    count = 0
    for r in d["rounds"]:
        for m in r["matches"]:
            key = (r["round"], m["home"], m["away"])
            if key in cards_map:
                hy, ay, hr, ar = cards_map[key]
                m["homeYellow"] = hy
                m["awayYellow"] = ay
                m["homeRed"] = hr
                m["awayRed"] = ar
                count += 1
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Serie A 2025: enriched {count} matches with cards.")


def count_bf_cards(card_list, home_raw: str, away_raw: str):
    # Match club suffix like "Fluminense/RJ" or club name stem inside card entry
    h_base = home_raw.split("/")[0].strip()
    a_base = away_raw.split("/")[0].strip()
    h_uf = home_raw.split("/")[1].strip() if "/" in home_raw else ""
    a_uf = away_raw.split("/")[1].strip() if "/" in away_raw else ""

    h_key = norm_str(h_base)
    a_key = norm_str(a_base)
    h_full = norm_str(h_base + h_uf)
    a_full = norm_str(a_base + a_uf)

    hc, ac = 0, 0
    for entry in card_list or []:
        n = norm_str(str(entry))
        if h_full and h_full in n:
            hc += 1
        elif a_full and a_full in n:
            ac += 1
        elif h_key and h_key in n and not (a_key and a_key in n):
            hc += 1
        elif a_key and a_key in n and not (h_key and h_key in n):
            ac += 1
    return hc, ac


def enrich_bf_seasons():
    # Import BF_NAME_TO_ID from build-all-data.py
    import importlib.util
    spec = importlib.util.spec_from_file_location("bdata", os.path.join(ROOT, "scripts", "build-all-data.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    bf_map = mod.BF_NAME_TO_ID

    targets = [("serie-a", 2026, "/tmp/br_raw/Serie_A_2026.json")] + [
        ("serie-b", y, f"/tmp/br_raw/Serie_B_{y}.json") for y in range(2013, 2027)
    ]

    for comp, year, raw_path in targets:
        raw = json.load(open(raw_path, encoding="utf-8"))
        cards_by_key = {}
        for k, g in raw.items():
            num = int(k)
            if num > 380:
                continue
            r_num = (num - 1) // 10 + 1
            h_raw = g["Home"].strip()
            a_raw = g["Away"].strip()
            h_id = bf_map[h_raw]
            a_id = bf_map[a_raw]
            hy, ay = count_bf_cards(g.get("Yellow cards", []), h_raw, a_raw)
            hr, ar = count_bf_cards(g.get("Red cards", []), h_raw, a_raw)
            cards_by_key[(r_num, h_id, a_id)] = (hy, ay, hr, ar)

        dest = os.path.join(DATA_DIR, comp, f"{year}.json")
        d = json.load(open(dest, encoding="utf-8"))
        cnt = 0
        for r in d["rounds"]:
            for m in r["matches"]:
                key = (r["round"], m["home"], m["away"])
                if key in cards_by_key:
                    hy, ay, hr, ar = cards_by_key[key]
                    m["homeYellow"] = hy
                    m["awayYellow"] = ay
                    m["homeRed"] = hr
                    m["awayRed"] = ar
                    cnt += 1
        with open(dest, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
        print(f"{comp} {year}: enriched {cnt} matches with cards.")


if __name__ == "__main__":
    enrich_serie_a_2014_2024()
    enrich_serie_a_2025()
    enrich_bf_seasons()
