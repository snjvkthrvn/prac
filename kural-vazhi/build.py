"""Build kural-vazhi/index.html from the files in src/.

The published page is a single self-contained HTML file. Edit the sources, then run:
    python3 build.py
"""
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "src"
JS_ORDER = ["tamil.js", "kurals.js", "kural-data.js", "units.js", "stories.js", "core.js", "hints.js",
            "script.js", "kural-page.js", "letters.js", "library.js", "player.js", "app.js"]
CSS_ORDER = ["style.css", "app.css"]


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


js = '"use strict";\n' + "\n".join(read(f).replace('"use strict";\n', "") for f in JS_ORDER)
css = "\n".join(read(f) for f in CSS_ORDER)
assert "</script" not in js.lower(), "a script must not contain a closing script tag"
page = read("shell.html").replace("/*CSS*/", css, 1).replace("/*JS*/", js, 1)
(HERE / "index.html").write_text(page, encoding="utf-8")
print(f"index.html: {len(page.encode('utf-8')) // 1024} KB")
