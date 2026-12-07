"""Monster Manual art: find the pictures on the scanned pages and crop them.

python -I scripts/mmart.py detect [pages]   -> reference/monster-art/_work/boxes.json + contact sheets
The scan is one flat image per page (~100 dpi), so pictures are found by colour: text and plain
parchment are removed, what's left in big blobs is art.
"""
import json, sys, os
import numpy as np, cv2, pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, "reference/books/Monster Manual.pdf")
OUT = os.path.join(ROOT, "reference/monster-art")
WORK = os.path.join(OUT, "_work")


def page_image(doc, i, dpi=100):
    pix = doc[i].get_pixmap(dpi=dpi)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    return cv2.cvtColor(a, cv2.COLOR_RGB2BGR)


def art_mask(img):
    h, w = img.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.int16)
    # Parchment: the page's most common light colour.
    light = lab[(hsv[:, :, 2] > 170)]
    ref = np.median(light, axis=0) if len(light) else np.array([230, 128, 140])
    dist = np.sqrt(((lab - ref) ** 2).sum(axis=2))
    m = (dist > 38).astype(np.uint8)
    # Text strokes are thin: open them away, then join what's left.
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    # Ignore the dark scan edges.
    pad = int(w * 0.03)
    m[:, :pad] = 0; m[:, -pad:] = 0; m[: int(h * .02)] = 0; m[-int(h * .03):] = 0
    return m


def boxes_of(img):
    h, w = img.shape[:2]
    m = art_mask(img)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    out = []
    for k in range(1, n):
        x, y, bw, bh, area = stats[k]
        if area < 0.04 * w * h or bw < 0.15 * w or bh < 0.12 * h:
            continue
        out.append([round(x / w, 3), round(y / h, 3), round((x + bw) / w, 3), round((y + bh) / h, 3), round(area / (bw * bh), 2)])
    return out


def sheet(doc, pages, boxes, path, cols=6, tw=300, labels=None):
    tiles = []
    for p in pages:
        img = page_image(doc, p, dpi=50)
        h, w = img.shape[:2]
        s = tw / w
        img = cv2.resize(img, (tw, int(h * s)))
        for bi, b in enumerate(boxes.get(str(p), [])):
            x0, y0, x1, y1 = [int(v * tw) if i % 2 == 0 else int(v * img.shape[0]) for i, v in enumerate(b[:4])]
            cv2.rectangle(img, (x0, y0), (x1, y1), (0, 0, 255), 3)
            cv2.rectangle(img, (x0, y0), (x0 + 30, y0 + 30), (0, 0, 255), -1)
            cv2.putText(img, chr(97 + bi), (x0 + 6, y0 + 23), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        names = (labels or {}).get(p, [])
        if names:
            cap = np.full((22 * len(names) + 6, tw, 3), 30, np.uint8)
            for k, n in enumerate(names):
                cv2.putText(cap, n[:34], (4, 20 + 22 * k), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (120, 230, 255), 1)
            img = cv2.vconcat([img, cap])
        cv2.rectangle(img, (0, 0), (70, 34), (0, 0, 0), -1)
        cv2.putText(img, str(p), (4, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
        tiles.append(img)
    th = max(t.shape[0] for t in tiles)
    rows = []
    for r in range(0, len(tiles), cols):
        row = [cv2.copyMakeBorder(t, 0, th - t.shape[0], 0, 4, cv2.BORDER_CONSTANT, value=(40, 40, 40)) for t in tiles[r:r + cols]]
        while len(row) < cols:
            row.append(np.full_like(row[0], 40))
        rows.append(cv2.hconcat(row))
    cv2.imwrite(path, cv2.vconcat(rows))


if __name__ == "__main__":
    os.makedirs(WORK, exist_ok=True)
    doc = pymupdf.open(PDF)
    cmd = sys.argv[1]
    if cmd == "detect":
        pages = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else list(range(10, doc.page_count))
        boxes = {}
        for p in pages:
            boxes[str(p)] = boxes_of(page_image(doc, p))
        json.dump(boxes, open(os.path.join(WORK, "boxes.json"), "w"), indent=0)
        mm = json.load(open(os.path.join(ROOT, "src/data/mmPages.json")))
        labels = {}
        for slug, pg in mm.items():
            labels.setdefault(pg, []).append(slug)
        for k in range(0, len(pages), 18):
            sheet(doc, pages[k:k + 18], boxes, os.path.join(WORK, f"sheet_{pages[k]:03d}.jpg"), labels=labels)
        print(len(pages), "pages", sum(len(v) for v in boxes.values()), "boxes")


def crop_all():
    """Crop every line of scripts/mmart-data/map.txt into reference/monster-art/<slug>.jpg, plus index.html."""
    doc = pymupdf.open(PDF)
    mm = json.load(open(os.path.join(ROOT, "src/data/mmPages.json")))
    names = {m["slug"]: m["name"] for f in ("srd-monsters.json", "mm-monsters.json") for m in json.load(open(os.path.join(ROOT, "public", f), encoding="utf8"))}
    rows = []
    # The crop list is kept in the repo (scripts/mmart-data/map.txt); the folder it crops into is git-ignored.
    for line in open(os.path.join(ROOT, "scripts/mmart-data/map.txt"), encoding="utf8"):
        line = line.split("#")[0].split()
        if not line:
            continue
        key, page, box = line[0], int(line[1]), [float(v) for v in line[2:6]]
        slugs = [key]
        if key.startswith("dragon:"):  # one picture for every age of that colour
            col = key.split(":")[1]
            slugs = [s for s in mm if s.startswith(col + "-dragon") or s.endswith(f"-{col}-dragon")]
        rows += [(s, page, box) for s in slugs]
    cache = {}
    done = {}
    for slug, page, (x0, y0, x1, y1) in rows:
        if slug not in mm:
            print("not a monster in the app, skipped:", slug)
            continue
        if page not in cache:
            # The scan's own resolution: one rendered pixel per scanned pixel.
            pg = doc[page]
            w = max(x[2] for x in pg.get_images(full=True))
            cache[page] = page_image(doc, page, dpi=round(72 * w / pg.rect.width))
        img = cache[page]
        h, w = img.shape[:2]
        crop = img[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
        cv2.imwrite(os.path.join(OUT, f"{slug}.jpg"), crop, [cv2.IMWRITE_JPEG_QUALITY, 92])
        done[slug] = (page, crop.shape[1], crop.shape[0])
    missing = sorted(s for s in mm if s not in done)
    # Files from an earlier run that are no longer in the map
    for f in os.listdir(OUT):
        if f.endswith(".jpg") and f[:-4] not in done and not f.startswith("web-"):
            os.remove(os.path.join(OUT, f))
    json.dump({"fromBook": {s: {"page": p, "w": w, "h": h} for s, (p, w, h) in sorted(done.items())}, "missing": missing}, open(os.path.join(OUT, "index.json"), "w"), indent=1)
    print(len(done), "cropped;", len(missing), "missing")
    return names, done, missing


if __name__ == "__main__" and sys.argv[1] == "crop":
    crop_all()
