"""Build src/mantiram-data.js (all 3,047 mantirams of Tirumular's Tirumantiram)
from the Tamil Wikisource / Thiruvavaduthurai Adheenam & Project Madurai UTF-8 texts.

Usage:
    python tools/mantiram_data.py <wikisource_dir> <out.js>

Only open / public-domain material is included:
  - the Tamil text of Vinayagar Kappu and all 3,047 four-line mantirams
    (Payiram + Tantirams 1–9),
  - the 230 traditional Adhikaram (section) titles in Tamil, paired with
    concise English section titles written for this study edition.
Modern copyrighted English verse translations are excluded.

Repairs applied transparently here:
  1. Legacy TSCII->Unicode converter faults in Tantirams 1–2 where 'ரி' became
     'ா\\u0ba2' (so ோ\\u0ba2 -> ேரி, ொ\\u0ba2 -> ெரி, ா\\u0ba2 -> ரி) and 'முந்_று' -> 'முந்நூறு'.
  2. Four doubled vowel-sign typos (871 மதியுைம், 924 மசுாரத்தில், 1458 றூாழி, 1900 முத்திரைை),
     and minor digit/punctuation/bidi stray marks from Wikisource transcription.
  3. Exact consecutive duplicate of verse 689 removed; verses 851 and 2359 restored
     from Project Madurai (PM0009 / PM0010) so numbering 1..3,047 matches the standard
     3,047-verse reference edition without gaps.
  4. Thirty-one verses where a <br /> line break between four-foot (kaliviruttam) lines
     was omitted are split cleanly into their four metrical lines.
"""
import hashlib, json, pathlib, re, sys

ORDER = [
    (0, "பாயிரம்", "Prologue",
     "Invocation, Vedas and Agamas, Nandi lineage, Tirumular's story",
     "canon_திருமந்திரம்__பாயிரம்.wiki"),
    (1, "முதலாம் தந்திரம்", "First Tantiram",
     "Impermanence, non-harming, love is Shiva, learning and right conduct",
     "canon_திருமந்திரம்__முதலாம் தந்திரம்.wiki"),
    (2, "இரண்டாம் தந்திரம்", "Second Tantiram",
     "Shiva's five cosmic acts, mythic allegories and the ripening of souls",
     "03_திருமந்திரம்__இரண்டாம் தந்திரம்.wiki"),
    (3, "மூன்றாம் தந்திரம்", "Third Tantiram",
     "Eight-limbed Ashtanga Yoga, breath, attention, the body and subtle arts",
     "canon_திருமந்திரம்__மூன்றாம் தந்திரம்.wiki"),
    (4, "நான்காம் தந்திரம்", "Fourth Tantiram",
     "Ajapa mantra, Tiruvambala Chakram, Shakti and sacred diagrams",
     "canon_திருமந்திரம்__நான்காம் தந்திரம்.wiki"),
    (5, "ஐந்தாம் தந்திரம்", "Fifth Tantiram",
     "Suddha Saivam, the four paths (Chariya, Kriya, Yoga, Jnana) and descent of grace",
     "06_திருமந்திரம்__ஐந்தாம் தந்திரம்.wiki"),
    (6, "ஆறாம் தந்திரம்", "Sixth Tantiram",
     "The Shiva-Guru, knower-knowledge-known, tapam, sacred ash and ripeness",
     "01_திருமந்திரம்__ஆறாம் தந்திரம்.wiki"),
    (7, "ஏழாம் தந்திரம்", "Seventh Tantiram",
     "Six adharas, inner and outer Lingam, body as temple, senses and true guru",
     "05_திருமந்திரம்__ஏழாம் தந்திரம்.wiki"),
    (8, "எட்டாம் தந்திரம்", "Eighth Tantiram",
     "States of consciousness, Pati-Pasu-Pasam unity, Mahavakyas and clarity",
     "04_திருமந்திரம்__எட்டாம் தந்திரம்.wiki"),
    (9, "ஒன்பதாம் தந்திரம்", "Ninth Tantiram",
     "Panchakshara, cosmic dance, dawn of jnana, twilight sayings and silent samadhi",
     "07_திருமந்திரம்__ஒன்பதாம் தந்திரம்.wiki"),
]

KAPPU = [
    "ஐந்து கரத்தனை யானை முகத்தனை",
    "இந்து இளம்பிறை போலும் எயிற்றனை",
    "நந்தி மகன்றனை ஞானக் கொழுந்தினைப்",
    "புந்தியில் வைத்தடி போற்றுகின் றேனே",
]

