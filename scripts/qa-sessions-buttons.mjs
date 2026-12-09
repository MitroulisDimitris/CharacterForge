// Sessions page: Host / Join buttons visible (PC + phone).   node scripts/qa-sessions-buttons.mjs [base] → test-results/sessions-buttons/
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")]));
const OUT = "test-results/sessions-buttons"; fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    if (dev === "phone") { await p.evaluate(() => document.querySelector(".menu-btn, [aria-label*='menu' i]")?.click()); await wait(500); }
    await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => /^Sessions/.test(x.textContent.trim()) && x.offsetParent)?.click()); await wait(1200);
    const info = await p.evaluate(() => { const bs = [...document.querySelectorAll("button")].filter((x) => /^(Host|Join) a session$/.test(x.textContent.trim())); return bs.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim(), visible: !!x.offsetParent && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight, y: Math.round(r.y), h: Math.round(r.height), main: !!x.closest("main, .hero-main") }; }); });
    console.log(theme, dev, JSON.stringify(info));
    await p.screenshot({ path: `${OUT}/${theme}-${dev}.png` });
    for (const [label, title] of [["Host a session", "Host a session"], ["Join a session", "Join a session"]]) {
      const at = await p.evaluate((l) => { const x = [...document.querySelectorAll(".sess-page .sess-page-actions button")].find((y) => y.textContent.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, label);
      if (!at) { console.log("  no", label, "in the page"); continue; }
      await p.mouse.click(...at); await wait(600);
      const opened = await p.evaluate((ti) => [...document.querySelectorAll('[role="dialog"] h2, [role="dialog"] h1, .modal h2, .modal-hero h2, dialog h2')].some((h) => h.textContent.includes(ti)) || !!document.querySelector('[role="dialog"], .modal'), title);
      console.log("  ", label, "opens a dialog:", opened);
      await p.keyboard.press("Escape"); await wait(400);
    }
  }
  console.log(errors.length ? errors : "no page errors");
} finally { await b.close(); }
