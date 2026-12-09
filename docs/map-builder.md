# Map builder — state and next steps (2026-12-02)

**This is the task to continue** (user, 2026-11-29 and again 2026-11-30: "document everything and put this work
as the point to continue, along with our choices, progress so far").
Start by opening the demo (`reference/map-symbols/builder/index.html`, double-click; if missing, run
`node scripts/mapicons/sprites.mjs`) and asking the user the open questions in §7.

## 0. Where we stopped (2026-12-09)

**2026-12-09 (user: "do the painted mountains, more pieces; also can we add layers?"):**
- **Layers:** `map.layers` = [{id, name, show, lock}] bottom to top; each item's `L` = its layer (missing in older maps =
  its kind). Old maps (no `layers`) get one layer per kind (Hills and mountains, Ground details, Props, Buildings and
  trees), so they draw exactly as before (checked pixel for pixel). Drawing order: layer, then kind, then `z`. New things
  go on `placeOn`: "auto" (their kind's layer, the old behaviour) or a picked layer. Panel `layersPanel()`; helpers
  `addLayer`, `moveLayer`, `deleteLayer` (its things move down), `moveSelTo`, `vis`/`lk` (every show/lock check).
  Undo covers layers; save format **v3**. Path edge things keep their layer when the path is redrawn (`p.L`).
- **Kinds** (`item.layer`, unchanged meaning) gain `land` (below `ground`): hills and mountains never block spacing, so
  trees and roads can sit on them.
- **Big pictures:** an object may set `ppu` (pixels per unit, normally 140); `renderSprite` sizes the shadow camera from
  the object. `assets.js` keeps w/h/ax/ay in builder units and adds `k` (picture pixels per builder pixel); the builder
  draws with explicit w/h and scales hit-testing by `k`. A picture that loads late refreshes the cached whole-map picture.
- **Painted land** (`LAND_OBJECTS` in gen.js): a height field (seeded value noise, peaks, ridges), coloured by height and
  steepness, its foot fading out so it sits on any ground: mountain (snowy, rocky, green, desert), range (+ desert),
  hill (grassy, dry, sandy), rocky outcrop, cliff (line piece, 20 ft). The ready maps' `mountain()` block now places
  painted peaks (a range where the area is long, outcrops where it's small) over the rocky ground.
- **More pieces** (`PIECES` in gen.js): Dungeon (dungeon wall, cave wall, pillar ×2, stairs ×2, rubble, portcullis,
  iron door, trapdoor, sarcophagus, altar ×2), Furniture (bar counter, fireplace, kitchen stove, wardrobe, rug ×3),
  Water (pier, sailing ship ×3, `ppu` 90), Animals (horse ×3, horse and cart ×2), Props (baskets of goods, banner ×3).
  Path style "Rocky ledge"; edge things Cliffs, Cave walls, Pier planks, Banners. 84 items now.
- `node scripts/mapicons/preview.mjs <objects> [--versions=… --scale=1]` renders a quick look without touching the
  catalogue. Browser check: `node scripts/qa-maplayers.mjs` (old maps look the same, layers, all 30 ready maps,
  pictures in `test-results/maplayers/`; `--baseline` saves old-format maps before a change).
- Size: `public/map-builder/` went from 7.5 to ~19 MB (mountain, range and hill pictures ~70 KB each, 8 turns); only
  the pictures a map uses are fetched.

## 0a. Before that (2026-12-02)

**In the app since 2026-12-02 (beta).** The user's answers that day: move it to the app, commit and push, mark it
beta; the section is called **Workshop**; next missing pieces: **painted mountains**; fog / map notes / encounter
monsters wait **until the live board** (maps in sessions).

How it's wired:
- Main menu **Workshop** with a Beta tag (`MainMenu.tsx` `BETA`), page `components/Workshop.tsx` (`Workshop` = list,
  `MapEditor` = the builder full screen in an iframe), data `src/maps.ts`, App views `workshop` / `map`.
- The builder page runs from `public/map-builder/index.html?embed=1` (copied with its pictures, `assets.js` and
  `fonts.css` by `node scripts/mapicons/sprites.mjs --app`; a full sprite run copies it too). **Edit
  `scripts/mapicons/builder.html`, then run `--app`**; never edit the copy.
- Embedded mode (`EMBED` in builder.html): no localStorage, its own New map button and N are hidden, "‹ Workshop"
  + Beta at the top left, save status bottom right. postMessage protocol (comment above `startEmbedded`):
  page → app `ready`, `save {data, thumb?, terrain?: Blob}`, `back`, `flushed`; app → page `open {data?, terrain?}`,
  `saved`, `error`, `flush`. Saves 1.2 s after a change; the ground picture is sent only when it changed
  (`terrainDirty`); a 480×300 preview at most every 15 s and when leaving. The app runs saves one after another;
  a new map's row is made on its first save (backing out of the New map choices leaves nothing).
- Storage: table `maps` (owner only, ≤ 200 a account, `data` = the builder's `serialise(false)`, `thumb`, `terrain`
  = path in the private bucket `maps`, `<user id>/<map id>.webp|jpg`); audit log on insert/delete only. The insert
  cap uses `my_map_count()` (a policy counting maps inside a maps policy fails with "infinite recursion").
- Checked 2026-12-02 in headless Chrome with the test account (`scripts/qa-workshop.mjs`: new map from a ready map,
  paint, rename, back, reopen with items and ground, delete, picture removed from the bucket;
  `scripts/qa-workshop-views.mjs`: Dark skin, phone list). Not tested: Safari/Firefox (Safari saves the ground as
  JPEG), building on phones (the list shows a tip to use a computer).

**2026-12-03 (feedback round, Workshop):**
- Ground the user paints over a path covers it. `cover` (half the ground's detail) records how much of the paths is
  painted over (stamp ∩ the uncut paths, `pathsRaw`), and `drawPaths` cuts it out of the paths. A new path clears
  its footprint (`uncover`). It is saved as `data.cover` (PNG data URL) and restored by undo (`snapshot(t, c)`).
  Only the user's painting (`asUser`) covers; ready-map generators don't.
- Brush sample: while a Ground / Scatter / Erase slider (or the mix shares, or `[ ]`) moves, the middle of the view
  shows the brush for 1.5 s (`peekBrush`, `drawPeek`). Scatter shows a full brush of the mix in grey
  (`scatterSample`, the same `scatterInto` as real scattering). "How thick" became "Density".
- The ⋯ menu on map cards was clipped by the card's `overflow: hidden`.
- After the Chrome QA run (user's picks): "Fill the whole map" respects the Lock; locked layers say so when fill,
  paint, select or erase meets them (`lockedNote`, at most every 2.5 s); Duplicate puts the copies just right of the
  selection (`besideOffset`; left at the map's edge); Esc finishes a line or path instead of dropping it; the builder
  sends `dirty` on a change so the app asks before a reload or close until the save is handed over. Not changed (the
  user couldn't reproduce or decided): Shift + scroll (turns only for them), the right panel overflow, the Feedback
  button over the Layers, speed on large maps (later). Check: `node scripts/qa-workshop-fixes.mjs`.
- `sprites.mjs --app` now empties `public/map-builder/` instead of deleting it: Windows refuses to delete a folder
  that some program has open.

Before that, the demo page was the product. Last rounds of work, all tested in
headless Chrome without errors and reported to the user:

1. **2026-11-29** — painted sprite set (58 items, 111 versions, 8 turns), first demo page (paint, place, scatter,
   line, erase, ruler, select, layers, undo, autosave, file, export, 6 generators).
2. **2026-11-30 a** (user's notes) — Generate button removed; **New map** = blank or a gallery of ready maps; grid
   only while editing; **path builder** (bands, soft edges, things along the edges); resize selected items;
   **scatter mix** with share bars and versions.
3. **2026-11-30 b** — **ready maps in three sizes** (Small / Medium / Large, 10 scenes each), big maps up to
   3,000 ft (adaptive ground detail, culling, export cap, rocky ground + forest floor).
4. **2026-11-30 c** (user's notes) — shortcuts work in any keyboard layout (the user types with a Greek layout),
   each tool shows its key, more shortcuts (N, F1, Ctrl+S/O/E); **big-map speed** (cached whole-map picture when
   zoomed out); **grid size is a bar**; zoom out until any map fits; **scroll on selected items = size,
   Shift+scroll = turn**.
5. **2026-11-30 d** (user's notes) — Ctrl+S was saving the web page when the focus was in a text box: Ctrl+S/O/E
   now caught first; **Alt+scroll = size** (selection, or the item about to be placed). Ctrl+N was asked for but
   browsers never hand it to a page; told the user, N does it.

**Waiting on the user:** their verdict on rounds 3–5 and the open questions in §7. Known weak spots they were told
about: mountains on large maps are rocky ground + snow + boulders (no painted mountain picture yet — the next
thing for big maps); ground looks softer when zoomed far in on large maps (lower ground detail); the Large gallery
tab takes several seconds to draw its 10 previews; only Chrome was tested.

## 1. What the user asked for (their decisions, in order)

- CHECKLIST "Later": **Map builder** (draw or put together battle maps) and a **Live playable board**
  (the map shared in a session, tokens for characters and monsters moved live). The board is a separate,
  later task; maps must be usable in sessions.
- Questions answered on 2026-11-29:
  - How to build: **paint on a grid + upload a picture (line a grid up on it) + ready rooms (templates)**.
    Also **world maps**, not only encounters: terrain generators from presets, brushes with terrain,
    mountains etc.
  - Grid: **a gridless option** and **an adjustable grid scale**.
  - Where maps live: **in the account, in a new section** (the user asked us to find the name; working name
    "Workshop"), a place where ideas will be tracked in the future too; maps can be **used in sessions**.
    Only the map's own notes belong to the map (not session notes).
  - First version extras: **fog / hidden areas**, **notes on the map** (DM-only), **monsters placed from
    encounters**. (Building on phones was *not* picked: computer first, phones view/play.)
  - World maps: **a parchment backdrop you paint with a brush and a material** (grass, water, mountain…).
  - World and battle maps are **separate** (not linked).
  - Generator presets: **Continent, Islands/archipelago, Region/kingdom, Wilderness for battles**; assets:
    **houses in different styles, different kinds of trees**; picking one item (tree, house) must also be
    able to **scatter it randomly over a selectable area, with gradients** (thick → thin).
- Symbols: the user looked at public-domain *ink* map symbols (K.M. Alexander, Kenney Cartography,
  OpenClipart) and said **"not what I was looking for"**: they want **top-down icons, in colour, in different
  styles, both at an angle and from above; generate them if we can't find them**.
- Generated styles were tried (painted, toon, flat low-poly, ink on parchment, realistic samples, Kenney's 3D
  kits rendered by us). The user: realistic "lacks character compared to Kenney"; Kenney models were tried;
  then **"let's keep painted for now and not get stuck in this"**.
- Then: **items must rotate**; since there will be many styles, **complete one style (painted) with everything
  we want first, then the others**; **generate scenes**; **a demo map builder page**; **think of quality of life:
  what the user will be doing and how to make it quicker**.
- 2026-11-30, after trying the demo (the user asked "so it's not AI?": the ✦ on Generate looked like AI; it's rules +
  a random seed; an AI "describe your map" step could come later, see §6):
  - **The grid is not chosen when creating a map.** It's turned on/off while editing, and its size can be set.
  - **No Generate button.** Creating a map offers **start blank**, or **a gallery of ready maps** to pick and then
    change ("start from somewhere").
  - **A path builder:** draw a path, then select it later and change its make-up, e.g. **sand left and right,
    stone in the middle**.
  - **Change the size of the selected items** (one or many).
  - **Scatter mix:** see easily what's in the mix and set **each one's share with bars**, in a fold-out list, e.g.
    **20 % red houses, 10 % blue houses, 70 % trees** (so a mix entry can be one version of a thing).
  - **Bigger maps:** a whole session's map, e.g. **three villages, a central city, a mountain, a beach** — needs a
    bigger canvas. When creating a map, ready maps come in **three sizes: small (like the first ones), medium,
    large**, with **up to 10 unique, different scenes each** (inspiration searched online: battle-map lists such as
    Czepeku's, regional sandbox advice: a safe farmland start, villages a day apart, coast and river mouth).
  - After trying big maps: **`?` and shortcuts didn't work** (Greek keyboard layout), **big map laggy**, **grid size
    with a bar**, **couldn't zoom out all the way**, **shortcuts for all the tools**, **scroll with an item selected =
    bigger/smaller**, **Shift = turn it**.
  - Then: **Ctrl+S saved the browser page** (fix it), **Ctrl+N for a new map** (impossible in a browser tab: Chrome,
    Edge, Firefox reserve it), **Alt+scroll to change the size of the selected item**.

## 2. What exists

| What | Where | In git? |
|---|---|---|
| Mockup canvas (6 screens: Workshop, New map, World editor, Scatter, Battle editor, Upload + grid) | https://claude.ai/artifact/WYm3C3DZRkmu221hY5RszZ | artifact |
| Icon generator (3D, three.js, all styles) | `scripts/mapicons/gen.js` (+ `real.js` realistic, `kenney.js` Kenney kits, `gen.html`) | yes |
| Gallery renderer (all styles × 3 views) | `scripts/mapicons/render.mjs` → `reference/map-symbols/_gen/out/` | script yes, output no |
| Gallery page | `scripts/mapicons/gallery.py` → `reference/map-symbols/coloured.html` | script yes |
| **Builder sprites** (painted, from above, 8 turns, true scale) | `scripts/mapicons/sprites.mjs` → `reference/map-symbols/builder/assets/`, `assets.js`, `assets-inline.js` | script yes, output no |
| **Demo builder page** | source `scripts/mapicons/builder.html`; runs from `reference/map-symbols/builder/index.html` (copied by `sprites.mjs`, or `node scripts/mapicons/sprites.mjs --page`) | source yes |
| Ink symbol gallery (public domain, rejected by the user) | `scripts/mapsym_freesvg.py`, `scripts/mapsym_index.py` → `reference/map-symbols/index.html` | scripts yes |
| Kenney pack downloader | `scripts/mapsym_kenney.py` → `reference/map-symbols/_dl/k/` | script yes |

`reference/map-symbols/` is git-ignored (downloads and renders, ~80 MB). Everything in it can be rebuilt:

```
# three.js for the generator (once): reference/map-symbols/_gen/vendor/three.module.js (r160) and
# vendor/jsm/loaders/GLTFLoader.js + vendor/jsm/utils/BufferGeometryUtils.js, from cdn.jsdelivr.net/npm/three@0.160.0
python -I scripts/mapsym_kenney.py medieval-rts fantasy-town-kit nature-kit castle-kit sketch-town graveyard-kit   # only for the Kenney styles
node scripts/mapicons/sprites.mjs            # the builder's pictures + page (~5 min, 888 pictures)
node scripts/mapicons/render.mjs && python -I scripts/mapicons/gallery.py   # the style gallery (optional)
```

Rendering runs headless Chrome (puppeteer-core, `C:/Program Files/Google/Chrome/Application/chrome.exe`,
SwiftShader) against a tiny local server the scripts start themselves (`/` = `scripts/mapicons/`,
`/vendor/` = the three.js copy, `/k/` = Kenney kits).

## 3. Conventions (keep these)

- **Scale:** 1 generator unit = **10 ft**; 1 square = **5 ft**. Sprites are drawn at **PPU = 140 px per unit**
  (14 px per foot), so at zoom 1 a square is **70 px** (the export size too). Objects too big for that scale get
  `scale` on their definition (well 0.55, tent 0.7, bush 0.6, rock 0.6).
- **Turns:** `rot` in degrees **clockwise on screen**; each item is pre-drawn at 0, 45 … 315 with the **sun fixed**
  (shading light at (-7, 6, 3), a separate high light (-1.6, 10, 1.3) only casts the shadow), so shadows stay
  correct. The builder draws the nearest turn and rotates the remainder (≤ 22.5°) by hand.
- **Anchor:** each sprite records `ax, ay` = where the object's centre is in the picture (shadows make
  pictures lopsided). Items store `x, y` in **feet** = their centre.
- **Orientation:** buildings at 0° have their ridge north-south and the **door facing south** (+y on screen);
  line pieces (fences, walls, doors, hedges) run **along x** at 0°; `line` = their length in units.
- **Kinds** (`layer` on the definition and item): `land` (hills, mountains) < `ground` (flowers, grass, rugs) < `low`
  (props, fences, furniture) < `high` (buildings, trees, stone walls, stalls, lamp posts). The map's own **layers**
  (2026-12-09, §0) come first; inside a layer, kind, then `z` (insertion order, Page Up/Down).
- **Painted style:** `STYLES.painted` in gen.js (MeshStandard, canvas textures for thatch/tiles/slate/shingle/
  stone/planks/leaves, hemisphere + sun, `PCFSoftShadowMap`). Roof slopes read from above because the
  shading sun is low and from the left.
- Pictures are **WebP** (alpha). `assets-inline.js` holds them as data URLs (10 MB) because a page opened from
  a file may only read pixels (click tests, export) from pictures it holds itself. In the real app they'd be
  served files, loaded on demand.

## 4. The painted catalogue (58 items, 111 versions)

Defined in `sprites.mjs` `CATALOGUE` (versions = builder options), builders in `gen.js` (`OBJECTS` + `PROPS`).

- **Buildings:** cottage ×3, house ×3, town house ×3, round hut ×2, longhouse ×2, manor ×3, inn ×2, barn ×2,
  church ×2, watchtower ×2, castle keep, windmill (sails lie flat over the roof from above), tent ×3, well.
- **Trees:** oak ×3 (incl. autumn), pine ×3, birch ×2, willow, dead tree ×2, palm ×2.
- **Nature:** bush ×2, rocks ×3, fallen log ×2, stump ×2, flowers ×4, tall grass ×2, reeds ×2, haystack.
- **Props:** barrel ×2, crate ×2, crate stack ×2, sacks ×2, chest, cart ×2, market stall ×4, campfire, brazier,
  cauldron, statue, gravestone ×3, grave with cross ×2, signpost, lamp post, rowboat, wooden bridge (20 ft).
- **Furniture:** table ×2, round table, chair ×2, bench, bed ×3, bookshelf ×2.
- **Fences and walls (line pieces):** wooden fence 8 ft ×2, picket fence 8 ft, low stone wall 10 ft ×2,
  hedge 10 ft ×2, stone wall 5 ft ×2, wooden wall 5 ft, door 5 ft.
- `NATURAL` set: these get a random turn, size (85–115 %) and version per placement by default.

## 5. The demo builder (`scripts/mapicons/builder.html`)

One page, no build step, no network. Hero-skin colours. Desktop only for now.

- **Tools** (rail, keys): Select V · Place P · Ground B · Path W · Scatter S · Line L · Erase X · Ruler M · Move view H.
  Each tool button shows its key. **Shortcuts go by the key's place on the keyboard** (`keyOf(e)` uses `e.code`), so
  they work with a Greek layout too (the user reported `?` and shortcuts not working, 2026-11-30). Also: N new map,
  `?`/F1 shortcut sheet, Ctrl+S save file, Ctrl+O open, Ctrl+E export picture.
- **Scroll:** with items selected, scroll = bigger / smaller, Shift+scroll = turn (15°; Windows browsers report
  Shift+wheel as sideways, so `deltaX` counts too); one undo step per burst. Otherwise scroll zooms; Ctrl+scroll
  always zooms. In Place, Shift+scroll turns the item to place. Alt+scroll also resizes the selection; with nothing selected in
  Place it sets the size of the item to place (`ghostS`). Ctrl+S / Ctrl+O / Ctrl+E are caught before any other check,
  so they work with the focus in a text box too. **Ctrl+N can't be used:** Chrome, Edge and Firefox keep it for a new
  window and never pass it to the page (N alone opens New map). Zoom goes down to half of "fit", so any map fits.
- **Grid size** is a bar in the top bar (1, 2.5, 5, 10, 15, 20, 25, 30, 50, 100 ft a square).
- **Speed on big maps:** drawing order is cached (re-sorted only when items are added/removed/reordered); when
  zoomed out on a map with 400+ items the whole map is drawn once into a picture (`cachedMap`, ≤ 8192 px) and reused
  for hovering/panning, redrawn only after a change (`touched()` bumps `contentVer`) or a zoom change (kept while the
  wheel is still turning). Zoomed in, items are drawn live but only those on screen. Measured on the great forest
  (7,562 items): ~0.1 ms a frame zoomed out, ~13 ms zoomed in, one-off redraws 40–340 ms.
- **Ground:** 10 seamless painted grounds made in the page (grass, meadow, dirt, sand, flagstones, cobbles, wood
  floor, water, shallow water, snow, rocky ground, forest floor); soft round brush (size, soft edge), **Shift+drag =
  hard rectangle** (rooms, yards; snaps to squares), "fill the whole map", keys 1–0 for the first ten. Ground canvas:
  7 px per foot on battle maps, less on big ones (see Big maps).
- **Place:** ghost follows the pointer; snap to 2.5 ft (Alt = free); **Natural variety**; Shift+drag places a
  row; **R/Q** turn 45° (Shift 15°), Shift+scroll turns, **Alt+scroll sizes it**; **T** another version; version
  picker; **Recent** row;
  search + group chips; **Alt+click** an item on the map = pick it to place more (eyedropper).
- **Scatter:** brush paints a **mix** (click tiles to add/remove; presets Forest, Pine wood, Rocky, Meadow,
  Swamp, Graves), density, no pile-ups (spacing by footprint, per layer).
- **Line:** click points, double-click/Enter finishes, Esc cancels; pieces follow the line, stretched slightly to
  meet; with Snap the points sit on grid corners (walls).
- **Erase:** brush removes items (respects hidden/locked layers).
- **Select:** click (pixel-accurate, not on shadows), Shift adds, box-select on empty ground, drag moves (snaps),
  **gold handle** turns (15° steps, Alt free), arrows nudge 1 ft (Shift 5), Ctrl+D duplicate, Ctrl+C/V paste at
  the pointer, Ctrl+A all unlocked, Delete, Page Up/Down order; right panel: name, versions, turn and size
  sliders, buttons for all of these.
- **Layers** panel: show/hide and lock for buildings & trees / props / ground details / painted ground.
- **Map size** in squares (feet shown), grid on/off (G), snap on/off, zoom at the pointer (scroll), pan
  (Space+drag, right or middle drag), Fit (F).
- **Ruler:** straight feet + squares of movement (5e: diagonals count 5 ft).
- **New map…** (opens by itself on the first visit): **start blank** (width and height in feet up to 3,000, base
  ground) or pick a **ready map** from a gallery of live previews in three tabs (each card: "↻ Another" layout):
  - **Small** (one fight, 130–220 ft): forest clearing, village crossroads, roadside camp, graveyard, river crossing,
    tavern interior, farmstead, market square, witch's swamp hut, lakeside fishing dock.
  - **Medium** (a place to explore, 420–620 ft): walled town (wall, 4 gates, 8 towers, church, market), mill by the
    river, hilltop monastery, ruined keep in the woods, fishing village on the coast (piers, lighthouse), caravan
    crossroads, logging camp, snowy mountain pass, desert oasis, bandit hideout (palisade between rocky hills).
  - **Large** (a session's land, 2,000–2,400 ft, 1,300–7,600 items): the valley (walled city on a river, 3 villages,
    mountains north, sea south — the user's example), island chain, the great forest, mountain frontier, river delta
    and marshes, farmland and market town, desert trade road, the frozen north, lake country, border war.
  Made by rules + a random seed (`SCENES` in builder.html; building blocks `town`, `sea`, `lake`, `mountain`,
  `fields`, `spread`, `around`, `wallRing`, `road`, `place` with a spacing grid so nothing overlaps or sits on a
  road). Their roads and rivers are **paths** you can edit. Creating a new map can be undone.
- **Big maps:** the ground canvas adapts (`TPX` = ground pixels per foot: 7 on battle maps, ≤ 4096 px a side, so
  ~1.7 px/ft at 2,400 ft; textures keep their size in feet via `pat()`); only items on screen are drawn; grid lines
  too dense to see are skipped; undo keeps at most ~120 Mpx of ground copies; export shrinks to ≤ 8192 px a side.
  New grounds: rocky ground, forest floor (12 grounds; keys 1–0 for the first ten).
- **Grid:** top bar, on/off (G) and a **bar for feet per square** (`GRID_STEPS`, default 5); snapping follows it
  (items to half squares, line and rectangle corners to squares); ruler counts squares of that size. Not asked when
  creating.
- **Path tool (W):** click points or drag freely; double-click/Enter finishes. A path is data (`map.paths`), drawn
  again whenever it changes: **bands from the outside in** (each: ground + width in feet; e.g. sand 18 ft, cobbles
  11 ft in the middle), **soft edges**, ready styles (dirt track, country road, cobbled road, flagstone path, sand
  path, stream, river, snowy trail; "Make it a…" restyles a selected path), and **things along the edges** (fence,
  picket, hedge, low wall, lamp posts, oaks, pines, bushes, rocks, reeds; both sides / left / right; every N ft for
  single things) — made again when the path changes. Select a path (click it) to edit; drag its gold points;
  double-click it to add a point; Alt+click a point removes it; Delete removes the path. Paths lie on the painted
  ground, under all items. Soft edges use canvas `filter: blur`, which older Safari lacks (edges are then hard).
- **Scatter mix:** a fold-out list "In the mix · N things": each entry has a picture, a **share bar** (percent of the
  mix shown live), a **version** choice (Any, or one: e.g. "red tiles" cottages), "+" to add another version of
  the same thing, × to take it out; ready mixes (Forest, Pine wood, Rocky, Meadow, Swamp, Hamlet); buildings
  scattered get quarter turns only.
- **Size of selected items:** the right panel's Size slider works on one or many (all take that size), Smaller /
  Bigger buttons, and `[` `]` with items selected (×1.1).
- **Undo/redo** for everything incl. painting and paths (60 steps; terrain kept as canvas copies), **autosave** to
  localStorage (`mapbuilder-demo`, format v2: w, h, grid, items, paths, terrain picture), **File…** save/open `.json`, **Export picture** PNG at 70 px a square
  (with the grid if shown), **?** shortcut sheet, hint bar per tool, toasts.

Tested 2026-11-30 in headless Chrome: Ctrl+S with the focus in the map name box (Greek key "σ") saves the map file
and stops the browser's save; Alt+scroll resizes a selection and the item to place; simulated Greek keys switch
tools and open the sheet; zoom-out reaches half of fit on a 2,200 ft map. Before that: all 30 ready maps built without errors (large ones 0.03–1.2 s), gallery
tabs, the valley zoomed in. Earlier the same day (New map gallery, ready village, selecting a road and restyling it to
cobbles with sand edges + lamp posts, a freehand stream, grid 10 ft, scatter mix panel, resizing a selection,
undo): no errors. Earlier (2026-11-29) place, paint, rectangle, scatter, line, rotate, export. Not tested:
Firefox/Safari, touch.

## 6. Known gaps / ideas not done

- Done 2026-12-09: dungeon kit, interiors, pier and ships, horses and carts, baskets, banners. Still missing: hanging
  signs (a line from above), market goods beyond baskets, more animals.
- Roofs that lift off to show the inside of a building (needs interiors per house).
- Fog / hidden areas, DM notes pinned on the map, monsters placed from an encounter (the user's first-version
  extras), upload a picture + line up the grid. (Grid on/off and grid size: done.)
- ~~Painted mountains~~ (done 2026-12-09); coastlines as paths still not done. Faster Large gallery previews (draw them one at a time after the tab shows, or keep small
  pictures). Touch: pinch zoom / two-finger turn instead of the wheel.
- World maps: parchment backdrop + material brushes + generator presets + symbol scatter (mockup screens 3–4;
  the ink symbol sets in `reference/map-symbols/_dl/` are CC0 and could serve the world map).
- Other styles (toon, flat, ink, realistic, Kenney models) exist in the generator but are not in the builder.
- In the app: the "Workshop" section, a Supabase `maps` table (owner, kind, name, data JSON, thumbnail; terrain
  as a picture in storage), opening a map in a session (leads into the live board). Give the user SQL to run.
- Phone: viewing and playing, not building (user's choice).
- An AI "describe your map" step (the user asked whether Generate was AI): the AI would answer with a layout from
  our items (paths, ground, placements) that the builder draws; it needs a server function (no API key in the page)
  and costs a little per request. Not decided.

## 7. Open questions for the user (ask before building more)

Answered 2026-12-02: into the app (done, beta), name **Workshop**, next pieces **painted mountains**, fog / notes /
encounter monsters **later, with the live board**. Still open: their verdict on the 2026-11-30 rounds.

1. Feedback on the 2026-11-30 rounds (ready maps in 3 sizes, big-map speed, shortcuts, scroll/Alt+scroll sizing).
   Which missing things matter most next (painted mountains? dungeon pieces? interiors? ships?).
2. Next: move the builder into the app (Workshop section + saved maps), or make the world-map demo first?
3. The section name: "Workshop", or something else (e.g. "Atlas", "The Forge")?
4. Fog, notes and encounter monsters: in the first app version, as they said earlier — confirm the order.

## 8. Licences

Generated pictures are ours. Kenney kits: CC0 (credit optional). K.M. Alexander brush sets: CC0. OpenClipart:
public domain. three.js: MIT (only used by the scripts). Pixel-art top-down packs on OpenGameArt were found but
not used.
