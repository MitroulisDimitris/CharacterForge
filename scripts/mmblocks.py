"""Every stat block in the Monster Manual scan, as lines in reading order (docs/wiki-complete.md task 3, 2026-12-05).

The scan's text layer has each word's position, so lines are rebuilt from the words (the .md text mixes the stat block's
columns: "CHA 7 (-2)" after "Languages"). A stat block starts at its name above the "Large monstrosity, neutral evil"
line and ends at the red bar under its box (found on the page image), or runs on into the next column or page.

  python scripts/mmblocks.py            → scripts/out/mm-blocks.json  [{name, page, pdf, col, lines}]
  python scripts/mmblocks.py 26         (one PDF page: its rows and bars, to debug)
"""
import json
import re
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "reference/books/Monster Manual.pdf"
OUT = ROOT / "scripts/out/mm-blocks.json"

SIZES = r"(?:Tiny|Small|Medium|Large|Huge|Gargantuan|[1lI!][1lI]uge|Mediurn|Medi um)"
TYPE_LINE = re.compile(r"^" + SIZES + r"\b.{3,70}?,[ .,_'\x22]*(?:unal|un~|any|law|cha|oha|oba|neut|good|evil|typ)", re.I)


@lru_cache(maxsize=1)
def doc():
    return fitz.open(str(PDF))


def page_rows(pno):
    """[(col, y0, y1, x0, text)] of one page (0-based), words grouped into visual rows per column."""
    pg = doc()[pno]
    mid = pg.rect.width / 2
    words = pg.get_text("words")
    cols = {0: [], 1: []}
    for x0, y0, x1, y1, w, *_ in words:
        c = 0 if (x0 + x1) / 2 < mid else 1
        cols[c].append((x0, y0, x1, y1, w))
    out = []
    for c, ws in cols.items():
        ws.sort(key=lambda w: (w[1] + w[3]) / 2)
        rows = []
        for w in ws:
            yc = (w[1] + w[3]) / 2
            if rows and abs(rows[-1]["yc"] - yc) < 3.2:
                r = rows[-1]
                r["w"].append(w)
                r["yc"] = (r["yc"] * (len(r["w"]) - 1) + yc) / len(r["w"])
            else:
                rows.append({"yc": yc, "w": [w]})
        for r in rows:
            ws2 = sorted(r["w"], key=lambda w: w[0])
            # a wide gap between words inside one row = two cells ("STR  DEX"): keep a double space
            parts, prev = [], None
            for w in ws2:
                if prev is not None and w[0] - prev > 12:
                    parts.append("  ")
                elif prev is not None:
                    parts.append(" ")
                parts.append(w[4])
                prev = w[2]
            out.append((c, min(w[1] for w in ws2), max(w[3] for w in ws2), ws2[0][0], "".join(parts)))
    out.sort(key=lambda r: (r[0], r[1]))
    return out


def page_bars(pno, zoom=2):
    """{col: [y]} of the gold bars on the page (top and bottom of a stat block's box; the rules inside are dark red), in PDF points."""
    pg = doc()[pno]
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(int)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    gold = (r > 150) & (g > 95) & (g < 200) & (b < 100) & (r - b > 95)
    mid = pix.width // 2
    bars = {0: [], 1: []}
    for c, (x0, x1) in enumerate([(0, mid), (mid, pix.width)]):
        # rows where gold covers a good part of the column (the bars are worn: a long run would break up)
        share = gold[:, x0:x1].mean(axis=1)
        ys = list(np.nonzero(share > 0.2)[0])
        merged = []
        for y in ys:
            if merged and y - merged[-1][-1] <= 1:
                merged[-1].append(y)
            else:
                merged.append([y])
        out = []
        for m in merged:
            peak = max(share[y] for y in m)
            # a bar is a thin strong line; yellow artwork behind a box is broad and weak
            if peak >= 0.4 and len(m) <= 5 * zoom:
                y = round(sum(m) / len(m) / zoom, 1)
                if out and y - out[-1] < 4.5:  # one bar the scan shows as two lines
                    out[-1] = round((out[-1] + y) / 2, 1)
                else:
                    out.append(y)
        bars[c] = out
    return bars


