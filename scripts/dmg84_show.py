"""Builds the 8.4 pages (DMG pp. 273-309: Workshop, Random Dungeons, Monster Lists) with their fixes -> scripts/out/dmg84_part.json.
   python scripts/dmg84_show.py [id ...]   prints pages (tables as rows)   |   --slips  lists odd words"""
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))
import rulebook as R  # noqa: E402

CHAPTERS84 = ("Workshop (DMG)", "Random Dungeons (DMG)", "Monster Lists (DMG)")
OUT = Path(__file__).parent / "out/dmg84_part.json"


def build():
    res = {}
    for entry in R.CHAPTERS:
        if entry[0] in CHAPTERS84:
            res.update(R.build_chapter(entry[0], entry[1], entry[2], entry[3], entry[4]))
    ids = set(res)
    import rulebook_dmg2 as D

    res = {k: v for k, v in D.fix_dmg2(dict(res)).items() if k in ids}
    res = R.apply_fixes(res)
    for p in res.values():
        p["text"] = R.join_broken([R.clean_all(x) for x in p["text"]])
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    return res


def show(res, pid):
    p = res[pid]
    print(f"===== {pid}: {p['name']} (DMG p{p['page']})  left={len(p.get('left') or [])}")
    for i, x in enumerate(p["text"]):
        if isinstance(x, dict) and "table" in x:
            print(f"[{i}] TABLE")
            for r in x["table"]:
                print("      | " + " | ".join(r))
        elif isinstance(x, dict):
            print(f"[{i}] ##", x)
        else:
            print(f"[{i}] {x}")


SLIP = re.compile("[\\\\" + chr(0xb7) + chr(0xa3) + "|~{}^_]|\\b[A-Za-z]*\\d[A-Za-z]+\\b|\\b[a-z]+[A-Z][a-z]+\\b|\b[A-Za-z]{2,}\d\b|[a-z][.,;][A-Za-z]{2,}")

if __name__ == "__main__":
    res = build()
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--slips" in sys.argv:
        for pid, p in res.items():
            for i, x in enumerate(p["text"]):
                ts = [x] if isinstance(x, str) else [c for r in x["table"] for c in r] if isinstance(x, dict) and "table" in x else []
                for t in ts:
                    for m in SLIP.finditer(t):
                        if re.fullmatch(r"\d*d\d+\w*|\d+(st|nd|rd|th)|\dd\d+", m.group(0)):
                            continue
                        print(f"{pid}[{i}] …{t[max(0, m.start() - 35):m.end() + 35]}…")
    if "--vocab" in sys.argv:
        import tce87_vocab as V0

        V = V0.vocab()
        seen = set()
        for pid, p in res.items():
            for x in p["text"]:
                for t in V0.flat(x):
                    for w in V0.words(t):
                        lw = w.lower().strip("'")
                        if V[lw] < 2 and len(lw) > 3 and lw not in seen and not V0.known_form(V, lw):
                            seen.add(lw)
                            i = t.find(w)
                            print(f"{lw:22} {pid[:24]:24} …{t[max(0, i - 30): i + len(w) + 30]}…")
    for pid in args:
        show(res, pid)
    print(len(res), "pages")
