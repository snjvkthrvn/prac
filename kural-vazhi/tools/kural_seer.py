"""Regenerate SEER_OVERRIDES in src/library.js.

Source: uraikal (Zhagaram Labs, Apache License 2.0), traditional alakidu scansion.
Only kurals whose space-split token count is not 7 need an override; uraikal must
return exactly 7 seers and check_kural must report no problem for each.

Run:  uv run --with uraikal python tools/kural_seer.py
"""
import json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
DATA = HERE.parent / "src" / "kural-data.js"
LIB = HERE.parent / "src" / "library.js"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    src = DATA.read_text(encoding="utf-8")
    start = src.index("const KT=`") + len("const KT=`")
    rows = src[start:src.index("`;", start)].split("\n")
    from uraikal.yaappu import alakidu, check_kural
    import importlib.metadata as md
    print("uraikal", md.version("uraikal"))
    entries = []
    for i, row in enumerate(rows, 1):
        fields = row.split("|")
        toks = (fields[0] + " " + fields[1]).split()
        if len(toks) == 7:
            continue
        text = fields[0] + "\n" + fields[1]
        seers = [s for s, *_ in alakidu(text)]
        problems = check_kural(text)
        assert len(seers) == 7 and problems == [], (i, seers, problems)
        entries.append(f' {i}:[{",".join(json.dumps(s, ensure_ascii=False) for s in seers)}]')
    block = "const SEER_OVERRIDES={\n" + ",\n".join(entries) + "};"
    lib = LIB.read_text(encoding="utf-8")
    lib2, n = re.subn(r"const SEER_OVERRIDES=\{.*?\};", block, lib, count=1, flags=re.S)
    assert n == 1
    LIB.write_text(lib2, encoding="utf-8")
    print(block)


if __name__ == "__main__":
    main()
