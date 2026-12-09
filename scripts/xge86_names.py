"""XGE Appendix B (character names, pdf pp.177-196) from the OCR boxes (ocrboxes.py): 4 columns of d100 lists per page, names listed in two-per-row
ranges (01-02 ... 99-00, 50 names a list); a list can run on into the next column or page. names_lists() -> [(heading, [name, ...])]."""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import ocrboxes  # noqa: E402

RANGE = re.compile(r"^\W*([\dOolIi]{1,2})\s*[-\u2013\u2014\u2212~=_]\s*([\dOolIi]{1,3})\W*$")
HEAD_NOISE = re.compile(r"^(d?\s?100|00LP|dloo|d1oo|Name|APPENDIX.*|CHAPTER.*)$", re.I)


def page_cols(bx):
    """Column bands: the x where range boxes start (clusters)."""
    xs = sorted(b[0] for b in bx if RANGE.match(b[4]))
    cols = []
    for x in xs:
        if cols and x - cols[-1][-1] < 60:
            cols[-1].append(x)
        else:
            cols.append([x])
    cols = [c for c in cols if len(c) >= 6]
    out = []
    for i, c in enumerate(cols):
        x0 = min(c) - 25
        x1 = (min(cols[i + 1]) - 25) if i + 1 < len(cols) else 99999
        out.append((x0, x1))
    return out


NOISE = re.compile(r"^(?:[Od0]{0,2}[Oo0]?[Ll1I]?[Pp]?|d\s?1?[Oo0]{2}|[0O]{2}LP|OOLP|Name|APPENDIX.*|CHAPTER.*)$", re.I)
LEAD_RANGE = re.compile(r"^[\dOolIi]{1,2}\s*[-–—−~=_]\s*[\dOolIi]{1,3}\s*")


def kind(t):
    t = t.strip()
    letters = [c for c in t if c.isalpha()]
    if not letters or NOISE.match(t) or RANGE.match(t) or (len(t) < 9 and any(c.isdigit() for c in t) and not re.search(r"[a-z]{3}", t)):
        return None
    up = sum(c.isupper() for c in letters) / len(letters)
    if len(letters) >= 4 and up >= 0.7 and not re.search(r"\d", t):
        return "H"
    return "N"


def read_page(pdf):
    """Per column: [("H", heading, y) | ("R", name or None, y)] top to bottom; a row the OCR missed is None (found by the gap in y)."""
    bx = ocrboxes.boxes("XGE", pdf)
    bx = [b for b in bx if 100 < b[1] < 1480]  # drop running heads / feet
    res = []
    for x0, x1 in page_cols(bx):
        col = sorted([b for b in bx if x0 <= b[0] < x1], key=lambda b: b[1])
        items = []
        for b in col:
            t = b[4].strip()
            k = kind(t)
            yc = (b[1] + b[3]) / 2
            if k == "H" and b[0] < x0 + 60:
                items.append(("H", re.sub(r"^(?:NON)?HUMAN\s?NAMES\s*", "", re.sub(r"\s+", " ", t.replace(",", ", "))), yc, pdf, x0, x1))
            elif k == "N" and b[0] >= x0 + 40 and len(t.split()) <= 3 and len(t) <= 26:
                items.append(("R", LEAD_RANGE.sub("", t), yc, pdf, x0, x1))
        # fill the gaps (pitch = the usual distance between two rows)
        rows = [it for it in items if it[0] == "R"]
        ds = sorted(rows[i + 1][2] - rows[i][2] for i in range(len(rows) - 1))
        pitch = ds[len(ds) // 2] if ds else 25
        items.sort(key=lambda it: it[-1])
        out = []
        prev = None
        for it in items:
            if it[0] == "R":
                if prev is not None:
                    gap = round((it[2] - prev) / pitch) - 1
                    # no heading between: missing rows
                    for g in range(max(0, min(gap, 3))):
                        out.append(("R", None, prev + pitch * (g + 1), pdf, x0, x1))
                prev = it[2]
            else:
                prev = None
            out.append(it)
        res.append(out)
    return res


def fill(it):
    """A row's name the OCR missed, read from the page's text layer at the same position (marked with ? when there is none)."""
    import phbpages
    _, _, y, pdf, x0, x1 = it
    pg = phbpages.doc("XGE")[pdf - 1]
    ws = [w for w in pg.get_text("words") if abs((w[1] + w[3]) - y) < 11 and x0 + 120 <= w[0] * 2 < x1 and re.search(r"[A-Za-z]{2}", w[4])]
    ws.sort(key=lambda w: w[0])
    return ("?" + ws[0][4]) if ws else "?"


def key(h):
    return re.sub(r"[^A-Z]", "", h.upper())


def names_lists(first=176, last=196):
    out, cur = [], None
    for pdf in range(first, last + 1):
        for items in read_page(pdf):
            for it in items:
                if it[0] == "H":
                    if cur is not None and not cur[1]:
                        cur[0] += " " + it[1]
                    else:
                        cur = [it[1], [], [it[2:]]]
                        out.append(cur)
                elif cur is not None:
                    cur[1].append(it[1] if it[1] is not None else fill(it))
                    cur[2].append(it[2:])
    merged = []
    for h, rows, where in out:
        if merged and key(merged[-1][0]) == key(h) and len(merged[-1][1]) < 50:
            merged[-1][1].extend(rows)
            merged[-1][2].extend(where)
        else:
            merged.append([h, rows, where])
    return [(h, ils([fixl(n) for n in rows]), where) for h, rows, where in merged]


def fixl(n):
    return re.sub(r"^[^A-Za-z?]+", "", n)


def ils(ns):
    """The scan's capital I is read as a lower-case l; a name never starts in lower case."""
    return [("I" + n[1:] if n[:1] == "l" else n[:1].upper() + n[1:]) if n[:1].islower() else n for n in ns]


def crops(idx, outdir, zoom=2.0):
    """A picture of one list (its column pieces side by side) for reading the names by eye; -> (heading, path)."""
    import numpy as np
    import pymupdf as fitz
    from PIL import Image
    import phbpages
    h, rows, where = names_lists()[idx]
    segs = {}
    for y, pdf, x0, x1 in where:
        a = segs.setdefault((pdf, x0, x1), [y, y])
        a[0], a[1] = min(a[0], y), max(a[1], y)
    ims = []
    for (pdf, x0, x1), (ya, yb) in segs.items():
        pg = phbpages.doc("XGE")[pdf - 1]
        r = fitz.Rect(x0 / 2 - 4, max(0, ya / 2 - 22), min(x1, x0 + 330) / 2, yb / 2 + 30)
        pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=r)
        ims.append(Image.frombytes("RGB", (pix.width, pix.height), pix.samples))
    W = sum(i.width for i in ims) + 8 * len(ims)
    H = max(i.height for i in ims)
    out = Image.new("RGB", (W, H), "white")
    x = 0
    for i in ims:
        out.paste(i, (x, 0))
        x += i.width + 8
    path = str(Path(outdir) / f"names_{idx}.png")
    out.save(path)
    return h, path


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for h, ns, _ in names_lists():
        low = [n for n in ns if n.startswith("?")]
        bad = [(a, b) for a, b in zip(ns, ns[1:]) if a[:1].lower() > b[:1].lower()]
        print(len(ns), h, "missing", low, "order", bad[:3])
        if len(ns) != 50:
            print("   ", ns)
