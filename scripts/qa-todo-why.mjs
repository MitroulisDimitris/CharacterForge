// The (i) on "Remove …" to-dos (2026-12-22), test account only: it opens a card with the reason, the to-do still jumps
// to its section, and to-dos within the limit have none.
//   node scripts/qa-todo-why.mjs [light] [phone] [base=http://localhost:5199] → test-results/todo-why/
import fs from "fs";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";
const args = process.argv.slice(2), light = args.includes("light"), phone = args.includes("phone");
const BASE = args.find((a) => a.startsWith("base="))?.slice(5) ?? "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = "test-results/todo-why/";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what) => (ok || bad++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await db.auth.signInWithPassword({ email: env.CF_TEST_EMAIL, password: env.CF_TEST_PASSWORD });
  const thing = (name, i) => ({ id: "i" + i, name, qty: 1, weight: 1, equipped: true, attuned: true });
  const data = { edition: "2014", name: "QA Why", cls: "paladin", level: 5, subclass: "vengeance", fightingStyle: "defense", species: "human14", background: "soldier14", classSkills: ["persuasion", "insight"], cantrips: [], metamagic: [], languages: ["Common", "Elvish", "Dwarvish", "Giant"], base: { STR: 15, DEX: 10, CON: 13, INT: 8, WIS: 12, CHA: 14 }, level4Feat: "asi", level4AsiMode: "+2", level4A: "STR", prepared: ["Bless", "Command", "Cure Wounds", "Heroism", "Aid", "Find Steed"], inventory: ["Cloak of Protection", "Ring of Protection", "Gauntlets of Ogre Power", "Bracers of Defense"].map(thing) };
  const { error } = await db.from("characters").insert({ id: "qa-why-" + Date.now().toString(36), system: "dnd2014", books: ["PHB14", "XGE", "TCE"], data });
  if (error) throw error;
  const p = await b.newPage();
  p.on("pageerror", (e) => check(false, "page error: " + e.message));
  p.on("console", (m) => m.type() === "error" && check(false, "console: " + m.text()));
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  await p.reload({ waitUntil: "networkidle2" });
  await p.type("input[type=email]", env.CF_TEST_EMAIL);
  await p.type("input[type=password]", env.CF_TEST_PASSWORD);
  await p.click("button[type=submit]");
  await p.waitForSelector(".hero-card-open");
  await wait(800);
  await p.evaluate(() => [...document.querySelectorAll(".hero-card-open")].find((x) => (x.textContent + x.getAttribute("aria-label")).includes("QA Why")).click());
  await wait(2000);
  // phones: the list is under "Details"
  const openList = async () => {
    if (await p.evaluate(() => document.querySelector(".todo-list")?.getClientRects().length)) return;
    await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Details").click());
    await wait(700);
  };
  await openList();
  const rows = await p.evaluate(() => [...document.querySelectorAll(".todo-list li")].map((li) => ({ text: li.querySelector(".todo-go").textContent, info: !!li.querySelector(".score-info") })));
  console.log(rows);
  const over = (r) => /^Remove|but only|^Attuned to|^Carrying/.test(r.text);
  check(rows.filter(over).length === 3 && rows.every((r) => r.info === over(r)), "every over-the-limit to-do has an (i), the others none");
  for (const [i, start] of ["Remove", "4 languages", "Attuned"].entries()) {
    const at = await p.evaluate((s) => {
      const li = [...document.querySelectorAll(".todo-list li")].find((x) => x.textContent.startsWith(s));
      li.scrollIntoView({ block: "center" });
      const r = li.querySelector(".score-info").getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, start);
    await wait(300);
    if (phone) await p.touchscreen.tap(at.x, at.y);
    else await p.mouse.click(at.x, at.y);
    await wait(400);
    const card = await p.evaluate(() => {
      const c = document.querySelector(".score-pop");
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return { text: c.innerText.replace(/\n+/g, " | "), fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1 };
    });
    check(card?.fits && /to go/.test(card.text), `${start}: ${card?.text}`);
    await p.screenshot({ path: `${OUT}${phone ? "phone" : "pc"}-${light ? "light" : "dark"}-${i}.png` });
    await p.keyboard.press("Escape");
    await wait(200);
  }
  await p.evaluate(() => [...document.querySelectorAll(".todo-go")].find((x) => x.textContent.startsWith("Remove")).click());
  await wait(900);
  check(await p.evaluate(() => !!document.querySelector(".todo-flash")), "the to-do itself still opens its section");
} catch (e) {
  check(false, e.message);
} finally {
  await b.close();
  await cleanupQA();
}
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
