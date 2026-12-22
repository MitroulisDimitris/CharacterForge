// Browser check of the "alive" picks (docs/alive-plan.md): touch, embers, cascade, lines, tags, class look.
//   node scripts/qa-alive.mjs [light] [phone] [still] [rec] [http://localhost:5199]   → test-results/alive/
// `still` = the device asks for reduced motion; `rec` = also films the motions (webm, needs ffmpeg).
// The test account plays, the second test account is the DM who awards a level.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const has = (x) => args.includes(x);
const light = has("light"), phone = has("phone"), quiet = has("still"), rec = has("rec");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/alive/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}${quiet ? "-still" : ""}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const SESSION = "QA Alive Session";
let failed = 0;
const check = (ok, what) => (ok || failed++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const errors = [];

// ---------------------------------------------------------------- a DM who awards a level
const client = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const player = client(), dm = client();
for (const [c, e, pw] of [[player, env.CF_TEST_EMAIL, env.CF_TEST_PASSWORD], [dm, env.CF_TEST2_EMAIL, env.CF_TEST2_PASSWORD]]) {
  const { error } = await c.auth.signInWithPassword({ email: e, password: pw });
  if (error) throw new Error("login: " + error.message);
}
await cleanupQA();
await dm.from("sessions").delete().eq("name", SESSION);
const SORC = { edition: "2014", name: "QA Alive Mirela", species: "halfElf", background: "sage14", cls: "sorcerer", subclass: "draconic", level: 3, classSkills: ["arcana", "deception"], cantrips: ["Fire Bolt"], prepared: ["Shield"], metamagic: [], base: { STR: 8, DEX: 14, CON: 14, INT: 10, WIS: 12, CHA: 15 } };
const TOP = { ...SORC, name: "QA Alive Torvek", species: "dwarf14", lineage: "hill", cls: "cleric", subclass: "life", level: 10, classSkills: ["insight", "religion"], cantrips: [], prepared: [] };
const ids = [];
for (const c of [SORC, TOP]) {
  const id = `qa-alive-${ids.length}-${Date.now().toString(36)}`;
  ids.push(id);
  const { error } = await player.from("characters").insert({ id, system: "dnd2014", books: BOOKS, data: c });
  if (error) throw error;
}
const { data: session, error: sErr } = await dm.from("sessions").insert({ name: SESSION, system: "dnd2014", books: BOOKS, level: 3 }).select("id").single();
if (sErr) throw sErr;
const { data: code } = await dm.rpc("session_code", { sid: session.id });
const joined = await player.rpc("join_session", { code, char_id: ids[0], copy: SORC, copy_pending: [], copy_summary: { name: SORC.name, identity: "Half-Elf · Sorcerer", level: 3, system: "dnd2014" } });
if (joined.error) throw joined.error;
const award = await dm.rpc("award_level", { sid: session.id, mid: null });
if (award.error) throw award.error;
const userId = (await player.auth.getUser()).data.user.id;

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text().slice(0, 300)));
  p.on("dialog", (d) => d.accept());
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  if (quiet) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  await p.reload({ waitUntil: "networkidle2" });
  await p.type('input[type="email"]', env.CF_TEST_EMAIL);
  await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
  await p.click('button[type="submit"]');
  await p.waitForSelector(".hero-cards, .main-nav-link", { timeout: 20000 });
  await wait(2000);
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + ".png") });
  const click = async (sel, re) => {
    const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent.trim() || x.getAttribute("aria-label") || "") && x.getBoundingClientRect().width > 0) ?? null, sel, re.source)).asElement();
    if (!h) throw new Error(`nothing to click: ${sel} ${re}`);
    await h.evaluate((e) => e.scrollIntoView({ block: "nearest" }));
    await h.click();
  };
  const cardText = (name) => p.evaluate((n) => [...document.querySelectorAll(".hero-card")].find((c) => c.textContent.includes(n))?.innerText.replace(/\s+/g, " ") ?? "", name);
  const film = async (name, f) => {
    if (!rec) return f();
    const s = await p.screencast({ path: path.join(OUT, name + ".webm") });
    await wait(250);
    await f();
    await s.stop();
  };
  const sideways = () => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  const back = async () => (await click(".hero-back", /./), await wait(900));

  // ---------------------------------------------------------------- tags
  check(/Level up ready/.test(await cardText("Mirela")), "the DM's award shows the Level up ready tag");
  check(!/Level up ready/.test(await cardText("Torvek")), "no such tag on the other character");
  check(!/\bNew\b/.test(await cardText("Mirela")), "no New tag on a character that wasn't just made");
  await shot("1-library");
  // make a character: the draft is put at the review step
  await p.evaluate((d) => localStorage.setItem("character-forge:creation-draft", JSON.stringify(d)), { userId, system: "dnd2014", books: BOOKS, char: { ...SORC, name: "QA Alive Fresh", level: 1, subclass: "draconic" }, step: 99, visited: [0], saved: Date.now() });
  await click("button", /New character$/);
  await wait(900);
  await click("button", /^Continue/);
  await wait(900);
  await click("button", /^Create character$/);
  await wait(1200);
  await back();
  check(/\bNew\b/.test(await cardText("Fresh")), "a character just made is tagged New");
  await shot("2-new");
  await click(".hero-card-open", /Fresh/);
  await wait(900);
  await back();
  check((await cardText("Fresh")) !== "" && !/\bNew\b/.test(await cardText("Fresh")), "New is gone after the first open");

  // ---------------------------------------------------------------- the character's page
  await click(".hero-card-open", /Mirela/);
  await p.evaluate(() => window.scrollTo(0, 0)); // on a phone the page opens as far down as the list was
  await wait(3000);
  await shot("3-sheet-level3");
  check(!(await sideways()), "no sideways scroll on the sheet");
  const drawn = () =>
    p.evaluate(() => {
      const c = document.querySelector(".embers canvas");
      if (!c?.width) return 0;
      const a = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < a.length; i += 4) if (a[i] > 60) n++;
      return n;
    });
  // the brightest of a few looks: a phone's bar holds only a handful at level 3
  let low = 0;
  for (let i = 0; i < 12; i++) (low = Math.max(low, await drawn()), await wait(250));
  check(quiet ? low === 0 : low > 0, quiet ? "no embers with reduced motion" : `embers at level 3 (${low} px lit)`);
  const hp = () => p.evaluate(() => document.querySelector(".play-hp-num strong").textContent);
  const start = Number(await hp());
  if (phone) await click(".hero-side-toggle", /Details/).catch(() => {});
  await wait(500);
  const seen = [];
  await film("hp", async () => {
    await p.type(".play-amount input", "9");
    await click(".play-hp-btns button", /^Damage/);
    for (let i = 0; i < 8; i++) (seen.push(Number(await hp())), await wait(60));
    await wait(700);
  });
  check(Number(await hp()) === start - 9, `9 damage: ${start} → ${await hp()}`);
  check(quiet ? seen.every((x) => x === start - 9) : seen.some((x) => x < start && x > start - 9), `the number ${quiet ? "changes at once" : "counts down"} (${seen.join(" ")})`);
  await p.type(".play-amount input", "9");
  await click(".play-hp-btns button", /^Heal/);
  await wait(900);
  check(Number(await hp()) === start, "and healed back");
  if (phone) await click(".hero-side-toggle", /Close/).catch(() => {});
  await wait(400);
  await film("slots", async () => {
    const pip = await p.$(".in-play .pip.slot.on");
    await pip.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await wait(300);
    await (await p.$$(".in-play .pip.slot.on"))[1].click();
    await wait(700);
  });
  check((await p.$$(".in-play .pip.slot:not(.on)")).length > 0, "slots spent");
  await shot("4-slots");
  await p.evaluate(() => window.scrollTo(0, 0));
  await film("cascade", async () => (await click('[role="tab"]', /^Abilities/), await wait(1200)));
  await shot("5-abilities");
  await click('[role="tab"]', /^(Race|Species)/);
  await wait(1000);
  await p.evaluate(() => { const real = Element.prototype.animate; window.__stamps = 0; Element.prototype.animate = function (f, o) { if (o?.pseudoElement === "::after") window.__stamps++; return real.call(this, f, o); }; });
  await film("stamp", async () => (await click(".option", /^Dwarf/), await wait(900)));
  check((await p.evaluate(() => window.__stamps)) === (quiet ? 0 : 1), quiet ? "no stamp with reduced motion" : "the check is stamped on");
  await shot("6-race");
  check(!(await sideways()), "no sideways scroll on the race tab");
  const options = await p.evaluate(() => { const o = document.querySelector(".option.on"); const r = o.getBoundingClientRect(); return [r.width, getComputedStyle(o, "::after").width]; });
  check(options[1] === "24px", "the picked option carries the check");

  // a slow phone: how long a frame takes with the embers on
  const cdp = await p.createCDPSession();
  await p.evaluate(() => window.scrollTo(0, 0));
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const fps = await p.evaluate(() => new Promise((res) => { let n = 0, worst = 0, last = performance.now(); const t0 = last; const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; t - t0 < 3000 ? requestAnimationFrame(f) : res([Math.round((n * 1000) / (t - t0)), Math.round(worst)]); }; requestAnimationFrame(f); }));
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  check(fps[0] >= 50, `6× slower processor: ${fps[0]} pictures a second, longest wait ${fps[1]} ms`);

  await back();
  await click(".hero-card-open", /Torvek/);
  await wait(4000);
  await shot("7-sheet-level10");
  await p.evaluate(() => window.scrollTo(0, 0)); // off screen the embers rest
  let high = 0;
  for (let i = 0; i < 12; i++) (high = Math.max(high, await drawn()), await wait(250));
  if (!quiet) check(phone ? high > 0 : high > low * 1.5, `more embers at level 10 (${high} px lit)`);
  if (rec) await film("embers", () => wait(2500));
  await back();

  // ---------------------------------------------------------------- a search with no match
  if (phone) { await p.click(".menu-btn"); await wait(500); }
  await click(".main-nav-link", /^Wiki/);
  await wait(2500);
  const lines = [];
  for (let i = 0; i < 3; i++) {
    const box = await p.$('input[type="search"], .wiki input');
    await box.click({ clickCount: 3 });
    await box.type("grobnarq");
    await wait(900);
    lines.push(await p.evaluate(() => document.querySelector(".voice")?.textContent ?? ""));
    if (i === 0) await shot("8-search");
    await box.click({ clickCount: 3 });
    await p.keyboard.press("Backspace");
    await wait(500);
  }
  check(lines.every((l) => /grobnarq/.test(l)) && lines[0] !== lines[1] && lines[1] !== lines[2], `the lines take turns: ${lines.join(" | ")}`);
} catch (e) {
  check(false, "stopped: " + e.message);
} finally {
  check(!errors.length, errors.length ? "errors:\n" + [...new Set(errors)].join("\n") : "no page errors");
  await b.close();
  await dm.from("sessions").delete().eq("name", SESSION);
  console.log("cleaned:", (await cleanupQA()).length, failed ? `· ${failed} FAILED` : "· all passed");
}
