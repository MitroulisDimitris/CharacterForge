// Browser check of maps in sessions (docs/maps-in-sessions.md; migration 20261210_session_maps.sql), both sides live:
// the test account hosts ("QA Map Session") and the second test account plays (CF_TEST2_EMAIL / CF_TEST2_PASSWORD).
// Not part of npm test: needs a running dev server and both accounts.
//   node scripts/qa-session-map.mjs [light] [phone] [size=1.2]      → test-results/session-map/
// The DM adds a Workshop map, places the party and shows it; the player sees it, moves their own token (tap, then tap
// a square) and the DM's board follows; the DM drags a monster and the player's board follows. Row rules are checked
// straight from the player's account: hidden tokens never arrive, no direct writes, only their own token moves.
import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { cleanupQA } from "./qa-cleanup.mjs";

const args = process.argv.slice(2);
const light = args.includes("light");
const phone = args.includes("phone");
// size=1.2: the whole app zoomed (the − / + under the skin switch, src/uiSize.ts)
const SIZE = args.find((a) => a.startsWith("size="))?.slice(5) ?? null;
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
if (!env.CF_TEST2_EMAIL) throw new Error("CF_TEST2_EMAIL / CF_TEST2_PASSWORD missing in .env.local");
const OUT = `test-results/session-map/${light ? "light" : "dark"}-${phone ? "phone" : "desk"}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const BOOKS = ["PHB14", "XGE", "TCE"];
const SESSION = "QA Map Session";
const MAPNAME = "QA Map";
const results = [];
const check = (ok, what) => (results.push([ok, what]), console.log(`${ok ? "ok  " : "FAIL"} ${what}`));
const errors = [];
const nativeDialogs = [];
const until = async (f, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await f();
    if (v || Date.now() > end) return v;
    await wait(300);
  }
};

// ---------------------------------------------------------------- the database: host, player, a session, a map, a seat
const client = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const host = client(), player = client();
for (const [c, e, pw] of [[host, env.CF_TEST_EMAIL, env.CF_TEST_PASSWORD], [player, env.CF_TEST2_EMAIL, env.CF_TEST2_PASSWORD]]) {
  const { error } = await c.auth.signInWithPassword({ email: e, password: pw });
  if (error) throw new Error(`login ${e}: ${error.message}`);
}
const hostId = (await host.auth.getUser()).data.user.id;
const playerId = (await player.auth.getUser()).data.user.id;
await host.from("sessions").delete().eq("name", SESSION);
await host.from("maps").delete().eq("name", MAPNAME);
await player.from("characters").delete().like("data->>name", "QA %");
const { data: session, error: sErr } = await host.from("sessions").insert({ name: SESSION, system: "dnd2014", books: BOOKS }).select("id").single();
if (sErr) throw sErr;
const probe = await host.from("session_maps").select("id").limit(1);
if (probe.error) throw new Error("The maps-in-sessions tables are missing: run supabase/migrations/20261210_session_maps.sql first (" + probe.error.message + ")");
// a small Workshop map: 20 × 14 squares, with a few pieces so the picture has something on it
const { error: mErr } = await host.from("maps").insert({ name: MAPNAME, data: { v: 3, w: 20, h: 14, grid: 5, items: [{ a: "wall", x: 92.5, y: 65, rot: 0, s: 1, v: 0, uid: 1, layer: "high" }], paths: [], notes: [{ id: 1, x: 52.5, y: 12.5, text: "QA secret door" }] } });
if (mErr) throw mErr;
const { data: code } = await host.rpc("session_code", { sid: session.id });
const charId = "qa-map-" + Date.now().toString(36);
const character = { edition: "2014", name: "QA Map Player", species: "human14", background: "soldier14", cls: "fighter", level: 3, fightingStyle: "defense", classSkills: ["athletics", "perception"], cantrips: [], prepared: [], metamagic: [], base: { STR: 15, DEX: 14, CON: 13, INT: 10, WIS: 12, CHA: 8 } };
{
  const { error } = await player.from("characters").insert({ id: charId, system: "dnd2014", books: BOOKS, data: character });
  if (error) throw error;
  const j = await player.rpc("join_session", { code, char_id: charId, copy: character, copy_pending: [], copy_summary: { name: character.name, identity: "Human Fighter", level: 3, system: "dnd2014" } });
  if (j.error) throw j.error;
}
const seat = (await player.from("session_members").select("id").eq("session_id", session.id).single()).data.id;

// ---------------------------------------------------------------- two browsers
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const open = async (email, pw, who) => {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${who} page: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(`${who} console: ${m.text()}`));
  p.on("dialog", (d) => (nativeDialogs.push(d.message()), d.accept()));
  await p.setViewport(phone && who === "player" ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1370, height: 950 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  await p.evaluate((t) => localStorage.setItem("character-forge:theme", t), light ? "light" : "dark");
  if (SIZE) await p.evaluate((z) => localStorage.setItem("character-forge:ui-size", z), SIZE);
  await p.reload({ waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) {
    await p.type('input[type="email"]', email);
    await p.type('input[type="password"]', pw);
    await p.click('button[type="submit"]');
  }
  await p.waitForSelector(".main-nav-link, .menu-btn", { timeout: 20000 });
  await wait(1500);
  // open the session from the library's Sessions section
  await p.evaluate(() => { const t = document.querySelector(".sess-toggle"); if (t?.getAttribute("aria-expanded") === "false") t.click(); });
  await wait(600);
  const opened = await p.evaluate((name) => { const x = [...document.querySelectorAll(".sess-card, .sess-tr")].find((y) => y.textContent.includes(name) && y.offsetParent); x?.click(); return !!x; }, SESSION);
  check(opened, `${who}: the session opens from the library`);
  await wait(2500);
  return p;
};
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const x = [...document.querySelectorAll(sel)].find((y) => y.textContent.includes(text) && y.offsetParent && !y.disabled); x?.click(); return !!x; }, sel, text);
/** Screen point of a square's middle on a page's board. */
const squarePoint = (p, x, y) =>
  p.evaluate((x, y) => {
    const stage = document.querySelector(".board-stage"), sq = parseFloat(getComputedStyle(stage).getPropertyValue("--sq"));
    const r = stage.getBoundingClientRect(), k = r.width / stage.offsetWidth;
    return { x: r.left + (x + 0.5) * sq * k, y: r.top + (y + 0.5) * sq * k };
  }, x, y);
const tokenAt = (p, id) =>
  p.evaluate((id) => {
    const t = document.querySelector(`[data-token="${id}"]`), sq = parseFloat(getComputedStyle(document.querySelector(".board-stage")).getPropertyValue("--sq"));
    return t ? { x: Math.round(parseFloat(t.style.left) / sq), y: Math.round(parseFloat(t.style.top) / sq) } : null;
  }, id);

try {
  const dm = await open(env.CF_TEST_EMAIL, env.CF_TEST_PASSWORD, "dm");
  const pl = await open(env.CF_TEST2_EMAIL, env.CF_TEST2_PASSWORD, "player");
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + ".png") });

  // the DM: Map tab → Add a map → the Workshop map → Add the party → Show to players
  check(await clickText(dm, ".tabs button", "Map"), "dm: a Map tab");
  await wait(1200);
  await shot(dm, "1-dm-empty");
  check(await clickText(dm, ".smap-add", "Add a map"), "dm: Add a map lists the Workshop maps");
  await wait(800);
  check(await clickText(dm, ".smap-pick .smap-card", MAPNAME), "dm: picking a Workshop map");
  const row = await until(async () => (await host.from("session_maps").select("*").eq("session_id", session.id)).data?.[0], 60000);
  check(!!row && row.w === 20 && row.h === 14 && row.px > 0, `the map's picture is drawn and saved (${row ? `${row.w} × ${row.h} squares, ${row.px} px a square` : "none"})`);
  const pic = row && (await host.storage.from("session-maps").download(row.picture));
  check(!!pic?.data && pic.data.size > 1000, `its picture is in the session-maps bucket (${pic?.data?.size ?? 0} bytes)`);
  await dm.waitForSelector(".board-pic", { timeout: 15000 });
  // the Workshop map's wall (a stone wall in the bottom right corner) comes along as a thin wall (20261211_board_walls.sql)
  if (row && "walls" in row) {
    const wl = await until(async () => { const r = (await host.from("session_maps").select("walls").eq("id", row.id).single()).data; return r?.walls ? r : null; });
    check(!!wl, `the Workshop map's walls come along (${wl ? wl.walls.length + " characters" : "none"})`);
  } else console.log("skip Workshop walls: run supabase/migrations/20261211_board_walls.sql");
  check(await clickText(dm, ".smap-head button", "Add the party"), "dm: Add the party");
  const tok = await until(async () => (await host.from("session_tokens").select("*").eq("member_id", seat)).data?.[0]);
  check(!!tok && tok.kind === "player" && tok.name === "QA Map Player", "the player's token is placed, named after the character");
  // the DM's notes from the Workshop map: on the DM's board, never anywhere the player can reach
  check(!!(await until(() => dm.evaluate(() => [...document.querySelectorAll(".board-note")].some((n) => n.textContent.includes("QA secret door"))))), "dm: their note from the Workshop map is on the board");
  await shot(dm, "1b-dm-map");
  check(await clickText(dm, ".smap-head button", "Show to players"), "dm: Show to players");
  check(!!(await until(async () => (await host.from("session_boards").select("map_id").eq("session_id", session.id).maybeSingle()).data?.map_id === row.id)), "the board shows that map");

  // two monsters from the database: one shown, one hidden
  const { data: mons } = await host.from("session_tokens").insert([
    { session_id: session.id, map_id: row.id, kind: "monster", name: "QA Goblin", size: "Small", x: 10, y: 6, hidden: false },
    { session_id: session.id, map_id: row.id, kind: "monster", name: "QA Hidden Ogre", size: "Large", x: 14, y: 8, hidden: true },
  ]).select("id, name");
  const goblin = mons.find((m) => m.name === "QA Goblin"), ogre = mons.find((m) => m.name === "QA Hidden Ogre");

  // row rules, straight from the player's account
  const seen = (await player.from("session_tokens").select("id, name").eq("session_id", session.id)).data ?? [];
  check(seen.some((t) => t.id === goblin.id) && !seen.some((t) => t.id === ogre.id), `player: reads the goblin, never the hidden ogre (${seen.map((t) => t.name).join(", ")})`);
  const unhide = await player.from("session_tokens").update({ hidden: false }).eq("id", ogre.id).select("id");
  const steal = await player.from("session_tokens").update({ x: 0, y: 0 }).eq("id", goblin.id).select("id");
  check(!(unhide.data?.length) && !(steal.data?.length), "player: can't change tokens directly (not even the visible goblin)");
  const moveMon = await player.rpc("move_my_token", { tid: goblin.id, nx: 1, ny: 1 });
  check(!!moveMon.error, `player: move_my_token refuses a monster (${moveMon.error?.message})`);
  const offMap = await player.rpc("move_my_token", { tid: tok.id, nx: 19, ny: 14 });
  check(!!offMap.error, `player: move_my_token refuses a square off the map (${offMap.error?.message})`);
  const ins = await player.from("session_tokens").insert({ session_id: session.id, map_id: row.id, kind: "monster", name: "QA Fake", x: 0, y: 0 }).select("id");
  check(!!ins.error, "player: can't add tokens");
  const showBoard = await player.from("session_boards").update({ map_id: null }).eq("session_id", session.id).select("session_id");
  check(!(showBoard.data?.length), "player: can't change which map is shown");

  // the player's page: the board appears live, with their token and the goblin, no ogre
  await pl.waitForSelector(".player-board .board-pic", { timeout: 15000 }).catch(() => {});
  await until(() => pl.evaluate((id) => !!document.querySelector(`[data-token="${id}"]`), goblin.id));
  const plSees = await pl.evaluate(() => [...document.querySelectorAll("[data-token]")].map((t) => t.getAttribute("aria-label")));
  if (!plSees.length) { await shot(pl, "2-player-board-missing"); console.log("player page:", (await pl.evaluate(() => document.querySelector(".hero-main, main, #root")?.innerText ?? "")).slice(0, 600)); }
  check(plSees.some((l) => /QA Map Player \(you\)/.test(l)) && plSees.includes("QA Goblin") && !plSees.some((l) => /Ogre/.test(l)), `player: sees their own token and the goblin, not the ogre (${plSees.join(", ")})`);
  await pl.evaluate(() => document.querySelector(".player-board")?.scrollIntoView({ block: "start" }));
  await wait(800);
  await shot(pl, "2-player-board");

  // the player moves their token: tap it, then tap a square three to the right, two down
  const start = { x: tok.x, y: tok.y }, dest = { x: tok.x + 3, y: tok.y + 2 };
  let pt = await squarePoint(pl, start.x, start.y);
  if (phone) await pl.touchscreen.tap(pt.x, pt.y);
  else await pl.mouse.click(pt.x, pt.y);
  await wait(400);
  check(await pl.evaluate(() => !!document.querySelector(".token.own.picked")), "player: a tap picks their token");
  pt = await squarePoint(pl, dest.x, dest.y);
  if (!phone) {
    await pl.mouse.move(pt.x, pt.y);
    await wait(300);
    const feet = await pl.evaluate(() => document.querySelector(".board-feet")?.textContent);
    check(feet === "15 ft", `player: the distance shows while pointing at a square (${feet}; every square 5 ft, diagonals too)`);
    await shot(pl, "3-player-route");
  }
  if (phone) await pl.touchscreen.tap(pt.x, pt.y);
  else await pl.mouse.click(pt.x, pt.y);
  const moved = await until(async () => {
    const t = (await host.from("session_tokens").select("x, y").eq("id", tok.id).single()).data;
    return t && t.x === dest.x && t.y === dest.y;
  });
  check(!!moved, "player: tapping a square moves their token (saved)");
  const dmSaw = await until(async () => JSON.stringify(await tokenAt(dm, tok.id)) === JSON.stringify(dest), 6000);
  check(!!dmSaw, "dm: the player's move shows on the DM's board without reloading");
  await shot(dm, "4-dm-board");

  // the player can't drag the goblin
  pt = await squarePoint(pl, 10, 6);
  if (!phone) {
    await pl.mouse.move(pt.x, pt.y);
    await pl.mouse.down();
    await pl.mouse.move(pt.x + 120, pt.y + 60, { steps: 8 });
    await pl.mouse.up();
    await wait(1200);
    const g = (await host.from("session_tokens").select("x, y").eq("id", goblin.id).single()).data;
    check(g.x === 10 && g.y === 6, "player: dragging the goblin does nothing");
  }

  // the DM drags the goblin; the player's board follows
  const g0 = await squarePoint(dm, 10, 6), g1 = await squarePoint(dm, 6, 3);
  await dm.mouse.move(g0.x, g0.y);
  await dm.mouse.down();
  await dm.mouse.move(g1.x, g1.y, { steps: 12 });
  await wait(200);
  const dmFeet = await dm.evaluate(() => document.querySelector(".board-feet")?.textContent);
  await dm.mouse.up();
  check(dmFeet === "20 ft", `dm: dragging shows the cost (${dmFeet})`);
  const gSaved = await until(async () => {
    const t = (await host.from("session_tokens").select("x, y").eq("id", goblin.id).single()).data;
    return t && t.x === 6 && t.y === 3;
  });
  check(!!gSaved, "dm: dropping the goblin saves it");
  const plSaw = await until(async () => JSON.stringify(await tokenAt(pl, goblin.id)) === JSON.stringify({ x: 6, y: 3 }), 6000);
  check(!!plSaw, "player: the goblin moves on their board without reloading");

  // areas (user, 2026-12-10): the DM marks a 5 ft wide strip of difficult terrain down the map, labelled
  const areasThere = !(await host.from("session_areas").select("id").limit(1)).error;
  if (!areasThere) check(false, "areas: the session_areas table is missing (run supabase/migrations/20261210_session_areas.sql)");
  else {
    // the toolbar never moves when a panel opens or shuts (Chrome QA: the board jumped and clicks missed)
    const btnTop = () => dm.evaluate(() => [...document.querySelectorAll(".board-tools button")].find((b) => b.textContent.trim() === "Mark an area")?.getBoundingClientRect().top + scrollY);
    const top0 = await btnTop();
    check(await clickText(dm, ".board-tools button", "Mark an area"), "dm: Mark an area opens the area choices");
    await wait(400);
    const top1 = await btnTop();
    const between = await dm.evaluate(() => { const t = document.querySelector(".board > .board-tools").getBoundingClientRect(), p = document.querySelector(".board-panel-slot .area-panel")?.getBoundingClientRect(), v = document.querySelector(".board-view").getBoundingClientRect(); return !!p && p.top >= t.bottom - 1 && p.bottom <= v.top + 1; });
    check(Math.abs(top1 - top0) < 1 && between, `dm: the panel opens between the toolbar and the map; the toolbar stays put (${Math.round(top0)} → ${Math.round(top1)})`);
    await clickText(dm, ".area-panel .seg button", "Rectangle");
    await dm.evaluate(() => { const i = document.querySelector('.area-panel input[aria-label="Label"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "QA Cloud of Daggers"); i.dispatchEvent(new Event("input", { bubbles: true })); });
    await dm.evaluate(() => [...document.querySelectorAll(".area-panel label")].find((l) => l.textContent.includes("Difficult terrain"))?.querySelector("input").click());
    await dm.evaluate(() => document.querySelector('.area-swatch[aria-label="Purple"]')?.click());
    await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
    await wait(300);
    // drawn from the bottom up: the open panel floats over the top of the map
    const a0 = await squarePoint(dm, 8, 13), a1 = await squarePoint(dm, 8, 0);
    await dm.mouse.move(a0.x, a0.y);
    await dm.mouse.down();
    await dm.mouse.move(a1.x, a1.y, { steps: 10 });
    const drawnSize = await dm.evaluate(() => document.querySelector(".board-areas .drawing text")?.textContent);
    await dm.mouse.up();
    check(drawnSize === "5 × 70 ft", `dm: the size shows while drawing (${drawnSize})`);
    check(!!(await until(() => dm.evaluate(() => document.querySelectorAll(".board-areas [data-area]").length > 0), 3000)), "dm: the new area shows on the board straight away");
    const area = await until(async () => (await host.from("session_areas").select("*").eq("session_id", session.id)).data?.[0]);
    check(!!area && area.geom.kind === "rect" && area.geom.x === 8 && area.geom.w === 1 && area.geom.h === 14 && area.difficult && area.label === "QA Cloud of Daggers" && area.color === "purple",
      `the area is saved: a rectangle, difficult, labelled, purple (${area ? JSON.stringify({ ...area.geom, difficult: area.difficult, label: area.label, color: area.color }) : "none"})`);
    check(!!(await until(() => pl.evaluate((id) => !!document.querySelector(`[data-area="${id}"]`), area?.id))), "player: the area shows on their board without reloading");
    await shot(dm, "6-dm-area");
    // the player's route across the strip costs one square more: 5 squares → 30 ft
    if (!phone) {
      const me0 = await tokenAt(pl, tok.id);
      let q = await squarePoint(pl, me0.x, me0.y);
      // (still picked after the last move: a click would unpick it)
      if (!(await pl.evaluate(() => !!document.querySelector(".token.own.picked")))) await pl.mouse.click(q.x, q.y);
      await wait(300);
      q = await squarePoint(pl, me0.x + 5, me0.y);
      await pl.mouse.move(q.x, q.y);
      await wait(300);
      const feet = await pl.evaluate(() => document.querySelector(".board-feet")?.textContent);
      check(feet === "30 ft", `player: crossing the difficult strip costs double for its square (${feet}, 5 squares)`);
      await shot(pl, "7-player-area-route");
      await pl.keyboard.press("Escape");
      await pl.mouse.click(5, 5);
    }
    // the DM drags the area one square right (the board scrolled into view: the area panel pushed it down)
    await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
    await wait(400);
    const d0 = await squarePoint(dm, 8, 1), d1 = await squarePoint(dm, 9, 1);
    await dm.mouse.move(d0.x, d0.y);
    await dm.mouse.down();
    await dm.mouse.move(d1.x, d1.y, { steps: 6 });
    await dm.mouse.up();
    check(!!(await until(async () => (await host.from("session_areas").select("geom").eq("id", area.id).single()).data?.geom?.x === 9)), "dm: dragging the area moves it (saved)");
    // "Only I see it": it goes from the player's board at once
    check(await dm.evaluate(() => !!document.querySelector(".area-panel strong")), "dm: the moved area is picked, its choices show");
    await dm.evaluate(() => [...document.querySelectorAll(".area-panel label")].find((l) => l.textContent.includes("Only I see it"))?.querySelector("input").click());
    check(!!(await until(() => pl.evaluate((id) => !document.querySelector(`[data-area="${id}"]`), area.id))), "player: an area the DM hides disappears from their board");
    const plAreas = (await player.from("session_areas").select("id").eq("session_id", session.id)).data ?? [];
    check(plAreas.length === 0, "player: the hidden area can't be read from the database either");
    const plWrite = await player.from("session_areas").insert({ session_id: session.id, map_id: row.id, geom: { kind: "rect", x: 0, y: 0, w: 1, h: 1 }, hidden: true }).select("id");
    check(!!plWrite.error, "player: can't add hidden areas");
    // the next area starts without the last one's label; Escape closes the panel
    await dm.keyboard.press("Escape");
    await wait(200);
    await clickText(dm, ".board-tools button", "Mark an area");
    await wait(300);
    const label2 = await dm.evaluate(() => document.querySelector('.area-panel input[aria-label="Label"]')?.value);
    check(label2 === "", `dm: a new area starts with no label (${JSON.stringify(label2)})`);
    await dm.evaluate(() => document.activeElement?.blur());
    await dm.keyboard.press("Escape");
    await wait(300);
    check(await dm.evaluate(() => !document.querySelector(".area-panel")), "dm: Escape closes the area panel");
    await wait(400);
    const top2 = await btnTop();
    check(Math.abs(top2 - top0) < 1, `dm: closing it, the toolbar stays put too (${Math.round(top2)})`);
  }

  // ---------------------------------------------------------------- fog
  await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
  check(await clickText(dm, ".board-tools button", "Fog"), "dm: Fog opens the fog tools");
  await wait(300);
  check(await clickText(dm, ".area-panel button", "Hide everything"), "dm: Hide everything");
  const fogged = await until(async () => {
    const m = (await host.from("session_maps").select("fog, start_hidden").eq("id", row.id).single()).data;
    return m && m.fog.length > 0 && !/^A*=*$/.test(m.fog) && m.start_hidden ? m : null;
  });
  check(!!fogged, "the map's fog is saved: all hidden");
  const plFog = await until(() => pl.evaluate((gid) => !!document.querySelector(".board-fog.solid") && !document.querySelector(`[data-token="${gid}"]`) && !!document.querySelector(".token.own"), goblin.id));
  check(!!plFog, "player: the fog covers the map, hides the goblin under it, never their own token");
  await shot(pl, "8-player-fog");
  // the DM reveals a rectangle round the goblin (6, 3) and the player
  await clickText(dm, ".area-panel .seg button", "Reveal");
  await clickText(dm, ".area-panel .seg button", "Rectangle");
  await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
  await wait(300);
  const f0 = await squarePoint(dm, 3, 1), f1 = await squarePoint(dm, 7, 5);
  await dm.mouse.move(f0.x, f0.y);
  await dm.mouse.down();
  await dm.mouse.move(f1.x, f1.y, { steps: 6 });
  await dm.mouse.up();
  check(!!(await until(() => pl.evaluate((gid) => !!document.querySelector(`[data-token="${gid}"]`), goblin.id))), "player: the revealed part shows again, with the goblin");
  await shot(dm, "9-dm-fog");
  await shot(pl, "10-player-revealed");
  await clickText(dm, ".area-panel button", "Reveal everything");
  check(!!(await until(() => pl.evaluate(() => !document.querySelector(".board-fog")))), "dm: Reveal everything clears the fog for the player");
  await clickText(dm, ".area-panel button", "Done");

  // ---------------------------------------------------------------- monsters from an encounter
  const { data: enc, error: encErr } = await host.from("encounters").insert({ session_id: session.id, name: "QA Ambush", monsters: [{ slug: "goblin", name: "Goblin", cr: "1/4", xp: 50, count: 2, ac: 15, hp: 7 }] }).select("id").single();
  if (encErr) throw encErr;
  check(await clickText(dm, ".board-tools button", "Monsters"), "dm: Monsters lists the encounters");
  await until(() => dm.evaluate(() => [...document.querySelectorAll(".monsters-list li")].some((l) => l.textContent.includes("QA Ambush"))));
  check(await dm.evaluate(() => { const li = [...document.querySelectorAll(".monsters-list li")].find((l) => l.textContent.includes("QA Ambush")); const b = li?.querySelector("button"); b?.click(); return !!b; }), "dm: Put them on the map");
  const gobs = await until(async () => {
    const r = (await host.from("session_tokens").select("*").eq("session_id", session.id).in("name", ["Goblin 1", "Goblin 2"])).data;
    return r?.length === 2 ? r : null;
  });
  check(!!gobs && gobs.every((t) => t.hidden && t.size === "Small" && t.kind === "monster" && /monster-art/.test(t.picture ?? "")), `two goblins placed, hidden, Small, with their picture (${gobs ? gobs.map((t) => `${t.name} ${t.size} hidden=${t.hidden}`).join(", ") : "none"})`);
  if (gobs && "sight" in gobs[0]) check(gobs.every((t) => t.sight === 60), `the goblins see 60 ft in the dark, from their stat block (${gobs.map((t) => t.sight).join(", ")})`);
  const plGob = (await player.from("session_tokens").select("name").in("name", ["Goblin 1", "Goblin 2"])).data ?? [];
  check(plGob.length === 0, "player: the hidden goblins don't reach them");
  check(await dm.evaluate(() => [...document.querySelectorAll(".monsters-list li")].find((l) => l.textContent.includes("QA Ambush"))?.querySelector("button")?.disabled === true), "dm: the encounter shows it's on the map");
  await clickText(dm, ".area-panel button", "Close");
  // the DM picks Goblin 1 and shows it
  const gob1 = gobs.find((t) => t.name === "Goblin 1");
  await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
  await wait(300);
  const gp = await squarePoint(dm, gob1.x, gob1.y);
  await dm.mouse.click(gp.x, gp.y);
  await wait(300);
  check(await clickText(dm, ".board-tools button", "Show Goblin 1 to players"), "dm: a picked hidden monster can be shown to players");
  check(!!(await until(() => pl.evaluate((id) => !!document.querySelector(`[data-token="${id}"]`), gob1.id))), "player: Goblin 1 appears on their board");
  check(await clickText(dm, ".board-tools button", "Hide Goblin 1 from players"), "dm: and hidden again");
  check(!!(await until(() => pl.evaluate((id) => !document.querySelector(`[data-token="${id}"]`), gob1.id))), "player: Goblin 1 disappears at once");
  await clickText(dm, ".board-tools button", "Show Goblin 1 to players");
  await until(() => pl.evaluate((id) => !!document.querySelector(`[data-token="${id}"]`), gob1.id));

  // ---------------------------------------------------------------- a fight: whose turn, who's down (needs 20261210_board_turns.sql)
  const turnsThere = "turn" in ((await host.from("session_boards").select("*").eq("session_id", session.id).single()).data ?? {});
  // the fight steps run the app's own syncFight from its source: only on the dev server (a built site has no /src)
  const devServer = (await fetch(BASE + "/src/board.ts").then((r) => r.headers.get("content-type") ?? "", () => "")).includes("javascript");
  if (!turnsThere) check(false, "fights: the turn / down columns are missing (run supabase/migrations/20261210_board_turns.sql)");
  else if (!devServer) console.log("skip fights: needs the dev server");
  else {
    const fighters = [
      { id: seat, kind: "player", name: "QA Map Player", init: 12, bonus: 2 },
      { id: "qa-g1", kind: "monster", name: "Goblin 1", init: 15, bonus: 2, group: "goblin", hpMax: 7, live: {} },
      { id: "qa-g2", kind: "monster", name: "Goblin 2", init: 15, bonus: 2, group: "goblin", hpMax: 7, live: { hp: 0 } },
    ];
    const combat = { started: true, round: 1, turn: 1, fighters };
    await host.from("encounters").update({ combat }).eq("id", enc.id);
    // what the combat tracker does after each save, run in the DM's page
    await dm.evaluate(async (sid, fs) => {
      const { syncFight } = await import("/src/board.ts");
      await syncFight(sid, { started: true, turnId: "qa-g1", fighters: fs.map((f) => ({ id: f.id, kind: f.kind, name: f.name, down: f.kind !== "player" && f.live?.hp === 0 })) });
    }, session.id, fighters);
    const links = (await host.from("session_tokens").select("name, fighter, down").in("name", ["Goblin 1", "Goblin 2"])).data ?? [];
    check(links.find((t) => t.name === "Goblin 1")?.fighter === "qa-g1" && links.find((t) => t.name === "Goblin 2")?.down === true, `the fight links tokens to fighters by name and marks the fallen down (${JSON.stringify(links)})`);
    check(!!(await until(() => pl.evaluate((id) => !!document.querySelector(`[data-token="${id}"].turn`), gob1.id))), "player: Goblin 1 glows: its turn");
    await dm.evaluate(async (sid, fs) => {
      const { syncFight } = await import("/src/board.ts");
      await syncFight(sid, { started: true, turnId: fs[0].id, fighters: fs.map((f) => ({ id: f.id, kind: f.kind, name: f.name, down: false })) });
    }, session.id, fighters);
    check(!!(await until(() => pl.evaluate(() => !!document.querySelector(".token.own.turn")))), "player: then their own token glows: their turn");
    // the DM's hit-point ring on Goblin 1 (7 of 7)
    const ring = await until(() => dm.evaluate((id) => document.querySelector(`[data-token="${id}"]`)?.getAttribute("aria-label"), gob1.id).then((l) => (/7 of 7 hit points/.test(l ?? "") ? l : null)), 8000);
    check(!!ring && !!(await dm.$(`[data-token="${gob1.id}"] .token-hp`)), `dm: a hit-point ring on Goblin 1 (${ring})`);
    await shot(dm, "11-dm-fight");
    await shot(pl, "12-player-fight");
    await dm.evaluate(async (sid) => (await import("/src/board.ts")).syncFight(sid, null), session.id);
    check(!!(await until(() => pl.evaluate(() => !document.querySelector(".token.turn")))), "player: when the fight ends, nothing glows");
    // Goblin 2 is down (0 HP): taking both off and putting the encounter back on brings only Goblin 1
    // the DM takes both off the map (pick each, "Take … off the map")
    for (const name of ["Goblin 1", "Goblin 2"]) {
      await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
      await wait(600);
      await dm.keyboard.press("Escape"); // nothing picked yet: a click on a picked token lets go of it
      await wait(200);
      // the token itself, wherever it's drawn
      const q = await dm.evaluate((n) => { const e = [...document.querySelectorAll("[data-token]")].find((e) => e.getAttribute("aria-label")?.startsWith(n + ",")); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, name);
      if (!q) continue;
      await dm.mouse.click(q.x, q.y);
      await wait(400);
      await clickText(dm, ".board-tools button", `Take ${name} off the map`);
      await wait(600);
    }
    const gone = await until(async () => ((await host.from("session_tokens").select("id").eq("session_id", session.id).in("name", ["Goblin 1", "Goblin 2"])).data ?? []).length === 0 || null);
    check(!!gone, "dm: both goblins taken off the map");
    await dm.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" }));
    await clickText(dm, ".board-tools button", "Monsters");
    await until(() => dm.evaluate(() => [...document.querySelectorAll(".monsters-list li")].some((l) => l.textContent.includes("QA Ambush"))));
    const putBtn = await dm.evaluate(() => { const b = [...document.querySelectorAll(".monsters-list li")].find((l) => l.textContent.includes("QA Ambush"))?.querySelector("button"); return b ? `${b.textContent} disabled=${b.disabled} · ${b.closest("li").innerText.replace(/\s+/g, " ")}` : "none"; });
    console.log("  monsters panel:", putBtn);
    await shot(dm, "11b-dm-monsters");
    await dm.evaluate(() => [...document.querySelectorAll(".monsters-list li")].find((l) => l.textContent.includes("QA Ambush"))?.querySelector("button")?.click());
    await wait(2500);
    const back = (await host.from("session_tokens").select("name").eq("session_id", session.id).in("name", ["Goblin 1", "Goblin 2"])).data ?? [];
    check(back.length === 1 && back[0].name === "Goblin 1", `the fallen goblin isn't put back on the map (${back.map((t) => t.name).join(", ") || "none"})`);
    await dm.keyboard.press("Escape");
    // End fight asks in the app's own window, not the browser's
    const before = nativeDialogs.length;
    await clickText(dm, ".tabs button", "Encounters");
    await wait(1200);
    check(await clickText(dm, "button", "Continue the fight"), "dm: Continue the fight");
    await wait(1200);
    check(await clickText(dm, "button", "End fight"), "dm: End fight");
    await wait(500);
    const ask = await dm.evaluate(() => document.querySelector('[aria-modal="true"]')?.innerText ?? "");
    check(/End the fight\?/.test(ask) && nativeDialogs.length === before, `dm: End fight asks in the app's own window (${ask.replace(/\s+/g, " ").slice(0, 80)})`);
    await shot(dm, "12b-dm-end-fight");
    await clickText(dm, '[aria-modal="true"] button', "End fight");
    check(!!(await until(() => dm.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Back to encounters"))))), "dm: the fight ends: XP and loot");
    await clickText(dm, "button", "Back to encounters");
    await clickText(dm, ".tabs button", "Map");
    await wait(1500);
  }

  check(!(await pl.evaluate(() => document.body.textContent.includes("QA secret door"))), "player: the DM's note isn't on their page");
  const plMapRows = (await player.from("session_maps").select("*").eq("session_id", session.id)).data ?? [];
  const plWorkshop = (await player.from("maps").select("data").eq("name", MAPNAME)).data ?? [];
  check(plMapRows.length > 0 && !JSON.stringify(plMapRows).includes("secret") && plWorkshop.length === 0, "player: the note isn't in the map they can read, and the Workshop map is out of reach");

  // ---------------------------------------------------------------- the rest of the plan (needs 20261210_board_extras.sql)
  const extrasThere = "lighting" in ((await host.from("session_maps").select("*").eq("id", row.id).single()).data ?? {});
  if (!extrasThere) check(false, "extras: walls and light, more maps, players' areas, drawing need supabase/migrations/20261210_board_extras.sql");
  else {
    const toTop = async (p) => (await p.evaluate(() => document.querySelector(".board-view").scrollIntoView({ block: "start" })), await wait(300));
    const plTok = (await host.from("session_tokens").select("*").eq("member_id", seat).single()).data;
    const gob = (await host.from("session_tokens").select("*").eq("id", goblin.id).single()).data;
    // the player stands 3 squares left of the goblin, in a dark room
    const px0 = Math.max(0, gob.x - 3);
    await host.from("session_tokens").update({ x: px0, y: gob.y, light: null, sight: null }).eq("id", plTok.id);
    check(!!(await until(async () => { const a = await tokenAt(dm, plTok.id), b2 = await tokenAt(pl, plTok.id); return a?.x === px0 && b2?.x === px0; })), "both boards show the player's token moved");
    await toTop(dm);
    check(await clickText(dm, ".board-tools button", "Walls and light"), "dm: Walls and light");
    await wait(300);
    check(await clickText(dm, ".area-panel .seg button", "Dark"), "dm: the room is dark");
    check(await dm.evaluate(() => { const c = [...document.querySelectorAll(".area-panel label.check")].find((l) => l.textContent.includes("see only what")); c?.querySelector("input").click(); return !!c; }), "dm: players see only what their tokens see");
    const lit = await until(async () => { const m = (await host.from("session_maps").select("lighting, vision").eq("id", row.id).single()).data; return m?.lighting === "dark" && m.vision ? m : null; });
    check(!!lit, "the map is saved dark, with sight");
    check(!!(await until(() => pl.evaluate((gid) => !!document.querySelector(".board-fog.unseen") && !document.querySelector(`[data-token="${gid}"]`), goblin.id))), "player: in the dark without light or darkvision, the goblin can't be seen");
    await shot(pl, "13-player-dark");
    // the DM gives the player a torch (pick their token, the light list)
    await dm.evaluate(() => window.scrollTo(0, 0));
    await toTop(dm);
    const pp = await squarePoint(dm, Math.max(0, gob.x - 3), gob.y);
    await dm.mouse.click(pp.x, pp.y);
    await wait(300);
    check(await dm.evaluate(() => { const s = document.querySelector(".board-tools select[aria-label^='Light']"); if (!s) return false; s.value = "20"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; }), "dm: a picked token can carry a torch");
    check(!!(await until(() => pl.evaluate((gid) => !!document.querySelector(`[data-token="${gid}"]`), goblin.id))), "player: by torchlight the goblin shows");
    await dm.keyboard.press("Escape");
    // a wall between them (the column right of the player), painted as a rectangle
    await clickText(dm, ".area-panel .seg button", "Rectangle");
    await toTop(dm);
    const w0 = await squarePoint(dm, Math.max(0, gob.x - 2), 0), w1 = await squarePoint(dm, Math.max(0, gob.x - 2), 13);
    await dm.mouse.move(w0.x, w0.y);
    await dm.mouse.down();
    await dm.mouse.move(w1.x, w1.y, { steps: 8 });
    await dm.mouse.up();
    const walled = await until(async () => { const m = (await host.from("session_maps").select("blocked").eq("id", row.id).single()).data; return m?.blocked && !/^A*=*$/.test(m.blocked) ? m : null; });
    check(!!walled, "dm: the wall is saved");
    check(!!(await until(() => pl.evaluate((gid) => !document.querySelector(`[data-token="${gid}"]`), goblin.id))), "player: behind the wall the goblin is out of sight again");
    await shot(dm, "14-dm-walls");
    await shot(pl, "15-player-wall");
    // the wall runs top to bottom: the player can't get to the far side (tap the token, then a square past the wall)
    await toTop(pl);
    const mp = await squarePoint(pl, px0, gob.y), far = await squarePoint(pl, px0 + 2, gob.y);
    if (!(await pl.evaluate((id) => document.querySelector(`[data-token="${id}"]`)?.classList.contains("picked"), plTok.id))) await pl.mouse.click(mp.x, mp.y);
    await wait(250);
    await pl.mouse.click(far.x, far.y);
    await wait(1500);
    const stayed = (await host.from("session_tokens").select("x").eq("id", plTok.id).single()).data;
    check(stayed?.x === px0, `player: can't move through the wall (still at x=${stayed?.x})`);
    check(await clickText(dm, ".area-panel button", "Clear walls"), "dm: Clear walls");
    // thin walls (the Workshop's kind, between squares): one along the line right of the player stops them too
    if ("walls" in row && devServer) {
      await until(async () => { const m = (await host.from("session_maps").select("blocked").eq("id", row.id).single()).data; return m && /^A*=*$/.test(m.blocked || "") ? m : null; });
      const thin = await dm.evaluate(async (w, h, x) => { const E = await import("/src/edges.ts"); const e = E.newEdges(w, h); E.addWallLine(e, x, 0, x, h); return E.packEdges(e); }, row.w, row.h, px0 + 1);
      await host.from("session_maps").update({ walls: thin }).eq("id", row.id);
      check(!!(await until(() => dm.evaluate(() => !!document.querySelector(".board-edges path")))), "dm: the thin wall shows while painting walls");
      await shot(dm, "14b-dm-thin-wall");
      await toTop(pl);
      const mp2 = await squarePoint(pl, px0, gob.y), far2 = await squarePoint(pl, px0 + 2, gob.y);
      if (!(await pl.evaluate((id) => document.querySelector(`[data-token="${id}"]`)?.classList.contains("picked"), plTok.id))) await pl.mouse.click(mp2.x, mp2.y);
      await wait(250);
      await pl.mouse.click(far2.x, far2.y);
      await wait(1500);
      const stayed2 = (await host.from("session_tokens").select("x").eq("id", plTok.id).single()).data;
      check(stayed2?.x === px0, `player: can't step across a thin wall (still at x=${stayed2?.x})`);
      await host.from("session_maps").update({ walls: "" }).eq("id", row.id);
    } else console.log("skip thin walls: needs the dev server and supabase/migrations/20261211_board_walls.sql");
    await clickText(dm, ".area-panel .seg button", "Bright");
    await dm.evaluate(() => { const c = [...document.querySelectorAll(".area-panel label.check")].find((l) => l.textContent.includes("see only what")); if (c?.querySelector("input").checked) c.querySelector("input").click(); });
    await clickText(dm, ".area-panel button", "Done");
    check(!!(await until(() => pl.evaluate(() => !document.querySelector(".board-fog.unseen")))), "player: sight off, the whole map again");

    // a second map shown beside the main one (the party split up)
    const { data: m2 } = await host.from("session_maps").insert({ session_id: session.id, name: "QA Map Two", picture: row.picture, w: row.w, h: row.h, px: row.px, shown: true }).select("id").single();
    check(!!(await until(() => pl.evaluate(() => [...document.querySelectorAll(".player-board .seg button")].some((b) => b.textContent.includes("QA Map Two"))), 10000)), "player: a second map shown beside the first, to switch to");
    await clickText(pl, ".player-board .seg button", "QA Map Two");
    check(!!(await until(() => pl.evaluate(() => document.querySelector(".player-board h2")?.textContent === "QA Map Two"))), "player: switching shows it");
    await clickText(pl, ".player-board .seg button", MAPNAME);
    await until(() => pl.evaluate((n) => document.querySelector(".player-board h2")?.textContent === n, MAPNAME));
    await host.from("session_maps").delete().eq("id", m2.id);

    // the player marks their own area: a 15 ft cone east from their token's edge
    await toTop(pl);
    check(await clickText(pl, ".player-board .board-tools button", "Mark an area"), "player: Mark an area");
    await clickText(pl, ".player-board .area-panel .seg button", "Cone");
    await toTop(pl);
    const me2 = (await host.from("session_tokens").select("x, y").eq("id", plTok.id).single()).data;
    const c0 = await squarePoint(pl, me2.x, me2.y), c1 = await squarePoint(pl, me2.x + 3, me2.y);
    const sqPx = (c1.x - c0.x) / 3;
    await pl.mouse.move(c0.x + sqPx / 2, c0.y);
    await pl.mouse.down();
    await pl.mouse.move(c1.x + sqPx / 2, c1.y, { steps: 6 });
    await pl.mouse.up();
    const cone = await until(async () => (await host.from("session_areas").select("*").eq("session_id", session.id).eq("created_by", playerId)).data?.[0]);
    check(!!cone && cone.geom.kind === "cone" && !cone.hidden, `player: their cone is saved as theirs (${cone ? JSON.stringify(cone.geom) : "none"})`);
    check(!!(await until(() => dm.evaluate((id) => !!document.querySelector(`[data-area="${id}"]`), cone?.id))), "dm: sees the player's cone live");
    await shot(pl, "16-player-cone");
    const dmArea = (await host.from("session_areas").select("id, label").eq("session_id", session.id).neq("created_by", playerId)).data?.[0];
    if (dmArea) {
      await player.from("session_areas").update({ label: "hacked" }).eq("id", dmArea.id);
      const still = (await host.from("session_areas").select("label").eq("id", dmArea.id).single()).data;
      check(still?.label !== "hacked", "player: can't change the DM's areas");
    }
    const del = await player.from("session_areas").delete().eq("id", cone.id).select("id");
    check((del.data ?? []).length === 1, "player: can remove their own");

    // drawing: the player draws a line, the DM sees it, the player clears their lines
    await toTop(pl);
    check(await clickText(pl, ".player-board .board-tools button", "Draw"), "player: Draw");
    await toTop(pl);
    const d0 = await squarePoint(pl, 2, 10), d1 = await squarePoint(pl, 9, 12);
    await pl.mouse.move(d0.x, d0.y);
    await pl.mouse.down();
    await pl.mouse.move(d1.x, d1.y, { steps: 10 });
    await pl.mouse.up();
    const line = await until(async () => (await host.from("session_drawings").select("*").eq("session_id", session.id)).data?.[0]);
    check(!!line && line.points.length > 2, `player: the line is saved (${line?.points.length ?? 0} points)`);
    check(!!(await until(() => dm.evaluate(() => document.querySelectorAll(".board-drawings path").length > 0))), "dm: sees the line live");
    await shot(dm, "17-dm-line");
    await toTop(dm);
    check(await clickText(dm, ".board-tools button", "Draw"), "dm: Draw");
    const e0 = await squarePoint(dm, 12, 2), e1 = await squarePoint(dm, 16, 4);
    await dm.mouse.move(e0.x, e0.y);
    await dm.mouse.down();
    await dm.mouse.move(e1.x, e1.y, { steps: 6 });
    await dm.mouse.up();
    await until(async () => ((await host.from("session_drawings").select("id").eq("session_id", session.id)).data?.length ?? 0) === 2);
    const dmLine = (await host.from("session_drawings").select("id").eq("session_id", session.id).eq("created_by", hostId)).data?.[0];
    if (dmLine) {
      const gone = await player.from("session_drawings").delete().eq("id", dmLine.id).select("id");
      check((gone.data ?? []).length === 0, "player: can't remove the DM's line");
    }
    check(await clickText(pl, ".player-board .area-panel button", "Clear my lines"), "player: Clear my lines");
    const left = await until(async () => { const r = (await host.from("session_drawings").select("created_by").eq("session_id", session.id)).data ?? []; return r.length === 1 && r[0].created_by === hostId ? r : null; });
    check(!!left, "only the player's own line went");
    check(await clickText(dm, ".area-panel button", "Clear all lines"), "dm: Clear all lines");
    check(!!(await until(async () => ((await host.from("session_drawings").select("id").eq("session_id", session.id)).data?.length ?? 1) === 0)), "dm: all lines gone");
    await clickText(dm, ".area-panel button", "Done");
    await clickText(pl, ".player-board .area-panel button", "Done");

    // a party marker (a world map: where the party is)
    check(await dm.evaluate(() => { document.querySelector(`.smap-head [aria-label^="More actions"]`)?.click(); return true; }), "dm: the ⋯ menu");
    await wait(200);
    check(await clickText(dm, "button", "Add a party marker"), "dm: Add a party marker");
    check(!!(await until(async () => (await host.from("session_tokens").select("id").eq("session_id", session.id).eq("name", "The party")).data?.length === 1)), "the party marker is on the map");
  }

  // the DM sees the hidden ogre (dimmed); hiding the board takes it away from the player
  check(await dm.evaluate((id) => !!document.querySelector(`[data-token="${id}"].hidden-tok`), ogre.id), "dm: sees the hidden ogre, dimmed");
  check(await clickText(dm, ".smap-head button", "Hide the board"), "dm: Hide the board");
  check(!!(await until(() => pl.evaluate(() => !document.querySelector(".player-board")))), "player: the board goes away");
  await shot(pl, "5-player-no-board");
  check(!(await pl.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "player: no sideways scroll");
  check(!(await dm.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "dm: no sideways scroll");
} catch (e) {
  check(false, "the run finished: " + e.message);
} finally {
  if (errors.length) results.push([false, "page errors"]);
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
  const pics = (await host.storage.from("session-maps").list(session.id)).data ?? [];
  if (pics.length) await host.storage.from("session-maps").remove(pics.map((f) => `${session.id}/${f.name}`));
  await host.from("maps").delete().eq("name", MAPNAME).eq("owner_id", hostId);
  await player.from("characters").delete().like("data->>name", "QA %");
  await host.auth.signOut({ scope: "local" });
  await player.auth.signOut({ scope: "local" });
  console.log("cleaned:", (await cleanupQA().catch(() => [])).length);
  console.log(`${results.filter((r) => r[0]).length} of ${results.length} checks passed`);
}
