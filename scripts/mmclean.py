"""Remove printed text from a monster crop, keeping the monster and the page's parchment behind it.

Text = thin dark strokes (and stat-block rules) away from the picture itself. They're replaced by
the page around them with the ink taken out (a grey-scale closing removes dark strokes thinner than
the kernel), so the parchment's colour and watercolour stay.
"""
import sys, os
import numpy as np, cv2


def monster_mask(img):
    """The painted picture: big blobs that differ from the parchment and survive opening (text doesn't)."""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.int16)
    v = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[:, :, 2]
    ref = np.median(lab[v > np.percentile(v, 60)], axis=0)
    dist = np.sqrt(((lab - ref) ** 2).sum(axis=2))
    m = (dist > 45).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, lab_, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    big = max(200, 0.01 * m.size)
    for k in range(1, n):
        if st[k, 4] >= big:
            keep[lab_ == k] = 1
    keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    return cv2.dilate(keep, np.ones((5, 5), np.uint8))


def ink_mask(img):
    """Dark strokes: darker than the page around them."""
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.int16)
    bg = cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)).astype(np.int16)
    m = ((bg - g) > 28).astype(np.uint8)
    # Letters and rules only: small marks (a letter is at most ~22 px tall here) or thin lines.
    # Bigger dark shapes (a hoof, a spear, a shadow) are part of the picture.
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros(n, bool)
    for k in range(1, n):
        x, y, w, h, a = st[k]
        # A letter, or a whole word (wide but low and sparse, unlike a solid shape).
        letter = h <= 22 and ((w <= 40 and a <= 260) or a / (w * h) < 0.65)
        heading = h <= 32 and w >= 2 * h and a / (w * h) < 0.55  # a monster's name in capitals
        rule = (h <= 4 and w >= 30) or (w <= 4 and h >= 30)
        keep[k] = letter or heading or rule
    m = keep[lab].astype(np.uint8)
    return cv2.dilate(m, np.ones((3, 3), np.uint8))


def box_mask(img, mon):
    """Stat-block boxes: big, nearly rectangular areas yellower than the parchment (outside the picture)."""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.int16)
    free = (mon == 0)
    ref = np.median(lab[free & (lab[:, :, 0] > np.percentile(lab[:, :, 0], 50))], axis=0)
    m = ((lab[:, :, 2] - ref[2] > 7) & (lab[:, :, 0] > 150) & free).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, lab_, st, _ = cv2.connectedComponentsWithStats(m)
    out = np.zeros_like(m)
    for k in range(1, n):
        x, y, w, h, a = st[k]
        touches = x == 0 or y == 0 or x + w == m.shape[1] or y + h == m.shape[0]
        sliver = y + h == m.shape[0] and w > 0.3 * m.shape[1]  # the top of a box cut by the crop
        if a > 0.004 * m.size and a / (w * h) > 0.7 and (min(w, h) > 20 or sliver) and touches:
            out[lab_ == k] = 1
    return cv2.dilate(out, np.ones((9, 9), np.uint8)) * (1 - mon)


def fill_from_page(img, hole):
    """Paint `hole` with the parchment around it: inpaint at low resolution (smooth colour), plus the page's grain."""
    small = cv2.resize(img, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    hs = cv2.resize(hole, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
    base = cv2.resize(cv2.inpaint(small, hs, 6, cv2.INPAINT_TELEA), (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC)
    base = cv2.GaussianBlur(base, (0, 0), 4).astype(np.float32)
    rng = np.random.default_rng(1)
    grain = rng.normal(0, 3.5, img.shape[:2]).astype(np.float32)
    grain = cv2.GaussianBlur(grain, (0, 0), 0.8)[:, :, None]
    return np.clip(base + grain, 0, 255)


def clean(img):
    mon = monster_mask(img)
    box = box_mask(img, mon)
    text = ink_mask(img) * (1 - mon)
    # The page without ink: closing per channel, then a light blur so the fill isn't blocky.
    page = cv2.morphologyEx(img, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    page = cv2.GaussianBlur(page, (0, 0), 3)
    t = cv2.GaussianBlur(text.astype(np.float32), (0, 0), 1.2)[:, :, None]
    t = np.clip(t * 1.6, 0, 1)
    out = (img * (1 - t) + page * t).astype(np.uint8)
    if box.any():
        b = cv2.GaussianBlur(box.astype(np.float32), (0, 0), 3)[:, :, None]
        fill = fill_from_page(out, cv2.dilate(box, np.ones((7, 7), np.uint8)))
        out = (out * (1 - b) + fill * b).astype(np.uint8)
    return out, mon, np.maximum(text, box)


def run_all(root):
    """Clean every book crop (root/<slug>.jpg), public-domain picture (root/pd/) and saved wiki picture (root/web/) into root/clean/."""
    import json
    out = os.path.join(root, "clean")
    os.makedirs(out, exist_ok=True)
    jobs = [(os.path.join(root, f), f[:-4]) for f in os.listdir(root) if f.endswith(".jpg")]
    # Public-domain pictures (pd/), then the wiki pictures saved by hand (web/): a saved wiki picture wins.
    for sub in ("pd", "web"):
        folder = os.path.join(root, sub)
        for f in os.listdir(folder) if os.path.isdir(folder) else []:
            base, ext = os.path.splitext(f)
            if ext.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                jobs.append((os.path.join(folder, f), base))
    for path, slug in jobs:
        img = cv2.imread(path, cv2.IMREAD_COLOR)
        if img is None:
            print("can't read", path)
            continue
        # Public-domain plates are kept as they are: their engraved hatching looks like text to clean()
        # and gets striped; they carry no printed text beyond a small caption.
        in_pd = os.path.basename(os.path.dirname(path)) == "pd"
        cleaned = img if in_pd else clean(img)[0]
        cv2.imwrite(os.path.join(out, slug + ".jpg"), cleaned, [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(len(jobs), "cleaned into", out)


if __name__ == "__main__" and sys.argv[1] == "all":
    run_all(sys.argv[2])
elif __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    for s in sys.argv[3:]:
        img = cv2.imread(os.path.join(src, s + ".jpg"))
        out, mon, text = clean(img)
        dbg = img.copy(); dbg[mon > 0] = (dbg[mon > 0] * 0.5 + np.array([0, 160, 0]) * 0.5).astype(np.uint8); dbg[text > 0] = (0, 0, 255)
        cv2.imwrite(os.path.join(dst, s + ".jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 92])
        cv2.imwrite(os.path.join(dst, s + ".dbg.jpg"), cv2.hconcat([img, dbg, out]))
