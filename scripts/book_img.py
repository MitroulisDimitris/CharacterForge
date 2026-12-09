"""python scripts/book_img.py TCE|PHB|DMG|MM|XGE <pdf page> [dpi] [x0 y0 x1 y1 fractions]: a picture of a book page in scripts/out/pgx/."""
import os, sys, warnings
warnings.filterwarnings("ignore")
import fitz
FILES = {"TCE": "TCE.pdf", "PHB": "PHB2014.pdf", "DMG": "Dungeon Master's Guide.pdf", "MM": "Monster Manual.pdf", "XGE": "XGE.pdf"}
book, pg = sys.argv[1], int(sys.argv[2])
dpi = int(sys.argv[3]) if len(sys.argv) > 3 else 80
doc = fitz.open("../reference/books/" + FILES[book])
page = doc[pg - 1]
r = page.rect
clip = None
if len(sys.argv) > 7:
    f = [float(x) for x in sys.argv[4:8]]
    clip = fitz.Rect(r.x0 + f[0] * r.width, r.y0 + f[1] * r.height, r.x0 + f[2] * r.width, r.y0 + f[3] * r.height)
pix = page.get_pixmap(dpi=dpi, clip=clip)
os.makedirs("out/pgx", exist_ok=True)
out = f"out/pgx/{book}{pg}.png"
pix.save(out)
print(out, pix.width, pix.height)
