// Browser check of the feats', races' and backgrounds' book text in the Wiki (docs/wiki-complete.md task 6).
//   node scripts/qa-wikitext.mjs [http://localhost:5173]      Screenshots in test-results/wikitext/.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/wikitext";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const open = async (p, sec, name) => {
  await clickText(p, ".wiki-nav-sec", sec);
  await wait(900);
  await p.evaluate((n) => [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n)?.click(), name);
  await wait(900);
  return p.evaluate(() => { const a = document.querySelector(".wiki-page"); return a ? { heads: [...a.querySelectorAll("h4")].map((h) => h.textContent), tables: a.querySelectorAll("table").length, folded: !!a.querySelector("details"), text: a.innerText.replace(/\n+/g, " · ").slice(0, 200) } : null; });
};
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
  console.log("Elf:", JSON.stringify(await open(page, "Races", "Elf")));
  await page.screenshot({ path: path.join(OUT, "pc-elf.png") });
  console.log("Acolyte:", JSON.stringify(await open(page, "Backgrounds", "Acolyte")));
  await page.evaluate(() => document.querySelector(".wiki-page details summary")?.click());
  await wait(500);
  await page.screenshot({ path: path.join(OUT, "pc-acolyte.png") });
  console.log("Sentinel:", JSON.stringify(await open(page, "Feats", "Sentinel")));
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(3000);
  await page.click(".menu-btn"); await wait(600); await clickText(page, ".main-nav-link", "Wiki"); await wait(1200);
  await page.click(".menu-btn"); await wait(600);
  console.log("Phone Guild Artisan:", JSON.stringify(await open(page, "Backgrounds", "Guild Artisan")));
  await page.evaluate(() => document.querySelector(".wiki-page details summary")?.click());
  await wait(500);
  console.log("phone sideways scroll:", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.screenshot({ path: path.join(OUT, "phone-guild-artisan.png"), fullPage: false });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
