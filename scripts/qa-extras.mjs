// Quick look at pages added by task 9's follow-up (Beast Master Companions stat blocks, MM tables) in Dark and Light.  node scripts/qa-extras.mjs
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  const click = (sel, text) => page.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text)); if (b) b.click(); return !!b; }, sel, text);
  await click(".main-nav-link", "Wiki"); await wait(800); await click(".wiki-nav-sec", "Rules"); await wait(1000);
  for (const [name, sel] of [["Beast Master Companions", ".spell-block"], ["Challenge and Experience Points", "table"], ["3. Determine Ability Scores", "table"]]) {
    await page.$eval(".lk-search input", (i) => (i.value = ""));
    await page.type(".lk-search input", name); await wait(500);
    await page.evaluate((n) => { const r = [...document.querySelectorAll(".mon-row")].find((x) => x.textContent.includes(n)); r?.click(); }, name); await wait(700);
    for (const skin of ["Dark", "Light"]) {
      await page.evaluate((s) => { const t = document.querySelector(".skin-toggle, .skin-switch, [aria-label*='skin' i]"); }, skin);
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: "center" }), sel); await wait(300);
      await page.screenshot({ path: `test-results/rules/x-${slug}-${skin.toLowerCase()}.png` });
      if (skin === "Dark") { await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light")); await wait(400); }
    }
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  }
  console.log(errors.length ? errors : "no page errors");
} finally { await browser.close(); }
