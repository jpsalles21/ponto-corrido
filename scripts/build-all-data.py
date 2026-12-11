#!/usr/bin/env python3
"""
Builds/updates:
  - data/serie-a/2026.json and data/serie-a/index.json (2006-2026)
  - data/serie-b/2006.json .. 2026.json and data/serie-b/index.json (2006-2026)
  - data/teams.json (merges all Serie A + Serie B clubs preserving existing logos)
  - data/competitions.json (Serie A + Serie B, 2006-2026)
"""
import json
import os
import re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
SERIE_A_DIR = os.path.join(DATA_DIR, "serie-a")
SERIE_B_DIR = os.path.join(DATA_DIR, "serie-b")
os.makedirs(SERIE_B_DIR, exist_ok=True)

MONTHS = {
    "Jan": "01", "Feb": "02", "Mar": "03", "Apr": "04",
    "May": "05", "Jun": "06", "Jul": "07", "Aug": "08",
    "Sep": "09", "Oct": "10", "Nov": "11", "Dec": "12",
}

# Additional Serie B clubs (beyond the 44 Serie A clubs already in data/teams.json)
EXTRA_TEAMS_META = {
    "abc":              {"name": "ABC",               "shortName": "ABC",            "code": "ABC", "state": "RN", "color": "#18181B", "secondaryColor": "#FFFFFF"},
    "amazonas":         {"name": "Amazonas",          "shortName": "Amazonas",       "code": "AMA", "state": "AM", "color": "#CA8A04", "secondaryColor": "#18181B"},
    "asa":              {"name": "ASA",               "shortName": "ASA",            "code": "ASA", "state": "AL", "color": "#18181B", "secondaryColor": "#FFFFFF"},
    "athletic-mg":      {"name": "Athletic Club",     "shortName": "Athletic-MG",    "code": "ATH", "state": "MG", "color": "#18181B", "secondaryColor": "#FFFFFF"},
    "boa-esporte":      {"name": "Boa Esporte",       "shortName": "Boa Esporte",    "code": "BOA", "state": "MG", "color": "#B91C1C", "secondaryColor": "#FFFFFF"},
    "botafogo-sp":      {"name": "Botafogo-SP",       "shortName": "Botafogo-SP",    "code": "BSP", "state": "SP", "color": "#B91C1C", "secondaryColor": "#18181B"},
    "brasil-pelotas":   {"name": "Brasil de Pelotas", "shortName": "Brasil-RS",      "code": "BRA", "state": "RS", "color": "#B91C1C", "secondaryColor": "#18181B"},
    "brasiliense":      {"name": "Brasiliense",       "shortName": "Brasiliense",    "code": "BSL", "state": "DF", "color": "#CA8A04", "secondaryColor": "#146C43"},
    "brusque":          {"name": "Brusque",           "shortName": "Brusque",        "code": "BRU", "state": "SC", "color": "#CA8A04", "secondaryColor": "#B91C1C"},
    "campinense":       {"name": "Campinense",        "shortName": "Campinense",     "code": "CMP", "state": "PB", "color": "#B91C1C", "secondaryColor": "#18181B"},
    "confianca":        {"name": "Confiança",         "shortName": "Confiança",      "code": "CON", "state": "SE", "color": "#1D4ED8", "secondaryColor": "#FFFFFF"},
    "crb":              {"name": "CRB",               "shortName": "CRB",            "code": "CRB", "state": "AL", "color": "#C8102E", "secondaryColor": "#FFFFFF"},
    "duque-de-caxias":  {"name": "Duque de Caxias",   "shortName": "Duque de Caxias","code": "DUQ", "state": "RJ", "color": "#EA580C", "secondaryColor": "#1D4ED8"},
    "ferroviaria":      {"name": "Ferroviária",       "shortName": "Ferroviária",    "code": "FER", "state": "SP", "color": "#7A162E", "secondaryColor": "#FFFFFF"},
    "gama":             {"name": "Gama",              "shortName": "Gama",           "code": "GAM", "state": "DF", "color": "#146C43", "secondaryColor": "#FFFFFF"},
    "guaratingueta":    {"name": "Guaratinguetá",     "shortName": "Guaratinguetá",  "code": "GTA", "state": "SP", "color": "#1D4ED8", "secondaryColor": "#B91C1C"},
    "icasa":            {"name": "Icasa",             "shortName": "Icasa",          "code": "ICA", "state": "CE", "color": "#146C43", "secondaryColor": "#FFFFFF"},
    "ituano":           {"name": "Ituano",            "shortName": "Ituano",         "code": "ITU", "state": "SP", "color": "#B91C1C", "secondaryColor": "#18181B"},
    "londrina":         {"name": "Londrina",          "shortName": "Londrina",       "code": "LON", "state": "PR", "color": "#0284C7", "secondaryColor": "#FFFFFF"},
    "luverdense":       {"name": "Luverdense",        "shortName": "Luverdense",     "code": "LUV", "state": "MT", "color": "#146C43", "secondaryColor": "#FFFFFF"},
    "macae":            {"name": "Macaé",             "shortName": "Macaé",          "code": "MAC", "state": "RJ", "color": "#0284C7", "secondaryColor": "#FFFFFF"},
    "marilia":          {"name": "Marília",           "shortName": "Marília",        "code": "MAR", "state": "SP", "color": "#0284C7", "secondaryColor": "#FFFFFF"},
    "mogi-mirim":       {"name": "Mogi Mirim",        "shortName": "Mogi Mirim",     "code": "MOG", "state": "SP", "color": "#B91C1C", "secondaryColor": "#FFFFFF"},
    "novorizontino":    {"name": "Novorizontino",     "shortName": "Novorizontino",  "code": "NOV", "state": "SP", "color": "#CA8A04", "secondaryColor": "#18181B"},
    "oeste":            {"name": "Oeste",             "shortName": "Oeste",          "code": "OES", "state": "SP", "color": "#B91C1C", "secondaryColor": "#18181B"},
    "operario-pr":      {"name": "Operário-PR",       "shortName": "Operário-PR",    "code": "OPE", "state": "PR", "color": "#18181B", "secondaryColor": "#FFFFFF"},
    "paulista":         {"name": "Paulista",          "shortName": "Paulista",       "code": "PAU", "state": "SP", "color": "#18181B", "secondaryColor": "#B91C1C"},
    "paysandu":         {"name": "Paysandu",          "shortName": "Paysandu",       "code": "PAY", "state": "PA", "color": "#0284C7", "secondaryColor": "#FFFFFF"},
    "remo":             {"name": "Remo",              "shortName": "Remo",           "code": "REM", "state": "PA", "color": "#1E3A8A", "secondaryColor": "#FFFFFF"},
    "salgueiro":        {"name": "Salgueiro",         "shortName": "Salgueiro",      "code": "SAL", "state": "PE", "color": "#146C43", "secondaryColor": "#FFFFFF"},
    "sampaio-correa":   {"name": "Sampaio Corrêa",    "shortName": "Sampaio Corrêa", "code": "SAM", "state": "MA", "color": "#146C43", "secondaryColor": "#CA8A04"},
    "sao-bento":        {"name": "São Bento",         "shortName": "São Bento",      "code": "SBE", "state": "SP", "color": "#1D4ED8", "secondaryColor": "#FFFFFF"},
    "sao-bernardo":     {"name": "São Bernardo",      "shortName": "São Bernardo",   "code": "SBN", "state": "SP", "color": "#CA8A04", "secondaryColor": "#18181B"},
    "sao-raimundo-am":  {"name": "São Raimundo-AM",   "shortName": "São Raimundo",   "code": "SRA", "state": "AM", "color": "#1D4ED8", "secondaryColor": "#FFFFFF"},
    "tombense":         {"name": "Tombense",          "shortName": "Tombense",       "code": "TOM", "state": "MG", "color": "#B91C1C", "secondaryColor": "#FFFFFF"},
    "tupi":             {"name": "Tupi",              "shortName": "Tupi",           "code": "TUP", "state": "MG", "color": "#18181B", "secondaryColor": "#FFFFFF"},
    "vila-nova":        {"name": "Vila Nova",         "shortName": "Vila Nova",      "code": "VIL", "state": "GO", "color": "#B91C1C", "secondaryColor": "#FFFFFF"},
    "volta-redonda":    {"name": "Volta Redonda",     "shortName": "Volta Redonda",  "code": "VRE", "state": "RJ", "color": "#CA8A04", "secondaryColor": "#18181B"},
}

