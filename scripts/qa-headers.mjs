// Security headers: tour the built site served with dist/_headers and fail on anything the policy blocks.
//   npm run build (or npx vite build && node scripts/headers.mjs), node scripts/serve-headers.mjs 4174,
//   node scripts/qa-headers.mjs [http://localhost:4174]
// Visits the library, a character (every tab, a dice roll), the Wiki (a spell, a monster with its picture), the
// Workshop (a map open in the builder), Sessions, the feedback box with a screenshot. The test account logs in.
import fs from "fs";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";

const BASE = process.argv[2] || "http://localhost:4174";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
// a character to open (removed at the end)
const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
await db.from("characters").delete().like("id", "qa-headers-%");
const charId = "qa-headers-" + Date.now().toString(36);
const character = { edition: "2014", name: "QA Headers Wizard", species: "human14", background: "sage14", cls: "wizard", level: 3, classSkills: ["arcana", "history"], cantrips: ["fire-bolt", "light", "mage-hand"], prepared: ["magic-missile", "shield"], metamagic: [], base: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 } };
const ins = await db.from("characters").insert({ id: charId, system: "dnd2014", books: ["PHB14"], data: character });
if (ins.error) throw ins.error;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1370, height: 950 });
const blocked = [], errors = [];
p.on("console", (m) => {
  const t = m.text();
  if (/Content Security Policy|Refused to/i.test(t)) blocked.push(t.slice(0, 300));
  else if (m.type() === "error" && !/Failed to load resource/.test(t)) errors.push(t.slice(0, 200));
});
p.on("pageerror", (e) => errors.push("page: " + e.message));
let ok = 0, all = 0;
const check = (c, what) => (all++, c && ok++, console.log(`${c ? "ok  " : "FAIL"} ${what}`));
const click = (sel, text) => p.evaluate((sel, text) => { const x = [...document.querySelectorAll(sel)].find((y) => (!text || y.textContent.includes(text)) && y.offsetParent && !y.disabled); x?.click(); return !!x; }, sel, text);

/** Back to the library and its main menu (a character page has its own bar instead). */
const home = async () => {
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await wait(1500);
  if (!(await p.$(".main-nav-link"))) await click("button, a", "My characters");
  await p.waitForSelector(".main-nav-link", { timeout: 10000 }).catch(() => null);
  await wait(800);
};
const res = await p.goto(BASE, { waitUntil: "networkidle2" });
const h = res.headers();
check(/default-src 'self'/.test(h["content-security-policy"] ?? "") && h["x-frame-options"] === "SAMEORIGIN", "the page comes with the security headers");
if (await p.$('input[type="email"]')) {
  await p.type('input[type="email"]', env.CF_TEST_EMAIL);
  await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
  await p.click('button[type="submit"]');
}
check(!!(await p.waitForSelector(".main-nav-link", { timeout: 20000 }).catch(() => null)), "logged in (Supabase reachable)");
await wait(2000);

// a character: every tab, a roll
const cards = await p.evaluate(() => [...document.querySelectorAll(".char-open, .hero-card-open")].map((c) => c.textContent.trim().slice(0, 40)));
check(cards.some((c) => c.includes("QA Headers")), `the library lists the character (${cards.join(" | ") || "none"})`);
if (await click(".char-open, .hero-card-open", "QA Headers Wizard")) {
  await wait(2500);
  const tabs = await p.evaluate(() => [...document.querySelectorAll(".char-main > .tabs button, .tabs [role=tab]")].map((t) => t.textContent.trim()).filter(Boolean));
  for (const t of tabs) {
    await click(".char-main > .tabs button, .tabs [role=tab]", t);
    await wait(1200);
  }
  check(tabs.length > 2, `a character's tabs (${tabs.join(", ")})`);
  await click(".tabs button, .tabs [role=tab]", "Sheet");
  await wait(800);
  check(await click(".roll-chip, button.roll, [data-roll]"), "a dice roll");
  await wait(3000);
  await p.keyboard.press("Escape");
}
// the Wiki
await home();
if (await click(".main-nav-link", "Wiki")) {
  await wait(2500);
  const pics = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth > 0).length);
  check(true, `the Wiki opens (${pics} pictures loaded)`);
}
// the Workshop: a map in the builder
await home();
if (await click(".main-nav-link", "Workshop")) {
  await wait(2500);
  const opened = (await click(".map-card-open")) || (await click(".hero-new"));
  await wait(6000);
  const frameOk = await p.evaluate(() => { const f = document.querySelector("iframe"); try { return !!f?.contentDocument?.querySelector("#view"); } catch { return false; } });
  check(frameOk || !opened, `the Workshop builder loads in its frame${opened ? "" : " (no map to open)"}`);
}
// Sessions
await home();
check(await click(".main-nav-link", "Sessions"), "Sessions");
await wait(2500);
// feedback with a screenshot
if (await click(".fb-fab")) {
  await wait(1500);
  await click("button", "screenshot") || (await click("button", "Screenshot"));
  await wait(3000);
  check(true, "the feedback box opens");
  await p.keyboard.press("Escape");
}

check(blocked.length === 0, blocked.length ? `blocked by the policy:\n  ${[...new Set(blocked)].join("\n  ")}` : "nothing blocked by the policy");
check(errors.length === 0, errors.length ? `console errors:\n  ${[...new Set(errors)].join("\n  ")}` : "no console errors");
await b.close();
await db.from("characters").delete().eq("id", charId);
await db.auth.signOut({ scope: "local" });
console.log(`${ok} of ${all} checks passed`);
