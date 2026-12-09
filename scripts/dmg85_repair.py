"""Propose fixes for the OCR marks left in the 8.5 pages (a "~" or "\\" in a word, a lost drop cap): look the words around the mark up in the uploaded text and show what stands there.
python scripts/dmg85_repair.py -> lines "pid | old | new (txt context)"; the accepted ones are copied into rulebook_dmg2_fixes85.py."""
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
d = json.load(open(ROOT / "scripts/out/dmg85_part.json", encoding="utf-8"))
txt = []
for p in range(9, 99):
    f = ROOT / f"scripts/out/ocr2/DMG-{p}.json"
    if f.exists():
        for col in json.load(open(f, encoding="utf-8")):
            txt += col
words = [w for l in txt for w in l.split()]
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
nw = [norm(w) for w in words]
BAD = re.compile(r"^\S*[~\#:;>=<_|][\S]*$|^\S*[A-Za-z][~\#]\S*$")


def find(left, right):
    L = [norm(w) for w in left if norm(w)]
    R = [norm(w) for w in right if norm(w)]
    hits = []
    for i in range(len(nw)):
        if L and nw[max(0, i - len(L)) : i] != L:
            continue
        for gap in (1, 2):
            j = i + gap
            if R and nw[j : j + len(R)] == R:
                hits.append(" ".join(words[i:j]))
    return hits


for pid, p in d.items():
    for i, x in enumerate(p["text"]):
        if not isinstance(x, str):
            continue
        toks = x.split(" ")
        for k, t in enumerate(toks):
            if BAD.match(t) and not re.fullmatch(r"[•\-–—]+|[A-Za-z]+[:;,.]+|[:;]|\d+[:;.]?|[A-Z]+;", t) and re.search(r"[~\#>=<_|]|;>|:>|;:", t):
                left, right = toks[max(0, k - 3) : k], toks[k + 1 : k + 4]
                h = find(left, right)
                print(f"{pid}[{i}] | {' '.join(left)} [{t}] {' '.join(right)} | {set(h) if h else '?'}")
