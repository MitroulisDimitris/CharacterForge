"""Cells of a table straight from the PDF's words: rows by y, columns by the x of the header row's cells.
   table(pdf, y0, y1, x0=0, x1=9999, gap=9) -> [[cell, ...], ...]   (python scripts/pdftable.py PDF Y0 Y1 [X0 X1])"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402


def lines_of(pdf, y0, y1, x0, x1, book="PHB"):
    pg = phbpages.doc(book)[pdf - 1]
    ws = [w for w in pg.get_text("words") if y0 <= (w[1] + w[3]) / 2 <= y1 and x0 <= w[0] < x1]
    ws.sort(key=lambda w: ((w[1] + w[3]) / 2, w[0]))
    rows, cur, cy = [], [], None
    for w in ws:
        yc = (w[1] + w[3]) / 2
        if cy is None or abs(yc - cy) <= 3:
            cur.append(w)
            cy = yc if cy is None else cy
        else:
            rows.append(cur)
            cur, cy = [w], yc
    if cur:
        rows.append(cur)
    return rows


def cells(row, gap):
    out, cur, last = [], [], None
    for w in sorted(row, key=lambda w: w[0]):
        if last is not None and w[0] - last > gap:
            out.append((cur[0][0], " ".join(x[4] for x in cur)))
            cur = []
        cur.append(w)
        last = w[2]
    out.append((cur[0][0], " ".join(x[4] for x in cur)))
    return out


def table(pdf, y0, y1, x0=0, x1=9999, gap=9, book="PHB", anchors=None):
    rows = [cells(r, gap) for r in lines_of(pdf, y0, y1, x0, x1, book)]
    if not rows:
        return []
    anchors = anchors or [x for x, _ in rows[0]]
    out = []
    for r in rows:
        line = [""] * len(anchors)
        for x, t in r:
            c = max((i for i, a in enumerate(anchors) if a <= x + 4), default=0)
            line[c] = (line[c] + " " + t).strip()
        if out and not line[0]:  # a wrapped cell: joins the row above
            for i, t in enumerate(line):
                if t:
                    out[-1][i] = (out[-1][i] + " " + t).strip()
        else:
            out.append(line)
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv
    for r in table(int(a[1]), float(a[2]), float(a[3]), float(a[4]) if len(a) > 4 else 0, float(a[5]) if len(a) > 5 else 9999):
        print(r)
