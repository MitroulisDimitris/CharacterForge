// Browser check of levels 6-10 (task 2 of docs/levels-6-10.md), not part of npm test: logs in with the test account
// (CF_TEST_EMAIL / CF_TEST_PASSWORD in .env.local) on a running dev server, imports a level-5 Life cleric, levels it
// up to 10 through the Level up window ("choose later"), and looks at the sheet, the Abilities tab (feat cards at 4
// and 8) and the Progression tab; then deletes it. Screenshots in test-results/levels/.
// node scripts/qa-levels.mjs [http://localhost:5173]
import fs from "fs";
import os from "os";
import path from "path";
import puppeteer from "puppeteer-core";
import { cleanupQA } from "./qa-cleanup.mjs";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/levels";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAME = "QA Levels Cleric";
const file = path.join(os.tmpdir(), "qa-levels-cleric.json");
fs.writeFileSync(file, JSON.stringify({ format: "character-forge", system: "dnd2014", books: ["PHB14", "XGE", "TCE"], character: { edition: "2014", name: NAME, cls: "cleric", subclass: "life", species: "human14", background: "acolyte14", level: 5 } }));

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(text) && x.offsetParent); if (b) b.click(); return !!b; }, sel, text);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("dialog", (d) => (console.log("dialog:", d.message()), d.accept()));
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  await wait(1000);
  // import
  const input = await page.$('input[type="file"][accept*="json"]');
  await input.uploadFile(file);
  await wait(2500);
  await shot(page, "0-after-import");
  if (!(await page.evaluate((n) => document.body.innerText.includes(n), NAME))) throw new Error("import didn't show the character");
  // open it if the library is still showing
  const at = await page.evaluate((n) => { const el = [...document.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim().toLowerCase() === n.toLowerCase())[0]; const r = el?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, NAME);
  if (at) await page.mouse.click(...at);
  await wait(2000);
  await shot(page, "1-level5");
  for (let lvl = 6; lvl <= 10; lvl++) {
    if (!(await clickText(page, "button", `Level up to ${lvl}`))) throw new Error("no Level up button for " + lvl);
    await page.waitForSelector('[aria-label="Level up"]', { timeout: 10000 });
    await wait(600);
    const gains = await page.$eval('[aria-label="Level up"]', (m) => m.innerText.replace(/\n+/g, " | ").slice(0, 600));
    console.log(`level ${lvl}:`, gains);
    if (lvl === 6 || lvl === 8 || lvl === 9 || lvl === 10) await shot(page, `2-levelup-${lvl}`);
    const later = await clickText(page, '[aria-label="Level up"] button', "choose later");
    if (!later) await clickText(page, '[aria-label="Level up"] button', "Level up");
    await wait(1800);
    // a level-up switches to the Progression tab and may show a card: close anything modal
    await page.keyboard.press("Escape");
    await wait(600);
  }
  const lvlNow = await page.evaluate(() => document.body.innerText.match(/Level (\d+)/)?.[1]);
  console.log("level shown:", lvlNow);
  await shot(page, "3-progression-10");
  for (const tab of ["Sheet", "Abilities", "Spells", "Class"]) {
    await clickText(page, '[role="tab"], .tabs button', tab);
    await wait(1200);
    await shot(page, `4-${tab.toLowerCase()}-10`);
    if (tab === "Sheet") console.log("sheet:", (await page.evaluate(() => document.querySelector("main")?.innerText ?? "")).replace(/\n+/g, " | ").slice(0, 500));
    if (tab === "Abilities") console.log("feat cards:", await page.evaluate(() => [...document.querySelectorAll("h2, h3")].map((h) => h.textContent).filter((t) => /feat/i.test(t)).join(", ")));
  }
  // to-dos left from "choose later"
  console.log("to do:", (await page.evaluate(() => document.querySelector(".todo, .hero-todo, [class*=todo]")?.innerText ?? "")).replace(/\n+/g, " | ").slice(0, 400));
  // clean up: back to the library and delete
  await clickText(page, "button, a", "My characters");
  await wait(1500);
  const idx = await page.$$eval("article, .char-card, .hero-card", (c, n) => c.findIndex((x) => x.textContent.includes(n)), NAME);
  const cards = await page.$$("article, .char-card, .hero-card");
  if (idx >= 0) {
    const more = await cards[idx].$(".more-btn");
    if (more) {
      await more.click();
      await wait(300);
      await clickText(page, ".more-menu button", "Delete");
      // the account is saved a moment after a change: wait for it
      await wait(6000);
    }
  }
  console.log("left with that name:", await page.evaluate((n) => document.body.innerText.split(n).length - 1, NAME));
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
  // The clicks above can miss; this removes every "QA " character from the test account for sure.
  console.log("cleanup:", await cleanupQA().then((n) => (n.length ? `removed ${n.join(", ")}` : "nothing left"), (e) => "failed: " + e.message));
}
