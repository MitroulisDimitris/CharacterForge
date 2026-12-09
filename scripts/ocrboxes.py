"""RapidOCR on a book page with the boxes kept (scripts/out/ocrbox/<BOOK>-<pdf page>.json: [[x0, y0, x1, y1, text, conf], ...] in image pixels at zoom 2).
   python scripts/ocrboxes.py XGE 93 113       fills the cache for a range; boxes(book, page) reads it"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
CACHE = Path(__file__).resolve().parent.parent / "scripts/out/ocrbox"


def boxes(book, pdf_page, zoom=2.0):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{book}-{pdf_page}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    import numpy as np
    import pymupdf as fitz
    from ocr2 import doc, engine

    pg = doc(book)[pdf_page - 1]
    pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    res, _ = engine()(img)
    out = []
    for box, text, conf in res or []:
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        out.append([min(xs), min(ys), max(xs), max(ys), text, float(conf)])
    f.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


if __name__ == "__main__":
    book, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for p in range(a, b + 1):
        boxes(book, p)
        print(book, p, flush=True)
