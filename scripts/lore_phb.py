"""Player lore from the PHB: the race write-ups (printed pp. 18-43, before each "<Race> Traits") and the class openers (before each "Class Features").
Read from the PDF's own lines (phbpages.page_lines: the fonts tell the headings, the quote and the sidebars apart, and the opening quotes
that PHB.pages.json leaves out are there), cleaned with the same helpers as the Rules pages.
  python scripts/lore_phb.py --raw            readable dump of what was read (to check against the page images)
  python scripts/lore_phb.py --write          writes public/lore-2014.json
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
sys.stdout.reconfigure(encoding="utf-8")
import phbpages as P
import rulebook as R

ROOT = Path(__file__).resolve().parent.parent
PAGES = {p["page"]: p["pdf"] for p in json.loads((ROOT / "reference/books/PHB.pages.json").read_text(encoding="utf-8")) if p.get("page")}

# printed page of the race's first page (the opening has the big title and the quote) and its traits heading
RACES = {
    "dwarf": (18, "Dwarf Traits"), "elf": (21, "Elf Traits"), "halfling": (26, "Halfling Traits"), "human": (29, "Human Traits"),
    "dragonborn": (32, "Dragonborn Traits"), "gnome": (35, "Gnome Traits"), "halfElf": (38, "Half-Elf Traits"),
    "halfOrc": (40, "Half- Orc Traits"), "tiefling": (42, "Tiefling Traits"),
}
CLASSES = {
    "barbarian": 46, "bard": 51, "cleric": 56, "druid": 64, "fighter": 70, "monk": 76,
    "paladin": 82, "ranger": 89, "rogue": 94, "sorcerer": 99, "warlock": 105, "wizard": 112,
}
CLASS_END = re.compile(r"you gain the following class features|^Class ?Features$", re.I)


def blocks(pdf0, stop):
    """[(kind, text)] from pdf page pdf0 on: paragraphs ("text"), headings ("h2/h3/h4") and "small" (sidebar / quote), until stop(kind, text, pdf) is true."""
    out, cur, pdf = [], None, pdf0
    while True:
        done = False
        for kind, text, y, ind in P.page_lines(pdf):
            if stop(kind, text, pdf):
                done = True
                break
            if kind in ("h2", "h3", "h4"):
                cur = None
                if out and out[-1][0] == kind and kind != "h4":
                    out[-1] = (kind, out[-1][1] + " " + text)  # a heading that wrapped
                else:
                    out.append((kind, text))
                continue
            k = "small" if kind == "small" else "text"
            if cur is not None and out[-1][0] == k and not ind:
                out[-1] = (k, out[-1][1] + " " + text)
            else:
                out.append((k, text))
                cur = True
        if done:
            return out
        pdf += 1
        if pdf > pdf0 + 6:
            raise SystemExit(f"no stop found from pdf {pdf0}")


SOFT = [("incom ing", "incoming"), ("them assed", "the massed"), ("proclaim s", "proclaims"), ("incom prehension", "incomprehension"), ("hab-itations", "habitations"),
        ("A sm odeus", "Asmodeus"), ("Hickm an", "Hickman"), ("Am blecrown", "Amblecrown"), ("selfcontrol", "self-control"), ("shorterlived", "shorter-lived"),
        ("scrim ped", "scrimped"), ("whom isuses", "who misuses"), ("weaponsm iths", "weaponsmiths"), ("Loopm ottin", "Loopmottin"), ("Ram ondo", "Ramondo"),
        ("Akm enos", "Akmenos"), ("Skam os", "Skamos"), ("unassum ing", "unassuming"), ("com promise", "compromise"), ("com mon", "common"), ("Gnom es", "Gnomes"), ("m essages", "messages"), ("naturekeen", "nature—keen"), ("gnome' smother", "gnome's mother"), ("nicknam es", "nicknames"), ("Tim bers", "Timbers"), ("Am non", "Amnon"), ("harm less", "harmless"), ("ofGruumsh", "of Gruumsh"), ("scam sand heists", "scams and heists"), ("such a sTorm,", "such as Torm,"), ("com m union", "communion"), ("com m unity", "community"), ("two ores", "two orcs"), ("orc s—", "orcs—"), ("com forts", "comforts"), ("overcom es", "overcomes"), ("perform ers", "performers"), ("dream ing", "dreaming"), ("em bossing", "embossing"), ("som etim es", "sometimes"), ("som etimes", "sometimes"), ("etim es", "etimes"), ("tribes som etim es", "tribes sometimes"), ("sim m ers", "simmers"), ("yo u", "you"), ("em boldens", "emboldens"), ("accom plice", "accomplice"), ("crow d's", "crowd's"), ("aw orld", "a world"), ("them ocking", "the mocking"), ("Som e half", "Some half"), ("M arches", "Marches"), ("Rom ero", "Romero"), ("glisten-ing", "glistening"), ("Ha u g ht y but G r ac io us", ""), ("the ores he", "the orcs he")]
_vocab = None
_counts = {}


def vocab():
    """Words the books themselves use (3 times or more), for joining the scan's kerning splits ("com m unal", "Them onks")."""
    global _vocab
    if _vocab is None:
        from collections import Counter

        c = Counter()
        for b in ("PHB", "DMG", "XGE", "TCE", "MM"):
            for p in json.loads((ROOT / f"reference/books/{b}.pages.json").read_text(encoding="utf-8")):
                c.update(w.lower() for w in re.findall(r"[A-Za-z]+", p["text"]))
        for name in ("wiki-text-2014.json", "srd-spells.json", "srd-monsters.json", "spell-text-2014.json", "srd-items.json"):
            f = ROOT / "public" / name
            if f.exists():
                c.update(w.lower() for w in re.findall(r"[A-Za-z]+", f.read_text(encoding="utf-8")))
        _vocab = {w for w, n in c.items() if n >= 3 and len(w) > 1} | {"a", "i"}
        _counts.update(c)
    return _vocab


