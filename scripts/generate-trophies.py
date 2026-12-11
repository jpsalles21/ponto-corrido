#!/usr/bin/env python3
"""
Generates data/trophies.json with official national and international club
titles recognized by CBF/CONMEBOL/FIFA (NO state championships).
"""
import json
import os
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")

TROPHY_DEFS = [
    {
        "id": "mundial",
        "name": "Mundial de Clubes",
        "shortName": "Mundial",
        "tier": 1,
        "image": "/logos/trophies/mundial.png",
    },
    {
        "id": "libertadores",
        "name": "Copa Libertadores",
        "shortName": "Libertadores",
        "tier": 2,
        "image": "/logos/trophies/libertadores.png",
    },
    {
        "id": "sul-americana",
        "name": "Copa Sul-Americana",
        "shortName": "Sul-Americana",
        "tier": 3,
        "image": "/logos/trophies/sul-americana.png",
    },
    {
        "id": "recopa",
        "name": "Recopa Sul-Americana",
        "shortName": "Recopa",
        "tier": 4,
        "image": "/logos/trophies/recopa.png",
    },
    {
        "id": "brasileirao-a",
        "name": "Brasileirão Série A",
        "shortName": "Série A",
        "tier": 5,
        "image": "/logos/trophies/brasileirao-a.png",
    },
    {
        "id": "copa-do-brasil",
        "name": "Copa do Brasil",
        "shortName": "Copa do Brasil",
        "tier": 6,
        "image": "/logos/trophies/copa-do-brasil.png",
    },
    {
        "id": "brasileirao-b",
        "name": "Brasileirão Série B",
        "shortName": "Série B",
        "tier": 7,
        "image": "/logos/trophies/brasileirao-b.png",
    },
    {
        "id": "brasileirao-c",
        "name": "Brasileirão Série C",
        "shortName": "Série C",
        "tier": 8,
        "image": "/logos/trophies/brasileirao-c.png",
    },
    {
        "id": "brasileirao-d",
        "name": "Brasileirão Série D",
        "shortName": "Série D",
        "tier": 9,
        "image": "/logos/trophies/brasileirao-d.png",
    },
]

