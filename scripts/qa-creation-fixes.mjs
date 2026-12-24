// The creation fixes from the Chrome QA of 2026-12-25, test account only (nothing is saved: the draft stays in this browser):
// the replacement skill and "Go", the "Just changed" note against Next, the kit without its weapon, no borrowed numbers
// before a class, Score and Mod on a phone.
//   node scripts/qa-creation-fixes.mjs [light] [phone] [base=http://localhost:5199] → test-results/creation-fixes/
import fs from "fs";
import puppeteer from "puppeteer-core";
const args = process.argv.slice(2), light = args.includes("light"), phone = args.includes("phone");
const BASE = args.find((a) => a.startsWith("base="))?.slice(5) ?? "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/creation-fixes/";
fs.mkdirSync(OUT, { recursive: true });
const tag = `${light ? "light" : "dark"}-${phone ? "phone" : "pc"}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what) => (ok || bad++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => check(false, "page error: " + e.message));
  p.on("console", (m) => m.type() === "error" && check(false, "console: " + m.text()));
  p.on("dialog", (d) => d.accept());
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  await p.reload({ waitUntil: "networkidle2" });
  await p.type("input[type=email]", env.CF_TEST_EMAIL);
  await p.type("input[type=password]", env.CF_TEST_PASSWORD);
  await p.click("button[type=submit]");
  await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
  await wait(1200);
  const shot = (n) => p.screenshot({ path: `${OUT}${tag}-${n}.png` });
  /** Click (or tap) the first visible match for real, at its middle. */
  const hit = async (sel, re) => {
    const at = await p.evaluate((sel, src) => {
      const el = [...document.querySelectorAll(sel)].find((e) => new RegExp(src).test((e.textContent || e.getAttribute("aria-label") || "").trim()) && e.getClientRects().length && !e.disabled);
      if (!el) return null;
      const r0 = el.getBoundingClientRect();
      if (r0.top < 120 || r0.bottom > innerHeight - 90) if (!el.closest(".cr-foot")) el.scrollIntoView({ block: "center", behavior: "instant" });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, sel, re.source);
    if (!at) throw new Error(`not found: ${sel} ${re}`);
    if (phone) await p.touchscreen.tap(at.x, at.y);
    else await p.mouse.click(at.x, at.y);
    await wait(450);
  };
  const text = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => e.innerText).join(" | "), sel);
  const title = () => text(".step-intro h2");
  const next = () => hit(".cr-foot .btn.primary", /Next|Review/);

  await hit("button", /New character/);
  await wait(900);
  if (/Start over/.test(await text("button"))) await hit("button", /^Start over/);
  if (!/Build my character/.test(await text("button"))) await hit(".option, button", /D&D 5e — 2014/);
  check(/9 short steps/.test(await text(".row-actions")), "says 9 short steps");
  await hit("button", /Build my character/);
  await wait(1200);
  // before a class
  if (phone) check(/HP —/.test(await text(".cr-hero-btn")), "no class yet: HP — in the bar");
  else {
    const side = await text(".creation-side .summary");
    check(!/Sorcery/i.test(side) && !/2×1/.test(side), "no class yet: no sorcery points or slots");
    check(/Previewing/.test(await text(".preview-mode")), "no class yet: the Barbarian card says Previewing");
  }
  await shot("1-class");
  await hit(".compact-classes .option, .option", /^Fighter/);
  if (phone) await hit("button", /Continue with Fighter/);
  await wait(500);
  // "Go" on this same step
  check(/thing.? to fix/.test(await text(".warnings")), "class step lists what's open");
  await hit(".warnings .link", /^Go$/);
  await wait(900);
  const lit = () => p.evaluate(() => { const e = document.querySelector(".todo-flash"); if (!e) return null; const r = e.getBoundingClientRect(); return { sec: e.dataset.todo, seen: r.top < innerHeight - 60 && r.bottom > 60 }; });
  const f1 = await lit();
  check(f1?.seen, `Go on the class step scrolls to ${f1?.sec}`);
  for (const s of [/^Perception/, /^Survival/]) await hit('[data-todo="class-skills"] .chip', s);
  await next();
  check(/Race/.test(await title()), "race step");
  check(!/No race yet choices/.test(await text("main")), "no empty 'No race yet choices' card");
  // the race's feat is a choice, not Alert already picked
  await hit(".option", /^Human \(Variant\)/);
  check(/Choose your .*Human.* feat/.test(await text(".warnings")), "Variant Human: the feat is still to choose");
  const feat = () => p.evaluate(() => { const s = [...document.querySelectorAll('[data-todo="species-choices"] select')].find((x) => [...x.options].some((o) => o.text === "Alert")); s.id = "qa-feat"; return [s.value, s.options[0].text]; });
  check((await feat()).join() === ",Choose a feat…", "the list says Choose a feat…");
  await p.evaluate(() => document.querySelector("#qa-feat").scrollIntoView({ block: "center", behavior: "instant" }));
  await shot("2-feat");
  await p.select("#qa-feat", "lucky");
  await wait(300);
  check(!/Human.* feat/.test(await text(".warnings")) && (await feat())[0] === "lucky", "picking Lucky clears the to-do");
  await hit(".option", /^Half-Orc/);
  // the note is up now: Next must still be free
  const free = await p.evaluate(() => { const n = [...document.querySelectorAll(".cr-foot button")].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.contains(t); }); return { note: !!document.querySelector(".just-changed"), n }; });
  check(free.note && free.n.every(Boolean), `"Just changed" is up and covers none of the ${free.n.length} bottom buttons`);
  await shot("2-note");
  await next();
  check(/Ability/.test(await title()), "Next worked with the note up");
  await wait(300);
  check(!(await p.$(".just-changed")), "the note is gone on the next step");
  await hit("button", /^Use this layout/);
  const cut = await p.evaluate(() => { const card = document.querySelector('[data-todo="ability-scores"]'), r = card.getBoundingClientRect(); return { over: card.scrollWidth - card.clientWidth, off: [...card.querySelectorAll("td, th")].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1).length }; });
  check(cut.over <= 1 && !cut.off, `ability table fits (${cut.over} px over, ${cut.off} cells cut)`);
  await p.evaluate(() => document.querySelector('[data-todo="ability-scores"]').scrollIntoView({ block: "start", behavior: "instant" }));
  await wait(300);
  await shot("3-abilities");
  await next();
  await hit(".option", /^Soldier/);
  await next();
  check(/Skills/.test(await title()), "skills step");
  check(/Intimidation is granted twice/.test(await text(".warnings")), "the doubled skill is flagged");
  await hit(".warnings .link", /^Go$/);
  await wait(1000);
  const f2 = await lit();
  check(f2?.sec === "skill-swap" && f2.seen, "Go scrolls to Replacement skill");
  await shot("4-swap");
  await hit('[data-todo="skill-swap"] .chip', /^Stealth/);
  check(!/granted twice/.test(await text(".warnings")), "picking Stealth clears the to-do");
  check(await p.evaluate(() => [...document.querySelectorAll(".skill-table tr.prof")].some((r) => /Stealth/.test(r.textContent))), "Stealth is proficient");
  await shot("5-swapped");
  await next();
  check(/Equipment/.test(await title()), "equipment step");
  const use = () => p.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Use this equipment/.test(x.textContent)).disabled);
  check(await use(), "the kit can't be taken while the weapon is open");
  check(/Still to pick/.test(await text('[data-todo="starting-equipment"]')), "and it says what's missing");
  await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Use this equipment/.test(x.textContent)).scrollIntoView({ block: "center", behavior: "instant" }));
  await shot("6-kit");
  await p.select('[data-todo="starting-equipment"] select', "Longsword");
  await wait(300);
  check(!(await use()), "with the weapon picked it can");
  await hit("button", /^Use this equipment/);
  check(/Longsword/.test(await text("main")), "the longsword is in");
  check((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways page scroll");
} catch (e) {
  check(false, String(e));
} finally {
  await b.close();
}
console.log(bad ? `${bad} FAILED` : "all ok");
process.exit(bad ? 1 : 0);