BF_NAME_TO_ID = {
    "ABC / RN": "abc",
    "ASA / AL": "asa",
    "Amazonas / AM": "amazonas",
    "América / MG": "america-mg",
    "América / RN": "america-rn",
    "Athletic / MG": "athletic-mg",
    "Athletic Club / MG": "athletic-mg",
    "Athletico Paranaense / PR": "athletico-pr",
    "Atlético / GO": "atletico-go",
    "Atlético Goianiense / GO": "atletico-go",
    "Atlético Mineiro / MG": "atletico-mg",
    "Avaí / SC": "avai",
    "Bahia / BA": "bahia",
    "Boa / MG": "boa-esporte",
    "Botafogo / RJ": "botafogo",
    "Botafogo / SP": "botafogo-sp",
    "Brasil / RS": "brasil-pelotas",
    "Brusque / SC": "brusque",
    "CRB / AL": "crb",
    "CSA / AL": "csa",
    "Ceará / CE": "ceara",
    "Chapecoense / SC": "chapecoense",
    "Confiança / SE": "confianca",
    "Corinthians / SP": "corinthians",
    "Coritiba / PR": "coritiba",
    "Criciúma / SC": "criciuma",
    "Cruzeiro / MG": "cruzeiro",
    "Cuiabá / MT": "cuiaba",
    "Ferroviária / SP": "ferroviaria",
    "Figueirense / SC": "figueirense",
    "Flamengo / RJ": "flamengo",
    "Fluminense / RJ": "fluminense",
    "Fortaleza / CE": "fortaleza",
    "Goiás / GO": "goias",
    "Gremio Novorizontino - / SP": "novorizontino",
    "Grêmio / RS": "gremio",
    "Guarani / SP": "guarani",
    "Guaratinguetá / SP": "guaratingueta",
    "Icasa / CE": "icasa",
    "Internacional / RS": "internacional",
    "Ituano / SP": "ituano",
    "Joinville / SC": "joinville",
    "Juventude / RS": "juventude",
    "Londrina / PR": "londrina",
    "Luverdense / MT": "luverdense",
    "Macaé / RJ": "macae",
    "Mirassol / SP": "mirassol",
    "Mogi Mirim / SP": "mogi-mirim",
    "Novorizontino / SP": "novorizontino",
    "Náutico / PE": "nautico",
    "Oeste / SP": "oeste",
    "Operário / PR": "operario-pr",
    "Palmeiras / SP": "palmeiras",
    "Paraná / PR": "parana",
    "Paysandu / PA": "paysandu",
    "Ponte Preta / SP": "ponte-preta",
    "Portuguesa / SP": "portuguesa",
    "Red Bull Bragantino / SP": "bragantino",
    "Remo / PA": "remo",
    "Sampaio Corrêa / MA": "sampaio-correa",
    "Santa Cruz / PE": "santa-cruz",
    "Santos / SP": "santos",
    "Sao Bernardo / SP": "sao-bernardo",
    "Sport / PE": "sport",
    "São Bento / SP": "sao-bento",
    "São Bernardo / SP": "sao-bernardo",
    "São Caetano / SP": "sao-caetano",
    "São Paulo / SP": "sao-paulo",
    "Tombense / MG": "tombense",
    "Tupi / MG": "tupi",
    "Vasco da Gama / RJ": "vasco",
    "Vila Nova / GO": "vila-nova",
    "Vitória / BA": "vitoria",
    "Volta Redonda / RJ": "volta-redonda",
}

