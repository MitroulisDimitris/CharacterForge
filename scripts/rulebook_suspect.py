"""Lists parts of scripts/out/rulebook_part.json that still look like scan slips (stray marks, odd capitals, 'l'/'I' digits)."""
import json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
res = json.loads((Path(__file__).resolve().parent.parent / "scripts/out/rulebook_part.json").read_text(encoding="utf-8"))
BAD = re.compile(r"[~·¦|{}\^_]|\b[a-z]{2,}[A-Z][a-z]+\b|\s-\s\d|\b[lI]\d|\d[lI]\b|\bl\b|\.\.|\b0f\b|\s[;:][a-z]|[a-z]\.[A-Za-z]{3}")
def flat(x):
    if isinstance(x, str): return [x]
    if "table" in x: return [" // ".join(r) for r in x["table"]]
    return [str(v) for v in x.values()]
for pid, p in res.items():
    for i, x in enumerate(p["text"]):
        for t in flat(x):
            m = BAD.search(t)
            if m:
                a = max(0, m.start() - 40)
                print(f"{pid}[{i}] …{t[a:m.end()+40]}…")
