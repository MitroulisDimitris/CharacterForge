// Screenshots of every main screen in Dark and Light, PC and phone, to compare the two looks.
//   node scripts/qa-light-tour.mjs [base]   → test-results/light-tour/<theme>-<pc|phone>-<screen>.png
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-tour";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" });
    await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
    const names = await p.evaluate(async () => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); await new Promise((r) => setTimeout(r, 400)); return [...document.querySelectorAll(".main-nav-link")].map((x) => x.textContent.trim()); });
    for (const n of names) {
      if (dev === "phone") { await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400); }
      await p.evaluate((n) => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.trim() === n)?.click(), n);
      await wait(1500);
      const file = `${OUT}/${theme}-${dev}-${n.replace(/\W+/g, "_")}.png`;
      await p.screenshot({ path: file });
      const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      console.log(theme, dev, n, over ? "SIDEWAYS SCROLL" : "ok");
    }
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
}
