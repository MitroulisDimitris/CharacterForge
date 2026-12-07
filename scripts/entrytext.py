"""Book text for the Wiki's feats, races and backgrounds (docs/wiki-complete.md task 6, 2026-12-04). Writes
public/wiki-text-2014.json: { "feat:alert" | "race:dwarf14" | "bg:acolyte14": { book, page, text: [paragraph | {table}] } }.

  npx vite-node scripts/wikiList.ts      (the entries and their pages, from the app's data and wikiRefs)
  python scripts/entrytext.py [--check]  (extract, apply scripts/entrytext-fixes.json, compare with a second reading)

An entry's text runs from its heading (on its page or the next) to the next heading among the known names of that
section (every feat is a boundary for the others), or to a stop line. Bullets the scan put on one line are split.
"""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from textcheck import diffs, fix_dice, join_hyphens, reconcile  # noqa: E402
from textcheck import missing as missing_text  # noqa: E402
from spelltextclean import clean  # noqa: E402  (joins words split by the scan, fixes dice slips)

ROOT = Path(__file__).resolve().parent.parent
MD = {"PHB14": "PHB", "XGE": "XGE", "TCE": "TCE"}
# Sections checked against the pages (all their check lines settled): only these reach public/wiki-text-2014.json.
CHECKED = {"feat", "race", "bg"}
# Headings that end a section's last entry (the next part of the chapter).
STOPS = [r"^Chapter \d+:", r"^Part \d", r"^PART \d", r"^Feats$"]  # chapter titles; page footers are stripped, not stops


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("’", "'"))


_books = {}


def book_lines(book):
    """[(printed page, pdf page, line)] of a book's text file."""
    if book not in _books:
        out, page, pdf = [], None, None
        for l in (ROOT / f"reference/books/{MD[book]}.md").read_text(encoding="utf-8").splitlines():
            m = re.match(r"## Page (\d+)\s+\(PDF (\d+)\)", l)
            if m:
                page, pdf = int(m.group(1)), int(m.group(2))
                continue
            if page is not None and l.strip():
                out.append((page, pdf, l.strip()))
        _books[book] = out
    return _books[book]


def find_heading(lines, name, page):
    """Index of the line that is this name's heading, on its page or the next."""
    best, at = 0.0, None
    for i, (p, _, l) in enumerate(lines):
        if p < page or p > page + 3 or len(l) > len(name) + 12:
            continue
        r = SequenceMatcher(None, norm(l), norm(name)).ratio()
        if r > best:
            best, at = r, i
    return at if best >= 0.85 else None


def split_bullets(l):
    l = re.sub(r"^[-.·]\s+(?=[A-Z])", "• ", l)  # bullets the scan read as "-", "." or "·"
    parts = [p.strip() for p in re.split(r"\s*•\s+", l) if p.strip()]
    return [("• " + p if i or l.lstrip().startswith("•") else p) for i, p in enumerate(parts)]


# Races: the book text from "Dwarf Traits" (with the subraces) up to the next race's chapter.
RACE_HEADING = {"Human (Variant)": "Variant Human Traits", "Custom Lineage": "Custom Lineage"}
RACE_STOPS = ["Dwarf", "Elf", "Halfling", "Human", "Dragonborn", "Gnome", "Half-Elf", "Half-Orc", "Tiefling", "Chapter 3: Classes"]


def heading_of(e):
    if e["key"].startswith("race:"):
        return RACE_HEADING.get(e["name"], e["name"] + " Traits")
    return e["name"]


