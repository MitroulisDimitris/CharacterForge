"""Words of the 8.5 pages that no other Wiki text uses: probably OCR slips. python scripts/dmg85_unknown.py [page id ...]"""
import collections
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
d = json.load(open(ROOT / "scripts/out/dmg85_part.json", encoding="utf-8"))
texts = json.load(open(ROOT / "public/wiki-text-2014.json", encoding="utf-8"))
ours = {"rule:bk-" + k for k in d}


def strs(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for y in x:
            yield from strs(y)
    elif isinstance(x, dict):
        for y in x.values():
            yield from strs(y)


W = re.compile(r"[A-Za-z][A-Za-z'’\-]*[A-Za-z]|[A-Za-z]")
vocab = collections.Counter()
for k, v in texts.items():
    if k in ours:
        continue
    for s in strs(v.get("text", v) if isinstance(v, dict) else v):
        for w in W.findall(s):
            vocab[w.lower()] += 1
for f in ("PHB2014.txt", "XGE.full.txt", "TCE.full.txt", "MM.md"):
    for w in W.findall((ROOT / "reference/books" / f).read_text(encoding="utf-8", errors="replace")):
        vocab[w.lower()] += 1
up = (ROOT / "reference/books/DMG.upload.txt").read_text(encoding="utf-8", errors="replace").split(chr(10))
for w in W.findall(chr(10).join(up[:1290] + up[15700:])):
    vocab[w.lower()] += 1
for f in (ROOT / "public").glob("srd-*.json"):
    for s in strs(json.load(open(f, encoding="utf-8"))):
        for w in W.findall(s):
            vocab[w.lower()] += 1
want = [a for a in sys.argv[1:]] or list(d)
for pid in want:
    bad = collections.OrderedDict()
    for x in d[pid]["text"]:
        for s in strs(x):
            for w in W.findall(s):
                if vocab[w.lower()] < 1 and not w.isupper():
                    bad[w] = bad.get(w, 0) + 1
    if bad:
        print(pid, "|", ", ".join(bad))