# Complete official titles (no state championships).
# Serie A includes 1937 (Atletico-MG), Taca Brasil (1959-1968), Roberto Gomes Pedrosa (1967-1970),
# and Campeonato Brasileiro (1971-2026) as officially recognized by CBF.
TITLES_BY_COMP = {
    "mundial": {
        "sao-paulo": [1992, 1993, 2005],
        "santos": [1962, 1963],
        "corinthians": [2000, 2012],
        "flamengo": [1981],
        "gremio": [1983],
        "internacional": [2006],
    },
    "libertadores": {
        "flamengo": [1981, 2019, 2022, 2025],
        "palmeiras": [1999, 2020, 2021, 2026],
        "sao-paulo": [1992, 1993, 2005],
        "gremio": [1983, 1995, 2017],
        "santos": [1962, 1963, 2011],
        "cruzeiro": [1976, 1997],
        "internacional": [2006, 2010],
        "vasco": [1998],
        "corinthians": [2012],
        "atletico-mg": [2013],
        "fluminense": [2023],
        "botafogo": [2024],
    },
    "sul-americana": {
        "athletico-pr": [2018, 2021],
        "internacional": [2008],
        "sao-paulo": [2012],
        "chapecoense": [2016],
    },
    "recopa": {
        "sao-paulo": [1993, 1994],
        "gremio": [1996, 2018],
        "internacional": [2007, 2011],
        "cruzeiro": [1998],
        "santos": [2012],
        "corinthians": [2013],
        "atletico-mg": [2014],
        "flamengo": [2020],
        "palmeiras": [2022],
        "fluminense": [2024],
    },
    "brasileirao-a": {
        "palmeiras": [1960, 1967, 1967, 1969, 1972, 1973, 1993, 1994, 2016, 2018, 2022, 2023],
        "flamengo": [1980, 1982, 1983, 1992, 2009, 2019, 2020, 2025, 2026],
        "santos": [1961, 1962, 1963, 1964, 1965, 1968, 2002, 2004],
        "corinthians": [1990, 1998, 1999, 2005, 2011, 2015, 2017],
        "sao-paulo": [1977, 1986, 1991, 2006, 2007, 2008],
        "cruzeiro": [1966, 2003, 2013, 2014],
        "fluminense": [1970, 1984, 2010, 2012],
        "vasco": [1974, 1989, 1997, 2000],
        "internacional": [1975, 1976, 1979],
        "atletico-mg": [1937, 1971, 2021],
        "botafogo": [1968, 1995, 2024],
        "bahia": [1959, 1988],
        "gremio": [1981, 1996],
        "guarani": [1978],
        "coritiba": [1985],
        "sport": [1987],
        "athletico-pr": [2001],
    },
    "copa-do-brasil": {
        "cruzeiro": [1993, 1996, 2000, 2003, 2017, 2018],
        "flamengo": [1990, 2006, 2013, 2022, 2024],
        "gremio": [1989, 1994, 1997, 2001, 2016],
        "palmeiras": [1998, 2012, 2015, 2020, 2026],
        "corinthians": [1995, 2002, 2009, 2025],
        "atletico-mg": [2014, 2021],
        "criciuma": [1991],
        "internacional": [1992],
        "juventude": [1999],
        "santo-andre": [2004],
        "paulista": [2005],
        "fluminense": [2007],
        "sport": [2008],
        "santos": [2010],
        "vasco": [2011],
        "athletico-pr": [2019],
        "sao-paulo": [2023],
    },
    "brasileirao-b": {
        "coritiba": [2007, 2010, 2025],
        "america-mg": [1997, 2017],
        "botafogo": [2015, 2021],
        "bragantino": [1989, 2019],
        "goias": [1999, 2012],
        "palmeiras": [2003, 2013],
        "paysandu": [1991, 2001],
        "parana": [1992],
        "gama": [1998],
        "criciuma": [2002],
        "brasiliense": [2004],
        "gremio": [2005],
        "atletico-mg": [2006],
        "corinthians": [2008],
        "vasco": [2009],
        "portuguesa": [2011],
        "joinville": [2014],
        "atletico-go": [2016],
        "fortaleza": [2018],
        "chapecoense": [2020],
        "cruzeiro": [2022],
        "vitoria": [2023],
        "santos": [2024],
        "novorizontino": [2026],
        "guarani": [1981],
        "londrina": [1980],
        "juventude": [1994],
        "athletico-pr": [1995],
        "sport": [1990],
        "sampaio-correa": [1972],
    },
    "brasileirao-c": {
        "vila-nova": [1996, 2015, 2020],
        "atletico-go": [1990, 2008],
        "ituano": [2003, 2021],
        "csa": [2017],
        "operario-pr": [2018],
        "nautico": [2019],
        "mirassol": [2022],
        "amazonas": [2023],
        "volta-redonda": [2024],
        "ponte-preta": [2025],
        "sampaio-correa": [1997],
        "avai": [1998],
        "fluminense": [1999],
        "brasiliense": [2002],
        "remo": [2005],
        "criciuma": [2006],
        "bragantino": [2007],
        "america-mg": [2009],
        "abc": [2010],
        "joinville": [2011],
        "oeste": [2012],
        "santa-cruz": [2013],
        "macae": [2014],
        "boa-esporte": [2016],
        "brusque": [],
    },
    "brasileirao-d": {
        "sampaio-correa": [2012],
        "tupi": [2011],
        "tombense": [2014],
        "botafogo-sp": [2015],
        "volta-redonda": [2016],
        "operario-pr": [2017],
        "brusque": [2019],
        "mirassol": [2020],
        "america-rn": [2022],
        "ferroviaria": [],
    },
}

def main():
    teams = json.load(open(os.path.join(DATA_DIR, "teams.json"), encoding="utf-8"))["teams"]
    valid_ids = {t["id"] for t in teams}

    club_titles = defaultdict(dict)
    for trophy_id, clubs_map in TITLES_BY_COMP.items():
        for team_id, years in clubs_map.items():
            if not years:
                continue
            if team_id not in valid_ids:
                print("WARN unknown team:", team_id)
                continue
            club_titles[team_id][trophy_id] = sorted(years)

    out = {
        "trophies": TROPHY_DEFS,
        "clubTitles": {k: club_titles[k] for k in sorted(club_titles.keys())},
    }

    out_path = os.path.join(DATA_DIR, "trophies.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print(f"Generated data/trophies.json for {len(out['clubTitles'])} clubs with titles.")

if __name__ == "__main__":
    main()
