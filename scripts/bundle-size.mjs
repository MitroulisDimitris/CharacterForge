// What's in the first download: builds the app into a temp folder and prints the size of the scripts the first page
// loads (the entry chunk and what it imports statically), compressed and not, and the biggest parts of the entry.
//   node scripts/bundle-size.mjs            (top 30 parts)
//   node scripts/bundle-size.mjs 60 src/components   (top 60, only paths starting with src/components)
// Used for docs/code-health.md §3. Vite's dev server doesn't split code: check lazy loading on a build.
import { build } from "vite";
import fs from "fs";
import os from "os";
import path from "path";
import zlib from "zlib";

const [top = "30", only = ""] = process.argv.slice(2);
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "cf-size-"));
let bundle;
await build({
  logLevel: "warn",
  build: { outDir, emptyOutDir: true },
  plugins: [{ name: "bundle-size", generateBundle(_, b) { bundle = b; } }],
});
const chunks = Object.values(bundle).filter((c) => c.type === "chunk");
const entry = chunks.find((c) => c.isEntry);
// what the first page loads: the entry and its static imports, recursively
const first = new Set();
const walk = (name) => {
  if (first.has(name)) return;
  first.add(name);
  for (const i of bundle[name]?.imports ?? []) walk(i);
};
walk(entry.fileName);
const size = (name) => {
  const code = fs.readFileSync(path.join(outDir, name));
  return { raw: code.length, gz: zlib.gzipSync(code, { level: 9 }).length };
};
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
let raw = 0, gz = 0;
console.log("First load:");
for (const n of first) {
  const s = size(n);
  raw += s.raw;
  gz += s.gz;
  console.log(`  ${n}  ${kb(s.raw)} (${kb(s.gz)} compressed)`);
}
console.log(`  total ${kb(raw)} (${kb(gz)} compressed)`);
console.log("Loaded later:");
for (const c of chunks.filter((c) => !first.has(c.fileName)).sort((a, b) => size(b.fileName).raw - size(a.fileName).raw)) {
  const s = size(c.fileName);
  console.log(`  ${c.fileName}  ${kb(s.raw)} (${kb(s.gz)} compressed)`);
}
// the entry's biggest parts (sizes before minifying, to compare parts with each other)
const parts = {};
for (const n of first)
  for (const [id, m] of Object.entries(bundle[n].modules)) {
    const rel = path.relative(process.cwd(), id).replace(/\\/g, "/");
    const p = rel.split("/");
    const key = p[0] === "node_modules" ? p.slice(0, p[1].startsWith("@") ? 3 : 2).join("/") : p.slice(0, 3).join("/");
    if (!key.startsWith(only)) continue;
    parts[key] = (parts[key] ?? 0) + m.renderedLength;
  }
console.log(`Biggest parts of the first load (before minifying):`);
for (const [k, v] of Object.entries(parts).sort((a, b) => b[1] - a[1]).slice(0, +top)) console.log(`  ${kb(v).padStart(8)}  ${k}`);
fs.rmSync(outDir, { recursive: true, force: true });
