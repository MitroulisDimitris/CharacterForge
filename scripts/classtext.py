"""Book text for the Wiki's classes and subclasses (docs/wiki-complete.md task 5, 2026-12-05). Adds to
public/wiki-text-2014.json:
  "class:<id>"          the class's "Class Features" section (hit points, proficiencies, equipment, every feature 1-20;
                        the class table is shown from src/data/classTables.json instead, so it's left out here)
  "sub:<class>:<sub>"   a subclass, every feature
  "opt:<class>"         Tasha's optional class features for that class
  "inv:warlock"         the PHB's Eldritch Invocations (Xanathar's and Tasha's add theirs as "inv:warlock:xge" / ":tce")

  npx vite-node scripts/wikiList.ts      (entries and pages)
  python scripts/classtext.py [--check]  (extract, apply scripts/classtext-fixes.json, settle with the second reading)

The PHB is read from the PDF's lines (scripts/phbpages.py: its text file mixes up the columns here); Xanathar's and
Tasha's from reference/books/<BOOK>.md, where headings are capitals. A section runs from its heading to the next
heading that starts another section (or a stop heading). Everything shown is checked: see CHECKED.
"""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from entrytext import book_lines, norm  # noqa: E402
from phbpages import page_lines  # noqa: E402
from spelltextclean import clean  # noqa: E402
from textcheck import fix_dice, join_hyphens, reconcile  # noqa: E402
from textcheck import missing as missing_text  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "scripts/out/class-text.json"

# The PHB's class chapter: printed pages 45-119 (PDF = printed - 6 here; checked on the scan: page 46 = PDF 40).
PHB_PAGES = range(45, 120)
PHB_PDF = lambda p: p - 6  # noqa: E731
GROUPS = {
    "barbarian": "Primal Paths", "bard": "Bard Colleges", "cleric": "Divine Domains", "druid": "Druid Circles",
    "fighter": "Martial Archetypes", "monk": "Monastic Traditions", "paladin": "Sacred Oaths", "ranger": "Ranger Archetypes",
    "rogue": "Roguish Archetypes", "sorcerer": "Sorcerous Origins", "warlock": "Otherworldly Patrons", "wizard": "Arcane Traditions",
    "artificer": "Artificer Specialists",
}
# Headings that end the last subclass of a class (the next class's chapter, sidebars after the subclasses).
STOP_HEADS = {"Eldritch Invocations", "Pact Boons", "Your Pact Boon", "Chapter 4: Personality and Background", "Personality and Background"}
CLASS_NAMES = ["Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard", "Artificer"]


def phb_stream():
    """[(kind, text, printed page, pdf page)] for the PHB's class chapter, decorations dropped."""
    out = []
    for p in PHB_PAGES:
        for k, t, _, indented in page_lines(PHB_PDF(p)):
            if not re.search(r"[A-Za-z0-9]", t):
                continue
            # running heads and page numbers at the page foot ("CHAPTER 3 | CLASSES 47")
            if re.fullmatch(r"(CHAPTER \d+ ?[|I] ?[A-Z ]+ ?\d*|\d{1,3})", t.strip()):
                continue
            out.append(("para" if indented else k, t, p, PHB_PDF(p)))
    return out


def capsy(s):
    """Mostly capital letters (the scan reads some heading letters as small: "PsIONIC PowER", "COLLEGE or WHISPERS")."""
    letters = [c for c in s if c.isalpha()]
    return len(letters) >= 3 and sum(c.isupper() for c in letters) / len(letters) >= 0.7


