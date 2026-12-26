// Browser check of docs/levels-11-20.md, not part of npm test: logs in with the test account on a running dev server,
// imports characters, levels one through the Level up window, looks at the new cards (Mystic Arcanum, Spell Mastery,
// Signature Spells, separate subclass picks), the 6th-9th-level spell lists, the tree to 20 and the final story, then
// removes the characters. Screenshots in test-results/levels20/.
//   node scripts/qa-levels20.mjs [http://localhost:5199] [phone] [light]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5199";
const PHONE = args.includes("phone"), LIGHT = args.includes("light");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/levels20";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOK = ["Shield", "Magic Missile", "Misty Step", "Web", "Fireball", "Counterspell", "Fly", "Polymorph", "Wall of Force"];
const CHARS = [
  { name: "QA Warlock", data: { cls: "warlock", subclass: "fiend", pactBoon: "blade", level: 10 } },
  { name: "QA Wizard", data: { cls: "wizard", subclass: "evocation", level: 19, spellbook: BOOK, prepared: ["Shield"] } },
  { name: "QA Hunter", data: { cls: "ranger", subclass: "hunter", subclassOption: "colossus", favoredEnemy: "Undead", favoredTerrain: "Forest", fightingStyle: "archery", level: 15, subclassPicks: ["steelWill"] } },
  { name: "QA Fighter", data: { cls: "fighter", subclass: "champion", fightingStyle: "defense", level: 19 } },
];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900", "--use-angle=vulkan"] });
const errors = [];
let bad = 0;
const check = (what, ok, more = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${more ? " · " + more : ""}`); };
const tag = (PHONE ? "phone" : "pc") + (LIGHT ? "-light" : "");
try {
  const page = await browser.newPage();
  await page.setViewport(PHONE ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  if (LIGHT) await page.evaluateOnNewDocument(() => localStorage.setItem("character-forge:theme", "light"));
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${tag}-${n}.png`) });
  const click = (sel, text) => page.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
  const text = () => page.evaluate(() => document.body.innerText);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  const tab = async (n) => { await click('[role="tab"], .tabs button', n); await wait(1300); };
  const show = async (sel) => { await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "center" }), sel); await wait(400); };
  const home = async () => { await page.evaluate(() => localStorage.setItem("character-forge:last-open", "")); await page.goto(BASE, { waitUntil: "networkidle2" }); await wait(1500); };
  const open = async (name) => {
    await home();
    const at = await page.evaluate((n) => { const el = [...document.querySelectorAll("*")].find((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase()); el?.scrollIntoView({ block: "center" }); const r = el?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, name);
    if (!at) throw new Error(`no ${name}`);
    await page.mouse.click(...at);
    await wait(2000);
  };
  const levelUp = async (l, shotName) => {
    if (PHONE && !(await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Level up") && b.offsetParent)))) { await click("button", "Details"); await wait(700); }
    if (!(await click("button", `Level up to ${l}`)) && !(await click("button", "Level up"))) throw new Error(`no Level up to ${l}`);
    await page.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
    await wait(500);
    const t = await page.$eval('[aria-label="Level up"]', (m) => m.innerText.replace(/\n+/g, " | "));
    if (shotName) await shot(shotName);
    if (!(await click('[aria-label="Level up"] button', "choose later"))) await click('[aria-label="Level up"] button', "Level up");
    return t;
  };
  // pick an option of a select inside a card, by its label
  const pick = async (card, label, option) => {
    const h = await page.evaluateHandle((card, label) => {
      const f = [...document.querySelectorAll(`[data-todo="${card}"] select`)].find((x) => x.closest("label, .field")?.textContent.includes(label));
      f?.scrollIntoView({ block: "center" });
      return f;
    }, card, label);
    const el = h.asElement();
    if (!el) return false;
    const got = await el.select(option);
    await wait(700);
    return got[0] === option;
  };
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector('input[type="file"][accept*="json"]', { timeout: 25000 });
  await wait(1000);
  for (const ch of CHARS) {
    const file = path.join(os.tmpdir(), `qa20-${ch.data.cls}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", species: "human14", background: "acolyte14", base: { STR: 14, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 15 }, name: ch.name, ...ch.data } }));
    await home();
    await (await page.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2500);
  }

  // Warlock 10 -> 11 -> 12 -> 13: Mystic Arcanum
  await open("QA Warlock");
  let t = await levelUp(11, "warlock-levelup-11");
  check("warlock 11 level-up names Mystic Arcanum and stronger cantrips", /Mystic Arcanum/i.test(t) && /Stronger cantrips/i.test(t), t.slice(0, 260));
  await wait(3500); await page.keyboard.press("Escape"); await wait(500);
  for (const l of [12, 13]) { await levelUp(l); await wait(3500); await page.keyboard.press("Escape"); await wait(500); }
  await tab("Class");
  await show('[data-todo="arcanum"]');
  check("Mystic Arcanum card with two spells to choose", await page.evaluate(() => /6th-level spell[\s\S]*7th-level spell/i.test(document.querySelector('[data-todo="arcanum"]')?.innerText ?? "") && !/8th/.test(document.querySelector('[data-todo="arcanum"]').innerText)));
  check("picks a 6th-level spell", await pick("arcanum", "6th-level", "Eyebite"));
  check("picks a 7th-level spell", await pick("arcanum", "7th-level", "Forcecage"));
  await show('[data-todo="arcanum"]'); await shot("warlock-arcanum");
  check("both saved", await page.evaluate(() => /2\s*\/\s*2/.test(document.querySelector('[data-todo="arcanum"]').innerText)));
  check("invocations of 15th level stay hidden at 13", !(await text()).includes("Witch Sight") && (await text()).includes("Lifedrinker"));
  check("no sideways scroll", !(await wide()));
  await tab("Spells"); await click("button", "Your spells"); await wait(900);
  t = await text();
  check("Spells tab lists the arcanum spells", t.includes("Eyebite") && t.includes("Forcecage"));
  await shot("warlock-spells");

  // Wizard 19 -> 20: the final story, Spell Mastery, Signature Spells, 9th-level spells
  await open("QA Wizard");
  await tab("Progression");
  const ticks = await page.evaluate(() => document.querySelectorAll("[data-tick]").length);
  check("tree has rows to 20", ticks >= 20, String(ticks));
  await shot("wizard19-tree");
  t = await levelUp(20);
  check("wizard 20 level-up names Signature Spells", /Signature Spells/i.test(t));
  let story = false;
  for (let i = 0; i < 16 && !story; i++) { await wait(500); story = await page.evaluate(() => !!document.querySelector(".pt-overlay, .pt-story-x")); }
  check("the final story plays at 20", story);
  await wait(2500); await shot("wizard20-story");
  await wait(6000); await page.keyboard.press("Escape"); await wait(1200);
  await shot("wizard20-tree");
  check("no Level up after 20", !(await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => /Level up to 21/.test(b.textContent)))));
  check("tree: no sideways scroll", !(await wide()));
  await tab("Class");
  check("Spell Mastery picks", (await pick("spell-mastery", "1st-level", "Shield")) && (await pick("spell-mastery", "2nd-level", "Misty Step")));
  check("Signature Spells picks", (await pick("signature-spells", "First", "Fireball")) && (await pick("signature-spells", "Second", "Counterspell")));
  await show('[data-todo="signature-spells"]'); await shot("wizard-mastery");
  await tab("Spells"); await click("button", "Your spells"); await wait(900);
  t = await text();
  check("Spells tab: at-will note and signature spells", (await page.evaluate(() => [...document.querySelectorAll(".tag")].some((x) => x.textContent.trim() === "At will"))) && t.includes("Counterspell"));
  await shot("wizard-spells");
  await click("button", "Learn"); await wait(1200);
  await show('[data-todo="spells-9"]');
  t = await page.evaluate(() => document.querySelector('[data-todo="spells-9"]')?.innerText ?? "");
  check("9th-level list with Wish and Meteor Swarm", /Wish/.test(t) && /Meteor Swarm/.test(t), t.slice(0, 80).replace(/\n/g, " "));
  await shot("wizard-learn-9");
  check("spells: no sideways scroll", !(await wide()));

  // Hunter 15: three separate choices, third favored enemy
  await open("QA Hunter");
  await tab("Class");
  t = await page.evaluate(() => document.querySelector('[data-todo="subclass"]')?.innerText ?? "");
  check("three techniques, one heading each", /Defensive Tactics/i.test(t) && /Multiattack/i.test(t) && /Superior Hunter's Defense/i.test(t));
  await page.evaluate(() => { const b = [...document.querySelectorAll('[data-todo="subclass"] button.option')].find((x) => x.textContent.startsWith("Volley")); b?.scrollIntoView({ block: "center" }); b?.click(); });
  await wait(700);
  await page.evaluate(() => [...document.querySelectorAll('[data-todo="subclass"] button.option')].find((x) => x.textContent.startsWith("Whirlwind"))?.click());
  await wait(700);
  check("choosing Whirlwind replaces Volley", await page.evaluate(() => { const on = [...document.querySelectorAll('[data-todo="subclass"] button.option.on')].map((x) => x.querySelector("strong").textContent); return on.includes("Whirlwind Attack") && !on.includes("Volley") && on.includes("Steel Will"); }));
  await shot("hunter-techniques");
  check("third favored enemy field", /third favored enemy \(14th\)/i.test(await text()));

  // Fighter 19 -> 20, the Sheet and the Actions tab
  await open("QA Fighter");
  t = await levelUp(20);
  check("fighter 20: Extra Attack improves", /Extra Attack improves/i.test(t));
  await wait(9000); await page.keyboard.press("Escape"); await wait(1000);
  await tab("Sheet"); await wait(500); await shot("fighter20-sheet");
  t = await text();
  check("Action Surge and Indomitable trackers", t.includes("Action Surge") && t.includes("Indomitable"));
  check("sheet: no sideways scroll", !(await wide()));
  await tab("Abilities");
  t = await text();
  check("seven Ability Score Improvements to pick", [4, 6, 8, 12, 14, 16, 19].every((l) => new RegExp(`(level|lv\\.?)\\s*${l}\\b|\\b${l}th`, "i").test(t)));
  await shot("fighter20-abilities");
  await tab("Actions"); await wait(400);
  check("Actions: four attacks", /attack four times/.test(await text()));
  await shot("fighter20-actions");
} catch (e) {
  bad++;
  console.log("STOPPED:", e.message);
} finally {
  console.log(errors.length ? "errors:\n" + [...new Set(errors)].join("\n") : "no page errors", `· ${bad} failed`);
  await browser.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
