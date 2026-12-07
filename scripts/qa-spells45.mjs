// Browser check of the 4th- and 5th-level spells (task 3 of docs/levels-6-10.md), not part of npm test: logs in with the
// test account (CF_TEST_EMAIL / CF_TEST_PASSWORD in .env.local) on a running dev server; the Wiki shows new spells
// (one with a stat block, one the SRD names differently, once only); a level-9 wizard's Spells tab shows a 5th-level
// spell with its text. Deletes the test character. Screenshots in test-results/spells45/.
// node scripts/qa-spells45.mjs [http://localhost:5173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/spells45";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Spells Wizard";
const file = path.join(os.tmpdir(), "qa-spells45.json");
const book = ["Cone of Cold", "Wall of Force", "Polymorph", "Evard's Black Tentacles", "Fireball", "Counterspell", "Shield", "Magic Missile"];
fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "wizard", subclass: "evocation", species: "human14", background: "sage14", level: 9, spellbook: book, prepared: book } }));

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const bodyHas = (p, t) => p.evaluate((t) => document.body.innerText.includes(t), t);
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
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);

  // Wiki
  await clickText(page, ".main-nav-link", "Wiki");
  await wait(1500);
  const search = async (q) => {
    const box = await page.$('input[type="search"], input[placeholder*="Search"]');
    await box.click({ clickCount: 3 });
    await box.type(q);
    await wait(1500);
  };
  await search("Summon Celestial");
  await clickText(page, "button, a, li", "Summon Celestial");
  await wait(1500);
  console.log("Summon Celestial: stat block", await bodyHas(page, "Celestial Spirit"), "· book line", await bodyHas(page, "page 110"));
  await shot(page, "1-wiki-summon-celestial");
  await search("Black Tentacles");
  const hits = await page.evaluate(() => (document.body.innerText.match(/Black Tentacles/g) || []).length);
  console.log("search 'Black Tentacles': mentions", hits, "· book name shown", await bodyHas(page, "Evard's Black Tentacles"));
  await shot(page, "2-wiki-black-tentacles");
  await search("Charm Monster");
  await clickText(page, "button, a, li", "Charm Monster");
  await wait(1200);
  console.log("Charm Monster: text", await bodyHas(page, "it does so with advantage if you or your companions are fighting it"));
  await shot(page, "3-wiki-charm-monster");

  await search("Hold Monster");
  await clickText(page, "button, a, li", "Hold Monster");
  await wait(1200);
  console.log("Hold Monster: the book's words", await bodyHas(page, "At the end of each of its turns, the target can make another Wisdom saving throw"));
  await search("Alter Self");
  await clickText(page, "button, a, li", "Alter Self");
  await wait(1200);
  console.log("Alter Self: no Markdown stars", !(await bodyHas(page, "**")));

  // a level-9 wizard
  await clickText(page, ".main-nav-link", "My characters");
  await wait(1200);
  const input = await page.$('input[type="file"][accept*="json"]');
  await input.uploadFile(file);
  await wait(2500);
  const at = await page.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, NAME);
  if (at) await page.mouse.click(...at);
  await wait(2000);
  await clickText(page, '[role="tab"], .tabs button', "Spells");
  await wait(2000);
  const txt = await page.evaluate(() => document.querySelector("main")?.innerText ?? document.body.innerText);
  console.log("spells tab: 5th-level slots", /5th/.test(txt), "· Cone of Cold", txt.includes("Cone of Cold"), "· Wall of Force", txt.includes("Wall of Force"));
  await shot(page, "4-wizard-spells");
  await clickText(page, "button, summary, [role=button]", "Cone of Cold");
  await wait(1000);
  console.log("Cone of Cold opens its text:", await bodyHas(page, "frozen statue"));
  await shot(page, "5-cone-of-cold");
  const warn = await page.evaluate(() => [...document.querySelectorAll("li, p, a")].map((x) => x.textContent).filter((t) => /Cone of Cold|Wall of Force|Polymorph/.test(t) && /level/.test(t)).slice(0, 5));
  console.log("level warnings about them:", warn.length ? warn : "none");

  // delete it (the account is saved a moment after a change)
  await clickText(page, "button, a", "My characters");
  await wait(1500);
  const cards = await page.$$("article");
  for (const c of cards) if ((await c.evaluate((x) => x.textContent)).includes(NAME)) { await (await c.$(".more-btn")).click(); await wait(300); await clickText(page, ".more-menu button", "Delete"); }
  await wait(7000);
  await page.reload({ waitUntil: "networkidle2" });
  await wait(2500);
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
  // The clicks above can miss; this removes every "QA " character from the test account for sure.
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