# Verses present in the standard 3,047-verse Project Madurai / Kazhagam numbering
VERSE_851 = [
    "எய்து மதிக்கலை சூக்கத்தி லேறியே",
    "எய்துவ தூலம் இருவகைப் பக்கத்துள்",
    "எய்துங் கலைபோல ஏறி இறங்குமாந்",
    "துய்யது சூக்கத்து தூலத்த காயமே",
]
VERSE_2359 = [
    "ஆயு மலரின் அணிமலர் தன்மேலே",
    "பாய இதழ்கள் பதினாறும் அங்குள",
    "தூய அறிவு சிவானந்த மாகியே",
    "போய அறிவாய்ப் புணர்ந்திருந் தானே",
]

# English section titles for all 230 Adhikarams (indexed 1..230 in canonical order)
EN_TITLES = [
    # Payiram (1..9)
    "In Praise of God",
    "The Greatness of the Vedas",
    "The Greatness of the Agamas",
    "The Guru Lineage",
    "The Story of Tirumular",
    "Humility Before the Assembly",
    "The Scope of the Tirumantiram",
    "History of the Guru Monastery",
    "Order of the Threefold Deities",
    # Tantiram 1 (10..33)
    "Spiritual Counsel",
    "Impermanence of the Body",
    "Impermanence of Wealth",
    "Impermanence of Youth",
    "Impermanence of Life",
    "Non-Killing",
    "Abstaining from Flesh",
    "Not Desiring Another's Spouse",
    "Folly of Lustful Infatuation",
    "Poverty",
    "Sacred Fire Rites",
    "Conduct of the Wise",
    "Faults of Unjust Rule",
    "The Blessing of Rain",
    "The Excellence of Giving",
    "The Way of the Virtuous",
    "The Way of Those Without Virtue",
    "Possessing Love (Love Is Shiva)",
    "Shiva Knows Those Who Love",
    "Learning",
    "Listening and Settling in Wisdom",
    "Unlearnedness",
    "Impartiality and Equanimity",
    "Abstaining from Intoxicants",
    # Tantiram 2 (34..58)
    "Sage Agastya and Southern Wisdom",
    "Eight Heroic Deeds of Shiva",
    "Origin of the Lingam",
    "Daksha's Sacrifice",
    "Cosmic Dissolution",
    "Granting the Sudarshana Discus",
    "Bones and the Begging Skull",
    "Searching for Beginning and End",
    "Universal Creation",
    "Cosmic Preservation",
    "Cosmic Reabsorption",
    "Veiling Power (Tirobhava)",
    "Bestowal of Grace (Anugraha)",
    "Formation of Life in the Womb",
    "Three Classes of Living Souls",
    "Those Worthy to Receive",
    "Those Unworthy to Receive",
    "Sacred Waters Within and Without",
    "Dishonouring the Temple",
    "Downward-Facing Vision",
    "Reviling Shiva",
    "Reviling the Guru",
    "Reviling Devotees",
    "Patience and Forbearance",
    "Seeking the Company of the Great",
    # Tantiram 3 (59..79)
    "Eight-Limbed Yoga (Ashtanga Yoga)",
    "Yama — Ethical Restraints",
    "Niyama — Inner Observances",
    "Asana — Steady Posture",
    "Pranayama — Regulation of Breath",
    "Pratyahara — Gathering Attention Inward",
    "Dharana — Single-Pointed Fixing",
    "Dhyana — Sustained Contemplation",
    "Samadhi — Unwavering Absorption",
    "Fruits of the Eight Limbs",
    "The Eightfold Attainments (Ashtama Siddhi)",
    "Order of the Subtle Breath-Kalas",
    "Preserving the Embodied Instrument",
    "The Wheel of Time",
    "Measuring the Span of Life",
    "Flow of Breath by Days of the Week",
    "Inauspicious Directions by Day",
    "Khechari Yoga — Inner Space",
    "Pariyanga Yoga — Sublimation of Union",
    "Amuri Dharanai — Nectar of Stillness",
    "Chandra Yoga — The Lunar Current",
    # Tantiram 4 (80..92)
    "Ajapa — The Unspoken Breath-Mantra",
    "Tiruvambala Chakram — Diagram of Sacred Space",
    "Inner Worship (Archana)",
    "The Nine Fire-Pits (Navakundam)",
    "Aspects of Shakti — Tripurai Chakram",
    "Bhairavi Mantra",
    "Purna Shakti — Fulness of Power",
    "Container and Contained (Adhara & Adheya)",
    "Eroli Chakram — Diagram of Radiant Ascent",
    "Bhairava Chakram",
    "Shambhavi Mandala Chakram",
    "Bhuvanapati Chakram",
    "Navakkari Chakram — Nine-Syllable Diagram",
    # Tantiram 5 (93..112)
    "Pure Shaivism (Suddha Saivam)",
    "Impure Shaivism (Asuddha Saivam)",
    "Path Shaivism (Marga Saivam)",
    "Rigorous Pure Shaivism",
    "Chariya — Outer Service",
    "Kriya — Intimate Worship",
    "Yoga — Inner Union",
    "Jnana — Direct Knowing",
    "Sanmargam — The True Path",
    "Sakamargam — Path of the Companion",
    "Satputramargam — Path of the True Child",
    "Dasamargam — Path of the Servant",
    "Salokam — Abiding in the Divine Realm",
    "Samipam — Nearness to the Divine",
    "Sarupam — Likeness to the Divine",
    "Sayujyam — Indivisible Union",
    "Descent of Grace (Saktinipatham)",
    "Critique of Sectarian Blindness",
    "Formless Reality (Nirakaram)",
    "Inner Paths of Worship",
    # Tantiram 6 (113..126)
    "Vision of the Shiva-Guru",
    "Attaining the Sacred Feet",
    "Knower, Knowing and Known",
    "Renunciation",
    "Tapam — Disciplined Austerity",
    "False Austerity",
    "Wisdom Born of Grace",
    "Counterfeit Guise",
    "Garb of True Austerity",
    "Sacred Ash (Tiruniru)",
    "Emblem of Wisdom",
    "Form of Shiva",
    "The Unripe Seeker",
    "The Ripe Seeker",
    # Tantiram 7 (127..164)
    "The Six Subtle Centres (Six Adharas)",
    "Cosmic Lingam (Anda Lingam)",
    "Embodied Lingam (Pinda Lingam)",
    "Sadashiva Lingam",
    "Atma Lingam — The Soul as Shrine",
    "Jnana Lingam — Wisdom as Shrine",
    "Shiva Lingam",
    "Living Transmission (Sampradaya)",
    "Treasury of Divine Grace",
    "Light of Grace",
    "Worship of Shiva (Heart as Great Temple)",
    "Worship of the Guru",
    "Honouring the Wise in Community",
    "Greatness of Devotees",
    "Mindful Conduct in Eating",
    "Alms and Simplicity",
    "Seals of Attention (Mudras)",
    "Absorption in the Inner Cave",
    "Rites of Final Stillness",
    "Subtle Potency (Bindu)",
    "Mastery of Vital Energy",
    "Cosmic Sun (Anda Adittan)",
    "Bodily Sun (Pinda Adittan)",
    "Sun of the Mind (Mana Adittan)",
    "Sun of Wisdom (Jnana Adittan)",
    "Sun of Shiva (Shiva Adittan)",
    "Nature of the Bound Soul — Vital Breath",
    "Purusha — The Indwelling Person",
    "Jiva — The Individual Life",
    "Pasu — The Tethered Soul",
    "Bodhan — The Awakening Knower",
    "How Hard the Five Senses Are to Tame",
    "How to Govern the Five Senses",
    "Marks of a False Teacher",
    "Way of the True Teacher",
    "Hypocritical Conduct",
    "Compassion Over Human Ruin",
    "Beneficial Counsel (Hitopadesam)",
    # Tantiram 8 (165..207)
    "Fivefold Sheaths Within the Body",
    "Laying Down the Body",
    "States of Consciousness — Downward States",
    "Middle Waking State",
    "The Six Pathways (Adhvas)",
    "Pure Waking and Beyond",
    "Kevala, Sakala and Suddha States",
    "Transcendent Consciousness (Paravastha)",
    "Three Gunas and Beyond Gunas",
    "Macrocosm and Microcosm",
    "The Eleventh Seat of Consciousness",
    "Mingling and Transcendence",
    "Spotless Awareness (Nirmalavastha)",
    "Dawn of Pure Knowing",
    "Six Culminations of Wisdom (Arantam)",
    "Non-Separation of Pati, Pasu and Pasam",
    "Knowing Source and Crown",
    "Three Faults of Mind",
    "Threefold States of Being",
    "Threefold Transcendence",
    "Marks of the Supreme",
    "Threefold Turiya (Fourth State)",
    "Threefold Liberation",
    "Threefold Essential Nature",
    "Three Inner Instruments",
    "Threefold Void and 'That Thou Art'",
    "Threefold Expanse of Stillness",
    "Conditioning of Cause and Effect",
    "Deep Inner Peace (Upashantam)",
    "Not Speaking Ill Behind Others' Backs",
    "Eight-Petalled Lotus and States of Mind",
    "Nine States and Nine Identifications",
    "Pure and Impure Perception",
    "Critique of False Claims to Liberation",
    "Threefold Way of Reading Pointers",
    "The Great Sayings (Mahavakyas)",
    "All-Absorbing Awareness",
    "Truthfulness",
    "Conduct of the Wise Knower",
    "Uprooting Craving",
    "Depth of Devotion",
    "Abiding in Liberation",
    "Self-Examination and Testing",
    # Tantiram 9 (208..230)
    "Vision of the Guru's Abode",
    "Vision of the Wisdom-Guru",
    "Absorption in Pranava",
    "Inner Light",
    "Gross Five-Syllable Mantra",
    "Subtle Five-Syllable Mantra",
    "Supremely Subtle Five-Syllable Mantra",
    "Vision of the Cosmic Dance",
    "Attaining Boundless Space",
    "Dawn of Wisdom (Jnanodayam)",
    "Being, Consciousness and Bliss",
    "Rising of One's True Nature",
    "Law of Prior Action (Karma & Ripening)",
    "Vision of Shiva",
    "Vision of Shiva's Essential Nature",
    "Modes of Liberation and Actionless Freedom",
    "Twilight Sayings (Sunya Sambhashanai)",
    "Silent Absorption (Mauna Samadhi)",
    "Measured Beauty of Sacred Speech",
    "Nature of Those United in Truth",
    "Hymns of Praise",
    "Omnipresence",
    "Benediction",
]