def extract(entries, book):
    lines = book_lines(book)
    heads = {}
    for e in entries:
        i = find_heading(lines, heading_of(e), e["page"])
        if i is not None:
            heads[e["key"]] = i
    starts = sorted(heads.values())
    out = {}
    for e in entries:
        i = heads.get(e["key"])
        if i is None:
            continue
        nxt = next((s for s in starts if s > i), len(lines))
        paras, pdfs = [], set()
        for p, pdf, l in lines[i + 1 : nxt]:
            if any(re.match(s, l) for s in STOPS) or (e["key"].startswith("race:") and l in RACE_STOPS):
                break
            if e["key"].startswith("feat:") and p > lines[i][0] + 1:  # a feat is never longer than its page and the next
                break
            pdfs.add(pdf)
            # page footers ("CHAPTER 1 I CHARACTER OPTIONS"), alone or inside a sentence the page break cut
            l = re.sub(r"\s*CHAPTER [\dlI]+\s*[I|l]\s*[A-Z][A-Z' ]+[A-Z]\b(\s*\d{1,3}\b)?", "", l).strip()
            if l:
                paras += split_bullets(l)
        text = [fix_dice(clean(join_hyphens(t))) for t in join_lines(paras)]
        if e["key"].startswith("race:"):
            text = race_parts(text, e)
        if e["key"].startswith("bg:"):
            text = background_parts(text)
        out[e["key"]] = {"book": book, "page": lines[i][0], "pdfs": sorted(pdfs | {lines[i][1]}), "text": text}
    return out


COMMON_TRAITS = ["Ability Score Increase", "Age", "Alignment", "Size", "Speed", "Darkvision", "Languages", "Subrace", "Skill Versatility"]


def race_parts(text, e):
    """Traits the scan put on one line split apart ("…30 feet. Languages. You can…"); subrace names as headings."""
    leads = sorted(set(COMMON_TRAITS + e.get("traits", [])), key=len, reverse=True)
    lead_re = re.compile(r"(?<=[.)]) (?=(?:" + "|".join(re.escape(x) for x in leads) + r")\. )")
    out = []
    for t in text:
        for part in lead_re.split(t):
            m = next((n for n in e.get("lineages", []) if part.startswith(n + " ") and not part.startswith(n + ".")), None)
            if m:
                out += [{"head": m}, part[len(m) + 1 :]]
            else:
                out.append(part)
    return out


DTABLE = re.compile(r"^(d\d+) ([A-Z][A-Za-z' ]+?) 1 (.*)$")


def background_parts(text):
    """"d8 Personality Trait 1 I idolize…" and the numbered lines after it → a table; "Skill Proficiencies: … Languages: …"
    split into one line each; "Feature: Shelter of the Faithful" as a heading."""
    out, table, n = [], None, 0
    for t in text:
        if not isinstance(t, str):
            out.append(t)
            continue
        m = DTABLE.match(t)
        if m:
            table = {"table": [[m.group(1), m.group(2)]]}
            out.append(table)
            n, t = 1, "1 " + m.group(3)
        if table is not None:
            # rows merged on one line ("3 I see omens… 4 Nothing can…"): split at the next number
            pieces = re.split(r" (?=(?:%s) [A-Z])" % "|".join(str(k) for k in range(n + 1, n + 9)), t)
            rows_ok = False
            for piece in pieces:
                r = re.match(r"^(\d+) (.*)$", piece)
                if r and int(r.group(1)) == n + (0 if len(table["table"]) == 1 and n == 1 else 1) or (r and int(r.group(1)) == len(table["table"])):
                    table["table"].append([r.group(1), r.group(2)])
                    n = int(r.group(1))
                    rows_ok = True
                elif len(table["table"]) > 1 and not DTABLE.match(piece) and (rows_ok or not re.match(r"^[A-Z][a-z]+ [A-Z]", piece)):
                    table["table"][-1][1] += " " + piece  # a row broken over lines
                    rows_ok = True
                else:
                    table = None
                    out.append(piece)
            if table is not None and len(table["table"]) - 1 >= int(table["table"][0][0][1:]):
                table = None  # all rows read
            continue
        f = re.match(r"^Feature: (.+)$", t)
        if f and len(t) < 60:
            out.append({"head": f.group(1)})
            continue
        out += [x.strip() for x in re.split(r" (?=(?:Skill Proficiencies|Tool Proficiencies|Languages|Equipment): )", t)]
    return out