def all_rows():
    """Every row of the book in reading order, with the bars of its column: [(pdf, col, y0, y1, x0, text)], bars."""
    rows, bars = [], {}
    for pno in range(doc().page_count):
        for c, y0, y1, x0, t in page_rows(pno):
            rows.append((pno + 1, c, y0, y1, x0, t))
        bars[pno + 1] = page_bars(pno)
    return rows, bars


def is_type_line(t):
    return bool(TYPE_LINE.match(t)) and len(t) < 75


def lines_from_image(pdf, x0, y_top, height=22):
    """Rows of text read off the page image in the strip above y_top (the scan's text layer often lacks the name, and
    sometimes the type line too)."""
    from ocr2 import engine

    pg = doc()[pdf - 1]
    clip = fitz.Rect(max(0, x0 - 14), max(0, y_top - height), min(pg.rect.width, x0 + 240), y_top + 1)
    pix = pg.get_pixmap(matrix=fitz.Matrix(4, 4), clip=clip)
    img = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    res, _ = engine()(np.ascontiguousarray(img))
    words = sorted(((min(p[1] for p in box), min(p[0] for p in box), text) for box, text, conf in (res or []) if float(conf) > 0.5))
    rows = []
    for y, x, t in words:
        if rows and abs(rows[-1][0] - y) < 20:
            rows[-1][1].append((x, t))
        else:
            rows.append((y, [(x, t)]))
    return [" ".join(t for _, t in sorted(ws)) for _, ws in rows]


def name_from_image(pdf, x0, y_top):
    return " ".join(lines_from_image(pdf, x0, y_top)).strip()


def starts_of(rows):
    """[(index of the type line, name, index where the block starts, how the name was found)]."""
    out = []
    for i, (pdf, c, y0, y1, x0, t) in enumerate(rows):
        tl = t.replace("  ", " ")
        head = re.match(r"^\W{0,3}(Armor ?Class|Hit Points|STR\s+DEX)\b", tl)
        if head:
            before = [r for r in rows[max(0, i - 4) : i] if r[0] == pdf and r[1] == c and y0 - r[3] < 40]
            seen = any(is_type_line(r[5].replace("  ", " ")) or re.search(SIZES + r"\b.{3,70}?,", r[5]) or re.search(r"Armor ?Class|Hit Points|Speed", r[5]) for r in before)
            if not seen:  # neither name nor type line in the text layer (nor the armour class, for "hp")
                out.append((i, None, i, {"A": "armor", "H": "hp", "S": "abil"}[head.group(1)[0]]))
            continue
        if is_type_line(tl):
            p = rows[i - 1]
            if p[0] == pdf and p[1] == c and -6 <= y0 - p[3] < 14 and len(p[5]) < 45 and not is_type_line(p[5]):
                out.append((i, p[5].replace("  ", " "), i - 1, "text"))
            else:
                out.append((i, None, i, "image"))
            continue
        m = re.match(r"^([A-Z][A-Za-z' ,()-]{2,40}?)\s+(" + SIZES + r"\b.{3,70}?,.*)$", tl)
        if m and len(tl) < 95 and m.group(1).isupper() and is_type_line(m.group(2)):
            out.append((i, m.group(1), i, "same row"))
    return out


