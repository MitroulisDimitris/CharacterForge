import json, re, sys, difflib
sys.stdout.reconfigure(encoding="utf-8")
R = "../reference/books/"
def md(book, a, b):
    L = open(R + book + ".md", encoding="utf-8").read().split("\n")
    return "\n".join(L[a - 1:b])
def words(s):
    return re.findall(r"[a-z0-9']+", s.lower().replace("’", "'"))
def flat(parts):
    out = []
    for x in parts:
        if isinstance(x, str): out.append(x)
        elif "head" in x: out.append(x["head"])
        elif "note" in x: out.append(x["note"])
        elif "table" in x: out += [" ".join(r) for r in x["table"]]
        elif "block" in x: out += x["block"]
    return " ".join(out)
d = json.load(open("out/optlists.json", encoding="utf-8"))
pairs = {"phb": ("PHB", 5910, 6051), "xge": ("XGE", 3435, 3530), "tce": ("TCE", 4283, 4350), "infusions": ("TCE", 1341, 1650)}
for k, (b, x, y) in pairs.items():
    a, c = words(flat(d[k])), words(md(b, x, y))
    sm = difflib.SequenceMatcher(None, a, c, autojunk=False)
    print("==", k)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal" and (i2 - i1 < 8 and j2 - j1 < 8):
            print(f"  {op:7} mine={' '.join(a[max(0,i1-3):i2+3])!r}  md={' '.join(c[max(0,j1-3):j2+3])!r}")
