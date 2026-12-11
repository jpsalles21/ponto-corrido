#!/usr/bin/env python3
"""
Downloads high-resolution official SVG/PNG crests for all 44 Brasileirão Série A
clubs (2006-2025) plus the Brasileirão Série A and CBF logos from Wikimedia Commons
and Wikipedia PT API, storing them under public/logos/.
"""
import json
import os
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEAMS_DIR = os.path.join(ROOT, "public", "logos", "teams")
COMP_DIR = os.path.join(ROOT, "public", "logos", "competitions")
os.makedirs(TEAMS_DIR, exist_ok=True)
os.makedirs(COMP_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "TabelasAntigasBot/1.0 (https://github.com/local/tabelas-antigas; educational personal project)"
}

# Exact Wikipedia (pt) article titles for every club
WIKI_PAGES = {
    "america-mg": "América Futebol Clube (Belo Horizonte)",
    "america-rn": "América Futebol Clube (Rio Grande do Norte)",
    "athletico-pr": "Club Athletico Paranaense",
    "atletico-go": "Atlético Clube Goianiense",
    "atletico-mg": "Clube Atlético Mineiro",
    "avai": "Avaí Futebol Clube",
    "bahia": "Esporte Clube Bahia",
    "barueri": "Grêmio Barueri Futebol",
    "botafogo": "Botafogo de Futebol e Regatas",
    "bragantino": "Red Bull Bragantino",
    "ceara": "Ceará Sporting Club",
    "chapecoense": "Associação Chapecoense de Futebol",
    "corinthians": "Sport Club Corinthians Paulista",
    "coritiba": "Coritiba Foot Ball Club",
    "criciuma": "Criciúma Esporte Clube",
    "cruzeiro": "Cruzeiro Esporte Clube",
    "csa": "Centro Sportivo Alagoano",
    "cuiaba": "Cuiabá Esporte Clube",
    "figueirense": "Figueirense Futebol Clube",
    "flamengo": "Clube de Regatas do Flamengo",
    "fluminense": "Fluminense Football Club",
    "fortaleza": "Fortaleza Esporte Clube",
    "goias": "Goiás Esporte Clube",
    "gremio": "Grêmio Foot-Ball Porto Alegrense",
    "gremio-prudente": "Grêmio Barueri Futebol",
    "guarani": "Guarani Futebol Clube",
    "internacional": "Sport Club Internacional",
    "ipatinga": "Ipatinga Futebol Clube",
    "joinville": "Joinville Esporte Clube",
    "juventude": "Esporte Clube Juventude",
    "mirassol": "Mirassol Futebol Clube",
    "nautico": "Clube Náutico Capibaribe",
    "palmeiras": "Sociedade Esportiva Palmeiras",
    "parana": "Paraná Clube",
    "ponte-preta": "Associação Atlética Ponte Preta",
    "portuguesa": "Associação Portuguesa de Desportos",
    "santa-cruz": "Santa Cruz Futebol Clube",
    "santo-andre": "Esporte Clube Santo André",
    "santos": "Santos Futebol Clube",
    "sao-caetano": "Associação Desportiva São Caetano",
    "sao-paulo": "São Paulo Futebol Clube",
    "sport": "Sport Club do Recife",
    "vasco": "Club de Regatas Vasco da Gama",
    "vitoria": "Esporte Clube Vitória",
}

COMP_WIKI_PAGES = {
    "serie-a": "Campeonato Brasileiro de Futebol - Série A",
    "cbf": "Confederação Brasileira de Futebol",
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: str):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = resp.read()
    with open(dest, "wb") as f:
        f.write(data)
    return len(data)


def get_wikipedia_logo_info(title: str):
    """
    Gets the main infobox/page image URL from pt.wikipedia.org (preferring SVG
    or high-res PNG).
    """
    # 1. Try pageimages with original image
    params = urllib.parse.urlencode({
        "action": "query",
        "titles": title,
        "prop": "pageimages",
        "piprop": "original|name",
        "redirects": 1,
        "format": "json",
    })
    url = f"https://pt.wikipedia.org/w/api.php?{params}"
    data = fetch_json(url)
    pages = data.get("query", {}).get("pages", {})
    for page in pages.values():
        orig = page.get("original", {})
        src = orig.get("source")
        if src:
            return src
    return None


def main():
    results = {"teams": {}, "competitions": {}}
    failed = []

    print("=== Downloading Competition Logos ===")
    for comp_id, wiki_title in COMP_WIKI_PAGES.items():
        try:
            src = get_wikipedia_logo_info(wiki_title)
            if not src:
                failed.append((comp_id, "no image found"))
                continue
            ext = ".svg" if src.lower().endswith(".svg") else ".png"
            dest = os.path.join(COMP_DIR, f"{comp_id}{ext}")
            size = download_file(src, dest)
            results["competitions"][comp_id] = f"/logos/competitions/{comp_id}{ext}"
            print(f"OK  {comp_id:15s} -> {ext} ({size} bytes) | {os.path.basename(src)}")
            time.sleep(0.25)
        except Exception as e:
            failed.append((comp_id, str(e)))
            print(f"ERR {comp_id:15s} -> {e}")

    print("\n=== Downloading Team Crests ===")
    for team_id, wiki_title in sorted(WIKI_PAGES.items()):
        try:
            src = get_wikipedia_logo_info(wiki_title)
            if not src:
                failed.append((team_id, "no image found"))
                print(f"MISS {team_id:16s}")
                continue
            lower = src.lower()
            if lower.endswith(".svg"):
                ext = ".svg"
            elif lower.endswith(".webp"):
                ext = ".webp"
            elif lower.endswith(".jpg") or lower.endswith(".jpeg"):
                ext = ".jpg"
            else:
                ext = ".png"
            dest = os.path.join(TEAMS_DIR, f"{team_id}{ext}")
            size = download_file(src, dest)
            results["teams"][team_id] = f"/logos/teams/{team_id}{ext}"
            print(f"OK  {team_id:16s} -> {ext} ({size} bytes) | {os.path.basename(src)}")
            time.sleep(0.2)
        except Exception as e:
            failed.append((team_id, str(e)))
            print(f"ERR {team_id:16s} -> {e}")

    print(f"\nSummary: {len(results['teams'])}/44 teams, {len(results['competitions'])}/2 competitions")
    if failed:
        print("Failed:", failed)

    # Save manifest for inspection
    with open("/tmp/logos-manifest.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
