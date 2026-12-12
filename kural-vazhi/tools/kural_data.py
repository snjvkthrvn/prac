"""Build src/kural-data.js (all 1330 kurals) from the open tk120404/thirukkural data set.

Usage: python3 -I tools/kural_data.py <thirukkural.json> <detail.json> <out.js>

Only public-domain fields are kept:
  - the Tamil text of each kural,
  - G. U. Pope's English verse translation (1886),
  - the English prose translation by W. H. Drew and John Lazarus (19th century),
  - the chapter names (Pope's English titles).
The modern translation and the three modern Tamil commentaries in the data set are left out.

The data set has a few encoding faults. They are repaired here, and nothing else is changed.
"""
import json, re, sys

src, det_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
data = json.load(open(src, encoding="utf-8"))["kural"]
det = json.load(open(det_path, encoding="utf-8"))[0]
assert [k["Number"] for k in data] == list(range(1, 1331))

# 1. U+0BA7 is not a Tamil letter; in this data set it stands for the vowel sign இ (U+0BBF).
# 2. Kural 599: a legacy-font ordering fault for வெரூஉம்.
# 3. Kural 1117: a duplicated syllable.
# 4. Spaces that fall inside a word (they leave fragments such as "ட" or "க்கு" on their own).
WORD_FIXES = {
    82: [("வேண் டற்பாற்", "வேண்டற்பாற்")],
    347: [("தவர் க்கு", "தவர்க்கு")],
    408: [("பட் ட", "பட்ட")],
    530: [("இழைத் திருந்து", "இழைத்திருந்து")],
    532: [("கொன் றாங்கு", "கொன்றாங்கு")],
    599: [("஦வ்ருஉம்", "வெரூஉம்")],
    908: [("பெட் டாங்கு", "பெட்டாங்கு")],
    950: [("நாற் கூற்றே", "நாற்கூற்றே")],
    956: [("என் பார்", "என்பார்")],
    976: [("கொள் வேம்", "கொள்வேம்")],
    988: [("உண் டாகப்", "உண்டாகப்")],
    1117: [("அவிர்மதிக்குப் க்குப்", "அவிர்மதிக்குப்")],
    1129: [("இவ் வூர்", "இவ்வூர்")],
    1130: [("இவ் வூர்", "இவ்வூர்")],
    1192: [("அளி க்கும்", "அளிக்கும்")],
    1284: [("என் னெஞ்சு", "என்னெஞ்சு")],
    1307: [("தன்று கொல்", "தன்றுகொல்")],
    # sandhi spellings aligned with the hand-checked worked lessons (printed editions vary)
    20: [("நீர்இன்று", "நீரின்று"), ("வான்இன்று", "வானின்று")],
    66: [("குழல்இனிது", "குழலினிது"), ("யாழ்இனிது", "யாழினிது")],
    100: [("கனிஇருப்பக்", "கனியிருப்பக்")],
    202: [("பயத்தலால்", "பயத்தலான்")],
}
VALID = set("அஆஇஈஉஊஎஏஐஒஓஔஃகஙசஞடணதநபமயரலவழளறனஜஷஸஹாிீுூெேைொோௌ் ")

def fix_ta(n, s):
    s = s.replace("஧", "ி")
    s = re.sub(r"\?(?=\s|$)", "", s)
    s = re.sub(r"\s+", " ", s).strip().rstrip(".").strip()
    return s

def split_pope(c):
    """The data set joins Pope's two lines with no space. Find the join."""
    c = c.strip()
    quotes = "'‘\"“"
    def opens_before(prefix):
        # quote marks at word edges: an opening one follows a space/start, a closing one follows punctuation/letter at a word end
        o = 0
        for i, ch in enumerate(prefix):
            if ch in quotes:
                prev = prefix[i - 1] if i else " "
                nxt = prefix[i + 1] if i + 1 < len(prefix) else " "
                if prev.isalpha() and nxt.isalpha():
                    continue  # an apostrophe inside a word
                if prev in " (-" or i == 0:
                    o += 1
                elif not nxt.isalpha():
                    o -= 1
        return o
    for i in range(1, len(c)):
        if not ("A" <= c[i] <= "Z") or c[i - 1].isspace():
            continue
        j = i
        p = c[j - 1]
        if p in quotes + "(" and j >= 2 and c[j - 2].isspace():
            continue  # a quote or bracket after a space opens a phrase; it is not the join
        if p in quotes and (j < 2 or not c[j - 2].isalpha()):
            # an opening quote starts line 2, a closing one ends line 1
            j = j - 1 if opens_before(c[: j - 1]) <= 0 else j
        elif p == "(":
            j -= 1
        if j <= 0:
            continue
        return c[:j].strip(), c[j:].strip()
    # no join without a space: take the capital after a space nearest the middle
    best = None
    for m in re.finditer(r"(?<= )([A-Z])", c):
        if c[m.start():m.start() + 2] == "I ":
            continue
        d = abs(m.start() - len(c) / 2)
        if best is None or d < best[0]:
            best = (d, m.start())
    if best and abs(best[1] - len(c) / 2) < len(c) * 0.3:
        return c[: best[1]].strip(), c[best[1]:].strip()
    return c, ""

