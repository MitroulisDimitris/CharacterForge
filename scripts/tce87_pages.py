"""Printed page of a line of reference/books/TCE.full.txt: the page footers ("CHAPTER 2 | GROUP PATRONS 85") end each page's text.
page_of(line) -> the number of the first footer after the line (1-based lines). Footers with no number take it from their neighbours."""
import re
from pathlib import Path

TXT = Path(__file__).resolve().parent.parent / "reference/books/TCE.full.txt"
_L = None
_F = None
# footers whose number the text copy lost, by line (checked on the pages)
LOST = {}


def lines():
    global _L
    if _L is None:
        _L = TXT.read_text(encoding="utf-8", errors="replace").split("\n")
    return _L


def footers():
    global _F
    if _F is not None:
        return _F
    L = lines()
    out = []
    for i, l in enumerate(L):
        if i < 10100 or i > 23120:
            continue
        t = l.strip()
        m = re.match(r"^(?:CHAPTER\s*\d\s*[|:]\s*[A-Z’' ]+?\s*(\d{2,3})?|(\d{2,3})\s*[|]?\s*CHAPTER.*)$", t)
        if not m:
            continue
        n = m.group(1) or m.group(2)
        if not n:
            for j in range(i + 1, i + 6):
                mm = re.match(r"^(\d{2,3})\s*$", L[j].strip())
                if mm:
                    n = mm.group(1)
                    break
            else:
                for j in range(i - 5, i):
                    mm = re.match(r"^(\d{2,3})\s*$", L[j].strip())
                    if mm:
                        n = mm.group(1)
        out.append([i + 1, int(n) if n else None])
    for f in out:
        if f[0] in LOST:
            f[1] = LOST[f[0]]
    # fill the gaps from the known ones around them
    known = [k for k, f in enumerate(out) if f[1] is not None]
    for a, b in zip(known, known[1:]):
        gap = b - a
        if out[b][1] - out[a][1] == gap:
            for k in range(a + 1, b):
                out[k][1] = out[a][1] + (k - a)
    _F = out
    return out


def page_of(line):
    for ln, n in footers():
        if ln > line:
            return n
    return None


if __name__ == "__main__":
    for ln, n in footers():
        print(ln, n)
