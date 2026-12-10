// Security headers for the live site (Cloudflare Pages reads dist/_headers). Run after `vite build` (package.json "build").
// The app's own code loads only from this site and talks only to Supabase; pictures may also be data:/blob: (portraits,
// maps) and Supabase's signed links. The map builder (public/map-builder/) has inline scripts: they're allowed by their
// exact SHA-256, worked out here from the built file, so they're never blanket-allowed and a changed script can't run
// until this runs again. Check: `npm run build`, then `node scripts/qa-headers.mjs` (serves dist with these headers).
import crypto from "crypto";
import fs from "fs";
import path from "path";

const dist = path.resolve(process.argv[2] ?? "dist");
const env = Object.fromEntries(
  (fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
const url = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL || "";
const host = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ? new URL(url).host : "*.supabase.co";
const supa = `https://${host} wss://${host}`;

const builderHtml = fs.readFileSync(path.join(dist, "map-builder/index.html"), "utf8");
const hashes = [...builderHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
  (m) => `'sha256-${crypto.createHash("sha256").update(m[1], "utf8").digest("base64")}'`,
);
if (!hashes.length) throw new Error("No inline scripts found in the map builder: check the pattern in scripts/headers.mjs");

const common = (script) =>
  [
    "default-src 'self'",
    `script-src 'self'${script}`,
    // React, GSAP and the editor set styles on elements
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://${host}`,
    "font-src 'self' data:",
    `connect-src 'self' ${supa}`,
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

const rules = `/*
  Content-Security-Policy: ${common("")}
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/map-builder/*
  ! Content-Security-Policy
  Content-Security-Policy: ${common(" " + hashes.join(" "))}
`;
fs.writeFileSync(path.join(dist, "_headers"), rules);
console.log(`dist/_headers written (${hashes.length} builder script hashes, Supabase ${host})`);
