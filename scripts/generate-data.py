#!/usr/bin/env python3
"""
Normalizes Campeonato Brasileiro Série A data (2006-2025) into clean,
extensible JSON files under data/.
"""
import csv
import json
import os
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
SERIE_A_DIR = os.path.join(DATA_DIR, "serie-a")
os.makedirs(SERIE_A_DIR, exist_ok=True)

# Canonical club registry with official display names, 3-letter codes,
# Brazilian states, and refined brand colors for badges & charts.
TEAMS_META = {
    "america-mg":       {"name": "América-MG",        "shortName": "América-MG",    "code": "AMG", "state": "MG", "color": "#16803C", "secondaryColor": "#111827"},
    "america-rn":       {"name": "América-RN",        "shortName": "América-RN",    "code": "ARN", "state": "RN", "color": "#C8102E", "secondaryColor": "#FFFFFF"},
    "athletico-pr":     {"name": "Athletico-PR",      "shortName": "Athletico-PR",  "code": "CAP", "state": "PR", "color": "#C8102E", "secondaryColor": "#111827"},
    "atletico-go":      {"name": "Atlético-GO",       "shortName": "Atlético-GO",   "code": "ACG", "state": "GO", "color": "#D21F2B", "secondaryColor": "#111827"},
    "atletico-mg":      {"name": "Atlético-MG",       "shortName": "Atlético-MG",   "code": "CAM", "state": "MG", "color": "#18181B", "secondaryColor": "#F4F4F5"},
    "avai":             {"name": "Avaí",              "shortName": "Avaí",          "code": "AVA", "state": "SC", "color": "#005CA9", "secondaryColor": "#FFFFFF"},
    "bahia":            {"name": "Bahia",             "shortName": "Bahia",         "code": "BAH", "state": "BA", "color": "#005BAC", "secondaryColor": "#E31B23"},
    "barueri":          {"name": "Barueri",           "shortName": "Barueri",       "code": "BAR", "state": "SP", "color": "#1D4ED8", "secondaryColor": "#FACC15"},
    "botafogo":         {"name": "Botafogo",          "shortName": "Botafogo",      "code": "BOT", "state": "RJ", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "bragantino":       {"name": "Red Bull Bragantino","shortName": "Bragantino",   "code": "RBB", "state": "SP", "color": "#D21F3C", "secondaryColor": "#F8FAFC"},
    "ceara":            {"name": "Ceará",             "shortName": "Ceará",         "code": "CEA", "state": "CE", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "chapecoense":      {"name": "Chapecoense",       "shortName": "Chapecoense",   "code": "CHA", "state": "SC", "color": "#00843D", "secondaryColor": "#FFFFFF"},
    "corinthians":      {"name": "Corinthians",       "shortName": "Corinthians",   "code": "COR", "state": "SP", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "coritiba":         {"name": "Coritiba",          "shortName": "Coritiba",      "code": "CFC", "state": "PR", "color": "#006837", "secondaryColor": "#FFFFFF"},
    "criciuma":         {"name": "Criciúma",          "shortName": "Criciúma",      "code": "CRI", "state": "SC", "color": "#EAB308", "secondaryColor": "#18181B"},
    "cruzeiro":         {"name": "Cruzeiro",          "shortName": "Cruzeiro",      "code": "CRU", "state": "MG", "color": "#0047AB", "secondaryColor": "#FFFFFF"},
    "csa":              {"name": "CSA",               "shortName": "CSA",           "code": "CSA", "state": "AL", "color": "#004EA2", "secondaryColor": "#FFFFFF"},
    "cuiaba":           {"name": "Cuiabá",            "shortName": "Cuiabá",        "code": "CUI", "state": "MT", "color": "#15803D", "secondaryColor": "#FACC15"},
    "figueirense":      {"name": "Figueirense",       "shortName": "Figueirense",   "code": "FIG", "state": "SC", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "flamengo":         {"name": "Flamengo",          "shortName": "Flamengo",      "code": "FLA", "state": "RJ", "color": "#C8102E", "secondaryColor": "#111827"},
    "fluminense":       {"name": "Fluminense",        "shortName": "Fluminense",    "code": "FLU", "state": "RJ", "color": "#7A162E", "secondaryColor": "#006B3F"},
    "fortaleza":        {"name": "Fortaleza",         "shortName": "Fortaleza",     "code": "FOR", "state": "CE", "color": "#1B4F9C", "secondaryColor": "#D21F2B"},
    "goias":            {"name": "Goiás",             "shortName": "Goiás",         "code": "GOI", "state": "GO", "color": "#006B3F", "secondaryColor": "#FFFFFF"},
    "gremio":           {"name": "Grêmio",            "shortName": "Grêmio",        "code": "GRE", "state": "RS", "color": "#0D80BF", "secondaryColor": "#111827"},
    "gremio-prudente":  {"name": "Grêmio Prudente",   "shortName": "G. Prudente",   "code": "GPR", "state": "SP", "color": "#1D4ED8", "secondaryColor": "#DC2626"},
    "guarani":          {"name": "Guarani",           "shortName": "Guarani",       "code": "GUA", "state": "SP", "color": "#007A3D", "secondaryColor": "#FFFFFF"},
    "internacional":    {"name": "Internacional",     "shortName": "Internacional", "code": "INT", "state": "RS", "color": "#D40026", "secondaryColor": "#FFFFFF"},
    "ipatinga":         {"name": "Ipatinga",          "shortName": "Ipatinga",      "code": "IPA", "state": "MG", "color": "#15803D", "secondaryColor": "#2563EB"},
    "joinville":        {"name": "Joinville",         "shortName": "Joinville",     "code": "JEC", "state": "SC", "color": "#C8102E", "secondaryColor": "#111827"},
    "juventude":        {"name": "Juventude",         "shortName": "Juventude",     "code": "JUV", "state": "RS", "color": "#00843D", "secondaryColor": "#FFFFFF"},
    "mirassol":         {"name": "Mirassol",          "shortName": "Mirassol",      "code": "MIR", "state": "SP", "color": "#EAB308", "secondaryColor": "#15803D"},
    "nautico":          {"name": "Náutico",           "shortName": "Náutico",       "code": "NAU", "state": "PE", "color": "#D21F2B", "secondaryColor": "#FFFFFF"},
    "palmeiras":        {"name": "Palmeiras",         "shortName": "Palmeiras",     "code": "PAL", "state": "SP", "color": "#006437", "secondaryColor": "#FFFFFF"},
    "parana":           {"name": "Paraná",            "shortName": "Paraná",        "code": "PAR", "state": "PR", "color": "#1D4ED8", "secondaryColor": "#D21F2B"},
    "ponte-preta":      {"name": "Ponte Preta",       "shortName": "Ponte Preta",   "code": "PON", "state": "SP", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "portuguesa":       {"name": "Portuguesa",        "shortName": "Portuguesa",    "code": "POR", "state": "SP", "color": "#C8102E", "secondaryColor": "#006B3F"},
    "santa-cruz":       {"name": "Santa Cruz",        "shortName": "Santa Cruz",    "code": "STC", "state": "PE", "color": "#C8102E", "secondaryColor": "#111827"},
    "santo-andre":      {"name": "Santo André",       "shortName": "Santo André",   "code": "STA", "state": "SP", "color": "#005CA9", "secondaryColor": "#FFFFFF"},
    "santos":           {"name": "Santos",            "shortName": "Santos",        "code": "SAN", "state": "SP", "color": "#27272A", "secondaryColor": "#FAFAFA"},
    "sao-caetano":      {"name": "São Caetano",       "shortName": "São Caetano",   "code": "SCA", "state": "SP", "color": "#005CA9", "secondaryColor": "#FFFFFF"},
    "sao-paulo":        {"name": "São Paulo",         "shortName": "São Paulo",     "code": "SAO", "state": "SP", "color": "#D21F2B", "secondaryColor": "#111827"},
    "sport":            {"name": "Sport",             "shortName": "Sport",         "code": "SPT", "state": "PE", "color": "#C8102E", "secondaryColor": "#111827"},
    "vasco":            {"name": "Vasco",             "shortName": "Vasco",         "code": "VAS", "state": "RJ", "color": "#18181B", "secondaryColor": "#E4E4E7"},
    "vitoria":          {"name": "Vitória",           "shortName": "Vitória",       "code": "VIT", "state": "BA", "color": "#C8102E", "secondaryColor": "#111827"},
}

NAME_TO_ID = {
    # CSV names (2006-2024)
    "America-MG": "america-mg",
    "America-RN": "america-rn",
    "Athletico-PR": "athletico-pr",
    "Atletico-GO": "atletico-go",
    "Atletico-MG": "atletico-mg",
    "Avai": "avai",
    "Bahia": "bahia",
    "Barueri": "barueri",
    "Botafogo-RJ": "botafogo",
    "Bragantino": "bragantino",
    "CSA": "csa",
    "Ceara": "ceara",
    "Chapecoense": "chapecoense",
    "Corinthians": "corinthians",
    "Coritiba": "coritiba",
    "Criciuma": "criciuma",
    "Cruzeiro": "cruzeiro",
    "Cuiaba": "cuiaba",
    "Figueirense": "figueirense",
    "Flamengo": "flamengo",
    "Fluminense": "fluminense",
    "Fortaleza": "fortaleza",
    "Goias": "goias",
    "Gremio": "gremio",
    "Gremio Prudente": "gremio-prudente",
    "Guarani": "guarani",
    "Internacional": "internacional",
    "Ipatinga": "ipatinga",
    "Joinville": "joinville",
    "Juventude": "juventude",
    "Nautico": "nautico",
    "Palmeiras": "palmeiras",
    "Parana": "parana",
    "Ponte Preta": "ponte-preta",
    "Portuguesa": "portuguesa",
    "Santa Cruz": "santa-cruz",
    "Santo Andre": "santo-andre",
    "Santos": "santos",
    "Sao Caetano": "sao-caetano",
    "Sao Paulo": "sao-paulo",
    "Sport": "sport",
    "Vasco": "vasco",
    "Vitoria": "vitoria",
    # 2025 JSON names
    "Atlético-MG": "atletico-mg",
    "Botafogo": "botafogo",
    "Ceará SC": "ceara",
    "EC Vitória": "vitoria",
    "Grêmio": "gremio",
    "Mirassol": "mirassol",
    "Sport Recife": "sport",
    "São Paulo": "sao-paulo",
    "Vasco da Gama": "vasco",
}

# Official CBF / STJD point adjustments for historical accuracy
POINT_ADJUSTMENTS = {
    2010: [
        {"teamId": "gremio-prudente", "points": -3, "round": 38, "reason": "STJD — escalação irregular de jogador"}
    ],
    2013: [
        {"teamId": "portuguesa", "points": -4, "round": 38, "reason": "STJD — escalação irregular de Héverton"},
        {"teamId": "flamengo", "points": -4, "round": 38, "reason": "STJD — escalação irregular de André Santos"},
    ],
}

# Qualification zones by era (G4 2006-2015, G6 2016-2025)
def get_zones(year: int):
    if year >= 2016:
        return {
            "libertadores": [1, 4],
            "preLibertadores": [5, 6],
            "sulAmericana": [7, 12],
            "rebaixamento": [17, 20],
        }
    return {
        "libertadores": [1, 4],
        "sulAmericana": [5, 12],
        "rebaixamento": [17, 20],
    }

def format_date_csv(date_str: str) -> str:
    # dd/mm/yyyy -> yyyy-mm-dd
    d, m, y = date_str.split("/")
    return f"{y}-{m.zfill(2)}-{d.zfill(2)}"

def format_date_2025(date_str: str) -> str:
    # dd/mm/yy -> 20yy-mm-dd
    parts = date_str.split("/")
    if len(parts) == 3:
        d, m, y = parts
        if len(y) == 2:
            y = "20" + y
        return f"{y}-{m.zfill(2)}-{d.zfill(2)}"
    return date_str

def main():
    seasons_rounds = defaultdict(lambda: defaultdict(list))

    # 1. Parse 2006-2024 from CSV
    with open("/tmp/brasileirao-full.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            day, month, year = [int(x) for x in row["data"].split("/")]
            season = 2020 if (year == 2021 and month <= 2) else year
            if season < 2006:
                continue
            r_num = int(row["rodata"])
            home_id = NAME_TO_ID[row["mandante"]]
            away_id = NAME_TO_ID[row["visitante"]]
            seasons_rounds[season][r_num].append({
                "home": home_id,
                "away": away_id,
                "homeGoals": int(row["mandante_Placar"]),
                "awayGoals": int(row["visitante_Placar"]),
                "date": format_date_csv(row["data"]),
            })

    # 2016 Round 38 double W.O. (Chapecoense vs Atlético-MG)
    # CBF officially recorded a double 0-3 loss (0 points, +1 loss, +3 GA each)
    seasons_rounds[2016][38].append({
        "home": "chapecoense",
        "away": "atletico-mg",
        "homeGoals": 0,
        "awayGoals": 0,
        "date": "2016-12-11",
        "doubleWO": True,
        "note": "W.O. duplo oficializado pela CBF após a tragédia da Chapecoense",
    })

    # 2. Parse 2025 from JSON
    with open("/tmp/brasileirao-2025.json", encoding="utf-8") as f:
        data_2025 = json.load(f)
    for r_str, matches in data_2025.items():
        r_num = int(r_str)
        for m in matches:
            home_id = NAME_TO_ID[m["clubs"]["home"]]
            away_id = NAME_TO_ID[m["clubs"]["away"]]
            seasons_rounds[2025][r_num].append({
                "home": home_id,
                "away": away_id,
                "homeGoals": int(m["goals"]["home"]),
                "awayGoals": int(m["goals"]["away"]),
                "date": format_date_2025(m.get("date", "")),
            })

    # 3. Write season JSONs
    season_summaries = []
    for year in sorted(seasons_rounds.keys()):
        rounds_list = []
        teams_in_season = set()
        for r_num in range(1, 39):
            matches = seasons_rounds[year][r_num]
            for m in matches:
                teams_in_season.add(m["home"])
                teams_in_season.add(m["away"])
            rounds_list.append({
                "round": r_num,
                "matches": matches,
            })

        season_obj = {
            "competitionId": "serie-a",
            "year": year,
            "totalRounds": 38,
            "teams": sorted(teams_in_season),
            "zones": get_zones(year),
            "pointAdjustments": POINT_ADJUSTMENTS.get(year, []),
            "rounds": rounds_list,
        }

        out_path = os.path.join(SERIE_A_DIR, f"{year}.json")
        with open(out_path, "w", encoding="utf-8") as out:
            json.dump(season_obj, out, ensure_ascii=False, separators=(",", ":"))

        season_summaries.append({
            "year": year,
            "totalRounds": 38,
            "teamsCount": len(teams_in_season),
            "file": f"{year}.json",
        })

    # 4. Write data/serie-a/index.json
    with open(os.path.join(SERIE_A_DIR, "index.json"), "w", encoding="utf-8") as out:
        json.dump({
            "competitionId": "serie-a",
            "seasons": season_summaries,
        }, out, ensure_ascii=False, indent=2)

    # 5. Write data/competitions.json (extensible for serie-b, serie-c, etc.)
    with open(os.path.join(DATA_DIR, "competitions.json"), "w", encoding="utf-8") as out:
        json.dump({
            "competitions": [
                {
                    "id": "serie-a",
                    "name": "Campeonato Brasileiro — Série A",
                    "shortName": "Série A",
                    "country": "BR",
                    "tier": 1,
                    "active": True,
                    "fromYear": 2006,
                    "toYear": 2025,
                    "dataDir": "serie-a",
                }
            ]
        }, out, ensure_ascii=False, indent=2)

    # 6. Write data/teams.json
    teams_list = []
    for team_id in sorted(TEAMS_META.keys()):
        meta = TEAMS_META[team_id]
        teams_list.append({
            "id": team_id,
            **meta,
        })
    with open(os.path.join(DATA_DIR, "teams.json"), "w", encoding="utf-8") as out:
        json.dump({"teams": teams_list}, out, ensure_ascii=False, indent=2)

    print(f"Generated {len(season_summaries)} seasons and {len(teams_list)} teams successfully.")

if __name__ == "__main__":
    main()