RSSSF_COMMON = {
    "ABC": "abc",
    "ASA": "asa",
    "Americana": "guaratingueta",
    "América-MG": "america-mg",
    "América/MG": "america-mg",
    "América-RN": "america-rn",
    "América/RN": "america-rn",
    "Avaí": "avai",
    "Bahia": "bahia",
    "Barueri": "barueri",
    "Grêmio Barueri": "barueri",
    "Boa": "boa-esporte",
    "Boa Esporte": "boa-esporte",
    "Bragantino": "bragantino",
    "Bragantino0": "bragantino",
    "Brasiliense": "brasiliense",
    "CRB": "crb",
    "Campinense": "campinense",
    "Ceará": "ceara",
    "Corinthians": "corinthians",
    "Coritiba": "coritiba",
    "Criciúma": "criciuma",
    "D. de Caxias": "duque-de-caxias",
    "Duque de Caxias": "duque-de-caxias",
    "Figueirense": "figueirense",
    "Fortaleza": "fortaleza",
    "Gama": "gama",
    "Goiás": "goias",
    "Guarani": "guarani",
    "Guaratinguetá": "guaratingueta",
    "Icasa": "icasa",
    "Ipatinga": "ipatinga",
    "Ituano": "ituano",
    "Joinville": "joinville",
    "Juventude": "juventude",
    "Marília": "marilia",
    "Náutico": "nautico",
    "Paraná": "parana",
    "Paulista": "paulista",
    "Paysandu": "paysandu",
    "Ponte Preta": "ponte-preta",
    "Portuguesa": "portuguesa",
    "Remo": "remo",
    "Salgueiro": "salgueiro",
    "Santa Cruz": "santa-cruz",
    "Santo André": "santo-andre",
    "Santo André-SP": "santo-andre",
    "Sport": "sport",
    "São Caetano": "sao-caetano",
    "São Raimundo": "sao-raimundo-am",
    "Vasco da Gama": "vasco",
    "Vila Nova": "vila-nova",
    "Vitória": "vitoria",
}

