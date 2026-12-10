// Phone tour (user, 2026-12-10: "simulate a phone experience"): an iPhone-sized touch screen (390 × 844, taps, finger
// drags) walks two people through the app, in Dark then Light:
//   Sam, new to D&D: make a character (taking the suggested picks), every tab, a roll, rests, level up, the Wiki.
//   Alex, a DM: host a session, build an encounter, run a round, the Workshop, the session's Map tab.
// Every screen is checked for sideways scrolling, things off the right edge, small tap targets, tiny text and buttons
// covered by something else, and saved as a picture. Logs in as the SECOND test account (CF_TEST2_*), so a test on the
// main one elsewhere isn't logged out. Everything made is named "QA Phone …" and removed at the end.
//   node scripts/qa-phone-tour.mjs [dark|light|both] [base url]
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const SKINS = args.includes("dark") ? ["dark"] : args.includes("light") ? ["light"] : ["dark", "light"];
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const OUT = "test-results/phone-tour";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
await db.auth.signInWithPassword({ email: env.CF_TEST2_EMAIL, password: env.CF_TEST2_PASSWORD });
const me = (await db.auth.getUser()).data.user.id;
const cleanup = async () => {
  await db.from("sessions").delete().like("name", "QA Phone%").eq("host_id", me);
  await db.from("characters").delete().like("data->>name", "QA Phone%");
  await db.from("maps").delete().like("name", "QA Phone%");
};
await cleanup();

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const report = []; // { skin, who, step, shot, issues[] }
const notes = []; // steps that couldn't be done (a selector or flow problem, or a real one)
let p, skin, n = 0;

/** Checks the screen as it is and saves a picture. */
const look = async (who, step) => {
  await wait(400);
  const file = `${skin}-${String(++n).padStart(2, "0")}-${who}-${step.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
  await p.screenshot({ path: path.join(OUT, file) });
  const issues = await p.evaluate(() => {
    const out = [];
    const W = window.innerWidth;
    const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
    const name = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""} "${(el.textContent || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30)}"`;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} px wide)`);
    // inside a sideways-scrolling box is fine
    const inScroller = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
    const off = [...document.querySelectorAll("button, a, input, select, h1, h2, h3, p, span, label, img")].filter((el) => vis(el) && el.getBoundingClientRect().right > W + 2 && !inScroller(el));
    if (off.length) out.push(`off the right edge: ${off.slice(0, 4).map(name).join("; ")}${off.length > 4 ? ` (+${off.length - 4})` : ""}`);
    const taps = [...document.querySelectorAll("button, a[href], [role=tab], [role=button], select, input[type=checkbox], input[type=radio]")].filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight * 3) return false;
      // a checkbox inside its label counts the label
      const box = el.matches("input") && el.closest("label") ? el.closest("label").getBoundingClientRect() : r;
      return Math.min(box.width, box.height) < 22;
    });
    if (taps.length) out.push(`${taps.length} tap targets under 22 px (hard to hit): ${taps.slice(0, 5).map((el) => `${name(el)} ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`).join("; ")}`);
    const tiny = [...document.querySelectorAll("p, span, li, label, small, td, th, button, a")].filter((el) => vis(el) && [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11);
    if (tiny.length) out.push(`${tiny.length} bits of text under 11 px: ${tiny.slice(0, 4).map((el) => `${name(el)} ${getComputedStyle(el).fontSize}`).join("; ")}`);
    // main buttons on screen that something else sits on top of
    const covered = [...document.querySelectorAll(".btn.primary, .btn, button")].filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > W) return false;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return top && !el.contains(top) && !top.contains(el) && !top.closest("[data-fb-ui]")?.contains(el) && top.closest(".fb-fab, [data-fb-ui], .sticky, header, nav, .tabs");
    });
    if (covered.length) out.push(`covered by a fixed or sticky element: ${covered.slice(0, 4).map(name).join("; ")}`);
    return out;
  });
  report.push({ skin, who, step, shot: file, issues });
  console.log(`${issues.length ? "!!" : "  "} [${skin}] ${who}: ${step}${issues.length ? "\n     - " + issues.join("\n     - ") : ""}`);
};

/** Taps the first visible button/link/tab whose text matches. */
const tap = async (sel, re, why) => {
  const h = await p.evaluateHandle((sel, src) => {
    const rx = new RegExp(src, "i");
    return [...document.querySelectorAll(sel)].find((el) => rx.test((el.textContent || el.getAttribute("aria-label") || "").trim()) && el.getBoundingClientRect().width > 0 && !el.disabled) || null;
  }, sel, re.source ?? re);
  const el = h.asElement();
  if (!el) {
    if (why) notes.push(`[${skin}] couldn't find ${why} (${sel} ~ ${re})`);
    return false;
  }
  await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await wait(150);
  await el.tap().catch(() => el.evaluate((e) => (e.focus(), e.click())));
  await wait(500);
  return true;
};
const home = async () => {
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await wait(1200);
  if (!(await p.$(".main-nav-link"))) await tap("button, a", /My characters/);
  await wait(800);
};
const menu = async (where) => {
  // on a phone the main menu sits behind ☰
  if (!(await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].some((l) => l.getBoundingClientRect().width > 0)))) await tap("button", /menu|☰/, "the ☰ menu button");
  await wait(400);
  return tap(".main-nav-link", where, `the "${where.source}" menu link`);
};

