"""Which d-tables of scripts/out/rulebook_part.json don't cover 1..N (the same check as src/wikiText.test.ts)."""
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
res = json.loads((Path(__file__).resolve().parent.parent / "scripts/out/rulebook_part.json").read_text(encoding="utf-8"))
for pid, p in res.items():
    for i, x in enumerate(p["text"]):
        if isinstance(x, dict) and "table" in x and re.fullmatch(r"d\d+", x["table"][0][0]):
            n = 0
            for r in x["table"][1:]:
                m = re.fullmatch(r"(\d+)[-\u2013](\d+)", r[0])
                n += (int(m.group(2)) or 100) - int(m.group(1)) + 1 if m else 1
            if n != int(x["table"][0][0][1:]):
                print(f"{pid}[{i}] {x['table'][0]} covers {n}, rows {len(x['table'])-1}")
