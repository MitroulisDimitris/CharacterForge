// Browser check of Inspiration and bonus feats on a character (user, 2026-12-04). Not part of npm test: logs in with
// the test account on a running dev server, imports a level-6 fighter, toggles Inspiration, adds and picks a bonus
// feat, looks at the to-do, then removes the character. Screenshots in test-results/bonusfeats/.
//   node scripts/qa-bonusfeats.mjs [http://localhost:5173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/bonusfeats";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Bonus Feat Fighter";
const LEFTOVERS = [NAME, "QA Tree Sorcerer", "QA Tree Cleric", "QA Tree Fighter"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const tab = async (p, name) => { await clickText(p, '[role="tab"], .tabs button', name); await wait(1200); };
const todo = (p) => p.evaluate(() => [...document.querySelectorAll("[class*=todo]")].map((x) => x.innerText).join(" | ").replace(/\n+/g, " · ").slice(0, 300));
const hscroll = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 }).catch(async (e) => { await shot(page, "login-stuck"); console.log((await page.evaluate(() => document.body.innerText)).slice(0, 400)); throw e; });
  await wait(1000);
  const file = path.join(os.tmpdir(), "qa-bonusfeats.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "fighter", subclass: "champion", level: 6, species: "human14", background: "acolyte14", fightingStyle: "defense" } }));
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  await (await page.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  const at = await page.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n)[0]; const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, NAME);
  if (at) await page.mouse.click(...at);
  await wait(2500);

  // Inspiration on the Sheet
  await tab(page, "Sheet");
  const pill = () => page.evaluate(() => { const b = document.querySelector("button.inspiration-pill"); return b ? `${b.getAttribute("aria-pressed")} "${b.innerText.replace(/\n/g, " ")}"` : "none"; });
  console.log("Inspiration before:", await pill());
  await page.click("button.inspiration-pill");
  await wait(600);
  console.log("Inspiration after a tap:", await pill());
  await shot(page, "pc-sheet-inspiration");
  const init0 = await page.evaluate(() => [...document.querySelectorAll(".stat")].find((s) => /Initiative/.test(s.innerText))?.querySelector("strong")?.textContent);

  // Bonus feat on the Abilities tab
  await tab(page, "Abilities");
  console.log("Add link:", await clickText(page, "button.link", "Add a bonus feat"));
  await wait(800);
  console.log("To do with an empty slot:", await todo(page));
  await shot(page, "pc-abilities-bonus-empty");
  const sel = await page.$('[data-todo="bonus-feats"] select');
  await sel.select("alert");
  await wait(800);
  console.log("Card:", (await page.$eval('[data-todo="bonus-feats"]', (c) => c.innerText.replace(/\n+/g, " | "))).slice(0, 200));
  console.log("To do after picking Alert:", await todo(page));
  await shot(page, "pc-abilities-bonus-alert");
  await tab(page, "Sheet");
  const init1 = await page.evaluate(() => [...document.querySelectorAll(".stat")].find((s) => /Initiative/.test(s.innerText))?.querySelector("strong")?.textContent);
  console.log("Initiative before / after Alert:", init0, init1);

  // Phone
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(1000);
  console.log("Phone Sheet: sideways scroll =", await hscroll(page));
  await shot(page, "phone-sheet");
  await tab(page, "Abilities");
  await page.evaluate(() => document.querySelector('[data-todo="bonus-feats"]')?.scrollIntoView({ block: "center" }));
  await wait(500);
  console.log("Phone Abilities: sideways scroll =", await hscroll(page));
  await shot(page, "phone-abilities-bonus");
  await page.setViewport({ width: 1370, height: 900 });

  // clean up
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  for (let round = 0; round < 8; round++) {
    let hit = false;
    for (const c of await page.$$("article")) {
      if (await c.evaluate((x, ns) => ns.some((n) => x.textContent.includes(n)), LEFTOVERS)) { await (await c.$(".more-btn")).click(); await wait(300); await clickText(page, ".more-menu button", "Delete"); await wait(900); hit = true; break; }
    }
    if (!hit) break;
  }
  await wait(7000);
  await page.reload({ waitUntil: "networkidle2" });
  await wait(2500);
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
  // The clicks above can miss; this removes every "QA " character from the test account for sure.
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
