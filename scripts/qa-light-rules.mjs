// Light check of the DMG workshop/appendix Rules pages (tables, long lists): contrast list + screenshots → test-results/light-rules/
// (copy of qa-dmg84.mjs) Browser check of the DMG workshop and appendix pages (task 8.4): chips, rows, a page opened, folded book text,
// tables, no sideways scroll on a phone, no errors.   node scripts/qa-dmg84.mjs [http://localhost:5173]   Screenshots in test-results/dmg84-rules/.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const OUT = "test-results/light-rules";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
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


const clickText = (p, sel, text, exact = true) => p.evaluate((sel, text, exact) => { const b = [...document.querySelectorAll(sel)].find((x) => (exact ? x.textContent.trim() === text : x.textContent.trim().startsWith(text))); b?.click(); return !!b; }, sel, text, exact);
const openRow = async (p, name) => { const ok = await p.evaluate((n) => { const r = [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n); r?.click(); return !!r; }, name); await wait(900); return ok; };
const search = async (p, q) => { await p.$eval(".lk-search input", (i) => (i.value = "")); await p.type(".lk-search input", q); await wait(500); };
const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const info = (p) => p.evaluate(() => { const a = document.querySelector(".wiki-page"); return a ? { title: a.querySelector("h2,h1")?.textContent, tables: a.querySelectorAll("table").length, rows: [...a.querySelectorAll("table")].map((t) => t.rows.length), folds: [...a.querySelectorAll("details > summary")].map((s) => s.textContent), heads: a.querySelectorAll("h4").length, text: a.textContent.length, book: a.querySelector(".wiki-book")?.textContent } : null; });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  await page.evaluate(() => localStorage.setItem("character-forge:theme", "light")); await page.reload({ waitUntil: "networkidle2" }); await page.waitForSelector(".main-nav-link");
  await clickText(page, ".main-nav-link", "Wiki");
  await wait(1000);
  await clickText(page, ".wiki-nav-sec", "Rules", false);
  await wait(1200);
  console.log("chips:", JSON.stringify(await page.evaluate(() => [...document.querySelectorAll(".lk-filters .lk-kind")].map((b) => b.textContent.trim()))));
  console.log("count:", await page.evaluate(() => document.querySelector(".mon-count")?.textContent));
  const NAMES = ["Creating Quick Monster Stats", "Creating a Monster Stat Block", "NPC Stat Blocks and Monster Features", "Creating a Spell", "Modifying a Class", "Random Dungeons", "Stocking a Dungeon", "Treasures and Dungeon Dressing", "Monsters by Environment", "Monsters by Challenge Rating"];
  for (const dev of ["pc", "phone"]) {
    if (dev === "phone") { await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wait(800); }
    for (const name of NAMES) {
      if (dev === "phone") {
        await page.goto(BASE, { waitUntil: "networkidle2" });
        await page.waitForSelector(".menu-btn, .main-nav-link", { timeout: 20000 });
        if (!(await page.$(".main-nav-link"))) { await page.click(".menu-btn"); await wait(500); }
        await clickText(page, ".main-nav-link", "Wiki"); await wait(900);
        await clickText(page, ".wiki-nav-sec", "Rules", false); await wait(1000);
      }
      await search(page, name);
      const ok = await openRow(page, name);
      const i = await info(page);
      console.log(dev, name.padEnd(22), ok, JSON.stringify(i), (await sideways(page)) ? "SIDEWAYS" : "");
      if (ok) for (const l of await page.evaluate(audit)) console.log("LOW", dev, name, l);
      if (ok) await page.screenshot({ path: path.join(OUT, `${dev}-${name.replace(/\W+/g, "-").toLowerCase()}.png`), fullPage: dev === "pc" });
    }
  }
} finally {
  console.log(errors.length ? ["errors:", ...errors].join(String.fromCharCode(10)) : "no page errors");
  await browser.close();
}
