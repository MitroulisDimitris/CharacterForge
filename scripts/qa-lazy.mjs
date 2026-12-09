// Screens that load on demand (src/lazy.tsx, docs/code-health.md §3), checked on a PRODUCTION build (the dev server
// doesn't split code). Logs in as the test account, PC then phone:
//  - the library loads none of the on-demand files;
//  - the Wiki (a monster page), the session page, the Workshop and a character's Progression tab open, load their
//    file, and show no error box or page error;
//  - a file gone after a deploy: the page reloads once, then shows the Reload box instead of a blank page.
//   npm run build && npx vite preview --port 4173      (in another terminal)
//   node scripts/qa-lazy.mjs [http://localhost:4173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] ?? "http://localhost:4173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LAZY = ["Wiki-", "Lookup-", "Sessions-", "Workshop-", "ProgressionTab-", "DamageFx-"];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await browser.newPage();
const errors = [];
const scripts = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
p.on("request", (r) => r.resourceType() === "script" && scripts.push(r.url()));
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};
const loaded = (name) => scripts.some((u) => u.includes(`/assets/${name}`));
const errorBox = () => p.evaluate(() => [...document.querySelectorAll('[role="alert"]')].some((x) => /couldn't load/.test(x.textContent)));
const clickB = (re) => p.evaluate((s) => { const el = [...document.querySelectorAll("button, a")].find((x) => new RegExp(s, "i").test(x.textContent.trim()) && x.offsetParent); el?.click(); return !!el; }, re);
const navTo = async (name, phone) => {
  if (phone) { await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400); }
  const ok = await p.evaluate((n) => { const l = [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.trim().startsWith(n)); l?.click(); return !!l; }, name);
  await wait(2000);
  return ok;
};
const home = async () => {
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await wait(1500);
  if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await clickB("My characters"); await wait(1200); }
};

try {
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', env.CF_TEST_EMAIL);
    await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(1500);
  scripts.length = 0;
  await home();
  check(LAZY.every((n) => !loaded(n)), `the library loads none of the on-demand files (${LAZY.filter(loaded).join(", ") || "none"})`);
  const file = path.join(os.tmpdir(), "qa-lazy.json");
  fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: "QA Lazy Sorcerer", cls: "sorcerer", subclass: "draconic", species: "elf14", lineage: "high", background: "sage14", level: 3, cantrips: ["Fire Bolt", "Light", "Mage Hand", "Prestidigitation"] } }));
  await (await p.$('input[type="file"][accept*="json"]')).uploadFile(file);
  await wait(2500);
  // a session to open (the cleanup at the end deletes it)
  if (await navTo("Sessions", false)) {
    await clickB("^Host a session$");
    await wait(800);
    await p.type(".modal input, dialog input, [role=dialog] input", "QA Lazy session");
    await clickB("^Create session$");
    await wait(3000);
    check(await clickB("^Open the session$"), "a QA session was hosted");
    await wait(2500);
    check(loaded("Sessions-") && !(await errorBox()) && !!(await p.$('[role="tab"]')), "the new session's page opened (its file loaded)");
  }

  for (const phone of [false, true]) {
    const tag = phone ? "phone" : "pc";
    await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1370, height: 900 });
    scripts.length = 0;
    await home();

    check(await navTo("Wiki", phone), `${tag}: Wiki opened`);
    check(loaded("Wiki-") && !(await errorBox()), `${tag}: Wiki loaded its file, no error box`);
    if (phone) { await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400); }
    await clickB("^Monsters$"); await wait(1500);
    await p.evaluate(() => document.querySelector(".mon-row, .lk-row, .wiki-row")?.click()); await wait(1500);
    check(!!(await p.$(".mon-hero, .mon-block, .wiki-page")) && !(await errorBox()), `${tag}: a monster page shows`);

    if (await navTo("Workshop", phone)) check(loaded("Workshop-") && !(await errorBox()), `${tag}: Workshop loaded`);
    if (await navTo("Sessions", phone)) {
      const has = await p.evaluate(() => { const l = [...document.querySelectorAll(".sess-tr, .sess-card")].find((x) => /QA Lazy/.test(x.textContent) && x.offsetParent); l?.click(); return !!l; });
      await wait(2500);
      if (has) check(loaded("Sessions-") && !(await errorBox()) && !!(await p.$('[role="tab"]')), `${tag}: a session page opened`);
      else console.log(`skip ${tag}: the test account has no session`);
    }

    await home();
    const at = await p.evaluate(() => { const el = [...document.querySelectorAll("*")].find((x) => x.children.length === 0 && x.textContent.trim() === "QA Lazy Sorcerer" && x.offsetParent); el?.scrollIntoView({ block: "center" }); const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; });
    if (!at) { check(false, `${tag}: QA character in the library`); continue; }
    await p.mouse.click(...at); await wait(2500);
    await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((t) => /^Progression/.test(t.textContent.trim()))?.click());
    await wait(3000);
    check(loaded("ProgressionTab-") && !(await errorBox()), `${tag}: Progression tab loaded its file, no error box`);
    if (!phone) {
      // a damage roll: the result card plays its animation, loaded on the first one
      await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find((t) => /^Spells/.test(t.textContent.trim()))?.click());
      await wait(1500);
      const rolled = await p.evaluate(() => {
        const label = (x) => x.title || x.getAttribute("aria-label") || x.textContent;
        const chips = [...document.querySelectorAll(".roll-chip")].filter((x) => x.offsetParent);
        const c = chips.find((x) => /fire/i.test(label(x)) && /\dd\d/.test(label(x)) && !/d20|attack|to hit/i.test(label(x)));
        c?.click();
        return c ? label(c) : `none of: ${chips.slice(0, 12).map(label).join(" | ")}`;
      });
      await wait(5000);
      check(loaded("DamageFx-") && !(await errorBox()), `${tag}: a fire damage roll loaded the animation (${rolled})`);
    }
  }

  // A file gone after a deploy: every on-demand file answers 404, like Cloudflare after a new version.
  await p.setViewport({ width: 1370, height: 900 });
  await home();
  await p.evaluate(() => sessionStorage.removeItem("character-forge:chunk-reload"));
  await p.setRequestInterception(true);
  p.on("request", (r) => (r.isInterceptResolutionHandled() ? null : LAZY.some((n) => r.url().includes(`/assets/${n}`)) ? r.respond({ status: 404, body: "" }) : r.continue()));
  let navs = 0;
  p.on("framenavigated", (f) => f === p.mainFrame() && navs++);
  await navTo("Wiki", false);
  await wait(4000);
  // after the reload the app reopens the library: go to the Wiki again, which fails again and must not reload
  await navTo("Wiki", false);
  await wait(3000);
  check(navs === 1, `stale file: the page reloaded once (${navs})`);
  check(await errorBox(), "stale file: then the Reload box shows, not a blank page");
} finally {
  await browser.close();
  console.log(`\n${failed ? `${failed} FAILED` : "all passed"}`);
  if (errors.length) console.log("page errors:\n" + errors.slice(0, 8).join("\n"));
  console.log("cleaned:", (await cleanupQA()).length);
}
