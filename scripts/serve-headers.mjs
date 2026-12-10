// Serves the built site (dist/) with the headers in dist/_headers, the way Cloudflare Pages does: every matching rule
// applies, "! Name" drops a header set by an earlier rule, unknown paths get index.html (the app's own routes).
// Used to check the security headers before a deploy: node scripts/serve-headers.mjs [port], then run a browser check
// against http://localhost:<port> (e.g. node scripts/qa-session-map.mjs http://localhost:4174).
import fs from "fs";
import http from "http";
import path from "path";

const dist = path.resolve("dist");
const port = +(process.argv[2] ?? 4174);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ttf": "font/ttf", ".ico": "image/x-icon" };

const rules = [];
for (const line of fs.readFileSync(path.join(dist, "_headers"), "utf8").split(/\r?\n/)) {
  if (!line.trim() || line.startsWith("#")) continue;
  if (!/^\s/.test(line)) rules.push({ pattern: line.trim(), set: [] });
  else rules[rules.length - 1].set.push(line.trim());
}
const matches = (pattern, p) => new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$").test(p);
const headersFor = (p) => {
  const h = {};
  for (const r of rules.filter((r) => matches(r.pattern, p)))
    for (const s of r.set) {
      if (s.startsWith("!")) delete h[s.slice(1).trim().toLowerCase()];
      else {
        const i = s.indexOf(":"), k = s.slice(0, i).trim().toLowerCase(), v = s.slice(i + 1).trim();
        h[k] = h[k] ? `${h[k]}, ${v}` : v;
      }
    }
  return h;
};

http
  .createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(dist, p);
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) file = path.join(dist, "index.html");
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", ...headersFor(p) });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`dist with its headers on http://localhost:${port}`));