for (skin of SKINS) {
  const ctx = await b.createBrowserContext();
  p = await ctx.newPage();
  await p.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  p.on("dialog", (d) => d.accept("QA Phone"));
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), skin);
  await p.reload({ waitUntil: "networkidle2" });
  await look("login", "login page");
  await p.type('input[type="email"]', env.CF_TEST2_EMAIL);
  await p.type('input[type="password"]', env.CF_TEST2_PASSWORD);
  await (await p.$('button[type="submit"]')).tap();
  await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
  await wait(1500);
  await look("sam", "library");

  // ------------------------------------------------------------ Sam: a first character
  await tap("button", /New character/, "New character");
  await wait(1000);
  await look("sam", "new character: rule sets");
  await tap("button", /^Start over/);
  await tap(".option, button", /D&D 5e — 2014/, "the 2014 rule set");
  await look("sam", "new character: books");
  await tap("button", /Build my character/, "Build my character");
  await wait(1500);
  for (let step = 0; step < 14; step++) {
    const title = await p.evaluate(() => document.querySelector(".cr-step-title, .step-title, h2, h1")?.textContent.trim().slice(0, 40) ?? "?");
    await look("sam", `creation: ${title}`);
    if (await p.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Create character"))) break;
    // Sam takes a suggested pick when there is one, else the first card
    await p.evaluate(() => {
      // the class step: Sam picks Fighter, like a person would (subclass cards come after)
      const cls = [...document.querySelectorAll(".compact-classes .option")];
      if (cls.length && !cls.some((o) => o.classList.contains("on"))) {
        const f = cls.find((o) => /^Fighter/.test(o.querySelector("strong")?.textContent.trim() ?? "")) ?? cls[0];
        f.scrollIntoView({ block: "center" });
        f.click();
        return;
      }
      const opts = [...document.querySelectorAll(".option")].filter((o) => o.getBoundingClientRect().width > 0 && !o.classList.contains("on") && !o.disabled);
      const pick = opts.find((o) => /Beginner-friendly|Popular|Suits you/.test(o.textContent)) ?? (document.querySelector(".option.on") ? null : opts[0]);
      pick?.scrollIntoView({ block: "center" });
      pick?.click();
    });
    await wait(700);
    const next = await p.evaluate(() => { const b = [...document.querySelectorAll(".cr-foot .btn.primary")].find((x) => x.getBoundingClientRect().width > 0); return b ? { disabled: b.disabled, text: b.textContent.trim() } : null; });
    if (!next) { notes.push(`[${skin}] creation: no Next button on "${title}"`); break; }
    if (next.disabled) {
      const blocker = await p.evaluate(() => document.querySelector(".cr-foot .muted")?.textContent.trim());
      await look("sam", `creation blocked: ${title}`);
      notes.push(`[${skin}] creation stuck on "${title}": ${blocker ?? "Next is disabled"}`);
      if (!(await tap(".cr-foot button", /Skip for now/))) break;
    } else await tap(".cr-foot .btn.primary", /Next|Review/);
    await wait(900);
  }
  const nameBox = (await p.evaluateHandle(() => [...document.querySelectorAll('input[aria-label="Character name"]')].find((i) => i.getBoundingClientRect().width > 0) ?? null)).asElement();
  if (nameBox) { await nameBox.evaluate((e) => (e.scrollIntoView({ block: "center" }), e.focus())); await nameBox.type("QA Phone Sam"); }
  else notes.push(`[${skin}] review: no name box found`);
  await look("sam", "review with the keyboard up");
  await tap("button", /^Create character$/, "Create character");
  await wait(2500);
  await look("sam", "the new character's sheet");
  // every tab
  const tabs = await p.evaluate(() => [...document.querySelectorAll(".char-main > .tabs button, .tabs [role=tab]")].map((t) => t.textContent.trim()).filter(Boolean));
  for (const t of tabs) {
    await tap(".char-main > .tabs button, .tabs [role=tab]", new RegExp("^" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    await wait(900);
    await look("sam", `tab ${t}`);
  }
  await tap(".tabs button, .tabs [role=tab]", /^Sheet/);
  await wait(600);
  if (await tap(".roll-chip, button", /^Check|^\+\d|Save/, "a roll chip on the Sheet")) {
    await wait(2500);
    await look("sam", "a roll");
    await p.keyboard.press("Escape");
    await tap("button", /^Close$|^Done$/);
  }
  if (await tap("button", /Short rest/, "Short rest")) await look("sam", "short rest");
  await tap("button", /^Cancel$|^Close$/);
  if (await tap("button", /Long rest/, "Long rest")) await look("sam", "long rest");
  await tap("button", /^Take|^Rest|^Confirm|^Done|^Close/);
  // level up: on a phone it sits in the character bar, opened by its toggle
  await p.keyboard.press("Escape");
  await p.evaluate(() => window.scrollTo(0, 0));
  await tap(".hero-side-toggle", /./, "the character bar's toggle");
  await wait(600);
  await look("sam", "character bar opened");
  if (await tap("button", /^Level up to/, "Level up")) {
    for (let i = 0; i < 8; i++) {
      await look("sam", `level up ${i + 1}`);
      const went = await tap('[role=dialog] .btn.primary', /Next|Continue|Confirm|Level up|Done|Finish|Close|Save/);
      if (!went) break;
      await wait(900);
      if (!(await p.$(".modal, dialog[open], [role=dialog]"))) break;
    }
    await look("sam", "after level up");
  }
  // the Wiki: a spell
  await home();
  await menu(/Wiki/);
  await wait(1500);
  await look("sam", "wiki");
  const search = await p.$('input[type="search"], input[placeholder*="earch" i]');
  if (search) {
    await search.tap();
    await search.type("fireball");
    await wait(1200);
    await look("sam", "wiki search: fireball");
    await tap("a, button, li", /^Fireball/, "Fireball in the results");
    await wait(1200);
    await look("sam", "wiki: fireball");
  } else notes.push(`[${skin}] wiki: no search box`);

  // ------------------------------------------------------------ Alex: host, encounter, a round, the Workshop, the map
  await home();
  await menu(/Sessions/);
  await wait(1200);
  await look("alex", "sessions");
  if (await tap("button", /Host a session/, "Host a session")) {
    await wait(800);
    await look("alex", "host a session");
    const nm = await p.$('input[type="text"], input:not([type])');
    if (nm) { await nm.tap(); await nm.evaluate((e) => (e.value = "")); await nm.type("QA Phone Table"); }
    await tap("button", /^Create session$/, "the create-session button");
    await wait(2000);
    await look("alex", "session ready");
    await tap("button", /^Open the session$/, "Open the session");
    await wait(2000);
    await look("alex", "the new session");
    if (await tap("button, [role=tab]", /^Encounters$/, "the Encounters tab")) {
      await wait(800);
      await look("alex", "encounters");
      await tap("button", /New encounter|Add an encounter|\+ /, "New encounter");
      await wait(1000);
      await look("alex", "encounter builder");
      const ms = await p.$('input[type="search"], input[placeholder*="onster" i], input[placeholder*="earch" i]');
      if (ms) {
        await ms.tap();
        await ms.type("goblin");
        await wait(1000);
        await look("alex", "monster search: goblin");
        await tap("button", /^Add|^\+/, "Add on a monster");
        await tap("button", /^Add|^\+/);
        await wait(600);
        await look("alex", "two goblins added");
      } else notes.push(`[${skin}] encounter: no monster search box`);
      if (await tap("button", /Start (the )?fight|Run|Start combat|Fight/, "Start the fight")) {
        await wait(1200);
        await look("alex", "the fight");
        await tap("button", /Roll (all )?initiative|Roll for/);
        await wait(800);
        for (let t = 0; t < 3; t++) await tap("button", /Next turn|^Next/);
        await look("alex", "a few turns in");
        await tap("button", /‹ Encounters|Encounters/);
      }
    }
    if (await tap("button, [role=tab]", /^Map$/, "the Map tab")) {
      await wait(1200);
      await look("alex", "map tab");
      await tap(".smap-add, button", /Add a map/);
      await wait(1000);
      await look("alex", "map picker");
    }
  }
  // the Workshop on a phone
  await home();
  await menu(/Workshop/);
  await wait(1500);
  await look("alex", "workshop");
  if (await tap("button", /New map|\+ New|Make a map/, "New map in the Workshop")) {
    await wait(6000);
    await look("alex", "the map builder on a phone");
    await p.keyboard.press("Escape");
  }
  if (errs.length) notes.push(`[${skin}] console / page errors:\n  ${[...new Set(errs)].join("\n  ")}`);
  await ctx.close();
}
await b.close();
await cleanup();
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ report, notes }, null, 1));
console.log("\nNOTES\n" + (notes.join("\n") || "(none)"));
console.log(`\n${report.length} screens, ${report.filter((r) => r.issues.length).length} with issues. Pictures: ${OUT}/`);
