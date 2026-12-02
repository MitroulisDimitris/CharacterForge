// Browser check of the Workshop (map builder beta), not part of npm test: logs in with the test account
// (CF_TEST_EMAIL / CF_TEST_PASSWORD in .env.local) on a running dev server, opens the Workshop, makes a map
// from a ready small map, paints, goes back, reopens it, then deletes it. Screenshots in test-results/workshop/.
// node scripts/qa-workshop.mjs [http://localhost:5173]
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
const OUT = "test-results/workshop";
fs.mkdirSync(OUT, { recursive: true });
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push("page: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("frameattached", (f) => f.page()?.on?.("pageerror", (e) => errors.push("frame: " + e.message)));
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  const nav = await page.$$eval(".main-nav-link", (b) => b.map((x) => x.textContent));
  console.log("menu:", nav.join(" | "));
  await page.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((b) => b.textContent.includes("Workshop")).click());
  await page.waitForFunction(() => /Workshop/.test(document.querySelector("h1")?.textContent || ""), { timeout: 10000 });
  await wait(1500);
  await shot(page, "1-list");
  const note = await page.$eval("main, .workshop-main", (m) => m.innerText.slice(0, 300));
  console.log("list:", note.replace(/\n+/g, " / "));
  const before = await page.$$eval(".map-card", (c) => c.length);

  // New map → ready small map
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("New map")).click());
  await page.waitForSelector(".map-editor iframe");
  const frame = await (await page.$(".map-editor iframe")).contentFrame();
  await frame.waitForSelector("#newMap.open", { timeout: 20000 });
  await wait(1500);
  await shot(page, "2-new");
  await frame.click("#starts .card");
  await frame.waitForFunction(() => !document.querySelector("#newMap.open"), { timeout: 20000 });
  await wait(800);
  // paint a stroke of ground so the ground picture changes
  await frame.evaluate(() => [...document.querySelectorAll("#rail .tool")].find((b) => b.title.startsWith("Ground")).click());
  const box = await (await frame.$("#view")).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  await frame.$eval("#mapName", (i) => { i.value = "QA workshop map"; i.dispatchEvent(new Event("input")); });
  await frame.waitForFunction(() => /Saved|Couldn't/.test(document.getElementById("footNote").textContent), { timeout: 30000 });
  const status = await frame.$eval("#footNote", (e) => e.textContent);
  console.log("status:", status);
  await shot(page, "3-editor");

  // back → list, the map is there
  await frame.click("#backBtn");
  await page.waitForSelector(".map-editor", { hidden: true, timeout: 20000 });
  await wait(1500);
  await shot(page, "4-list-after");
  const cards = await page.$$eval(".map-card", (c) => c.map((x) => x.innerText.replace(/\n+/g, " / ")));
  console.log(`cards: ${before} → ${cards.length}`, cards.slice(0, 3));
  const mine = cards.findIndex((c) => c.includes("QA workshop map"));
  if (mine >= 0) {
    // reopen
    await page.$$eval(".map-card-open", (b, i) => b[i].click(), mine);
    const f2 = await (await page.waitForSelector(".map-editor iframe")).contentFrame();
    await page.waitForSelector(".map-editor-cover", { hidden: true, timeout: 30000 });
    await wait(1500);
    const info = await f2.evaluate(() => ({ name: document.getElementById("mapName").value, count: document.getElementById("count").textContent }));
    console.log("reopened:", info);
    await shot(page, "5-reopened");
    await f2.click("#backBtn");
    await page.waitForSelector(".map-editor", { hidden: true, timeout: 20000 });
    await wait(1000);
    // delete it
    page.on("dialog", (d) => d.accept());
    const idx = await page.$$eval(".map-card", (c) => c.findIndex((x) => x.innerText.includes("QA workshop map")));
    const more = (await page.$$(".map-card .more-btn"))[idx];
    await more.click();
    await page.evaluate(() => [...document.querySelectorAll(".more-menu button")].find((b) => b.textContent.includes("Delete")).click());
    await wait(2500);
    console.log("after delete:", await page.$$eval(".map-card", (c) => c.length));
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await browser.close();
}
