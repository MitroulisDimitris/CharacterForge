// Dialogs, menus and the new-character wizard in Light (PC + phone): contrast list + screenshots → test-results/light-dialogs/.  node scripts/qa-light-dialogs.mjs [base]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-dialogs";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Dlg Wizard";
const file = path.join(os.tmpdir(), "qa-dlg.json");
fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "wizard", subclass: "evocation", species: "human14", background: "sage14", level: 3 } }));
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


const clickText = (p, sel, re) => p.evaluate((sel, re) => { const x = [...document.querySelectorAll(sel)].find((e) => new RegExp(re, "i").test(e.textContent.trim()) && (e.offsetParent || getComputedStyle(e).position === "fixed")); if (x) { x.scrollIntoView({ block: "center" }); x.click(); } return !!x; }, sel, re);
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(600);
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), "light");
  for (const dev of ["pc", "phone"]) {
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    const shot = async (tag) => {
      await wait(700);
      await p.screenshot({ path: `${OUT}/${dev}-${tag}.png` });
      for (const l of await p.evaluate(audit)) if (!/btn primary|primary/.test(l)) console.log("LOW", dev, tag, l);
    };
    const home = async () => { await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200); if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await clickText(p, "button, a", "My characters"); await wait(900); } if (await clickText(p, "button", "^(‹ )?Cancel$")) { await wait(900); } };
    const closeAll = async () => { await p.keyboard.press("Escape"); await wait(300); };
    await home();
    if (!(await p.evaluate(() => [...document.querySelectorAll("*")].some((x) => x.children.length === 0 && x.textContent.trim() === "QA Dlg Wizard")))) { if (dev === "phone") { await p.evaluate(() => document.querySelector(".menu-btn")?.click()); await wait(500); } await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file); await wait(2500); }
    await home();
    await shot("library");
    // main-menu extras: account, host, join, feedback, import
    for (const [tag, sel, re] of [["account", "button", "^T$|Test player|Account"], ["host", "button", "Host a session"], ["join", "button", "Join a session"], ["feedback", "button", "Feedback"], ["character-menu", "button", "^⋯$|^…$|^\\.\\.\\.$"]]) {
      await home();
      if (await clickText(p, sel, re)) { await shot(tag); await closeAll(); } else console.log("no trigger", dev, tag);
    }
    // the wizard: Build my character, then through its steps
    await home();
    if (await clickText(p, "button", "New character")) {
      await wait(1000); await shot("wizard-0");
      if (await clickText(p, "button", "Build my character")) {
        for (let k = 1; k <= 9; k++) {
          await wait(900);
          console.log(dev, "wizard step", k, (await p.evaluate(() => [...document.querySelectorAll("button")].filter((e) => e.offsetParent && !e.disabled).map((e) => e.textContent.trim().slice(0, 22)).slice(0, 14))).join(" | "));
          await shot(`wizard-${k}`);
          const moved = await p.evaluate(() => { const bs = [...document.querySelectorAll("button")].filter((e) => e.offsetParent && !e.disabled); const x = bs.find((e) => /^(Next|Continue|Skip|Looks good|Done)/i.test(e.textContent.trim())); if (x) { x.click(); return true; } const o = bs.find((e) => e.closest(".card, .pick, .option, .choice-grid, .class-grid, .cards") && !/back|cancel/i.test(e.textContent)); if (o) { o.click(); return true; } return false; });
          if (!moved) break;
        }
      }
    }
    // the character: the Books dialog, Status, the ⋯ menu on the sheet
    await home();
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, NAME);
    if (at) {
      await p.mouse.click(...at); await wait(2200);
      for (const [tag, sel, re] of [["char-status", "button", "Status"], ["char-menu", "button", "^⋯$|^…$|^\\.\\.\\.$|More"], ["char-books", "button", "Books"], ["char-levelsel", "select", ".*"]]) {
        if (await clickText(p, sel, re)) { await shot(tag); await closeAll(); await closeAll(); }
      }
      for (const tab of ["Spells", "Equipment"]) { await clickText(p, '[role="tab"]', "^" + tab); await wait(1200); }
      await clickText(p, "button", "Add item|Add an item|Add equipment|Shop"); await shot("equipment-add"); await closeAll();
    } else console.log("character not found", dev);
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? "removed " + n.length : "nothing left"), (e) => "failed: " + e.message));
}