def blocks(rows, bars, names=None):
    """Cut the stream of rows into stat blocks: from a name over a type line down to the gold bar under the box, or to
    the next stat block. `names` caches the names read off the page image ({"pdf:col:y": name})."""
    names = {} if names is None else names
    st = starts_of(rows)
    out = []
    for k, (i, name, first, how) in enumerate(st):
        pdf, c, y0, _, x0, t = rows[i]
        tl = t.replace("  ", " ")
        j = i + 1
        if how in ("armor", "hp", "abil"):
            key = f"{pdf}:{c}:{round(y0)}:head"
            if key not in names:
                names[key] = lines_from_image(pdf, x0, y0, {"armor": 34, "hp": 46, "abil": 80}[how])
            head = names[key]
            name, lines, j = (head[0] if head else "?"), head[1 : {"armor": 2, "hp": 3, "abil": 6}[how]], i
        elif name is None:
            key = f"{pdf}:{c}:{round(y0)}"
            if key not in names:
                names[key] = name_from_image(pdf, x0, y0)
            name = names[key]
        if how not in ("armor", "hp", "abil"):
            lines = [tl] if how != "same row" else [re.sub(r"^.*?\s+(?=" + SIZES + r"\b)", "", tl)]
        geo = [None] * len(lines)  # [pdf, col, y0, y1, x0] of each line from the text layer
        stop = st[k + 1][2] if k + 1 < len(st) else len(rows)
        got, segs = box_rows(rows, bars, j, stop, rows[first][2])
        for q in got:
            lines.append(q[5])
            geo.append([q[0], q[1], round(q[2], 1), round(q[3], 1), round(q[4], 1)])
        out.append({"name": name, "pdf": pdf, "page": pdf - 1, "col": c, "y": round(y0), "how": how, "lines": lines, "geo": geo, "segs": segs})
    return out


def box_rows(rows, bars, j, stop, y_start):
    """The rows of the box a stat block starts in (at rows[j], y_start), up to rows[stop]: down to the bar under it; a box
    as wide as the page also takes the other column's rows between the same bars; a box that reaches the column's
    bottom with no bar goes on at the top of the next column (or page) down to its first bar."""
    pdf, c = rows[j][0], rows[j][1]
    mine = bars[pdf][c]
    top = max([b for b in mine if b < y_start + 2], default=0)
    bottom = min([b for b in mine if b > y_start + 8], default=None)
    seg = [(pdf, c, y_start - 2, bottom if bottom is not None else 9999)]
    other = bars[pdf][1 - c] if c == 0 else []
    if bottom is not None and top and any(abs(b - top) < 3 for b in other) and any(abs(b - bottom) < 3 for b in other):
        seg.append((pdf, 1, top, bottom))  # one box across both columns
    elif bottom is None:
        # on into the next column(s) until a bar closes the box
        cols = [(pdf, 1)] if c == 0 else []
        cols += [(pdf + 1, 0), (pdf + 1, 1)]
        for p2, c2 in cols:
            bs = bars.get(p2, {}).get(c2, [])
            if not bs:
                seg.append((p2, c2, -1, 9999))
                continue
            seg.append((p2, c2, -1, bs[0]))
            break
    out = []
    for q in rows[j:stop]:
        if any(q[0] == p2 and q[1] == c2 and lo < (q[2] + q[3]) / 2 < hi for p2, c2, lo, hi in seg):
            out.append(q)
        if len(out) > 160:
            break
    used = {(q[0], q[1]) for q in out} | {(pdf, c)}
    segs = [[p2, c2, round(max(lo, 30), 1), round(min(hi, 745), 1)] for p2, c2, lo, hi in seg if (p2, c2) in used]
    return out, segs


def main():
    if len(sys.argv) > 1:
        pno = int(sys.argv[1]) - 1
        for r in page_rows(pno):
            print(r[0], round(r[1]), round(r[3]), r[4])
        print(page_bars(pno))
        return
    rows, bars = all_rows()
    cache = ROOT / "scripts/out/mm-names.json"
    names = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else {}
    bl = blocks(rows, bars, names)
    cache.write_text(json.dumps(names, ensure_ascii=False, indent=1), encoding="utf-8")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(bl, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(bl), "stat blocks ->", OUT)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
