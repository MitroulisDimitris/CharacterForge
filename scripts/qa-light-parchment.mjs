// Mockups for a parchment Light skin: injects three palettes over the live Light skin and screenshots the Sheet + Spells tabs.
//   node scripts/qa-light-parchment.mjs [base]   → test-results/light-parchment/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-parchment";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Light Cleric";
const paper = "data:image/jpeg;base64," + fs.readFileSync(`${OUT}/paper.jpg`).toString("base64");
const tokens = (t) => `:root[data-theme="light"]{--bg:${t.bg};--surface:${t.s1};--surface-2:${t.s2};--surface-3:${t.s3};--border:${t.b};--border-strong:${t.bs};--text:${t.text};--muted:${t.muted};--gold:${t.gold};--shadow:0 1px 0 rgba(255,250,235,.6) inset,0 8px 22px rgba(70,45,15,.14);}
:root[data-theme="light"] .hero-side,:root[data-theme="light"][data-layout="hero"] .steps,:root[data-theme="light"] .drawer-side{background:${t.side}}
:root[data-theme="light"] .drawer-head{background:${t.s1}}
:root[data-theme="light"] .crest-core{background:radial-gradient(circle at 40% 30%,${t.s1},${t.s3} 75%)}
:root[data-theme="light"] .crest-level{border-color:${t.s1}}`;
const VARIANTS = {
  A: { name: "Vellum", css: tokens({ bg: "#f1e8d4", s1: "#faf4e5", s2: "#f4ebd7", s3: "#eadfc6", b: "#dacdad", bs: "#b9a67e", text: "#2a2117", muted: "#66573f", gold: "#85580f", side: "linear-gradient(180deg,#faf4e5,#f0e6cf)" }) + `:root[data-theme="light"] body{background:#f1e8d4}` },
  B: { name: "Parchment", css: tokens({ bg: "#eadcbc", s1: "#f6ecd4", s2: "#efe2c4", s3: "#e4d3ae", b: "#d0bd8f", bs: "#a8935f", text: "#2a2015", muted: "#5f5038", gold: "#7f540c", side: "linear-gradient(180deg,#f3e8cc,#e8d9b6)" }) + `body{background:url(${paper}) center/cover fixed,#eadcbc !important}` },
  C: { name: "Aged scroll", css: tokens({ bg: "#dfcea7", s1: "#efe3c3", s2: "#e8d9b3", s3: "#dcc9a0", b: "#c5ae7c", bs: "#977f4a", text: "#271d12", muted: "#574830", gold: "#744d08", side: "linear-gradient(180deg,#e8d9b4,#dac79b)" }) + `:root[data-theme="light"] body{background:#dfcea7}` },
};
const file = path.join(os.tmpdir(), "qa-light-cleric.json");
fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "cleric", subclass: "life", species: "human14", background: "acolyte14", level: 5 } }));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1370, height: 860 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  for (const [k, v] of [["now", { name: "Light now", css: "" }], ...Object.entries(VARIANTS)]) {
    await p.evaluate(() => localStorage.setItem("character-forge:theme", "light"));
    await p.goto(BASE, { waitUntil: "networkidle2" });
    await wait(1200);
    if (v.css) await p.addStyleTag({ content: v.css });
    await p.screenshot({ path: `${OUT}/${k}-library.png` });
    const open = await p.evaluate(() => !!document.querySelector('[role="tab"]'));
    if (!open) {
      const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, NAME);
      if (!at) { console.log("character not found"); continue; }
      await p.mouse.click(...at); await wait(2000);
    }
    for (const t of ["Sheet", "Spells"]) {
      await p.evaluate((t) => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith(t))?.click(), t); await wait(1200);
      await p.screenshot({ path: `${OUT}/${k}-${t}.png` });
    }
  }
} finally {
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
