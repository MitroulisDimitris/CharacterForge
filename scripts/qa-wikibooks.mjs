// Browser check of the Wiki's book filter (docs/wiki-complete.md task 1): every section's book chips, picking a book,
// remembered on return, phone width. Screenshots in test-results/wikibooks/.
//   node scripts/qa-wikibooks.mjs [http://localhost:5173]
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/wikibooks";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const chips = (p) => p.evaluate(() => [...document.querySelectorAll(".book-chips button")].map((b) => (b.getAttribute("aria-checked") === "true" ? "*" : "") + b.innerText.replace(/\s+/g, " ")).join(" | ") || "(no book row)");
const count = (p) => p.evaluate(() => document.querySelector(".mon-count")?.innerText ?? "");
const hscroll = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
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
  await wait(1000);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("cf.wiki.book.")) localStorage.removeItem(k); });
  await clickText(page, ".main-nav-link", "Wiki");
  await wait(1200);
  for (const sec of ["Spells", "Monsters", "Items", "Classes", "Races", "Backgrounds", "Feats", "Rules"]) {
    await clickText(page, ".wiki-nav-sec", sec);
    await wait(sec === "Spells" || sec === "Items" ? 2500 : 900);
    console.log(sec.padEnd(12), await chips(page));
  }
  // Pick Xanathar's in Spells; leave and come back: still picked.
  await clickText(page, ".wiki-nav-sec", "Spells");
  await wait(2000);
  await clickText(page, ".book-chips button", "Xanathar's");
  await wait(600);
  console.log("Spells, Xanathar's:", await count(page), "· first rows:", await page.evaluate(() => [...document.querySelectorAll(".mon-row strong")].slice(0, 4).map((x) => x.textContent).join(", ")));
  await shot(page, "pc-spells-xge");
  await clickText(page, ".wiki-nav-sec", "Feats");
  await wait(700);
  await clickText(page, ".book-chips button", "Tasha's");
  await wait(500);
  console.log("Feats, Tasha's:", await count(page), await chips(page));
  await clickText(page, ".wiki-nav-sec", "Spells");
  await wait(2000);
  console.log("Back in Spells:", await chips(page));
  // Search inside a book
  await page.type(".lk-search input", "fire");
  await wait(800);
  console.log("Spells 'fire' in Xanathar's:", await count(page), await chips(page));
  // Items
  await clickText(page, ".wiki-nav-sec", "Items");
  await wait(2000);
  await clickText(page, ".book-chips button", "DMG");
  await wait(600);
  console.log("Items, DMG:", await count(page));
  await shot(page, "pc-items-dmg");
  // Phone (puppeteer reloads the page when touch is switched on: back to the Wiki through the ☰ menu)
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(3000);
  const viaMenu = async (sel, text) => { await page.click(".menu-btn"); await wait(600); await clickText(page, sel, text); await wait(2000); };
  await viaMenu(".main-nav-link", "Wiki");
  await viaMenu(".wiki-nav-sec", "Items");
  console.log("Phone Items: sideways scroll =", await hscroll(page), await chips(page));
  await shot(page, "phone-items");
  await viaMenu(".wiki-nav-sec", "Spells");
  console.log("Phone Spells: sideways scroll =", await hscroll(page), await chips(page));
  await shot(page, "phone-spells");
  // leave the test account's picks clean
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("cf.wiki.book.")) localStorage.removeItem(k); });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
