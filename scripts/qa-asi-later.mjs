// Chrome QA 2026-12-10 fixes, test account only:
//  1. a Fighter 3 levels up with "Level up, choose later": no Ability Score Improvement is added (Strength stays 16),
//     the Abilities tab says "Not chosen yet", "keep this one" applies it: the Fighter's main ability, not Charisma (Strength 18; QA 2026-12-25);
//  2. a Fighter 5 / Wizard 5: the Sheet shows the Wizard's spell save DC and attack, and the Hit Dice line shows
//     both sizes (5d10 + 5d6);
//  3. a skill granted twice (Fighter's Athletics + Soldier's Athletics) is flagged on the Skills tab, which offers the swap;
//  4. typed ability scores stay within 3–18.
//   node scripts/qa-asi-later.mjs [light] [phone] → test-results/asi-later/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv.find((a) => a.startsWith("base="))?.slice(5) ?? "http://localhost:5173";
const light = process.argv.includes("light"), phone = process.argv.includes("phone");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/asi-later/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const base = { STR: 15, DEX: 14, CON: 14, INT: 15, WIS: 10, CHA: 9 };
const F3 = { edition: "2014", name: "QA ASI Fighter", cls: "fighter", subclass: "champion", species: "human14", background: "soldier14", level: 3, classOrder: ["fighter", "fighter", "fighter"], fightingStyle: "defense", classSkills: ["athletics", "perception"], cantrips: [], prepared: [], metamagic: [], base, level4Feat: "asi", level4AsiMode: "+2", level4A: "CHA", level4B: "CON" };
const FW = { ...F3, name: "QA ASI FighterWizard", level: 10, classOrder: [...Array(5).fill("fighter"), ...Array(5).fill("wizard")], multi: { wizard: { subclass: "evocation", cantrips: ["Fire Bolt", "Light", "Mage Hand"], spellbook: ["Magic Missile", "Shield", "Sleep", "Mage Armor", "Burning Hands", "Detect Magic", "Misty Step", "Scorching Ray"], prepared: ["Magic Missile", "Shield"] } } };

