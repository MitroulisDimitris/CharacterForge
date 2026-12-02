"""reference/map-symbols/index.html: every downloaded public-domain map symbol on one page, grouped (house, big house,
village, town, castle, church, mill, tree, forest, hills, mountains…) with a plain name, its set and licence, so the
user can look through them and mark the ones to keep.

python -I scripts/mapsym_index.py
Sources (all CC0 / public domain, downloaded into reference/map-symbols/_dl/):
  K.M. Alexander's brush sets (PNG packs; kmalexander.com/free-stuff/fantasy-map-brushes): Müller, Myer, Homann,
  de Fer Settlement, Walser, Hyacinth. Kenney's Cartography Pack (opengameart.org/content/cartography-pack).
  RPG map symbols from FreeSVG / OpenClipart (scripts/mapsym_freesvg.py).
"""
import json, os, re, html, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "reference/map-symbols")
DL = os.path.join(D, "_dl")

SETS = {
    "muller-cartography-brushes-png-pack": ("Müller", "18th-century engraved map of Bohemia", "https://kmalexander.com/2025/04/16/muller-a-free-18th-century-cartography-brush-set-for-fantasy-maps/"),
    "myer-settlement-png-pack-1.1": ("Myer", "18th-century, from a carved powder horn", "https://kmalexander.com/2025/02/05/myer-a-free-18th-century-settlement-brush-set-for-fantasy-maps/"),
    "homann-cartography-brushes-2.0-png-pack": ("Homann", "18th-century engraved maps", "https://kmalexander.com/2020/10/21/homann-a-free-18th-century-cartography-brush-set-for-fantasy-maps/"),
    "de-fer-settlement-brushes-2.0-png-pack": ("de Fer", "18th-century settlements", "https://kmalexander.com/2021/09/22/de-fer-settlement-a-free-18th-century-brush-set-for-fantasy-maps/"),
    "walser-cartography-brushes-2.2-png-pack": ("Walser", "18th-century engraved maps", "https://kmalexander.com/2019/01/07/walser-a-free-18th-century-cartography-brush-set-for-fantasy-maps/"),
    "hyacinth-mountain-brushes-2.0-png-pack": ("Hyacinth", "19th-century mountains", "https://kmalexander.com/2021/01/28/hyacinth-a-19th-century-mountain-brush-set-for-fantasy-maps/"),
    "kenney": ("Kenney", "hand-drawn game map symbols (2020)", "https://opengameart.org/content/cartography-pack"),
    "freesvg": ("OpenClipart", "RPG map symbols, mostly by nicubunu", "https://freesvg.org/nicubunu-rpg-map-symbols-mountains-2"),
}

# First match wins: (group, words found in the folder path or file name).
RULES = [
    ("Inns", ["inn", "tavern"]),
    ("Big houses", ["manor", "mansion", "hunting lodge", "housetall", "houseviking", "stable"]),
    ("Ruins", ["ruin"]),
    ("Mills", ["mill", "waterwheel"]),
    ("Churches & monasteries", ["church", "chapel", "abbey", "monaster", "parish", "bishopric", "worship", "religious", "miracle", "graveyard"]),
    ("Towns & cities", ["town", "cit", "elevated", "houses."]),
    ("Villages", ["village", "combination"]),
    ("Castles & forts", ["castle", "fort", "tower", "gate", "keep"]),
    ("Special places", ["unique settlement", "uniquesettlement", "unique building", "uniquebuilding"]),
    ("Houses", ["house", "homestead", "farm", "building", "lodge", "tent", "tipi", "well"]),
    ("Forests", ["forest", "wilds", "blocks", "treepines", "woods"]),
    ("Trees", ["tree", "palm", "cactus", "bush", "flora"]),
    ("Hills", ["hill"]),
    ("Mountains", ["mountain", "mountian", "spur", "landform", "rocks", "vulcano", "volcano", "peak"]),
    ("Water", ["lake", "shoreline", "anchorage", "sounding", "ferry", "dock", "bridge", "pond", "marsh", "river", "sea"]),
]
ORDER = [g for g, _ in RULES] + ["Other symbols"]

