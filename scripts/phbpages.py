"""The PHB scan's text layer in reading order, with the font telling headings from text (docs/wiki-complete.md task 5).
reference/books/PHB.md mixes up the columns on the class pages ("Primal Paths" lands between two barbarian features),
so the class text is rebuilt from the PDF's own lines:

  page_lines(pdf_page) -> [(kind, text, y, indented)] in reading order: left column, then right; kind is
    "h2" (CenturySchoolbook-Bold: "Primal Paths"), "h3" (Georgia: "Rage", "Path of the Berserker"), "h4" (small capitals
    in the text font: a subclass feature, "Frenzy"),
    "small" (6 pt: tables and sidebars), "text".
  python scripts/phbpages.py 43        (one page, printed; "python scripts/phbpages.py TCE 44" for Tasha's, read the same
                                       way: its fonts tell headings, "3rd-level … feature" lines, sidebars and captions apart)
"""
import re
import sys
from pathlib import Path

import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "reference/books/PHB2014.pdf"
PDFS = {"PHB": PDF, "TCE": ROOT / "reference/books/TCE.pdf", "XGE": ROOT / "reference/books/XGE.pdf", "DMG": ROOT / "reference/books/Dungeon Master's Guide.pdf"}
_docs = {}


def doc(book="PHB"):
    if book not in _docs:
        _docs[book] = fitz.open(str(PDFS[book]))
    return _docs[book]


# Tasha's fonts (the PDF's own names; one font can serve two roles, so the text decides too). Checked on the class pages.
TCE_DROP = {"Fd795551", "Fd735654", "Fd31874", "Fd879452", "Fd363437", "Fd511488", "Fd879410", "Fd879456", "Fd879413", "Fd333931"}
TCE_HEAD = {"Fd109300", "Fd26932", "Fd824526", "Fd675632", "Fd292334"}
TCE_SMALL = {"Fd716817", "Fd735653", "Fd5751", "Fd148810"}
FEATURE_LINE = re.compile(r"^\d+ ?(st|nd|rd|th)-leve?l? [A-Za-z' ]+ feature$")  # "1st-leve": a slip of the scan


def caps(s):
    letters = [c for c in s if c.isalpha()]
    return len(letters) >= 3 and sum(c.isupper() for c in letters) / len(letters) >= 0.7


def xge_kind(spans, text):
    """Xanathar's text layer is one font (an OCR layer); headings are its lines in capitals at 8.3 pt or more, art
    captions capitals under 7.5 pt. (Feature headings run from 8.4 pt, "EMPOWERED HEALING", to 11 pt.)"""
    size = max(s["size"] for s in spans)
    letters = [c for c in text if c.isalpha()]
    # some capitals read as small letters ("M AGIC A now"): a short line mostly in capitals at heading size will do
    capsish = caps(text) or (len(text) < 40 and len(letters) >= 5 and sum(c.isupper() for c in letters) / len(letters) >= 0.6 and size >= 8.3)
    if capsish and not FEATURE_LINE.match(text.strip()):
        if size >= 8.3:
            return "h3"
        if size < 7.5:
            return None
    return "text"


def tce_kind(spans, text):
    font = max(spans, key=lambda s: len(s["text"].strip()))["font"]
    if font in TCE_DROP:
        return None
    if FEATURE_LINE.match(text.strip()):
        return "feat"
    if font in ("Fd832082", "Fd879453") and caps(text):  # section headings, the class's name
        return "h2"
    if font in TCE_HEAD and caps(text):
        return "h3"
    if font in TCE_SMALL:
        return "small"
    if font in ("Fd809040", "Fd507544") and re.match(r"^[A-Z][\w' -]{1,40}\. ", text):
        return "runin"  # a run-in name in bold ("Bite. Your mouth transforms…"): its own paragraph
    return "text"


SMALL = {"of", "the", "and", "a", "an", "to", "in", "on", "for", "with", "at", "by", "from", "or"}


