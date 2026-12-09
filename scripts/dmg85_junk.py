import json,re,sys
sys.stdout.reconfigure(encoding="utf-8")
d=json.load(open("out/dmg85_part.json",encoding="utf-8"))
J=re.compile(r"[·~\_|=]|[:;][A-Za-z]|\s[-=]\S|[a-z][A-Z]|\.\.|\s-\s|\s[A-Za-z]\.[a-z]|^\W|l[0-9]|[0-9]l|OM|\s[a-z]\s[a-z]{3,}")
for pid in sys.argv[1:]:
    p=d[pid]; print("===",pid,"p",p.get("page"),p.get("name"))
    for i,x in enumerate(p["text"]):
        if isinstance(x,str):
            flag=bool(J.search(x)) or not re.match(r"^[A-Z\"•(\d“]",x)
            print(f"  {i}{'!' if flag else ' '} {x if flag else x[:70]+' ...'}")
        else:
            s=json.dumps(x,ensure_ascii=False)
            print(f"  {i}  {s if 'table' in x else s[:100]}")
