// Checks that two builds of the app's CSS style the real screens the same: on each screen (Dark + Light, PC + phone)
// the page is styled with the first CSS, every element's computed style is recorded (and ::before / ::after), then the
// same page is styled with the second CSS and compared. Used for the styles/ split (2026-12-09).
//   node scripts/qa-css-compare.mjs <before.css> <after.css> [base] [--settle 1500] [--full] [--only <regex>] [--pairs <file>]
//   (dev server running; logs in as the test account)
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const VALUED = ["--pairs", "--settle", "--only"];
const [cssA, cssB, BASE = "http://localhost:5173"] = process.argv.slice(2).filter((x, i, all) => !x.startsWith("--") && !VALUED.includes(all[i - 1]));
const opt = (name) => (process.argv.indexOf(name) > 0 ? process.argv[process.argv.indexOf(name) + 1] : undefined);
// --settle <ms>: wait after each swap so height glides and "only grows" panels finish (default 0)
const SETTLE = Number(opt("--settle") ?? 0);
// --only <regex>: compare only the screens whose label matches; --full: every element and property in the report
const ONLY = opt("--only") ? new RegExp(opt("--only")) : null;
const FULL = process.argv.includes("--full");
// --pairs <file>: rule pairs from scripts/css-order-check.mjs --json; reports the ones that both match one element on a screen
const pairsAt = process.argv.indexOf("--pairs");
const PAIRS = pairsAt > 0 ? JSON.parse(fs.readFileSync(process.argv[pairsAt + 1], "utf8")) : [];
const coMatched = new Map();
const A = fs.readFileSync(cssA, "utf8"), B = fs.readFileSync(cssB, "utf8");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const W = (name, o = {}) => ({ name, qty: 1, weight: 1, equipped: true, ...o });
const CHARS = [
  { name: "QA Css Fighter", cls: "fighter", subclass: "battleMaster", species: "human14", background: "soldier14", level: 5, inventory: [W("Chain Mail"), W("Shield"), W("Longsword +1"), W("Longbow")], fightingStyle: "defense", play: { conditions: ["poisoned"], exhaustion: 1 } },
  { name: "QA Css Sorcerer", cls: "sorcerer", subclass: "draconic", species: "elf14", lineage: "high", background: "sage14", level: 6, metamagic: ["quickened", "twinned"], cantrips: ["Fire Bolt", "Light", "Mage Hand", "Shocking Grasp", "Prestidigitation"], prepared: ["Shield", "Magic Missile", "Misty Step", "Fireball"], inventory: [W("Quarterstaff"), W("Ring of Protection", { attuned: true })] },
];

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await browser.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
let total = 0, screens = 0;
const report = [];

/** Style the page with one CSS, record every element; then the other CSS, compare. */
async function compare(label) {
  if (ONLY && !ONLY.test(label)) return;
  const r = await p.evaluate(async (a, b, pairs, settle, full) => {
    const freeze = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:auto!important}";
    const app = [...document.querySelectorAll("style, link[rel=stylesheet]")].filter((s) => s.id !== "cmp-css");
    const use = async (css) => {
      app.forEach((s) => (s.media = "not all"));
      let st = document.getElementById("cmp-css");
      if (!st) { st = document.createElement("style"); st.id = "cmp-css"; document.head.appendChild(st); }
      st.textContent = css + "\n" + freeze;
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      if (settle) await new Promise((res) => setTimeout(res, settle));
    };
    const els = [...document.querySelectorAll("body *")].filter((e) => !e.closest("svg") || e.tagName === "svg").slice(0, 6000);
    const ser = (cs) => { let s = ""; for (let i = 0; i < cs.length; i++) { const n = cs[i]; s += n + ":" + cs.getPropertyValue(n) + ";"; } return s; };
    const snap = () => els.map((e) => { const x = ser(getComputedStyle(e)); const be = getComputedStyle(e, "::before"), af = getComputedStyle(e, "::after"); return x + "|B|" + (be.content !== "none" ? ser(be) : "") + "|A|" + (af.content !== "none" ? ser(af) : ""); });
    await use(a);
    const sa = snap();
    await use(b);
    const sb = snap();
    // put the app's own CSS back
    document.getElementById("cmp-css")?.remove();
    app.forEach((s) => s.removeAttribute("media"));
    const name = (e) => { const out = []; for (let x = e; x && x !== document.body && out.length < 4; x = x.parentElement) out.unshift(x.tagName.toLowerCase() + (x.className && typeof x.className === "string" ? "." + x.className.trim().split(/\s+/).join(".") : "")); return out.join(" > "); };
    const diffs = [];
    for (let i = 0; i < els.length; i++) {
      if (sa[i] === sb[i]) continue;
      const pa = Object.fromEntries(sa[i].split(";").map((kv) => [kv.slice(0, kv.indexOf(":")), kv.slice(kv.indexOf(":") + 1)]));
      const pb = Object.fromEntries(sb[i].split(";").map((kv) => [kv.slice(0, kv.indexOf(":")), kv.slice(kv.indexOf(":") + 1)]));
      const props = Object.keys(pa).filter((k) => pa[k] !== pb[k]).slice(0, full ? 999 : 4).map((k) => `${k}: ${pa[k]} → ${pb[k]}`);
      diffs.push(`${name(els[i])}  ${props.join(" · ") || "(::before/::after)"}`);
    }
    const both = [];
    pairs.forEach((q, i) => {
      try {
        if ([...document.querySelectorAll(q.a)].some((e) => e.matches(q.b))) both.push(i);
      } catch {
        // a selector the browser can't test here
      }
    });
    return { n: els.length, diffs, both };
  }, A, B, PAIRS, SETTLE, FULL);
  for (const i of r.both) if (!coMatched.has(i)) coMatched.set(i, label);
  screens++;
  total += r.diffs.length;
  report.push(`${label}: ${r.n} elements, ${r.diffs.length} differ`);
  for (const d of r.diffs.slice(0, FULL ? 9999 : 8)) report.push("   " + d);
  console.log(`${label}: ${r.n} elements, ${r.diffs.length} differ`);
}
/** My characters (the app reopens the last character after a reload). */
const home = async () => {
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await wait(1300);
  if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) {
    await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click());
    await wait(1200);
  }
};
const clickB = (re) => p.evaluate((s) => { const el = [...document.querySelectorAll("button, a")].find((x) => new RegExp(s, "i").test(x.textContent.trim()) && x.offsetParent); el?.click(); return !!el; }, re);
const navTo = async (name, phone) => {
  if (phone) { await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400); }
  const ok = await p.evaluate((n) => { const l = [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.trim().startsWith(n)); l?.click(); return !!l; }, name);
  await wait(1400);
  return ok;
};