WORD_FIXES = {
    5: [("அவனொடுடொப்", "அவனொடுஒப்")],
    14: [("கடந்துநினின்", "கடந்துநின்")],
    23: [("வன்னிககு", "வன்னிக்கு")],
    26: [("தொடர்ந்துனின்", "தொடர்ந்துநின்")],
    163: [("முந்_று", "முந்நூறு")],
    854: [("அத்திற் னின்றமை", "அத்தில் நின்றமை")],
    871: [("மதியுைம்", "மதியும்")],
    924: [("மசுாரத்தில்", "மகாரத்தில்")],
    1458: [("றூாழி", "றூழி")],
    1604: [("மாமருந்த தாவதும்", "மாமருந் தாவதும்")],
    1823: [("பிரானாற்கு வாயிகோ", "பிரானார்க்கு வாய்கோ")],
    1900: [("முத்திரைை", "முத்திரை")],
    2037: [("தளைக்கொன்ற்", "தளைக்கொன்று")],
    2376: [("குளளன", "குள்ளன")],
}

# Explicit 4-line repairs for verses where <br /> tags were omitted or shifted
LINE_OVERRIDES = {
    1829: [
        "அத்த னவதீர்த்த மாடும் பரிசுகேள்",
        "ஒத்தமெய்ஞ் ஞானத் துயர்ந்தார் பதத்தைச்",
        "சுத்தம தாக விளக்கித் தெளிக்கவே",
        "முத்தியா மென்றுநம் மூலன் மொழிந்ததே",
    ],
    2026: [
        "அஞ்சுள சிங்கம் அடவியில் வாழ்வன",
        "அஞ்சும்போய் மேய்ந்துதம் அஞ்சக மேபுகும்",
        "அஞ்சின் உகிரும் எயிறும் அறுத்திட்டால்",
        "எஞ்சா திறைவனை எய்தலு மாமே",
    ],
    2741: [
        "உம்பரிற் கூத்தனை உத்தமக் கூத்தனைச்",
        "செம்பொற் றிருமன்றுட் சேவகக் கூத்தனைச்",
        "சம்பந்தக் கூத்தனைத் தற்பரக் கூத்தனை",
        "இன்புற நாடியென் அன்பில்வைத் தேனே",
    ],
}

