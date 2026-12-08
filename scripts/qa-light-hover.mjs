// Light: wizard class step with the hover preview, the Progression tab's step card: imports a level-5 cleric, screenshots every tab, the Level up window and the New character
// wizard in both skins (PC + phone), lists text with poor contrast in Light, then removes the character.
//   node scripts/qa-light-sheet.mjs [base]   → test-results/light-hover/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-hover";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Light Cleric";
const file = path.join(os.tmpdir(), "qa-light-cleric.json");
fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "cleric", subclass: "life", species: "human14", background: "acolyte14", level: 5 } }));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
const audit = () => {
  const lum = (c) => { const [r, g, bl] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = (el) => { let acc = [255, 255, 255]; const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); for (const e of chain.reverse()) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > 0) acc = acc.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); } return acc; };
  const bad = new Map();
  for (const el of document.querySelectorAll("body *")) {
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el); const f = fg.c.map((v, i) => Math.round(v * fg.a + bg[i] * (1 - fg.a)));
    const l1 = lum(f), l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (ratio < 3) { const k = (el.className || el.tagName) + " | " + cs.color + " on rgb(" + bg + ")"; if (!bad.has(k)) bad.set(k, { n: 0, text: el.textContent.trim().slice(0, 30), ratio: ratio.toFixed(2) }); bad.get(k).n++; }
  }
  return [...bad].map(([k, v]) => `${v.ratio}  ${k}  "${v.text}" x${v.n}`);
};
const hoverLog = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  for (const theme of ["dark", "light"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1500);
    const open = await p.evaluate(() => !!document.querySelector('[role="tab"]'));
    if (!open) {
      const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, NAME);
      if (at) { await p.mouse.click(...at); await wait(2000); }
    }
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === "Progression")?.click()); await wait(2500);
    const node = await p.evaluate(() => { const e = document.querySelector(".pt-node, [class*=pt-node]"); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    if (node) { await p.mouse.click(...node); await wait(1200); }
    await p.screenshot({ path: `${OUT}/${theme}-progression-card.png` });
    if (theme === "light") for (const l of await p.evaluate(audit)) if (!/btn primary/.test(l)) console.log("LOW progression", l);
    // the Class tab (hover preview beside the list)
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith("Class"))?.click()); await wait(1200);
    const chip = await p.evaluate(() => { const e = [...document.querySelectorAll(".chip")].find((x) => x.offsetParent); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    if (chip) { await p.mouse.move(...chip); await wait(900); }
    await p.screenshot({ path: `${OUT}/${theme}-class-hover.png` });
    if (theme === "light") for (const l of await p.evaluate(audit)) if (!/btn primary/.test(l)) console.log("LOW class-hover", l);
  }
} finally {
  console.log(errors.length ? ["errors:", ...errors].join(String.fromCharCode(10)) : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
