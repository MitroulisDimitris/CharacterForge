// Browser check of the hover picks (docs/alive-plan.md, ideas 8–13): torchlight, lift, HP preview, slots, tab line, class icons, moods,
// spells in their element, seats at the table.
//   node scripts/qa-hover.mjs [light] [still] [rec] [http://localhost:5199]   → test-results/hover/
// `still` = reduced motion; `rec` = also films (webm). The test account plays, the second test account is the DM.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const has = (x) => args.includes(x);
const light = has("light"), quiet = has("still"), rec = has("rec");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/hover/${light ? "light" : "dark"}${quiet ? "-still" : ""}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const SESSION = "QA Hover Session";
let failed = 0;
const check = (ok, what) => (ok || failed++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const errors = [];

const client = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const player = client(), dm = client();
for (const [c, e, pw] of [[player, env.CF_TEST_EMAIL, env.CF_TEST_PASSWORD], [dm, env.CF_TEST2_EMAIL, env.CF_TEST2_PASSWORD]]) {
  const { error } = await c.auth.signInWithPassword({ email: e, password: pw });
  if (error) throw new Error("login: " + error.message);
}
await cleanupQA();
await dm.from("sessions").delete().eq("name", SESSION);
const SORC = { edition: "2014", name: "QA Hover Mirela", species: "halfElf", background: "sage14", cls: "sorcerer", subclass: "draconic", level: 5, classSkills: ["arcana", "deception"], cantrips: ["Fire Bolt", "Ray of Frost", "Shocking Grasp", "Chill Touch", "Poison Spray"], prepared: ["Shield", "Burning Hands", "Chromatic Orb", "Fireball", "Lightning Bolt"], metamagic: [], base: { STR: 8, DEX: 14, CON: 14, INT: 10, WIS: 12, CHA: 15 } };
const BARB = { ...SORC, name: "QA Hover Torvek", species: "dwarf14", lineage: "hill", cls: "barbarian", subclass: "berserker", level: 3, classSkills: ["athletics", "perception"], cantrips: [], prepared: [] };
const ids = [];
for (const c of [SORC, BARB]) {
  const id = `qa-hover-${ids.length}-${Date.now().toString(36)}`;
  ids.push(id);
  const { error } = await player.from("characters").insert({ id, system: "dnd2014", books: BOOKS, data: c });
  if (error) throw error;
}
const { data: session, error: sErr } = await dm.from("sessions").insert({ name: SESSION, system: "dnd2014", books: BOOKS, level: 5 }).select("id").single();
if (sErr) throw sErr;
const { data: code } = await dm.rpc("session_code", { sid: session.id });
const joined = await player.rpc("join_session", { code, char_id: ids[0], copy: SORC, copy_pending: [], copy_summary: { name: SORC.name, identity: "Half-Elf · Sorcerer", level: 5, system: "dnd2014" } });
if (joined.error) throw joined.error;
const { data: seat } = await player.from("session_members").select("id").eq("session_id", session.id).single();

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const open = async (email, password) => {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text().slice(0, 300)));
  p.on("dialog", (d) => d.accept());
  await p.setViewport({ width: 1370, height: 900 });
  if (quiet) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  await p.reload({ waitUntil: "networkidle2" });
  await p.type('input[type="email"]', email);
  await p.type('input[type="password"]', password);
  await p.click('button[type="submit"]');
  await p.waitForSelector(".hero-cards, .main-nav-link, .empty", { timeout: 20000 });
  await wait(2000);
  const get = async (sel, re = /^/) => {
    const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent.trim() || x.getAttribute("aria-label") || "") && x.getBoundingClientRect().width > 0) ?? null, sel, re.source)).asElement();
    if (!h) throw new Error(`not there: ${sel} ${re}`);
    await h.evaluate((e) => e.scrollIntoView({ block: "center" }));
    return h;
  };
  return {
    p,
    get,
    click: async (sel, re) => (await get(sel, re)).click(),
    // a page still loading slides things away from under the pointer: point again until it holds
    point: async (sel, re) => {
      for (let i = 0; i < 6; i++) {
        const h = await get(sel, re);
        await h.hover();
        await wait(250);
        if (await h.evaluate((e) => e.matches(":hover"))) return;
      }
      throw new Error(`can't point at ${sel} ${re}`);
    },
    away: () => p.mouse.move(1365, 5),
    shot: (n) => p.screenshot({ path: path.join(OUT, n + ".png") }),
    css: (sel, prop, pseudo) => p.evaluate((s, k, ps) => getComputedStyle(document.querySelector(s), ps ?? undefined)[k], sel, prop, pseudo),
    film: async (name, f) => {
      if (!rec) return f();
      const s = await p.screencast({ path: path.join(OUT, name + ".webm") });
      await wait(200);
      try {
        await f();
      } finally {
        await s.stop();
      }
    },
  };
};
try {
  const A = await open(env.CF_TEST_EMAIL, env.CF_TEST_PASSWORD);
  const { p, click, point, away, shot, css, film } = A;
  // ---------------------------------------------------------------- lift and class icons
  await point(".hero-card-open", /Torvek/);
  await wait(500);
  const lift = await p.evaluate(() => new DOMMatrix(getComputedStyle([...document.querySelectorAll(".hero-card")].find((c) => /Torvek/.test(c.textContent))).transform).m42);
  check(quiet ? lift === 0 : lift === -5, `a card rises (${lift}px)`);
  await point(".hero-card .crest", /^/);
  await film("icon", () => wait(1500));
  await shot("1-library");
  const swings = await p.evaluate(() => [...document.querySelectorAll(".class-icon path")].map((x) => getComputedStyle(x).animationName).filter((n) => n !== "none"));
  check(quiet ? !swings.length : swings.length === 1, `only the class icon pointed at moves (${swings})`);

  // ---------------------------------------------------------------- moods, HP preview, slots
  await click(".hero-card-open", /Mirela/);
  await wait(2500);
  const mood = () => p.evaluate(() => document.querySelector(".crest-btn .crest").className.match(/mood-\w+/)?.[0]);
  check((await mood()) === "mood-ok", "a healthy hero: " + (await mood()));
  const hp = () => p.evaluate(() => Number(document.querySelector(".play-hp-num strong").textContent));
  const start = await hp();
  await p.type(".play-amount input", String(Math.ceil(start * 0.55)));
  await point(".play-hp-btns button", /^Damage/);
  await wait(300);
  const peek = await p.evaluate(() => [document.querySelector(".hp-peek.loss")?.getBoundingClientRect().width ?? 0, document.querySelector(".hp-bar").getBoundingClientRect().width, document.querySelector(".hp-then")?.textContent, document.querySelector(".play-hp-num strong").textContent]);
  check(Math.abs(peek[0] / peek[1] - Math.ceil(start * 0.55) / start) < 0.02 && Number(peek[3]) === start, `pointing at Damage shows the loss, nothing taken yet (${peek[2]})`);
  await shot("2-hp-preview");
  await click(".play-hp-btns button", /^Damage/);
  await wait(900);
  check((await mood()) === "mood-hurt", "half gone: " + (await mood()));
  check((await p.$(".hp-peek")) === null, "the preview goes with the click");
  await film("mood-hurt", () => wait(2500));
  await p.type(".play-amount input", String(Math.ceil((await hp()) * 0.6)));
  await click(".play-hp-btns button", /^Damage/);
  await wait(900);
  check((await mood()) === "mood-low", "close to death: " + (await mood()));
  await away();
  await film("mood-low", () => wait(5000));
  await shot("3-low");
  await p.type(".play-amount input", "99");
  await click(".play-hp-btns button", /^Heal/);
  await wait(700);
  await click(".inspiration-pill", /Inspiration/);
  await wait(300);
  check((await mood()) === "mood-inspired", "inspired: " + (await mood()));
  await film("mood-inspired", () => wait(2500));
  const pips = await p.$$(".in-play .pool:has(.pip.slot) .pip.on");
  await pips[1].evaluate((e) => e.scrollIntoView({ block: "center" }));
  for (let i = 0; i < 6 && !(await pips[1].evaluate((e) => e.matches(":hover"))); i++) (await pips[1].hover(), await wait(300));
  const dashed = await p.evaluate(() => [...document.querySelector(".in-play .pool:has(.pip.slot) .pool-pips").children].map((x) => getComputedStyle(x).borderTopStyle));
  check(dashed[0] === "solid" && dashed.slice(1).every((x) => x === "dashed"), `slots show what a tap would spend (${dashed})`);
  await shot("4-slots");

  // ---------------------------------------------------------------- tab line
  await p.evaluate(() => window.scrollTo(0, 0));
  await film("tabs", async () => {
    await point('.tabs [role="tab"]', /^Actions/);
    await wait(400);
    await point('.tabs [role="tab"]', /^Class/);
    await wait(500);
    const at = await p.evaluate(() => { const n = document.querySelector(".tabs"), t = [...n.children].find((x) => /^Class/.test(x.textContent)); return [n.classList.contains("lined"), n.style.getPropertyValue("--line-x"), t.offsetLeft + "px"]; });
    check(quiet ? !at[0] : at[0] && at[1] === at[2], `the line is under the tab pointed at (${at})`);
    await shot("5-tabs");
    await away();
    await wait(600);
  });
  check(!(await p.evaluate(() => document.querySelector(".tabs").classList.contains("lined"))), "and goes back");

  // ---------------------------------------------------------------- spells
  await click('.tabs [role="tab"]', /^Spells/);
  await wait(1200);
  await click(".spell-views button", /^Your spells/).catch(() => {});
  await wait(600);
  for (const name of ["Fire Bolt", "Ray of Frost", "Shocking Grasp", "Chill Touch", "Poison Spray", "Fireball"]) {
    await film("spell-" + name.replace(/ /g, "-"), async () => {
      await point(".spell-row summary", new RegExp(name));
      await wait(1300);
    });
    const lit = await p.evaluate(() => { const c = document.querySelector(".el-fx canvas"); if (!c) return 0; const a = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 12) n++; return n; });
    check(quiet ? lit === 0 : lit > 0, `${name} wakes up (${lit} px)`);
    await shot("6-" + name.replace(/ /g, "-"));
  }
  await away();
  await wait(1800);
  check((await p.$(".el-fx canvas")) === null, "and dies down when the pointer leaves");
  await click(".spell-views button", /^Learn/);
  await wait(900);
  await point(".spell-list li", /Fire Bolt/);
  await wait(900);
  await shot("7-learn");

  // ---------------------------------------------------------------- torchlight
  await click('.tabs [role="tab"]', /^(Race|Species)/);
  await wait(1200);
  await film("torch", async () => {
    const box = await (await A.get(".option-grid .option", /^Elf/)).boundingBox();
    for (let i = 0; i < 30; i++) (await p.mouse.move(box.x + 20 + i * 5, box.y + box.height * (0.3 + (i % 10) * 0.05)), await wait(30));
    await wait(200);
  });
  const torch = await p.evaluate(() => [...document.querySelectorAll(".option-grid.torch .option")].filter((o) => o.style.getPropertyValue("--mx")).length);
  check(quiet ? torch === 0 : torch > 3, `the pointer lights the race cards (${torch})`);
  await shot("8-torch");
  await away();

  // ---------------------------------------------------------------- the raging barbarian
  await click(".hero-back", /^/);
  await wait(900);
  await click(".hero-card-open", /Torvek/);
  await wait(2000);
  const rage = await (await A.get(".pool", /^Rage/)).$(".pip.on:last-of-type");
  await rage.click();
  await wait(700);
  check((await mood()) === "mood-raging", "a use of Rage starts the rage: " + (await mood()));
  check(/Raging/.test(await p.evaluate(() => document.querySelector(".play-status").textContent)), "the Status line says Raging");
  await p.evaluate(() => window.scrollTo(0, 0));
  await away();
  await film("mood-raging", () => wait(3000));
  await shot("9-raging");
  await click(".play-status", /^/);
  await wait(500);
  await click(".status-body button", /^End$/);
  await click(".status-modal .modal-foot button", /Done/);
  await wait(300);
  check((await mood()) === "mood-ok", "End ends it: " + (await mood()));

  // ---------------------------------------------------------------- Wiki
  await click(".hero-back", /^/);
  await wait(900);
  await click(".main-nav-link", /^Wiki/);
  await wait(1500);
  await point(".wiki-card", /^Spells/);
  await wait(400);
  await shot("10-wiki");
  await click(".wiki-card", /^Spells/);
  await wait(2500);
  await point(".mon-row.spell-row", /Acid Splash/);
  await wait(900);
  await shot("11-wiki-spells");

  // ---------------------------------------------------------------- the DM's table
  const D = await open(env.CF_TEST2_EMAIL, env.CF_TEST2_PASSWORD);
  await D.click(".sess-card, .sess-tr", new RegExp(SESSION));
  await wait(2500);
  await D.click(".tabs button", /^Party/);
  await wait(3500);
  await D.p.evaluate(() => { const real = Element.prototype.animate; window.__played = []; Element.prototype.animate = function (f, o) { window.__played.push(this.className); return real.call(this, f, o); }; });
  for (const [total, flag] of [[14, null], [20, "nat20"], [1, "nat1"]]) {
    await D.film("seat-" + total, async () => {
      const { error } = await player.from("session_rolls").insert({ session_id: session.id, member_id: seat.id, label: "Dexterity check", total, unit: "", detail: `d20 (${total})`, flag });
      if (error) throw error;
      await D.p.waitForFunction((t) => document.querySelector(".seat-bubble b")?.textContent === String(t), { timeout: 9000 }, total);
      await wait(1100);
      await D.shot("12-seat-" + total);
      await wait(1700);
    });
  }
  const played = await D.p.evaluate(() => window.__played.filter((x) => /seat-bubble/.test(x)).length);
  check(quiet ? played === 0 : played === 3, `three rolls pop over the seat (${played})`);
} catch (e) {
  check(false, "stopped: " + e.message);
} finally {
  check(!errors.length, errors.length ? "errors:\n" + [...new Set(errors)].join("\n") : "no page errors");
  await b.close();
  await dm.from("sessions").delete().eq("name", SESSION);
  console.log("cleaned:", (await cleanupQA()).length, failed ? `· ${failed} FAILED` : "· all passed");
}
