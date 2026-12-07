"""Book text for the Wiki's magic items that aren't in the SRD (docs/wiki-complete.md task 4, 2026-12-04): Xanathar's common
items (XGE p136-140), Tasha's items (TCE chapter 3) and the DMG items the SRD leaves out. Writes public/item-text-2014.json:
{ item id: { book, page, text: [paragraph | {table}] } } (the shape of the spell text, so SpellParts can show it).

  python scripts/itemtext.py            (extract, apply scripts/itemtext-fixes.json, check against a second reading)
  python scripts/itemtext.py --check    (also print every place the scan's text and the second reading disagree)

Steps: the item's heading in reference/books/<BOOK>.md → its body up to the next heading (page furniture and art captions
dropped) → hand fixes (scripts/itemtext-fixes.json: "replace" pairs, or the whole "text", read off the page image) → the
differences from scripts/textcheck.py, to look at on the page image until none are left but the second reading's own slips
(listed as "ok" in the fixes file).
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from textcheck import diffs, fix_dice, join_hyphens, reconcile  # noqa: E402
from textcheck import missing as missing_text  # noqa: E402
from spelltextclean import clean  # noqa: E402  (joins words split by the scan, fixes dice slips)

ROOT = Path(__file__).resolve().parent.parent
# Where each book's items are (printed pages) and PDF page = printed + offset.
RANGES = {"XGE": (136, 140, 1), "TCE": (118, 140, 1), "DMG": (150, 227, 0)}
TYPE = re.compile(r"^(Wondrous item|Armor|Weapon|Potion|Ring|Rod|Staff|Wand|Scroll)\b.{0,160}?\b(common|uncommon|rare|very rare|legendary|artifact|rarity varies)\b", re.I)
JUNK = re.compile(r"^(CHAPTER \d+.*|CHAPTER\s*\d.*|.*\|\s*(TREASURE|MAGICAL MISCELLANY|DUNGEON MASTER'S TOOLS).*|\d{1,3})$", re.I)


def norm(s):
    return re.sub(r"[^a-z0-9+]", "", s.lower().replace("’", "'"))


def pages(book):
    lo, hi, off = RANGES[book]
    lines, page = [], None
    for l in (ROOT / f"reference/books/{book}.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"## Page (\d+)", l)
        if m:
            page = int(m.group(1))
            continue
        if page is not None and lo <= page <= hi:
            lines.append((page, l.strip()))
    return lines, off


def is_name(s):
    letters = re.sub(r"[^A-Za-z]", "", s)
    return 2 < len(s) < 60 and letters and sum(c.isupper() for c in letters) / len(letters) >= 0.65


def headings(lines):
    """(index of the name line, name, type line, index where the body starts)."""
    out = []
    for i, (_, l) in enumerate(lines):
        m = re.match(r"^(.+?)\s+((?:Wondrous item|Armor|Weapon|Potion|Ring|Rod|Staff|Wand|Scroll)\b.*)$", l)
        if m and is_name(m.group(1)) and TYPE.match(m.group(2)):
            out.append((i, m.group(1), m.group(2), i + 1))
            continue
        # a type line the scan garbled ("Stat}: common", "~od, uncommon (+1)…") right after the name, or on its line
        m = re.match(r"^(.+?)\s+(\S{1,8}[,:;]?\s+(common|uncommon|rare|very rare|legendary|artifact)\b.*)$", l)
        if m and is_name(m.group(1)):
            out.append((i, m.group(1), m.group(2), i + 1))
            continue
        weird = re.match(r"^\W?\S{1,8}[,:;]?\s+(common|uncommon|rare|very rare|legendary|artifact)\b", l)
        if (TYPE.match(l) or weird) and len(l) < 220:
            j = i - 1
            while j >= 0 and not lines[j][1]:
                j -= 1
            if j >= 0 and is_name(lines[j][1]):
                out.append((j, lines[j][1], l, i + 1))
    return out


def body(lines, start, end):
    paras, page = [], lines[start][0] if start < len(lines) else None
    for _, l in lines[start:end]:
        if not l or JUNK.match(l):
            continue
        if SECTION_END.search(l):  # the chapter's next section (XGE's item tables) is not this item
            break
        if is_name(l) and len(l) < 40:  # art captions and labels in capitals
            continue
        l = re.sub(r"^[-•]\s+", "• ", l)
        # art captions in capitals the scan put inside a sentence ("200 pounds of CAULDRON OF REBIRTH salt")
        l = re.sub(r" (?:[A-Z][A-Z'’-]{2,} ){1,5}[A-Z][A-Z'’-]{2,}(?= [a-z(])", "", l)
        paras.append(l)
    return paras, page


SECTION_END = re.compile(r"MAGIC ITEM TABLES|Item Type Attune\?|^SENTIENT MAGIC ITEMS|^ARTIFACTS$|^OTHER REWARDS")


def main(check):
    fixes = json.loads((ROOT / "scripts/itemtext-fixes.json").read_text(encoding="utf-8")) if (ROOT / "scripts/itemtext-fixes.json").exists() else {}
    want = json.loads((ROOT / "scripts/out/book-items.json").read_text(encoding="utf-8"))  # [{id, name, source}] from bookItems.ts
    found = {}
    for book in ("XGE", "TCE", "DMG"):
        lines, off = pages(book)
        hs = headings(lines)
        for k, (i, name, typ, b0) in enumerate(hs):
            end = hs[k + 1][0] if k + 1 < len(hs) else len(lines)
            paras, _ = body(lines, b0, end)
            found.setdefault(book, []).append({"name": name, "type": typ, "page": lines[i][0], "pdf": lines[i][0] + off, "end_pdf": lines[end - 1][0] + off, "text": paras})
    out, missing, report = {}, [], []
    for it in want:
        book = it["source"]
        base = re.sub(r",? \+\d$| \((uncommon|rare|very rare)\)$", "", it["name"])
        fx = fixes.get(it["id"]) or fixes.get(base) or fixes.get(base.split(" (")[0]) or {}  # variants ("Instrument of the Bards (Cli Lyre)") share one
        key = norm(fx.get("heading", re.sub(r" \(.*\)$", "", base)))
        cands = [f for f in found.get(book, []) if norm(f["name"]).startswith(key)]
        if not cands:  # garbled headings ("RoD OF THE PACT KEEPER", "ARMOR OF GLEAMlNG"): the closest one
            from difflib import SequenceMatcher

            best = max(found.get(book, []), key=lambda f: SequenceMatcher(None, norm(f["name"])[: len(key) + 4], key).ratio())
            if SequenceMatcher(None, norm(best["name"])[: len(key) + 4], key).ratio() > 0.8:
                cands = [best]
        if not cands and "text" in fx and "page" in fx:  # typed off the page image (heading lost in the scan)
            cands = [{"name": base, "page": fx["page"], "pdf": fx["page"] + RANGES[book][2], "end_pdf": fx["page"] + RANGES[book][2], "text": []}]
        if not cands:
            missing.append(f"{book} {it['name']}")
            continue
        f = cands[0]
        text = fx.get("text") or f["text"]
        if "text" not in fx:
            text = [fix_dice(clean(join_hyphens(x))) if isinstance(x, str) else x for x in join_lines(text)]
        # replacements work on the paragraphs (after the scan's lines are joined); a newline in a replacement splits one
        for old, new in fx.get("replace", []):
            joined = "\n".join(t if isinstance(t, str) else json.dumps(t) for t in text)
            if old not in joined:
                raise SystemExit(f"{it['name']}: fix not found: {old!r}")
            text = [json.loads(t) if t.startswith("{") else t for t in joined.replace(old, new).split("\n")]
        pdfs = list(range(f["pdf"], f["end_pdf"] + 1))
        left = []
        if "text" not in fx:  # typed text is checked already
            text, left = reconcile(book, pdfs, text)
            text = [fix_dice(x) if isinstance(x, str) else x for x in text]  # once more: the fixes above can make "l d4" into "1 d4"
        out[it["id"]] = {"book": book, "page": f["page"], "text": text}
        if check and base not in report:
            report.append(base)
            ok = set(fx.get("ok", []))
            for d in left + missing_text(book, pdfs, text):
                if not any(o in d for o in ok):
                    print(f"{book} p{f['page']} {base}: {d}")
    dst = ROOT / "public/item-text-2014.json"
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "items ->", dst, "| not found:", missing)


def join_lines(paras):
    """The scan's lines → paragraphs: a line ending a sentence ends a paragraph; "• " starts one; broken words joined."""
    out = []
    for l in paras:
        if not isinstance(l, str):
            out.append(l)
            continue
        if out and isinstance(out[-1], str) and not l.startswith("• ") and not re.search(r"[.:!?)]$", out[-1]):
            prev = out[-1]
            out[-1] = prev[:-1] + l if re.search(r"[a-z]-$", prev) else prev + " " + l
        else:
            out.append(l)
    return split_property_lists(out)


def split_property_lists(paras):
    """"• 2 minor beneficial properties 1 major beneficial property Properties of the Eye. Your…" (an artifact's list the
    scan put on one line, with the next paragraph) → one bullet each, then the paragraph."""
    out = []
    for p in paras:
        if not isinstance(p, str) or not re.search(r"\d (minor|major) (beneficial|detrimental) propert", p):
            out.append(p)
            continue
        p = re.sub(r"^•?\s*", "", p)
        head, _, rest = p.partition(" ")
        parts = re.split(r" •? ?(?=\d (?:minor|major) (?:beneficial|detrimental))", p)
        for part in parts:
            m = re.match(r"^(\d (?:minor|major) (?:beneficial|detrimental) propert(?:y|ies))\s*(.*)$", part)
            if m:
                out.append("• " + m.group(1))
                if m.group(2):
                    out.append(m.group(2).lstrip("• "))
            else:
                out.append(part)
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main("--check" in sys.argv)
