"""Task 9 follow-up: the book pages the coverage check found missing (Tasha's Maneuver Options, Battle Master Builds, Beast Master
Companions; the PHB introduction and chapter 1; the DMG and Monster Manual introductions). Built from the books' text files
(reference/books/<BOOK>.pages.json) with the same op engine as the DMG pages (rulebook_dmg2.apply_ops); the page specs are in
rulebook_extras_pages.py.   python scripts/rulebook_extras.py [--write] [--show <id>] [--full]
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
sys.stdout.reconfigure(encoding="utf-8")
import rulebook as R
import rulebook_dmg2 as D

ROOT = Path(__file__).resolve().parent.parent
_cache = {}


def book_pages(book):
    if book not in _cache:
        d = json.loads((ROOT / f"reference/books/{book}.pages.json").read_text(encoding="utf-8"))
        _cache[book] = {p["page"]: p["text"] for p in d if p["page"]}
    return _cache[book]


def source(book, p0, p1):
    pg = book_pages(book)
    return "\n\n".join(pg[p] for p in range(p0, p1 + 1) if p in pg)


def build_page(spec):
    text = source(*spec["src"])
    a = text.find(spec["start"]) if spec.get("start") else 0
    if a < 0:
        raise SystemExit(f"{spec['id']}: start {spec['start']!r} not found")
    b = text.find(spec["end"], a + len(spec.get("start", ""))) if spec.get("end") else len(text)
    if b < 0:
        raise SystemExit(f"{spec['id']}: end {spec['end']!r} not found")
    text = text[a:b]
    parts = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    parts = [re.sub(r"\s*\n\s*", " ", p) for p in parts]
    parts = D.generic(parts)
    parts = D.apply_ops(spec["id"], parts, spec.get("ops", []))
    parts = R.join_broken([R.clean_all(x) for x in parts])
    return {"id": spec["id"], "name": spec["name"], "chapter": spec["chapter"], "book": spec["book"], "page": spec["page"], "under": None, "text": parts}


def build_all():
    from rulebook_extras_pages import SPECS

    return {s["id"]: build_page(s) for s in SPECS}


def show(res, ids, full=False):
    for pid, p in res.items():
        if ids and pid not in ids:
            continue
        print(f"=== {pid} p{p['page']} {p['name']}")
        for i, x in enumerate(p["text"]):
            s = json.dumps(x, ensure_ascii=False) if not isinstance(x, str) else x
            print(f"{i:3} {s if full or len(s) < 130 else s[:70] + ' ... ' + s[-50:]}")


if __name__ == "__main__":
    res = build_all()
    ids = sys.argv[sys.argv.index("--show") + 1 :] if "--show" in sys.argv else []
    ids = [i for i in ids if not i.startswith("--")]
    if "--write" in sys.argv:
        R.write(res)
    else:
        show(res, ids, "--full" in sys.argv)
