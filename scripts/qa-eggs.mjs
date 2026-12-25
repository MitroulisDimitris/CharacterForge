// Browser check of the easter eggs in Settings (docs/easter-eggs.md): each one is found the way a person would, and everything is back after.
//   node scripts/qa-eggs.mjs [phone] [light] [http://localhost:5199]   → test-results/eggs/   (needs the dev server: it reads window.eggGame)
// Test account only. The song bucket is pretended here (nothing is uploaded), and so is pointer lock: the real one takes the user's cursor.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const args = process.argv.slice(2), phone = args.includes("phone"), light = args.includes("light");
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const OUT = `test-results/eggs/${phone ? "phone" : "pc"}${light ? "-light" : ""}`;
fs.mkdirSync(OUT, { recursive: true });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, what) => (ok || failed++, console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const yes = (p) => p.then(() => true, () => false);

/** Eight seconds of a quiet tone as a wav. */
const tone = (() => {
  const n = 64000, b = Buffer.alloc(44 + n);
  b.write("RIFF", 0), b.writeUInt32LE(36 + n, 4), b.write("WAVEfmt ", 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24), b.writeUInt32LE(8000, 28), b.writeUInt16LE(1, 32), b.writeUInt16LE(8, 34), b.write("data", 36), b.writeUInt32LE(n, 40);
  for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(20 * Math.sin(i / 3));
  return b;
})();
let songs = [], admin = false, saved = 0, downloads = 0;

const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox", "--mute-audio"] });
const p = await b.newPage();
p.on("pageerror", (e) => check(false, "page error: " + (e.message ?? e)));
p.on("console", (m) => m.type() === "error" && check(false, "console: " + m.text().slice(0, 300)));
await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 900 });
await p.evaluateOnNewDocument((light) => {
  if (light) localStorage.setItem("character-forge:theme", "light");
  let el = null;
  const set = (v) => ((el = v), setTimeout(() => document.dispatchEvent(new Event("pointerlockchange"))));
  Object.defineProperty(Document.prototype, "pointerLockElement", { configurable: true, get: () => el });
  Element.prototype.requestPointerLock = function () { set(this); return Promise.resolve(); };
  Document.prototype.exitPointerLock = () => { if (el) set(null); };
  window.players = new Set();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.players.add(this); return play.call(this); };
}, light);
await p.setRequestInterception(true);
p.on("request", async (r) => {
  const url = new URL(r.url()), head = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const say = (v) => r.respond({ status: 200, headers: head, contentType: "application/json", body: JSON.stringify(v) });
  if (url.pathname.includes("/storage/v1/object") && url.pathname.includes("egg-song") || url.pathname.endsWith("/object/move")) {
    if (r.method() === "OPTIONS") return r.respond({ status: 200, headers: head });
    if (url.pathname.includes("/list/")) return say(songs.map((name) => ({ name })));
    if (url.pathname.endsWith("/move")) { const m = JSON.parse(r.postData()); songs = songs.map((s) => (s === m.sourceKey ? m.destinationKey : s)); return say({ message: "ok" }); }
    if (r.method() === "DELETE") { const { prefixes } = JSON.parse(r.postData()); songs = songs.filter((s) => !prefixes.includes(s)); return say([]); }
    if (r.method() === "POST") { songs.push(decodeURIComponent(url.pathname.split("/").pop())); return say({ Key: "x", Id: "1" }); }
    downloads++;
    return r.respond({ status: 200, headers: head, contentType: "audio/wav", body: tone });
  }
  if (url.pathname.endsWith("/rest/v1/profiles") && r.method() === "PATCH" && /display_name/.test(r.postData() ?? "")) { saved++; return r.respond({ status: 204, headers: head }); }
  if (admin && url.pathname.endsWith("/rest/v1/profiles") && r.method() === "GET" && /is_admin/.test(url.search)) {
    const res = await fetch(r.url(), { headers: r.headers() }), one = await res.json();
    return say(Array.isArray(one) ? one.map((x) => ({ ...x, is_admin: true })) : { ...one, is_admin: true });
  }
  r.continue();
});
await p.goto(BASE, { waitUntil: "networkidle2" });
await p.type('input[type="email"]', env.CF_TEST_EMAIL);
await p.type('input[type="password"]', env.CF_TEST_PASSWORD);
await p.click('button[type="submit"]');
await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
await nap(2000);

