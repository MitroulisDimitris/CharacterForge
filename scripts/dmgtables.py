"""Tables of the Dungeon Master's Guide read from the PDF: the table's place and cells come from PyMuPDF's find_tables (the shaded rows),
the words in each cell from the text layer (find_tables' own text loses the spaces).
   tables_of(page) -> [{"bbox": (x0, y0, x1, y1), "rows": [[cell, ...], ...]}]   (python scripts/dmgtables.py PDFPAGE shows them)"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402

DASH = "–"


def clean_cell(t):
    t = re.sub(r"\s+", " ", t.replace("\u00ad", "-")).strip()
    t = re.sub(r"^(\d+)\s*[-–]\s*(\d+)$", lambda m: f"{m.group(1)}{DASH}{m.group(2)}", t)  # "2 - 4" → "2–4"
    t = re.sub(r"^(\d+)\s*[-–]\s*$", r"\1", t)
    return t


def words_in(words, bbox):
    x0, y0, x1, y1 = bbox
    sel = [w for w in words if x0 - 1 <= (w[0] + w[2]) / 2 <= x1 + 1 and y0 - 1 <= (w[1] + w[3]) / 2 <= y1 + 1]
    sel.sort(key=lambda w: (round((w[1] + w[3]) / 2 / 3), w[0]))
    return " ".join(w[4] for w in sel)


def fix_digits(t):
    """The scan's numbers: "ll" 11, "l" 1, "O" 0, "1 7" 17, "ll-15" 11–15, "10-ll" 10–11."""
    if not re.fullmatch(r"[0-9lIOoS\s\-–]+", t) or not re.search(r"\d|[lI]", t):
        return t
    t = re.sub(r"[lI]", "1", t).replace("O", "0").replace("o", "0").replace("S", "5")
    t = re.sub(r"(?<=\d)\s+(?=\d)", "", t)
    return clean_cell(t)


def lines_in(words, bbox, edges):
    """Words inside the box → printed lines → cells by the column edges."""
    x0, y0, x1, y1 = bbox
    ws = [w for w in words if x0 - 1 <= (w[0] + w[2]) / 2 <= x1 + 1 and y0 - 1 <= (w[1] + w[3]) / 2 <= y1 + 1]
    ws.sort(key=lambda w: ((w[1] + w[3]) / 2, w[0]))
    lines, cur, cy = [], [], None
    for w in ws:
        yc = (w[1] + w[3]) / 2
        if cy is None or abs(yc - cy) <= 3:
            cur.append(w)
            cy = yc if cy is None else cy
        else:
            lines.append(cur)
            cur, cy = [w], yc
    if cur:
        lines.append(cur)
    out = []
    for ln in lines:
        cells = [""] * len(edges)
        for w in sorted(ln, key=lambda w: w[0]):
            c = max((i for i, e in enumerate(edges) if e <= w[0] + 3), default=0)
            cells[c] = (cells[c] + " " + w[4]).strip()
        out.append(cells)
    return out


def merge_lines(lines):
    """Printed lines → rows: a line with no first cell, or only a first cell (in a two-column text table), continues the row above."""
    rows = []
    for ln in lines:
        ln = [clean_cell(c) for c in ln]
        others = sum(1 for c in ln[1:] if c)
        two = len(ln) == 2
        text_first = bool(rows) and not re.fullmatch(r"d?l?\d*", rows[0][0].lower())
        cont = bool(rows) and len(rows) > 1 and ((not ln[0]) or (others == 0 and two and text_first and sum(1 for c in rows[-1][1:] if c) > 0))
        if rows and len(rows) == 1 and not ln[0]:
            cont = False  # directly under the header: a row whose number is missing
        if cont:
            rows[-1] = [(a + " " + b).strip() for a, b in zip(rows[-1], ln)]
        else:
            rows.append(ln)
    return rows


def tables_of(pdf_page, book="DMG", min_cols=2):
    pg = phbpages.doc(book)[pdf_page - 1]
    words = pg.get_text("words")
    out = []
    for t in pg.find_tables(strategy="lines").tables:
        if t.col_count < min_cols or t.row_count < 2:
            continue
        edges = sorted({round(c[0], 1) for r in t.rows for c in r.cells if c})
        # columns that start within 2 pt of each other are one
        cols = []
        for e in edges:
            if not cols or e - cols[-1] > 3:
                cols.append(e)
        lines = lines_in(words, t.bbox, cols)
        rows = merge_lines(lines)
        n = len(rows[0]) if rows else 0
        if n >= 4 and n % 2 == 0 and rows[0][0].lower() == rows[0][n // 2].lower():  # two halves side by side ("NPC Alignment")
            h = n // 2
            left = merge_lines([ln[:h] for ln in lines if any(ln[:h])])
            right = merge_lines([ln[h:] for ln in lines[1:] if any(ln[h:])])
            rows = left + right
        for r in rows[:1]:  # "dl2", "dlO", "dl 0", "d1 00": the die in a header cell
            for j, c in enumerate(r):
                if re.fullmatch(r"d\s?[lI1]\s?[O0l\d]\s?[O0]?", c.strip()):
                    r[j] = re.sub(r"[lI]", "1", re.sub(r"[Oo]", "0", c)).replace(" ", "")
        dice = bool(rows) and rows[0][0].lower().startswith(("d", "ld")) and len(rows[0][0]) <= 5
        if dice:
            for i, r in enumerate(rows[1:], 1):
                if i == 1 and not r[0] and len(rows) > 2 and rows[2][0][:1] in ("2", "02"):
                    r[0] = "01" if rows[2][0].startswith("02") else "1"  # the scan's text layer lacks the first number
                for j in range(len(r)):
                    if j == 0 or rows[0][j].lower().startswith(("d", "ld")):
                        r[j] = fix_digits(r[j])
        title = None
        if len(rows) > 2 and not re.fullmatch(r"d\d+|d\s?[lI1]\s?[O0]+", rows[0][0].strip()) and re.fullmatch(r"d\d+", rows[1][0].strip()) and sum(1 for c in rows[0] if c) <= 2:
            title = " ".join(c for c in rows[0] if c)  # a table whose title is part of the shaded block (Xanathar's)
            rows = rows[1:]
        out.append({"bbox": tuple(t.bbox), "rows": rows, "title": title})
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for t in tables_of(int(sys.argv[1])):
        print([round(v) for v in t["bbox"]])
        for r in t["rows"]:
            print("  ", r)
