// Browser check of the Wiki's DM section and the tables you roll on (src/dmTopics.ts, src/rollTable.ts).
//   node scripts/qa-wiki-dm.mjs [phone] [light] [http://localhost:5199]   → test-results/wiki-dm/
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const args = process.argv.slice(2), phone = args.includes("phone"), light = args.includes("light");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/wiki-dm/${phone ? "phone" : "pc"}${light ? "-light" : ""}`;
fs.mkdirSync(OUT, { recursive: true });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, what) => (ok || failed++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox", "--use-angle=vulkan"] });
const p = await b.newPage();
p.on("pageerror", (e) => check(false, "page error: " + (e.message ?? e)));
p.on("console", (m) => m.type() === "error" && check(false, "console: " + m.text().slice(0, 300)));
await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
await p.evaluateOnNewDocument((light) => light && localStorage.setItem("character-forge:theme", "light"), light);
const click = async (sel, re = /^/) => {
  const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.textContent.trim()) && x.getBoundingClientRect().width > 0) ?? null, sel, re.source)).asElement();
  if (!h) throw new Error(`not there: ${sel} ${re}`);
  await h.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await (phone ? h.tap() : h.click());
  await nap(500);
};
const text = (sel) => p.$eval(sel, (e) => e.textContent.trim()).catch(() => null);
const count = (sel) => p.$$eval(sel, (l) => l.filter((e) => e.getBoundingClientRect().width).length);
const shot = (n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const fits = async (t) => check((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, `${t}: no sideways scroll`);
const menu = async () => phone && (await click(".menu-btn"));
const section = async (re) => (await menu(), await click(".wiki-nav-sec", re), await nap(300));
const search = async (sel, q) => { await p.click(sel, { clickCount: 3 }); await p.keyboard.press("Backspace"); await p.type(sel, q); await nap(700); };
try {
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.type('input[type="email"]', env.CF_TEST_EMAIL);
  await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
  await p.click('button[type="submit"]');
  await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
  await nap(1500);
  await menu();
  await click(".main-nav-link", /^Wiki/);
  await nap(500);
  await shot("home");
  await fits("Wiki home");
  await click(".wiki-card", /^DM/);
  check((await count(".dm-topic")) === 26, `DM: 26 topics (${await count(".dm-topic")})`);
  await shot("topics");
  await fits("topics");
  for (const name of await p.$$eval(".dm-topic", (l) => l.map((e) => [e.querySelector("strong").textContent, e.querySelector("small").textContent]))) {
    await click(".dm-topic", new RegExp("^" + name[0]));
    const got = await count(".mon-row");
    if (String(got) !== name[1] || (await text("h1")) !== name[0]) check(false, `${name[0]}: ${got} rows, ${name[1]} promised`);
    await click(".dm-back");
  }
  check(true, "every topic opened and came back");

  await click(".dm-topic", /^Random encounters/);
  await shot("topic");
  await click(".mon-row", /^Forest Encounters/);
  await nap(900);
  check((await count(".roll-table-top .roll-chip")) === 4, "Forest: a die on each of the 4 tables");
  await click(".roll-table-top .roll-chip", /^Roll d100/);
  await p.waitForSelector(".roll-table-top p", { timeout: 9000 });
  const said = await text(".roll-table-top p"), total = await text(".dice-card-total strong"), row = await p.$eval("tr.picked", (e) => e.textContent);
  check(said.startsWith(total) && row.endsWith(said.slice(total.length).trim()), `rolled: ${said} (row "${row.slice(0, 40)}")`);
  await p.evaluate(() => document.querySelector(".roll-table-top").scrollIntoView({ block: "center" }));
  await nap(300);
  await shot("rolled");
  await fits("a rolled table");
  const before = said;
  let changed = false;
  for (let i = 0; i < 4 && !changed; i++) await click(".dice-again"), await nap(4500), (changed = (await text(".roll-table-top p")) !== before);
  check(changed && (await text(".roll-table-top p")).startsWith(await text(".dice-card-total strong")), "Roll again rolls on the table again");
  await p.keyboard.press("Escape");

  await click(phone ? ".mon-back" : ".dm-back");
  if (phone) check((await text("h1")) === "Random encounters", "phone: back to the topic's list"), await click(".dm-back");
  await click(".dm-topic", /^Treasure and rewards/);
  await click(".mon-row", /^Individual Treasure/);
  await nap(600);
  await click("td .roll-chip", /×/);
  await nap(4500);
  const x = await text(".dice-card-lines");
  check(/×/.test(x ?? ""), `multiplied dice: ${await text(".dice-card-total")} (${x})`);
  await shot("treasure");
  await fits("treasure");
  await p.keyboard.press("Escape");

  await section(/^Rules/);
  check((await count(".lookup > .lk-filters:first-of-type .lk-kind")) <= 16, `Rules: ${await count(".lookup > .lk-filters:first-of-type .lk-kind")} chips left`);
  await shot("rules");
  await search(".lk-search input", "madness");
  check(!(await p.$$eval(".mon-row strong", (l) => l.some((e) => e.textContent === "Madness"))), "Rules: Madness isn't there any more");
  await menu();
  await click(".main-nav-link", /^Wiki/);
  await search(".wiki-search input", "madness");
  await click(".mon-row", /^Madness/);
  await nap(500);
  check((await text(".wiki-page h2")) === "Madness", "the big search opens a DM page");
  if (!phone) check((await text("h1")) === "Disease, poison, madness", "…with its topic's list beside it");
  await shot("madness");
  await click(".mon-star");
  await menu();
  await click(".main-nav-link", /^Wiki/);
  await click(".lk-ref", /^Madness/);
  check((await text(".wiki-page h2")) === "Madness", "a starred DM page opens");
  await click(".mon-star");
} catch (e) {
  check(false, "stopped: " + e.message);
  await shot("stopped");
} finally {
  await b.close();
}
console.log(failed ? `${failed} failed` : "all ok");
process.exit(failed ? 1 : 0);
