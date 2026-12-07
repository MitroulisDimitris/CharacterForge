"""A second reading of the Monster Manual's stat blocks, with each line's position (docs/wiki-complete.md task 3).
The scan's text layer drops a line now and then ("Multiattack. The devil makes two attacks…" under the Chain Devil's
ACTIONS); scripts/mmparse.py fills such gaps from this reading and checks the words against it.

Only the parts of the page a stat block covers are read (a whole page takes half a minute):
  read_clip(pdf, col, y0, y1)  → [[x0, y0, x1, y1, text, confidence]] in PDF points,
cached in scripts/out/mmocr/<pdf>-<col>-<y0>-<y1>.json.
  python scripts/mmocr.py 73 0 600 730    (one clip, printed)
  python scripts/mmocr.py prefetch 0 4    (part 0 of 4 of every stat block's clips; run the 4 parts side by side)
"""
import json
import sys
from pathlib import Path

import numpy as np
import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

PDF = ROOT / "reference/books/Monster Manual.pdf"
CACHE = ROOT / "scripts/out/mmocr"
ZOOM = 2.5
_doc = None


def read_clip(pdf_page, col, y0, y1):
    y0, y1 = int(max(0, y0)), int(y1)
    f = CACHE / f"{pdf_page}-{col}-{y0}-{y1}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    from ocr2 import engine

    global _doc
    _doc = _doc or fitz.open(str(PDF))
    pg = _doc[pdf_page - 1]
    w = pg.rect.width
    x0 = 0 if col == 0 else w / 2 - 4
    clip = fitz.Rect(x0, y0, x0 + w / 2 + 4, min(y1, pg.rect.height))
    pix = pg.get_pixmap(matrix=fitz.Matrix(ZOOM, ZOOM), clip=clip)
    img = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    res, _ = engine()(np.ascontiguousarray(img))
    out = []
    for box, text, conf in res or []:
        xs = [x0 + p[0] / ZOOM for p in box]
        ys = [y0 + p[1] / ZOOM for p in box]
        out.append([round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1), text, round(float(conf), 3)])
    CACHE.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def prefetch(part=0, parts=1):
    """Read every stat block's box regions (scripts/out/mm-blocks.json) into the cache; run several parts side by side."""
    blocks = json.loads((ROOT / "scripts/out/mm-blocks.json").read_text(encoding="utf-8"))
    segs = sorted({(s[0], s[1], s[2], s[3]) for b in blocks for s in b.get("segs", [])})
    mine = [s for i, s in enumerate(segs) if i % parts == part]
    for i, (pdf, col, lo, hi) in enumerate(mine):
        read_clip(pdf, col, lo - 2, hi + 2)
        if i % 25 == 0:
            print(part, i, "/", len(mine), flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:2] == ["prefetch"]:
        prefetch(int(sys.argv[2]), int(sys.argv[3]))
    else:
        for r in sorted(read_clip(*map(int, sys.argv[1:5])), key=lambda r: r[1]):
            print(r)