const results = [];
const check = (ok, what) => (results.push([ok, what]), console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && !/status of 400/.test(m.text()) && errors.push("console: " + m.text()));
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
  const importChar = async (ch, pending = []) => {
    const file = path.join(os.tmpdir(), `qa-asi-${ch.level}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: BOOKS, character: ch, pending }));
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
  // the Strength score on the Abilities tab's table
  const cha = async () => {
    await tab("Abilities");
    await wait(900);
    return p.evaluate(() => { const row = [...document.querySelectorAll("tr")].find((r) => /^Strength/.test(r.textContent.trim())); const td = row ? [...row.querySelectorAll("td")] : []; return Number(td[td.length - 2]?.textContent.trim()); });
  };

  // ---------- 1. Fighter 3 → 4, choose later
  await importChar(F3);
  check((await cha()) === 16, "Fighter 3: Strength 16 (15 + Human)");
  // a roll's result window goes when the level-up opens (QA 2026-12-25: it sat on the buttons)
  await tab("Sheet");
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button[aria-label^="Roll"], .rollable .ability button, .roll-chip')].find((x) => x.getClientRects().length)?.click());
  await p.waitForSelector(".dice-card", { timeout: 10000 }).catch(() => {});
  check(!!(await p.$(".dice-card")), "a roll shows its result window");
  await p.evaluate(() => document.querySelector(".hero-levelup")?.click());
  await p.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
  await wait(700);
  check(!(await p.$(".dice-card")), "it is gone once the level-up is open");
  check(await clickText('[aria-label="Level up"] button', "Level up, choose later"), "Level up, choose later");
  await wait(1500);
  const c1 = await cha();
  check(c1 === 16, `the skipped Ability Score Improvement adds nothing (Strength ${c1})`);
  const card = await p.evaluate(() => [...document.querySelectorAll(".counter.under")].some((x) => x.textContent.includes("Not chosen yet")));
  check(card, "the Level 4 feat card says Not chosen yet");
  const todo = await p.evaluate(() => [...document.querySelectorAll(".todo-go")].filter((x) => /Ability Score Improvement/.test(x.textContent)).length);
  check(todo === 1, `the To do box asks for it once (${todo})`);
  await shot("1-open");
  check(await clickText(".asi-open button", "keep this one"), "keep this one");
  await wait(1200);
  const c2 = await cha();
  check(c2 === 18, `kept: +2 Strength (Strength ${c2})`);
  check(!(await p.evaluate(() => [...document.querySelectorAll(".counter.under")].some((x) => x.textContent.includes("Not chosen yet")))), "the Not chosen yet label is gone");

  // ---------- 1b. Fighter 3 → 4, choose now: Done on the ASI step keeps the pick shown; Skip for later leaves it open
  for (const how of ["done", "skip"]) {
    await importChar(F3);
    await p.evaluate(() => document.querySelector(".hero-levelup")?.click());
    await p.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
    await wait(700);
    await clickText('[aria-label="Level up"] button', "choose now");
    await wait(1200);
    let seen = false;
    for (let i = 0; i < 8; i++) {
      const head = await p.evaluate(() => document.querySelector('[aria-label="Level up"]')?.innerText ?? "");
      if (!head) break;
      const onAsi = /Ability Score Improvement or a feat/.test(head) && !/Welcome to level/.test(head);
      if (onAsi) seen = true;
      const pressed = onAsi && how === "skip" ? await clickText('[aria-label="Level up"] .modal-foot button', "Skip for later") : await p.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Level up"] .modal-foot button')].find((x) => /^Done/.test(x.textContent.trim()) && !x.disabled) ?? [...document.querySelectorAll('[aria-label="Level up"] .modal-foot button')].find((x) => /Skip|Close|Finish|See/.test(x.textContent)); b?.click(); return !!b; });
      if (!pressed) break;
      await wait(900);
    }
    await p.keyboard.press("Escape");
    await wait(800);
    check(seen, `choose now (${how}): the ASI step was shown`);
    const ch = await cha();
    const open = await p.evaluate(() => [...document.querySelectorAll(".counter.under")].some((x) => x.textContent.includes("Not chosen yet")));
    const todos = await p.evaluate(() => [...document.querySelectorAll(".todo-go")].filter((x) => /Ability Score Improvement/.test(x.textContent)).length);
    if (how === "done") check(ch === 18 && !open && todos === 0, `choose now, Done: the pick is applied, no to-do (Strength ${ch}, open ${open}, to-dos ${todos})`);
    else check(ch === 16 && open && todos === 1, `choose now, Skip for later: nothing added, still open (Strength ${ch}, open ${open}, to-dos ${todos})`);
  }

  // ---------- 1c. a save from before: Fighter 4 with its ASI to-do pending and no open list: the to-do stays
  await importChar({ ...F3, name: "QA ASI Fighter", level: 4, classOrder: ["fighter", "fighter", "fighter", "fighter"] }, ["4:asi"]);
  const oldTodo = await p.evaluate(() => [...document.querySelectorAll(".todo-go")].filter((x) => /Ability Score Improvement/.test(x.textContent)).length);
  check(oldTodo === 1, `a save from before keeps its ASI to-do (${oldTodo})`);

  // ---------- 2. Fighter 5 / Wizard 5
  await importChar(FW);
  await tab("Sheet");
  await wait(1200);
  const banner = await p.evaluate(() => [...document.querySelectorAll(".spell-banner")].map((x) => x.innerText.replace(/\s+/g, " ")));
  check(banner.length === 1 && /Spell save DC 15/.test(banner[0]) && /\+7/.test(banner[0]), `the Sheet shows the Wizard's spell save DC and attack (${banner.join(" | ")})`);
  const hd = await p.evaluate(() => [...document.querySelectorAll(".play-row")].map((x) => x.innerText.replace(/\s+/g, " ")).find((t) => /Hit Dice/.test(t)) ?? "");
  check(/10 of 10 left \(5d10 \+ 5d6, \+2 each\)/.test(hd), `the Hit Dice line shows both sizes (${hd})`);
  await shot("2-sheet");
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");

  // ---------- 3. Athletics from both the Fighter and the Soldier: the Skills tab flags it and offers the swap
  await importChar({ ...F3, name: "QA ASI Skills", abilityMethod: "manual" });
  await tab("Skills");
  await wait(900);
  const clashText = await p.evaluate(() => [...document.querySelectorAll(".card")].find((c) => /Fighter skills/.test(c.textContent))?.innerText.replace(/\s+/g, " ") ?? "");
  check(/granted twice/.test(clashText), `the Skills tab flags Athletics granted twice and offers the Fighter's skills (${clashText.slice(0, 90)})`);
  const classWarn = await (async () => { await tab("Class"); await wait(800); return p.evaluate(() => /granted twice/.test(document.querySelector(".char-main")?.innerText ?? "")); })();
  check(!classWarn, "the Class tab no longer carries the warning");
  await tab("Skills");
  await wait(800);
  await shot("3-skills-clash");
  await p.evaluate(() => { const c = [...document.querySelectorAll(".card")].find((c) => /Fighter skills/.test(c.textContent)); [...c.querySelectorAll("button.chip")].find((b) => b.textContent.trim().startsWith("Athletics"))?.click(); });
  await wait(500);
  await p.evaluate(() => { const c = [...document.querySelectorAll(".card")].find((c) => /Fighter skills/.test(c.textContent)); [...c.querySelectorAll("button.chip")].find((b) => b.textContent.trim().startsWith("Acrobatics"))?.click(); });
  await wait(1200);
  const gone = await p.evaluate(() => ![...document.querySelectorAll(".card")].some((c) => /Fighter skills/.test(c.textContent) && /granted twice/.test(c.textContent)));
  const acro = await p.evaluate(() => [...document.querySelectorAll(".skill-table tr")].find((r) => /Acrobatics/.test(r.textContent))?.className.includes("prof"));
  check(gone && acro, `swapped for Acrobatics: the warning is gone (${gone}, Acrobatics proficient ${acro})`);

  // ---------- 4. typed scores: 99 becomes 18, 1 becomes 3
  await tab("Abilities");
  await wait(900);
  const typeIn = async (text) => {
    const box = await p.$('input[aria-label="Strength base"]');
    if (!box) return null;
    await box.click({ clickCount: 3 });
    await p.keyboard.press("Backspace");
    await box.type(text);
    await p.keyboard.press("Enter");
    await wait(700);
    return p.evaluate(() => document.querySelector('input[aria-label="Strength base"]').value);
  };
  const v99 = await typeIn("99");
  check(v99 === "18", `typing 99 gives 18 (${v99})`);
  const v1 = await typeIn("1");
  check(v1 === "3", `typing 1 gives 3 after Enter (${v1})`);
  await shot("4-scores");
} catch (e) {
  check(false, "crashed: " + e.message);
} finally {
  console.log(errors.length ? errors.join("\n") : "no page errors");
  console.log("cleaned:", await cleanupQA(env).catch((e) => "cleanup failed " + e.message));
  await b.close();
}
const bad = results.filter((r) => !r[0]).length + errors.length;
console.log(`${results.length - results.filter((r) => !r[0]).length} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
