// Renders every map icon (gen.js) in every style, from above and at an angle, into
// reference/map-symbols/_gen/out/<style>/<view>/<object>-<n>.png plus manifest.json.
// node scripts/mapicons/render.mjs            (needs reference/map-symbols/_gen/vendor/three.module.js)
// node scripts/mapicons/render.mjs cottage    (only these objects)
import http from "http";
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const HERE = path.join(ROOT, "scripts/mapicons");
const VENDOR = path.join(ROOT, "reference/map-symbols/_gen/vendor");
const OUT = path.join(ROOT, "reference/map-symbols/_gen/out");
const KENNEY = path.join(ROOT, "reference/map-symbols/_dl/k"); // Kenney's CC0 kits, served at /k/

// Variants per object: options passed to its builder (each also gets its own seed).
const V = {
  cottage: [{ roof: "thatch", wall: "plaster" }, { roof: "tiles", wall: "plaster" }, { roof: "thatch", wall: "stone" }],
  house: [{ roof: "tiles", wall: "timber" }, { roof: "slate", wall: "stone" }, { roof: "shingle", wall: "wood" }],
  townhouse: [{ roof: "slate", wall: "plaster" }, { roof: "tiles", wall: "brick" }, { roof: "copper", wall: "stone" }],
  hut: [{ roof: "thatch" }, { roof: "shingle" }],
  longhouse: [{ roof: "thatch", wall: "wood" }, { roof: "shingle", wall: "wood" }],
  manor: [{ roof: "slate", wall: "stone" }, { roof: "tiles", wall: "plaster" }, { roof: "copper", wall: "brick" }],
  inn: [{ roof: "tiles", wall: "timber" }, { roof: "thatch", wall: "plaster" }],
  barn: [{ roof: "shingle", wall: "wood" }, { roof: "tiles", wall: "brick" }],
  church: [{ roof: "slate", wall: "stone" }, { roof: "tiles", wall: "plaster" }],
  watchtower: [{ roof: "tiles", wall: "stone" }, { roof: "slate", wall: "wood" }],
  keep: [{ wall: "stone" }, { wall: "brick" }],
  windmill: [{ roof: "shingle", wall: "plaster" }, { roof: "thatch", wall: "stone" }],
  well: [{}],
  tent: [{ cloth: 0xd9c9a3 }, { cloth: 0xa8442f }, { cloth: 0x4f6f8f }],
  oak: [{}, { leaf: 0x6a8f3a }, { leaf: 0xb7792f }],
  pine: [{}, { leaf: 0x3d6e4a }, { leaf: 0x264c35 }],
  birch: [{}, {}],
  willow: [{}],
  deadtree: [{}, {}],
  palm: [{}, {}],
  bush: [{}, {}],
  rock: [{}, {}],
  k_cottage: [{ palette: "redtile" }, { palette: "thatch" }, { palette: "slate" }, { palette: "kenney" }],
  k_house: [{ palette: "redtile" }, { palette: "slate" }, { palette: "kenney" }],
  k_tallhouse: [{ palette: "redtile" }, { palette: "kenney" }],
  k_woodhouse: [{ palette: "thatch" }, { palette: "kenney" }],
  k_longhouse: [{ palette: "thatch" }],
  k_hall: [{ palette: "slate" }, { palette: "redtile" }],
  k_manor: [{ palette: "slate" }, { palette: "redtile" }],
  k_watermill: [{ palette: "thatch" }],
};
const STYLES = ["painted", "toon", "flat", "ink", "realistic"];
// The realistic style is drawn for a few samples first (user, 2026-11-29: "draw a few for sample").
const REAL = ["cottage", "house", "manor", "church", "well", "oak", "pine"];
const VIEWS = ["top", "steep", "angle"];
const only = process.argv.slice(2);
const PALETTE_NAMES = { redtile: "red tile roof", thatch: "thatch colours", slate: "slate roof", kenney: "Kenney's colours" };

const types = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const file = u.startsWith("/vendor/") ? path.join(VENDOR, u.slice(8)) : u.startsWith("/k/") ? path.join(KENNEY, u.slice(3)) : path.join(HERE, u === "/" ? "gen.html" : u.slice(1));
  if (![HERE, VENDOR, KENNEY].some((d) => file.startsWith(d))) return res.writeHead(403).end();
  fs.readFile(file, (e, data) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data)));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const port = server.address().port;

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForFunction("window.ready === true", { timeout: 20000 });
const objects = await page.evaluate(() => window.OBJECTS);

const manifest = [];
for (const k of Object.keys(objects)) if (!(k in V)) V[k] = [{}]; // whole models: one version each
let n = 0;
for (const [obj, variants] of Object.entries(V)) {
  if (only.length && !only.includes(obj)) continue;
  for (let i = 0; i < variants.length; i++) {
    const own = objects[obj].styles; // objects made from Kenney models come in their own styles only
    for (const styleName of own ?? STYLES.filter((x) => x !== "realistic" || REAL.includes(obj))) {
      const files = {};
      for (const view of VIEWS) {
        const url = await page.evaluate((spec) => window.renderIcon(spec), { object: obj, variant: variants[i], seed: 100 * i + obj.length, styleName, view });
        const rel = `${styleName}/${view}/${obj}-${i + 1}.png`;
        fs.mkdirSync(path.join(OUT, styleName, view), { recursive: true });
        fs.writeFileSync(path.join(OUT, rel), Buffer.from(url.split(",")[1], "base64"));
        files[view] = rel;
        n++;
      }
      manifest.push({ object: obj, name: objects[obj].name, group: objects[obj].group, variant: i + 1, note: Object.entries(variants[i]).filter(([, x]) => typeof x === "string").map(([k, x]) => (k === "palette" ? PALETTE_NAMES[x] : x)).join(", "), style: styleName, files });
    }
  }
}
if (!only.length) fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1));
console.log(n, "pictures");
await browser.close();
server.close();