TOK = re.compile(r"^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$")


def unsplit(s):
    V = vocab()
    w = s.split(" ")
    out, i = [], 0
    while i < len(w):
        m = TOK.match(w[i])
        n = TOK.match(w[i + 1]) if i + 1 < len(w) else None
        if m and n and not m.group(3):
            x, y = m.group(2), n.group(2)
            xl, yl = x.lower(), y.lower()
            if i + 2 < len(w) and len(yl) == 1 and yl == "m" and TOK.match(w[i + 2]):
                z = TOK.match(w[i + 2])
                zl = z.group(2).lower()
                if (xl + "m" + zl) in V and (zl not in V or _counts.get(xl + "m" + zl, 0) >= 5 * _counts.get(zl, 1)):
                    out.append(m.group(1) + x + "m" + z.group(2) + z.group(3))
                    i += 3
                    continue
            if yl == "s" and len(xl) >= 5 and _counts.get(xl + "s", 0) >= 3 and not n.group(3).startswith("'"):
                out.append(m.group(1) + x + "s" + n.group(3))
                i += 2
                continue
            if len(yl) == 1 and yl in "mn":
                if i + 2 < len(w) and TOK.match(w[i + 2]):
                    z = TOK.match(w[i + 2])
                    zl = z.group(2).lower()
                    if (yl + zl) in V and (zl not in V or _counts.get(yl + zl, 0) >= 5 * _counts.get(zl, 1)):
                        out.append(w[i])
                        out.append(n.group(2) + z.group(2) + z.group(3))
                        i += 3
                        continue
                out.append(w[i])
                i += 1
                continue
            cx, cy, cxy = _counts.get(xl, 0), _counts.get(yl, 0), _counts.get(xl + yl, 0)
            if (cx <= 1 and cy <= 1 and len(xl) > 1 and len(yl) > 1 and y[0].islower() and (min(len(xl), len(yl)) <= 3 or xl.endswith("m"))) or (len(x) == 1 and x in "MRWGSTHCBFDEKLNOPQUVXYZ" and y[0].islower() and cy <= 1):
                out.append(m.group(1) + x + y + n.group(3))
                i += 2
                continue
            if cxy >= 3 and min(cx, cy) < 60 and cxy >= min(cx, cy) and len(xl) > 1 and len(yl) > 1:
                out.append(m.group(1) + x + y + n.group(3))
                i += 2
                continue
            if (xl + yl) in V and (xl not in V or yl not in V or (len(yl) <= 2 and xl + yl in V and len(xl) >= 3 and yl in ("m", "em", "ing", "ed", "ly"))):
                out.append(m.group(1) + x + y + n.group(3))
                i += 2
                continue
            if _counts.get(xl[-1] + yl, 0) >= 5 * max(1, _counts.get(yl, 0)) and xl[:-1] in V and xl[-1] in "mn":
                out.append(m.group(1) + x[:-1] + " " + x[-1] + y + n.group(3))
                i += 2
                continue
        out.append(w[i])
        i += 1
    return " ".join(out)


def hyphens(s):
    """"be- hind" (a word broken at a line end) -> "behind"; "close- knit" -> "close-knit"."""
    vocab()
    def fix(m):
        x, y = m.group(1), m.group(2)
        return x + y if _counts.get((x + y).lower(), 0) >= 3 else x + "-" + y
    return re.sub(r"([A-Za-z]+)- ([a-z]+)", fix, s)


def tidy(s):
    s = unsplit(hyphens(re.sub(r"\s+", " ", s).strip()))
    s = R.clean_all(s)
    for x, y in SOFT:
        s = s.replace(x, y)
    s = s.replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", s).strip()