def kind_of(spans, raw=""):
    f = max(spans, key=lambda s: len(s["text"].strip()))
    font, size = f["font"], f["size"]
    if "Bold" in font and size >= 9.5:
        return "h2"
    if font.startswith("Georgia"):
        return "h3"
    # subclass feature headings: small capitals in the text font, a 7.5 pt letter starting each word, 6 pt after it
    sizes = {round(s["size"]) for s in spans if s["text"].strip()}
    letters = "".join(s["text"] for s in spans).replace(" ", "")
    spaced = re.fullmatch(r"(?:\S ){3,}\S", re.sub(r"\s+", " ", raw).strip())
    if 2 < len(letters) < 40 and (len(spans) >= len(letters) / 3 or spaced) and max(sizes) <= 8:
        return "h4"
    if size < 6.8:
        return "small"
    return "text"


DMG_CAPS = re.compile(r"[A-Z0-9 '’:,&/\-\(\)\.\?]{4,}")


def dmg_kind(spans, raw):
    """The Dungeon Master's Guide: headings are capitals, the size says the level (13.8 pt section, 10.4-10.9 pt option, 8.4-8.9 pt
    variant, Helvetica 7.4-8.1 pt a table's title); the running footer is dropped (None)."""
    f = max(spans, key=lambda s: len(s["text"].strip()))
    size, r = f["size"], raw.strip()
    if size < 7.0:
        return None
    if DMG_CAPS.fullmatch(r) and not re.fullmatch(r"[\d\- ]+", r):
        if size >= 13:
            return "h2"
        if size >= 10.2:
            return "h3"
        if 8.2 <= size <= 9.1 and "Times" in f["font"]:
            return "h4"
        if "Helvetica-Bold" in f["font"] and 7.3 <= size <= 8.2:
            return "h4"
    return "small" if size < 8.0 else "text"


def heading_text(spans):
    """Headings are set in small capitals letter by letter ("I n d o m i t a b l e"): a word starts at each bigger letter."""
    big = max(s["size"] for s in spans)
    out = ""
    for s in spans:
        t = s["text"].replace(" ", "")
        if s["size"] >= big - 0.3 and out:
            out += " "  # a bigger letter, or a bigger blank, starts a word
        out += t
    out = re.sub(r"\s+", " ", out).strip()
    # one span spaced letter by letter loses its word breaks: split before capitals ("BonusProficiencies")
    out = " ".join(re.sub(r"(?<=[a-z])(?=[A-Z])", " ", w) if len(w) > 12 else w for w in out.split(" "))
    # the scan's spaces around marks: "Two -Weapon", "Land ’s", "Divinity :Turn"
    out = re.sub(r" (?=[-’':])", "", out)
    out = re.sub(r":(?=\S)", ": ", out)
    return out


def gutter(lines, width):
    """The x between the two columns: the middle band no line crosses."""
    lo, hi = int(width * 0.3), int(width * 0.7)
    cover = [0] * (hi - lo)
    main_font = lambda l: max(l["spans"], key=lambda s: len(s["text"].strip()))["font"]  # noqa: E731
    fonts = [main_font(l) for l in lines]
    body = max(set(fonts), key=fonts.count) if fonts else None
    for l in lines:
        x0, _, x1, _ = l["bbox"]
        # only the columns' own lines, in the body font: table rows (another font, often full width) would hide the gap
        if main_font(l) != body or not width * 0.28 < x1 - x0 < width * 0.5:
            continue
        for x in range(max(lo, int(x0)), min(hi, int(x1))):
            cover[x - lo] += 1
    # the band crossed by the fewest lines (a table's wide feature cells can cross it a few times)
    floor = min(cover) if cover else 0
    best, run, start, at = -1, 0, 0, width / 2
    for i, c in enumerate(cover + [10**6]):
        if c <= floor:
            if run == 0:
                start = i
            run += 1
        else:
            if run > best:
                best, at = run, lo + start + run / 2
            run = 0
    return at