const click = async (sel, re = /^/, quick) => {
  const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find((x) => new RegExp(src).test(x.getAttribute("aria-label") || x.textContent.trim()) && x.getBoundingClientRect().width > 0) ?? null, sel, re.source)).asElement();
  if (!h) throw new Error(`not there: ${sel} ${re}`);
  if (!quick) await h.evaluate((e) => e.scrollIntoView({ block: "nearest" }));
  await (phone ? h.tap() : h.click());
  await nap(quick ? 40 : 250);
};
const menu = async () => phone && (await click(".menu-btn"), await nap(400));
const tab = (re) => click(".settings [role=tab]", re);
const settings = async () => (await menu(), await click(".settings-link"), await p.waitForSelector(".set-panel"), await nap(400));
/** Away and back: a new visit. */
const again = async () => (await menu(), await click(".main-nav-link", /^My characters/), await nap(700), await settings());
const live = () => p.evaluate(() => !!document.querySelector(".egg"));
const over = (ms) => yes(p.waitForFunction(() => !document.querySelector(".egg"), { timeout: ms }));
const clean = () => p.evaluate(() => !document.querySelector(".egg, [data-egg-ye], [data-egg-gone]") && !document.pointerLockElement && !document.documentElement.classList.contains("egg-clip") && [...window.players].every((a) => a.paused));
const singing = () => p.evaluate(() => [...window.players].some((a) => !a.paused && a.src.startsWith("blob:")));
const shot = (n) => p.screenshot({ path: path.join(OUT, n + ".png") });
const doorOut = async (t) => {
  check(await yes(p.waitForSelector(".egg-door", { timeout: 9000 })), `${t}: the green door is there`);
  await nap(700);
  await (phone ? p.tap(".egg-door") : p.click(".egg-door"));
  check((await over(2500)) && (await clean()), `${t}: the door ends it, all back to normal`);
};
const point = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
/** A tap where he is really the thing on top. */
const tapHim = async () => {
  const q = await p.evaluate(() => {
    for (const k of document.querySelectorAll(".egg-him.hot")) {
      const r = k.getBoundingClientRect();
      for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) {
        const x = r.x + (r.width * i) / 10, y = r.y + (r.height * j) / 10;
        if (x > 2 && y > 2 && x < innerWidth - 2 && y < innerHeight - 2 && document.elementFromPoint(x, y) === k) return [x, y];
      }
    }
  });
  if (q) await point(...q);
  return !!q;
};
const bigger = async (n) => { for (let i = 0; i < n; i++) await click(".set-size button", /^Bigger$/, true); };
const number = () => p.$eval(".set-size .now", (e) => e.textContent.trim());
const type = async (v) => {
  await p.click(".set-form .set-field", { clickCount: 3 });
  await p.keyboard.type(v);
  await p.keyboard.press("Enter");
};

