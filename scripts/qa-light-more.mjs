// Light vs Dark on sessions, monsters and hover cards: imports a level-5 cleric, screenshots every tab, the Level up window and the New character
// wizard in both skins (PC + phone), lists text with poor contrast in Light, then removes the character.
//   node scripts/qa-light-sheet.mjs [base]   → test-results/light-sheet/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-more";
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

const report = async (p, label) => { for (const l of await p.evaluate(audit)) if (!/btn primary/.test(l)) console.log("LOW", label, l); };
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1500);
    const tag = `${theme}-${dev}`;
    // --- a hosted session: every tab
    await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); });
    await wait(400);
    await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.includes("Sessions"))?.click()); await wait(1500);
    await p.evaluate(() => (document.querySelector(".sess-tr:not(.sess-th)") || document.querySelector(".sess-card"))?.click()); await wait(2500);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim()));
    console.log(tag, "session tabs:", tabs.join(" | "));
    for (const t of tabs) {
      await p.evaluate((t) => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === t)?.click(), t); await wait(1500);
      await p.screenshot({ path: `${OUT}/${tag}-session-${t.replace(/\W+/g, "_")}.png` });
      if (theme === "light") await report(p, `${dev} session ${t}`);
    }
    // --- a monster page + a spell page in the Wiki
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); });
    await wait(400);
    await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.includes("Wiki"))?.click()); await wait(1000);
    for (const q of ["Goblin", "Fireball"]) {
      await p.click('input[placeholder*="Search"]', { clickCount: 3 }).catch(() => {});
      await p.type('input[placeholder*="Search"]', q); await wait(1000);
      const at = await p.evaluate((q) => { const e = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === q && x.offsetParent)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, q);
      if (!at) { console.log("no result for", q); continue; }
      await p.mouse.click(...at); await wait(1800);
      await p.screenshot({ path: `${OUT}/${tag}-wiki-${q}.png`, fullPage: dev === "pc" });
      if (theme === "light") await report(p, `${dev} wiki ${q}`);
    }
  }
} finally {
  console.log(errors.length ? ["errors:", ...errors].join("\n") : "no page errors");
  await b.close();
}
