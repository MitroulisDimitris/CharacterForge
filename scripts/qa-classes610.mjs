// Browser check of the class tasks of docs/levels-6-10.md (tasks 4-6: shared choices, Barbarian, Bard), not part of
// npm test: logs in with the test account on a running dev server, imports level-5 characters, levels each to 10
// through the Level up window ("choose later"), looks at the Class tab choices, then deletes them.
// Screenshots in test-results/classes610/.  node scripts/qa-classes610.mjs [http://localhost:5173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/classes610";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SETS = {
  a: [
    { name: "QA Lore Bard", data: { cls: "bard", subclass: "lore", classSkills: ["persuasion", "deception", "performance"], expertise: ["persuasion", "deception"] } },
    { name: "QA Totem Barbarian", data: { cls: "barbarian", subclass: "totemWarrior", subclassOption: "bear" } },
  ],
  b: [
    { name: "QA Life Cleric", data: { cls: "cleric", subclass: "life" } },
    { name: "QA Champion", data: { cls: "fighter", subclass: "champion", fightingStyle: "defense" } },
    { name: "QA Fiend Warlock", data: { cls: "warlock", subclass: "fiend", pactBoon: "blade" } },
    { name: "QA Hunter Ranger", data: { cls: "ranger", subclass: "hunter", subclassOption: "colossus", favoredEnemy: "Undead", favoredTerrain: "Forest", fightingStyle: "archery" } },
    { name: "QA Open Hand Monk", data: { cls: "monk", subclass: "openHand" } },
  ],
};
// node scripts/qa-classes610.mjs [base] [a|b]   (a: Bard and Barbarian, b: Cleric, Champion, Warlock, Hunter, Monk)
SETS.c = SETS.b.filter((c) => c.data.cls === "ranger");
SETS.d = [
  { name: "QA Moon Druid", data: { cls: "druid", subclass: "moon" } },
  { name: "QA Devotion Paladin", data: { cls: "paladin", subclass: "devotion", fightingStyle: "defense" } },
  { name: "QA Arcane Trickster", data: { cls: "rogue", subclass: "arcaneTrickster" } },
  { name: "QA Draconic Sorcerer", data: { cls: "sorcerer", subclass: "draconic" } },
  { name: "QA Evoker", data: { cls: "wizard", subclass: "evocation" } },
  { name: "QA Battle Smith", data: { cls: "artificer", subclass: "battleSmith" } },
];
const CHARS = SETS[process.argv[3] || "b"];

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const openChar = async (p, name) => {
  const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, name);
  if (at) await p.mouse.click(...at);
  await wait(2000);
};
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
  await wait(1000);
  for (const ch of CHARS) {
    const file = path.join(os.tmpdir(), `qa-${ch.data.cls}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: ch.name, species: "human14", background: "acolyte14", level: 5, ...ch.data } }));
    await clickText(page, ".main-nav-link, a, button", "My characters");
    await wait(1500);
    await (await page.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2500);
    await openChar(page, ch.name);
    for (let lvl = 6; lvl <= 10; lvl++) {
      if (!(await clickText(page, "button", `Level up to ${lvl}`))) throw new Error(`${ch.name}: no Level up to ${lvl}`);
      await page.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
      await wait(500);
      const gains = await page.$eval('[aria-label="Level up"]', (m) => m.innerText.replace(/\n+/g, " | "));
      console.log(`${ch.name} ${lvl}:`, gains.replace(/^.*?LEVEL \d+ \| /, "").replace(/ \| Cancel.*$/, "").slice(0, 330));
      if (!(await clickText(page, '[aria-label="Level up"] button', "choose later"))) await clickText(page, '[aria-label="Level up"] button', "Level up");
      await wait(1600);
      await page.keyboard.press("Escape");
      await wait(400);
    }
    await clickText(page, '[role="tab"], .tabs button', "Class");
    await wait(1500);
    const cls = await page.evaluate(() => document.querySelector("main")?.innerText ?? "");
    const pick = (re) => (cls.match(re) || [""])[0].replace(/\n/g, " ");
    console.log(`${ch.name} Class tab:`, [pick(/Expertise\s*\n?\s*\d+\s*\/\s*\d+|Chosen\s*\d+\s*\/\s*4/), pick(/Magical Secrets[^\n]*\n[^\n]*/), pick(/Aspect of the Beast[^\n]*/)].filter(Boolean).join(" · "));
    await shot(page, `${ch.data.cls}-class-10`);
    if (ch.data.cls === "bard") {
      const box = await page.$('input[aria-label="Search spells for Magical Secrets"]');
      if (!box) console.log("  no Magical Secrets search box");
      else {
        // (the imported test character keeps the app's default spells, Fireball among them, so pick a cleric spell)
        await box.type("spirit guardians");
        await wait(800);
        await clickText(page, ".option", "Spirit Guardians");
        await wait(800);
        console.log("  Magical Secrets after picking Spirit Guardians:", (await page.evaluate(() => document.body.innerText.match(/Magical Secrets[\s\S]{0,120}/)?.[0] ?? "")).replace(/\n+/g, " | ").slice(0, 160));
        await shot(page, "bard-secrets");
      }
    }
    if (ch.data.cls === "barbarian") {
      await page.evaluate(() => [...document.querySelectorAll("button[aria-pressed]")].find((b) => b.textContent.trim().startsWith("Aspect of the Bear"))?.click());
      await wait(1000);
      console.log("  Aspect of the Bear picked:", await page.evaluate(() => [...document.querySelectorAll("button[aria-pressed]")].some((b) => b.textContent.trim().startsWith("Aspect of the Bear") && b.getAttribute("aria-pressed") === "true")),
        "· to-do gone:", !(await page.evaluate(() => document.body.innerText.includes("more Aspect of the Beast"))));
    }
    if (ch.data.subclass === "champion") console.log("  Additional Fighting Style card:", await page.evaluate(() => document.body.innerText.includes("Additional Fighting Style")));
    if (ch.data.cls === "ranger") console.log("  ranger selects:", await page.evaluate(() => ["Second favored enemy (6th)", "Second favored terrain (6th)", "Third favored terrain (10th)"].map((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()))));
    if (ch.data.cls === "warlock") console.log("  level-9 invocation offered:", await page.evaluate(() => document.body.innerText.includes("Whispers of the Grave")));
    const todo = await page.evaluate(() => document.querySelector("[class*=todo]")?.innerText ?? "");
    console.log(`  to do:`, todo.replace(/\n+/g, " | ").slice(0, 300));
  }
  // clean up: every test character, also ones left by an earlier run
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  for (let round = 0; round < 6; round++) {
    let hit = false;
    for (const c of await page.$$("article")) {
      const t = await c.evaluate((x) => x.textContent);
      if (CHARS.some((ch) => t.includes(ch.name))) { await (await c.$(".more-btn")).click(); await wait(300); await clickText(page, ".more-menu button", "Delete"); await wait(900); hit = true; break; }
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
