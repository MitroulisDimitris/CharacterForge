// Multiclassing in the browser (docs/multiclassing.md), test account only:
//  1. a Fighter 4 levels up: "Which class?" (blocked classes say why), picks Rogue, sees the rogue's gains and choices;
//     the Class tab shows a Rogue part with its own skill and expertise cards; the hero line says "Fighter 4 / Rogue 1";
//  2. a Ranger 4 / Wizard 3 (imported): Spells tab with each class's numbers and the shared slots; Progression tab
//     with one tree per class; Abilities tab with each class's feat cards;
//  3. level down from Fighter 4 / Rogue 1 to 4: the rogue goes away.
//   node scripts/qa-multiclass.mjs [light] [phone] → test-results/multiclass/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:5173";
const light = process.argv.includes("light"), phone = process.argv.includes("phone");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/multiclass/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const FIGHTER = { edition: "2014", name: "QA Multi Fighter", cls: "fighter", subclass: "champion", species: "human14", background: "soldier14", level: 4, fightingStyle: "defense", classSkills: ["athletics", "perception"], cantrips: [], prepared: [], metamagic: [], base: { STR: 15, DEX: 14, CON: 14, INT: 13, WIS: 10, CHA: 8 } };
const R4 = ["ranger", "ranger", "ranger", "ranger"];
const RANGER = { edition: "2014", name: "QA Multi Ranger", cls: "ranger", subclass: "hunter", species: "human14", background: "outlander14", level: 7, classOrder: [...R4, "wizard", "wizard", "wizard"], base: { STR: 10, DEX: 15, CON: 14, INT: 16, WIS: 13, CHA: 8 }, fightingStyle: "archery", classSkills: ["animalHandling", "stealth", "perception"], cantrips: [], metamagic: [], prepared: ["Hunter's Mark", "Cure Wounds"], multi: { wizard: { subclass: "evocation", cantrips: ["Fire Bolt", "Light", "Mage Hand"], spellbook: ["Magic Missile", "Shield", "Sleep", "Mage Armor", "Burning Hands", "Detect Magic", "Misty Step", "Scorching Ray"], prepared: ["Magic Missile", "Shield", "Misty Step"] } } };

