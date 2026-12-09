"""Words of the 8.7 pages that appear only once in all the book text we have: likely scan slips. python scripts/tce87_vocab.py [page id ...]"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))
ROOT = Path(__file__).resolve().parent.parent


def words(t):
    return re.findall(r"[A-Za-z][A-Za-z']+", t)


def flat(x):
    if isinstance(x, str):
        return [x]
    if "table" in x:
        return [c for r in x["table"] for c in r]
    if "block" in x:
        return x["block"]
    return [v for v in x.values() if isinstance(v, str)]


def vocab():
    """Counts of every word in the other books' text, the proofread Wiki text and the SRD files, plus the Tasha's text copy itself (dehyphenated):
    a word of the new pages that appears only once overall is a likely scan slip."""
    v = Counter()
    d = json.loads((ROOT / "public/wiki-text-2014.json").read_text(encoding="utf-8"))
    for k, e in d.items():
        if k.startswith("rule:bk-tce-"):
            continue
        for x in e["text"]:
            for t in flat(x):
                v.update(w.lower() for w in words(t))
    for f in ("public/srd-spells.json", "public/spell-text-2014.json", "public/srd-monsters.json", "public/mm-monsters.json", "public/item-text-2014.json", "reference/books/PHB.md", "reference/books/XGE.full.txt", "reference/books/DMG.md", "reference/books/MM.md"):
        try:
            v.update(w.lower() for w in words((ROOT / f).read_text(encoding="utf-8", errors="replace")))
        except FileNotFoundError:
            pass
    t = (ROOT / "reference/books/TCE.full.txt").read_text(encoding="utf-8", errors="replace").replace("’", "'")
    t = re.sub(r"-\s*\n\s*", "", t)
    v.update(w.lower() for w in words(t))
    return v


def known_form(V, w):
    """True when an inflection of the word is common elsewhere (plural, past tense, -ing, -ly, 's), so it is probably a real word."""
    w = w.replace("'s", "")
    for suf in ("s", "es", "ed", "d", "ing", "ly", "er", "ers", "ness", "ment", "ments", "ion", "ions", "al"):
        if w.endswith(suf) and V[w[: -len(suf)]] >= 3:
            return True
        if w.endswith(suf) and V[w[: -len(suf)] + "e"] >= 3:
            return True
    for suf in ("s", "es", "ed", "ing", "ly", "er", "ers"):
        if V[w + suf] >= 3:
            return True
    if len(w) > 3 and w[-1] == w[-2] and V[w[:-1]] >= 3:
        return True
    return False


if __name__ == "__main__":
    import tce87

    res = tce87.build_pages()
    try:
        import rulebook_dmg2 as R

        res = {k: v for k, v in R.fix_dmg2(dict(res)).items() if k in res}
    except Exception as e:  # fixes not wired yet
        print("(fixes not applied:", e, ")")
    V = vocab()
    ids = sys.argv[1:] or list(res)
    seen = {}
    for pid in ids:
        for x in res[pid]["text"]:
            for t in flat(x):
                for w in words(t):
                    lw = w.lower().strip("'")
                    if V[lw] < 2 and len(lw) > 3 and lw not in seen and not known_form(V, lw):
                        i = t.find(w)
                        seen[lw] = (pid, t[max(0, i - 30): i + len(w) + 30])
    for w, (pid, ctx) in sorted(seen.items()):
        print(f"{w:22} {pid[4:30]:26} …{ctx}…")
    print(len(seen), "words")