def rsssf_team_id(name: str, year: int) -> str:
    if name == "América":
        return "america-rn"
    if name == "Atlético":
        if year == 2006:
            return "atletico-mg"
        if year == 2009:
            return "atletico-go"
        if year == 2012:
            return "athletico-pr"
    return RSSSF_COMMON[name]


def format_date_br_to_iso(d: str) -> str:
    parts = d.strip().split("/")
    if len(parts) == 3:
        return f"{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
    return d


def parse_bf_season(path: str, competition_id: str, year: int):
    raw = json.load(open(path, encoding="utf-8"))
    rounds_map = defaultdict(list)
    teams = set()
    for k, g in sorted(raw.items(), key=lambda x: int(x[0])):
        num = int(k)
        if num > 380:
            continue
        r_num = (num - 1) // 10 + 1
        res = str(g.get("Result", "")).strip()
        m = re.match(r"(\d+)\s*[xX]\s*(\d+)", res)
        if not m:
            continue
        home_id = BF_NAME_TO_ID[g["Home"].strip()]
        away_id = BF_NAME_TO_ID[g["Away"].strip()]
        teams.add(home_id)
        teams.add(away_id)
        rounds_map[r_num].append({
            "home": home_id,
            "away": away_id,
            "homeGoals": int(m.group(1)),
            "awayGoals": int(m.group(2)),
            "date": format_date_br_to_iso(g.get("Date", "")),
        })

    zones = (
        {
            "libertadores": [1, 4],
            "preLibertadores": [5, 6],
            "sulAmericana": [7, 12],
            "rebaixamento": [17, 20],
        }
        if competition_id == "serie-a"
        else {
            "promotion": [1, 4],
            "rebaixamento": [17, 20],
        }
    )

    return {
        "competitionId": competition_id,
        "year": year,
        "totalRounds": 38,
        "teams": sorted(teams),
        "zones": zones,
        "pointAdjustments": [],
        "rounds": [{"round": r, "matches": rounds_map[r]} for r in range(1, 39)],
    }


def parse_rsssf_season(path: str, year: int):
    raw = open(path, encoding="latin1", errors="ignore").read()
    clean = re.sub(r"<[^>]+>", "", raw).replace("&nbsp;", " ").replace("&amp;", "&")
    lines = clean.splitlines()

    current_round = None
    current_date = f"{year}-05-01"
    rounds_map = defaultdict(list)
    teams = set()

    for line in lines:
        s = line.strip()
        if not s:
            continue
        if current_round is not None and re.match(r"^(Table|Final Table|Standings|Classifica)", s, re.I):
            break
        m_round = re.match(r"^Round\s+(\d+)(?:\s+\[([A-Z][a-z]{2})\s+(\d+)\])?", s)
        if m_round:
            current_round = int(m_round.group(1))
            if m_round.group(2):
                current_date = f"{year}-{MONTHS.get(m_round.group(2), '05')}-{int(m_round.group(3)):02d}"
            continue
        if current_round is None:
            continue
        m_date = re.match(r"^\[([A-Z][a-z]{2})\s+(\d+)(?:,\s*(\d{4}))?\]", s)
        if m_date:
            dy = m_date.group(3) or str(year)
            current_date = f"{dy}-{MONTHS.get(m_date.group(1), '05')}-{int(m_date.group(2)):02d}"
            continue
        if s.startswith("["):
            continue
        s_no_note = re.sub(r"\s*\[.*$", "", s).strip()
        # Handle occasional typo without space before/after score
        m_game = re.match(r"^(.+?)\s+(\d+)-(\d+)\s+(.+)$", s_no_note)
        if not m_game:
            m_game = re.match(r"^(.+?)\s*(\d+)-(\d+)\s*(.+)$", s_no_note)
        if m_game:
            h_raw = m_game.group(1).strip()
            hg = int(m_game.group(2))
            ag = int(m_game.group(3))
            a_raw = m_game.group(4).strip()
            try:
                home_id = rsssf_team_id(h_raw, year)
                away_id = rsssf_team_id(a_raw, year)
            except KeyError:
                continue
            teams.add(home_id)
            teams.add(away_id)
            rounds_map[current_round].append({
                "home": home_id,
                "away": away_id,
                "homeGoals": hg,
                "awayGoals": ag,
                "date": current_date,
            })

    return {
        "competitionId": "serie-b",
        "year": year,
        "totalRounds": 38,
        "teams": sorted(teams),
        "zones": {
            "promotion": [1, 4],
            "rebaixamento": [17, 20],
        },
        "pointAdjustments": [],
        "rounds": [{"round": r, "matches": rounds_map[r]} for r in range(1, 39)],
    }


