// Browser check of the Settings page and the Dark backgrounds (docs/alive-plan.md): every setting is used and does what it says.
//   node scripts/qa-settings.mjs [phone] [http://localhost:5199]   → test-results/settings/
// Uses the test account; its play settings are put back at the end. Also measures text contrast on each background, on the real pixels.
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const phone = args.includes("phone");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/settings/${phone ? "phone" : "pc"}`;
fs.mkdirSync(OUT, { recursive: true });
const DOWN = fs.mkdtempSync(path.join(os.tmpdir(), "cf-settings-"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, what) => (ok || failed++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const errors = [];

const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const login = await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
if (login.error) throw login.error;
await cleanupQA();
const me = login.data.user.id;
const was = await db.from("profiles").select("settings").eq("id", me).single();
const column = !was.error;
console.log(column ? "profiles.settings is there: checking that choices follow the account" : "profiles.settings isn't there yet: checking the device copy only");
if (column) await db.from("profiles").update({ settings: {} }).eq("id", me);
const { error: cErr } = await db.from("characters").insert({
  id: `qa-set-${Date.now().toString(36)}`, system: "dnd2014", books: ["PHB14", "XGE", "TCE"],
  data: { edition: "2014", name: "QA Settings Bram", species: "human", background: "soldier14", cls: "fighter", level: 2, classSkills: ["athletics", "perception"], fightingStyle: "defense", base: { STR: 15, DEX: 13, CON: 14, INT: 8, WIS: 12, CHA: 10 } },
});
if (cErr) throw cErr;

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const device = async () => {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  p.on("console", (m) => m.type() === "error" && !/status of 400/.test(m.text()) && errors.push("console: " + m.text().slice(0, 300)));
  p.on("dialog", (d) => d.accept());
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  const pics = [];
  p.on("request", (r) => /backgrounds\/\w+.*\.webp/.test(r.url()) && pics.push(r.url().match(/(\w+)[^/]*\.webp/)[1]));
  await p.evaluateOnNewDocument(() => {
    window.__locks = 0;
    const lock = () => ({ released: false, release() { if (!this.released) window.__locks--; this.released = true; return Promise.resolve(); } });
    Object.defineProperty(navigator, "wakeLock", { value: { request: () => (window.__locks++, Promise.resolve(lock())) }, configurable: true });
  });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.type('input[type="email"]', env.CF_TEST_EMAIL);
  await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
  await p.click('button[type="submit"]');
  await p.waitForSelector(".hero-cards", { timeout: 20000 });
  await wait(1500);
  const click = async (sel, re = /^/) => {
    const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent.trim() || x.getAttribute("aria-label") || "") && x.getBoundingClientRect().width > 0) ?? null, sel, re.source)).asElement();
    if (!h) throw new Error(`not there: ${sel} ${re}`);
    await h.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await h.click();
    await wait(350);
  };
  const root = (k) => p.evaluate((k) => document.documentElement.dataset[k], k);
  const menu = async () => phone && (await click(".menu-btn"), await wait(300));
  return {
    p, click, root, pics,
    settings: async (tab) => (await menu(), await click(".settings-link"), await p.waitForSelector(".set-panel"), await wait(300), tab && (await click(".settings [role=tab]", tab))),
    home: async () => (await menu(), await click(".main-nav-link", /^My characters/), await p.waitForSelector(".hero-cards"), await wait(900)),
    shot: (n) => p.screenshot({ path: path.join(OUT, n + ".png") }),
    wide: () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    has: (sel, re) => p.evaluate((s, r) => [...document.querySelectorAll(s)].some((e) => new RegExp(r).test(e.textContent)), sel, re.source),
  };
};

/** Text whose colour is under 4.5:1 (3:1 when big) against the pixels really behind it: the average there, and the least good tenth. */
async function contrast(p) {
  const texts = await p.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()); ) {
      const t = n.textContent.trim(), e = n.parentElement;
      if (!t || !e || e.closest("[aria-hidden=true], button:disabled, .brand")) continue;
      const cs = getComputedStyle(e), range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width < 2 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || cs.visibility === "hidden") continue;
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (!top || !(e.contains(top) || top.contains(e))) continue;
      const m = cs.color.match(/[\d.]+/g).map(Number);
      if (/^color\(srgb/.test(cs.color)) for (let i = 0; i < 3; i++) m[i] *= 255;
      const size = parseFloat(cs.fontSize);
      out.push({ t: t.slice(0, 40), cls: e.className?.toString().slice(0, 40), c: m, big: size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700), r: [r.x, r.y, r.width, r.height] });
    }
    return out;
  });
  const style = await p.addStyleTag({ content: "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}" });
  await wait(100);
  const png = await p.screenshot({ encoding: "base64" });
  await style.evaluate((s) => s.remove());
  return p.evaluate(async (png, texts) => {
    const img = new Image();
    img.src = "data:image/png;base64," + png;
    await img.decode();
    const k = img.width / innerWidth, cv = document.createElement("canvas");
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const lum = (r, gr, bl) => [r, gr, bl].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bad = [];
    for (const x of texts) {
      const [l, t, w, h] = x.r.map((v) => Math.round(v * k));
      const d = g.getImageData(l, t, Math.max(1, w), Math.max(1, h)).data, all = [];
      for (let i = 0; i < d.length; i += 16) {
        const a = x.c[3] ?? 1, bg = [d[i], d[i + 1], d[i + 2]], fg = lum(...[0, 1, 2].map((j) => x.c[j] * a + bg[j] * (1 - a))), b = lum(...bg);
        all.push((Math.max(fg, b) + 0.05) / (Math.min(fg, b) + 0.05));
      }
      all.sort((a, b) => a - b);
      const low = all[Math.floor(all.length * 0.1)];
      if (low < (x.big ? 3 : 4.5)) bad.push(`${low.toFixed(2)} "${x.t}" .${x.cls}`);
    }
    return { n: texts.length, bad };
  }, png, texts);
}

try {
  const A = await device();
  const { p, click, root, settings, home, shot, wide, has } = A;
  // ---- Look
  check((await root("bg")) === "charred" && (await root("theme")) === "dark", "a new device starts on Dark, Charred page");
  check(!(await p.$(".ui-size, .set-size")), "the size buttons are out of the sidebar");
  check([...new Set(A.pics)].join() === "charred", `only the picked picture is loaded (${[...new Set(A.pics)].join() || "none"})`);
  await settings();
  await shot("look");
  check((await wide()) <= 0, "no sideways scroll");
  for (const [name, id] of [["Old leather", "leather"], ["Dungeon wall", "stone"], ["Plain", "plain"], ["Charred page", "charred"]]) {
    await click(".set-bg", new RegExp(name));
    check((await root("bg")) === id, `background: ${name}`);
    await wait(300);
    let r = await contrast(p);
    check(!r.bad.length, `  Settings: ${r.n} texts readable${r.bad.length ? "\n      " + r.bad.join("\n      ") : ""}`);
    await home();
    await shot(`home-${id}`);
    r = await contrast(p);
    check(!r.bad.length, `  My characters: ${r.n} texts readable${r.bad.length ? "\n      " + r.bad.join("\n      ") : ""}`);
    await click(".hero-card-open", /QA Settings/);
    await p.waitForSelector(".char-main");
    await wait(1400);
    await shot(`sheet-${id}`);
    r = await contrast(p);
    check(!r.bad.length, `  sheet: ${r.n} texts readable${r.bad.length ? "\n      " + r.bad.join("\n      ") : ""}`);
    await click(".hero-back, .char-back, .back-label");
    await p.waitForSelector(".hero-cards");
    await wait(600);
    await settings();
  }
  await click(".set-seg button", /^Light$/);
  await wait(900);
  check((await root("theme")) === "light" && !(await p.$(".set-bgs")), "Light: on, and the Dark backgrounds are gone from the page");
  await shot("look-light");
  const lr = await contrast(p);
  check(!lr.bad.length, `  Light: ${lr.n} texts readable${lr.bad.length ? "\n      " + lr.bad.join("\n      ") : ""}`);
  await click(".set-seg button", /^Match device$/);
  for (const v of ["dark", "light", "dark"]) {
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: v }]);
    await wait(900);
    check((await root("theme")) === v, `Match device follows it to ${v}`);
  }
  await p.emulateMediaFeatures([]);
  await click(".set-seg button", /^Dark$/);
  await wait(700);
  await click(".set-size button", /^\+$/);
  check((await p.evaluate(() => document.documentElement.style.zoom)) === "1.1", "app size + makes it 110%");
  await click(".set-size .now");
  check((await p.evaluate(() => document.documentElement.style.zoom)) === "", "the number goes back to 100%");

  // ---- Motion
  const moving = async () => {
    await home();
    await click(".hero-card-open", /QA Settings/);
    await p.waitForSelector(".char-main");
    await wait(1500);
    const ember = () => p.evaluate(() => { const c = document.querySelector(".embers canvas"); return c && c.width ? c.toDataURL() : ""; });
    const e1 = await ember();
    await wait(400);
    const e2 = await ember();
    const loops = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    await click(".hero-back, .char-back, .back-label");
    await p.waitForSelector(".hero-cards");
    await wait(500);
    await settings();
    return { embers: e1 !== e2, loops };
  };
  for (const [name, embers, loops] of [["Full", true, true], ["Calm", false, false], ["Off", false, false]]) {
    await click(".set-seg button", new RegExp(`^${name}$`));
    const m = await moving();
    check(m.embers === embers && m.loops > 0 === loops, `Motion ${name}: embers ${m.embers ? "move" : "still"}, ${m.loops} running by themselves`);
  }
  await click(".set-seg button", /^Full$/);

  // ---- Dice and play
  await click(".settings [role=tab]", /^Dice/);
  await wait(300);
  await shot("play");
  await click(".set-seg button", /^Numbers only$/);
  check(await has(".set-row", /The result shows at once/), "Numbers only: says so");
  await click(".set-seg button", /^Roll$/);
  await click(".set-chip", /Tasha/);
  await wait(1200);
  await home();
  await click(".hero-card-open", /QA Settings/);
  await p.waitForSelector(".char-main");
  await wait(1200);
  check((await p.evaluate(() => window.__locks)) === 0, "a character opened at home doesn't keep the screen on");
  const t0 = Date.now();
  await p.evaluate(() => [...document.querySelectorAll(".char-main .roll-chip, .char-main button")].find((x) => /^Roll|initiative/i.test(x.getAttribute("aria-label") ?? x.title ?? ""))?.click());
  await p.waitForSelector(".dice-card", { timeout: 6000 });
  check(Date.now() - t0 < 600, `Numbers only: the result shows in ${Date.now() - t0} ms`);
  await shot("numbers");
  await p.keyboard.press("Escape");
  await wait(400);
  await p.evaluate(() => document.querySelector(".hero-levelup").click());
  await p.waitForSelector(".modal", { timeout: 5000 });
  await click(".modal button", /^Level up & choose now/);
  for (let i = 0; i < 6 && !(await has(".modal h2", /Roll your hit die/)); i++) await click(".modal-foot button", /^Skip/);
  check(await has(".modal .modal-hero p", /^Roll a d10/), "level-up: hit points are a step that says how to roll");
  await wait(400);
  check(await p.evaluate(() => { const r = [...document.querySelectorAll(".modal .hp-roll .btn")].at(-1).getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), "the roll button is in view");
  await shot("hp-step");
  await p.evaluate(() => [...document.querySelectorAll(".modal .hp-roll .btn")].at(-1).click());
  await wait(900);
  const rolled = await p.evaluate(() => document.querySelector(".modal .hp-roll input")?.value);
  check(+rolled >= 1 && +rolled <= 10, `the roll fills in by itself (${rolled})`);
  await shot("hp-roll");
  await p.keyboard.press("Escape");
  await click(".modal-foot button", /^Done/);
  await wait(500);
  for (let i = 0; i < 6 && (await p.$(".modal")); i++) await click(".modal-foot button", /^(Skip|Back to the sheet)/);
  await wait(3500);
  const { data: saved } = await db.from("characters").select("data, pending").eq("data->>name", "QA Settings Bram").single();
  check(saved.data.hpRolls?.[1] === +rolled && !(saved.pending ?? []).includes("3:hp"), `the roll is saved and nothing is left to do for it (${JSON.stringify([saved.data.level, saved.data.hpRolls, saved.pending])})`);
  await p.evaluate(() => document.querySelector(".hero-back, .char-back")?.click());
  await p.waitForSelector(".hero-cards");
  await wait(500);
  await click(".hero-new", /New character/);
  await wait(900);
  const ticks = await p.evaluate(() => [...document.querySelectorAll(".book-list label")].map((l) => [l.textContent.slice(0, 6), l.querySelector("input").checked]));
  check(ticks.find(([n]) => n === "Tasha'")?.[1] === false && ticks.find(([n]) => n === "Xanath")?.[1] === true, "a new character starts with Xanathar's ticked and Tasha's not");
  await shot("creation-books");
  await click(".btn.primary", /^Build my character/);
  await wait(1500);
  await shot("creation");
  const cr = await contrast(p);
  check(!cr.bad.length, `  creation: ${cr.n} texts readable${cr.bad.length ? "\n      " + cr.bad.join("\n      ") : ""}`);
  await p.evaluate(() => (localStorage.setItem("character-forge:last-open", ""), localStorage.removeItem("character-forge:creation-draft")));

  // ---- a second device
  const B = await device();
  await B.settings(/^Dice/);
  const pressed = await B.p.evaluate(() => [...document.querySelectorAll(".set-panel [aria-pressed=true]")].map((x) => x.textContent).join("|"));
  if (column) check(pressed === "Numbers only|Roll|Xanathar's", `Dice and play came along to a second device (${pressed})`);
  else check(pressed === "3D dice|Average|Xanathar's|Tasha's", `without the column a second device has the defaults (${pressed})`);

  // ---- keep the screen on (touch screens only)
  const { data: s } = await db.from("sessions").insert({ name: "QA Settings Session", system: "dnd2014", books: ["PHB14"], level: 2 }).select("id").single();
  await B.p.evaluate((id) => localStorage.setItem("character-forge:last-open", `s:${id}`), s.id);
  await B.p.reload({ waitUntil: "networkidle2" });
  await B.p.waitForSelector(".session-id");
  await wait(1200);
  const locks = await B.p.evaluate(() => window.__locks);
  check(locks === (phone ? 1 : 0), `an open session ${phone ? "keeps the screen on" : "leaves a computer's screen alone"} (${locks})`);
  await B.p.evaluate(() => localStorage.setItem("character-forge:last-open", ""));
  await db.from("sessions").delete().eq("id", s.id);
  await B.p.reload({ waitUntil: "networkidle2" });
  await B.p.waitForSelector(".hero-cards");
  await wait(1000);

  // ---- Account
  await B.settings(/^Account/);
  await wait(300);
  await B.shot("account");
  await B.click(".set-row .btn", /^Change password/);
  await wait(500);
  await B.shot("account-password");
  await B.p.type(".set-field[type=password]", "short");
  await B.click(".set-form .btn", /^Save$/);
  check(await B.has(".set-bad", /Use at least/).then(async (x) => x || (await B.p.evaluate(() => [...document.querySelectorAll(".set-form")].length > 0))), "a password that's too short is refused");
  await B.p.keyboard.press("Escape");
  const cdp = await B.p.createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: DOWN, browserContextId: B.p.browserContext().id }).catch(() => cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWN }));
  await B.click(".set-row .btn", /^Download$/);
  await wait(1500);
  const file = fs.readdirSync(DOWN).find((f) => f.endsWith(".json"));
  const copy = file && JSON.parse(fs.readFileSync(path.join(DOWN, file), "utf8"));
  check(copy?.characters.some((c) => c.character.name === "QA Settings Bram"), `Save a copy: ${file} with ${copy?.characters.length} character(s)`);
  if (copy) {
    // only this test's own character goes back in, so the account keeps what it had
    copy.characters = copy.characters.filter((c) => c.character.name === "QA Settings Bram");
    const one = path.join(DOWN, "one.json");
    fs.writeFileSync(one, JSON.stringify(copy));
    await B.home();
    await (await B.p.$("input[type=file]")).uploadFile(one);
    await wait(1500);
    const n = await B.p.evaluate(() => [...document.querySelectorAll(".hero-card strong")].filter((x) => x.textContent === "QA Settings Bram").length);
    check(n === 2, `Import reads the copy back (${n} of the same name now)`);
    await wait(2500);
  }
  check(!errors.length, `no errors in the console${errors.length ? "\n      " + [...new Set(errors)].join("\n      ") : ""}`);
} catch (e) {
  failed++;
  console.log("FAIL stopped: " + e.stack);
  for (const [i, pg] of (await b.pages()).entries()) await pg.screenshot({ path: path.join(OUT, `stopped-${i}.png`) }).catch(() => {});
} finally {
  await b.close();
  if (column) await db.from("profiles").update({ settings: was.data.settings }).eq("id", me);
  fs.rmSync(DOWN, { recursive: true, force: true });
  await cleanupQA();
  console.log(failed ? `${failed} failed` : "all passed");
  process.exit(failed ? 1 : 0);
}
