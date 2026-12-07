"""Monster pictures for the app: reference/monster-art/clean/*.jpg -> public/monster-art/<file>.jpg + src/data/monsterArt.json.

python -I scripts/mmart_app.py
Pictures are shrunk to at most 900 px (the monster page shows them about 400 px tall; 900 covers 2x screens).
Identical pictures (a dragon colour shared by every age) are written once; monsterArt.json maps slug -> file name.
A picture the user saves into reference/monster-art/web/ later goes through mmclean first, then this.
"""
import hashlib, json, os, shutil
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "reference/monster-art/clean")
OUT = os.path.join(ROOT, "public/monster-art")
MAX = 900

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
by_hash, art = {}, {}
# Shortest name first, so a shared picture keeps its base monster's file name (bugbear, not bugbear-chief).
for f in sorted(os.listdir(SRC), key=lambda f: (len(f), f)):
    if not f.endswith(".jpg"):
        continue
    slug = f[:-4]
    data = open(os.path.join(SRC, f), "rb").read()
    h = hashlib.md5(data).hexdigest()
    if h not in by_hash:
        img = cv2.imread(os.path.join(SRC, f))
        sc = MAX / max(img.shape[:2])
        if sc < 1:
            img = cv2.resize(img, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
        cv2.imwrite(os.path.join(OUT, f), img, [cv2.IMWRITE_JPEG_QUALITY, 80, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        by_hash[h] = slug
    art[slug] = by_hash[h]
json.dump(art, open(os.path.join(ROOT, "src/data/monsterArt.json"), "w"), indent=0, sort_keys=True)
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(len(art), "monsters,", len(by_hash), "files,", round(size / 1e6, 1), "MB")
