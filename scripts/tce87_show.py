"""Builds the 8.7 pages with their fixes -> scripts/out/tce87_part.json; python scripts/tce87_show.py [id ...] prints them (tables as sizes, [n] part numbers)."""
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))
import rulebook_dmg2 as R  # noqa: E402
import tce87  # noqa: E402

OUT = Path(__file__).parent / "out/tce87_part.json"


def build():
    res = tce87.build_pages()
    res = {k: v for k, v in R.fix_dmg2(dict(res)).items() if k in res}
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    return res


if __name__ == "__main__":
    res = build()
    ids = sys.argv[1:] or []
    for pid in ids:
        p = res[pid]
        print("=====", pid, p["name"], "p", p["page"])
        for i, x in enumerate(p["text"]):
            if isinstance(x, dict) and "table" in x:
                print(f"[{i}] TABLE {x['table'][0][:4]} rows={len(x['table']) - 1}")
            elif isinstance(x, dict):
                print(f"[{i}]", {k: (v[:70] if isinstance(v, str) else "...") for k, v in x.items()})
            else:
                print(f"[{i}] {x[:150]}")
    print(len(res), "pages")
