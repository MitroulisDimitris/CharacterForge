// The Progression tab in Light, class by class: imports four level-5 characters, opens Progression, screenshots PC + phone (and Dark for the first),
// then plays the level-up celebration. Output test-results/light-prog/.   node scripts/qa-light-prog.mjs [base]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-prog";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CLASSES = [["cleric", "life"], ["sorcerer", "draconic"], ["fighter", "champion"], ["wizard", "evocation"], ["druid", "land"]];
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  for (const [cls, sub] of CLASSES) {
    const file = path.join(os.tmpdir(), `qa-light-${cls}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: `QA Prog ${cls}`, cls, subclass: sub, species: "human14", background: "acolyte14", level: 5 } }));
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2200);
  }
  for (const theme of ["light", "dark"]) for (const dev of ["pc", "phone"]) for (const [cls] of CLASSES) {
    if (theme === "dark" && cls !== "cleric" && cls !== "wizard") continue;
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1500);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1500); }
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase() && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, `QA Prog ${cls}`); await wait(400);
    if (!at) { console.log("not found", cls, theme, dev); continue; }
    await p.mouse.click(...at); await wait(2000);
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === "Progression")?.click()); await wait(2500);
    await p.screenshot({ path: `${OUT}/${theme}-${dev}-${cls}.png` });
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.length}` : "nothing left"), (e) => "failed: " + e.message));
}
