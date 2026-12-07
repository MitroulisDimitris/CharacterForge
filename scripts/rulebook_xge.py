"""Xanathar's tool pages (rulebook.py). The PDF's text layer reads each tool's "Activity DC" table in a jumble ("DC Activity 15 Catch a
player cheating Gain insight …") and, around a page break, runs the next tool's text into the previous one. So:
 - xge_tool_tables(): the table of each tool is rebuilt from the book's text file (reading order is right there);
 - rebuild_from_md(): five pages the two-column reading scrambled are rebuilt from the text file between two titles."""
import difflib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SQ = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())
DIGITS = str.maketrans({"O": "0", "l": "1", "S": "5"})
HEADER = re.compile(r"\b(Activityr? DC|DC Activityr?)\b\s*")
ROW = re.compile(r"([A-Za-z][A-Za-z' ,/\-]*?)\s+([0-9OlS]{2}|Varies)(?=\s|$)")
LABEL = re.compile(r"^[A-Z][A-Za-z,' ]{2,40}\. [A-Z]")  # "Components. A set of…": a paragraph of a tool page
ALIASES = {"xge-weavers-tools": "WEAVER", "xge-poisoners-kit": "POISONER", "xge-calligraphers-supplies": "CALLIGRAPHER", "xge-cooks-utensils": "COOK",
           "xge-land-and-water-vehicles": "VEHICLES", "xge-musical-instruments": "MUSICAL INSTRUMENT"}

# pages the two-column reading scrambled: rebuilt from the text file between two lines (the first line's start, the next page's first line)
FROM_MD = {
    "xge-calligraphers-supplies": ("CALLIGRAPHER'S SUPPLIES Calligraphy", "CARPENTER'S TOOLs Skill"),
    "xge-thieves-tools": ("THIEVES' TOOLS Perhaps", "TINKER'S TOOLS A set"),
    "xge-tinkers-tools": ("TINKER'S TOOLS A set", "Waxvsa"),
    "xge-weavers-tools": ("Waxvsa", "Wooncxavsa"),
    "xge-woodcarvers-tools": ("Wooncxavsa", "SPELLCASTING"),
}
TITLE_PREFIX = re.compile(r"^[A-Za-z'‘’]+ (TOOLS|SUPPLIES)\s+(?=[A-Z])|^[A-Z' ’]{6,}\s+(?=[A-Z][a-z])")


def rows_of(blob):
    blob = HEADER.sub("", blob.strip(), count=1)
    rows = [(re.sub(r"^(?:[A-Z'\u2019]+ )+(?=[A-Z][a-z])", "", m.group(1).strip()), m.group(2) if m.group(2) == "Varies" else m.group(2).translate(DIGITS)) for m in ROW.finditer(blob)]
    return [r for r in rows if len(r[0]) <= 70 and not r[0].startswith("Page") and not re.search(r"\byou\b", r[0])]


def standalone_titles(md, name, pid):
    key = ALIASES.get(pid)
    out = []
    for n, l in enumerate(md):
        t = l.strip()
        if not t or len(t) > 40 or not t.upper() == t:
            continue
        if SQ(t) == SQ(name) or (key and t.startswith(key)) or difflib.SequenceMatcher(None, SQ(t), SQ(name)).ratio() >= 0.85:
            out.append(n)
    return out


def table_after(md, n):
    parts = []
    for l in md[n + 1 : n + 14]:
        t = l.strip()
        if not t:
            continue
        if (t.upper() == t and len(t) < 40 and not HEADER.match(t)) or re.match(r"^[A-Z' ’]{6,} [A-Z][a-z]", t):
            break
        parts.append(t)
    return rows_of(" ".join(parts))


def xge_tool_tables(res):
    md = (ROOT / "reference/books/XGE.md").read_text(encoding="utf-8").split("\n")
    for pid, p in res.items():
        if not pid.startswith("xge-") or pid in FROM_MD:
            continue
        name = p["name"]

        def gone(x):
            return isinstance(x, dict) and "head" in x and (difflib.SequenceMatcher(None, SQ(x["head"]), SQ(name)).ratio() >= 0.7 or x["head"] in ("Vehicles", "Musical Instrument"))

        p["text"] = [x for x in p["text"] if not gone(x)]
        i = next((n for n, x in enumerate(p["text"]) if isinstance(x, str) and HEADER.search(x)), None)
        if i is None:
            print("no table header in", pid)
            continue
        rows = []
        for n in standalone_titles(md, name, pid):
            rows = table_after(md, n)
            if rows:
                break
        if not rows:  # the PDF layer's own string, when it reads in order
            blob = HEADER.split(p["text"][i], maxsplit=1)[-1].strip()
            if not re.match(r"^\d\d\s", blob):
                rows = rows_of(blob)
        before = HEADER.split(p["text"][i], maxsplit=1)[0].strip()
        new = ([before] if len(before) > 20 else []) + ([{"table": [["Activity", "DC"]] + [list(r) for r in rows]}] if rows else [])
        if not rows:
            print("no rows for", pid)
        p["text"][i : i + 1] = new
    return res


def rebuild_from_md(res):
    sys.path.insert(0, str(ROOT / "scripts"))
    import classtext

    md = (ROOT / "reference/books/XGE.md").read_text(encoding="utf-8").split("\n")
    for pid, (a, b) in FROM_MD.items():
        i = next(n for n, l in enumerate(md) if l.startswith(a) and n > 5200)
        j = next(n for n, l in enumerate(md) if n > i + 3 and l.startswith(b) and (b != "SPELLCASTING" or l.strip() == "SPELLCASTING"))
        paras, table_lines = [], None
        for n in range(i, j):
            t = md[n].strip()
            if not t or t.startswith("## Page"):
                continue
            if n == i:
                t = TITLE_PREFIX.sub("", t)
            if table_lines is None and (HEADER.search(t) or (t.upper() == t and len(t) < 40 and n > i) or re.match(r"^[A-Z' ’]{6,}[a-z]?\s+(Pick|Activity|DC)", t)):
                table_lines = [t]  # the table's title (and header)
                continue
            if table_lines is not None:
                if LABEL.match(t):  # a paragraph again: the table is over
                    paras.append({"table": [["Activity", "DC"]] + [list(r) for r in rows_of(" ".join(table_lines))]})
                    table_lines = None
                else:
                    table_lines.append(t)
                    continue
            paras.append(t)
        if table_lines is not None:
            paras.append({"table": [["Activity", "DC"]] + [list(r) for r in rows_of(" ".join(table_lines))]})
        joined = []  # a paragraph the text file broke across lines (no full stop at the end of the line)
        for t in paras:
            if isinstance(t, str) and joined and isinstance(joined[-1], str) and not re.search(r"[.:!?)\"”]$", joined[-1]):
                joined[-1] += " " + t
            else:
                joined.append(t)
        res[pid]["text"] = [classtext.stray_stops(classtext.fix_dice(classtext.clean(classtext.join_hyphens(x)))) if isinstance(x, str) else x for x in joined]
    return res