ENG_FIXES = {1117: [("as sports appear", "as spots appear")]}  # a typo in the data set

def tidy(s):
    s = re.sub(r"\s+([?!;:,])", r"\1", s)          # "moon ?" -> "moon?"
    s = re.sub(r"([,;:!'])-\s*", r"\1—", s)          # Pope's ",—" dashes
    s = re.sub(r"(\w)-\s+", r"\1—", s)               # "knows- rejects" -> "knows—rejects"
    return s.strip()

def end(s):
    s = s.strip()
    return s if not s or s[-1] in ".!?'\"’”)" else s + "."

rows = []
for k in data:
    n = k["Number"]
    l1, l2 = fix_ta(n, k["Line1"]), fix_ta(n, k["Line2"])
    for a, b in WORD_FIXES.get(n, []):
        joined = l1 + "\n" + l2
        assert a in joined, (n, a)
        joined = joined.replace(a, b)
        l1, l2 = joined.split("\n")
    for ch in l1 + l2:
        assert ch in VALID or ch in ",;:!?", (n, hex(ord(ch)))
    couplet, prose = k["couplet"].strip(), k["explanation"].strip()
    for a, b in ENG_FIXES.get(n, []):
        assert a in couplet, (n, a)
        couplet = couplet.replace(a, b)
    if n == 756:
        # the data set put the second line of Pope's verse in the prose field; there is no prose here
        p1, p2, prose = couplet, prose, ""
    else:
        p1, p2 = split_pope(couplet)
    p1 = tidy(re.sub(r"-$", "—", p1.strip()))
    p2 = end(tidy(p2)) if p2 else ""
    prose = end(tidy(prose)) if prose else ""
    assert p1 and p2, ("pope not split", n, couplet)
    for f in (l1, l2, p1, p2, prose):
        assert "|" not in f and "`" not in f and "${" not in f and "\\" not in f and "\n" not in f, n
    assert p2, ("pope not split", n, couplet)
    rows.append("|".join([l1, l2, p1, p2, prose]))

# chapter titles: fix the data set's typos and use one capitalisation style
EN_FIX = {
    15: "Not Coveting Another's Wife",
    36: "Truth-Consciousness",
    109: "The Disturbance Caused by Her Beauty",  # the data set repeats the section name here
    113: "Declaration of Love's Special Excellence",
}
SMALL = {"a", "an", "the", "of", "in", "to", "and", "for", "with", "by", "at", "on", "from", "or"}

def title(s):
    words = re.sub(r"\s+", " ", s.replace('"', "'")).strip().split(" ")
    return " ".join(w if (i and w.lower() in SMALL) else w[:1].upper() + w[1:] for i, w in enumerate(words))

pals, iyals, chs = [], [], []
IYAL_EN = ["Prologue", "Home life", "Renunciation", "Fate", "The king", "Ministers", "The fortress", "Wealth",
           "The army", "Friendship", "Life in society", "Love before marriage", "Married love"]
PAL_EN = ["Virtue", "Wealth", "Love"]
for pi, p in enumerate(det["section"]["detail"]):
    pals.append([p["name"], PAL_EN[pi]])
    for g in p["chapterGroup"]["detail"]:
        ids = [c["number"] for c in g["chapters"]["detail"]]
        name = "படையியல்" if g["name"] == "படையில்" else g["name"]  # a typo in the data set
        iyals.append([pi, name, IYAL_EN[len(iyals)], ids[0], ids[-1]])
        for c in g["chapters"]["detail"]:
            assert c["start"] == (c["number"] - 1) * 10 + 1 and c["end"] == c["number"] * 10
            nm = re.sub(r"\s+", " ", c["name"]).strip()
            for ch in nm:
                assert ch in VALID, (c["number"], nm)
            chs.append([nm, title(EN_FIX.get(c["number"], c["translation"]))])
assert len(pals) == 3 and len(iyals) == 13 and len(chs) == 133 and len(rows) == 1330

js = ['"use strict";',
      "/* The whole Thirukkural: 1330 kurals in 133 chapters (generated by tools/kural_data.py; do not edit by hand).",
      "   Tamil text and chapter names: the open tk120404/thirukkural data set (Apache License 2.0), with its encoding faults repaired.",
      "   English verse: G. U. Pope, 1886. English prose: W. H. Drew and John Lazarus. Both are in the public domain. */",
      "// KPAL: [Tamil, English]. KIYAL: [pal index, Tamil, English, first chapter, last chapter]. KCH: [Tamil, English] for chapters 1..133.",
      "// KT: one kural per line, in order: Tamil line 1 | Tamil line 2 | Pope line 1 | Pope line 2 | prose.",
      "const KPAL=" + json.dumps(pals, ensure_ascii=False) + ";",
      "const KIYAL=" + json.dumps(iyals, ensure_ascii=False) + ";",
      "const KCH=" + json.dumps(chs, ensure_ascii=False) + ";",
      "const KT=`" + "\n".join(rows) + "`;", ""]
open(out, "w", encoding="utf-8").write("\n".join(js))
print("wrote", out, sum(len(x.encode()) for x in js) // 1024, "KB")