def main():
    # 1. Serie A 2026
    a26 = parse_bf_season("/tmp/br_raw/Serie_A_2026.json", "serie-a", 2026)
    with open(os.path.join(SERIE_A_DIR, "2026.json"), "w", encoding="utf-8") as f:
        json.dump(a26, f, ensure_ascii=False, separators=(",", ":"))

    # Update Serie A index.json (2006..2026)
    a_summaries = []
    for y in range(2006, 2027):
        d = json.load(open(os.path.join(SERIE_A_DIR, f"{y}.json"), encoding="utf-8"))
        a_summaries.append({
            "year": y,
            "totalRounds": d["totalRounds"],
            "teamsCount": len(d["teams"]),
            "file": f"{y}.json",
        })
    with open(os.path.join(SERIE_A_DIR, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"competitionId": "serie-a", "seasons": a_summaries}, f, ensure_ascii=False, indent=2)

    # 2. Serie B 2006..2026
    b_summaries = []
    for y in range(2006, 2027):
        if y <= 2012:
            b_season = parse_rsssf_season(f"/tmp/br_raw/rsssf_b_{y}.htm", y)
        else:
            b_season = parse_bf_season(f"/tmp/br_raw/Serie_B_{y}.json", "serie-b", y)
        with open(os.path.join(SERIE_B_DIR, f"{y}.json"), "w", encoding="utf-8") as f:
            json.dump(b_season, f, ensure_ascii=False, separators=(",", ":"))
        total_m = sum(len(r["matches"]) for r in b_season["rounds"])
        b_summaries.append({
            "year": y,
            "totalRounds": b_season["totalRounds"],
            "teamsCount": len(b_season["teams"]),
            "file": f"{y}.json",
        })
        print(f"Serie B {y}: {total_m} matches, {len(b_season['teams'])} teams")

    with open(os.path.join(SERIE_B_DIR, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"competitionId": "serie-b", "seasons": b_summaries}, f, ensure_ascii=False, indent=2)

    # 3. Merge teams.json preserving existing logos
    existing_teams_file = os.path.join(DATA_DIR, "teams.json")
    existing = json.load(open(existing_teams_file, encoding="utf-8"))["teams"]
    teams_by_id = {t["id"]: t for t in existing}
    for tid, meta in EXTRA_TEAMS_META.items():
        if tid not in teams_by_id:
            teams_by_id[tid] = {"id": tid, **meta}
    merged_teams = [teams_by_id[k] for k in sorted(teams_by_id.keys())]
    with open(existing_teams_file, "w", encoding="utf-8") as f:
        json.dump({"teams": merged_teams}, f, ensure_ascii=False, indent=2)

    # 4. Update competitions.json
    comps = {
        "competitions": [
            {
                "id": "serie-a",
                "name": "Campeonato Brasileiro — Série A",
                "shortName": "Série A",
                "country": "BR",
                "tier": 1,
                "active": True,
                "fromYear": 2006,
                "toYear": 2026,
                "dataDir": "serie-a",
                "logo": "/logos/competitions/serie-a.svg",
                "cbfLogo": "/logos/competitions/cbf.svg",
            },
            {
                "id": "serie-b",
                "name": "Campeonato Brasileiro — Série B",
                "shortName": "Série B",
                "country": "BR",
                "tier": 2,
                "active": True,
                "fromYear": 2006,
                "toYear": 2026,
                "dataDir": "serie-b",
                "logo": "/logos/competitions/serie-b.svg",
                "cbfLogo": "/logos/competitions/cbf.svg",
            },
        ]
    }
    with open(os.path.join(DATA_DIR, "competitions.json"), "w", encoding="utf-8") as f:
        json.dump(comps, f, ensure_ascii=False, indent=2)

    print(f"\nDone! Serie A: 21 seasons (2006-2026), Serie B: 21 seasons (2006-2026), Total teams: {len(merged_teams)}")

if __name__ == "__main__":
    main()
