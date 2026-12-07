"""Compares each rules page (scripts/out/rulebook.json) word by word with the book's text file (reference/books/PHB.pages.json)."""
import difflib, json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
res = json.load(open("out/rulebook.json", encoding="utf-8"))
PAGES = {}
def pages_of(code):
    f = {"PHB14": "PHB"}.get(code, code)
    if f not in PAGES:
        PAGES[f] = {p["page"]: p["text"] for p in json.load(open(f"../reference/books/{f}.pages.json", encoding="utf-8")) if p["page"]}
    return PAGES[f]
words = lambda s: re.findall(r"[a-z0-9']+", s.lower().replace("’", "'"))
def flat(parts):
    out = []
    for x in parts:
        if isinstance(x, str): out.append(x)
        elif "head" in x: out.append(x["head"])
        elif "note" in x: out.append(x["note"])
        elif "table" in x: out += [" ".join(r) for r in x["table"]]
        elif "block" in x: out += x["block"]
    return " ".join(out)
ids = list(res)
only = sys.argv[1:] 
for n, pid in enumerate(ids):
    if only and pid not in only: continue
    p = res[pid]
    nxt = res[ids[n + 1]]["page"] if n + 1 < len(ids) else p["page"] + 1
    pages = pages_of(p["book"])
    md = " ".join(pages.get(q, "") for q in range(p["page"], max(nxt, p["page"]) + 1))
    a, c = words(flat(p["text"])), words(md)
    sm = difflib.SequenceMatcher(None, a, c, autojunk=False)
    print("==", pid, "p", p["page"])
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal" and (i2 - i1 < 7 and j2 - j1 < 7) and not (op == "insert" and False):
            print(f"  {op:7} mine={' '.join(a[max(0,i1-3):i2+3])!r}  md={' '.join(c[max(0,j1-3):j2+3])!r}")
