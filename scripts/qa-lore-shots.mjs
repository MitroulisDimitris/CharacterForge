// Screenshots of the creation flow + Wiki class page (to mock up where lore goes).  node scripts/qa-lore-shots.mjs → test-results/lore-shots/
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")]));
const OUT = "test-results/lore-shots";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await b.newPage(); p.on("dialog", (d) => d.accept());
await p.setViewport({ width: 1370, height: 900 });
await p.goto(BASE, { waitUntil: "networkidle2" });
if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
await p.waitForSelector(".main-nav-link", { timeout: 20000 });
await wait(800);
const clickText = (re) => p.evaluate((s) => { const el = [...document.querySelectorAll("button, a")].find((x) => new RegExp(s, "i").test(x.textContent.trim()) && x.offsetParent); el?.click(); return !!el; }, re);
console.log("new:", await clickText("New character"));
await wait(1500);
await clickText("D&D 5e — 2014"); await wait(400);
await clickText("Build my character"); await wait(1800);
let n = 1;
const shot = async (name) => { await p.screenshot({ path: `${OUT}/${String(n++).padStart(2, "0")}-${name}.png` }); };
await shot("start");
await clickText("^Barbarian"); await wait(500);
await shot("class-picked");
await clickText("^Next"); await wait(1200);
await shot("race");
await clickText("^Dwarf"); await wait(700);
await shot("race-picked");
await clickText("^Next"); await wait(1200);
await shot("after-race");
// try the Details step directly
await clickText("^8\s*Details"); await wait(1000);
await shot("details-try");
await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await clickText("My characters"); await wait(800); }
await clickText("^Cancel"); await wait(800); await clickText("^Wiki"); await wait(1500);
await clickText("^Classes"); await wait(1200);
await shot("wiki-classes");
await clickText("^Barbarian"); await wait(1500);
await shot("wiki-barbarian");
await clickText("^Wiki"); await wait(800); await clickText("^Races"); await wait(1200);
await clickText("^Dwarf"); await wait(1500);
await shot("wiki-dwarf");
await b.close();
