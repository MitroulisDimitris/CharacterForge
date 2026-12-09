// Renders the map builder's catalogue (painted style, straight from above, 8 turns each, true scale) into
// reference/map-symbols/builder/assets/<id>-<n>/<deg>.webp plus assets.js (window.ASSETS, read by builder.html).
// node scripts/mapicons/sprites.mjs            (needs reference/map-symbols/_gen/vendor/three.module.js)
// node scripts/mapicons/sprites.mjs oak barrel (only these; assets.js then keeps the rest as it was)
// node scripts/mapicons/sprites.mjs --page    (only copy the page scripts/mapicons/builder.html → builder/index.html)
// node scripts/mapicons/sprites.mjs --app     (only copy the page + pictures into the app: public/map-builder/)
import http from "http";
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const HERE = path.join(ROOT, "scripts/mapicons");
const VENDOR = path.join(ROOT, "reference/map-symbols/_gen/vendor");
const KENNEY = path.join(ROOT, "reference/map-symbols/_dl/k");
const OUT = path.join(ROOT, "reference/map-symbols/builder/assets");
const ROTS = [0, 45, 90, 135, 180, 225, 270, 315];

// id: [object, label for each version (its options)]. `natural`: the builder gives each placement a random turn and size.
const CATALOGUE = {
  Buildings: {
    cottage: [{ roof: "thatch", wall: "plaster", label: "thatch" }, { roof: "tiles", wall: "plaster", label: "red tiles" }, { roof: "thatch", wall: "stone", label: "stone" }],
    house: [{ roof: "tiles", wall: "timber", label: "timber" }, { roof: "slate", wall: "stone", label: "stone" }, { roof: "shingle", wall: "wood", label: "wood" }],
    townhouse: [{ roof: "slate", wall: "plaster" }, { roof: "tiles", wall: "brick" }, { roof: "copper", wall: "stone" }],
    hut: [{ roof: "thatch" }, { roof: "shingle" }],
    longhouse: [{ roof: "thatch", wall: "wood" }, { roof: "shingle", wall: "wood" }],
    manor: [{ roof: "slate", wall: "stone" }, { roof: "tiles", wall: "plaster" }, { roof: "copper", wall: "brick" }],
    inn: [{ roof: "tiles", wall: "timber" }, { roof: "thatch", wall: "plaster" }],
    barn: [{ roof: "shingle", wall: "wood" }, { roof: "tiles", wall: "brick" }],
    church: [{ roof: "slate", wall: "stone" }, { roof: "tiles", wall: "plaster" }],
    watchtower: [{ roof: "tiles", wall: "stone" }, { roof: "slate", wall: "wood" }],
    keep: [{ wall: "stone" }],
    windmill: [{ roof: "shingle", wall: "plaster" }],
    tent: [{ cloth: 0xd9c9a3 }, { cloth: 0xa8442f }, { cloth: 0x4f6f8f }],
    well: [{}],
  },
  Trees: {
    oak: [{}, { leaf: 0x6a8f3a }, { leaf: 0xb7792f }], pine: [{}, { leaf: 0x3d6e4a }, { leaf: 0x264c35 }],
    birch: [{}, {}], willow: [{}], deadtree: [{}, {}], palm: [{}, {}],
  },
  Nature: { bush: [{}, {}], rock: [{}, {}, {}], log: [{}, {}], stump: [{}, {}], flowers: [{}, {}, {}, {}], grass: [{}, {}], reeds: [{}, {}], haystack: [{}] },
  Props: {
    barrel: [{}, {}], crate: [{}, {}], crates: [{}, {}], sacks: [{}, {}], chest: [{}], cart: [{}, {}], stall: [{}, {}, {}, {}],
    campfire: [{}], brazier: [{}], cauldron: [{}], statue: [{}], gravestone: [{}, {}, {}], gravestone2: [{}, {}],
    signpost: [{}], lamppost: [{}], boat: [{}], bridge: [{}], baskets: [{}, {}],
    banner: [{ color: 0x7a2a2a, label: "red" }, { color: 0x2f4f7a, label: "blue" }, { color: 0x3f6a3a, label: "green" }],
  },
  Furniture: {
    table: [{}, {}], roundtable: [{}], chair: [{}, {}], bench: [{}], bed: [{}, {}, {}], bookshelf: [{}, {}],
    bar: [{}], fireplace: [{}], stove: [{}], wardrobe: [{}],
    rug: [{ colors: ["#8a2f2f", "#5a1c1c", "#d9b36a"], label: "red" }, { colors: ["#2f4f7a", "#1c2f4a", "#d9c49a"], label: "blue" }, { colors: ["#4f6a3a", "#2f401f", "#e0c98a"], label: "green" }],
  },
  Dungeon: {
    dwall: [{}, {}], cavewall: [{}, {}], pillar: [{ label: "whole" }, { broken: true, label: "broken" }], stairs: [{ label: "stone" }, { wood: true, label: "wood" }],
    rubble: [{}, {}, {}], portcullis: [{}], irondoor: [{}], trapdoor: [{}], sarcophagus: [{}], altar: [{ label: "stone" }, { dark: true, label: "dark" }],
  },
  Water: { pier: [{}], ship: [{ label: "brown" }, { hull: 0x3a2a1c, sail: 0xd8ccb0, label: "dark" }, { sail: 0xa8442f, label: "red sails" }] },
  Animals: { horse: [{ coat: 0x7a4a2a, label: "bay" }, { coat: 0x2e2420, label: "black" }, { coat: 0xc9c2b6, label: "grey" }], horsecart: [{ label: "bay horse" }, { coat: 0xc9c2b6, label: "grey horse" }] },
  "Fences and walls": { fence: [{}, {}], picket: [{}], lowwall: [{}, {}], hedge: [{}, {}], wall: [{}, {}], woodwall: [{}], door: [{}] },
  Land: {
    mountain: [{ look: "snowy", label: "snowy" }, { look: "rocky", label: "rocky" }, { look: "green", label: "green" }, { look: "desert", label: "desert" }],
    range: [{ look: "snowy", label: "snowy" }, { look: "rocky", label: "rocky" }, { look: "green", label: "green" }, { look: "desert", label: "desert" }],
    hill: [{ look: "grass", label: "grassy" }, { look: "dry", label: "dry" }, { look: "desert", label: "sandy" }],
    crag: [{ look: "rocky", label: "grey" }, { look: "desert", label: "red" }],
    cliff: [{ look: "rocky", label: "grey" }, { look: "desert", label: "red" }],
  },
};
const NATURAL = new Set(["mountain", "range", "hill", "crag", "rubble", "oak", "pine", "birch", "willow", "deadtree", "palm", "bush", "rock", "log", "stump", "flowers", "grass", "reeds", "haystack", "sacks", "crates", "gravestone", "gravestone2"]);
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
// The builder page's source lives in the repo (scripts/mapicons/builder.html); the folder it runs from, next to its
// pictures, is git-ignored. Every run copies it there; --page only copies it.
const PAGE = () => fs.copyFileSync(path.join(HERE, "builder.html"), path.join(OUT, "..", "index.html"));
if (process.argv.includes("--page")) { fs.mkdirSync(path.join(OUT, ".."), { recursive: true }); PAGE(); console.log("page copied"); process.exit(0); }
// The app's copy (Workshop, beta): served files, so the page reads pictures by address (assets.js), not inlined.
const APP_DIR = path.join(ROOT, "public/map-builder");
// Empties a folder (on Windows a folder some program has open can't be removed, but its contents can).
const emptyDir = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (!e.isDirectory()) { fs.rmSync(p, { force: true }); continue; }
    emptyDir(p);
    try { fs.rmdirSync(p); } catch {}
  }
};
const APP = () => {
  fs.mkdirSync(APP_DIR, { recursive: true });
  emptyDir(APP_DIR);
  const page = fs.readFileSync(path.join(HERE, "builder.html"), "utf8").replace('<script src="assets-inline.js"></script>', '<script src="assets.js"></script>');
  if (!page.includes('<script src="assets.js">')) throw new Error("builder.html: the assets script tag changed");
  fs.writeFileSync(path.join(APP_DIR, "index.html"), page);
  fs.copyFileSync(path.join(OUT, "..", "assets.js"), path.join(APP_DIR, "assets.js"));
  fs.cpSync(OUT, path.join(APP_DIR, "assets"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "src/fonts.css"), path.join(APP_DIR, "fonts.css"));
};
if (process.argv.includes("--app")) { APP(); console.log("copied into public/map-builder"); process.exit(0); }

