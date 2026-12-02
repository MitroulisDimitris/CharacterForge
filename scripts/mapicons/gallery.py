"""reference/map-symbols/coloured.html: the generated map icons (scripts/mapicons, every style, from above and at an
angle) and ready-made coloured CC0 icons from Kenney, on one page to look through and pick from.

python -I scripts/mapicons/gallery.py
"""
import json, os, re, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "reference/map-symbols")
GEN = os.path.join(D, "_gen/out")
K = os.path.join(D, "_dl/k")
q = urllib.parse.quote

gen = json.load(open(os.path.join(GEN, "manifest.json")))
for g in gen:
    g["files"] = {v: q("_gen/out/" + f) for v, f in g["files"].items()}


def words(n):
    n = re.sub(r"[_-]+", " ", n)
    n = re.sub(r"([a-z])([A-Z])", r"\1 \2", n).strip()
    return n[:1].upper() + n[1:].lower()


ready = []
# Medieval RTS: flat colours, seen from the front at a slight angle.
for sub in ("Structure", "Environment"):
    folder = os.path.join(K, "medieval-rts/PNG/Retina", sub)
    for f in sorted(x for x in os.listdir(folder) if x.lower().endswith(".png")) if os.path.isdir(folder) else []:
        ready.append({"src": q(f"_dl/k/medieval-rts/PNG/Retina/{sub}/{f}"), "name": ("Building " if sub == "Structure" else "Nature ") + re.sub(r"\D", "", f).lstrip("0"), "pack": "Kenney Medieval RTS", "view": "angle"})
# Nature Kit: rendered 3D, isometric (one of its four turns).
keep = re.compile(r"^(tree|plant|rock|stone|stump|log|mushroom|flower|cactus|campfire|tent|bed|canoe|lily|grass_large|hanging)", re.I)
folder = os.path.join(K, "nature-kit/Isometric")
for f in sorted(x for x in os.listdir(folder) if x.lower().endswith(".png")) if os.path.isdir(folder) else []:
    if f.endswith("_NE.png") and keep.match(f):
        ready.append({"src": q(f"_dl/k/nature-kit/Isometric/{f}"), "name": words(f[:-7]), "pack": "Kenney Nature Kit", "view": "angle"})
# Graveyard Kit previews.
folder = os.path.join(K, "graveyard-kit/Previews")
for f in sorted(x for x in os.listdir(folder) if x.lower().endswith(".png")) if os.path.isdir(folder) else []:
    if not re.match(r"(road|brick-wall|stone-wall|iron-fence|fence|border|debris|detail|path)", f):
        ready.append({"src": q(f"_dl/k/graveyard-kit/Previews/{f}"), "name": words(f[:-4]), "pack": "Kenney Graveyard Kit", "view": "angle"})

page = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Coloured map icons</title>
<style>
:root{--bg:#110e0c;--panel:#1c1815;--line:#3b3027;--text:#ede4d4;--muted:#a3927f;--gold:#d4a64a;--size:130px;
 --tile:#6f8f5f;--tileimg:radial-gradient(circle at 30% 30%,rgba(255,255,255,.06),transparent 60%),repeating-linear-gradient(45deg,rgba(0,0,0,.04) 0 2px,transparent 2px 6px)}
body{margin:0;background:var(--bg);color:var(--text);font:14px Inter,system-ui,sans-serif}
header{position:sticky;top:0;z-index:2;background:rgba(17,14,12,.96);border-bottom:1px solid var(--line);padding:12px 16px;display:flex;flex-direction:column;gap:10px}
h1{margin:0;font:700 22px Cinzel,Georgia,serif;color:#f3e9d8}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #5a4636;background:transparent;color:#cdbfa9;font:500 13px Inter,sans-serif;cursor:pointer}
.chip[aria-pressed=true]{border-color:var(--gold);background:rgba(212,166,74,.16);color:#f0c977;font-weight:600}
.lab{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-right:2px}
label{color:#cdbfa9;display:inline-flex;gap:6px;align-items:center}
main{padding:8px 16px 40px}
h2{font:600 18px Cinzel,Georgia,serif;color:#f0c977;margin:26px 0 6px}
h3{font:600 14px Inter,sans-serif;color:#f3e9d8;margin:16px 0 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--size) * 2 + 28px),1fr));gap:10px}
.grid.one{grid-template-columns:repeat(auto-fill,minmax(calc(var(--size) + 20px),1fr))}.grid.three{grid-template-columns:repeat(auto-fill,minmax(calc(var(--size) * 3 + 36px),1fr))}
.card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}
.card.kept{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset}
.pics{display:flex;gap:6px}
.pic{flex:1;height:var(--size);display:flex;align-items:center;justify-content:center;border-radius:6px;background:var(--tileimg),var(--tile);position:relative}
.pic img{max-width:94%;max-height:94%}
.pic span{position:absolute;left:4px;top:3px;font-size:10px;color:rgba(255,255,255,.85);text-shadow:0 1px 2px #000}
.name{font-weight:600;color:#f3e9d8}.sub{font-size:12px;color:var(--muted)}
.keep{display:flex;gap:6px;align-items:center;font-size:12px;color:#cdbfa9}
.btn{min-height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--gold);background:rgba(212,166,74,.16);color:#f0c977;font:600 13px Inter,sans-serif;cursor:pointer}
p.note{color:var(--muted);max-width:900px}
</style></head><body>
<header>
  <div class="row" style="justify-content:space-between"><h1>Coloured map icons</h1>
    <div class="row"><span id="keptN" style="color:#f0c977"></span><button class="btn" id="copy">Copy my picks</button><button class="chip" id="clear">Clear picks</button></div></div>
  <div class="row"><span class="lab">Style</span><span id="styles" class="row"></span></div>
  <div class="row"><span class="lab">View</span><span id="views" class="row"></span>
    <span class="lab" style="margin-left:12px">Ground</span><span id="grounds" class="row"></span>
    <label style="margin-left:12px">Size <input type="range" id="size" min="80" max="260" value="130"></label>
    <label><input type="checkbox" id="onlyKept"> Only my picks</label></div>
</header>
<main id="out"></main>
<script>
const GEN = """ + json.dumps(gen) + """;
const READY = """ + json.dumps(ready) + """;
const STYLE_NAMES = {kenney: 'Kenney models', kenneyline: 'Kenney models, outlined', realistic: 'Realistic (samples)', painted: 'Painted', toon: 'Toon (outlined)', flat: 'Flat low-poly', ink: 'Ink on parchment'};
const GROUNDS = {Grass: '#6f8f5f', Parchment: '#e6d3a8', Stone: '#8d877c', Dirt: '#9c7f55', Dark: '#2a231d', White: '#ffffff'};
let st = {style: 'kenney', view: 'all'};
let kept = new Set(); try { kept = new Set(JSON.parse(localStorage.getItem('mapicons-kept') || '[]')); } catch (e) {}
const save = () => { try { localStorage.setItem('mapicons-kept', JSON.stringify([...kept])); } catch (e) {} };
const $ = (id) => document.getElementById(id);
function chips(el, opts, key) {
  el.innerHTML = '';
  for (const [v, label] of opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label;
    b.setAttribute('aria-pressed', String(st[key] === v)); b.onclick = () => { st[key] = v; draw(); }; el.appendChild(b); }
}
function keepBox(id, card) {
  const l = document.createElement('label'); l.className = 'keep'; l.innerHTML = '<input type="checkbox"> Keep';
  const cb = l.querySelector('input'); cb.checked = kept.has(id); card.classList.toggle('kept', cb.checked);
  cb.onchange = () => { cb.checked ? kept.add(id) : kept.delete(id); card.classList.toggle('kept', cb.checked); save(); count(); };
  return l;
}
function pic(src, label) { const d = document.createElement('div'); d.className = 'pic'; d.innerHTML = '<img loading="lazy" alt=""><span></span>'; d.querySelector('img').src = src; d.querySelector('span').textContent = label || ''; return d; }
function count() { $('keptN').textContent = kept.size ? kept.size + ' picked' : ''; }
function draw() {
  chips($('styles'), [['all', 'All styles'], ...Object.entries(STYLE_NAMES), ['ready', 'Ready-made (Kenney)']], 'style');
  chips($('views'), [['all', 'All three views'], ['top', 'Straight from above'], ['steep', 'From above, tilted'], ['angle', 'At an angle']], 'view');
  const only = $('onlyKept').checked, out = $('out'); out.innerHTML = '';
  if (st.style !== 'ready') {
    const h = document.createElement('h2'); h.textContent = 'Generated: ' + (st.style === 'all' ? 'every style' : STYLE_NAMES[st.style]); out.appendChild(h);
    const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Each one is drawn three ways: straight from above, from above but tilted (shows a little of the front), and at an angle. Kenney models: CC0 3D kits by Kenney, houses put together from the Fantasy Town Kit pieces, roof colours repainted.'; out.appendChild(p);
    const groups = [...new Set(GEN.map((g) => g.group))];
    for (const grp of groups) {
      const items = GEN.filter((g) => g.group === grp && (st.style === 'all' || g.style === st.style)).filter((g) => !only || kept.has(id(g)));
      if (!items.length) continue;
      const h3 = document.createElement('h2'); h3.textContent = grp; out.appendChild(h3);
      const grid = document.createElement('div'); grid.className = 'grid' + (st.view === 'all' ? ' three' : ' one'); out.appendChild(grid);
      for (const g of items) {
        const c = document.createElement('div'); c.className = 'card';
        const pics = document.createElement('div'); pics.className = 'pics';
        for (const [v, label] of [['top', 'above'], ['steep', 'tilted'], ['angle', 'angle']])
          if ((st.view === 'all' || st.view === v) && g.files[v]) pics.appendChild(pic(g.files[v], st.view === 'all' ? label : ''));
        c.appendChild(pics);
        const n = document.createElement('div'); n.className = 'name'; n.textContent = g.name + ' ' + g.variant; c.appendChild(n);
        const s = document.createElement('div'); s.className = 'sub'; s.textContent = STYLE_NAMES[g.style] + (g.note ? ' · ' + g.note : ''); c.appendChild(s);
        c.appendChild(keepBox(id(g), c)); grid.appendChild(c);
      }
    }
  }
  if ((st.style === 'all' || st.style === 'ready') && (st.view === 'all' || st.view === 'angle')) {
    const h = document.createElement('h2'); h.textContent = 'Ready-made, coloured (Kenney, CC0)'; out.appendChild(h);
    const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Only at an angle: these packs have no top-down pictures of whole houses or trees.'; out.appendChild(p);
    for (const pack of [...new Set(READY.map((r) => r.pack))]) {
      const items = READY.filter((r) => r.pack === pack && (!only || kept.has(pack + ': ' + r.name))); if (!items.length) continue;
      const h3 = document.createElement('h3'); h3.textContent = pack + ' · ' + items.length; out.appendChild(h3);
      const grid = document.createElement('div'); grid.className = 'grid one'; out.appendChild(grid);
      for (const r of items) { const c = document.createElement('div'); c.className = 'card'; c.appendChild(pic(r.src));
        const n = document.createElement('div'); n.className = 'name'; n.textContent = r.name; c.appendChild(n);
        c.appendChild(keepBox(pack + ': ' + r.name, c)); grid.appendChild(c); }
    }
  }
}
const id = (g) => `${g.name} ${g.variant} · ${STYLE_NAMES[g.style]}`;
const gEl = $('grounds');
for (const [name, col] of Object.entries(GROUNDS)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = name;
  b.setAttribute('aria-pressed', String(name === 'Grass')); b.onclick = () => { document.documentElement.style.setProperty('--tile', col);
  [...gEl.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; gEl.appendChild(b); }
$('size').oninput = (e) => document.documentElement.style.setProperty('--size', e.target.value + 'px');
$('onlyKept').onchange = draw;
$('copy').onclick = async () => { const t = [...kept].sort().join('\\n'); try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copied ' + kept.size; } catch (e) { prompt('Copy this list:', t); } };
$('clear').onclick = () => { if (confirm('Clear all picks?')) { kept.clear(); save(); count(); draw(); } };
count(); draw();
</script></body></html>"""
open(os.path.join(D, "coloured.html"), "w", encoding="utf8").write(page)
print(len(gen), "generated cards,", len(ready), "ready-made")
