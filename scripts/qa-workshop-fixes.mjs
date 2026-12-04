// Browser check of the Workshop fixes of 2026-12-03 (not part of npm test): locked layers (fill, paint, select,
// erase say so and change nothing), Duplicate lands beside the original, Esc finishes a line and a path, a reload
// right after a change asks first. Uses the test account (CF_TEST_EMAIL / CF_TEST_PASSWORD in .env.local) on a
// running dev server; makes a map "QA lock map" and deletes it at the end.
// node scripts/qa-workshop-fixes.mjs [http://localhost:5173]
import fs from "fs";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--window-size=1370,900"] });
const errors = [], dialogs = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1370, height: 900 });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", async (d) => { dialogs.push(d.type()); if (d.type() === "beforeunload") await d.dismiss(); else await d.accept(); });
  await page.goto(BASE, { waitUntil: "networkidle2" });
  if (await page.$('input[type="email"]')) {
    await page.type('input[type="email"]', env.CF_TEST_EMAIL);
    await page.type('input[type="password"]', env.CF_TEST_PASSWORD);
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".main-nav-link", { timeout: 20000 });
  await page.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((b) => b.textContent.includes("Workshop")).click());
  await wait(1200);
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("New map")).click());
  const frame = await (await page.waitForSelector(".map-editor iframe")).contentFrame();
  await frame.waitForSelector("#newMap.open", { timeout: 20000 });
  await frame.click("#blankGo");
  await wait(800);
  const scr = (wx, wy) => frame.evaluate((wx, wy) => { const r = document.getElementById("view").getBoundingClientRect(); return [wx * PXFT * view.z + view.x + r.left, wy * PXFT * view.z + view.y + r.top]; }, wx, wy);
  const click = async (wx, wy) => { const p = await scr(wx, wy); await page.mouse.click(...p); await wait(150); };
  const tool = (t) => frame.evaluate((t) => [...document.querySelectorAll("#rail .tool")].find((b) => b.title.startsWith(t)).click(), t);
  const toastText = () => frame.evaluate(() => document.getElementById("toast").textContent);
  const px = (wx, wy) => frame.evaluate((wx, wy) => [...tg.getImageData(Math.round(wx * TPX), Math.round(wy * TPX), 1, 1).data].join(","), wx, wy);
  const resetNote = () => frame.evaluate(() => { lockSaid = -Infinity; document.getElementById("toast").textContent = ""; });
  await frame.$eval("#mapName", (i) => { i.value = "QA lock map"; i.dispatchEvent(new Event("input")); });

  // a tree, then every layer locked
  await tool("Place");
  await frame.evaluate(() => useAsset("oak"));
  await click(40, 40);
  await frame.evaluate(() => { for (const k of ["high", "low", "ground", "terrain"]) locked[k] = true; rightPanel(); });
  await tool("Ground");
  await frame.evaluate(() => { brush.mat = "water"; panel(); });
  const before = await px(100, 80);
  await resetNote();
  await frame.evaluate(() => [...document.querySelectorAll("#side button")].find((b) => b.textContent.startsWith("Fill the whole map")).click());
  await wait(100);
  console.log("fill while locked: ground unchanged =", before === (await px(100, 80)), "· note:", await toastText());
  await resetNote(); await click(100, 80);
  console.log("paint while locked:", await toastText(), "· unchanged =", before === (await px(100, 80)));
  await tool("Select"); await resetNote(); await click(40, 40);
  console.log("click a locked tree:", await toastText());
  await tool("Erase"); await resetNote(); await click(40, 40);
  console.log("erase a locked tree:", await toastText(), "· items", await frame.evaluate(() => map.items.length));
  await frame.evaluate(() => { for (const k of ["high", "low", "ground", "terrain"]) locked[k] = false; rightPanel(); });

  // Duplicate lands beside
  await tool("Select"); await click(40, 40);
  await frame.evaluate(() => duplicateSel());
  console.log("duplicate:", await frame.evaluate(() => map.items.map((i) => `${i.a} at ${i.x.toFixed(0)},${i.y.toFixed(0)} ft`).join(" | ")));

  // Esc finishes a line and a path
  await tool("Line"); await click(20, 80); await click(60, 80); await page.keyboard.press("Escape"); await wait(150);
  console.log("line after Esc:", await toastText(), "· fence pieces", await frame.evaluate(() => map.items.filter((i) => A[i.a].line).length));
  await tool("Path"); await click(80, 10); await click(120, 30); await page.keyboard.press("Escape"); await wait(150);
  console.log("path after Esc: paths", await frame.evaluate(() => map.paths.length));
  await frame.waitForFunction(() => /Saved/.test(document.getElementById("footNote").textContent), { timeout: 20000 });

  // a change, then a reload at once: the page asks first (the test says "stay")
  await tool("Place"); await click(100, 60);
  await page.reload({ timeout: 3000 }).catch(() => {});
  await wait(1500);
  console.log("reload right after a change → dialogs:", dialogs.join(",") || "none", "· still in the builder:", !!(await page.$(".map-editor")));

  // clean up
  await frame.waitForFunction(() => /Saved/.test(document.getElementById("footNote").textContent), { timeout: 20000 });
  await frame.click("#backBtn");
  await page.waitForSelector(".map-editor", { hidden: true, timeout: 20000 });
  await wait(1200);
  const idx = await page.$$eval(".map-card", (c) => c.findIndex((x) => x.innerText.includes("QA lock map")));
  console.log("card:", await page.$$eval(".map-card", (c, i) => c[i].innerText.replace(/\n+/g, " / "), idx));
  await (await page.$$(".map-card .more-btn"))[idx].click();
  await wait(200);
  await page.evaluate(() => [...document.querySelectorAll(".more-menu button")].find((b) => b.textContent.includes("Delete")).click());
  await wait(2500);
  console.log("maps left with that name:", await page.$$eval(".map-card", (c) => c.filter((x) => x.innerText.includes("QA lock map")).length));
} finally {
  console.log(errors.length ? "errors: " + errors.join(" | ") : "no page errors");
  await browser.close();
}
