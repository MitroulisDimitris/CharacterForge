// Dice results, damage animation and the level-up celebration in Light and Dark (PC + phone) → test-results/light-fx/.  node scripts/qa-light-fx.mjs [base]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-fx";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Fx Fighter";
const file = path.join(os.tmpdir(), "qa-fx.json");
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
const clickText = (p, sel, re) => p.evaluate((sel, re) => { const x = [...document.querySelectorAll(sel)].find((e) => new RegExp(re).test(e.textContent) && e.offsetParent); if (x) x.click(); return !!x; }, sel, re);
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  for (const theme of ["light", "dark"]) for (const dev of ["pc", "phone"]) {
    if (theme === "dark" && dev === "phone") continue;
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "fighter", subclass: "champion", species: "human14", background: "soldier14", level: 5 } }));
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await clickText(p, "button, a", "My characters"); await wait(1200); }
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file); await wait(2500);
    const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, NAME);
    if (!at) { console.log("not found", theme, dev); continue; }
    await p.mouse.click(...at); await wait(2200);
    // a roll on the Sheet: the first dice chips (attack, then damage)
    const chips = await p.evaluate(() => [...document.querySelectorAll(".roll-chip")].filter((c) => c.offsetParent).map((c) => c.textContent.trim()).slice(0, 12));
    console.log(theme, dev, "chips:", chips.join(" | "));
    for (let i = 0; i < 2; i++) {
      const ok = await p.evaluate((i) => { const c = [...document.querySelectorAll(".roll-chip")].filter((c) => c.offsetParent)[i]; if (!c) return false; c.scrollIntoView({ block: "center" }); c.click(); return true; }, i);
      if (!ok) break;
      await wait(1200); await p.screenshot({ path: `${OUT}/${theme}-${dev}-roll${i}a.png` });
      await wait(2200); await p.screenshot({ path: `${OUT}/${theme}-${dev}-roll${i}b.png` });
      await p.keyboard.press("Escape"); await wait(500);
    }
    // level up, then the celebration
    await p.evaluate(() => window.scrollTo(0, 0));
    if (await clickText(p, "button", "^Level up")) {
      await wait(1500);
      for (let k = 0; k < 6; k++) { // Next / Continue / Level up buttons
        const done = await p.evaluate(() => { const b = [...document.querySelectorAll("button")].filter((e) => e.offsetParent && !e.disabled); const x = b.find((e) => /choose later/i.test(e.textContent)); if (x) { x.click(); return x.textContent.trim(); } return null; });
        await wait(900); if (!done) break;
      }
      await wait(700); await p.screenshot({ path: `${OUT}/${theme}-${dev}-celebrate1.png` });
      await wait(2500); await p.screenshot({ path: `${OUT}/${theme}-${dev}-celebrate2.png` });
    } else console.log("no Level up button", theme, dev);
    await p.evaluate(() => [...document.querySelectorAll("button, a")].find((x) => /My characters/.test(x.textContent) && x.offsetParent)?.click()); await wait(800);
    await cleanupQA(); await p.reload({ waitUntil: "networkidle2" });
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.length}` : "nothing left"), (e) => "failed: " + e.message));
}
