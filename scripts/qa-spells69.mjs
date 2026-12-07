// Browser check of the Wiki's 6th- to 9th-level spells (docs/wiki-complete.md task 2). Screenshots in test-results/spells69/.
//   node scripts/qa-spells69.mjs [http://localhost:5173]
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/spells69";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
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
  await clickText(page, ".wiki-nav-sec", "Spells");
  await wait(2500);
  for (const lvl of ["6th", "7th", "8th", "9th"]) {
    await clickText(page, ".spell-levels button", lvl);
    await wait(500);
    console.log(lvl, await page.evaluate(() => document.querySelector(".spell-browse-filters .mon-count")?.innerText), "· book chips:", await page.evaluate(() => [...document.querySelectorAll(".book-chips button")].map((b) => b.innerText.replace(/\s+/g, " ")).join(" | ")));
  }
  for (const [name, file] of [["Summon Fiend", "summon-fiend"], ["Psychic Scream", "psychic-scream"], ["Druid Grove", "druid-grove"]]) {
    await page.click(".lk-search input", { clickCount: 3 });
    await page.type(".lk-search input", name);
    await clickText(page, ".spell-levels button", "Any level");
    await wait(700);
    await page.evaluate((n) => [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n)?.click(), name);
    await wait(1200);
    const info = await page.evaluate(() => { const p = document.querySelector(".lk-page"); return p ? p.innerText.replace(/\n+/g, " · ").slice(0, 420) : "no page"; });
    console.log(`\n${name}: ${info}`);
    await page.evaluate(() => document.querySelector(".lk-page")?.scrollIntoView());
    await page.screenshot({ path: path.join(OUT, `pc-${file}.png`) });
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "\nno page errors");
  await browser.close();
}
