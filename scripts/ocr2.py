"""A second reading of a book page (2026-12-04, docs/wiki-complete.md): RapidOCR on the page image, column by column, so
the scan's own text layer (reference/books/*.md) can be checked against it. Where the two readings disagree, look at the
page image.

  python scripts/ocr2.py XGE 138            (PDF page; prints the left column, then the right)
  from ocr2 import read_page                (list of columns, each a list of lines)
"""
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
BOOKS = {"PHB": "reference/books/PHB2014.pdf", "XGE": "reference/books/XGE.pdf", "TCE": "reference/books/TCE.pdf", "MM": "reference/books/Monster Manual.pdf", "DMG": "reference/books/Dungeon Master's Guide.pdf"}


@lru_cache(maxsize=1)
def engine():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR()


@lru_cache(maxsize=8)
def doc(book):
    return fitz.open(str(ROOT / BOOKS[book]))


def read_page(book, pdf_page, zoom=2.0):
    """The page's text, as columns (left, right) of lines in reading order."""
    pg = doc(book)[pdf_page - 1]
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    res, _ = engine()(img)
    mid = pix.width / 2
    cols = [[], []]
    for box, text, conf in res or []:
        if float(conf) < 0.5:
            continue
        x0 = min(p[0] for p in box)
        x1 = max(p[0] for p in box)
        y = min(p[1] for p in box)
        cols[0 if (x0 + x1) / 2 < mid else 1].append((y, x0, text))
    return [[t for _, _, t in sorted(c, key=lambda r: (round(r[0] / 14), r[1]))] for c in cols]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for i, col in enumerate(read_page(sys.argv[1], int(sys.argv[2]))):
        print(f"--- column {i + 1}")
        print("\n".join(col))