def page_lines(pdf_page, book="PHB"):
    pg = doc(book)[pdf_page - 1]
    lines = []
    for b in pg.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            if any(s["text"].strip() for s in l["spans"]):
                lines.append({"bbox": l["bbox"], "spans": l["spans"]})
    tabs = []
    if (book == "DMG" and not (263 <= pdf_page <= 273)) or (book == "XGE" and pdf_page >= 88):  # shaded tables of the DMG (dmgtables.py); pp. 263-273 are fixed up by rulebook_dmg.py
        import dmgtables

        tabs = dmgtables.tables_of(pdf_page, book)
        inside = lambda l, b: b[0] - 2 <= (l["bbox"][0] + l["bbox"][2]) / 2 <= b[2] + 2 and b[1] - 2 <= (l["bbox"][1] + l["bbox"][3]) / 2 <= b[3] + 2
        lines = [l for l in lines if not any(inside(l, t["bbox"]) for t in tabs)]
    g = gutter(lines, pg.rect.width)
    rows = []
    for t in tabs:  # the table stands where it starts: in the column its left edge is in, at its top
        import json as _json

        col = 0 if (t["bbox"][0] + t["bbox"][2]) / 2 < g else 1
        if t.get("title"):
            rows.append((col, t["bbox"][1] - 0.5, t["bbox"][0], "h3", t["title"]))
        rows.append((col, t["bbox"][1], t["bbox"][0], "table", _json.dumps({"table": t["rows"]}, ensure_ascii=False)))
    for l in lines:
        x0, y0, x1, y1 = l["bbox"]
        col = 0 if (x0 + x1) / 2 < g else 1
        raw = "".join(s["text"] for s in l["spans"])
        if book in ("TCE", "XGE", "DMG"):
            k = {"TCE": tce_kind, "XGE": xge_kind, "DMG": dmg_kind}[book]([s for s in l["spans"] if s["text"].strip()], raw)
            if k is None:
                continue
            # soft hyphens at line ends; headings in capitals → title case later
            rows.append((col, y0, x0, k, re.sub(r"\s+", " ", raw.replace("­", "-")).strip()))
            continue
        k = kind_of([s for s in l["spans"] if s["text"].strip()], raw)
        t = heading_text(l["spans"]) if k in ("h2", "h3", "h4") else raw
        # a text line the scan split letter by letter isn't a heading: heading words start with a capital
        if k in ("h3", "h4") and any(w[:1].islower() and w not in SMALL for w in t.split()):
            k, t = "text", "".join(s["text"] for s in l["spans"])
        rows.append((col, y0, x0, k, re.sub(r"\s+", " ", t).strip()))
    rows.sort(key=lambda r: (r[0], round(r[1] / 2), r[2]))
    # pieces of one printed line (same column, same y) joined
    out = []
    for col, y, x, k, t in rows:
        if out and out[-1][3] == col and abs(out[-1][2] - y) < 2.5 and out[-1][0] == k and k != "table":
            out[-1] = (k, out[-1][1] + " " + t, out[-1][2], col, out[-1][4])
        else:
            out.append((k, t, y, col, x))
    # a paragraph's first line is indented: compare with the column's usual left edge
    left = {}
    for k, t, y, col, x in out:
        if k == "text":
            left.setdefault(col, []).append(round(x))
    edge = {c: max(set(v), key=v.count) for c, v in left.items()}
    return [(k, t, y, k == "text" and x - edge.get(col, x) > 4) for k, t, y, col, x in out]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for k, t, y, ind in page_lines(int(sys.argv[-1]), sys.argv[1] if sys.argv[1] in ("TCE", "XGE") else "PHB"):
        print(f"{k:5} {y:6.1f} {'>' if ind else ' '} {t}")
