"""python scripts/dmg85_img.py <pdf page> [dpi] [x0 y0 x1 y1 as fractions]: a picture of a DMG page in scripts/out/pg85/ (to read a table on)."""
import sys
import warnings

warnings.filterwarnings("ignore")
import fitz

pg = int(sys.argv[1])
dpi = int(sys.argv[2]) if len(sys.argv) > 2 else 80
doc = fitz.open("../reference/books/Dungeon Master's Guide.pdf")
page = doc[pg - 1]
r = page.rect
clip = None
if len(sys.argv) > 6:
    f = [float(x) for x in sys.argv[3:7]]
    clip = fitz.Rect(r.x0 + f[0] * r.width, r.y0 + f[1] * r.height, r.x0 + f[2] * r.width, r.y0 + f[3] * r.height)
pix = page.get_pixmap(dpi=dpi, clip=clip)
out = f"out/pg85/p{pg}.png"
import os
os.makedirs("out/pg85", exist_ok=True)
pix.save(out)
print(out, pix.width, pix.height)
