// Browser check of the classes' book text in the Wiki (docs/wiki-complete.md task 5): the class table 1-20, the class
// features, a subclass opened to its text, Tasha's optional features.
//   node scripts/qa-classtext.mjs [http://localhost:5173]      Screenshots in test-results/classtext/.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/classtext";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const open = async (p, name) => {
  await clickText(p, ".wiki-nav-sec", "Classes");
  await wait(900);
  await p.evaluate((n) => [...document.querySelectorAll(".mon-row")].find((x) => x.querySelector("strong")?.textContent === n)?.click(), name);
  await wait(900);
};
const info = (p) =>
  p.evaluate(() => {
    const a = document.querySelector(".wiki-page");
    if (!a) return null;
    return {
      folds: [...a.querySelectorAll(":scope details.wiki-levels > summary")].map((s) => s.textContent),
      subs: a.querySelectorAll("details.wiki-sub").length,
      subsPlain: a.querySelectorAll(".wiki-subs > li:not(:has(details))").length,
      tables: a.querySelectorAll("table").length,
    };
  });
const unfold = (p, text) => p.evaluate((t) => [...document.querySelectorAll(".wiki-page summary")].find((s) => s.textContent.startsWith(t))?.click(), text);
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
  await open(page, "Barbarian");
  console.log("Barbarian:", JSON.stringify(await info(page)));
  await unfold(page, "The Barbarian");
  await wait(400);
  await page.screenshot({ path: path.join(OUT, "pc-barbarian-table.png") });
  await unfold(page, "Class features");
  await page.evaluate(() => [...document.querySelectorAll(".wiki-page h4")].find((h) => h.textContent === "Relentless Rage")?.scrollIntoView());
  await wait(400);
  await page.screenshot({ path: path.join(OUT, "pc-barbarian-features.png") });
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub summary")].find((s) => s.textContent.startsWith("Path of the Beast"))?.click());
  await wait(500);
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub summary")].find((s) => s.textContent.startsWith("Path of the Beast"))?.scrollIntoView());
  await page.screenshot({ path: path.join(OUT, "pc-path-of-the-beast.png") });
  await open(page, "Fighter");
  console.log("Fighter:", JSON.stringify(await info(page)));
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub summary")].find((s) => s.textContent.startsWith("Eldritch Knight"))?.click());
  await wait(500);
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub table")][0]?.scrollIntoView());
  await page.screenshot({ path: path.join(OUT, "pc-eldritch-knight-table.png") });
  await open(page, "Artificer");
  console.log("Artificer:", JSON.stringify(await info(page)));
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(3000);
  await page.click(".menu-btn"); await wait(600); await clickText(page, ".main-nav-link", "Wiki"); await wait(1200);
  await page.click(".menu-btn"); await wait(600);
  await open(page, "Bard");
  await unfold(page, "The Bard");
  await wait(500);
  console.log("phone sideways scroll (Bard table open):", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.evaluate(() => document.querySelector(".wiki-page table")?.scrollIntoView());
  await page.screenshot({ path: path.join(OUT, "phone-bard-table.png") });
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub summary")].find((s) => s.textContent.startsWith("College of Swords"))?.click());
  await wait(500);
  await page.evaluate(() => [...document.querySelectorAll("details.wiki-sub summary")].find((s) => s.textContent.startsWith("College of Swords"))?.scrollIntoView());
  console.log("phone sideways scroll (Swords open):", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  await page.screenshot({ path: path.join(OUT, "phone-college-of-swords.png") });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
