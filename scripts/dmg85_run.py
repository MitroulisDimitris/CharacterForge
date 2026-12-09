"""Build the four 8.5 chapters and save them to scripts/out/dmg85_part.json (a quick look; the real build is rulebook.py)."""
import json
import sys

sys.path.insert(0, ".")
sys.stdout.reconfigure(encoding="utf-8")
import rulebook as R

import copy
import pickle
from pathlib import Path

BASE = Path("out/dmg85_base.pkl")  # the pages as the reader and the second reading give them (the slow part: about a minute and a half); --fresh rebuilds it
if BASE.exists() and "--fresh" not in sys.argv:
    res = pickle.loads(BASE.read_bytes())
else:
    res = {}
    for entry in R.CHAPTERS:
        if entry[0] in ("A World of Your Own (DMG)", "Creating a Multiverse (DMG)", "Creating Adventures (DMG)", "Creating NPCs (DMG)"):
            res.update(R.build_chapter(entry[0], entry[1], entry[2], entry[3], entry[4]))
    BASE.write_bytes(pickle.dumps(res))
res = copy.deepcopy(res)
import rulebook_dmg2 as D

for pid, p in res.items():
    p["text"] = D.apply_ops(pid, D.generic(p["text"]), D.FIXES.get(pid, []))
for p in res.values():
    p["text"] = R.join_broken([R.clean_all(x) for x in p["text"]])
json.dump(res, open("out/dmg85_part.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for k, p in res.items():
    w = sum(len(x.split()) for x in p["text"] if isinstance(x, str))
    print(f"{k:34} p{p['page']:3} {len(p['text']):3} parts {w:5} words left={len(p['left'])}")
