// Full-page phone screenshots of two Tasha's pages with grids (Puzzle Handouts, Sidekick: Spellcaster).  node scripts/qa-tce87-phone.mjs
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5 });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) { await page.type('input[type="email"]', env.CF_TEST_EMAIL); await page.type('input[type="password"]', env.CF_TEST_PASSWORD); await page.click('button[type="submit"]'); }
  await page.waitForSelector(".menu-btn, .main-nav-link", { timeout: 20000 });
  for (const name of ["Sidekick: Spellcaster", "The Sea", "Multiclass Features"]) {
    await page.goto(BASE, { waitUntil: "networkidle2" });
    await page.waitForSelector(".menu-btn, .main-nav-link", { timeout: 20000 });
    if (!(await page.$(".main-nav-link"))) { await page.click(".menu-btn"); await wait(500); }
    await page.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.trim() === "Wiki")?.click()); await wait(900);
    await page.evaluate(() => [...document.querySelectorAll(".wiki-nav-sec")].find((x) => x.textContent.trim().startsWith("Rules"))?.click()); await wait(1000);
    await page.type(".lk-search input", name); await wait(500);
    await page.evaluate((n) => [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n)?.click(), name); await wait(900);
    const el = await page.$(".wiki-page");
    await el.screenshot({ path: `test-results/tce-rules/phone-full-${name.replace(/\W+/g, "-").toLowerCase()}.png` });
    console.log(name, await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth ? "SIDEWAYS" : "ok"));
  }
} finally { await browser.close(); }
