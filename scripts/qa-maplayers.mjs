// Map builder: layers and the new pieces (2026-12-09). Runs the demo page (reference/map-symbols/builder/index.html,
// copied from scripts/mapicons/builder.html by `node scripts/mapicons/sprites.mjs --page`) in headless Chrome.
//   node scripts/qa-maplayers.mjs --baseline   (before a change: saves maps in the old format + their pictures)
//   node scripts/qa-maplayers.mjs              (after: the old maps look the same; layers work; ready maps build)
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { pathToFileURL } from "url";

const ROOT = process.cwd();
const PAGE = pathToFileURL(path.join(ROOT, "reference/map-symbols/builder/index.html")).href;
const OUT = path.join(ROOT, "test-results/maplayers");
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.argv.includes("--baseline");
const SCENES = [["village", 7], ["walledtown", 3], ["tavern", 5]];

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--allow-file-access-from-files"] });
const p = await browser.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.setViewport({ width: 1400, height: 900 });
await p.goto(PAGE);
await p.waitForFunction(() => typeof buildScene === "function", { timeout: 20000 });
await new Promise((r) => setTimeout(r, 800));

/** The whole map as a picture (every sprite loaded first). */
const picture = () => p.evaluate(async () => {
  const srcs = [...new Set(map.items.map((i) => spriteFor(i).s.f))];
  await Promise.all(srcs.map((s) => { const i = img(s); return i.complete && i.naturalWidth ? 0 : i.decode().catch(() => 0); }));
  const W = map.w * 5 * PXFT, H = map.h * 5 * PXFT, sc = Math.min(1, 1600 / Math.max(W, H));
  const c = document.createElement("canvas"); c.width = Math.round(W * sc); c.height = Math.round(H * sc);
  drawMap(c.getContext("2d"), sc, { noGlow: true });
  return c.toDataURL("image/png");
});
const png = (url) => Buffer.from(url.split(",")[1], "base64");