def join_lines(paras):
    out = []
    for l in paras:
        # "Prerequisite: Elf or half-elf" runs into the next sentence in the scan: split it off
        m = re.match(r"^(Prerequisite: [^.]*?(?:\bor\b [a-z-]+|[a-z]+ \d+ or higher|[A-Za-z-]+))\s+([A-Z].*)$", l)
        if m and not out:
            out += [m.group(1), m.group(2)]
            continue
        if out and not l.startswith("• ") and not out[-1].startswith("Prerequisite:") and not re.search(r"[.:!?)]$", out[-1]):
            prev = out[-1]
            out[-1] = prev[:-1] + l if re.search(r"[a-z]-$", prev) else prev + " " + l
        else:
            out.append(l)
    return out


def apply_fixes(key, e, fx):
    text = fx.get("text") or e["text"]
    for old, new in fx.get("replace", []):
        joined = "\n".join(t if isinstance(t, str) else json.dumps(t, ensure_ascii=False) for t in text)
        if old not in joined:
            raise SystemExit(f"{key}: fix not found: {old!r}")
        text = [json.loads(t) if t.startswith("{") else t for t in joined.replace(old, new).split("\n")]
    return {**e, "text": text}


def main(check, only):
    data = json.loads((ROOT / "scripts/out/wiki-entries.json").read_text(encoding="utf-8"))
    fixes_file = ROOT / "scripts/entrytext-fixes.json"
    fixes = json.loads(fixes_file.read_text(encoding="utf-8")) if fixes_file.exists() else {}
    dst = ROOT / "public/wiki-text-2014.json"
    out = json.loads(dst.read_text(encoding="utf-8")) if dst.exists() else {}
    for section in only:
        entries = data[section]
        for book in sorted({e["book"] for e in entries}):
            got = extract([e for e in entries if e["book"] == book], book)
            for e in entries:
                if e["book"] != book:
                    continue
                if e["key"] not in got:
                    typed = fixes.get(e["key"], {})
                    if "text" in typed and "page" in typed:  # heading lost in the scan: typed off the page image
                        got[e["key"]] = {"book": book, "page": typed["page"], "pdfs": [], "text": typed["text"]}
                    else:
                        print("NOT FOUND", e["key"], e["name"], book, e["page"])
                        continue
                fx = fixes.get(e["key"], {})
                g = apply_fixes(e["key"], got[e["key"]], fx)
                ocr_book = "PHB" if book == "PHB14" else book
                left = []
                if "text" not in fx:  # typed text is checked already; the rest: what the second reading settles
                    text, left = reconcile(ocr_book, g["pdfs"], g["text"])
                    g["text"] = [fix_dice(x) if isinstance(x, str) else x for x in text]
                if "page" in fx:
                    g["page"] = fx["page"]
                out[e["key"]] = {"book": g["book"], "page": g["page"], "text": g["text"]}
                if check:
                    ok = fx.get("ok", [])
                    for d in left + missing_text(ocr_book, g["pdfs"], g["text"]):
                        if not any(o in d for o in ok):
                            print(f"{e['key']} p{g['page']}: {d}")
    # Only sections whose text is checked go to the app; the others wait in scripts/out (2026-12-04: races and backgrounds).
    shown = {k: v for k, v in out.items() if k.split(":")[0] in CHECKED}
    dst.write_text(json.dumps(shown, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (ROOT / "scripts/out/wiki-text-unchecked.json").write_text(json.dumps({k: v for k, v in out.items() if k not in shown}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(shown), "entries ->", dst, "|", len(out) - len(shown), "unchecked -> scripts/out/wiki-text-unchecked.json")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main("--check" in sys.argv, args or ["feats", "races", "backgrounds"])
