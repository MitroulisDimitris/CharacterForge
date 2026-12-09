// The map builder (Workshop) in Dark and Light, PC + phone: opens "+ New map", screenshots the page and its iframe.  node scripts/qa-light-map.mjs [base] → test-results/light-map/
import fs from "fs";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-map";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  for (const theme of ["dark", "light"]) for (const dev of ["pc", "phone"]) {
    await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), theme);
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); });
    await wait(400);
    await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.includes("Workshop"))?.click()); await wait(1500);
    await p.screenshot({ path: `${OUT}/${theme}-${dev}-workshop.png` });
    const opened = await p.evaluate(() => { const x = [...document.querySelectorAll("button")].find((e) => /New map/.test(e.textContent) && e.offsetParent); x?.click(); return !!x; });
    if (!opened) { console.log("no New map button", theme, dev); continue; }
    await wait(1500);
    await p.screenshot({ path: `${OUT}/${theme}-${dev}-start.png` });
    const fr = (await p.$("iframe[title='Map builder']"));
    const frame = fr ? await fr.contentFrame() : null;
    if (frame) {
      console.log(theme, dev, "iframe", frame.url(), await frame.evaluate(() => document.documentElement.className), await p.evaluate(() => document.documentElement.dataset.theme));
      await frame.evaluate(() => { const c = [...document.querySelectorAll(".card")][0]; c?.click(); });
      await wait(2500);
      await p.screenshot({ path: `${OUT}/${theme}-${dev}-editor.png` });
    }
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  // the scenes it opened were saved as maps of the test account: remove them (rows and files)
  const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: au } = await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
  const gone = await db.from("maps").delete().eq("name", "Forest clearing").select("id");
  const { data: top } = await db.storage.from("maps").list(au.user.id, { limit: 500 });
  if (top?.length) await db.storage.from("maps").remove(top.filter((f) => f.id).map((f) => `${au.user.id}/${f.name}`));
  await db.auth.signOut({ scope: "local" });
  console.log("cleanup: removed", gone.data?.length ?? 0, "maps");
}
