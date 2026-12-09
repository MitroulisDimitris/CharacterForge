import json,re,sys
sys.stdout.reconfigure(encoding="utf-8")
d=json.load(open("out/dmg85_part.json",encoding="utf-8"))
J=re.compile(r"[·~\_|=¢£§]|[:;][A-Za-z]|\s[-=]\S|[a-z][A-Z]{1}\b|[a-z]\.[A-Za-z]|\.\.|\s-\s|\bl[0-9]|[0-9]l\b|\bOM\b|[a-z]{2,}-[a-z]\b|\b\w+\s{2,}|\?[a-z]")
def cells(x):
    if isinstance(x,str): yield x
    elif isinstance(x,dict):
        for k,v in x.items():
            if k=="table":
                for r in v:
                    for c in r: yield c
            elif k=="block":
                for c in v: yield c
            elif isinstance(v,str): yield v
n=0
for pid,p in d.items():
    for i,x in enumerate(p["text"]):
        for s in cells(x):
            for m in J.finditer(s):
                a=max(0,m.start()-25); print(f"{pid}[{i}] …{s[a:m.end()+25]}…"); n+=1
print(n)