def squash(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def md_paragraphs(pdf0, pdf1):
    """The cleaner text file's paragraphs for the printed pages whose PDF page is pdf0..pdf1 (a paragraph cut by a page break is joined)."""
    pg = {p["page"]: p["text"] for p in json.loads((ROOT / "reference/books/PHB.pages.json").read_text(encoding="utf-8")) if p.get("page")}
    paras = []
    for n in sorted(pg):
        if pdf0 <= PAGES[n] <= pdf1:
            for p in re.split(r"\n\s*\n", pg[n]):
                p = re.sub(r"\s+", " ", p).strip()
                if p:
                    paras.append(p)
    return R.join_broken(paras)


TABLE_ROW = re.compile(r"^(\d+(st|nd|rd|th)\b|Level\b|Proficiency\b|Bonus\b|[-—+\d ]+$|Spell ?Slots|Spells? Known|Cantrips|Known$|Sorcery|Points|1st 2nd|Slot Level|Invocations|Rages|Rage Damage|Ki Points|Martial Arts|Sneak Attack Features|Origin$|Thieves)")


def lines_of(pdf0, stop):
    """(kind, text) for every line from pdf page pdf0 until stop(kind, text) is true; returns the lines and the PDF page it stopped on."""
    out, pdf = [], pdf0
    while pdf <= pdf0 + 8:
        for kind, text, y, ind in P.page_lines(pdf):
            if stop(kind, text):
                return out, pdf
            out.append((kind, text))
        pdf += 1
    raise SystemExit(f"no stop found from pdf {pdf0}")


def dash_pairs(lines):
    """Word pairs the PDF sets with an em dash ("treasure—for"); the text file has a hyphen there."""
    text = " ".join(t for k, t in lines)
    return {(x.lower(), y.lower()) for x, y in re.findall(r"([A-Za-z]+)\s?—\s?([A-Za-z]+)", text)}


def fix_dashes(p, pairs):
    def f(m):
        return f"{m.group(1)}—{m.group(2)}" if (m.group(1).lower(), m.group(2).lower()) in pairs else m.group(0)

    return re.sub(r"([A-Za-z]+) ?-\s?([A-Za-z]+)", f, p)


def build(lines, paras, tables=False):
    """Order the file's paragraphs by where they sit in the PDF's reading order, with the PDF's own headings between them.
    Returns [(kind, text)] and the paragraphs that could not be placed."""
    sq, starts = "", []
    for kind, text in lines:
        starts.append(len(sq))
        sq += squash(text)
    items, lost, seen = [], [], 0
    for i, (kind, text) in enumerate(lines):
        if kind in ("h2", "h3", "h4"):
            items.append((starts[i], kind, text))
    pairs = dash_pairs(lines)
    for p in paras:
        p = fix_dashes(p, pairs)
        key = squash(p)[:26]
        if len(key) < 12 or (tables and TABLE_ROW.match(p.strip())):
            continue
        pos = sq.find(key)
        if pos < 0:
            lost.append(p)
            continue
        items.append((pos + 0.5, "text", p))
    items.sort(key=lambda x: x[0])
    return [(k, t) for _, k, t in items], lost


def race_parts(key):
    p0, _ = RACES[key]
    pdf0 = PAGES[p0]
    lines, pdf1 = lines_of(pdf0, lambda k, t: k.startswith("h") and t.replace(" ", "").endswith("Traits") and not t.startswith("Racial"))
    front = []
    for kind, text in lines:
        if kind == "h3" and front is not None:
            break
        front.append((kind, text))
    body = [l for l in lines if l not in front]
    parts, lost = build(body, md_paragraphs(pdf0, pdf1))
    return front, parts, lost


def class_parts(key):
    pdf0 = PAGES[CLASSES[key]]
    lines, pdf1 = lines_of(pdf0, lambda k, t: bool(CLASS_END.search(t)))
    parts, lost = build(lines, md_paragraphs(pdf0, pdf1), tables=True)
    return parts, lost


def dump(name, parts, lost=(), front=()):
    print(f"\n######## {name}")
    for k, t in front:
        print(f"FRONT {k:6}| {tidy(t)[:140]}")
    for k, t in parts:
        print(f"{k:6}| {tidy(t)[:140]}")
    for p in lost:
        print(f"LOST  | {p[:100]}")


HEADFIX = {
    "ABroad Spectrum": "A Broad Spectrum", "ALife of Danger": "A Life of Danger", "AShady Living": "A Shady Living", "ATimeless Perspective": "A Timeless Perspective",
    "Gods ,Gold ,and Clan": "Gods, Gold, and Clan", "Long Memory ,Long Grudges": "Long Memory, Long Grudges", "Half- Orc Names": "Half-Orc Names",
    "Creating a Wizard __________": "Creating a Wizard", "Small and Pr a": "Small and Practical",
}
NAMES = re.compile(r"""\s*((?:(?:Male|Female|Clan|Child|Childhood|Family|Adult|Infernal|Orc|["“]Virtue["”])\s+)*(?:Names?|Nicknames)(?:\s*\([^)]*\))?):\s*""")
ORD = re.compile(r"^(\d+(st|nd|rd|th)\b|\d+d\d+|The (Barbarian|Bard|Cleric|Druid|Fighter|Monk|Paladin|Ranger|Rogue|Sorcerer|Warlock|Wizard)$|—$|a$)")


def tablish(p):
    p = p.strip()
    return bool(TABLE_ROW.match(p) or re.search(r"\b\d+(st|nd|rd|th) [+\d]", p) or (len(p) < 40 and not p.endswith((".", "!", "?", "”", '"', ":"))))


def finish(parts, name, kind):
    """[(kind, text)] from build() -> clean sections. Drops the table's debris, the file's copies of the headings and the class's own title."""
    heads = [squash(HEADFIX.get(t, t)) for k, t in parts if k in ("h2", "h3", "h4") and not ORD.match(t.strip())]
    out = []
    for k, t in parts:
        t = HEADFIX.get(t, t) if k.startswith("h") else t
        if k.startswith("h"):
            if ORD.match(t.strip()) or squash(t) == squash(name) or squash(t) == "classfeatures":
                continue
            out.append(["head" if k != "h4" else "sub", tidy(t)])
            continue
        if squash(t) in (squash("creating a " + name), squash("creating an " + name)):
            if not any(o[0] == "head" and squash(o[1]) == squash(t) for o in out):
                out.append(["head", "Creating a " + name.capitalize()])
            continue
        if squash(t) in heads or (kind == "class" and tablish(t)) or squash(t) in ("classfeatures",):
            continue
        out.append(["text", tidy(t)])
    # a "Creating a Monk" heading in capitals / a heading the PDF read as text may be missing: the first "Creating" text is the heading
    return out


GLUE = [r"^-[A-Z][^,]*, [A-Za-z ]+? (?=[a-z])", r"^A f f able and Positive ", r"^(Dwarf|Gnome|Elf|Halfling|Human|Dragonborn|Half-Elf|Half-Orc|Tiefling) (?=[a-z])"]
TERMINAL = (".", "?", "!", '"', "”", ":", ")", "—")
# sidebars whose first lines the text layer dropped (typed from the page images, PHB pp.39 and 41)
EXTRA_ASIDE = {
    "halfElf": ("Excellent Ambassadors", "Many half-elves learn at an early age to get along with everyone, defusing hostility and finding common ground. As a race, they have elven grace without elven aloofness and human energy without human boorishness. They often make excellent ambassadors and go-betweens (except between elves and humans, since each side suspects the half-elf of favoring the other)."),
    "halfOrc": ("Grudging Acceptance", "Each half-orc finds a way to gain acceptance from those who hate orcs. Some are reserved, trying not to draw attention to themselves. A few demonstrate piety and good-heartedness as publicly as they can (whether or not such demonstrations are genuine). And some simply try to be so tough that others just avoid them."),
}
# Paragraphs the page break cut in the class chapters: the end of each is at the top of the next page (typed from the text file, checked on the images).
CLASS_CONT = [
    ("bard", "discover lost", "works of magic, decipher old tomes, travel to strange places, or encounter exotic creatures. Bards love to accompany heroes to witness their deeds firsthand. A bard who can tell an awe-inspiring story from personal experience earns renown among other bards. Indeed, after telling so many stories about heroes accomplishing mighty deeds, many bards take these themes to heart and assume heroic roles themselves."),
    ("bard", "along with the following", "1st-level spells: charm person, detect magic, healing word, and thunderwave."),
    ("paladin", "cosmic struggle against", "evil. Fighters are rare enough among the ranks of the militias and armies of the world, but even fewer people can claim the true calling of a paladin. When they do receive the call, these warriors turn from their former occupations and take up arms to fight evil. Sometimes their oaths lead them into the service of the crown as leaders of elite groups of knights, but even then their loyalty is first to the cause of righteousness, not to crown and country."),
    ("paladin", "the Silver Flame,", "Bahamut, Athena, Re-Horakhty, and Heimdall."),
    ("ranger", "respond with some", "mixture of amusement, frustration, and compassion. But they quickly learn that other adventurers who can carry their own weight in a fight against civilization's foes are worth any extra burden. Coddled city folk might not know how to feed themselves or find fresh water in the wild, but they make up for it in other ways."),
    ("rogue", "make an honest living as", "locksmiths, investigators, or exterminators, which can be a dangerous job in a world where dire rats—and wererats—haunt the sewers."),
    ("warlock", "poring over tomes of", "forbidden lore, a brilliant but crazed student's mind is opened to realities beyond the material world and to the alien beings that dwell in the outer void."),
    ("fighter", "Dungeons &", ""),  # its "Dragons." is already the next paragraph
]
def fix_class_cuts(items, key):
    for cls, tail, cont in CLASS_CONT:
        if cls != key:
            continue
        for j, (k, t) in enumerate(items):
            if k == "text" and t.rstrip().endswith(tail):
                nxt = items[j + 1][1] if j + 1 < len(items) and items[j + 1][0] == "text" else ""
                if not cont or nxt.startswith(cont[:20]):
                    items[j][1] = t.rstrip() + " " + nxt
                    del items[j + 1]
                else:
                    items[j][1] = t.rstrip() + " " + tidy(cont)
                break
        else:
            raise SystemExit(f"class cut not found: {key} {tail}")
    return items


LOST_HEADS = {"Warlocks are driven by": "Delvers into Secrets"}  # headings the scan's text layer dropped (read from the page image)
SIDEBAR_HEADS = {"Although they can be haughty": "Haughty but Gracious"}


def attach_continuations(items, lost, front_text=""):
    """A paragraph the page break cut: its second half is in the text file's next page, often glued to a heading or the margin title.
    Pair them in reading order with the text parts that end without a full stop."""
    conts = []
    for p in lost:
        for g in GLUE:
            p = re.sub(g, "", p)
        if p[:1].islower() and squash(p)[:30] not in squash(front_text):
            conts.append(tidy(p))
    # a cut paragraph whose second half already stands next to it in the text (it starts with a digit or a lower-case word)
    j = 0
    while j < len(items) - 1:
        (k1, t1), (k2, t2) = items[j], items[j + 1]
        if k1 == "text" and k2 == "text" and not t1.rstrip().endswith(TERMINAL) and re.match(r"[a-z0-9]", t2):
            items[j][1] = t1 + " " + t2
            del items[j + 1]
        else:
            j += 1
    unterm = [i for i, (k, t) in enumerate(items) if k == "text" and not t.rstrip().endswith(TERMINAL)]
    if len(unterm) < len(conts):
        raise SystemExit(f"continuations {conts} for {[items[i][1][-40:] for i in unterm]}")
    for i, c in zip(unterm, conts):
        items[i][1] = items[i][1] + " " + c
    return items


def sections(items):
    """Everything before the first heading is the opening; then {head, parts} blocks (a "sub" heading becomes an item in the parts)."""
    opening, secs, cur = [], [], None
    for k, t in items:
        if k == "head":
            cur = {"head": t, "parts": []}
            secs.append(cur)
        elif cur is None:
            opening.append(t)
        elif k == "sub":
            cur["parts"].append({"sub": t})
        else:
            cur["parts"].append(t)
    return opening, secs


LISTISH = re.compile(r"[A-Z][\w'’ -]*(, [A-Z][\w'’ -]*)+")


def names_of(sec):
    """A "<Race> Names" section: how names work (paragraphs), the labelled lists ("Male Names: …"), and the sidebars the page flow put between them."""
    intro, lists_text, sidebars, side = [], [], [], None
    for p in sec["parts"]:
        if isinstance(p, dict):
            side = {"head": p["sub"], "parts": []}
            sidebars.append(side)
        elif side is not None and not (NAMES.search(p) or LISTISH.fullmatch(p.strip().rstrip("."))):
            side["parts"].append(p)
        else:
            side = None
            (lists_text if (lists_text or NAMES.search(p)) else intro).append(p)
    text = " ".join(lists_text)
    chunks = NAMES.split(text)
    lists = [{"label": chunks[k].strip(), "names": re.sub(r"\.\s+(?=[A-Z])", ", ", re.sub(r"\s+", " ", chunks[k + 1]).strip().rstrip("."))} for k in range(1, len(chunks) - 1, 2)]
    return intro, lists, sidebars


# The opening quote of each race: the scan's first line is set letter by letter, a few first lines are missing from its text layer,
# and one name is misread; these were read on the page images (PHB pdf pages 14, 17, 21, 24, 27, 30, 33, 35, 37).
FIRST = {  # the letter-spaced / missing first words of the quote's first line, and the first line of the intro when it is missing
    "dwarf": "“Yer late, elf!” came the rough edge of a familiar",
    "halfling": "Regis the halfling, the only one of his kind for",
    "human": "These were the stories of a restless people who",
    "dragonborn": "Her father stood on the first of the three stairs",
    "gnome": "Skinny and flaxen-haired, his skin",
    "halfElf": "Flint squinted into the setting sun. He thought",
    "halfOrc": "The warchief Mhurren roused himself from his",
    "tiefling": "“But you do see the way people look at you,",
}
LOSS = {  # text the scan's text layer dropped (read on the page image): (text the line starts with, what is missing before / after it)
    "halfling": [("lives: a place", "The comforts of home are the goals of most halflings’ ", "")],
    "dragonborn": [("father’s face was a skill", "For all her life, Farideh had known that reading her ", "")],
    "gnome": [("Burgell stood half as tall as Aeron", "", "and had to")],
}
SLIPS = [("Uriel", "Liriel"), ("Hickm an", "Hickman"), ("Tracy H ickm an", "Tracy Hickman")]


def front_race(key):
    """(quote paragraphs, attribution, intro paragraphs) for a race, from the opening page's lines before the first heading."""
    pdf0 = PAGES[RACES[key][0]]
    raw = []
    for kind, text, y, ind in P.page_lines(pdf0):
        if kind == "h3":
            break
        if kind == "h2":
            continue
        raw.append((kind, text, ind))
    paras, cur = [], None
    for kind, text, ind in raw:
        if kind == "small":
            text = FIRST[key]
            ind = True
        elif key in FIRST and not paras and cur is None:  # the quote opens with the letter-spaced line that was a "text" line
            if text.replace(" ", "")[:6] == FIRST[key].replace(" ", "")[:6]:
                text = FIRST[key]
        if cur is not None and not ind and not text.lstrip().startswith("—") and not (cur.startswith("—") and not cur.rstrip().endswith(",")):
            cur += " " + text
        else:
            if cur is not None:
                paras.append(cur)
            cur = text
    if cur is not None:
        paras.append(cur)
    out = []
    for p in paras:
        p = re.sub(r" ([,.;:!?])", lambda m: m.group(1), tidy(p))
        p = re.sub(r"\b([A-Z]) ([a-z]+)\b", lambda m: m.group(0) if m.group(1) in "AI" else m.group(1) + m.group(2), p)
        for old, new in SLIPS:
            p = p.replace(old, new)
        for start, before, after in LOSS.get(key, []):
            if p.startswith(start):
                p = before + p
            if after and start in p:
                p = p.replace(start, start + " " + after, 1)
        out.append(p)
    by = next((i for i, p in enumerate(out) if p.startswith(("—", "-"))), None)
    quote, attr, intro = out[:by], out[by], out[by + 1 :]
    # an attribution that wraps: "—Margaret Weis and Tracy Hickman," + the book's title
    if attr.endswith(",") and intro:
        attr += " " + intro[0]
        intro = intro[1:]
    # the intro paragraph can run on after the attribution on the same line
    m = re.match(r"(—[^.]*?, [A-Z][A-Za-z ]+?)(?= [A-Z][a-z]+ [a-z])", attr)
    if m and len(attr) > len(m.group(1)) + 20:
        attr, rest = m.group(1), attr[len(m.group(1)) :].strip()
        intro = [rest] + intro
    return quote, attr.lstrip("—- ").strip(), intro


def front_of(front, race):
    return ""


def lore(key, kind):
    if kind == "race":
        front, parts, lost = race_parts(key)
        name = {"halfElf": "Half-Elf", "halfOrc": "Half-Orc"}.get(key, key.capitalize())
    else:
        parts, lost = class_parts(key)
        front, name = [], key
    items = finish(parts, key if kind == "class" else name, kind)
    if kind == "race":
        pre = []
        for p in lost:
            if re.match(r"(Your .* character|Ability Score Increase|Tieflings share|It's hard to make)", p):
                break
            pre.append(p)
        items = attach_continuations(items, pre, " ".join(t for k, t in front))
    for j in range(len(items) - 1, -1, -1):
        for start, head in SIDEBAR_HEADS.items():
            if items[j][0] == "text" and items[j][1].startswith(start):
                items.insert(j, ["sub", head])
    if kind == "class":
        items = fix_class_cuts(items, key)
    for j in range(len(items) - 1, -1, -1):
        for start, head in LOST_HEADS.items():
            if items[j][0] == "text" and items[j][1].startswith(start):
                items.insert(j, ["head", head])
    opening, secs, = sections(items)
    ent = {"id": f"{kind}:{key}", "name": name.capitalize() if kind == "class" else name, "book": "PHB14", "page": RACES[key][0] if kind == "race" else CLASSES[key]}
    if kind == "class":
        ent["scenes"], ent["intro"] = opening[:3], opening[3:]
    else:
        quote, by, intro = front_race(key) if key != "elf" else ([], "", [])
        if key == "elf":  # its quote sits under a heading in the scan: read the paragraphs after it
            sec = secs.pop(0)
            p = sec["parts"]
            quote = ["“I have never imagined such beauty existed,” " + p[0] + " " + p[1], p[2] + " " + p[3]]
            by = "Margaret Weis & Tracy Hickman, Dragons of Autumn Twilight"
            intro = [tidy("Elves are a magical people of otherworldly grace, living in the world but not entirely part of it. They live in places of ethereal beauty, in the midst of ancient forests or in silvery spires glittering with faerie light, where soft music drifts through the air and gentle fragrances waft on the breeze. Elves love nature and magic, art and artistry, music and poetry, and the good things of the world.")]
            opening = []
        ent["quote"], ent["by"], ent["intro"] = quote, by, intro + opening
    ent["sections"] = [s for s in secs if not s["head"].endswith(" Names")]
    if key in EXTRA_ASIDE:
        head, text = EXTRA_ASIDE[key]
        ent["sections"].append({"head": head, "aside": True, "parts": [text]})
    for s in secs:
        if s["head"].endswith(" Names"):
            intro, lists, sidebars = names_of(s)
            ent["names"] = {"intro": intro, "lists": lists}
            ent["sections"] += [{"head": sb["head"], "aside": True, "parts": sb["parts"]} for sb in sidebars]
    return ent


# Subraces: the Wiki's race text (already cleaned against the page images) holds each subrace's write-up under its own heading.
WIKI_RACE = {"dwarf": "race:dwarf14", "elf": "race:elf14", "halfling": "race:halfling14", "gnome": "race:gnome14"}
TRAIT_LINE = re.compile(r"^[A-Z][A-Za-z' ()-]{2,38}\. ")


def subraces(key):
    """{"intro": the book's "Subrace." paragraph, "list": [{name, parts}]}: only the lore paragraphs, not the trait lines."""
    wk = WIKI_RACE.get(key)
    if not wk:
        return None
    w = json.loads((ROOT / "public/wiki-text-2014.json").read_text(encoding="utf-8"))[wk]
    intro, subs, cur = "", [], None
    for x in w["text"]:
        if isinstance(x, dict):
            cur = {"name": x["head"], "parts": []}
            subs.append(cur)
        elif cur is None:
            if x.startswith("Subrace. "):
                intro = x[len("Subrace. "):]
        elif not TRAIT_LINE.match(x) and not x.startswith(("When you", "•")):
            cur["parts"].append(x.replace("’", "'").replace("“", '"').replace("”", '"'))
    return {"intro": intro, "page": w["page"], "list": subs}


# One line from the book for each entry (the "spark"): a leading "…" means it is the end of a longer sentence. Checked below against the entry's own text.
# The Artificer is in Tasha's Cauldron of Everything (page 9), which is not a scan with the PHB's problems: typed from its text file.
# It has no opening scenes and no "Creating" questions, only the introduction and "Artificers in Many Worlds".
ARTIFICER = {
    "id": "class:artificer",
    "name": "artificer",
    "book": "TCE",
    "page": 9,
    "intro": [
        "Masters of invention, artificers use ingenuity and magic to unlock extraordinary capabilities in objects. They see magic as a complex system waiting to be decoded and then harnessed in their spells and inventions.",
        "Artificers use a variety of tools to channel their arcane power. To cast a spell, an artificer might use alchemist's supplies to create a potent elixir, calligrapher's supplies to inscribe a sigil of power, or tinker's tools to craft a temporary charm. The magic of artificers is tied to their tools and their talents, and few other characters can produce the right tool for a job as well as an artificer.",
    ],
    "sections": [
        {
            "head": "Artificers in Many Worlds",
            "parts": [
                "Throughout the D&D multiverse, artificers create inventions and magic items of peace and war. Many lives have been brightened or saved because of the work of kind artificers, but countless lives have also been lost because of the mass destruction unleashed by certain artificers' creations.",
                "In the Forgotten Realms, the island of Lantan is home to many artificers, and in the world of Dragonlance, tinker gnomes are often members of this class. The strange technologies in the Barrier Peaks of the world of Greyhawk have inspired some folk to walk the path of the artificer, and in Mystara, various nations employ artificers to keep airships and other wondrous devices operational.",
                "Artificers in the City of Sigil share discoveries from throughout the multiverse, and from there, the gnome artificer Vi runs a cosmos-spanning business that hires adventurers to fix problems that others deem unfixable. In Vi's home world, Eberron, magic is harnessed as a form of science and deployed throughout society, largely as a result of the wondrous ingenuity of artificers.",
            ],
        }
    ],
}

SPARKS = {
    "class:artificer": "They see magic as a complex system waiting to be decoded and then harnessed in their spells and inventions.",
    "class:barbarian": "Barbarians come alive in the chaos of combat.",
    "class:bard": "Bards thrive on stories, whether those stories are true or not.",
    "class:cleric": "Clerics are intermediaries between the mortal world and the distant planes of the gods.",
    "class:druid": "…druids are an embodiment of nature's resilience, cunning, and fury.",
    "class:fighter": "…fighters, perhaps the most diverse class of characters in the worlds of Dungeons & Dragons.",
    "class:monk": "Whatever their discipline, monks are united in their ability to magically harness the energy that flows in their bodies.",
    "class:paladin": "Whatever their origin and their mission, paladins are united by their oaths to stand against the forces of evil.",
    "class:ranger": "…rangers keep their unending watch.",
    "class:rogue": "Rogues rely on skill, stealth, and their foes' vulnerabilities to get the upper hand in any situation.",
    "class:sorcerer": "Sorcerers carry a magical birthright conferred upon them by an exotic bloodline, some otherworldly influence, or exposure to unknown cosmic forces.",
    "class:warlock": "Warlocks are seekers of the knowledge that lies hidden in the fabric of the multiverse.",
    "class:wizard": "Wizards are supreme magic-users, defined and united as a class by the spells they cast.",
    "race:dwarf": "Bold and hardy, dwarves are known as skilled warriors, miners, and workers of stone and metal.",
    "race:elf": "Elves are a magical people of otherworldly grace, living in the world but not entirely part of it.",
    "race:halfling": "The comforts of home are the goals of most halflings' lives.",
    "race:human": "…humans are the youngest of the common races, late to arrive on the world scene.",
    "race:dragonborn": "Born of dragons, as their name proclaims, the dragonborn walk proudly through a world that greets them with fearful incomprehension.",
    "race:gnome": "A constant hum of busy activity pervades the warrens and neighborhoods where gnomes form their close-knit communities.",
    "race:halfElf": "Walking in two worlds but truly belonging to neither…",
    "race:halfOrc": "Half-orcs are not evil by nature, but evil does lurk within them, whether they embrace it or rebel against it.",
    "race:tiefling": "…to see mistrust and fear in every eye: this is the lot of the tiefling.",
}


def split_names(s):
    s = re.sub(r"\s*\([^)]*\)", "", s)  # elf family names carry their translation: "Amakiir (Gemflower)"
    return [n.strip() for n in re.split(r",\s*|\.\s+(?=[A-Z])", s.strip().rstrip(".")) if n.strip()]


def name_pools(key, e):
    """What the Details step offers to suggest a name: pools of given names (male / female / other lists) and family names,
    from the race's name lists; humans have one pool per ethnicity (parsed from the ethnicity paragraphs)."""
    pools = []
    if key == "human":
        runs = []  # [ethnicity, text]: a "<Ethnicity> Names:" paragraph and the pieces the page flow cut it into
        for sec in e["sections"]:
            for p in sec["parts"]:
                if isinstance(p, dict):
                    continue
                m = re.match(r"(\w+) Names: (.*)$", p)
                if m:
                    runs.append([m.group(1), m.group(2)])
                elif runs and re.match(r"[A-Z][a-z]+(, [A-Z]|;| \(|$)|\(", p) and len(p) < 400 and not re.match(r"[A-Z][a-z]+ [a-z]", p):
                    runs[-1][1] += " " + p
        for eth, body in runs:
            pool = {"label": eth, "male": [], "female": [], "other": [], "family": [], "familyFirst": eth == "Shou"}
            for kind, names in re.findall(r"\((male|female|surnames)\)\s*([^;(]*)", body, re.I):
                pool[{"male": "male", "female": "female", "surnames": "family"}[kind.lower()]] = split_names(names)
            pools.append(pool)
        return pools
    lists = e.get("names", {}).get("lists", [])
    if not lists:
        return pools
    pool = {"label": e["name"], "male": [], "female": [], "other": [], "family": [], "familyFirst": key == "dragonborn"}
    for l in lists:
        lab, names = l["label"], split_names(l["names"])
        if re.search(r"(^|\s)Male(\s|$)", lab):
            pool["male"] += names
        elif re.search(r"(^|\s)Female(\s|$)", lab):
            pool["female"] += names
        elif re.search(r"Clan|Family", lab):
            pool["family"] += names
        else:
            pool["other"].append({"label": lab.replace(" Names", ""), "names": names})
    return [pool]


def mend_sections(e):
    """A heading the page flow left among the paragraphs becomes a section head again; the pieces of a human "<Ethnicity> Names:" paragraph are joined."""
    out = []
    for s in e["sections"]:
        cur = {**s, "parts": []}
        for p in s["parts"]:
            if isinstance(p, str) and len(p) < 40 and not re.search(r"[.?!:\"')]$", p) and re.match(r"[A-Z]", p) and "," not in p:
                out.append(cur)
                cur = {"head": p, "parts": []}
            else:
                cur["parts"].append(p)
        out.append(cur)
    e["sections"] = [s for s in out if s["parts"]]
    if e["id"] == "race:human":
        for s in e["sections"]:
            parts, run = [], False
            for p in s["parts"]:
                if isinstance(p, str) and re.match(r"\w+ Names: ", p):
                    parts.append(p)
                    run = True
                elif run and isinstance(p, str) and not re.search(r"[.?!]$", p.strip()) or run and isinstance(p, str) and re.match(r"[A-Z][a-z]+(, |;)|[,;(]|\(", p):
                    parts[-1] = parts[-1].rstrip() + (" " if not p.startswith(",") else "") + p.strip()
                else:
                    parts.append(p)
                    run = False
            s["parts"] = parts


def norm(x):
    if isinstance(x, str):
        return x.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    if isinstance(x, list):
        return [norm(y) for y in x]
    if isinstance(x, dict):
        return {k: norm(v) for k, v in x.items()}
    return x


def all_lore():
    out = {}
    for r in RACES:
        out[f"race:{r}"] = lore(r, "race")
        sr = subraces(r)
        if sr:
            out[f"race:{r}"]["subraces"] = sr
    for c in CLASSES:
        out[f"class:{c}"] = lore(c, "class")
    out["class:artificer"] = ARTIFICER
    out = norm(out)
    for e in out.values():
        mend_sections(e)
    for k, e in out.items():
        sp = SPARKS[k]
        core = sp.strip("…").rstrip(".")
        text = " ".join(strings(e))
        if core not in text:
            raise SystemExit(f"spark not in the book text of {k}: {sp}")
        e["spark"] = sp
        if k.startswith("race:"):
            e["namePools"] = name_pools(k[5:], e)
    return out


def show(res, ids):
    for k, e in res.items():
        if ids and k not in ids:
            continue
        print(f"\n######## {k}  (p.{e['page']})")
        for key in ("front",):
            if e.get(key):
                print("FRONT:", e[key][:400])
        for s in e.get("scenes", []):
            print("SCENE:", s[:200])
        for p in e.get("intro", []):
            print("INTRO:", p[:200])
        for s in e["sections"]:
            print("##", s["head"])
            for p in s["parts"]:
                print("   ", (p if isinstance(p, str) else "-- " + p["sub"])[:200])
        if e.get("names"):
            print("NAMES:", e["names"]["intro"][:160])
            for l in e["names"]["lists"]:
                print("   ", l["label"], "|", l["names"][:100])


def strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for y in x:
            yield from strings(y)
    elif isinstance(x, dict):
        for y in x.values():
            yield from strings(y)


def unknown(res):
    """Words that occur once in all our book text (probably scan slips), with where they stand."""
    vocab()
    seen = {}
    for k, e in res.items():
        for s in strings(e):
            for w in re.findall(r"[A-Za-z][A-Za-z']+", s):
                if _counts.get(w.lower().strip("'"), 0) <= 1:
                    seen.setdefault(w, []).append(k)
    for w, ks in sorted(seen.items()):
        print(f"{w:22} {len(ks)} {sorted(set(ks))[:3]}")


if __name__ == "__main__":
    ids = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--raw" in sys.argv:
        for r in RACES:
            f, p, lost = race_parts(r)
            dump("race " + r, p, lost, f)
        for c in CLASSES:
            p, lost = class_parts(c)
            dump("class " + c, p, lost)
    elif "--unknown" in sys.argv:
        unknown(all_lore())
    elif "--write" in sys.argv:
        res = all_lore()
        (ROOT / "public/lore-2014.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
        print(len(res), "entries written")
    else:
        show(all_lore(), ids)
