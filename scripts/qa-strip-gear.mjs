// "Your sessions" on My characters folds and unfolds (and remembers it); the Equipment add-item list is alphabetical and
// typing a letter jumps to it.   node scripts/qa-strip-gear.mjs [base] → test-results/strip-gear/
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/strip-gear";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = { name: "QA Strip Fighter", cls: "fighter", subclass: "champion", species: "human14", background: "soldier14", level: 3 };
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  const file = path.join(os.tmpdir(), "qa-strip.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...CH } }));
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2200);
  if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(1200); }

  // ---- the sessions strip
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => { localStorage.setItem("character-forge:theme", t); localStorage.removeItem("character-forge:sessions-strip"); }, theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1500);
    const st = () => p.evaluate(() => { const s = document.querySelector(".sess-strip"); const t = s?.querySelector(".sess-toggle"); const body = s?.querySelector(".sess-strip-body"); const r = s?.getBoundingClientRect(); const tr = t?.getBoundingClientRect(); return s ? { expanded: t.getAttribute("aria-expanded"), bodyVisible: body.getBoundingClientRect().height > 0, height: Math.round(r.height), toggleH: Math.round(tr.height), actions: !!s.querySelector(".sess-strip-actions"), stored: localStorage.getItem("character-forge:sessions-strip") } : null; });
    const a = await st();
    await p.screenshot({ path: `${OUT}/${theme}-${dev}-open.png` });
    await p.evaluate(() => document.querySelector(".sess-toggle").click()); await wait(600);
    const f = await st();
    await p.screenshot({ path: `${OUT}/${theme}-${dev}-folded.png` });
    await p.reload({ waitUntil: "networkidle2" }); await wait(1500);
    const r = await st();
    await p.evaluate(() => document.querySelector(".sess-toggle").click()); await wait(600);
    const o = await st();
    const ok = a?.expanded === "true" && a.bodyVisible && f?.expanded === "false" && !f.bodyVisible && f.height < a.height && r?.expanded === "false" && !r.bodyVisible && o?.expanded === "true" && o.bodyVisible && a.toggleH >= 44;
    console.log(ok ? "strip ok" : "STRIP WRONG", theme, dev, JSON.stringify({ a, f, r, o }));
  }

  // ---- the add-item list
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1300);
  const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, CH.name);
  await p.mouse.click(...at); await wait(2000);
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim().startsWith("Equipment"))?.click()); await wait(1000);
  const names = await p.evaluate(() => [...document.querySelectorAll('select[aria-label="Common item"] option')].map((o) => o.textContent.replace(/\s*\(.*$/, "")));
  const sorted = [...names].sort((x, y) => x.localeCompare(y));
  console.log(names.length, "items;", JSON.stringify(names) === JSON.stringify(sorted) ? "alphabetical ok" : "NOT ALPHABETICAL", "first:", names.slice(0, 3).join(", "));
  const sel = await p.$('select[aria-label="Common item"]');
  await sel.evaluate((s) => s.scrollIntoView({ block: "center" }));
  for (const letter of ["l", "r", "s"]) {
    await wait(1300); // the browser forgets the last letter after a second
    await sel.focus();
    await p.keyboard.press(letter);
    const v = await sel.evaluate((s) => s.value);
    console.log(`typing "${letter}" →`, v, v.toLowerCase().startsWith(letter) ? "ok" : "WRONG");
  }
  await p.screenshot({ path: `${OUT}/gear.png` });
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? "removed " + n.length : "nothing left"), (e) => "failed: " + e.message));
}
