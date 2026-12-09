// Quick look at new catalogue items without touching the builder's pictures: renders one turn of each version of the
// given objects onto a few grounds, side by side, into reference/map-symbols/preview/<name>.png.
//   node scripts/mapicons/preview.mjs mountain hill cliff          (a sheet per run; --name=<file> to name it)
import http from "http";
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const HERE = path.join(ROOT, "scripts/mapicons");
const VENDOR = path.join(ROOT, "reference/map-symbols/_gen/vendor");
const OUT = path.join(ROOT, "reference/map-symbols/preview");
const args = process.argv.slice(2);
const name = (args.find((a) => a.startsWith("--name=")) ?? "--name=sheet").slice(7);
const objs = args.filter((a) => !a.startsWith("--"));
const versions = JSON.parse(args.find((a) => a.startsWith("--versions="))?.slice(11) ?? "{}"); // {obj: [variant…]}
const rot = +(args.find((a) => a.startsWith("--rot="))?.slice(6) ?? 0);
const SCALE = +(args.find((a) => a.startsWith("--scale="))?.slice(8) ?? 0.25);

const types = { ".js": "text/javascript", ".html": "text/html" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const file = u.startsWith("/vendor/") ? path.join(VENDOR, u.slice(8)) : path.join(HERE, u === "/" ? "gen.html" : u.slice(1));
  if (![HERE, VENDOR].some((d) => file.startsWith(d))) return res.writeHead(403).end();
  fs.readFile(file, (e, data) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data)));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction("window.ready === true", { timeout: 20000 });
const shots = [];
for (const obj of objs) for (const [i, variant] of (versions[obj] ?? [{}]).entries()) {
  const r = await page.evaluate((spec) => window.renderSprite(spec), { object: obj, variant, seed: 100 * i + obj.length * 7 + 3, rot });
  shots.push({ obj, label: `${obj} ${JSON.stringify(variant)}`, ...r });
}
// lay them out on grass / rocky ground / snow at the builder's scale (14 px a foot), shrunk to fit
const html = `<body style="margin:0;background:#222;font:12px sans-serif;color:#eee">${(SCALE > 0.5 ? ["#6d8f4e", "#8a6440"] : ["#6d8f4e", "#8a857a", "#e6ecef", "#d8c08a"]).map((bg) => `<div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:${bg}">${shots.map((s) => { const k = 140 / s.ppu, sc = SCALE; return `<div><img src="${s.url}" style="width:${s.w * k * sc}px;height:${s.h * k * sc}px;display:block"><div style="color:#000;background:#fff8">${s.label}</div></div>`; }).join("")}</div>`).join("")}</body>`;
await page.setViewport({ width: 1600, height: 800 });
await page.setContent(html);
await new Promise((r) => setTimeout(r, 500));
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, `${name}.png`);
await page.screenshot({ path: file, fullPage: true });
console.log(file, shots.map((s) => `${s.obj} ${s.w}x${s.h}@${s.ppu}`).join(", "));
await browser.close();
server.close();
