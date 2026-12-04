"""Pulls every class/subclass section about levels 6-10 out of the book text (reference/books/*.md) into
reference/books/levels6-10.md, with the book and printed page, for writing up levels 6-10 (docs/levels-6-10.md).
python scripts/levels610extract.py
Sections = a short heading line plus the paragraphs under it. Kept: a section whose text names a level from 6th to
10th ("6th level", "At 9th", "10th-level") - plus the subclass headers, so it's clear which subclass a feature is from.
OCR text: check numbers on the page image before using them."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOKS = ROOT / "reference" / "books"
RANGES = {"PHB": (45, 119), "XGE": (9, 60), "TCE": (9, 78)}
LEVEL = re.compile(r"\b(6th|7th|8th|9th|10th)[\s-]+level\b|\bat (6th|7th|8th|9th|10th)\b|\b(6th|7th|8th|9th|10th), ", re.I)
SUBCLASS = re.compile(r"^(Path of|College of|.*Domain$|Circle of|Way of|Oath of|.* Patron$|The .*$|School of|.*Sorcery$|.* Magic$|Arcane Archer|Battle Master|Cavalier|Champion|Eldritch Knight|Echo Knight|Psi Warrior|Rune Knight|Samurai|Purple Dragon Knight|Gloom Stalker|Horizon Walker|Monster Slayer|Fey Wanderer|Swarmkeeper|Beast Master|Hunter|Assassin|Thief|Arcane Trickster|Inquisitive|Mastermind|Phantom|Scout|Soulknife|Swashbuckler|Alchemist|Armorer|Artillerist|Battle Smith|Bladesinging|Chronurgy|Graviturgy|War Magic|Order of Scribes|Oathbreaker|Conquest|Redemption|Glory|Watchers|Ancients|Crown|Devotion|Vengeance|Hexblade|Celestial|Fathomless|Genie|Undying|Archfey|Fiend|Great Old One)$")


def pages(book):
    text = (BOOKS / f"{book}.md").read_text(encoding="utf8")
    out = []
    for m in re.finditer(r"^## Page (\d+) .*?$(.*?)(?=^## |\Z)", text, re.M | re.S):
        out.append((int(m.group(1)), m.group(2)))
    return out


def is_heading(line):
    s = line.strip()
    return 2 < len(s) < 48 and not s.endswith((".", ",", ":", ";")) and s[0].isupper() and not s.startswith("•") and s.count(" ") < 7


lines_out = ["# Levels 6-10 in the books (extracted)", "Made by scripts/levels610extract.py from reference/books/*.md. OCR: check numbers on the page.", ""]
for book, (a, b) in RANGES.items():
    lines_out.append(f"\n# {book}\n")
    head, page_of_head, body = None, None, []
    def flush():
        if head is None:
            return
        txt = " ".join(body)
        if SUBCLASS.match(head.strip()) and not LEVEL.search(txt):
            lines_out.append(f"\n## {head.strip()} ({book} p{page_of_head})\n")
            return
        if LEVEL.search(txt) or re.search(r"(6th|7th|8th|9th|10th)", head):
            short = re.sub(r"\s+", " ", txt)
            if len(short) > 1400:
                short = short[:1400] + " …"
            lines_out.append(f"**{head.strip()}** ({book} p{page_of_head}): {short}\n")
    for pno, ptxt in pages(book):
        if not (a <= pno <= b):
            continue
        for para in re.split(r"\n\s*\n", ptxt):
            para = para.strip()
            if not para:
                continue
            if is_heading(para):
                flush()
                head, page_of_head, body = para, pno, []
            else:
                body.append(para)
    flush()

(BOOKS / "levels6-10.md").write_text("\n".join(lines_out), encoding="utf8")
print(len(lines_out), "lines")