const results = [];
const check = (ok, what) => (results.push([ok, what]), console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
const fallback = new Set();
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  // A 400 on the sessions read is expected until supabase/migrations/20261210_allow_multiclass.sql has run (the app
  // falls back without the column); any other failed request counts.
  p.on("console", (m) => m.type() === "error" && !/status of 400/.test(m.text()) && errors.push("console: " + m.text()));
  p.on("response", async (r) => {
    if (r.status() < 400) return;
    const body = await r.text().catch(() => "");
    if (/allow_multiclass/.test(body)) fallback.add(r.url().split("?")[0]);
    else errors.push(`request ${r.status()}: ${r.url().split("?")[0]} ${body.slice(0, 120)}`);
  });
  p.on("dialog", (d) => d.accept());
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', env.CF_TEST_EMAIL);
    await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png`, fullPage: false });
  const clickText = (sel, text) => p.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().includes(text) && x.offsetParent); if (el) (el.scrollIntoView({ block: "center" }), el.click()); return !!el; }, sel, text);
  const tab = (name) => p.evaluate((n) => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith(n))?.click(), name);
  const importChar = async (ch) => {
    const file = path.join(os.tmpdir(), `qa-mc-${ch.cls}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: BOOKS, character: ch }));
    await p.goto(BASE, { waitUntil: "networkidle2" });
    await wait(1200);
    await clickText(".main-nav-link, a, button", "My characters");
    await wait(1500);
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2500);
    await p.goto(BASE, { waitUntil: "networkidle2" });
    await wait(1300);
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, ch.name);
    if (!at) throw new Error(`${ch.name} not found`);
    await p.mouse.click(...at);
    await wait(2200);
  };
  const heroLine = () => p.evaluate(() => [...document.querySelectorAll(".hero-sub, .identity")].map((x) => x.textContent.trim()).find((t) => /Fighter|Ranger/.test(t)) ?? "");

  // ---------- 1. Fighter 4 → Rogue 1
  await importChar(FIGHTER);
  check(await p.evaluate(() => { const b = document.querySelector(".hero-levelup"); b?.click(); return !!b; }), "the Level up button is there");
  await p.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
  await wait(600);
  const dlg = () => p.$eval('[aria-label="Level up"]', (m) => m.innerText);
  let text = await dlg();
  check(/Which class\?/i.test(text), "the level-up window asks which class");
  await shot("1-which-class");
  check(await clickText('[aria-label="Level up"] button', "Another class"), "other classes are one step away");
  await wait(400);
  text = await dlg();
  check(/Needs Charisma 13/.test(text), "a class the scores don't allow says why (Paladin: Charisma 13)");
  check(await p.evaluate(() => [...document.querySelectorAll(".mc-option")].find((x) => x.textContent.startsWith("Monk"))?.disabled === true), "Monk is greyed (Wisdom 10)");
  await shot("2-other-classes");
  check(await p.evaluate(() => { const o = [...document.querySelectorAll(".mc-option")].find((x) => x.textContent.startsWith("Rogue")); o?.click(); return !!o; }), "Rogue can be picked");
  await wait(700);
  text = await dlg();
  check(/A new class: Rogue/.test(text) && /Sneak Attack/.test(text), "the gains are the rogue's (A new class: Rogue, Sneak Attack)");
  check(/Choose 1 Rogue skill/.test(text) && /Expertise/.test(text), "the new choices are the rogue's (skill, expertise)");
  check(!/Ability Score Improvement/.test(text), "no fighter ASI (the level went to the rogue)");
  await shot("3-rogue-picked");
  await clickText('[aria-label="Level up"] button', "choose later");
  await wait(2500);
  await p.keyboard.press("Escape").catch(() => {});
  await wait(500);
  const line = await heroLine();
  check(/Fighter 4 \/ Rogue 1/.test(line), `the hero line shows both classes ("${line}")`);
  await tab("Class");
  await wait(1200);
  const parts = await p.evaluate(() => [...document.querySelectorAll(".class-part")].map((x) => x.getAttribute("aria-label")));
  check(parts.join() === "Fighter 4,Rogue 1", `the Class tab has one part per class (${parts.join(", ")})`);
  const rogueCards = await p.evaluate(() => [...document.querySelectorAll('[data-todo^="rogue-"]')].map((x) => x.getAttribute("data-todo")));
  check(rogueCards.includes("rogue-class-skills") && rogueCards.includes("rogue-expertise"), `the rogue's own cards (${rogueCards.join(", ")})`);
  const skillTodos = await p.evaluate(() => [...document.querySelectorAll(".todo-list li")].filter((x) => /Rogue skill/i.test(x.textContent)).length);
  check(skillTodos === 1, `the To do box asks for the rogue skill once (${skillTodos})`);
  await p.evaluate(() => document.querySelector('[data-todo="rogue-class-features"]')?.scrollIntoView({ block: "start" }));
  await wait(400);
  await shot("4-class-tab-rogue");
  // pick the rogue skill in its card, then the expertise
  await p.evaluate(() => [...document.querySelectorAll('[data-todo="rogue-class-skills"] button')].find((x) => x.textContent.includes("Stealth"))?.click());
  await wait(600);
  const stealthOn = await p.evaluate(() => [...document.querySelectorAll('[data-todo="rogue-class-skills"] button')].find((x) => x.textContent.includes("Stealth"))?.getAttribute("aria-pressed"));
  check(stealthOn === "true", "a rogue skill can be picked in its card");
  await tab("Sheet");
  await wait(900);
  const hd = await p.evaluate(() => document.body.innerText.match(/\d+d10 \+ \d+d8|d10 \+ d8/)?.[0] ?? "");
  check(!!hd, `the sheet shows both hit dice (${hd})`);
  await shot("5-sheet");

  // ---------- 3. level down: the rogue goes away
  // the level picker in the sidebar (or the top bar on phones)
  const sel = await p.$$("select");
  let down = false;
  for (const el of sel) {
    const v = await el.evaluate((x) => ([...x.options].some((o) => o.value === "4") && x.value === "5" ? "yes" : ""));
    if (v) {
      await el.select("4");
      down = true;
      break;
    }
  }
  if (down) {
    await wait(900);
    text = await p.$eval('[aria-label="Level change"]', (m) => m.innerText).catch(() => "");
    check(/Rogue \(the class, and its choices\)/.test(text), "level down lists the rogue going away");
    await shot("5b-level-down");
    await clickText('[aria-label="Level change"] button', "Lower level");
    await wait(1500);
    const after = await heroLine();
    check(/Fighter 4/.test(after) && !/Rogue/.test(after), `level down takes the rogue level off ("${after}")`);
  } else check(false, "the level picker is there");

  // ---------- 2. Ranger 4 / Wizard 3
  await importChar(RANGER);
  check(/Ranger 4 \/ Wizard 3/.test(await heroLine()), "imported multiclass character keeps its classes");
  await tab("Spells");
  await wait(1200);
  text = await p.evaluate(() => document.querySelector(".char-main, main")?.innerText ?? document.body.innerText);
  check(/Ranger 4/.test(text) && /Wizard 3/.test(text), "the Spells tab has each class's numbers");
  await shot("6-spells");
  await clickText(".spell-views button", "Your spells");
  await wait(700);
  text = await p.evaluate(() => document.body.innerText);
  check(/Wizard spells/i.test(text) && /Ranger spells/i.test(text), "Your spells lists each class's spells under its name");
  check(/2nd level · 3 slots/i.test(text), "the slots are the shared ones (3 × 2nd level for a 5th-level caster)");
  await shot("7-your-spells");
  await tab("Progression");
  await wait(1800);
  const seg = await p.evaluate(() => [...document.querySelectorAll(".segmented button, [role='radiogroup'] button, .seg button")].map((x) => x.textContent.trim()).filter((t) => /Ranger|Wizard/.test(t)));
  check(seg.length === 2, `the Progression tab switches between the classes (${seg.join(", ")})`);
  // phones only: the tree's own Level up goes by the character level, not the class's
  const treeUp = await p.evaluate(() => document.querySelector(".pt-levelup")?.textContent.trim() ?? "");
  if (treeUp) check(treeUp === "Level up to 8", `the tree's Level up goes by the character level ("${treeUp}")`);
  await shot("8-progression");
  await tab("Abilities");
  await wait(900);
  const feats = await p.evaluate(() => [...document.querySelectorAll(".card h3")].map((x) => x.textContent.trim()).filter((t) => / feat$/.test(t)));
  check(feats.join() === "Ranger 4 feat", `the Abilities tab has each class's feat cards (${feats.join(", ")})`);
  const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  check(!over, "no sideways scroll");
} catch (e) {
  check(false, "the run finished: " + e.message);
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  if (errors.length) results.push([false, "page errors"]);
  if (fallback.size) console.log("note: the database has no allow_multiclass column yet (run the migration); the app fell back without it");
  await b.close();
  console.log("cleaned:", (await cleanupQA()).length);
  const bad = results.filter(([ok]) => !ok).length;
  console.log(`${results.length - bad} of ${results.length} checks passed`);
  process.exitCode = bad ? 1 : 0;
}
