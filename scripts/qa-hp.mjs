// Hit points per level in the browser: average by default, "I rolled instead" per level, old "rolled" saves.
//   node scripts/qa-hp.mjs [light] [phone] → test-results/hp/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = "http://localhost:5173";
const light = process.argv.includes("light"), phone = process.argv.includes("phone");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/hp/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = { edition: "2014", name: "QA HP Old", cls: "barbarian", subclass: "berserker", species: "human14", background: "soldier14", level: 3, base: { STR: 15, DEX: 10, CON: 14, INT: 8, WIS: 10, CHA: 8 }, hpMethod: "rolled", hpRolls: [12, 1, 4, 4] };
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  const file = path.join(os.tmpdir(), "qa-hp.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: CH }));
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1300);
  const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, CH.name);
  if (!at) throw new Error("character not found");
  await p.mouse.click(...at); await wait(2000);
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith("Class"))?.click()); await wait(1200);
  const card = async () => p.evaluate(() => { const c = [...document.querySelectorAll(".card")].find((x) => /Hit Points/.test(x.querySelector("h3")?.textContent ?? "")); c?.scrollIntoView({ block: "center" }); return { hp: c?.querySelector(".hp-total")?.textContent, rows: [...(c?.querySelectorAll(".hp-row") ?? [])].map((r) => r.innerText.replace(/\s+/g, " ")) }; });
  console.log("old rolled save:", JSON.stringify(await card()));
  await wait(400); await p.screenshot({ path: `${OUT}/1-old-save.png` });
  // level 3 → "Use the average"
  await p.evaluate(() => { const c = [...document.querySelectorAll(".card")].find((x) => /Hit Points/.test(x.querySelector("h3")?.textContent ?? "")); [...c.querySelectorAll("button")].find((x) => x.textContent === "Use the average")?.click(); });
  await wait(500);
  console.log("after 'use the average' on 2:", JSON.stringify(await card()));
  await p.evaluate(() => { const c = [...document.querySelectorAll(".card")].find((x) => /Hit Points/.test(x.querySelector("h3")?.textContent ?? "")); [...c.querySelectorAll("button")].find((x) => x.textContent === "I rolled instead")?.click(); });
  await wait(500);
  console.log("after 'I rolled instead':", JSON.stringify(await card()));
  const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  console.log(over ? "SIDEWAYS SCROLL" : "no sideways scroll");
  await p.screenshot({ path: `${OUT}/2-after.png` });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleaned:", (await cleanupQA()).length);
}