const types = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".glb": "model/gltf-binary" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const file = u.startsWith("/vendor/") ? path.join(VENDOR, u.slice(8)) : u.startsWith("/k/") ? path.join(KENNEY, u.slice(3)) : path.join(HERE, u === "/" ? "gen.html" : u.slice(1));
  if (![HERE, VENDOR, KENNEY].some((d) => file.startsWith(d))) return res.writeHead(403).end();
  fs.readFile(file, (e, data) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data)));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction("window.ready === true", { timeout: 20000 });
const objects = await page.evaluate(() => window.OBJECTS);

const jsPath = path.join(OUT, "..", "assets.js");
let assets = [];
if (only.length && fs.existsSync(jsPath)) assets = JSON.parse(fs.readFileSync(jsPath, "utf8").replace(/^window\.ASSETS = /, "").replace(/;\s*$/, ""));
let n = 0;
for (const [group, objs] of Object.entries(CATALOGUE)) {
  for (const [obj, versions] of Object.entries(objs)) {
    if (only.length && !only.includes(obj)) continue;
    const o = objects[obj];
    const entry = { id: obj, name: o.name, group, layer: o.layer ?? "high", line: o.line ?? null, natural: NATURAL.has(obj), versions: [] };
    for (let i = 0; i < versions.length; i++) {
      const { label, ...variant } = versions[i];
      const dir = path.join(OUT, `${obj}-${i + 1}`);
      fs.mkdirSync(dir, { recursive: true });
      const rots = [];
      for (const rot of ROTS) {
        const r = await page.evaluate((spec) => window.renderSprite(spec), { object: obj, variant, seed: 100 * i + obj.length * 7 + 3, rot });
        fs.writeFileSync(path.join(dir, `${rot}.webp`), Buffer.from(r.url.split(",")[1], "base64"));
        // sizes are kept in the builder's units (140 px a unit, 14 px a foot); a big picture drawn with fewer pixels
        // per unit (mountains) says so in k = its pixels per builder pixel
        const k = r.ppu / 140, u = (x) => +(x / k).toFixed(1);
        rots.push({ f: `assets/${obj}-${i + 1}/${rot}.webp`, w: u(r.w), h: u(r.h), ax: u(r.ax), ay: u(r.ay), ...(k !== 1 ? { k: +k.toFixed(4) } : {}) });
        n++;
      }
      entry.versions.push({ label: label ?? Object.values(variant).filter((x) => typeof x === "string").join(", "), rots });
    }
    assets = assets.filter((a) => a.id !== obj).concat(entry);
    process.stdout.write(`${obj} `);
  }
}
const order = Object.values(CATALOGUE).flatMap((g) => Object.keys(g));
assets.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
fs.writeFileSync(jsPath, "window.ASSETS = " + JSON.stringify(assets) + ";\n");
// The same with every picture inside (data URLs): a page opened straight from a file may only read pixels (for
// clicking on items and exporting a picture) from pictures it holds itself.
const inline = assets.map((a) => ({ ...a, versions: a.versions.map((v) => ({ ...v, rots: v.rots.map((r) => ({ ...r, f: "data:image/webp;base64," + fs.readFileSync(path.join(OUT, "..", r.f)).toString("base64") })) })) }));
fs.writeFileSync(path.join(OUT, "..", "assets-inline.js"), "window.ASSETS = " + JSON.stringify(inline) + ";\n");
PAGE();
if (!only.length) APP();
console.log(`\n${n} pictures, ${assets.length} items`);
await browser.close();
server.close();
