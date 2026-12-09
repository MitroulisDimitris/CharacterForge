// Browser check of the Rules pages with the book's text (docs/wiki-complete.md task 7): chips, rows, a page opened, folded book text,
// tables, no sideways scroll on a phone, no errors.   node scripts/qa-rules.mjs [http://localhost:5173]   Screenshots in test-results/rules/.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const OUT = "test-results/rules";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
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
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("cf.wiki.book.")) localStorage.removeItem(k); });
  await clickText(page, ".main-nav-link", "Wiki");
  await wait(1000);
  await clickText(page, ".wiki-nav-sec", "Rules", false);
  await wait(1200);
  console.log("chips:", JSON.stringify(await page.evaluate(() => [...document.querySelectorAll(".lk-filters .lk-kind")].map((b) => b.textContent.trim()))));
  console.log("count:", await page.evaluate(() => document.querySelector(".mon-count")?.textContent));
  await page.screenshot({ path: path.join(OUT, "pc-rules-list.png") });
  for (const name of ["Ability Scores and Modifiers", "Strength", "Movement", "Making an Attack", "Dropping to 0 hit points", "Spell Slots", "Trinkets", "Multiclassing Class Features", "Languages", "Standard languages", "Alchemist's Supplies", "Customizing Your Origin", "Cleaving Through Creatures", "Initiative Variants", "Proficiency Dice", "Identifying a Spell", "Massive Damage", "The Calendar of Harptos", "Hades", "Random Encounter Tables", "Detailed NPCs", "Villains", "Oathbreaker", "Maneuver Options", "Battle Master Builds", "Beast Master Companions", "How to Play", "3. Determine Ability Scores", "Beyond 1st Level", "Know Your Players", "Where Do Monsters Dwell?", "Challenge and Experience Points", "Legendary Creatures"]) {
    await search(page, name);
    const ok = await openRow(page, name);
    const i = await info(page);
    console.log(name.padEnd(30), ok, JSON.stringify(i));
    if (ok) await page.screenshot({ path: path.join(OUT, `pc-${name.replace(/\W+/g, "-").toLowerCase()}.png`) });
  }
  // a short page with the book's text folded under it
  for (const name of ["Advantage and disadvantage", "Cover", "Opportunity attacks", "Concentration", "Short and long rests"]) {
    await search(page, name);
    const ok = await openRow(page, name);
    const folded = await page.evaluate(() => { const s = [...document.querySelectorAll(".wiki-page details > summary")].find((x) => x.textContent.startsWith("Full rules")); s?.click(); return !!s; });
    await wait(500);
    console.log(name.padEnd(30), ok, "folded book text:", folded, JSON.stringify((await info(page))?.text));
    if (name === "Cover") await page.screenshot({ path: path.join(OUT, "pc-cover-folded.png") });
  }
  // the chip filters
  await page.$eval(".lk-search input", (i) => (i.value = ""));
  await page.type(".lk-search input", " ");
  await page.keyboard.press("Backspace");
  await wait(400);
  for (const chip of ["Combat", "Adventuring", "Spellcasting", "Equipment"]) {
    await clickText(page, ".lk-filters .lk-kind", chip);
    await wait(500);
    console.log("chip", chip, "→", await page.evaluate(() => document.querySelector(".mon-count")?.textContent));
  }
  // phone
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(2500);
  await page.reload({ waitUntil: "networkidle2" });
  await page.waitForSelector(".menu-btn", { timeout: 20000 });
  await page.click(".menu-btn"); await wait(600); await clickText(page, ".main-nav-link", "Wiki"); await wait(1200);
  await clickText(page, ".wiki-nav-sec", "Rules", false); await wait(1200);
  for (const name of ["Movement", "Trinkets", "Multiclassing Class Features", "Ability Scores and Modifiers", "Standard languages"]) {
    await search(page, name === "Standard languages" ? "Languages" : name);
    const ok = await openRow(page, name === "Standard languages" ? "Languages" : name);
    await page.evaluate(() => document.querySelector(".wiki-page table")?.scrollIntoView());
    await wait(400);
    console.log("phone", name.padEnd(30), ok, "sideways scroll:", await sideways(page));
    await page.screenshot({ path: path.join(OUT, `phone-${name.replace(/\W+/g, "-").toLowerCase()}.png`) });
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