# Plain names for the sets' folder names (anything else: the folder name made singular).
NAMES = {
    "cities with walls": "Walled city", "cities without walls": "City without walls", "villages extended": "Large village",
    "villages with churches": "Village with church", "inns or taverns": "Inn or tavern", "inn": "Inn",
    "places of miracles": "Shrine (place of miracles)", "cross": "Wayside cross", "wilds": "Wild woods", "blocks": "Block of forest",
    "individual": "Tree", "individual trees": "Tree", "pairs of trees": "Pair of trees", "unique trees": "Special tree",
    "trees with hills": "Trees on a hill", "big trees": "Big tree", "combinations": "Village with fields",
    "elevated settlements": "Hilltop town", "elevated towns": "Hilltop town", "unique settlements": "Special settlement",
    "unique landforms": "Special landform", "unique buildings": "Special building", "unique": "Special settlement",
    "mail horns": "Post station (mail horn)", "unit positions": "Army unit", "battle markers": "Battle marker", "ruins": "Ruin",
    "homesteads": "Homestead (farm)", "scattered farm": "Scattered farm", "manor houses": "Manor house", "market towns": "Market town",
    "hunting lodges": "Hunting lodge", "fields": "Fields", "shoreline field": "Fields by the shore", "warm baths": "Warm baths",
    "crowns": "Crown (royal estate)", "mountian ranges": "Mountain range", "mountain ranges": "Mountain range",
    "large mountain ranges": "Large mountain range", "mountain spurs": "Mountain spur", "hill groups": "Group of hills",
    "walled forts": "Walled fort", "important forts": "Large fort", "towns and cities": "Town or city", "town": "Town",
    "catholic parish": "Parish church", "places of worship": "Place of worship", "tiny windmills": "Small windmill",
    "ferry landings": "Ferry landing", "ferry crossings": "Ferry crossing", "sounding marks": "Sea depth mark",
    "anchorages": "Anchorage", "archaeological sites": "Ancient site", "bishoprics": "Bishop's seat", "glassworks": "Glassworks",
    "mineral water": "Mineral spring", "sulfuric acid": "Sulfuric acid works", "map elements": "Map decoration",
    "gibbet": "Gibbet", "gallows": "Gallows", "objects": "Cartouche object", "ships": "Ship", "tents": "Tent", "houses": "House",
    "aluminum": "Alum works", "cinnabar": "Cinnabar mine", "copper": "Copper mine", "gold": "Gold mine", "iron": "Ironworks",
    "lead": "Lead mine", "salt": "Salt works", "silver": "Silver mine", "sulfur": "Sulfur works", "tin": "Tin mine",
}


def group_of(text):
    t = text.lower()
    for g, words in RULES:
        if any(w in t for w in words):
            return g
    return "Other symbols"


def words(name, singular=True):
    """'houseChimney' -> 'House chimney', 'Manor Houses' -> 'Manor house'."""
    s = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", name).replace("_", " ").strip()
    s = re.sub(r"\s*\(\d+\)$", "", s)  # "Hills (40)"
    s = s.replace("Mountian", "Mountain")
    w = s.split(" ")
    last = w[-1]
    for a, b in () if not singular else (("ies", "y"), ("ches", "ch"), ("ses", "se"), ("s", "")):
        if last.lower().endswith(a) and last.lower() not in ("wilds", "sounding marks", "ruins", "woods", "rocks"):
            last = last[: -len(a)] + b
            break
    w[-1] = last
    s = " ".join(w)
    return s[:1].upper() + s[1:].lower() if s else s


