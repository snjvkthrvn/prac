"""Self-host the Google Fonts used by Kural Vazhi.

Downloads the woff2 files for the families/weights in shell.html and writes
src/fonts.css with the files embedded as base64 data URIs, so index.html stays
a single file that works offline.

Deduplication: Google serves the same variable-font binary for several
weights. Identical blobs are merged into one @font-face with a font-weight
range. Noto Sans Tamil / Noto Serif Tamil keep only their tamil subset (Latin
is covered by Noto Sans). The full latin-ext subset is replaced by a
text-subset containing only the ISO-15919 diacritics the app prints.
Font licenses: SIL Open Font License 1.1.

Run:  uv run python tools/fetch_fonts.py
"""
import base64, hashlib, pathlib, re, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "src" / "fonts.css"
FAMILIES = ("family=Catamaran:wght@600;800"
            "&family=Noto+Sans:ital,wght@0,400;0,600;0,700;0,800;1,400"
            "&family=Noto+Sans+Tamil:wght@400;600"
            "&family=Noto+Serif+Tamil:wght@400;600")
TAMIL_FAMILIES = {"Noto Sans Tamil", "Noto Serif Tamil"}
DIACRITICS = "āīūēōṅṭṇṉṟḷḻśṣḵĀĪŪĒŌṀṄṬṆṈṞḶḺŚṢḴ"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()


def faces(css, default_subset=None):
    pairs = re.findall(r"/\*\s*([a-z-]+)\s*\*/\s*(@font-face\s*\{[^}]+\})", css)
    if not pairs and default_subset:
        pairs = [(default_subset, b) for b in re.findall(r"(@font-face\s*\{[^}]+\})", css)]
    for subset, block in pairs:
        fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        style = re.search(r"font-style:\s*(\w+)", block).group(1)
        weight = re.search(r"font-weight:\s*(\d+)", block).group(1)
        url = re.search(r"url\((https://[^)]+)\)", block).group(1)
        rng = re.search(r"unicode-range:\s*([^;]+);", block)
        yield {"subset": subset, "family": fam, "style": style, "weight": int(weight),
               "url": url, "range": rng.group(1) if rng else None, "block": block}


def main():
    css = get(f"https://fonts.googleapis.com/css2?{FAMILIES}&display=swap").decode()
    picked = []
    for f in faces(css):
        if f["family"] in TAMIL_FAMILIES and f["subset"] != "tamil":
            continue
        if f["subset"] == "latin-ext":
            continue  # replaced by the diacritics text-subset below
        if f["subset"] not in ("tamil", "latin"):
            continue
        picked.append(f)
    # diacritics-only latin-ext replacement for Noto Sans
    text = urllib.parse.quote(DIACRITICS)
    css2 = get(f"https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap&text={text}").decode()
    for f in faces(css2, "diacritics"):
        f["subset"] = "diacritics"
        picked.append(f)

    cache, groups = {}, {}
    for f in picked:
        data = cache.setdefault(f["url"], get(f["url"]))
        f["hash"] = hashlib.sha256(data).hexdigest()
        f["data"] = data
        key = (f["family"], f["style"], f["subset"], f["hash"])
        groups.setdefault(key, []).append(f)

    out, total = [], 0
    for (fam, style, subset, _h), fs in groups.items():
        weights = sorted({f["weight"] for f in fs})
        w = f"{weights[0]} {weights[-1]}" if len(weights) > 1 else str(weights[0])
        data = fs[0]["data"]
        total += len(data)
        b64 = base64.b64encode(data).decode()
        rng = fs[0]["range"]
        out.append(f"/* {subset} */\n@font-face {{\n  font-family: '{fam}';\n  font-style: {style};\n"
                   f"  font-weight: {w};\n  font-display: swap;\n  src: url(data:font/woff2;base64,{b64}) format('woff2');"
                   + (f"\n  unicode-range: {rng};" if rng else "") + "\n}")
    header = ("/* Self-hosted fonts, embedded as data URIs by tools/fetch_fonts.py so the page works offline.\n"
              "   Families: Catamaran, Noto Sans, Noto Sans Tamil, Noto Serif Tamil — SIL Open Font License 1.1.\n"
              "   Identical variable-font blobs are merged into one @font-face with a weight range. */\n")
    OUT.write_text(header + "\n".join(out) + "\n", encoding="utf-8")
    print(f"fonts.css: {len(out)} faces, {total // 1024} KB of woff2 before base64, {OUT.stat().st_size // 1024} KB written")


if __name__ == "__main__":
    main()
