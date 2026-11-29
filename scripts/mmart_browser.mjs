// Saves the Forgotten Realms Wiki pictures listed in reference/monster-art/web/sources.json with a real
// (headless) Chrome: the wiki's image server refuses plain scripted downloads. The user approved this
// (2026-11-29). One picture at a time, with a pause between them.
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
const DIR = "reference/monster-art/web";
const sources = JSON.parse(readFileSync(`${DIR}/sources.json`, "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
let ok = 0;
try {
  const p = await b.newPage();
  for (const [slug, s] of Object.entries(sources)) {
    if (s.file && existsSync(`${DIR}/${s.file}`)) { ok++; continue; }
    try {
      const res = await p.goto(s.src, { waitUntil: "load", timeout: 30000 });
      const type = res.headers()["content-type"] || "";
      if (!res.ok() || !type.startsWith("image/")) { console.log("failed", slug, res.status(), type); continue; }
      const ext = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" }[type.split(";")[0]] ?? path.extname(s.imageName) ?? ".jpg";
      writeFileSync(`${DIR}/${slug}${ext}`, await res.buffer());
      s.file = `${slug}${ext}`;
      ok++;
    } catch (e) { console.log("failed", slug, e.message); }
    await wait(800);
  }
} finally {
  await b.close();
  writeFileSync(`${DIR}/sources.json`, JSON.stringify(sources, null, 1));
  console.log(ok, "of", Object.keys(sources).length, "saved");
}