items = []
for folder, (setname, _, _) in SETS.items():
    base = os.path.join(DL, folder)
    if not os.path.isdir(base):
        continue
    if folder == "freesvg":
        meta = json.load(open(os.path.join(base, "freesvg.json"))) if os.path.exists(os.path.join(base, "freesvg.json")) else {}
        seen_names = {}
        for slug, m in sorted(meta.items(), key=lambda kv: kv[1]["title"]):
            t = re.sub(r"\s*SVG\s*\W*\s*Free Vector Download.*$", "", m["title"])
            t = re.sub(r"(?i)\b(rpg map symbols?:?|map symbols? of|map symbol|vector (image|drawing|graphics|illustration)|vector|black and white|illustration of|rpg)\b", "", t)
            title = re.sub(r"^(?i:of )", "", re.sub(r"\s+", " ", t).strip(" :-")) or slug
            seen_names[title.lower()] = seen_names.get(title.lower(), 0) + 1
            title = f"{title} {seen_names[title.lower()]}"
            items.append({"src": f"_dl/freesvg/{slug}.png", "name": title[:1].upper() + title[1:], "set": setname,
                          "where": m["title"], "group": group_of(slug + " " + title), "link": m["page"]})
        continue
    if folder == "kenney":
        for f in sorted(os.listdir(os.path.join(base, "PNG/Retina"))):
            n = f[:-4]
            if re.match(r"(arrow|path|element|texture)", n):
                continue
            items.append({"src": f"_dl/kenney/PNG/Retina/{f}", "name": words(n, False).replace("Vulcano", "Volcano"), "set": setname,
                          "where": f, "group": group_of(n + "."), "link": SETS[folder][2]})
        continue
    for dirpath, _, files in os.walk(base):
        pngs = sorted([f for f in files if f.lower().endswith(".png")], key=lambda f: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", f)])
        if not pngs:
            continue
        rel = os.path.relpath(dirpath, base).replace("\\", "/")
        parts = [p for p in rel.split("/") if not re.search(r"png pack|brushes", p, re.I)]
        leaf = parts[-1] if parts else rel
        name = NAMES.get(re.sub(r"\s*\(\d+\)$", "", leaf).lower()) or words(leaf)
        for i, f in enumerate(pngs, 1):
            path = os.path.relpath(os.path.join(dirpath, f), D).replace("\\", "/")
            items.append({"src": path, "name": f"{name} {i}", "set": setname, "where": " › ".join(parts) + f" › {f}",
                          "group": group_of(" ".join(parts) + " " + f), "link": SETS[folder][2]})

for it in items:
    it["src"] = urllib.parse.quote(it["src"])
    it["id"] = f'{it["set"]}: {it["where"]}'
counts = {g: sum(1 for i in items if i["group"] == g) for g in ORDER}
sets_html = "".join(
    f'<li><a href="{html.escape(link)}">{html.escape(n)}</a> · {html.escape(desc)} · {sum(1 for i in items if i["set"] == n)} symbols</li>'
    for n, desc, link in SETS.values() if any(i["set"] == n for i in items))

page = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Map symbols</title>
<style>
:root{--bg:#110e0c;--panel:#1c1815;--line:#3b3027;--text:#ede4d4;--muted:#a3927f;--gold:#d4a64a;--tile:#efe2c4}
body{margin:0;background:var(--bg);color:var(--text);font:14px Inter,system-ui,sans-serif}
header{position:sticky;top:0;z-index:2;background:rgba(17,14,12,.96);border-bottom:1px solid var(--line);padding:12px 16px;display:flex;flex-direction:column;gap:10px}
h1{margin:0;font:700 22px Cinzel,Georgia,serif;color:#f3e9d8}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #5a4636;background:transparent;color:#cdbfa9;font:500 13px Inter,sans-serif;cursor:pointer}
.chip[aria-pressed=true]{border-color:var(--gold);background:rgba(212,166,74,.16);color:#f0c977;font-weight:600}
input[type=search],select{min-height:36px;padding:0 10px;border-radius:8px;border:1px solid #5a4636;background:#0b0907;color:var(--text);font:14px Inter,sans-serif}
label{color:#cdbfa9;display:inline-flex;gap:6px;align-items:center}
main{padding:16px}
details{margin:0 16px;color:var(--muted)}details ul{margin:6px 0 10px}a{color:var(--gold)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--size,150px),1fr));gap:10px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}
.card.kept{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset}
.pic{height:calc(var(--size,150px) * .75);display:flex;align-items:center;justify-content:center;border-radius:6px;background:var(--tile)}
.pic img{max-width:92%;max-height:92%}
.name{font-weight:600;color:#f3e9d8}.sub{font-size:11px;color:var(--muted);word-break:break-word}
.keep{display:flex;gap:6px;align-items:center;font-size:12px;color:#cdbfa9;min-height:28px}
h2{font:600 16px Cinzel,Georgia,serif;color:#f0c977;margin:22px 0 10px}
.btn{min-height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--gold);background:rgba(212,166,74,.16);color:#f0c977;font:600 13px Inter,sans-serif;cursor:pointer}
</style></head><body>
<header>
  <div class="row" style="justify-content:space-between"><h1>Map symbols · <span id="shown"></span></h1>
    <div class="row"><span id="keptN" style="color:#f0c977"></span><button class="btn" id="copy">Copy my picks</button><button class="chip" id="clear">Clear picks</button></div></div>
  <div class="row" id="groups"></div>
  <div class="row">
    <input type="search" id="q" placeholder="Search: manor, windmill, pine…" aria-label="Search">
    <select id="set" aria-label="Set"><option value="">Every set</option></select>
    <label>Size <input type="range" id="size" min="90" max="320" value="150"></label>
    <label>Background <select id="bgsel"><option value="#efe2c4">Parchment</option><option value="#ffffff">White</option><option value="#2a231d">Dark</option></select></label>
    <label><input type="checkbox" id="onlyKept"> Only my picks</label>
  </div>
</header>
<details><summary>Where these come from (all CC0 / public domain)</summary><ul>""" + sets_html + """</ul></details>
<main id="out"></main>
<script>
const ITEMS = """ + json.dumps(items, ensure_ascii=False) + """;
const ORDER = """ + json.dumps(ORDER) + """;
const COUNTS = """ + json.dumps(counts) + """;
let kept = new Set(); try { kept = new Set(JSON.parse(localStorage.getItem('mapsym-kept') || '[]')); } catch (e) {}
const save = () => { try { localStorage.setItem('mapsym-kept', JSON.stringify([...kept])); } catch (e) {} };
let group = '';
const $ = (id) => document.getElementById(id);
const sets = [...new Set(ITEMS.map((i) => i.set))];
sets.forEach((s) => { const o = document.createElement('option'); o.value = s; o.textContent = s; $('set').appendChild(o); });
function chips() {
  $('groups').innerHTML = '';
  [['', 'All', ITEMS.length], ...ORDER.filter((g) => COUNTS[g]).map((g) => [g, g, COUNTS[g]])].forEach(([g, label, n]) => {
    const b = document.createElement('button'); b.className = 'chip'; b.type = 'button';
    b.setAttribute('aria-pressed', String(g === group)); b.textContent = label + ' · ' + n;
    b.onclick = () => { group = g; chips(); render(); }; $('groups').appendChild(b);
  });
}
function card(it) {
  const c = document.createElement('div'); c.className = 'card' + (kept.has(it.id) ? ' kept' : '');
  c.innerHTML = '<div class="pic"><img loading="lazy" alt=""></div><div class="name"></div><div class="sub"></div><label class="keep"><input type="checkbox"> Keep</label>';
  c.querySelector('img').src = it.src; c.querySelector('.name').textContent = it.name;
  c.querySelector('.sub').textContent = it.set + ' · ' + it.where;
  const cb = c.querySelector('input'); cb.checked = kept.has(it.id);
  cb.onchange = () => { cb.checked ? kept.add(it.id) : kept.delete(it.id); c.classList.toggle('kept', cb.checked); save(); count(); };
  return c;
}
function count() { $('keptN').textContent = kept.size ? kept.size + ' picked' : ''; }
function render() {
  const q = $('q').value.trim().toLowerCase(), s = $('set').value, only = $('onlyKept').checked;
  const list = ITEMS.filter((i) => (!group || i.group === group) && (!s || i.set === s) && (!only || kept.has(i.id)) &&
    (!q || (i.name + ' ' + i.group + ' ' + i.set + ' ' + i.where).toLowerCase().includes(q)));
  $('shown').textContent = list.length + ' of ' + ITEMS.length;
  const out = $('out'); out.innerHTML = '';
  for (const g of ORDER) {
    const part = list.filter((i) => i.group === g); if (!part.length) continue;
    const h = document.createElement('h2'); h.textContent = g + ' · ' + part.length; out.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'grid'; part.forEach((i) => grid.appendChild(card(i))); out.appendChild(grid);
  }
}
$('q').oninput = render; $('set').onchange = render; $('onlyKept').onchange = render;
$('size').oninput = (e) => document.documentElement.style.setProperty('--size', e.target.value + 'px');
$('bgsel').onchange = (e) => document.documentElement.style.setProperty('--tile', e.target.value);
$('copy').onclick = async () => { const t = [...kept].sort().join('\\n'); try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copied ' + kept.size; } catch (e) { prompt('Copy this list:', t); } };
$('clear').onclick = () => { if (confirm('Clear all picks?')) { kept.clear(); save(); count(); render(); } };
chips(); count(); render();
</script></body></html>"""
open(os.path.join(D, "index.html"), "w", encoding="utf8").write(page)
print(len(items), "symbols;", {g: n for g, n in counts.items() if n})
