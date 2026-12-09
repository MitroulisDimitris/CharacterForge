// How long the Progression tab takes to show, and where the time goes.   node scripts/qa-progress-time.mjs [base]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = { name: "QA Time Sorcerer", cls: "sorcerer", species: "human14", background: "soldier14", level: 5 };
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--no-sandbox", ...(process.env.ANGLE ? ["--use-angle=" + process.env.ANGLE] : [])], headless: process.env.HEADFUL ? false : "new" });
try {
  const p = await b.newPage();
  const reqs = [];
  p.on("response", (r) => { const u = r.url(); if (/\.(js|json|png|jpg|webp|css)(\?|$)/.test(u)) reqs.push({ u: u.split("/").slice(-1)[0].slice(0, 50), t: Date.now(), len: +(r.headers()["content-length"] || 0) }); });
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(800);
  const file = path.join(os.tmpdir(), "qa-time.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", ...CH } }));
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
  const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim() === n && x.offsetParent)[0]; if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + 5, r.y + 5]; }, CH.name);
  await p.mouse.click(...at); await wait(2500);
  for (let run = 1; run <= 3; run++) {
    // back to Sheet, then time Progression → first painted tree
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => /^Sheet/.test(x.textContent.trim()))?.click()); await wait(1500);
    reqs.length = 0;
    await p.evaluate(() => { window.__t0 = performance.now(); window.__marks = []; const mo = new MutationObserver(() => { const m = window.__marks; const n = document.querySelectorAll("canvas, .tree-node, .tree-step, [class*=tree]").length; if (!m.length || m[m.length - 1].n !== n) m.push({ ms: Math.round(performance.now() - window.__t0), n }); }); mo.observe(document.body, { childList: true, subtree: true }); window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime - window.__t0), Math.round(e.duration)]))).observe({ entryTypes: ["longtask"] }); });
    const t0 = Date.now();
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((x) => /^Progression/.test(x.textContent.trim()))?.click());
    await wait(1200);
    if (run === 1) await p.screenshot({ path: "test-results/progress-1s.png" });
    await wait(5000);
    if (run === 1) await p.screenshot({ path: "test-results/progress-6s.png" });
    const info = await p.evaluate(() => ({ marks: window.__marks.slice(0, 8), longtasks: window.__lt.filter((x) => x[1] > 50) }));
    console.log("run", run, JSON.stringify(info));
    if (run === 1) console.log("requests:", reqs.map((r) => `${r.u}@${r.t - t0}ms ${r.len}`).join(" | "));
  }
} finally { await b.close(); try { await cleanupQA(); } catch {} }
