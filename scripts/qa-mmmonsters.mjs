// Browser check of the Monster Manual's monsters beyond the SRD in the Wiki (docs/wiki-complete.md task 3).
// Screenshots in test-results/mmmonsters/.   node scripts/qa-mmmonsters.mjs [http://localhost:5173]
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/mmmonsters";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const openItem = async (p, name) => {
  await p.click(".lk-search input", { clickCount: 3 });
  await p.type(".lk-search input", name);
  await wait(800);
  await p.evaluate((n) => [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n)?.click(), name);
  await wait(1200);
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
  await clickText(page, ".wiki-nav-sec", "Monsters");
  await wait(2500);
  console.log("monsters in the list:", await page.evaluate(() => document.querySelectorAll(".mon-row").length));
  for (const [name, file] of [["Beholder", "beholder"], ["Drow Mage", "drow-mage"], ["Faerie Dragon", "faerie-dragon"], ["Yuan-ti Malison", "malison"], ["Aboleth", "aboleth"]]) {
    await openItem(page, name);
    const info = await page.evaluate(() => {
      const p = document.querySelector(".mon-page");
      return p ? { h2: p.querySelector("h2")?.textContent, book: !!p.querySelector(".mon-book"), credit: p.querySelector(".mon-credit")?.textContent, spells: p.querySelectorAll("[class*=spell]").length, text: p.innerText.replace(/\n+/g, " · ").slice(0, 260) } : null;
    });
    console.log(name, JSON.stringify(info));
    await page.screenshot({ path: path.join(OUT, `pc-${file}.png`) });
  }
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(3000);
  await page.click(".menu-btn"); await wait(600); await clickText(page, ".main-nav-link", "Wiki"); await wait(1500);
  await page.click(".menu-btn"); await wait(600); await clickText(page, ".wiki-nav-sec", "Monsters"); await wait(2500);
  await openItem(page, "Death Tyrant");
  console.log("phone sideways scroll:", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.screenshot({ path: path.join(OUT, "phone-death-tyrant.png") });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
