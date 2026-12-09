// The (i) cards on the Sheet, the Spells and Equipment tabs: AC, HP, speed, proficiency bonus, initiative, ability scores,
// saves, skills, passives, spell DC / attack, spell limits, weight, attacks, resource pools.
// Opens every card, prints its lines and total, screenshots PC + phone in Dark + Light, checks the card stays on screen,
// closes with Escape, no button sits inside another, and on a phone a tap on an (i) opens a card without rolling
// while a tap on the roll next to it still rolls.   node scripts/qa-scoreinfo.mjs [base] → test-results/scoreinfo/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/scoreinfo";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const W = (name, weight = 0) => ({ name, qty: 1, weight, equipped: true });
const CHARS = [
  { name: "QA Info Paladin", cls: "paladin", subclass: "devotion", species: "dwarf14", lineage: "hill", background: "soldier14", level: 6, fightingStyle: "defense", inventory: [W("Chain Mail", 55), W("Shield", 6), W("Longsword", 3), W("Longbow", 2)], play: { exhaustion: 2 } },
  { name: "QA Info Wizard", cls: "wizard", subclass: "evocation", species: "human14", background: "sage14", level: 5, inventory: [W("Dagger", 1), W("Quarterstaff", 4)], cantrips: ["Fire Bolt", "Mage Hand", "Light", "Ray of Frost"], prepared: ["Shield", "Magic Missile"], spellbook: ["Shield", "Magic Missile", "Mage Armor"] },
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

const openTab = async (p, name) => {
  await p.evaluate((n) => [...document.querySelectorAll('[role="tab"], .tabs button, .tabs a')].find((x) => x.textContent.trim().replace(/[•\d\s]+$/, "") === n)?.click(), name);
  await wait(900);
};

try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); // a roll shows its result at once
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  for (const CH of CHARS) {
    const file = path.join(os.tmpdir(), "qa-info.json");
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...CH } }));
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2200);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1200); }
  }
  const seen = new Set();
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) for (const CH of CHARS) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1300);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1200); }
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, CH.name);
    if (!at) { console.log("not found", CH.name, theme, dev); continue; }
    await p.mouse.click(...at); await wait(2000);

    for (const tab of ["Sheet", "Actions", "Spells", "Equipment"]) {
      if (tab !== "Sheet") await openTab(p, tab);
      const labels = await p.evaluate(() => [...document.querySelectorAll("button.score-info")].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getAttribute("aria-label")));
      console.log(theme, dev, CH.name, tab, `(${labels.length} cards)`);
      const nested = await p.evaluate(() => document.querySelectorAll("button button, a button").length);
      if (nested) console.log("  A BUTTON SITS INSIDE ANOTHER:", nested);
      const dupes = labels.filter((l, i) => labels.indexOf(l) !== i);
      if (dupes.length) console.log("  same label twice:", [...new Set(dupes)].join(" | "));
      for (const [i, label] of labels.entries()) {
        await p.evaluate((i) => { const x = [...document.querySelectorAll("button.score-info")].filter((y) => y.getBoundingClientRect().width > 0)[i]; x.scrollIntoView({ block: "center" }); x.click(); }, i);
        await wait(350);
        const info = await p.evaluate(() => { const c = document.querySelector(".score-pop"); if (!c) return null; const r = c.getBoundingClientRect(); return { title: c.querySelector("h3")?.textContent, lines: [...c.querySelectorAll("ul:not(.score-pop-notes) li")].map((li) => li.textContent.replace(/\s+/g, " ").trim()), totals: [...c.querySelectorAll(".score-pop-total")].map((t) => t.textContent), notes: [...c.querySelectorAll(".score-pop-notes li")].map((n) => n.textContent), inside: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1 }; });
        if (!info) { console.log("  no card for", label); continue; }
        if (theme === "dark" && dev === "pc" && !seen.has(label)) { seen.add(label); console.log("   ", info.title, "|", info.lines.join(" ; "), "|", info.totals.join(" / "), info.notes.length ? "| " + info.notes.join(" ; ") : ""); }
        if (!info.inside) console.log("  CARD OFF SCREEN", label);
        if (i % 6 === 0) await p.screenshot({ path: `${OUT}/${theme}-${dev}-${CH.name.slice(8)}-${tab}-${i}.png` });
        if (theme === "light" && i === 0) for (const l of await p.evaluate(audit)) if (!/primary/.test(l)) console.log("LOW", dev, label, l);
        await p.keyboard.press("Escape"); await wait(200);
        if (await p.$(".score-pop")) console.log("  did not close with Escape", label);
      }
    }

    // Taps (phone): an (i) opens its card and does not roll; a roll next to it still rolls
    if (dev === "phone" && theme === "dark" && CH.cls === "paladin") {
      await openTab(p, "Sheet");
      const tapAt = async (sel, nth = 0) => {
        const pt = await p.evaluate((sel, nth) => { const el = [...document.querySelectorAll(sel)].filter((x) => x.getBoundingClientRect().width > 0)[nth]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel, nth);
        if (!pt) return false;
        await p.touchscreen.tap(...pt); await wait(700);
        return true;
      };
      const state = () => p.evaluate(() => ({ card: !!document.querySelector(".score-pop"), roll: !!document.querySelector(".dice-card") }));
      const closeAll = async () => { await p.keyboard.press("Escape"); await p.evaluate(() => document.querySelector(".dice-card-x")?.click()); await wait(600); };
      for (const [what, sel, nth, want] of [
        ["skill (i)", ".mini-list .score-info", 3, { card: true, roll: false }],
        ["skill chip next to it", ".mini-list .roll-chip", 4, { card: false, roll: true }],
        ["save (i)", ".ability-save .score-info", 1, { card: true, roll: false }],
        ["ability tile", ".ability-check", 2, { card: false, roll: true }],
        ["ability (i)", ".ability > .score-info", 2, { card: true, roll: false }],
        ["initiative (i)", ".stat-wrap .score-info", 0, { card: true, roll: false }],
        ["initiative tile", ".stat-wrap .roll-box", 0, { card: false, roll: true }],
      ]) {
        await closeAll();
        const ok = await tapAt(sel, nth);
        const s = await state();
        const pass = ok && s.card === want.card && s.roll === want.roll;
        console.log(pass ? "  tap ok:" : "  TAP WRONG:", what, JSON.stringify(s));
      }
      await closeAll();
    }
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? "removed " + n.length : "nothing left"), (e) => "failed: " + e.message));
}
