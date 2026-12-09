// "Help me choose" on the class step: Aldric the innkeeper (components/Innkeeper.tsx). Logs in as the test account and,
// on PC and phone, Dark and Light:
//  - the class step shows "Not sure? Ask Aldric" and hasn't loaded the talk's code yet;
//  - the talk opens, his four pictures load, the questions answer with one tap each;
//  - "range + puzzles + lots of magic + lots of options" suggests the Wizard and the Sorcerer;
//  - closing marks exactly 3 classes "Suits you"; reopening goes straight to the matches; "Choose" picks the class;
//  - no page error, no horizontal scroll, buttons ≥ 44 px.
// Screenshots → test-results/helper/.   node scripts/qa-helper.mjs [http://localhost:5173]
import fs from "fs";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] ?? "http://localhost:5173";
const OUT = "test-results/helper";
fs.mkdirSync(OUT, { recursive: true });
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await browser.newPage();
const errors = [];
const requests = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
p.on("request", (r) => requests.push(r.url()));
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};
const clickB = (re) => p.evaluate((s) => { const el = [...document.querySelectorAll("button, a")].find((x) => new RegExp(s, "i").test(x.textContent.trim()) && x.offsetParent); el?.click(); return !!el; }, re);
const shot = (name) => p.screenshot({ path: `${OUT}/${name}.png` });

async function toClassStep(skin) {
  // (a viewport change reloads the page, and that page saves its own skin: set ours once it has loaded, then load again)
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), skin);
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await wait(1200);
  if (await p.evaluate(() => !!document.querySelector('[role="tab"]'))) { await clickB("My characters"); await wait(1000); }
  await clickB("New character"); await wait(1500);
  await clickB("^Start over"); await wait(500);
  await clickB("D&D 5e — 2014"); await wait(400);
  await clickB("Build my character"); await wait(1800);
}

try {
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', env.CF_TEST_EMAIL);
    await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(1200);

  for (const [skin, w, h] of [["dark", 1370, 900], ["dark", 390, 844], ["light", 1370, 900], ["light", 390, 844]]) {
    const tag = `${skin} ${w < 600 ? "phone" : "PC"}`;
    await p.setViewport({ width: w, height: h, isMobile: w < 600, hasTouch: w < 600 });
    requests.length = 0;
    await toClassStep(skin);
    check(await p.evaluate(() => document.documentElement.dataset.theme) === skin, `${tag}: the page is in ${skin}`);
    check(await p.evaluate(() => !!document.querySelector(".aldric-ask")), `${tag}: "Ask Aldric" on the class step`);
    check(!requests.some((u) => /Innkeeper|innkeeper\/(bg|him|counter|lids)/.test(u)), `${tag}: the talk's code and pictures aren't loaded before it opens`);
    await p.click(".aldric-ask");
    await p.waitForSelector(".ik-box", { timeout: 10000 });
    await wait(3200);
    const pics = await p.evaluate(() => [...document.querySelectorAll(".ik-scene img")].map((i) => i.complete && i.naturalWidth > 0));
    check(pics.length === 4 && pics.every(Boolean), `${tag}: his four pictures load (${pics.filter(Boolean).length}/4)`);
    check(await p.evaluate(() => !!document.querySelector(".ik-enter")), `${tag}: the entrance starts once they're ready`);
    await shot(`${skin}-${w}-1-intro`);
    await clickB("^Ask away"); await wait(900);
    for (let n = 0; n < 4; n++) { await clickB("^Skip this one$"); await wait(500); }
    check(await p.evaluate(() => !!document.querySelector(".ik-box") && !document.querySelector(".ik-match") && [...document.querySelectorAll(".ik-box button")].some((b) => b.textContent.trim() === "Ask away")), `${tag}: skipping all four questions goes back to the start, no made-up picks`);
    await clickB("^Ask away"); await wait(900);
    for (const a of ["Strike from a distance", "Know things and solve puzzles", "A lot", "Lots of options"]) {
      check(await clickB(`^${a}$`), `${tag}: answers "${a}"`);
      await wait(700);
      if (a === "Strike from a distance") await shot(`${skin}-${w}-2-question`);
    }
    await wait(2500);
    const names = await p.evaluate(() => [...document.querySelectorAll(".ik-match strong")].map((x) => x.textContent));
    check(names.length === 3 && names.includes("Wizard") && names.includes("Sorcerer"), `${tag}: matches ${names.join(", ")}`);
    await shot(`${skin}-${w}-3-results`);
    const small = await p.evaluate(() => [...document.querySelectorAll(".ik-box button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent.trim() || b.getAttribute("aria-label")));
    check(small.length === 0, `${tag}: buttons at least 44 px (${small.join(", ") || "all"})`);
    const box = await p.evaluate(() => { const r = document.querySelector(".ik-box").getBoundingClientRect(); return { r: r.right, b: r.bottom, sw: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight }; });
    check(box.r <= box.w + 1 && box.b <= box.h + 1 && box.sw <= box.w, `${tag}: the talk fits the window, no sideways scroll`);
    if (w < 600) {
      // real taps: every button of the results must be the thing under the finger once scrolled to (not the Feedback button)
      const covered = [];
      for (const n of await p.$$(".ik-box button")) {
        await n.evaluate((b) => b.scrollIntoView({ block: "center" }));
        await wait(150);
        const hit = await n.evaluate((b) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && (e === b || b.contains(e)); });
        if (!hit) covered.push(await n.evaluate((b) => b.textContent.trim() || b.getAttribute("aria-label")));
      }
      check(covered.length === 0, `${tag}: nothing covers the talk's buttons (${covered.join(", ") || "all clear"})`);
      await p.tap(".ik-foot .ik-gold");
    } else await clickB("^See all");
    await wait(700);
    const smallOut = await p.evaluate(() => [...document.querySelectorAll(".aldric-row button")].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent.trim()));
    check(smallOut.length === 0, `${tag}: the Aldric buttons above the list are at least 44 px (${smallOut.join(", ") || "all"})`);
    const tags = await p.evaluate(() => [...document.querySelectorAll(".option .fit-tag")].filter((t) => t.textContent === "Suits you").map((t) => t.closest(".option").querySelector("strong").firstChild.textContent.trim()));
    check(tags.length === 3, `${tag}: 3 classes marked "Suits you" (${tags.join(", ")})`);
    await shot(`${skin}-${w}-4-marked`);
    await p.click(".aldric-ask");
    await p.waitForSelector(".ik-match", { timeout: 5000 }).catch(() => {});
    check(await p.evaluate(() => document.querySelectorAll(".ik-match").length === 3), `${tag}: reopening goes straight to the matches`);
    await p.keyboard.press("Escape"); await wait(500);
    check(await p.evaluate(() => !document.querySelector(".ik-box") && !!document.querySelector(".aldric-ask")), `${tag}: Escape closes only the talk`);
    await p.click(".aldric-ask");
    await p.waitForSelector(".ik-match", { timeout: 5000 }).catch(() => {});
    await clickB("^Choose Wizard"); await wait(900);
    check(await p.evaluate(() => /Wizard/.test(document.querySelector(".option.on")?.textContent ?? "")), `${tag}: "Choose Wizard" picks the Wizard`);
    await p.evaluate(() => localStorage.removeItem("character-forge:theme"));
  }
  check(errors.length === 0, `no page errors${errors.length ? ": " + errors.join(" | ") : ""}`);
} finally {
  await browser.close();
  console.log(failed ? `\n${failed} failed` : "\nall passed");
  process.exit(failed ? 1 : 0);
}
