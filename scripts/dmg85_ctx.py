"""python scripts/dmg85_ctx.py <text> ...: where the text stands in the 8.5 pages (page id[part] and 60 characters around it)."""
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")
d = json.load(open("out/dmg85_part.json", encoding="utf-8"))
for q in sys.argv[1:]:
    for pid, p in d.items():
        for i, x in enumerate(p["text"]):
            s = x if isinstance(x, str) else json.dumps(x, ensure_ascii=False)
            k = s.find(q)
            while k >= 0:
                print(f"{pid}[{i}] …{s[max(0, k - 45):k + len(q) + 45]}…")
                k = s.find(q, k + 1)
