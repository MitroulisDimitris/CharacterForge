// Browser check of tasks 18-19 of docs/levels-6-10.md: the Progression tree to level 10 (PC and phone), the final-level
// story now at 10, and the new roll chips / trackers on the Sheet. Not part of npm test: logs in with the test account on
// a running dev server, imports characters, then removes them. Screenshots in test-results/tree610/.
//   node scripts/qa-tree610.mjs [http://localhost:5173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/tree610";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CHARS = [
  { name: "QA Tree Sorcerer", data: { cls: "sorcerer", subclass: "draconic", level: 9 } },
  { name: "QA Tree Cleric", data: { cls: "cleric", subclass: "life", level: 8 } },
  { name: "QA Tree Fighter", data: { cls: "fighter", level: 7, subclass: "" } },
];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900", "--use-angle=vulkan"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
const openChar = async (p, name) => {
  const at = await p.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, name);
  if (at) await p.mouse.click(...at);
  await wait(2000);
};
const tab = async (p, name) => { await clickText(p, '[role="tab"], .tabs button', name); await wait(1500); };
const treeInfo = (p) => p.evaluate(() => {
  const card = document.querySelector(".pt-card"), r = card?.getBoundingClientRect();
  return { ticks: [...document.querySelectorAll("[data-tick]")].map((t) => t.getAttribute("data-tick")).join(","), cardH: Math.round(r?.height ?? 0),
    hscroll: document.documentElement.scrollWidth > document.documentElement.clientWidth, steps: document.querySelectorAll("[data-node]").length };
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(1000);
  for (const ch of CHARS) {
    const file = path.join(os.tmpdir(), `qa-tree-${ch.data.cls}.json`);
    fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: ch.name, species: "human14", background: "acolyte14", ...ch.data } }));
    await clickText(page, ".main-nav-link, a, button", "My characters");
    await wait(1500);
    await (await page.$('input[type="file"][accept*="json"]')).uploadFile(file);
    await wait(2500);
  }

  // 1. Sorcerer 9: the tree on PC, then level up to 10: the final story
  await openChar(page, "QA Tree Sorcerer");
  await tab(page, "Progression");
  console.log("PC sorcerer 9 tree:", await treeInfo(page));
  await shot(page, "pc-sorcerer9-tree");
  await page.evaluate(() => document.querySelector('[data-tick="10"]')?.scrollIntoView({ block: "center" }));
  await wait(600);
  await shot(page, "pc-sorcerer9-top");
  if (!(await clickText(page, "button", "Level up to 10"))) throw new Error("no Level up to 10");
  await page.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
  await wait(500);
  if (!(await clickText(page, '[aria-label="Level up"] button', "choose later"))) await clickText(page, '[aria-label="Level up"] button', "Level up");
  let waited = 0;
  for (const t of [1500, 4000, 8000]) {
    await wait(t - waited);
    waited = t;
    const story = await page.evaluate(() => !!document.querySelector(".pt-overlay, .pt-story-x"));
    console.log(`  after ${t} ms: story on screen = ${story}`);
    await shot(page, `pc-sorcerer10-story-${t}`);
  }
  await page.keyboard.press("Escape");
  await wait(1000);
  console.log("PC sorcerer 10 tree:", await treeInfo(page), "· a Level up button still there:", await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => /Level up to 11/.test(b.textContent))));

  // 2. Cleric 8: roll chips and trackers on the Sheet
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  await openChar(page, "QA Tree Cleric");
  await tab(page, "Sheet");
  const sheet = await page.evaluate(() => document.querySelector("main")?.innerText ?? "");
  console.log("Cleric 8 sheet: Divine Strike chip =", /Divine Strike[\s\S]{0,80}1d8 radiant/.test(sheet), "· Blessed Strikes =", sheet.includes("Blessed Strikes"), "· Channel Divinity tracker =", sheet.includes("Channel Divinity"));
  await shot(page, "pc-cleric8-sheet");
  await tab(page, "Progression");
  await wait(4000);
  console.log("PC cleric 8 tree:", await treeInfo(page));
  await shot(page, "pc-cleric8-tree");

  // 3. Phone: the fighter's tree (no subclass yet: the later powers wait)
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  await openChar(page, "QA Tree Fighter");
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await wait(800);
  await tab(page, "Sheet");
  await tab(page, "Progression");
  await wait(4000);
  const info = await treeInfo(page);
  const tick7 = await page.evaluate(() => { const r = document.querySelector('[data-tick="7"]')?.getBoundingClientRect(); return r ? Math.round(r.top) : null; });
  console.log("Phone fighter 7 tree:", info, "· level-7 tick at y =", tick7, "(window 844)");
  await shot(page, "phone-fighter7-tree");
  const pow = await page.evaluate(() => [...document.querySelectorAll("[data-node]")].map((n) => n.innerText.trim()).filter((t) => /power/.test(t)));
  console.log("  waiting subclass powers:", pow.join(" | "));
  // the Sheet and the Level up window at phone width
  await tab(page, "Sheet");
  console.log("Phone fighter sheet: sideways scroll =", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    "· Indomitable later / Second Wind chip =", await page.evaluate(() => document.body.innerText.includes("Second Wind")));
  await shot(page, "phone-fighter7-sheet");
  if (!(await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Level up to 8") && b.offsetParent)))) await clickText(page, "button", "Details");
  await wait(600);
  if (await clickText(page, "button", "Level up to 8")) {
    await page.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
    await wait(600);
    console.log("Phone level-up window: sideways scroll =", await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
      "·", (await page.$eval('[aria-label="Level up"]', (m) => m.innerText.replace(/\n+/g, " | "))).slice(0, 200));
    await shot(page, "phone-fighter-levelup8");
    await page.keyboard.press("Escape");
    await wait(600);
  } else console.log("Phone: no Level up to 8 button (look at phone-fighter7-sheet.png)");
  await page.setViewport({ width: 1370, height: 900 });

  // clean up the test characters
  await clickText(page, ".main-nav-link, a, button", "My characters");
  await wait(1500);
  for (let round = 0; round < 8; round++) {
    let hit = false;
    for (const c of await page.$$("article")) {
      const t = await c.evaluate((x) => x.textContent);
      if (CHARS.some((ch) => t.includes(ch.name))) { await (await c.$(".more-btn")).click(); await wait(300); await clickText(page, ".more-menu button", "Delete"); await wait(900); hit = true; break; }
    }
    if (!hit) break;
  }
  await wait(7000);
  await page.reload({ waitUntil: "networkidle2" });
  await wait(2500);
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
  // The clicks above can miss; this removes every "QA " character from the test account for sure.
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
