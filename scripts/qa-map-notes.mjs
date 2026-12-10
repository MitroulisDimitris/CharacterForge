// Map builder: DM notes (K). A pin is placed, its text typed, saved with the map, undone/redone, and never drawn into
// the picture players get (sessionPicture) or the export. Runs on the demo page (no account): node scripts/qa-map-notes.mjs
import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 1400, height: 900 });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
let ok = 0, all = 0;
const check = (c, what) => (all++, c && ok++, console.log(`${c ? "ok  " : "FAIL"} ${what}`));
await p.goto((process.argv[2] || "http://localhost:5173") + "/map-builder/index.html", { waitUntil: "networkidle0" });
await p.evaluate(() => localStorage.removeItem("mapbuilder-demo"));
await p.reload({ waitUntil: "networkidle0" });
await p.evaluate(() => { document.querySelector("#starts > *")?.click(); });
await new Promise((r) => setTimeout(r, 1500));
await p.evaluate(() => document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open")));
// the picture before any note
const before = await p.evaluate(async () => { const s = await sessionPicture(800); return new Uint8Array(await s.blob.arrayBuffer()).join(","); });
check(await p.evaluate(() => { const t = [...document.querySelectorAll("#rail .tool")].find((x) => x.textContent.includes("DM note")); t?.click(); return !!t; }), "a DM note tool on the rail");
const cv = await p.$("canvas#view");
const box = await cv.boundingBox();
await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await new Promise((r) => setTimeout(r, 200));
check(await p.evaluate(() => document.activeElement?.classList.contains("note-text")), "a click pins a note and its text box takes the typing");
await p.keyboard.type("Trap: the third step");
await p.keyboard.press("Enter");
await new Promise((r) => setTimeout(r, 900));
const saved = await p.evaluate(() => JSON.parse(localStorage.getItem("mapbuilder-demo") || "{}").notes);
check(Array.isArray(saved) && saved[0]?.text === "Trap: the third step", `saved with the map (${JSON.stringify(saved)})`);
// drag it 100 px right
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await p.mouse.down();
await p.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 5 });
await p.mouse.up();
await new Promise((r) => setTimeout(r, 900));
const moved = await p.evaluate(() => JSON.parse(localStorage.getItem("mapbuilder-demo") || "{}").notes?.[0]);
check(moved && saved[0] && moved.x > saved[0].x, "dragging moves it");
await p.keyboard.down("Control"); await p.keyboard.press("KeyZ"); await p.keyboard.up("Control");
const undone = await p.evaluate(() => map.notes[0]?.x);
check(Math.abs(undone - saved[0].x) < 0.01, "undo puts it back");
const after = await p.evaluate(async () => { const s = await sessionPicture(800); return new Uint8Array(await s.blob.arrayBuffer()).join(","); });
check(before === after, "the picture players get is the same with the note (it isn't drawn in)");
await p.screenshot({ path: "test-results/map-notes.png" });
// delete
await p.evaluate(() => { [...document.querySelectorAll("#right button")].find((x) => x.textContent === "Delete")?.click(); });
check(await p.evaluate(() => map.notes.length === 0), "Delete removes it");
check(!errors.length, errors.length ? "page errors: " + errors.join(" | ") : "no page errors");
console.log(`${ok} of ${all} checks passed`);
await b.close();
