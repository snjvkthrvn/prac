"""Build kural-vazhi/index.html from the files in src/.

The published page is a single self-contained HTML file that works offline
(fonts are embedded by tools/fetch_fonts.py). Edit the sources in src/, then run:
    python3 build.py            # regenerate index.html
    python3 build.py --check    # fail if index.html is out of sync or sources are inconsistent
"""
import pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "src"
JS_ORDER = ["tamil.js", "kurals.js", "kural-data.js", "core.js", "method.js", "sounds.js", "letters.js",
            "library.js", "kural-page.js", "player.js", "sitting.js", "progress.js", "app.js"]
CSS_ORDER = ["fonts.css", "style.css", "app.css"]


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def build_page():
    on_disk_js = {p.name for p in SRC.glob("*.js")}
    on_disk_css = {p.name for p in SRC.glob("*.css")}
    assert set(JS_ORDER) == on_disk_js, f"JS_ORDER mismatch: missing={sorted(on_disk_js - set(JS_ORDER))} extra={sorted(set(JS_ORDER) - on_disk_js)}"
    assert set(CSS_ORDER) == on_disk_css, f"CSS_ORDER mismatch: missing={sorted(on_disk_css - set(CSS_ORDER))} extra={sorted(set(CSS_ORDER) - on_disk_css)}"
    seen = {}
    for name in JS_ORDER:
        text = read(name)
        for m in re.finditer(r"(?m)^(?:function|class)\s+([A-Za-z_$][\w$]*)", text):
            assert m.group(1) not in seen, f"duplicate top-level name {m.group(1)} in {name} and {seen[m.group(1)]}"
            seen[m.group(1)] = name
        # comma-separated declarations (let a=1,b=2): these are single-line in this
        # codebase, so scan only the declaration's first line at depth 0
        for m in re.finditer(r"(?m)^(?:const|let|var)\s+", text):
            line = text[m.end():text.find("\n", m.end())]
            depth, quote, ids, cur = 0, None, [], ""
            for ch in line:
                if quote:
                    if ch == quote:
                        quote = None
                elif ch in "'\"":
                    quote = ch
                elif ch in "([{":
                    depth += 1
                elif ch in ")]}":
                    depth -= 1
                elif depth == 0 and ch == ",":
                    ids.append(cur); cur = ""; continue
                elif depth == 0 and ch == ";":
                    break
                cur += ch
            ids.append(cur)
            for seg in ids:
                nm = re.match(r"\s*([A-Za-z_$][\w$]*)", seg)
                if nm:
                    assert nm.group(1) not in seen, f"duplicate top-level name {nm.group(1)} in {name} and {seen[nm.group(1)]}"
                    seen[nm.group(1)] = name
    js = '"use strict";\n' + "\n".join(read(f).replace('"use strict";\n', "") for f in JS_ORDER)
    css = "\n".join(read(f) for f in CSS_ORDER)
    assert "</script" not in js.lower(), "a script must not contain a closing script tag"
    shell = read("shell.html")
    assert "/*CSS*/" in shell and "/*JS*/" in shell, "shell.html is missing /*CSS*/ or /*JS*/"
    page = shell.replace("/*CSS*/", css, 1).replace("/*JS*/", js, 1)
    assert "/*CSS*/" not in page and "/*JS*/" not in page, "placeholder was not consumed"
    return page


def main():
    page = build_page()
    data = page.encode("utf-8")
    if "--check" in sys.argv:
        current = (HERE / "index.html").read_bytes()
        assert current == data, "index.html is out of sync with src/ (run python3 build.py)"
        print(f"index.html in sync: {len(data) // 1024} KB")
        return
    (HERE / "index.html").write_bytes(data)
    print(f"index.html: {len(data) // 1024} KB")


if __name__ == "__main__":
    main()