try {
  if (BASE) {
    for (const [key, seed] of SCENES) {
      // (the picture is drawn from the saved map, ground picture included, as the check after the change does)
      const data = await p.evaluate(async (k, s) => { buildScene(k, s); const d = JSON.stringify(serialise(true)); loadData(JSON.parse(d)); await new Promise((r) => setTimeout(r, 600)); return d; }, key, seed);
      fs.writeFileSync(path.join(OUT, `old-${key}.json`), data);
      fs.writeFileSync(path.join(OUT, `old-${key}.png`), png(await picture()));
      console.log(`saved ${key}`);
    }
  } else {
    // 1. maps saved before layers open the same, and get the default layers
    for (const [key] of SCENES) {
      const file = path.join(OUT, `old-${key}.json`);
      if (!fs.existsSync(file)) { check(false, `${key}: no baseline (run with --baseline before the change)`); continue; }
      const info = await p.evaluate(async (t) => { loadData(JSON.parse(t)); await new Promise((r) => setTimeout(r, 600)); return { layers: map.layers?.map((l) => l.name), items: map.items.length }; }, fs.readFileSync(file, "utf8"));
      const now = await picture();
      fs.writeFileSync(path.join(OUT, `new-${key}.png`), png(now));
      const same = await p.evaluate(async (a, b) => {
        const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; });
        const [x, y] = await Promise.all([load(a), load(b)]);
        if (x.width !== y.width || x.height !== y.height) return -1;
        const c = document.createElement("canvas"); c.width = x.width; c.height = x.height; const g = c.getContext("2d");
        g.drawImage(x, 0, 0); const d1 = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(y, 0, 0); const d2 = g.getImageData(0, 0, c.width, c.height).data;
        let diff = 0; for (let i = 0; i < d1.length; i += 4) if (Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]) > 24) diff++;
        return diff / (d1.length / 4);
      }, "data:image/png;base64," + fs.readFileSync(path.join(OUT, `old-${key}.png`)).toString("base64"), now);
      check(same >= 0 && same < 0.002, `${key}: an old map (${info.items} items) looks the same with layers (${same < 0 ? "size differs" : (same * 100).toFixed(3) + "% of pixels differ"})`);
      check(JSON.stringify(info.layers) === JSON.stringify(["Hills and mountains", "Ground details", "Props", "Buildings and trees"]), `${key}: old map gets the default layers (${info.layers})`);
    }

    // 2. layers: a new layer on top draws over the others; hiding, locking, moving, deleting, undo, saving
    const r = await p.evaluate(() => {
      buildScene("village", 7);
      const out = {};
      const hut = makeItem("cottage", 60, 50); map.items.push(hut);
      const top = addLayer("On top");
      out.added = map.layers[map.layers.length - 1].name;
      placeOn = top.id;
      const crate = makeItem("crate", 60, 50); map.items.push(crate);
      out.crateLayer = crate.L; out.hutLayer = hut.L;
      const order = itemsSorted();
      out.crateAboveHut = order.indexOf(crate) > order.indexOf(hut);
      // move the new layer to the bottom: the crate goes under the cottage
      moveLayer(top.id, -99); const o2 = itemsSorted(); out.crateBelowAfterMove = o2.indexOf(crate) < o2.indexOf(hut);
      moveLayer(top.id, 99);
      // hide: not drawn, not hit; lock: not hit
      top.show = false; layersChanged(); out.hiddenHit = hit(60, 50)?.a; top.show = true; layersChanged();
      top.lock = true; layersChanged(); out.lockedHit = hit(60, 50)?.a; top.lock = false; layersChanged();
      // automatic: things go to their usual layer again
      placeOn = "auto"; const tree = makeItem("oak", 30, 30); out.autoTree = tree.L;
      const mtn = makeItem("mountain", 30, 30); out.autoMountain = mtn.L;
      // move the selected cottage to the new layer
      selection = new Set([hut.uid]); moveSelTo(top.id); out.hutMoved = hut.L;
      // save + load keep layers and where each item is
      const saved = JSON.parse(JSON.stringify(serialise(false)));
      out.savedV = saved.v; out.savedLayers = saved.layers.map((l) => l.name);
      loadData(saved); out.loadedLayers = map.layers.map((l) => l.name); out.loadedCrate = map.items.find((i) => i.a === "crate" && i.x === 60)?.L;
      // delete a layer: its things move down to the layer below; undo brings it back
      const n = map.items.length; const id = map.layers.find((l) => l.name === "On top").id;
      deleteLayer(id); out.afterDelete = map.layers.map((l) => l.name); out.itemsKept = map.items.length === n;
      out.crateNow = map.items.find((i) => i.a === "crate" && i.x === 60)?.L;
      undo(); out.afterUndo = map.layers.map((l) => l.name);
      // the gallery's previews don't change where new things go
      placeOn = map.layers[1].id; const keepTarget = placeOn; scenePreview("village", 3, document.createElement("canvas")); out.targetKept = placeOn === keepTarget;
      // a hidden or locked target layer refuses new things (with a note)
      const tl = layerById(placeOn); tl.show = false; out.hiddenBlocks = targetBlocked(); tl.show = true; tl.lock = true; out.lockedBlocks = targetBlocked(); tl.lock = false; out.openAllows = !targetBlocked();
      return out;
    });
    check(r.added === "On top" && r.crateLayer !== r.hutLayer, `a new layer is added on top and new things go on it (${r.crateLayer})`);
    check(r.crateAboveHut, "a thing on the top layer draws over a building");
    check(r.crateBelowAfterMove, "moving the layer down puts its things underneath");
    check(r.hiddenHit === "cottage" && r.lockedHit === "cottage", `a hidden or locked layer can't be clicked (clicks reach the cottage: ${r.hiddenHit}, ${r.lockedHit})`);
    check(r.autoTree === "high" && r.autoMountain === "land", `Automatic puts a tree on Buildings and trees, a mountain on Hills and mountains (${r.autoTree}, ${r.autoMountain})`);
    check(r.hutMoved === r.crateLayer, "Move to layer moves the selection");
    check(r.savedV === 3 && r.savedLayers.includes("On top") && JSON.stringify(r.loadedLayers) === JSON.stringify(r.savedLayers) && r.loadedCrate === r.crateLayer, `layers are saved and opened again (v${r.savedV}: ${r.loadedLayers})`);
    check(!r.afterDelete.includes("On top") && r.itemsKept && r.crateNow === "high", `deleting a layer keeps its things on the layer below (${r.crateNow})`);
    check(r.afterUndo.includes("On top"), "undo brings a deleted layer back");
    check(r.targetKept, "opening New map (its previews) keeps the layer picked for new things");
    check(r.hiddenBlocks && r.lockedBlocks && r.openAllows, "a hidden or locked layer picked for new things refuses them, with a note");
    // where new things go, without a drop-down (feedback 2026-12-10): usual layer → click a layer → "Usual layers" link
    const pick = await p.evaluate(async () => {
      buildScene("tavern", 5); started = true; placeOn = "auto"; setTool("place"); rightPanel();
      const line = () => document.querySelector(".lyr-target")?.textContent ?? "";
      const out = { noSelect: !document.querySelector(".lyr-target select"), auto: line() };
      document.querySelector('.lyr[data-id="ground"] input').focus();
      out.picked = line(); out.targetRow = document.querySelector(".lyr.target")?.dataset.id; out.rugOn = makeItem("oak", 10, 10).L;
      document.querySelector(".lyr-target .link").click();
      out.back = line(); out.oakBack = makeItem("oak", 10, 10).L; out.rows = document.querySelectorAll(".lyr.target").length;
      return out;
    });
    check(pick.noSelect && /usual layer/.test(pick.auto) && /Ground details/.test(pick.picked) && pick.targetRow === "ground" && pick.rugOn === "ground" && /usual layer/.test(pick.back) && pick.oakBack === "high" && pick.rows === 0,
      `no drop-down: usual layers, a click picks a layer, "Usual layers" goes back (${JSON.stringify(pick)})`);
    // clicking a big picture (drawn with fewer pixels: k < 1): its middle selects it, past its faded foot doesn't
    const big = await p.evaluate(async () => {
      buildScene("clearing", 2); map.items = []; const m = makeItem("mountain", 200, 150, { v: 1 }); map.items.push(m);
      const i = img(spriteFor(m).s.f); await i.decode().catch(() => 0); alphaCache.clear();
      const { s } = spriteFor(m); const footFt = (s.w / PXFT) / 2;
      return { mid: hit(200, 150)?.a ?? null, past: hit(200 + footFt * 0.98, 150 + footFt * 0.98)?.a ?? null, k: s.k };
    });
    check(big.k < 1 && big.mid === "mountain" && big.past === null, `a mountain is clicked in its middle, not past its foot (k ${big.k}: ${big.mid}, ${big.past})`);

    // 3. every ready map builds, and the land pieces are used on the big ones
    const built = await p.evaluate(() => Object.keys(SCENES).map((k) => { const t = performance.now(); try { buildScene(k, 11); return [k, map.items.length, Math.round(performance.now() - t), map.items.filter((i) => A[i.a].layer === "land").length]; } catch (e) { return [k, -1, e.message]; } }));
    const bad = built.filter((b) => b[1] < 0);
    check(!bad.length, `all ${built.length} ready maps build${bad.length ? ": " + bad.map((b) => b.join(" ")).join("; ") : ""}`);
    const withLand = built.filter((b) => b[3] > 0).map((b) => `${b[0]} ${b[3]}`);
    check(withLand.length >= 5, `painted mountains on the mountain maps (${withLand.join(", ")})`);
    console.log("   build times (ms):", built.map((b) => `${b[0]} ${b[2]}`).join(", "));

    // 4. pictures: the valley zoomed out, and the panel
    // (a blank map starts with the default layers again)
    const blank = await p.evaluate(() => { addLayer("Extra"); $("blankGo").click(); return map.layers.map((l) => l.name).join(","); });
    check(blank === "Hills and mountains,Ground details,Props,Buildings and trees", `a blank map starts with the default layers (${blank})`);
    for (const [key, seed, zoom, at] of [["valley", 4, 0, null], ["frontier", 11, 0, null], ["frontier", 11, 0.16, [0.3, 0.18]], ["desert", 11, 0, null]]) {
      await p.evaluate((k, sd, z, a) => { buildScene(k, sd); started = true; $("newMap").classList.remove("open"); fit(); panel(); if (z) { const r = cv.getBoundingClientRect(); view.z = z; view.x = r.width / 2 - a[0] * map.w * 5 * PXFT * z; view.y = r.height / 2 - a[1] * map.h * 5 * PXFT * z; dirty = true; } }, key, seed, zoom, at);
      await new Promise((r) => setTimeout(r, 3500));
      await p.screenshot({ path: path.join(OUT, `${key}${zoom ? "-zoom" : ""}.png`) });
    }
    // 5. the new pieces and a layer of our own, in Dark and Light (the Layers panel and the Dungeon group)
    for (const theme of ["dark", "light"]) {
      await p.goto(PAGE + (theme === "light" ? "?theme=light" : ""));
      await p.waitForFunction(() => typeof buildScene === "function");
      await p.evaluate(() => {
        buildScene("tavern", 5); started = true; $("newMap").classList.remove("open");
        addLayer("Rugs and clutter");
        for (const [a, x, y, o] of [["rug", 40, 40, { v: 0 }], ["rug", 80, 45, { v: 1, rot: 90 }], ["fireplace", 20, 12, {}], ["bar", 95, 70, {}], ["stairs", 115, 20, {}], ["pillar", 60, 25, {}], ["pillar", 60, 60, { v: 1 }], ["baskets", 30, 75, {}], ["sarcophagus", 100, 35, {}], ["horsecart", 15, 60, {}], ["banner", 120, 75, {}]]) map.items.push(makeItem(a, x, y, o));
        fit(); setTool("place");
      });
      await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Dungeon")?.click());
      await new Promise((r) => setTimeout(r, 2500));
      const small = await p.evaluate(() => [...document.querySelectorAll(".lyr input")].filter((i) => i.scrollWidth > i.clientWidth + 1).map((i) => i.value));
      check(small.length === 0, `${theme}: layer names fit (${small.join(", ") || "all"})`);
      await p.screenshot({ path: path.join(OUT, `panel-${theme}.png`) });
    }
  }
  check(errors.length === 0, `no page errors${errors.length ? ": " + errors.join(" | ") : ""}`);
} catch (e) {
  check(false, `stopped: ${e.message}`);
} finally {
  await browser.close();
  console.log(failed ? `\n${failed} failed` : "\nall passed");
  process.exit(failed ? 1 : 0);
}
