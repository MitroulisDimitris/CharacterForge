// The Spells tab's Learn list: rows even, and the "To choose" counter updates as spells are ticked.   node scripts/qa-learn-list.mjs [base] → test-results/learn-list/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")]));
const OUT = "test-results/learn-list";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = { name: "QA Learn Sorcerer", cls: "sorcerer", species: "human14", background: "soldier14", level: 1, cantrips: [], prepared: [] };
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  const file = path.join(os.tmpdir(), "qa-learn.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...CH } }));
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  const open = async () => {
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1300);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1200); }
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, CH.name);
    if (!at) throw new Error("character not found");
    await p.mouse.click(...at); await wait(2000);
  };
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await open();
    await p.evaluate(() => { const t = [...document.querySelectorAll('[role="tab"]')].find((x) => /^Spells/.test(x.textContent.trim())); t?.click(); }); await wait(900);
    await p.evaluate(() => { const s = [...document.querySelectorAll(".segmented button")].find((x) => /Learn/.test(x.textContent)); s?.click(); }); await wait(700);
    const info = await p.evaluate(() => {
      const rows = [...document.querySelectorAll(".spell-list li")].slice(0, 12).map((li) => { const r = li.getBoundingClientRect(); const l = li.querySelector(".spell-line"); const lr = l?.getBoundingClientRect(); return { h: Math.round(r.height), x: Math.round(r.x), lineX: lr ? Math.round(lr.x) : null, lineBorder: l ? getComputedStyle(l).borderTopWidth : null }; });
      return { quota: document.querySelector(".spell-quota")?.textContent, rows, lineX: [...new Set(rows.map((r) => r.lineX))], borders: [...new Set(rows.map((r) => r.lineBorder))], overflow: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    console.log(theme, dev, JSON.stringify({ quota: info.quota, lineX: info.lineX, borders: info.borders, overflow: info.overflow }));
    await p.evaluate(() => document.querySelector(".spell-quota")?.scrollIntoView({ block: "start" }));
    await wait(300);
    await p.screenshot({ path: `${OUT}/${theme}-${dev}.png` });
  }
  // tick two cantrips: the counter goes up
  await p.setViewport({ width: 1370, height: 900 });
  await open();
  await p.evaluate(() => { const t = [...document.querySelectorAll('[role="tab"]')].find((x) => /^Spells/.test(x.textContent.trim())); t?.click(); }); await wait(900);
  await p.evaluate(() => { const s = [...document.querySelectorAll(".segmented button")].find((x) => /Learn/.test(x.textContent)); s?.click(); }); await wait(700);
  const before = await p.evaluate(() => document.querySelector(".spell-quota")?.textContent);
  await p.evaluate(() => { const c = [...document.querySelectorAll(".spell-list")][0]; [...c.querySelectorAll('input[type="checkbox"]')].slice(0, 2).forEach((i) => i.click()); });
  await wait(500);
  const after = await p.evaluate(() => document.querySelector(".spell-quota")?.textContent);
  console.log("quota before:", before, "| after:", after);
  console.log(errors.length ? errors : "no page errors");
} finally { await b.close(); try { await cleanupQA(); } catch {} }
