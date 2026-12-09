"""python scripts/classart.py [--write]: the class pictures. Each PHB class chapter opens with a full-page figure; this cuts a head-and-torso
portrait (about 3:4) from the scan, away from the text beside it, levels the paper to white and writes public/class-art/<id>.jpg
(--write; without it only a contact sheet in scripts/out/pgx/classart-sheet.png). Boxes are fractions of the page (x0, y0, x1, y1), picked on a gridded render."""
import os, sys, warnings
warnings.filterwarnings("ignore")
import fitz
from PIL import Image, ImageOps

# class: (printed page, x0, y0, x1, y1)
BOXES = {
    "barbarian": (46, 0.10, 0.24, 0.54, 0.71),
    "bard": (51, 0.62, 0.20, 0.95, 0.58),
    "cleric": (56, 0.07, 0.37, 0.56, 0.90),
    "druid": (64, 0.07, 0.22, 0.55, 0.72),
    "fighter": (70, 0.08, 0.28, 0.56, 0.80),
    "monk": (76, 0.05, 0.28, 0.45, 0.70),
    "paladin": (82, 0.06, 0.33, 0.55, 0.87),
    "ranger": (89, 0.58, 0.24, 0.93, 0.61),
    "rogue": (94, 0.07, 0.24, 0.52, 0.72),
    "sorcerer": (99, 0.69, 0.27, 0.94, 0.56),
    "warlock": (105, 0.54, 0.24, 0.92, 0.64),
    "wizard": (112, 0.15, 0.27, 0.48, 0.61),
}
# The artificer is in Tasha's (page 9 = pdf page 10): a colour scene of the gnome artificer Vi; cut to her face and turned grey like the others.
TCE_BOX = (0.50, 0.58, 0.92, 0.97)
WIDTH = 520


def cut(doc, page, box, dpi=250):
    pg = doc[page - 7]  # PHB printed page - 6, zero-based
    r = pg.rect
    clip = fitz.Rect(r.x0 + box[0] * r.width, r.y0 + box[1] * r.height, r.x0 + box[2] * r.width, r.y0 + box[3] * r.height)
    pix = pg.get_pixmap(dpi=dpi, clip=clip)
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples).convert("L")
    im = ImageOps.autocontrast(im, cutoff=(1, 6))  # grey paper -> white, ink stays
    im = im.crop((int(im.width * 0.012), 0, im.width - int(im.width * 0.012), im.height))  # the scan's edge shadow
    return im.resize((WIDTH, round(WIDTH * im.height / im.width)), Image.LANCZOS)


def cut_tce():
    pg = fitz.open("../reference/books/TCE.pdf")[9]
    r = pg.rect
    clip = fitz.Rect(r.x0 + TCE_BOX[0] * r.width, r.y0 + TCE_BOX[1] * r.height, r.x0 + TCE_BOX[2] * r.width, r.y0 + TCE_BOX[3] * r.height)
    pix = pg.get_pixmap(dpi=300, clip=clip)
    im = ImageOps.autocontrast(Image.frombytes("RGB", (pix.width, pix.height), pix.samples).convert("L"), cutoff=(0.5, 0.5))
    return im.resize((WIDTH, round(WIDTH * im.height / im.width)), Image.LANCZOS)


if __name__ == "__main__":
    doc = fitz.open("../reference/books/PHB2014.pdf")
    tiles = {k: cut(doc, v[0], v[1:]) for k, v in BOXES.items()}
    tiles["artificer"] = cut_tce()
    if "--write" in sys.argv:
        os.makedirs("../public/class-art", exist_ok=True)
        for k, im in tiles.items():
            im.save(f"../public/class-art/{k}.jpg", quality=82, optimize=True)
        print("wrote", len(tiles))
    h = max(t.height for t in tiles.values())
    sheet = Image.new("L", (WIDTH * 7, h * 2), 255)
    for i, t in enumerate(tiles.values()):
        sheet.paste(t, ((i % 7) * WIDTH, (i // 7) * h))
    os.makedirs("out/pgx", exist_ok=True)
    sheet.resize((sheet.width // 2, sheet.height // 2)).save("out/pgx/classart-sheet.png")
    print({k: (t.width, t.height) for k, t in tiles.items()})
