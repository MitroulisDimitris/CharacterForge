"""python scripts/dmg85_show.py <page id>... [--full]: the parts of a 8.5 page (index, start ... end) and what the second reading left."""
import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
d = json.load(open("out/dmg85_part.json", encoding="utf-8"))
full = "--full" in sys.argv
for pid in [a for a in sys.argv[1:] if not a.startswith("--")]:
    p = d[pid]
    print(f"=== {pid} p{p['page']} {p['name']}")
    for i, x in enumerate(p["text"]):
        if isinstance(x, str):
            s = x if full or len(x) < 150 else x[:75] + " ... " + x[-60:]
            print(f"{i:3} {s}")
        else:
            print(f"{i:3} {json.dumps(x, ensure_ascii=False)[:(4000 if full else 200)]}")
    if p["left"] and "--left" in sys.argv:
        print("--- left")
        for x in p["left"]:
            print("   ", x)
