"""DMG 8.5 (pp. 9-98): the uploaded full-book text (reference/books/DMG.upload.txt) as the SECOND READING of each page.

The page reader (phbpages.py) reads the PDF's own text layer; textcheck.second_reading(book, pdf_page) used to run an OCR over the page
image (about a minute a page). For pp. 9-98 this script cuts the uploaded text into pages instead and writes the same cache files
(scripts/out/ocr2/DMG-<pdf page>.json = a list of columns, each a list of lines), so classtext.settle() works unchanged.

How the text is cut: every 5-word run that appears on exactly one PDF page votes for that page; the votes are put in page order
(a monotone path), then each line of the text goes to the page its words voted for; lines with no vote follow the line before.

  python scripts/dmg85_cache.py            write the cache, print the page ranges
  python scripts/dmg85_cache.py --show 40  print what page 40 got
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "reference/books/DMG.upload.txt"
PDF = ROOT / "reference/books/Dungeon Master's Guide.pdf"
CACHE = ROOT / "scripts/out/ocr2"
FIRST, LAST = 9, 98
K = 5


def words(t):
    return re.findall(r"[a-z0-9]+", t.lower())


def pdf_page_words(p):
    out = subprocess.run(["pdftotext", "-f", str(p), "-l", str(p), str(PDF), "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stdout
    return words(out)


def text_lines():
    lines = SRC.read_text(encoding="utf-8", errors="replace").split("\n")
    # from the body of "The Big Picture" (after the table of contents) to the start of chapter 5
    start = next(i for i, l in enumerate(lines) if i > 600 and l.strip().startswith("The Big Picture"))
    end = next(i for i, l in enumerate(lines) if i > 14000 and re.match(r"Chapter 5: Adventure Environments", l.strip()))
    return start, end, lines[start:end]


def align():
    start, end, lines = text_lines()
    pages = list(range(FIRST, LAST + 1))
    shingles = {}
    for p in pages:
        w = pdf_page_words(p)
        for i in range(len(w) - K + 1):
            shingles.setdefault(" ".join(w[i : i + K]), set()).add(p)
    # a vote per line: the page most of its (unique) shingles belong to; a shingle may cross lines, so look at the line + the next
    toks = []  # (line index, word)
    for li, l in enumerate(lines):
        for w in words(l):
            toks.append((li, w))
    votes = {}  # line -> {page: n}
    for i in range(len(toks) - K + 1):
        s = " ".join(t[1] for t in toks[i : i + K])
        ps = shingles.get(s)
        if ps and len(ps) == 1:
            p = next(iter(ps))
            d = votes.setdefault(toks[i][0], {})
            d[p] = d.get(p, 0) + 1
    # monotone path over lines: best[l][p] = most votes when line l is on page >= p (a dynamic programme over page order)
    n, P = len(lines), len(pages)
    score = [[0] * P for _ in range(n)]
    for li in range(n):
        v = votes.get(li, {})
        for j, p in enumerate(pages):
            score[li][j] = v.get(p, 0) - sum(c for q, c in v.items() if q != p) * 0.5
    best = [[0.0] * P for _ in range(n)]
    back = [[0] * P for _ in range(n)]
    for li in range(n):
        run, arg = 0.0, 0  # best total so far on a page <= j (the page order is kept)
        for j in range(P):
            if li:
                if j == 0 or best[li - 1][j] > run:
                    run, arg = best[li - 1][j], j
            best[li][j] = run + score[li][j]
            back[li][j] = arg
    j = max(range(P), key=lambda x: best[n - 1][x])
    assign = [0] * n
    for li in range(n - 1, -1, -1):
        assign[li] = j
        j = back[li][j]
    return start, lines, [pages[a] for a in assign]


def main():
    start, lines, page_of = align()
    CACHE.mkdir(parents=True, exist_ok=True)
    by = {}
    for l, p in zip(lines, page_of):
        if l.strip():
            by.setdefault(p, []).append(l.strip())
    for p in range(FIRST, LAST + 1):
        (CACHE / f"DMG-{p}.json").write_text(json.dumps([by.get(p, [])], ensure_ascii=False), encoding="utf-8")
    if "--show" in sys.argv:
        p = int(sys.argv[sys.argv.index("--show") + 1])
        print("\n".join(by.get(p, [])))
        return
    for p in range(FIRST, LAST + 1):
        ls = by.get(p, [])
        print(f"PDF {p}: {len(ls):3} lines  {ls[0][:48] if ls else ''}  ...  {ls[-1][-40:] if ls else ''}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
