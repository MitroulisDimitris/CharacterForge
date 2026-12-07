"""reference/monster-art/index.html: every monster picture (as the app shows them), what's still missing, and the wiki links for later."""
import json, os, html, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "reference/monster-art")
idx = json.load(open(os.path.join(D, "index.json")))
web = json.load(open(os.path.join(D, "web/sources.json")))
pdp = os.path.join(D, "pd/sources.json")
pd = json.load(open(pdp)) if os.path.exists(pdp) else {}
names = {m["slug"]: m["name"] for f in ("srd-monsters.json", "mm-monsters.json") for m in json.load(open(os.path.join(ROOT, "public", f), encoding="utf8"))}
E = html.escape


def likely(slug, image):
    words = [w for w in slug.split("-") if w not in ("giant", "swarm", "of")]
    return any(w[:4] in image.lower() for w in words)


def pic(s):
    return f"clean/{s}.jpg" if os.path.exists(os.path.join(D, "clean", s + ".jpg")) else f"{s}.jpg"


def card(s):
    ref = f'<small>Monster Manual, page {idx["fromBook"][s]["page"]}</small>' if s in idx["fromBook"] else ""
    return f'<figure><a href="{pic(s)}"><img src="{pic(s)}" loading="lazy" alt=""></a><figcaption>{E(names[s])}{ref}</figcaption></figure>'


have = [s for s in names if os.path.exists(os.path.join(D, "clean", s + ".jpg"))]
grid = "".join(card(s) for s in sorted(have, key=lambda s: names[s]))
none = [s for s in names if s not in have]
# Wiki candidates, kept for later: a picture saved into web/ replaces the public-domain one at the next mmclean run.
rows = ""
for s in idx["missing"]:
    w = web.get(s)
    if not w:
        continue
    saved = [f for f in os.listdir(os.path.join(D, "web")) if os.path.splitext(f)[0] == s]
    save = "saved" if saved else f'save as <code>{s}.jpg</code> in <code>reference/monster-art/web/</code>'
    flag = "" if likely(s, w["imageName"]) else ' <b class="warn">check: may be something else</b>'
    rows += f'<tr><td>{E(names[s])}</td><td><a href="{w["page"]}">wiki page</a> · <a href="{w["image"]}">{E(w["imageName"])}</a>{flag}</td><td>{save}</td></tr>'
page = f"""<!doctype html><meta charset="utf-8"><title>Monster pictures</title>
<style>body{{font:14px Inter,system-ui,sans-serif;background:#110e0c;color:#e8d3a6;margin:16px}}h1,h2{{font-family:Cinzel,serif}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}}figure{{margin:0;background:#1c1815;border:1px solid #3b3027;border-radius:10px;padding:8px}}
figure img{{width:100%;height:200px;object-fit:contain;background:#251f1a;border-radius:6px}}figcaption{{margin-top:6px}}small{{display:block;color:#a3927f}}
table{{border-collapse:collapse;width:100%}}td{{border-bottom:1px solid #3b3027;padding:6px 8px;vertical-align:top}}summary{{cursor:pointer;margin:24px 0 8px;font-family:Cinzel,serif;font-size:18px}}
a{{color:#d4a64a}}code{{color:#e8d3a6;background:#251f1a;padding:1px 5px;border-radius:4px}}.warn{{color:#e0485e;font-weight:600}}</style>
<h1>Monster pictures</h1>
<p>{len(have)} of {len(names)} monsters have a picture. These are the ones the monster pages show.</p>
<p><b>No picture yet ({len(none)}):</b> {E(", ".join(names[s] for s in sorted(none, key=lambda s: names[s])))}</p>
<div class="grid">{grid}</div>
<details><summary>Forgotten Realms Wiki pictures, for later</summary><p>Open the picture link, save it under the name shown, then ask Claude to clean them: a saved picture replaces the current one.</p><table>{rows}</table></details>"""
open(os.path.join(D, "index.html"), "w", encoding="utf8").write(page)
print("ok")
