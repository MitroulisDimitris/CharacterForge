// Screenshots of the Workshop list in the Dark skin (PC) and at phone width: node scripts/qa-workshop-views.mjs [base]
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
fs.mkdirSync("test-results/workshop", { recursive: true });
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const errors = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: 1370, height: 900 });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  const toWorkshop = () => page.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((b) => b.textContent.includes("Workshop")).click());
  // Dark skin
  await page.select(".skin-pick select", "dark").catch(() => {});
  await page.waitForSelector(".main-nav-link");
  await toWorkshop();
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: "test-results/workshop/6-dark.png" });
  await page.select(".skin-pick select", "hero").catch(() => {});
  // phone
  await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
  await new Promise((r) => setTimeout(r, 1200));
  await page.click(".menu-btn");
  await new Promise((r) => setTimeout(r, 500));
  await toWorkshop();
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: "test-results/workshop/7-phone.png" });
  console.log("scroll width", await page.evaluate(() => document.documentElement.scrollWidth));
} finally {
  console.log(errors.length ? errors.join("\n") : "no page errors");
  await browser.close();
}