try {
  await settings();
  await tab(/^Account/);
  check(!(await p.$(".set-song")), "no Song row for a normal account");
  songs = ["1_5_Test-song.wav"]; // starts at 0.5 s

  // ---- the name
  const name = await p.$eval(".set-form .set-field", (e) => e.value);
  await type("Kanye");
  check(await yes(p.waitForSelector(".egg", { timeout: 5000 })), "name: he comes");
  check((await p.$eval(".set-form .set-field", (e) => e.value)) === name && !saved, "name: the real one stays, nothing is saved");
  if (!phone) {
    check(await yes(p.waitForSelector(".egg-game", { timeout: 5000 })), "name: the chase starts");
    await nap(150);
    await shot("chase0");
    await nap(1000);
    await shot("chase1");
    check(await singing(), "name: the song plays");
    const a = await p.evaluate(() => eggGame.debug.me.a);
    await p.keyboard.down("ArrowRight"), await nap(250), await p.keyboard.up("ArrowRight");
    check((await p.evaluate(() => eggGame.debug.me.a)) !== a, "name: the keys turn you");
    check(await yes(p.waitForFunction(() => !document.querySelector(".egg-game") && document.querySelector("[data-egg-ye]"), { timeout: 60000 })), "name: caught, then everything is him");
  } else check(!(await p.$(".egg-game")), "name: no chase on a phone");
  await p.waitForSelector(".egg-door", { timeout: 15000 });
  await nap(700);
  await shot("everything");
  check((await p.$eval(".settings", (e) => e.querySelectorAll("button:not([data-egg-ye])").length)) <= 1, "name: the buttons are him");
  await point(phone ? 200 : 700, 300);
  check(await live(), "name: a tap doesn't press what's underneath");
  await doorOut("name");
  if (!phone) {
    await type("ye");
    await p.waitForSelector(".egg-game");
    await nap(700);
    await p.evaluate(() => { const d = eggGame.debug; d.me.x = (d.doorCell % d.N) + 0.5; d.me.y = ((d.doorCell / d.N) | 0) + 0.5; d.me.a = Math.atan2(((d.door / d.N) | 0) + 0.5 - d.me.y, (d.door % d.N) + 0.5 - d.me.x); });
    await p.keyboard.down("w"), await nap(600);
    await shot("chase-out");
    await p.keyboard.up("w");
    check(await yes(p.waitForFunction(() => !document.querySelector(".egg-game") && document.querySelector("[data-egg-ye]"), { timeout: 6000 })), "name: got out, then everything is him");
    await p.keyboard.press("Escape");
    await nap(150);
    check(await clean(), "Esc ends it");
  }
  check(!saved, "no name was saved");

  // ---- bigger than the biggest
  await tab(/^Look/);
  await bigger(3); // 100 → 110 → 120 → 130
  check((await number()) === "130%" && (await p.evaluate(() => document.documentElement.style.zoom)) === "1.2", "size: the number goes on, the page doesn't");
  await nap(3000);
  check((await number()) === "120%", "size: the number comes back by itself");
  await bigger(4);
  check(await yes(p.waitForSelector(".egg.blocks", { timeout: 3000 })), "size: the 4th press past it");
  await nap(700);
  await shot("scare");
  check(await singing(), "size: the song plays with the jumpscare");
  check((await over(8000)) && (await clean()) && (await number()) === "120%", "size: over by itself");
  await bigger(4);
  check(await yes(p.waitForSelector(".egg-him .egg-loot", { timeout: 6000 })), "size: then the thief, with a button");
  check((await p.$$("[data-egg-gone]")).length === 1, "thief: one button is gone");
  await nap(150);
  await shot("thief1");
  check(await tapHim(), "thief: tapped");
  check((await over(5000)) && (await clean()), "thief: it's back, over");
  await bigger(4), await nap(400), await over(8000);
  await bigger(4);
  await yes(p.waitForSelector(".egg-edge .egg-loot", { timeout: 9000 }));
  await nap(700);
  await shot("thief2");
  check((await over(22000)) && (await clean()), "thief: ignored, he gives it back himself");
  await click(".set-size .now");

  // ---- half a minute of nothing
  await again();
  await nap(27500);
  check(!(await live()), "idle: nothing at 28 s");
  await nap(5500);
  check(await live(), "idle: he is there at 33 s");
  await nap(1500);
  await shot("idle");
  if (phone) await point(195, 200);
  else await p.mouse.move(500, 400), await p.mouse.move(520, 420);
  await nap(1400);
  let hits = 0;
  for (let i = 0; i < 500 && hits < 6; i++) {
    await nap(60);
    if (!(await p.$(".egg-edge"))) continue;
    await nap(280);
    if (hits < 3) await shot("peek" + hits);
    if (await tapHim()) hits++, await nap(420);
  }
  check((await over(12000)) && (await clean()), `peekaboo: ${hits} taps, the big face, over`);
  await nap(32000);
  check(!(await live()), "idle: only once a visit");

  // ---- can't make up your mind
  await again();
  for (let i = 0; i < 6; i++) await click(".set-seg button", i % 2 ? /^Full$/ : /^Off$/, true);
  check(await yes(p.waitForSelector(".egg", { timeout: 3000 })), "motion: he comes");
  await nap(2600);
  await shot("furniture1");
  await nap(4400);
  await shot("furniture2");
  check(await p.evaluate(() => scrollX === 0 && /clip|hidden/.test(getComputedStyle(document.documentElement).overflowX)), "motion: the page can't slide sideways");
  check(await over(16000), "motion: over by itself");
  const lean = () => p.$eval(".set-panel", (e) => e.style.transform);
  check((await lean()) !== "", "motion: the card stays crooked");
  await shot("furniture3");
  await click(".set-panel .set-text strong");
  await nap(400);
  check((await lean()) === "" && (await clean()), "motion: a tap straightens it");
  check((await p.evaluate(() => document.documentElement.dataset.motion)) === "full", "motion: the setting is what was picked");

  // ---- the title
  const title = phone ? ".settings-page .drawer-title" : ".settings-title span";
  for (let i = 0; i < 4; i++) await click(title, /^/, true);
  check(!(await live()), "title: nothing after 4");
  await click(title, /^/, true);
  check(await yes(p.waitForSelector(".egg", { timeout: 3000 })), "title: the 5th tap");
  const { w, h } = await p.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  for (let i = 0; i < 12; i++) await point(w * (0.12 + ((i * 0.37) % 0.66)), h * (0.15 + ((i * 0.23) % 0.5))), await nap(130);
  await nap(1800);
  await shot("throw");
  await doorOut("title");

  // ---- leaving the page in the middle, and less motion on the device
  for (let i = 0; i < 5; i++) await click(title, /^/, true);
  await p.waitForSelector(".egg");
  await nap(300);
  await p.evaluate(() => (location.hash = "")); // nothing should break
  await p.keyboard.press("Escape");
  await nap(200);
  check(await clean(), "Esc ends the throwing");
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (let i = 0; i < 6; i++) await click(title, /^/, true);
  await nap(500);
  check(!(await live()), "a device that asks for less motion: he stays away");
  await p.emulateMediaFeatures([]);
  check(downloads === 1, `the song was downloaded once (${downloads})`);

  // ---- the admin's Song row (storage and admin are pretended)
  admin = true;
  songs = [];
  await p.reload({ waitUntil: "networkidle2" });
  await nap(1500);
  await settings();
  await tab(/^Account/);
  await p.waitForSelector(".set-song");
  await nap(500);
  await shot("song-none");
  fs.writeFileSync(path.join(OUT, "All of it.wav"), tone);
  const file = await p.$(".set-song input[type=file]");
  await file.uploadFile(path.join(OUT, "All of it.wav"));
  await nap(900);
  check(songs.length === 1 && /^\d+_0_All-of-it\.wav$/.test(songs[0]), `song: uploaded as ${songs[0]}`);
  await p.click(".set-song .set-field", { clickCount: 3 });
  await p.keyboard.type("1.2");
  await click(".set-song .btn", /^Save start$/);
  await nap(600);
  check(/^\d+_12_All-of-it\.wav$/.test(songs[0]), `song: the start is saved (${songs[0]})`);
  await click(".set-song .btn", /^Play$/);
  await nap(300);
  check(await singing(), "song: Play plays it");
  await shot("song");
  await click(".set-song .btn", /^Stop$/);
  check(!(await singing()), "song: Stop stops it");
  await file.uploadFile(path.join(OUT, "All of it.wav"));
  await nap(900);
  check(songs.length === 1, "song: a new one replaces the old");
  await click(".set-song .btn", /^Remove$/);
  await nap(500);
  check(!songs.length, "song: removed");
  check((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, "song: no sideways scroll");
} catch (e) {
  check(false, "stopped: " + e.message);
  await shot("stopped");
} finally {
  await b.close();
}
console.log(failed ? `${failed} failed` : "all ok");
process.exit(failed ? 1 : 0);