VALID = set("அஆஇஈஉஊஎஏஐஒஓஔஃகஙசஞடணதநபமயரலவழளறனஜஷஸஹஶாிீுூெேைொோௌ் -")


def fix_text(s):
    # Remove bidi / zero-width chars
    s = re.sub(r"[\u200b-\u200f\u202a-\u202e\ufeff]", "", s)
    # Repair legacy TSCII->Unicode 'ரி' glyph corruption
    s = s.replace("ோ\u0ba2", "ேரி").replace("ொ\u0ba2", "ெரி").replace("ா\u0ba2", "ரி")
    # Remove stray leading digits or slashes
    s = re.sub(r"^\d+\s+", "", s)
    s = s.replace("/", " ")
    # Remove trailing duplicate fragments after a full stop (e.g. "யாமே. னாறுடன்...")
    if "." in s:
        left, right = s.split(".", 1)
        if left.strip().endswith(("மே", "தே", "ரே", "னே", "ளே", "வே", "யே", "றே", "லே")):
            s = left
        else:
            s = s.replace(".", " ")
    # Strip remaining punctuation outside Tamil words
    s = re.sub(r"[,;:!?()'\"‘’“”।.]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def split_merged_lines(vnum, lines):
    if vnum in LINE_OVERRIDES:
        return LINE_OVERRIDES[vnum]
    if len(lines) == 4:
        return lines
    if len(lines) == 3:
        # Find the one line with >= 7 words (two 4-seer lines merged)
        idx = max(range(3), key=lambda i: len(lines[i].split()))
        toks = lines[idx].split()
        if len(toks) >= 6:
            mid = 4 if len(toks) == 8 else len(toks) // 2
            a, b = " ".join(toks[:mid]), " ".join(toks[mid:])
            return lines[:idx] + [a, b] + lines[idx + 1 :]
    raise ValueError(f"Cannot split verse {vnum}: {lines}")


def clean_heading(h):
    # Strip leading "12." local number and normalize whitespace
    m = re.match(r"^(\d+)\s*\.\s*(.+)$", h.strip())
    assert m, f"Heading without number: {h}"
    local_n = int(m.group(1))
    name = re.sub(r"\s*,\s*", ", ", re.sub(r"\s+", " ", m.group(2)).strip())
    return local_n, name


def build(ws_dir, out_path):
    ws = pathlib.Path(ws_dir)
    assert len(EN_TITLES) == 230, f"Expected 230 English titles, got {len(EN_TITLES)}"

    chapters = []  # [tanIdx, localNum, taName, enName, startV, endV]
    verses = []    # (tanIdx, chIdx1Based, lines4)

    for tid, t_ta, t_en, t_theme, fn in ORDER:
        txt = (ws / fn).read_text(encoding="utf-8")
        txt = re.sub(r"\{\{header.*?\}\}", "", txt, flags=re.S)
        txt = re.sub(r"\{\{[^}]+\}\}", "", txt)
        if tid == 0:
            idx = txt.find("===1.கடவுள் வாழ்த்து===")
            assert idx >= 0
            txt = txt[idx:]

        tokens = re.split(
            r"(?m)(^={2,4}\s*.+?\s*={2,4}\s*$|^\s*\d{1,4}\s*\.?\s*(?:<br\s*/?>)?\s*\.*)",
            txt,
        )
        cur_ch_idx = None
        prev_lines = None
        prev_raw_num = None
        i = 1
        while i < len(tokens):
            tok = tokens[i].strip()
            body = tokens[i + 1] if i + 1 < len(tokens) else ""
            i += 2
            hm = re.match(r"^(={2,4})\s*(.+?)\s*\1$", tok)
            if hm:
                lvl, htext = len(hm.group(1)), hm.group(2).strip()
                if lvl == 3:
                    local_n, ta_name = clean_heading(htext)
                    ch_num = len(chapters) + 1
                    en_name = EN_TITLES[ch_num - 1]
                    chapters.append([tid, local_n, ta_name, en_name, 0, 0])
                    cur_ch_idx = ch_num
                continue
            nm = re.match(r"^(\d{1,4})", tok)
            if not nm:
                continue
            raw_num = int(nm.group(1))
            parts = re.split(r"<br\s*/?>|\n", body)
            lines = [fix_text(re.sub(r"<[^>]+>", "", p)) for p in parts]
            lines = [l for l in lines if l]

            # Skip exact consecutive duplicate 689 in Wikisource
            if raw_num == 689 and prev_raw_num == 689 and lines == prev_lines:
                continue
            prev_raw_num, prev_lines = raw_num, lines

            # Inject missing verse 851 right at start of Chandra Yoga (before 852)
            if tid == 3 and raw_num == 852 and len(verses) == 850:
                verses.append((tid, cur_ch_idx, list(VERSE_851)))

            # Inject verse 2359 right after 2358 in Tantiram 8 so 1..3047 aligns
            if tid == 8 and len(verses) == 2358:
                verses.append((tid, cur_ch_idx, list(VERSE_2359)))

            vnum = len(verses) + 1
            lines = split_merged_lines(raw_num if vnum >= 2360 else vnum, lines)
            # Apply word fixes checked by canonical or raw verse number
            for key in {vnum, raw_num}:
                for a, b in WORD_FIXES.get(key, []):
                    joined = "\n".join(lines)
                    if a in joined:
                        lines = joined.replace(a, b).split("\n")

            assert len(lines) == 4, (vnum, raw_num, lines)
            for l in lines:
                for ch in l:
                    assert ch in VALID, f"Invalid char in verse {vnum}: {ch!r} ({hex(ord(ch))}) in {l!r}"
                assert "|" not in l and "`" not in l and "${" not in l and "\\" not in l, vnum
            verses.append((tid, cur_ch_idx, lines))

    assert len(chapters) == 230, f"Expected 230 chapters, got {len(chapters)}"
    assert len(verses) == 3047, f"Expected 3047 verses, got {len(verses)}"

    # Populate start/end verse numbers per chapter and verify contiguity
    for idx, (tid, ch_idx, _) in enumerate(verses, 1):
        ch = chapters[ch_idx - 1]
        if ch[4] == 0:
            ch[4] = idx
        ch[5] = idx

    for idx, ch in enumerate(chapters):
        assert ch[4] > 0 and ch[5] >= ch[4], f"Empty chapter {idx+1}: {ch}"
        if idx == 0:
            assert ch[4] == 1
        else:
            assert ch[4] == chapters[idx - 1][5] + 1, f"Gap between ch {idx} and {idx+1}"
        for c in ch[2]:
            assert c in VALID or c == ",", f"Invalid char in chapter {idx+1}: {c!r} in {ch[2]!r}"
    assert chapters[-1][5] == 3047

    # Build MTAN: [ta, en, theme, firstCh, lastCh, firstVerse, lastVerse]
    mtan = []
    for tid, t_ta, t_en, t_theme, _ in ORDER:
        t_chs = [i + 1 for i, c in enumerate(chapters) if c[0] == tid]
        mtan.append([
            t_ta, t_en, t_theme,
            t_chs[0], t_chs[-1],
            chapters[t_chs[0] - 1][4], chapters[t_chs[-1] - 1][5],
        ])

    rows = ["|".join(lines) for _, _, lines in verses]
    js = [
        '"use strict";',
        "/* The whole Tirumantiram of Tirumular: 3,047 mantirams across Payiram and 9 Tantirams, in 230 sections",
        "   (generated by tools/mantiram_data.py; do not edit by hand).",
        "   Tamil text and section titles: Tamil Wikisource (Thiruvavaduthurai Adheenam text, CC BY-SA 4.0 / public-domain classical text)",
        "   cross-checked against Project Madurai (PM0004, PM0009, PM0010), with legacy TSCII conversion faults repaired.",
        "   English section titles are study labels written for Tirumantira Vazhi. */",
        "// MKAPPU: 4 lines of Vinayagar Kappu.",
        "// MTAN: [Tamil, English, theme, firstCh, lastCh, firstVerse, lastVerse] for books 0..9 (0 = Payiram, 1..9 = Tantirams 1..9).",
        "// MCH: [tanIndex, localNum, Tamil, English, startVerse, endVerse] for chapters 1..230.",
        "// MT: one mantiram per line (1..3047): line 1 | line 2 | line 3 | line 4.",
        "const MKAPPU=" + json.dumps(KAPPU, ensure_ascii=False) + ";",
        "const MTAN=" + json.dumps(mtan, ensure_ascii=False) + ";",
        "const MCH=" + json.dumps(chapters, ensure_ascii=False) + ";",
        "const MT=`" + "\n".join(rows) + "`;",
        "",
    ]
    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    data = "\n".join(js).encode("utf-8")
    out.write_bytes(data)
    print(f"wrote {out} ({len(data) // 1024} KB, {len(rows)} verses, {len(chapters)} chapters)")
    print("sha256:", hashlib.sha256(data).hexdigest().upper())


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2])
