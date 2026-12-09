"""Wiki task 8.7: Tasha's DM material (chapter 2 Group Patrons, chapter 4 Dungeon Master's Tools) from the text copy of the book
(reference/books/TCE.full.txt; prose is clean, tables mostly come out as rows in order with the number column dropped or split off).
SECTIONS: (page id, name, chapter, printed page, first line, last+1 line) (1-based txt lines).
build_pages() -> {id: page}; rulebook_dmg2.fix_dmg2 adds them and applies FIXES87 (rulebook_dmg2_fixes87.py)."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import txtbook  # noqa: E402

TXT = Path(__file__).resolve().parent.parent / "reference/books/TCE.full.txt"
PATRONS = "Group Patrons (Tasha's)"
SIDEKICKS = "Session Zero and Sidekicks (Tasha's)"
TOOLS = "DM Tools (Tasha's)"
PUZZLES = "Puzzles (Tasha's)"
SECTIONS = [
    ("tce-group-patrons", "Group Patrons", PATRONS, 83, 10112, 10244),
    ("tce-patron-academy", "Academy", PATRONS, 84, 10244, 10531),
    ("tce-patron-ancient-being", "Ancient Being", PATRONS, 86, 10531, 10817),
    ("tce-patron-aristocrat", "Aristocrat", PATRONS, 89, 10817, 11080),
    ("tce-patron-criminal-syndicate", "Criminal Syndicate", PATRONS, 91, 11080, 11360),
    ("tce-patron-guild", "Guild", PATRONS, 93, 11360, 11683),
    ("tce-patron-military-force", "Military Force", PATRONS, 96, 11683, 11960),
    ("tce-patron-religious-order", "Religious Order", PATRONS, 98, 11960, 12200),
    ("tce-patron-sovereign", "Sovereign", PATRONS, 100, 12200, 12453),
    ("tce-own-patron", "Being Your Own Patron", PATRONS, 103, 12453, 12501),
    ("tce-dm-tools", "Dungeon Master's Tools", SIDEKICKS, 139, 16869, 16893),
    ("tce-session-zero", "Session Zero", SIDEKICKS, 139, 16893, 17225),
    ("tce-sidekicks", "Sidekicks", SIDEKICKS, 142, 17225, 17369),
    ("tce-sidekick-expert", "Sidekick: Expert", SIDEKICKS, 142, 17369, 17523),
    ("tce-sidekick-spellcaster", "Sidekick: Spellcaster", SIDEKICKS, 144, 17523, 17835),
    ("tce-sidekick-warrior", "Sidekick: Warrior", SIDEKICKS, 146, 17835, 18016),
    ("tce-parleying", "Parleying with Monsters", TOOLS, 148, 18016, 18268),
    ("tce-environmental-hazards", "Environmental Hazards", TOOLS, 150, 18268, 18311),
    ("tce-supernatural-regions", "Supernatural Regions", TOOLS, 150, 18311, 18369),
    ("tce-region-blessed-radiance", "Blessed Radiance", TOOLS, 150, 18369, 18539),
    ("tce-region-far-realm", "Far Realm", TOOLS, 152, 18539, 18749),
    ("tce-region-haunted", "Haunted", TOOLS, 154, 18749, 18974),
    ("tce-region-infested", "Infested", TOOLS, 156, 18974, 19196),
    ("tce-region-mirror-zone", "Mirror Zone", TOOLS, 158, 19196, 19405),
    ("tce-region-psychic-resonance", "Psychic Resonance", TOOLS, 160, 19405, 19618),
    ("tce-region-unraveling-magic", "Unraveling Magic", TOOLS, 161, 19618, 19840),
    ("tce-magical-phenomena", "Magical Phenomena", TOOLS, 163, 19840, 19850),
    ("tce-phenomenon-eldritch-storms", "Eldritch Storms", TOOLS, 163, 19850, 19937),
    ("tce-phenomenon-emotional-echoes", "Emotional Echoes", TOOLS, 164, 19937, 19997),
    ("tce-phenomenon-enchanted-springs", "Enchanted Springs", TOOLS, 165, 19997, 20121),
    ("tce-phenomenon-magic-mushrooms", "Magic Mushrooms", TOOLS, 166, 20121, 20198),
    ("tce-phenomenon-mimic-colonies", "Mimic Colonies", TOOLS, 167, 20198, 20335),
    ("tce-phenomenon-primal-fruit", "Primal Fruit", TOOLS, 168, 20335, 20421),
    ("tce-phenomenon-unearthly-roads", "Unearthly Roads", TOOLS, 169, 20421, 20476),
    ("tce-natural-hazards", "Natural Hazards", TOOLS, 169, 20476, 20639),
    ("tce-puzzles", "Puzzles", PUZZLES, 171, 20639, 20800),
    ("tce-puzzle-creature-paintings", "Creature Paintings", PUZZLES, 172, 20800, 20922),
    ("tce-puzzle-reckless-steps", "Reckless Steps", PUZZLES, 173, 20922, 21132),
    ("tce-puzzle-skeleton-keys", "Skeleton Keys", PUZZLES, 175, 21132, 21260),
    ("tce-puzzle-all-that-glitters", "All That Glitters", PUZZLES, 176, 21260, 21482),
    ("tce-puzzle-eye-of-the-beholder", "Eye of the Beholder", PUZZLES, 177, 21482, 21650),
    ("tce-puzzle-four-by-four", "Four by Four", PUZZLES, 179, 21650, 21739),
    ("tce-puzzle-illusive-island", "Illusive Island", PUZZLES, 180, 21739, 21869),
    ("tce-puzzle-material-components", "Material Components", PUZZLES, 181, 21869, 22040),
    ("tce-puzzle-members-only", "Members Only", PUZZLES, 182, 22040, 22218),
    ("tce-puzzle-exact-change", "Exact Change", PUZZLES, 183, 22218, 22312),
    ("tce-puzzle-four-elements", "Four Elements", PUZZLES, 184, 22312, 22528),
    ("tce-puzzle-haunted-hallway", "Haunted Hallway", PUZZLES, 186, 22528, 22717),
    ("tce-puzzle-whats-on-the-menu", "What's on the Menu", PUZZLES, 187, 22717, 22926),
    ("tce-puzzle-handouts", "Puzzle Handouts", PUZZLES, 189, 22926, 23068),
]


def lines():
    return TXT.read_text(encoding="utf-8", errors="replace").split("\n")


HDR = re.compile(r"^(?:d(4|6|8|10|12|20)\s+)?(?:(?<=d\d\s)|)(\S.*)$")
HDRLINE = re.compile(r"^(?:d(4|6|8|10|12|20)\s+(\S.*)|(Desired Offering))\s*$")
ROWSTART = re.compile(r"^[\"“]?(\d{1,2})\s+(\S.*)$")
TERMINAL = re.compile(r"[.!?”\")]$")


def noise(t):
    """Page footers, captions in capitals, scan garbage."""
    if re.match(r"^\d{1,2}$", t) and int(t) <= 20:
        return False  # a row number alone
    if not t or txtbook.FOOT.match(t.replace("’", "'")) or (len(t) <= 2 and not t.isdigit()):
        return True
    letters = [c for c in t if c.isalpha()]
    if len(t) > 3 and sum(c.isalnum() for c in t) < len(t) // 2:
        return True
    return bool(letters) and len(letters) > 6 and sum(c.isupper() for c in letters) / len(letters) > 0.8 and not re.search(r"\d", t)


def caps_heading(t):
    words = t.split()
    letters = [c for c in t if c.isalpha()]
    return 1 <= len(words) <= 4 and len(letters) >= 3 and sum(c.islower() for c in letters) <= 1 and sum(c.isupper() for c in letters) >= 3 and not re.search(r"\d", t)


def read_table(L, i):
    """The d-table whose header line is L[i] -> (die, header, rows [[n, text]], index of the first line after it). A row starts with the next number; the
    lines after it (same paragraph, or after a page break when the row has not ended) are the rest of it. A heading in capitals after the last row ends it."""
    m = HDRLINE.match(L[i].strip())
    die = int(m.group(1) or 4)
    head = (m.group(2) or m.group(3)).strip()
    hdr_text = L[i].strip()
    rows = []
    open_row = False
    blank = True
    j = i + 1
    while j < len(L):
        t = L[j].strip()
        if not t:
            blank = True
            j += 1
            continue
        if t == hdr_text or (noise(t) and not caps_heading(t)):
            j += 1
            continue
        m2 = ROWSTART.match(t)
        nxt = len(rows) + 1
        if nxt <= die and ((m2 and int(m2.group(1)) == nxt) or t == str(nxt)):
            rows.append([str(nxt), m2.group(2).strip() if m2 else ""])
        elif not rows:
            break
        elif len(rows) == die and caps_heading(t):
            break
        elif rows[-1][1] == "":
            rows[-1][1] = t
        elif not blank or open_row or t[:1].islower() or t[:1] == ".":
            if len(rows) == die and blank and not (t[:1].islower() or t[:1] == "."):
                break
            rows[-1][1] += " " + t
        else:
            break
        open_row = bool(rows[-1][1]) and not TERMINAL.search(rows[-1][1])
        blank = False
        j += 1
    return die, head, rows, j


RANGE = re.compile(r"(?<![\d.])(\d{1,3})\s?[-\u2013\u2014]\s?(\d{2,3})(?!\d)")


def squash(t):
    return re.sub(r"[^a-z]", "", t.lower())


def d100_table(L, a, b, heading, tok_a=None, splits=(), stop=None, joins=()):
    """The effects table of a region / phenomenon: its rows are the paragraphs after the "<heading>" line (in order), its ranges are the "01-06" tokens
    found in the section (the text copy scatters them over the columns); a token the scan lost is filled in when the neighbours' step allows."""
    want = squash(heading)
    i0 = next((k for k in range(a - 1, b - 1) if squash(L[k]) == want), None)
    if i0 is None:
        raise SystemExit(f"d100 table {heading!r} not found")
    toks = []
    for k in range((tok_a or a) - 1, b - 1):
        for m in RANGE.finditer(L[k]):
            toks.append((int(m.group(1)), int(m.group(2)) or 100))
    paras, cur = [], []
    for k in range(i0 + 1, b - 1):
        t = L[k].strip()
        if stop and t.startswith(stop):
            break
        if not t:
            if cur:
                paras.append(" ".join(cur))
                cur = []
            continue
        if noise(t) and not caps_heading(t):
            continue
        cur.append(t)
    if cur:
        paras.append(" ".join(cur))
    rows = []
    for t in paras:
        t = RANGE.sub("", t)
        was_number = bool(re.match(r"^\d{1,2}\s+[A-Z]", t))
        t = re.sub(r"^\d{1,2}\s+(?=[A-Z])", "", t)
        t = re.sub(r"^(?:.{0,12}?\b)?d100\b\s*(?:Effect\b)?\s*", "", t)
        t = re.sub(r"\b(?:d100|Effect)\b", "", t, count=2) if re.match(r"^(?:d100|Effect)\b", t) else t
        t = re.sub(r"\s+", " ", t).strip()
        if len(t) < 25 and not (rows and (t[:1].islower() or t[:1] == "(" or t[:1].isdigit())):
            continue
        if rows and (t[:1].islower() or t[:1] == "(" or (t[:1].isdigit() and not was_number)):
            rows[-1] += " " + t  # the rest of a row the page or column cut in two
        else:
            rows.append(t)
    rows = [re.sub(r"\s+d\d+\s+\d+$", "", r) for r in rows]
    for mark in joins:  # a row the text copy cut in two: the paragraph starting with the marker belongs to the one before
        k = next((k for k, r in enumerate(rows) if r.startswith(mark)), None)
        if k is None or k == 0:
            raise SystemExit(f"d100 table {heading!r}: join marker not found: {mark!r}")
        rows[k - 1] += " " + rows[k]
        del rows[k]
    for mark in splits:  # two rows the text copy ran together: cut before the marker
        k = next((k for k, r in enumerate(rows) if mark in r), None)
        if k is None:
            raise SystemExit(f"d100 table {heading!r}: split marker not found: {mark!r}")
        a1, b1 = rows[k].split(mark, 1)
        rows[k : k + 1] = [a1.strip(), (mark + b1).strip()]
    return rows, sorted(set(toks))


