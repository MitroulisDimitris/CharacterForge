// Every Wiki section in Light (PC + phone): the list, then the first page; contrast list + screenshots → test-results/light-wiki/.  node scripts/qa-light-wiki.mjs [base]
import fs from "fs";
import puppeteer from "puppeteer-core";
const BASE = process.argv[2] || "http://localhost:5173";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const OUT = "test-results/light-wiki";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-sandbox"] });
const errors = [];
const audit = () => {
  const lum = (c) => { const [r, g, bl] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = (el) => { let acc = [255, 255, 255]; const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); for (const e of chain.reverse()) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > 0) acc = acc.map((v, i) => Math.round(p.c[i] * p.a + v * (1 - p.a))); } return acc; };
  const bad = new Map();
  for (const el of document.querySelectorAll("body *")) {
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el); const f = fg.c.map((v, i) => Math.round(v * fg.a + bg[i] * (1 - fg.a)));
    const l1 = lum(f), l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (ratio < 3) { const k = (el.className || el.tagName) + " | " + cs.color + " on rgb(" + bg + ")"; if (!bad.has(k)) bad.set(k, { n: 0, text: el.textContent.trim().slice(0, 30), ratio: ratio.toFixed(2) }); bad.get(k).n++; }
  }
  return [...bad].map(([k, v]) => `${v.ratio}  ${k}  "${v.text}" x${v.n}`);
};


const secName = (t) => t.trim().replace(/\d+$/, "");
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push("page: " + e.message));
  await p.setViewport({ width: 1370, height: 900 });
  await p.goto(BASE, { waitUntil: "networkidle2" });
  if (await p.$('input[type="email"]')) { await p.type('input[type="email"]', env.CF_TEST_EMAIL); await p.type('input[type="password"]', env.CF_TEST_PASSWORD); await p.click('button[type="submit"]'); }
  await p.waitForSelector(".main-nav-link", { timeout: 20000 });
  await p.evaluate(() => localStorage.setItem("character-forge:theme", "light"));
  for (const dev of ["pc", "phone"]) {
    await p.setViewport(dev === "pc" ? { width: 1370, height: 900 } : { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(1200);
    const openWiki = async () => {
      await p.evaluate(() => { if (!document.querySelector(".main-nav-link")) document.querySelector(".menu-btn")?.click(); }); await wait(400);
      await p.evaluate(() => [...document.querySelectorAll(".main-nav-link")].find((x) => x.textContent.includes("Wiki"))?.click()); await wait(900);
    };
    await openWiki();
    const secs = await p.evaluate(() => [...document.querySelectorAll(".wiki-nav-sec")].map((x) => x.textContent.trim().replace(/\d+$/, "")));
    console.log(dev, "sections:", secs.join(" | "));
    await p.screenshot({ path: `${OUT}/${dev}-home.png` });
    for (const l of await p.evaluate(audit)) console.log("LOW", dev, "home", l);
    for (const sec of secs) {
      await p.goto(BASE, { waitUntil: "networkidle2" }); await wait(900); await openWiki();
      const ok = await p.evaluate((sec) => { const x = [...document.querySelectorAll(".wiki-nav-sec")].find((e) => e.textContent.trim().replace(/\d+$/, "") === sec); x?.click(); return !!x; }, sec);
      if (!ok) continue; await wait(1300);
      for (const l of await p.evaluate(audit)) console.log("LOW", dev, sec, "list", l);
      await p.screenshot({ path: `${OUT}/${dev}-${sec.replace(/\W+/g, "_")}-list.png` });
      const opened = await p.evaluate(() => { const r = document.querySelector(".mon-row"); r?.click(); return !!r; }); await wait(1500);
      if (opened) { for (const l of await p.evaluate(audit)) console.log("LOW", dev, sec, "page", l); await p.screenshot({ path: `${OUT}/${dev}-${sec.replace(/\W+/g, "_")}-page.png` }); }
    }
  }
} finally {
  console.log(errors.length ? "errors:\n" + errors.join("\n") : "no page errors");
  await b.close();
}