def junk_line(t):
    """A line read off art or a handwritten note ("Ou. Coh'l'. it! ill: or Unis soul."): fewer than half its words are
    words of the books. Numbers and dice count as words; short lines need most of theirs."""
    from textcheck import book_word

    toks = [re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", w) for w in t.split()]
    toks = [w for w in toks if w]
    if not toks:
        return True
    num = lambda w: re.fullmatch(r"\d*(d\d+)?(st|nd|rd|th)?|[+-]?\d+|\d+/\d+", w)  # noqa: E731
    # words of three letters or more decide (short ones are too easily real by chance: "it", "or", "So")
    long = [w for w in toks if len(w) >= 3 and not num(w)]
    if not long:
        return not all(num(w) or book_word(w) for w in toks)
    good = sum(1 for w in long if book_word(w) or book_word(re.sub(r"['’].*$", "", w)))
    return good / len(long) < (0.5 if len(long) >= 4 else 0.67)


def pdf_stream(book, first, last):
    """Tasha's and Xanathar's from their PDFs (scripts/phbpages.py: by font in Tasha's, by size and capitals in
    Xanathar's): PDF page = printed page + 1 in both."""
    out = []
    for p in range(first, last + 1):
        for k, t, _, indented in page_lines(p + 1, book):
            if not re.search(r"[A-Za-z0-9]", t) or (k in ("text", "small") and junk_line(t)):
                continue
            out.append(("para" if (indented and k == "text") or k == "runin" else k, t, p, p + 1))
    return out


def md_stream(book, first, last):
    """The same from reference/books/<book>.md (XGE, TCE): capitals lines are headings; a heading the scan ran into its
    paragraph ("SPIRIT SHIELD Beginning at 6th level…") is split off, and so is Tasha's "3rd-level Psi Warrior feature"."""
    out = []
    for p, pdf, l in book_lines(book):
        if not first <= p <= last:
            continue
        l = re.sub(r"(?<=[A-Z]) or (?=[A-Z]{2})", " OF ", l)
        tce = re.match(r"^(.+?)\s+(\d+(?:st|nd|rd|th)-level [A-Za-z' ]+ feature)\s*(.*)$", l)
        if tce and capsy(tce.group(1)):
            out += [("h", tce.group(1), p, pdf), ("feat", tce.group(2), p, pdf)]
            if tce.group(3):
                out.append(("text", tce.group(3), p, pdf))
            continue
        if re.fullmatch(r"\d+(?:st|nd|rd|th)-level [A-Za-z' ]+ feature", l):
            out.append(("feat", l, p, pdf))
            continue
        if len(l) <= 70 and capsy(l) and not re.search(r"[.!?]$", l):
            out.append(("h", l.strip(), p, pdf))
            continue
        words = l.split(" ")
        n = 0
        while n < len(words) and (capsy(words[n]) or words[n] in ("OF", "THE", "A", "AND", "TO", "IN", "ON")) and not re.match(r"^\d", words[n]):
            n += 1
        lead = " ".join(words[:n])
        if n and sum(c.isalpha() for c in lead) >= 4 and n < len(words) and re.match(r"^[A-Z][a-z]", words[n]):
            out += [("h", lead, p, pdf), ("text", " ".join(words[n:]), p, pdf)]
        else:
            out.append(("text", l, p, pdf))
    return out


def same(a, b, cut=0.86):
    a, b = norm(a), norm(b)
    return a == b or (len(a) > 5 and SequenceMatcher(None, a, b).ratio() >= cut)


def stop_like(line, stop):
    """A stop heading: the same words, or a slip of the scan in a class name ("CLERIG")."""
    a, b = norm(line), norm(stop)
    return a == b or (len(a) == len(b) and len(a) >= 4 and SequenceMatcher(None, a, b).ratio() >= 0.8)


def starts_as(line, head):
    """A heading line the scan ran a caption or a mark into ("FORGE DOMAIN =‘"); not the "… FEATURES" / "… SPELLS" tables."""
    a, b = norm(line), norm(head)
    rest = a[len(b):]
    return len(b) > 5 and a.startswith(b) and not rest.startswith(("features", "spells", "feature"))


def subclass_head(name):
    """Book heading of a subclass whose app name is shorter ("Lore" → "College of Lore" is found by the label)."""
    return name


def sections(stream, starts, is_stop, max_pages=4):
    """starts: [(key, heading, page)]. Each section runs from its heading (on its page or up to 2 after) to the next
    start, or to a line is_stop(kind, text) says ends it."""
    found, used = {}, set()

    def near(page):
        # a heading with text under it (a caption ending in the same words is followed by another heading)
        return [(i, t) for i, (k, t, p, _) in enumerate(stream) if k.startswith("h") and page - 1 <= p <= page + 2 and i not in used
                and i + 1 < len(stream) and not stream[i + 1][0].startswith("h")]

    # exact headings first, then the closest, then a heading with a mark run into it
    # (so "College of Valor" doesn't take "College of Lore")
    for rule in ("exact", "close", "starts"):
        for key, head, page in starts:
            if key in found:
                continue
            cand = near(page)
            if rule == "exact":
                hit = next((i for i, t in cand if norm(t) == norm(head)), None)
            elif rule == "close":
                scored = [(SequenceMatcher(None, norm(t), norm(head)).ratio(), i) for i, t in cand if same(t, head)]
                hit = max(scored)[1] if scored else None
            else:
                hit = next((i for i, t in cand if starts_as(t, head)), None)
            if hit is not None:
                found[key] = hit
                used.add(hit)
    bounds = sorted(found.values())
    stop_at = [i for i, (k, t, p, _) in enumerate(stream) if is_stop(k, t)]
    out = {}
    for key, i in found.items():
        end = min([j for j in bounds + stop_at if j > i] + [len(stream)])
        part = [x for x in stream[i + 1 : end] if x[2] <= stream[i][2] + max_pages]
        out[key] = (stream[i], part)
    return out


RUNIN = re.compile(r"^[A-Z][\w' -]{1,40}\. [A-Z]")  # "Bite. Your mouth…": a run-in name starts its own paragraph
LABEL = re.compile(r"^(Hit Dice|Hit Points at 1st Level|Hit Points at Higher Levels|Armor|Weapons|Tools|Saving Throws|Skills):")


TABLE_WORDS = {"level", "proficiency", "bonus", "features", "known", "cantrips", "spells", "spell", "slots", "per", "rages", "rage",
               "damage", "martial", "arts", "ki", "points", "unarmored", "movement", "sneak", "attack", "sorcery", "invocations",
               "slot", "infusions", "infused", "items", "fighter", "rogue", "ft", "unlimited"}


def table_row(t):
    """A line of a class table: numbers, dashes, levels, "+10 ft." and column words only."""
    toks = [w.strip(".,()-—") or w for w in t.replace("—", " — ").split()]
    toks = [w for w in toks if w]
    if not toks:
        return False

    def ok(w):
        return w.lower() in TABLE_WORDS or re.fullmatch(r"[+\-—–]?\d*(d\d+)?(st|nd|rd|th)?|[—–\-]+|\d+/\d+", w)

    return all(ok(w) for w in toks) and (len(toks) >= 2 or bool(re.fullmatch(r"[\d—–\-+]+", toks[0])))


def paragraphs(part, head_kinds):
    """Lines → paragraphs and {head} parts. A paragraph ends at a full stop at the line's end followed by a capital
    (the scan keeps one printed line per line); headings become {"head": …}."""
    out = []
    phb = any(x[0] == "para" for x in part)  # the PHB marks paragraphs by indent; the text files by a line per paragraph
    prev_kind = None
    for k, t, p, pdf in part:
        if k == "table":  # a table read whole from the PDF (dmgtables.py)
            out.append(json.loads(t))
            prev_kind = k
            continue
        # small print (a table's rows, a sidebar) never runs on from the text before it, nor the text from it
        if out and isinstance(out[-1], str) and (k == "small") != (prev_kind == "small") and k not in head_kinds:
            out.append("")
        prev_kind = k
        if k in head_kinds:
            out.append({"head": title(t)})
            continue
        if k == "feat":  # Tasha's "3rd-level Psi Warrior feature" under a heading: a note of its own
            out.append({"note": re.sub(r"-leve?l? ", "-level ", t)})
            continue
        if table_row(t):  # a class table's rows (shown from src/data/classTables.json)
            continue
        # an indented line starts a paragraph only after a finished sentence (label lists hang-indent their second line)
        ended = bool(out) and isinstance(out[-1], str) and re.search(r"[.!?:)”\"]$", out[-1])
        new_para = (k == "para" and (ended or RUNIN.match(t))) or t.startswith("•") or LABEL.match(t)
        if out and isinstance(out[-1], str) and (out[-1] == "" or (not new_para and (phb or not re.search(r"[.:!?)”\"]$", out[-1])))):
            prev = out[-1]
            out[-1] = (prev[:-1] + t if re.search(r"[a-z]-$", prev) else prev + " " + t).strip()
        else:
            out.append(t)
    out = [stray_stops(fix_dice(clean(join_hyphens(x)))) if isinstance(x, str) else x for x in out if x != ""]
    return sidebars_last(spell_tables(drop_tables(out)))


def stray_stops(t):
    """Words the scan split ("forem ost", "weaponsm ithing", "glimm erings") or left hyphenated from a line break
    ("mas- tered", "par- ticular"): joined when the halves aren't both words and the whole is a word of the books.
    (Stops between lower-case words are decided later, in settle(), with the second reading.)"""
    from textcheck import book_word

    t = re.sub(r"\b([a-z]+)- ([a-z]+)\b", lambda m: m.group(1) + m.group(2) if book_word(m.group(1) + m.group(2)) else m.group(1) + "-" + m.group(2), t)

    # marks from the page's margin inside a sentence: a lone "l" or "|" is never a word (but "l d6" is "1d6")
    t = re.sub(r"\b[lI1] ?d ?[lI1] ?(\d)\b", r"1d1\1", t)  # "l d l 2" = 1d12
    t = re.sub(r"\b[lI] d(\d)", r"1d\1", t)
    t = re.sub(r"\+ ?[lI] (?=bonus|to )", "+1 ", t)  # "a + l bonus"
    t = re.sub(r"\b[lI] (?=\d\b)", "1", t)  # "l 5 feet" = 15 feet
    t = re.sub(r"\b(a|the|one|add|\d) d (\d{1,3})\b", r"\1 d\2", t)  # "a d 10" = a d10
    toks = [w for w in t.split(" ") if w not in ("l", "|", "‘", "~", "·")]
    out = []
    for w in toks:
        if out:
            a = re.sub(r"^[^A-Za-z]+", "", out[-1])
            b = re.sub(r"[^A-Za-z]+$", "", w)
            if a.isalpha() and b.isalpha() and b.islower() and book_word(a + b) and not (book_word(a) and book_word(b)):
                out[-1] = out[-1] + w
                continue
        out.append(w)
    return " ".join(out)


def drop_tables(parts):
    """The class table (shown from src/data/classTables.json) and Xanathar's "<Subclass> Features" summary tables: the
    heading and what follows up to the next real heading (one that isn't a level, a column or a number)."""
    out, skip = [], False
    for x in parts:
        if isinstance(x, dict) and "head" in x:
            h = x["head"]
            if h in ("Eldritch Knight Spellcasting", "Arcane Trickster Spellcasting"):  # typed in src/data/classTables.json
                out.append({"tableref": h})
                skip = True
                continue
            if re.fullmatch(r"The (%s)" % "|".join(CLASS_NAMES), h) or re.search(r"\bFeatures$", h, re.I) and len(h) < 60:
                skip = True
                continue
            if skip and (re.match(r"^[\d—-]", h) or re.fullmatch(r"(\d+ ?(st|nd|rd|th) ?)+", h)):
                continue
            skip = False
        if not skip:
            out.append(x)
    return out


ORDINAL = re.compile(r"^(\d+) ?(st|nd|rd|th)$")
TABLE_HEAD = re.compile(r"^((?:Cleric|Paladin|Druid|Warlock|Ranger|Sorcerer|Artificer|Wizard|Bard) Level|Spell Level|Level) (Spells?|Circle Spells)$")


def spell_tables(parts):
    """"Cleric Level Spells" + {head: "1st"} "bless, cure wounds" + … → {"table": [["Cleric Level", "Spells"], ["1st", …]]}.
    Rows the scan ran together ("beacon of hope, dispel magic 13th freedom of movement…") are split at the next level."""
    out, i = [], 0
    while i < len(parts):
        x = parts[i]
        m = TABLE_HEAD.match(x) if isinstance(x, str) else None
        if not m:
            out.append(x)
            i += 1
            continue
        table = [[m.group(1), m.group(2)]]
        i += 1
        while i + 1 < len(parts) and isinstance(parts[i], dict) and ORDINAL.match(parts[i].get("head", "")) and isinstance(parts[i + 1], str):
            lv = re.sub(r" ", "", parts[i]["head"])
            for j, piece in enumerate(re.split(r" (?=\d+(?:st|nd|rd|th) [a-z])", parts[i + 1])):
                if j:
                    lv, piece = piece.split(" ", 1)
                table.append([lv, piece])
            i += 2
        out.append({"table": table})
    return out


SIDEBARS = {"Breaking Your Oath", "Druids and the Gods", "Monastic Orders", "Variant: Playing on the Planes", "Your Spellbook"}


def sidebars_last(parts):
    """A sidebar the scan put inside a feature (its heading, then paragraphs, until the paragraph that goes on with the
    interrupted sentence in lower case) is moved to the end; the interrupted paragraph is joined back."""
    out, side, i = [], [], 0
    while i < len(parts):
        x = parts[i]
        if isinstance(x, dict) and x.get("head") in SIDEBARS:
            block = [x]
            i += 1
            while i < len(parts) and isinstance(parts[i], str) and not re.match(r"^[a-z]", parts[i]):
                block.append(parts[i])
                i += 1
            side += block
            if i < len(parts) and isinstance(parts[i], str) and out and isinstance(out[-1], str):
                out[-1] = out[-1] + " " + parts[i]
                i += 1
            continue
        out.append(x)
        i += 1
    return out + side


SMALL_WORDS = {"of", "the", "and", "a", "an", "to", "in", "on", "for", "with", "at", "by", "from"}


def title(t):
    """A heading as the book prints it in title case: "SPIRIT SHIELD" → "Spirit Shield"; the scan's slips in capitals
    ("PsIONIC PowER", "Ps10N1c", "D Readful Strikes", "Fey Wan Derer", "Death 's Friend", "Soul Blades ·") mended."""
    from spelltextclean import known

    t = re.sub(r"[\s·*•]+$", "", t.strip()).replace("’", "'")
    t = re.sub(r"\b[lI]s[tT]\b", "1st", t)
    t = re.sub(r"(\w) [oO][rR] (\w)", r"\1 of \2", t)  # "Mantle or Whispers": no class heading has "or" in it
    t = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", t)  # "HandLegerdemain"
    t = re.sub(r" '(?=s\b)", "'", t)  # "Hunter 's Prey"
    t = re.sub(r" '(?=[A-Za-z])", "' ", t)  # "Thieves 'Cant"
    t = re.sub(r" (?=-)|(?<=-) ", "", t)  # "Two -Weapon", "Spell- Storing"
    words = []
    for w in t.split():
        if re.search(r"[A-Za-z]", w) and not re.match(r"^\(?\d+(st|nd|rd|th)", w, re.I):
            w = w.replace("1", "i").replace("0", "o")
        words.append(w)
    words = [w.lower() for w in words]
    # words the scan split ("d readful", "wan derer"): joined when the halves aren't words and the whole is
    out = []
    for w in words:
        if out and known((out[-1] + w).lower().strip("()")) and (not known(out[-1].lower()) or not known(w.lower().strip("()"))):
            out[-1] = out[-1] + w
        else:
            out.append(w)
    small = {"of", "the", "and", "a", "an", "to", "in", "on", "for", "with", "at", "by", "from", "or"}
    cap = lambda w: "-".join(p[:1].upper() + p[1:] for p in w.split("-"))  # noqa: E731
    return " ".join(w if i and w.lower() in small else cap(w) for i, w in enumerate(out))


def extract():
    data = json.loads((ROOT / "scripts/out/wiki-entries.json").read_text(encoding="utf-8"))["classes"]
    out = {}
    # --- PHB: class features, subclasses ---
    phb = phb_stream()
    starts, stops = [], set(STOP_HEADS) | set(GROUPS.values()) | set(CLASS_NAMES)
    for c in data:
        if c["book"] == "PHB14":
            starts.append((c["key"], "Class Features", c["page"]))
        for s in c["subclasses"]:
            if s["book"] == "PHB14":
                starts.append((s["key"], s["name"], s["page"]))
    intro = lambda t: norm(t) == "quickbuild" or norm(t).startswith("creatinga")  # noqa: E731  (the next class's intro)
    # a class's chapter title is part of its picture, not the text: a subclass also ends where the next chapter begins
    chapters = sorted(c["page"] for c in data if c["book"] == "PHB14")
    for key, (h, part) in sections(phb, starts, lambda k, t: (k == "h2" and any(stop_like(t, s) for s in stops)) or (k.startswith("h") and intro(t))).items():
        nxt = next((p for p in chapters if p > h[2]), 999)
        part = [x for x in part if x[2] < nxt]
        out[key] = {"book": "PHB14", "page": h[2], "pdfs": sorted({x[3] for x in part} | {h[3]}), "text": paragraphs(part, ("h3", "h4") if key.startswith("class:") else ("h4",))}
    # --- XGE, TCE: subclasses (and Tasha's optional features, the artificer) ---
    for book, first, last in (("XGE", 8, 62), ("TCE", 8, 80)):
        st = pdf_stream(book, first, last)
        starts = []
        for c in data:
            if c["book"] == book:
                starts.append((c["key"], "Class Features", c["page"]))
            for s in c["subclasses"]:
                if s["book"] == book:
                    starts.append((s["key"], s["name"], s["page"]))
        stops = set(STOP_HEADS) | set(GROUPS.values()) | {c["name"] for c in data} | {"Optional Class Features"}
        if book == "TCE":
            # Tasha's optional class features for each class: from "OPTIONAL CLASS FEATURES" after the class's name
            for c in data:
                if c["book"] != "TCE":
                    i = next((i for i, x in enumerate(st) if x[0] == "h2" and norm(x[1]) == norm(c["name"])), None)
                    j = next((j for j in range(i + 1, min(i + 8, len(st))) if st[j][0] == "h2" and norm(st[j][1]).startswith("optionalclassfeature")), None) if i is not None else None
                    if j is not None:
                        starts.append((f"opt:{c['id']}", st[j][1], st[j][2]))
        # Tasha's: every section heading (h2: the class's name, "Optional Class Features", "Primal Paths"…) ends a section;
        # Xanathar's: the headings named in stops
        kinds = ("h3",)
        if book == "XGE":
            is_stop = lambda k, t, stops=stops: k == "h3" and any(stop_like(t, s) for s in stops)  # noqa: E731
        else:
            is_stop = lambda k, t: k == "h2"  # noqa: E731
        for key, (h, part) in sections(st, starts, is_stop).items():
            out[key] = {"book": book, "page": h[2], "pdfs": sorted({x[3] for x in part} | {h[3]}), "text": paragraphs(part, kinds)}
    return out


SPELL_TABLE_INTRO = re.compile(r"(Spells? table|Spell List table)|^(.*Domain Spells|Oath Spells|Circle Spells|Expanded Spell List|.+ Magic)$")


def spellish(x):
    """What's left of a spell table in the text: the table built from the text, its title line ("PEACE DOMAIN SPELLS
    Cleric Level Spells"), a row of spell names with no sentence in it, or rows run together."""
    if isinstance(x, dict):
        return "table" in x
    if garbled(x) or re.search(r"\bSPELLS\b|Level Spells?$|^(Cleric|Paladin|Ranger|Artificer|Druid|Sorcerer|Spell) Level", x):
        return True
    return len(x) < 90 and "," in x and not re.search(r"[.!?:]$", x) and x[:1].islower()


def put_spell_table(text, table):
    """The subclass's spell table (scripts/out/class-spell-tables.json) where the book has it: after the paragraph or
    heading that introduces it, in place of what the scan made of it."""
    at = next((i for i, x in enumerate(text) if (isinstance(x, str) and SPELL_TABLE_INTRO.search(x)) or (isinstance(x, dict) and SPELL_TABLE_INTRO.search(x.get("head", "")))), None)
    if at is None:
        return text, False
    j = at + 1
    while j < len(text) and (isinstance(text[j], dict) and "note" in text[j] or (isinstance(text[j], str) and re.search(r"(Spells? table|Spell List table)", text[j]))):
        j += 1  # the "3rd-level … feature" note and the paragraph that names the table come first
    # what the scan made of the table: the first run of table-ish parts within a few parts of its heading
    start = next((i for i in range(at + 1, min(at + 5, len(text))) if spellish(text[i])), None)
    if start is not None:
        j = start
    k = j
    while k < len(text) and spellish(text[k]):
        k += 1
    return text[:j] + [{"table": table}] + text[k:], True


LIST_FONTS = {"Fd5751", "Fd44600"}  # Tasha's spell lists: names, and their "1ST LEVEL" headings


def caps_line(t):
    letters = [c for c in t if c.isalpha()]
    return len(letters) >= 6 and sum(c.isupper() for c in letters) / len(letters) > 0.8


def tce_list(pdf, after):
    """A Tasha's spell list ("Additional Sorcerer Spells", the artificer's list) off the PDF itself: its lines in the
    list fonts below the heading `after`, read down the left half of the column, then the right (the text reader merges
    the two). Returns [["Spell Level", "Spells"], ["Cantrips", "Booming blade*, …"], …]; every name is checked against
    the known spells by check_list()."""
    import pymupdf as fitz

    out, pages = [], [pdf, pdf + 1]
    for p in pages:
        pg = fitz.open(str(ROOT / "reference/books/TCE.pdf"))[p - 1]
        spans = []
        for b in pg.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    if s["text"].strip() and s["font"] not in ("Fd597699", "Fd795551", "Fd735654", "Fd824526"):
                        spans.append((s["bbox"][0], s["bbox"][1], s["font"], s["text"].strip()))
        hit = pg.search_for(after) if p == pdf else []
        if p == pdf and not hit:
            return None
        top = hit[0].y0 if hit else 0
        col_left = hit[0].x0 if hit else min(x[0] for x in spans)
        here = [x for x in spans if x[1] > top and -8 < x[0] - col_left < pg.rect.width / 2 - 20]
        if not any(x[2] == "Fd44600" for x in here):  # the list starts at the top of the next column
            col_left += pg.rect.width / 2 - 20
            here = [x for x in spans if -8 < x[0] - col_left < pg.rect.width / 2 - 20]
        spans = here
        # the list: from its first level heading to the next heading in capitals that isn't a level heading
        heads = [x for x in spans if x[2] == "Fd44600"]
        if not heads:
            break
        y0 = min(x[1] for x in heads)
        end = [x[1] for x in spans if x[1] > y0 and x[2] != "Fd44600" and caps_line(x[3])]
        y1 = min(end) if end else 10**6
        lines = [x for x in spans if y0 <= x[1] < y1]
        xs = sorted({round(x[0]) for x in lines})
        mid = (xs[0] + xs[-1]) / 2 if len(xs) > 1 else xs[0] + 1
        ordered = sorted(lines, key=lambda x: (x[0] > mid, x[1]))
        out += ordered
        if p == pdf and len(out) > 4:
            break
    rows, cur = [["Spell Level", "Spells"]], None
    for x, y, font, t in out:
        flat = re.sub(r"\s+", "", t).upper().replace("O", "0").replace("S", "5").replace("]", "7").replace("L", "1")
        m = re.match(r"^(CANTRIP5?\(0LEVE1\)|CANTRIP5?)$|^(\d)(5T|ND|RD|TH|5TH|7H)LEVE1$", flat)
        if font == "Fd44600" or m:
            n = re.match(r"^(\d)", flat)
            cur = ["Cantrips" if flat.startswith("CANTRIP") else ["", "1st", "2nd", "3rd"][int(n.group(1))] if n and int(n.group(1)) <= 3 else f"{n.group(1)}th" if n else t, []]
            rows.append(cur)
            continue
        if cur is not None:
            # the asterisk after a name comes out as quote marks ("Booming blade'\""); an apostrophe inside stays
            name = re.sub(r"\s*['\"’”*;]+$", "*", t)
            cur[1].append(stray_stops(name))
    return [[r[0], r[1]] for r in rows[:1]] + [[r[0], ", ".join(r[1])] for r in rows[1:] if r[1]]


def garbled(p):
    """A paragraph that is really a table or a list the scan ran together: spell rows ("1st bless, cure wounds 3rd …"),
    a stat block's ability line, a "d6 Gift …" table, Tasha's spell lists ("1ST LEVEL … 2ND LEVEL")."""
    return bool(
        len(re.findall(r"\b\d+ ?(st|nd|rd|th) (?!level|and|or|in)[a-z]", p)) >= 2
        or len(re.findall(r"\b\d+ ?(st|nd|rd|th) \d", p)) >= 2
        or re.search(r"\bSTR\b.*\bDEX\b", p)
        or re.match(r"^d(4|6|8|10|12|20|100) [A-Z]", p)
        or len(re.findall(r"\b(LEVEL|LEVE L|CANTRIP)", p)) >= 2
    )


def apply_fixes(key, e, fx):
    """Hand fixes (scripts/classtext-fixes.json), each checked on the page image:
    "cut_from": a heading where the section really ends (a sidebar or the next chapter after it);
    "drop_heads": headings that are art captions or sidebar titles the scan put in the text (just the heading line);
    "drop": paragraphs (their start) that aren't the section's text; "replace": [old, new] in the text;
    "ok": check lines that are the book's own printing."""
    text = list(e["text"])
    if "cut_from" in fx:
        i = next((i for i, x in enumerate(text) if isinstance(x, dict) and norm(x.get("head", "")) == norm(fx["cut_from"])), None)
        if i is None:
            raise SystemExit(f"{key}: cut_from not found: {fx['cut_from']}")
        text = text[:i]
    if "end_at" in fx:  # the section ends inside a paragraph, right after this text (the next chapter runs on in it)
        i = next((i for i, x in enumerate(text) if isinstance(x, str) and fx["end_at"] in x), None)
        if i is None:
            raise SystemExit(f"{key}: end_at not found: {fx['end_at']}")
        text = text[:i] + [text[i][: text[i].index(fx["end_at"]) + len(fx["end_at"])]]
    for h in fx.get("drop_heads", []):
        n = len(text)
        text = [x for x in text if not (isinstance(x, dict) and norm(x.get("head", "")) == norm(h))]
        if len(text) == n:
            raise SystemExit(f"{key}: drop_heads not found: {h}")
    for d in fx.get("drop", []):
        n = len(text)
        text = [x for x in text if not (isinstance(x, str) and x.startswith(d))]
        if len(text) == n:
            raise SystemExit(f"{key}: drop not found: {d}")
    for old, new in fx.get("replace", []):
        joined = "\n".join(x if isinstance(x, str) else json.dumps(x, ensure_ascii=False) for x in text)
        if old not in joined:  # written before stray_stops() dropped the margin marks ("l", "|") from the text
            old = " ".join(w for w in old.split(" ") if w not in ("l", "|", "‘", "~"))
        if old not in joined:
            raise SystemExit(f"{key}: fix not found: {old!r}")
        text = [json.loads(x) if x.startswith("{") else x for x in joined.replace(old, new).split("\n")]
    return {**e, "text": text}


def settle(book, pdfs, text):
    """The second reading settles what it can (headings too); returns the text and the lines left for a look."""
    ocr_book = "PHB" if book == "PHB14" else book
    flat = [x["head"] if isinstance(x, dict) and "head" in x else x for x in text]
    flat = [stops_by_reading(ocr_book, pdfs, x) if isinstance(x, str) else x for x in flat]
    fixed, left = reconcile(ocr_book, pdfs, flat)
    # reconcile drops junk paragraphs: match the rest back to the parts (headings, notes, tables) by position
    out = []
    kept = [i for i, x in enumerate(flat) if not isinstance(x, str) or not textcheck_junk(x)]
    assert len(kept) == len(fixed), (len(kept), len(fixed))
    for i, new in zip(kept, fixed):
        src = text[i]
        if isinstance(src, dict) and "head" in src:
            out.append({"head": title(new) if isinstance(new, str) else src["head"]})
        else:
            # "a d 12": the second reading can make a die out of "l 2" after stray_stops() ran
            out.append(re.sub(r"\b(a|the|one|add|\d) d (\d{1,3})\b", r"\1 d\2", fix_dice(new)) if isinstance(new, str) else new)
    return out, left, ocr_book


def stops_by_reading(book, pdfs, t):
    """A full stop between two lower-case words ("gains the. following", "As an action. you can") is a speck or a comma
    the scan misread: the second reading's own words decide ("action, you" → comma, "the following" → none); when it
    has neither, the stop stays for a look at the page."""
    from textcheck import second_reading

    page = re.sub(r"\s+", " ", " ".join(" ".join(col) for p in pdfs for col in second_reading(book, p))).lower()

    def fix(m):
        a, b = m.group(1), m.group(2)
        if re.search(r"\b(ft|e\.g|i\.e|etc|vs)$", a):
            return m.group(0)
        if f"{a}, {b}" in page or f"{a},{b}" in page:
            return f"{a}, {b}"
        if f"{a} {b}" in page:
            return f"{a} {b}"
        return m.group(0)

    t = re.sub(r"\b([a-z]+)\. ([a-z]+)\b", fix, t)
    # a word split in two ("weaponsm ithing", "glimm erings", "ken~ sei") that the second reading has whole
    from textcheck import book_word

    words = set(re.findall(r"[a-z]+", page))
    toks, out = t.split(" "), []
    for w in toks:
        if out:
            a = re.sub(r"^[^A-Za-z]+|[~]+$", "", out[-1])
            b = re.sub(r"[^A-Za-z]+$", "", w)
            # neither half a word: the second reading runs real words together itself ("calledninjas")
            if a.isalpha() and b.isalpha() and b.islower() and len(a + b) > 5 and (a + b).lower() in words and not book_word(a) and not book_word(b):
                out[-1] = out[-1].rstrip("~") + w
                continue
        out.append(w)
    return " ".join(out)


def ours_right(text, a, b, theirs):
    """Our word is a word and the second reading's version of it isn't ("1st"/"lst", "effect"/"cffect", "spells"/
    "speis"): the second reading slipped, nothing to look at."""
    from textcheck import book_word

    s, e = a, b
    while s > 0 and (text[s - 1].isalnum() or text[s - 1] in "'’-"):
        s -= 1
    while e < len(text) and (text[e].isalnum() or text[e] in "'’"):
        e += 1
    mine = text[s:e]
    other = text[s:a] + theirs + text[b:e]
    good = lambda w: bool(re.fullmatch(r"\d+(st|nd|rd|th)?(-level)?|\d*d\d+", w.lower())) or book_word(w.strip("'’-"))  # noqa: E731
    return bool(mine) and good(mine) and not good(other) and " " not in text[a:b]


def not_text(s):
    """Letters (o read as 0) of something that isn't running text: a feature-summary or class table ("…featuresbarbarian
    levelfeature…", "…levelproficiency…"), or a handwritten note read as soup (hardly any "the", "you", "and")."""
    if re.search(r"features\w*level\w*feature|levelpr0ficiency|pr0ficiencyb0nus|spellsl0tsperspelllevel|levelspells|levelcirclespells", s):
        return True
    common = sum(s.count(w) for w in ("the", "y0u", "and", "y0ur", "0f", "with"))
    return common * 40 < len(s)


def english(s):
    """A stretch of our text that reads as the books' words (90% of them)."""
    from textcheck import book_word

    words = re.findall(r"[A-Za-z']+", s)
    return len(words) >= 3 and sum(book_word(w.strip("'")) for w in words) >= 0.9 * len(words)


def section_diffs(book, pdfs, text, context=30):
    """The whole section against the second reading of its pages, aligned once (aligning each paragraph alone lets a
    short start such as "At 1" match anywhere on the page). Reported: every difference inside the matched stretch, as
    "…before [ours|theirs] after…"; a long stretch only the page has ("[|…]", 60+ letters) is text we may have lost,
    or a sidebar or the next section the scan put in between."""
    from textcheck import letters, second_reading

    # tables are left out: typed off the pages (src/data/classTables.json, its own test) or built from the app's
    # checked spells (scripts/classSpellTables.ts); the second reading reads a table's columns apart anyway
    parts = [x if isinstance(x, str) else "" if "table" in x else x.get("head") or x.get("note") or "" for x in text]
    ours_text = "\n".join(p for p in parts if p)
    page = "\n".join("\n".join(col) for p in pdfs for col in second_reading(book, p))
    theirs, _ = letters(re.sub(r"-\n", "", page))
    ours, pos = letters(ours_text)
    sm = SequenceMatcher(None, ours, theirs, autojunk=False)
    blocks = [b for b in sm.get_matching_blocks() if b.size >= 8]
    if not blocks:
        return ["(section not found on its pages)"]
    lo, hi = blocks[0].a, blocks[-1].a + blocks[-1].size  # our stretch that the page covers
    out = []
    # our text past the page's last match (or before its first): junk, unless it reads as the books' words
    for a, b in ((0, lo), (hi, len(ours))):
        if b - a > 3:
            seg = ours_text[pos[a] : pos[b - 1] + 1]
            if not english(seg):
                out.append(f"[NOT ON THE PAGE: {seg[:90]}]")
    # junk inside a paragraph: a run of 3+ words mostly not words, or a stray letter ("special x. attack")
    from textcheck import book_word

    def bad(w):
        """A token that isn't a word, a number or a name: "ihuiiiloli", "0km}", "Mam:a", "C16s"."""
        core = re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", w)
        if not core or re.fullmatch(r"[\d/+\-–—=×.,]+|\d+(st|nd|rd|th|d\d+)?|\d*d\d+s?", core):
            return False
        if re.search(r"[A-Za-z]\d|\d[A-Za-z]", core) or re.search(r"[{}\[\]\\|~$]", w):
            return True
        if core[0].isupper() or "-" in core or "'" in core or "’" in core:
            return False  # names ("Olidammara"), joined and possessive words
        return not book_word(core)

    for p in parts:
        words = p.split()
        for i in range(len(words) - 2):
            if sum(bad(w) for w in words[i : i + 3]) >= 2:
                out.append(f"[JUNK? …{' '.join(words[max(0, i - 4) : i + 6])}…]")
                break
        for m in re.finditer(r"(?<![A-Za-z])[b-hj-z]\. [a-z]", p):
            out.append(f"[STRAY LETTER? …{p[max(0, m.start() - 30) : m.end() + 20]}…]")
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal" or i2 <= lo or i1 >= hi:
            continue
        if tag == "insert" and j2 - j1 < 60 and (i1 <= lo or i1 >= hi):
            continue
        a = pos[i1] if i1 < len(pos) else len(ours_text)
        b = pos[i2 - 1] + 1 if i2 > i1 else a
        mine = ours_text[a:b]
        if tag != "insert" or j2 - j1 < 60:
            if not mine.strip() and not theirs[j1:j2]:
                continue
            if re.fullmatch(r"(pa?r?t\w*)?(classes|chapter\w*|frenzy)\d*", theirs[j1:j2]) and tag == "insert":
                continue  # the page's running head or foot ("PART 1 | CLASSES")
            if ours_right(ours_text, a, b, theirs[j1:j2]):
                continue
        if tag == "insert" and j2 - j1 >= 30 and not_text(theirs[j1:j2]):
            continue  # Xanathar's feature-summary tables, the class tables, handwritten notes read as letter soup
        if tag == "delete" and english(mine):
            continue  # the second reading lost a line we have (its columns cut differently)
        if tag == "insert" and j2 - j1 >= 60:
            out.append(f"…{ours_text[max(0, a - context):a]}[|{theirs[j1:j2][:90]}…]")
        elif tag == "delete" and i2 - i1 >= 60:
            out.append(f"…{ours_text[max(0, a - context):a]}[{mine[:90]}…|]")
        else:
            out.append(f"…{ours_text[max(0, a - context):a]}[{mine}|{theirs[j1:j2]}]{ours_text[b:b + context]}…")
    return out


def textcheck_junk(x):
    from textcheck import junk

    return junk(x)


def main(check):
    got = extract()
    data = json.loads((ROOT / "scripts/out/wiki-entries.json").read_text(encoding="utf-8"))["classes"]
    keys = [c["key"] for c in data] + [s["key"] for c in data for s in c["subclasses"]]
    for k in keys:
        if k not in got:
            print("NOT FOUND", k)
    fixes_file = ROOT / "scripts/classtext-fixes.json"
    fixes = json.loads(fixes_file.read_text(encoding="utf-8")) if fixes_file.exists() else {}
    tables = json.loads((ROOT / "src/data/classTables.json").read_text(encoding="utf-8"))
    spell_tables_built = json.loads((ROOT / "scripts/out/class-spell-tables.json").read_text(encoding="utf-8"))
    by_title = {t["title"]: t for t in tables.values()}
    out, n_left, settled = {}, 0, set()
    for key, e in got.items():
        fx = fixes.get(key, {})
        g = apply_fixes(key, e, {k: v for k, v in fx.items() if k != "replace"})
        text, left, ocr_book = settle(g["book"], g["pdfs"], g["text"])
        g = apply_fixes(key, {**g, "text": text}, {"replace": fx.get("replace", [])})
        g = {**g, "text": __import__("classtyped").typed(key, g["text"])}
        # the Eldritch Knight's and Arcane Trickster's tables, typed off the page (src/data/classTables.json)
        text = [{"table": [by_title[x["tableref"]]["head"]] + by_title[x["tableref"]]["rows"]} if isinstance(x, dict) and "tableref" in x else x for x in g["text"]]
        # the subclass's spell table, from the app's checked spells (scripts/classSpellTables.ts)
        if key in spell_tables_built and key != "sub:warlock:genie":
            text, placed = put_spell_table(text, spell_tables_built[key])
            if not placed:
                print(f"{key}: spell table has no place")
        text = __import__("classtyped").typed_late(key, text)
        g = {**g, "text": text}
        out[key] = {"book": g["book"], "page": g["page"], "text": text}
        lines = [d for d in section_diffs(ocr_book, g["pdfs"], g["text"]) if not any(o in d.replace("\n", " ¶ ") for o in fx.get("ok", []))]
        lines += [f"[NOT A TABLE YET: {x[:80]}]" for x in text if isinstance(x, str) and garbled(x)]
        out[key]["text"] = __import__("classtyped").typed_final(key, text)
        if not lines:
            settled.add(key)
        if check:
            for d in lines:
                print(f"{key} p{g['page']}: {d}".replace("\n", " ¶ "))
                n_left += 1
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    # Only settled sections reach the app (with the feats, races and backgrounds already there); the rest wait.
    dst = ROOT / "public/wiki-text-2014.json"
    shown = {k: v for k, v in json.loads(dst.read_text(encoding="utf-8")).items() if not k.startswith(("class:", "sub:", "opt:"))}
    shown.update({k: out[k] for k in sorted(settled)})
    dst.write_text(json.dumps(shown, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "sections ->", OUT, "|", n_left, "lines to settle |", len(settled), "settled ->", dst)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main("--check" in sys.argv)