def fill_ranges(toks, n):
    """Sorted (lo, hi) tokens -> contiguous ranges up to 100, filling what the scan lost between neighbours of an equal step."""
    out = []
    for lo, hi in toks:
        if out and lo <= out[-1][0]:
            continue
        out.append((lo, hi))
    full = []
    for k, (lo, hi) in enumerate(out):
        if lo != (full[-1][1] + 1 if full else 1):
            g0 = full[-1][1] + 1 if full else 1
            g1 = lo - 1
            wp = full[-1][1] - full[-1][0] + 1 if full else None
            wn = hi - lo + 1
            w = next((w for w in (wp, wn) if w and (g1 - g0 + 1) % w == 0), g1 - g0 + 1)
            x = g0
            while x <= g1:
                full.append((x, x + w - 1))
                x += w
        full.append((lo, hi))
    return full


def fmt(lo, hi):
    return "%02d\u2013%02d" % (lo, 0 if hi == 100 else hi) if (lo, hi) != (100, 100) else "00"


def cells(rows):
    return [[a, re.sub(r"\s+", " ", b)] for a, b in rows]


def parts_of2(lines, a, b):
    """txtbook.parts_of with one more rule: a blank line after a line that ends a sentence (or a colon) ends the paragraph, even when that line is as long as the others."""
    tb = txtbook
    parts, buf, pend_head = [], [], []
    ls = []
    for l in lines[a:b]:
        t = l.strip()
        if not t:
            ls.append(None)
            continue
        if tb.FOOT.match(t) or sum(c.isalnum() for c in t) < max(2, len(t) // 4):
            continue
        ls.append(t)
    width = sorted(len(l) for l in ls if l and len(l) > 40)
    full = width[int(len(width) * 0.6)] if width else 55

    def flush():
        nonlocal buf
        if buf:
            parts.append(" ".join(buf))
            buf = []

    def add(t):
        if buf and re.search(r"[A-Za-z]-$", buf[-1]) and t[:1].islower():
            buf[-1] = buf[-1][:-1] + t
        else:
            buf.append(t)

    for k, t in enumerate(ls):
        if t is None:
            nxt = next((u for u in ls[k + 1:] if u), "")
            if buf and tb.SENT.search(buf[-1]) and not nxt[:1].islower():
                flush()
            continue
        if tb.is_head(t):
            flush()
            if parts and isinstance(parts[-1], dict) and "head" in parts[-1] and pend_head:
                parts[-1]["head"] += " " + tb.title(t)
            else:
                parts.append({"head": tb.title(t)})
            pend_head = [t]
            continue
        pend_head = []
        add(t)
        if tb.SENT.search(t) and len(t) < full * 0.86:
            flush()
    flush()
    return parts


def prose_parts(L, a, b):
    """parts of L[a:b] with the d-tables read by read_table and put in their places."""
    out = []
    i = a
    seg = a
    while i < b:
        if HDRLINE.match(L[i].strip()) and i > a:
            die, head, rows, j = read_table(L, i)
            if len(rows) >= 2:
                out += parts_of2(L, seg, i)
                out.append({"table": [[f"d{die}", head]] + cells(rows)})
                i = seg = j
                continue
        i += 1
    out += parts_of2(L, seg, b)
    return out


BG = ["Acolyte", "Charlatan", "City Watch", "Clan Crafter", "Cloistered Scholar", "Courtier", "Criminal", "Entertainer", "Faction Agent", "Far Traveler", "Folk Hero", "Gladiator", "Guild Artisan", "Guild Merchant", "Haunted One", "Hermit", "Inheritor", "Investigator", "Knight", "Mercenary Veteran", "Noble", "Outlander", "Pirate", "Sage", "Sailor", "Soldier", "Urban Bounty Hunter", "Urchin", "Uthgardt Tribe Member", "Waterdhavian Noble", "Any"]
BGRE = "|".join(sorted((re.escape(b) for b in BG), key=len, reverse=True))


def role_table(t):
    """"Role Backgrounds Student Acolyte, Guild Artisan, Noble Groundskeeper Charlatan, ..." (the table the text copy ran together) -> rows."""
    body = re.sub(r"^Role Backgrounds\s*", "", t)
    rows = []
    pos = 0
    rx = re.compile(r"\s*(.*?)\s*\.?\s*((?:%s)(?:,\s*(?:%s))*)(?=\s+[A-Z][a-z]|\s*$)" % (BGRE, BGRE))
    while pos < len(body):
        m = rx.match(body, pos)
        if not m:
            raise SystemExit("role table: cannot read %r" % body[pos:pos + 60])
        rows.append([m.group(1).strip(), m.group(2)])
        pos = m.end()
    return {"table": [["Role", "Backgrounds"]] + rows}


def dehyphen(t):
    # "famil- ial" -> "familial"; a compound that already has hyphens keeps its own ("believed-to-be- deceased")
    return re.sub(r"\b([\w’']+(?:-[\w’']+)*)- ([a-z])", lambda m: m.group(1) + ("-" if "-" in m.group(1) else "") + m.group(2), t)


def quote(t):
    return t.replace("’", "'").replace("‘", "'")


BULLET = re.compile(r"(?:^|(?<=\s))(?:[e«•]|-)(?= [A-Z\"“])")


def bullets(x):
    """A paragraph whose list items the text copy ran together ("... e Should you ... e The players") -> one string per item."""
    if not BULLET.search(x):
        return [x]
    cut = [m.start() for m in BULLET.finditer(x)]
    pieces = ([x[: cut[0]].strip()] if cut[0] > 0 else []) + [x[a:b].strip() for a, b in zip(cut, cut[1:] + [len(x)])]
    return [("• " + re.sub(r"^(?:[e«•]|-) ", "", t)) if k >= (0 if cut[0] == 0 else 1) else t for k, t in enumerate(pieces)]


# words the scan ran together or misread, checked against the page images (tce87_vocab.py lists the candidates)
SLIPS = {
    "achance": "a chance", "acommon": "a common", "Adesecrated": "A desecrated", "Agallon": "A gallon", "Agem": "A gem", "alow": "a low",
    "asuccessful": "a successful", "atrap": "a trap", "avariety": "a variety", "Avessel": "A vessel", "hallis": "hall is", "ifnot": "if not",
    "itcan": "it can", "needto": "need to", "speakto": "speak to", "toAnchor": "to Anchor", "toits": "to its", "toyou": "to you", "wantto": "want to",
    "wispto": "wisp to", "youenter": "you enter", "You'enter": "You enter", "Youcan": "You can", "youcan": "you can", "your're": "you're",
    "eachofits": "each of its", "witha": "with a", "Aninventory": "An inventory", "aninventory": "an inventory", "itto": "it to", "viscidtears": "viscid tears",
    "untathomably": "unfathomably", "allowsitto": "allows it to", "callina": "call in a", "cantrip'for": "cantrip for", "fourelementals": "four elementals",
    "froat": "front", "isto": "is to", "mindbending": "mind-bending", "Acreature": "A creature", "pri- . mordial": "primordial", "Atoo-helpful": "A too-helpful",
    "chalara lenges": "challenges", "yau": "you", "l'd": "I'd", "Onecharacter": "One character", "onthe": "on the", "parch ment": "parchment",
    "patrOnage": "patronage", "reasuned": "reasoned", "Spelicaster": "Spellcaster", "anew": "a new", "acreature": "a creature", "acharacter": "a character", "Asa": "As a", "spiderclimb": "spider climb", "ora": "or a", "fora": "for a", "ina": "in a", "ona": "on a", "ofa": "of a", "ofits": "of its", "struggies": "struggles", "therag": "the rag",
}
SLIPRE = re.compile(r"\b(" + "|".join(sorted((re.escape(k) for k in SLIPS), key=len, reverse=True)) + r")\b")


HINTSPLIT = re.compile(r"(?<=[.!?:\u201d\"]) (?=(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) \([A-Za-z ,]+\) DC \d+\. )")


FOOTER = re.compile(r"(?:\d{2,3} )?CHAPTER \d (?:[|I] )?(?:DUNGEON MASTER['\u2019]S TOOLS|GROUP PATRONS)(?: \d{2,3})?\s*")


def tidy(parts):
    out = []
    for x in parts:
        if isinstance(x, str):
            x = dehyphen(quote(x))
            x = FOOTER.sub("", x).strip()
            if not x:
                continue
            x = SLIPRE.sub(lambda m: SLIPS[m.group(1)], x)
            x = re.sub(r"\b[Il]st\b", "1st", x)
            pieces = HINTSPLIT.split(x)
            if len(pieces) > 1:
                out += [t.strip() for t in pieces if t.strip()]
                continue
            m = re.match(r"^(Difficulty: (?:Easy|Medium|Hard)) (.+)$", x)
            if m:
                out += [m.group(1), m.group(2)]
                continue
            if x.startswith("Role Backgrounds "):
                x = role_table(x)
                out.append(x)
                continue
            m = re.match(r"^(\d+(?:st|nd|rd|th)-level \w+ feature) (.+)$", x)
            if m:
                out += [m.group(1), m.group(2)]
                continue
            out += bullets(x)
        elif "head" in x:
            h = quote(x["head"])
            if re.match(r"^Tasha\b", h) or len(h.split()) >= 6:
                continue  # the signature of the epigraph, a picture caption
            if out and isinstance(out[-1], dict) and out[-1].get("head") == h:
                continue
            out.append({"head": h})
        elif "table" in x:
            out.append({"table": [[FOOTER.sub("", SLIPRE.sub(lambda m: SLIPS[m.group(1)], dehyphen(quote(c)))).strip() for c in r] for r in x["table"]]})
        else:
            out.append(x)
    return out


# lines of a section the text copy mixed from two columns or two pages: CUTS[id] = [(first line starts with, last line starts with)] are removed (both included);
# TAILS[id] = regex whose match at the end of a line is removed (the table's cells beside the prose)
CUTS = {
    "tce-sidekick-expert": [("Experts, Lert", "A WINGED KOBOLD")],
    "tce-sidekick-spellcaster": [("THE SPELLCASTER", "146")],
    "tce-sidekick-warrior": [("WARRIORS, LEFT", "147")],
    "tce-phenomenon-mimic-colonies": [("Mimic CoLony", "formed. It reverts")],
}
TAILS = {
    "tce-sidekick-expert": r"(?:\s+(?:Level Bonus Features|(?:[1Il]st|2nd|ard|\d{1,2}th|[IVl]th|ith|lth|Vth)\s+(?!level\b)\S.*)|\s+Proficiency|\s+THE EXPERT|\s+\u2122)\s*$",
}


def section_lines(L, pid, a, b):
    L = list(L)
    for first, last in CUTS.get(pid, []):
        i = next((k for k in range(a - 1, b - 1) if L[k].strip().startswith(first)), None)
        if i is None:
            raise SystemExit(f"{pid}: cut start not found: {first!r}")
        j = next((k for k in range(i, b - 1) if L[k].strip().startswith(last)), None)
        if j is None:
            raise SystemExit(f"{pid}: cut end not found: {last!r}")
        for k in range(i, j + 1):
            L[k] = ""
    if pid in TAILS:
        rx = re.compile(TAILS[pid])
        for k in range(a - 1, b - 1):
            L[k] = rx.sub("", L[k])
    return L


def build_pages():
    L0 = lines()
    res = {}
    for pid, name, chapter, page, a, b in SECTIONS:
        L = section_lines(L0, pid, a, b)
        parts = special_parts(L, pid, a, b)
        if parts is None:
            parts = prose_parts(L, a - 1, b - 1)
        if parts and isinstance(parts[0], dict) and "head" in parts[0]:
            parts = parts[1:]
        parts = tidy(parts)
        res[pid] = {"left": [], "id": pid, "name": name, "chapter": chapter, "under": None, "book": "TCE", "page": page, "text": parts}
    return res


def check(res):
    """Every d-table must have as many rows as its die."""
    bad = []
    for pid, p in res.items():
        for x in p["text"]:
            if isinstance(x, dict) and "table" in x:
                t = x["table"]
                m = re.match(r"^d(\d+)$", t[0][0])
                if m and int(m.group(1)) <= 20 and len(t) - 1 != int(m.group(1)):
                    bad.append((pid, t[0], len(t) - 1))
    return bad



# the effects tables of the supernatural regions and magical phenomena: section id -> (heading line, first line holding its range tokens or None, splits, stop, ranges)
REGIONS = {
    "tce-region-blessed-radiance": ("BLESSED RADIANCE EFFECTS", 18268, (), None, None),
    "tce-region-far-realm": ("FAR REALM EFFECTS", None, ("Unintelligible murmurings", "Creatures in the region can\u2019t leave it"), None, ["01-09", "10-18", "19-27", "28-36", "37-45", "46-54", "55-63", "64-72", "73-79", "80-85", "86-90", "91-95", "96-00"]),
    "tce-region-haunted": ("HAUNTED EFFECTS", None, ("A nonviolent but unsettling ghost", "During the next night, one sleeping character"), None, None),
    "tce-region-infested": ("INFESTED EFFECTS", None, ("Dung-colored bugs cover the ground", "Countless tiny, bloodsucking"), None, None),
    "tce-region-mirror-zone": ("MIRROR ZONE EFFECTS", None, (), None, None),
    "tce-region-psychic-resonance": ("PSYCHIC RESONANCE EFFECTS", None, ("For 1 hour, each creature in the region gains the ability to communicate",), "AWAKEN ANYTHING", None),
    "tce-region-unraveling-magic": ("UNRAVELING MAGIC EFFECTS", None, ("The region becomes a dead-magic zone", "One random creature in the region must succeed on a DC 15 Dexterity", "One random creature in the region that has ex- pended spell slots regains"), None, None),
}


def region_table(L, pid):
    sec = {x[0]: x for x in SECTIONS}[pid]
    head, tok_a, splits, stop, ranges = REGIONS[pid]
    rows, toks = d100_table(L, sec[4], sec[5], head, tok_a, splits, stop)
    if ranges:
        rs = ranges
    else:
        rs = [f"{lo:02d}-{hi % 100:02d}" for lo, hi in fill_ranges(toks, len(rows))]
    if len(rs) != len(rows):
        raise SystemExit(f"{pid}: {len(rows)} effects but {len(rs)} ranges: {rs}")
    return {"table": [["d100", "Effect"]] + [[r.replace("-", "\u2013"), t] for r, t in zip(rs, rows)]}


# effects tables without ranges (the die numbers come from the order of the rows): section id -> (heading line as the scan prints it, die, header cells, splits)
NUMBERED = {
    "tce-phenomenon-enchanted-springs": ("ENCHANTED SPRING EFFECTS", 12, ("d12", "Effect"), ("Bathing in the spring covers a creature with a glow-", "A creature that touches or drinks the water of this spring develops"), ("Every sentence the creature speaks",)),
    "tce-phenomenon-magic-mushrooms": ("MACIC MUSHROOM EFFECTS", 10, ("d10", "Effect"), ("The creature can understand and speak all lan-",), ()),
}


def numbered_table(L, pid):
    sec = {x[0]: x for x in SECTIONS}[pid]
    head, die, header, splits, joins = NUMBERED[pid]
    rows, _ = d100_table(L, sec[4], sec[5], head, None, splits, None, joins)
    if len(rows) != die:
        raise SystemExit(f"{pid}: {len(rows)} effects, a d{die} needs {die}")
    return {"table": [list(header)] + [[str(k), t] for k, t in enumerate(rows, 1)]}


# text after a region's table (a sidebar): section id -> first line of it (the text runs to the end of the section)
AFTER = {"tce-region-psychic-resonance": "AWAKEN ANYTHING"}
BEFORE = {
    "tce-region-blessed-radiance": [
        "The grace of the Upper Planes touches this region. Consider rolling on the Blessed Radiance Effects table when the following circumstances occur in the region:",
        "\u2022 A creature succeeds on a saving throw compelled by the abilities of a fiend or an undead",
        "\u2022 A creature is the target of a cleric or paladin spell of 3rd level or higher",
        "\u2022 A creature scores a critical hit against a fiend or an undead",
        "\u2022 A creature experiences an epiphany or inspiring triumph in the service of righteousness or in defiance of wickedness",
        {"head": "Blessed Radiance Effects"},
    ],
}


def special_parts(L, pid, a, b):
    """The pages with an effects table: the prose before it, the table (rows from the paragraphs, ranges from the scattered tokens), the text after it."""
    if pid not in REGIONS and pid not in NUMBERED:
        return None
    head = (REGIONS.get(pid) or NUMBERED[pid])[0]
    i0 = next((k for k in range(a - 1, b - 1) if squash(L[k]) == squash(head)), None)
    if i0 is None:
        raise SystemExit(f"{pid}: heading {head!r} not found")
    before = BEFORE.get(pid) or prose_parts(L, a - 1, i0 + 1)
    before = [re.sub(r" ?\b\d{2}-\d{2}\b", "", x) if isinstance(x, str) else x for x in before]
    table = region_table(L, pid) if pid in REGIONS else numbered_table(L, pid)
    after = []
    if pid in AFTER:
        j = next(k for k in range(i0, b - 1) if L[k].strip().startswith(AFTER[pid]))
        after = prose_parts(L, j, b - 1)
    return before + [table] + after


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    import json

    r = build_pages()
    print("bad tables:", check(r))
    ids = sys.argv[1:] or list(r)
    for pid in ids:
        p = r[pid]
        print("=====", pid, p["name"], p["page"])
        for x in p["text"]:
            print(json.dumps(x, ensure_ascii=False)[:260] if not isinstance(x, str) else "  " + x[:260])
