// Workshop on a phone (user, 2026-12-10: "on phone we can only view them"): no New map, no ⋯ menu, a tap on a map opens
// it in the viewer (drawn picture, tap for full size, back to the list); on a computer the builder still opens.
// Second test account (CF_TEST2_*); the map it makes is removed at the end.
//   node scripts/qa-map-viewer.mjs [light] [base url]
import fs from "fs";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const SKIN = args.includes("light") ? "light" : "dark";
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const MAPNAME = "QA Phone Viewer map";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
await db.auth.signInWithPassword({ email: env.CF_TEST2_EMAIL, password: env.CF_TEST2_PASSWORD });
const cleanup = async () => {
  const rows = (await db.from("maps").select("id, terrain").eq("name", MAPNAME)).data ?? [];
  for (const r of rows) {
    await db.from("maps").delete().eq("id", r.id);
    if (r.terrain) await db.storage.from("maps").remove([r.terrain]);
  }
};
await cleanup();
const { error } = await db.from("maps").insert({ name: MAPNAME, data: { v: 3, w: 20, h: 14, grid: 5, items: [], paths: [], notes: [] } });
if (error) throw error;

let fails = 0;
const check = (ok, what) => (console.log(`${ok ? "ok  " : "FAIL"} ${what}`), ok || fails++);
fs.mkdirSync("test-results/map-viewer", { recursive: true });
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errs = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  await p.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), SKIN);
  await p.reload({ waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', env.CF_TEST2_EMAIL);
    await p.type('input[type="password"]', env.CF_TEST2_PASSWORD);
    await (await p.$('button[type="submit"]')).tap();
  }
  await p.waitForSelector(".menu-btn, .main-nav-link", { timeout: 20000 });
  await wait(1200);
  await (await p.$(".menu-btn")).tap();
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((l) => /Workshop/.test(l.textContent))?.click());
  await p.waitForSelector(".map-card-open", { timeout: 15000 });
  await wait(800);
  const list = await p.evaluate(() => ({
    newBtn: [...document.querySelectorAll("button")].some((x) => /New map/.test(x.textContent) && x.getBoundingClientRect().width > 0),
    more: !!document.querySelector(".map-card .more-btn"),
    note: document.querySelector(".workshop-phone-note")?.textContent ?? "",
  }));
  check(!list.newBtn, "phone: no New map button");
  check(!list.more, "phone: no ⋯ menu (duplicate, delete) on the map cards");
  check(/look at your maps/.test(list.note), "phone: the note says maps can only be looked at here");
  await p.screenshot({ path: `test-results/map-viewer/${SKIN}-1-list.png` });
  const card = await p.evaluateHandle((n) => [...document.querySelectorAll(".map-card-open")].find((x) => x.textContent.includes(n)), MAPNAME);
  await card.asElement().tap();
  await p.waitForSelector(".map-viewer", { timeout: 5000 });
  check(!(await p.$(".map-editor, iframe[title='Map builder']")), "phone: tapping a map opens the viewer, not the builder");
  await p.waitForFunction(() => document.querySelector(".map-viewer-body img")?.src.startsWith("blob:"), { timeout: 60000 }).catch(() => {});
  const img = await p.evaluate(() => { const i = document.querySelector(".map-viewer-body img"); return i ? { blob: i.src.startsWith("blob:"), w: i.naturalWidth, h: i.naturalHeight, shown: i.getBoundingClientRect().width } : null; });
  check(img?.blob && img.w > 300 && img.h > 200, `phone: the map is drawn (${img?.w}×${img?.h})`);
  check(img && img.shown <= 390, "phone: it fits the screen at first");
  await p.screenshot({ path: `test-results/map-viewer/${SKIN}-2-fit.png` });
  await (await p.$(".map-viewer-body img")).tap();
  await wait(400);
  const full = await p.evaluate(() => document.querySelector(".map-viewer-body img").getBoundingClientRect().width);
  check(full > 390, `phone: a tap shows it full size (${Math.round(full)} px wide)`);
  await p.screenshot({ path: `test-results/map-viewer/${SKIN}-3-full.png` });
  check(!(await p.evaluate(() => getComputedStyle(document.querySelector(".fb-fab") ?? document.body).opacity === "1" && !!document.querySelector(".fb-fab"))), "phone: the feedback button steps aside in the viewer");
  await p.evaluate(() => [...document.querySelectorAll(".map-viewer button")].find((x) => /Workshop/.test(x.textContent))?.click());
  await wait(400);
  check(!(await p.$(".map-viewer")) && !!(await p.$(".map-card-open")), "phone: ‹ Workshop goes back to the list");
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "phone: nothing scrolls sideways");

  // a computer: the builder still opens
  await p.emulate({ viewport: { width: 1370, height: 900 }, userAgent: (await b.userAgent()) });
  await p.reload({ waitUntil: "networkidle2" });
  await wait(1500);
  await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((l) => /Workshop/.test(l.textContent))?.click());
  await p.waitForSelector(".map-card-open", { timeout: 15000 }).catch(() => {});
  await wait(800);
  const pcNew = await p.evaluate(() => [...document.querySelectorAll("button")].some((x) => /New map/.test(x.textContent) && x.getBoundingClientRect().width > 0));
  check(pcNew, "computer: New map is there");
  const pcCard = await p.$(".map-card-open");
  if (pcCard) {
    await pcCard.click();
    await wait(2500);
    check(!!(await p.$("iframe[title='Map builder']")), "computer: a map opens in the builder");
  } else check(false, "computer: the map list shows");
} finally {
  await b.close();
  await cleanup();
}
check(!errs.length, `no page errors${errs.length ? ": " + errs.join(" | ") : ""}`);
console.log(fails ? `${fails} failed` : "all passed");
process.exit(fails ? 1 : 0);
