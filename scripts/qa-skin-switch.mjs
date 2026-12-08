// Browser check of the Dark / Light switch: it flips the skin, the knob slides, the choice is kept, phone width works.
//   node scripts/qa-skin-switch.mjs [http://localhost:5173]   Screenshots in test-results/skin-switch/.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const OUT = "test-results/skin-switch";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
const state = (p) => p.evaluate(() => { const s = document.querySelector(".skin-switch"); const k = s?.querySelector(".skin-knob"); return { theme: document.documentElement.dataset.theme, layout: document.documentElement.dataset.layout, checked: s?.getAttribute("aria-checked"), knobX: k && Math.round(k.getBoundingClientRect().left - k.parentElement.getBoundingClientRect().left), h: s && Math.round(s.getBoundingClientRect().height), saved: localStorage.getItem("character-forge:theme"), bg: getComputedStyle(document.body).backgroundColor }; });
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1370, height: 900 });
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate(() => localStorage.setItem("character-forge:theme", "dark"));
  await p.reload({ waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".skin-switch", { timeout: 20000 });
  console.log("start:", JSON.stringify(await state(p)));
  await p.screenshot({ path: path.join(OUT, "pc-dark.png") });
  await p.click(".skin-switch");
  await wait(150);
  console.log("mid:  ", JSON.stringify(await state(p)));
  await wait(900);
  console.log("light:", JSON.stringify(await state(p)));
  await p.screenshot({ path: path.join(OUT, "pc-light.png") });
  await p.reload({ waitUntil: "networkidle2" });
  await p.waitForSelector(".skin-switch");
  console.log("after reload:", JSON.stringify(await state(p)));
  await p.keyboard.press("Tab");
  await p.focus(".skin-switch"); await p.keyboard.press("Space"); await wait(900);
  console.log("keyboard back to dark:", JSON.stringify(await state(p)));
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await p.reload({ waitUntil: "networkidle2" });
  await p.waitForSelector(".menu-btn"); await p.click(".menu-btn"); await wait(700);
  console.log("phone menu has switch:", !!(await p.$(".skin-switch")), JSON.stringify(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)));
  await p.screenshot({ path: path.join(OUT, "phone-menu.png") });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
}
