// Browser check of the session switch "Multiclassing allowed" (user, 2026-12-03; migration 20261210_allow_multiclass.sql).
// Not part of npm test: needs a running dev server and the test account.
//   node scripts/qa-multiclass-session.mjs [light] [phone]      → test-results/multiclass-session/
// The test account hosts a "QA" session, turns the switch off in the session panel and back on, and the database is read
// after each tap. The join dialog's player side needs a second account (a host can't join their own session), so the
// script answers the dialog's preview call with the real preview from the database with only "is_host" set to false.
// Level up's filter is covered by sessionMulticlass.test.ts and multiclass.test.ts (classChoices without new classes).
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const light = args.includes("light");
const phone = args.includes("phone");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/multiclass-session/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const SESSION = "QA Multiclass Session";
const results = [];
const check = (ok, what) => (results.push([ok, what]), console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const errors = [];

// the database side, as the test account
const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const { error: loginError } = await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
if (loginError) throw loginError;
await db.from("sessions").delete().eq("name", SESSION);
const { data: made, error: makeError } = await db.from("sessions").insert({ name: SESSION, system: "dnd2014", books: BOOKS, level: null }).select("id, allow_multiclass").single();
if (makeError) throw makeError;
check(made.allow_multiclass === true, `a new session allows multiclassing (allow_multiclass = ${made.allow_multiclass})`);
const { data: code } = await db.rpc("session_code", { sid: made.id });
const preview = async () => (await db.rpc("session_preview", { code })).data?.[0];
check((await preview())?.allow_multiclass === true, "the join preview carries the setting");
const dbValue = async () => (await db.from("sessions").select("allow_multiclass").eq("id", made.id).single()).data?.allow_multiclass;

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  p.on("dialog", (d) => d.accept());
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  // The player's view of the preview: the real one, with is_host false (one test account; see the top).
  await p.setRequestInterception(true);
  p.on("request", async (r) => {
    if (!r.url().includes("/rpc/session_preview")) return r.continue();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
    if (r.method() === "OPTIONS") return r.respond({ status: 204, headers: cors });
    const real = await preview();
    r.respond({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify([{ ...real, is_host: false, my_character: null }]) });
  });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  await p.reload({ waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', env.CF_TEST_EMAIL);
    await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(1500);
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + ".png") });
  const clickText = (sel, text) => p.evaluate((sel, text) => { const x = [...document.querySelectorAll(sel)].find((y) => y.textContent.includes(text) && y.offsetParent); x?.click(); return !!x; }, sel, text);
  const goLibrary = async () => {
    if (phone) { await p.evaluate(() => document.querySelector(".menu-btn, [aria-label*='menu' i]")?.click()); await wait(500); }
    await clickText(".main-nav-link, a, button", "My characters");
    await wait(1500);
  };

  // two characters: one class, two classes
  const file = path.join(os.tmpdir(), "qa-mc-session.json");
  const base = { edition: "2014", species: "human14", background: "soldier14", fightingStyle: "defense", classSkills: ["athletics", "perception"], cantrips: [], prepared: [], metamagic: [], base: { STR: 15, DEX: 14, CON: 13, INT: 10, WIS: 12, CHA: 8 } };
  for (const character of [
    { ...base, name: "QA MC One Class", cls: "fighter", level: 4 },
    { ...base, name: "QA MC Two Classes", cls: "fighter", level: 5, classOrder: ["fighter", "fighter", "fighter", "fighter", "rogue"], multi: { rogue: { classSkills: ["stealth"], expertise: ["stealth", "perception"] } } },
  ]) {
    await goLibrary();
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: BOOKS, character }));
    await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2500);
  }

  // the host's switch in the session panel
  await goLibrary();
  await p.evaluate(() => { const t = document.querySelector(".sess-toggle"); if (t?.getAttribute("aria-expanded") === "false") t.click(); });
  await wait(600);
  check(await clickText(".sess-card", SESSION), "the session opens from the library");
  await wait(2500);
  const box = async () => p.evaluate(() => { const i = [...document.querySelectorAll(".session-multi input")].find((x) => x.closest(".session-multi").offsetParent || x.offsetParent); return i ? i.checked : null; });
  if (phone && (await box()) === null) {
    // on phones the switch sits in the session drawer
    await p.evaluate(() => document.querySelector(".drawer-toggle, [aria-label*='session' i][aria-expanded]")?.click());
    await wait(600);
  }
  check((await box()) === true, "the host sees “Multiclassing allowed”, ticked");
  await shot("1-switch-on");
  await p.evaluate(() => [...document.querySelectorAll(".session-multi input")].find((x) => x.closest(".session-multi").offsetParent)?.click());
  await wait(2000);
  check((await dbValue()) === false, "unticking it saves “not allowed”");
  check((await box()) === false, "the box stays unticked");
  await shot("2-switch-off");

  // the player's side: the join dialog with the session's code
  const join = async () => {
    await goLibrary();
    await p.evaluate(() => { const t = document.querySelector(".sess-toggle"); if (t?.getAttribute("aria-expanded") === "false") t.click(); });
    await wait(500);
    await clickText(".sess-strip-actions button, button", "Join");
    await wait(800);
    await p.type(".code-input", code);
    await p.evaluate(() => document.querySelector("#join-form")?.requestSubmit());
    await wait(2000);
    return p.evaluate(() => [...document.querySelectorAll(".join-row")].map((r) => ({ text: r.innerText.replace(/\n+/g, " · "), disabled: r.disabled })));
  };
  let rows = await join();
  const two = rows.find((r) => r.text.includes("QA MC Two Classes"));
  const one = rows.find((r) => r.text.includes("QA MC One Class"));
  check(!!two?.disabled && /Has more than one class, which this session doesn't allow/.test(two.text), `a two-class character can't join, and says why (${two?.text ?? "not listed"})`);
  check(!!one && !one.disabled, "a one-class character can still join");
  await p.evaluate(() => [...document.querySelectorAll(".join-row")].find((r) => r.innerText.includes("QA MC Two Classes"))?.scrollIntoView({ block: "center" }));
  await shot("3-join-blocked");
  await p.keyboard.press("Escape");
  await wait(600);

  // back on: the two-class character can join again
  await goLibrary();
  await p.evaluate(() => { const t = document.querySelector(".sess-toggle"); if (t?.getAttribute("aria-expanded") === "false") t.click(); });
  await wait(500);
  await clickText(".sess-card", SESSION);
  await wait(2500);
  if (phone && (await box()) === null) {
    await p.evaluate(() => document.querySelector(".drawer-toggle, [aria-label*='session' i][aria-expanded]")?.click());
    await wait(600);
  }
  await p.evaluate(() => [...document.querySelectorAll(".session-multi input")].find((x) => x.closest(".session-multi").offsetParent)?.click());
  await wait(2000);
  check((await dbValue()) === true, "ticking it again saves “allowed”");
  rows = await join();
  check(rows.some((r) => r.text.includes("QA MC Two Classes") && !r.disabled), "then the two-class character can join");
  await p.keyboard.press("Escape");
  check(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "no sideways scroll");
} catch (e) {
  check(false, "the run finished: " + e.message);
} finally {
  if (errors.length) results.push([false, "page errors"]);
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  await db.auth.signOut({ scope: "local" });
  console.log("cleaned:", (await cleanupQA().catch(() => [])).length);
  console.log(`${results.filter((r) => r[0]).length} of ${results.length} checks passed`);
}
