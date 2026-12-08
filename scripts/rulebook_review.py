"""Prints the pages of scripts/out/rulebook_part.json (or rulebook.json) for proofreading against the page images:
   python scripts/rulebook_review.py id [id ...]   (tables as rows, [n] = part index for rulebook-fixes.json)"""
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
f = ROOT / "scripts/out/rulebook_part.json"
res = json.loads(f.read_text(encoding="utf-8"))
ids = sys.argv[1:] or list(res)
for pid in ids:
    p = res[pid]
    print(f"===== {pid}: {p['name']} (DMG p{p['page']})  left={p.get('left')}")
    for i, x in enumerate(p["text"]):
        if isinstance(x, dict) and "table" in x:
            print(f"[{i}] TABLE")
            for r in x["table"]:
                print("      | " + " | ".join(r))
        elif isinstance(x, dict):
            print(f"[{i}] ## {x}")
        else:
            print(f"[{i}] {x}")
