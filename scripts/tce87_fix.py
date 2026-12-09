"""Suggests corrections for the slips tce87_vocab.py finds: splits ("achance" -> "a chance") and near words (edit distance 1-2) common elsewhere."""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))
import tce87_vocab as V0  # noqa: E402

SMALL = {"a", "an", "to", "of", "in", "on", "it", "the", "you", "your", "with", "each", "or", "and", "at", "for", "by", "as", "is", "if", "so", "do", "be", "he", "we", "no"}


def edits1(w):
    letters = "abcdefghijklmnopqrstuvwxyz'"
    sp = [(w[:i], w[i:]) for i in range(len(w) + 1)]
    dl = [a + b[1:] for a, b in sp if b]
    tr = [a + b[1] + b[0] + b[2:] for a, b in sp if len(b) > 1]
    rp = [a + c + b[1:] for a, b in sp if b for c in letters]
    ins = [a + c + b for a, b in sp for c in letters]
    return set(dl + tr + rp + ins)


def main():
    import tce87

    res = tce87.build_pages()
    V = V0.vocab()
    common = {w for w, c in V.items() if c >= 4}
    seen = {}
    for pid, p in res.items():
        for x in p["text"]:
            for t in V0.flat(x):
                for w in V0.words(t):
                    lw = w.lower().strip("'")
                    if V[lw] < 2 and len(lw) > 3 and lw not in seen:
                        seen[lw] = (w, pid, t[max(0, t.find(w) - 25): t.find(w) + len(w) + 25])
    for lw, (w, pid, ctx) in sorted(seen.items()):
        sug = None
        for i in range(1, len(lw)):
            a, b = lw[:i], lw[i:]
            if a in SMALL and b in common and len(b) > 2:
                sug = f"{a} {b}"
                break
            if b in SMALL and a in common and len(a) > 2:
                sug = f"{a} {b}"
                break
        if sug and sys.argv[1:] == ["splits"]:
            print(f"{w:20} -> {sug:20} {pid[4:24]:20} …{ctx}…")
            continue
        if sys.argv[1:] == ["splits"]:
            continue
        if not sug:
            c1 = [e for e in edits1(lw) if e in common]
            if c1:
                sug = max(c1, key=lambda e: V[e])
            else:
                c2 = [e2 for e1 in edits1(lw) for e2 in edits1(e1) if e2 in common]
                if c2:
                    sug = max(c2, key=lambda e: V[e])
        if sug:
            print(f"{w:20} -> {sug:20} {pid[4:24]:20} …{ctx}…")
    print(len(seen))


main()
