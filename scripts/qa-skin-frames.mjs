// Records the Dark -> Light cross-fade: a screenshot every ~70 ms after the click, joined into one contact sheet.
//   node scripts/qa-skin-frames.mjs [base]   → test-results/skin-frames/sheet.png (+ frames); prints how the page colour moves
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/skin-frames";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
try {
  const p = await b.newPage();
  await p.setViewport({ width: 900, height: 560 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate(() => localStorage.setItem("character-forge:theme", "dark")); await p.reload({ waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".skin-switch", { timeout: 20000 }); await wait(1200);
  const t0 = Date.now(); await p.click(".skin-switch");
  const frames = [];
  for (let i = 0; i < 14; i++) { const f = `${OUT}/f${String(i).padStart(2, "0")}.png`; await p.screenshot({ path: f }); frames.push([Date.now() - t0, f]); }
  console.log("frame times (ms):", frames.map((f) => f[0]).join(" "));
  const html = `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${frames.map(([t, f]) => `<figure style="margin:0;position:relative"><img src="${f.split("/").pop()}" style="width:100%"><figcaption style="position:absolute;top:4px;left:4px;background:#000;color:#fff;font:12px sans-serif;padding:2px 5px">${t} ms</figcaption></figure>`).join("")}</body>`;
  fs.writeFileSync(`${OUT}/sheet.html`, html);
  const q = await b.newPage(); await q.setViewport({ width: 1800, height: 1000 });
  await q.goto(new URL(`${OUT}/sheet.html`, `file:///${process.cwd().split(String.fromCharCode(92)).join("/")}/`).href); await wait(500);
  await q.screenshot({ path: `${OUT}/sheet.png`, fullPage: true });
} finally { await b.close(); }
