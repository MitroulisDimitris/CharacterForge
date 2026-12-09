// The Actions tab in the browser (PC + phone, Dark + Light): imports a few level-5 characters, opens the tab, screenshots, lists poor contrast
// and sideways scroll, expands a row, checks the tab sits right after Sheet.   node scripts/qa-actions.mjs [base] → test-results/actions/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/actions";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const W = (name) => ({ name, qty: 1, weight: 0, equipped: true });
const CHARS = [
  { name: "QA Act Fighter", cls: "fighter", subclass: "battleMaster", species: "human14", background: "soldier14", level: 5, inventory: [W("Longsword"), W("Handaxe"), W("Chain Mail")], subclassPicks: ["parry", "riposte", "precisionAttack"] },
  { name: "QA Act Sorcerer", cls: "sorcerer", subclass: "draconic", species: "human14", background: "sage14", level: 5, metamagic: ["quickened", "twinned"], cantrips: ["Fire Bolt", "Light", "Mage Hand", "Prestidigitation"], prepared: ["Shield", "Misty Step", "Fireball", "Haste", "Magic Missile", "Burning Hands"] },
  { name: "QA Act Monk", cls: "monk", subclass: "openHand", species: "human14", background: "hermit14", level: 5, play: { conditions: ["poisoned", "prone"], exhaustion: 2 } },
  { name: "QA Act Cleric", cls: "cleric", subclass: "life", species: "human14", background: "acolyte14", level: 5, inventory: [W("Mace"), W("Shield")], cantrips: ["Sacred Flame", "Guidance", "Light"], prepared: ["Cure Wounds", "Healing Word", "Bless", "Shield of Faith", "Guiding Bolt", "Spiritual Weapon", "Spirit Guardians"], play: { conc: "Bless" } },
  { name: "QA Act Stunned", cls: "rogue", subclass: "thief", species: "human14", background: "criminalSpy2014", level: 5, inventory: [W("Shortsword"), W("Dagger")], play: { conditions: ["stunned"] } },
];
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
const audit = () => {
  const lum = (c) => { const [r, g, bl] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = (el) => { let acc = [255, 255, 255]; const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); for (const e of chain.reverse()) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > 0) acc = acc.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); } return acc; };
  const bad = new Map();
  for (const el of document.querySelectorAll("body *")) {
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el); const f = fg.c.map((v, i) => Math.round(v * fg.a + bg[i] * (1 - fg.a)));
    const l1 = lum(f), l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (ratio < 3) { const k = (el.className || el.tagName) + " | " + cs.color + " on rgb(" + bg + ")"; if (!bad.has(k)) bad.set(k, { n: 0, text: el.textContent.trim().slice(0, 30), ratio: ratio.toFixed(2) }); bad.get(k).n++; }
  }
  return [...bad].map(([k, v]) => `${v.ratio}  ${k}  "${v.text}" x${v.n}`);
};


try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  for (const ch of CHARS) {
    const file = path.join(os.tmpdir(), "qa-act.json");
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...ch } }));
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2200);
  }
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) for (const ch of CHARS) {
    if (theme === "dark" && ch.name !== "QA Act Fighter" && ch.name !== "QA Act Monk") continue;
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1300);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1200); }
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, ch.name);
    if (!at) { console.log("not found", ch.name, theme, dev); continue; }
    await p.mouse.click(...at); await wait(2000);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim().replace(/\d+$/, "")));
    if (ch.cls === "fighter" && theme === "dark" && dev === "pc") console.log("tabs:", tabs.slice(0, 5).join(" | "));
    const clicked = await p.evaluate(() => { const t = [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith("Actions")); t?.click(); return !!t; });
    if (!clicked) { console.log("no Actions tab", ch.name); continue; }
    await wait(1500);
    const tag = `${theme}-${dev}-${ch.cls}${ch.name.includes("Stunned") ? "-stunned" : ""}`;
    // expand the first row that can be expanded
    await p.evaluate(() => document.querySelector("button.actions-row-name")?.click()); await wait(300);
    const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    const counts = await p.evaluate(() => ({ rows: document.querySelectorAll(".actions-row").length, off: document.querySelectorAll(".actions-row.off").length, groups: [...document.querySelectorAll(".actions-group .card-head h3")].map((h) => h.textContent) }));
    console.log(tag, JSON.stringify(counts), over ? "SIDEWAYS SCROLL" : "");
    await p.screenshot({ path: `${OUT}/${tag}.png`, fullPage: dev === "pc" });
    if (theme === "light") for (const l of await p.evaluate(audit)) if (!/btn primary|primary/.test(l)) console.log("LOW", tag, l);
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? "removed " + n.length : "nothing left"), (e) => "failed: " + e.message));
}