try {
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await compare("login page (dark, pc)");
    await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  for (const ch of CHARS) {
    const file = path.join(os.tmpdir(), "qa-css.json");
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...ch } }));
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2200);
  }
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    const phone = dev === "phone";
    const tag = `${theme} ${dev}`;
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1370, height: 900 });
    await home();
    await compare(`${tag}: My characters`);
    if (phone) { await p.evaluate(() => document.querySelector(".menu-btn")?.click()); await wait(500); await compare(`${tag}: menu drawer`); await p.keyboard.press("Escape"); await wait(300); }
    await p.evaluate(() => document.querySelector(".fb-fab")?.click()); await wait(600);
    await compare(`${tag}: feedback panel`);
    await p.keyboard.press("Escape");
    await home();
    if (await navTo("Sessions", phone)) {
      await compare(`${tag}: Sessions`);
      if (await p.evaluate(() => { const l = document.querySelector(".sess-tr, .sess-card"); l?.click(); return !!l; })) {
        await wait(2000);
        const tabs = await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim()));
        if (!tabs.length) await compare(`${tag}: a session`);
        for (const t of tabs) {
          await p.evaluate((t) => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === t)?.click(), t);
          await wait(1500);
          await compare(`${tag}: session / ${t}`);
        }
      }
    }
    if (await navTo("Wiki", phone)) {
      await compare(`${tag}: Wiki`);
      for (const sec of ["Spells", "Monsters", "Items", "Classes", "Races", "Backgrounds", "Feats", "Rules"]) {
        if (phone) { await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400); }
        const ok = await p.evaluate((n) => { const l = [...document.querySelectorAll("a, button")].find((x) => x.textContent.trim() === n && x.offsetParent !== null); l?.click(); return !!l; }, sec);
        if (!ok) { console.log("no Wiki section", sec, tag); continue; }
        await wait(1400);
        await compare(`${tag}: Wiki ${sec}`);
        if (await p.evaluate(() => { const r = document.querySelector(".mon-row, .lk-row, .wiki-row"); r?.click(); return !!r; })) { await wait(1400); await compare(`${tag}: Wiki ${sec} entry`); }
      }
    }
    if (await navTo("Workshop", phone)) await compare(`${tag}: Workshop`);
    // a character, every tab
    await home();
    for (const ch of CHARS) {
      const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, ch.name);
      if (!at) { console.log("not found", ch.name); continue; }
      await p.mouse.click(...at); await wait(2200);
      const tabs = await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim()));
      for (const t of tabs) {
        await p.evaluate((t) => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === t)?.click(), t);
        await wait(t.startsWith("Progression") ? 2500 : 1200);
        await compare(`${tag}: ${ch.name} / ${t}`);
      }
      if (ch === CHARS[0]) {
        if (await clickB("^Level up")) { await wait(1500); await compare(`${tag}: level up dialog`); await p.keyboard.press("Escape"); await wait(600); }
        if (await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "⋯" && x.offsetParent); b?.click(); return !!b; })) { await wait(500); await compare(`${tag}: ⋯ menu`); await p.keyboard.press("Escape"); await wait(300); }
      }
      await home();
    }
    // creation: each step (as scripts/qa-lore-ui.mjs walks it)
    if (await clickB("New character")) {
      await wait(1500);
      await clickB("^Start over"); await wait(500);
      await clickB("D&D 5e — 2014"); await wait(400);
      await compare(`${tag}: new character`);
      await clickB("Build my character"); await wait(1800);
      for (const [s, pick] of [["class", "^Barbarian"], ["race", "^Dwarf"], ["abilities"], ["background", "^Acolyte"], ["skills"], ["equipment"], ["spells"], ["details"], ["review"]]) {
        if (pick) { await compare(`${tag}: creation ${s}`); await clickB(pick); await wait(900); }
        await compare(`${tag}: creation ${s}${pick ? " (picked)" : ""}`);
        if (!(await clickB("^Next"))) break;
        await wait(1300);
      }
      await home();
      await clickB("^Cancel"); await wait(800);
    }
  }
} finally {
  await browser.close();
  console.log(`\n${screens} screens, ${total} element differences`);
  if (PAIRS.length) {
    console.log(`${coMatched.size} of ${PAIRS.length} flagged rule pairs match one element on some screen:`);
    for (const [i, where] of coMatched) console.log(`  ${PAIRS[i].a}  ||  ${PAIRS[i].b}   (${PAIRS[i].where}; on ${where})`);
  }
  fs.mkdirSync("test-results", { recursive: true });
  fs.writeFileSync("test-results/css-compare.txt", report.join("\n"));
  if (errors.length) console.log("page errors:\n" + errors.slice(0, 5).join("\n"));
  console.log("cleaned:", (await cleanupQA()).length);
}
