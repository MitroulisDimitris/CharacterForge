// The "realistic" style for the map icon generator (user, 2026-11-29: "can we make them more realistic?").
// Hand-made canvas textures with a matching relief map (thatch, clay tiles, slate, shingles, stone, brick, plaster,
// timber framing, planks, bark, leaves, needles), world-sized UVs so a texture keeps its scale on any wall, and the
// detailed builders: houses with roof slabs, gable ends, a stone base, framed windows with shutters, a door; lumpy oaks
// and ragged pines.
import * as THREE from "/vendor/three.module.js";

const T = 512;
const cache = new Map();

function canvas() { const c = document.createElement("canvas"); c.width = c.height = T; return [c, c.getContext("2d")]; }
const hex = (c) => "#" + c.getHexString();
function vary(base, rnd, l = 0.12, h = 0.02, s = 0.06) { const c = new THREE.Color(base); c.offsetHSL((rnd() - 0.5) * h, (rnd() - 0.5) * s, (rnd() - 0.5) * l); return c; }

/** {map, bump} for a surface kind in a base colour; the texture covers `size` world units. */
export function surface(kind, base, rnd) {
  const key = kind + ":" + base;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(), [hc, hg] = canvas();
  const B = new THREE.Color(base);
  g.fillStyle = hex(B); g.fillRect(0, 0, T, T);
  hg.fillStyle = "#808080"; hg.fillRect(0, 0, T, T);
  const both = (fn) => { fn(g, false); fn(hg, true); };
  const grey = (v) => { const x = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${x},${x},${x})`; };

  if (kind === "thatch") {
    for (let row = 0; row < 8; row++) {
      const y0 = row * 64;
      for (let i = 0; i < 1400; i++) {
        const x = rnd() * T, y = y0 + rnd() * 64, len = 18 + rnd() * 30, col = vary(B, rnd, 0.3, 0.03, 0.15), hv = 0.4 + rnd() * 0.6;
        g.strokeStyle = hex(col); g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + len); g.stroke();
        hg.strokeStyle = grey(hv); hg.lineWidth = g.lineWidth; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + (rnd() - 0.5) * 4, y + len); hg.stroke();
      }
      const grad = g.createLinearGradient(0, y0 + 40, 0, y0 + 64); grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(40,25,10,0.35)");
      g.fillStyle = grad; g.fillRect(0, y0, T, 64);
      hg.fillStyle = "rgba(0,0,0,0.35)"; hg.fillRect(0, y0 + 58, T, 6);
    }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(70,60,30,${0.08 + rnd() * 0.12})`; g.beginPath(); g.ellipse(rnd() * T, rnd() * T, 30 + rnd() * 60, 20 + rnd() * 40, 0, 0, 7); g.fill(); }
  } else if (kind === "tiles" || kind === "copper") {
    const rows = 10, cols = 12, rh = T / rows, cw = T / cols;
    for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) {
      const x = k * cw + (r % 2 ? cw / 2 : 0), y = r * rh, col = vary(B, rnd, 0.07, 0.015, 0.06);
      const grad = g.createLinearGradient(0, y, 0, y + rh); grad.addColorStop(0, hex(col.clone().multiplyScalar(0.72))); grad.addColorStop(0.7, hex(col)); grad.addColorStop(1, hex(col.clone().multiplyScalar(1.12)));
      g.fillStyle = grad; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + cw - 2, y); g.lineTo(x + cw - 2, y + rh * 0.8); g.quadraticCurveTo(x + cw / 2, y + rh * 1.12, x + 2, y + rh * 0.8); g.closePath(); g.fill();
      const hgrad = hg.createLinearGradient(0, y, 0, y + rh); hgrad.addColorStop(0, grey(0.3)); hgrad.addColorStop(1, grey(0.85));
      hg.fillStyle = hgrad; hg.beginPath(); hg.moveTo(x + 2, y); hg.lineTo(x + cw - 2, y); hg.lineTo(x + cw - 2, y + rh * 0.8); hg.quadraticCurveTo(x + cw / 2, y + rh * 1.12, x + 2, y + rh * 0.8); hg.closePath(); hg.fill();
    }
    for (let i = 0; i < 14; i++) { g.fillStyle = kind === "copper" ? `rgba(200,230,210,${0.1 + rnd() * 0.15})` : `rgba(60,70,40,${0.06 + rnd() * 0.1})`; g.beginPath(); g.ellipse(rnd() * T, rnd() * T, 20 + rnd() * 50, 14 + rnd() * 30, 0, 0, 7); g.fill(); }
  } else if (kind === "slate") {
    const rows = 14, rh = T / rows;
    for (let r = 0; r < rows; r++) { let x = -(r % 2) * 16; while (x < T) { const w = 26 + rnd() * 18, col = vary(B, rnd, 0.07, 0.02, 0.05); g.fillStyle = hex(col); g.fillRect(x + 1, r * rh + 1, w - 2, rh - 1); hg.fillStyle = grey(0.55 + rnd() * 0.25); hg.fillRect(x + 1, r * rh + 1, w - 2, rh - 1); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, r * rh + rh - 3, w, 3); hg.fillStyle = grey(0.15); hg.fillRect(x, r * rh + rh - 2, w, 2); x += w; } }
  } else if (kind === "shingle") {
    const rows = 11, rh = T / rows;
    for (let r = 0; r < rows; r++) { let x = -(r % 2) * 10; while (x < T) { const w = 14 + rnd() * 16, col = vary(B, rnd, 0.09, 0.015, 0.06); g.fillStyle = hex(col); g.fillRect(x + 1, r * rh, w - 1, rh); for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(0,0,0,0.12)"; g.beginPath(); const gx = x + rnd() * w; g.moveTo(gx, r * rh); g.lineTo(gx + (rnd() - 0.5) * 3, r * rh + rh); g.stroke(); } hg.fillStyle = grey(0.5 + rnd() * 0.3); hg.fillRect(x + 1, r * rh, w - 1, rh); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, r * rh + rh - 4, w, 4); hg.fillStyle = grey(0.1); hg.fillRect(x, r * rh + rh - 3, w, 3); x += w; } }
  } else if (kind === "stone") {
    g.fillStyle = "#b9b1a2"; g.fillRect(0, 0, T, T); hg.fillStyle = grey(0.15); hg.fillRect(0, 0, T, T);
    let y = 0;
    while (y < T) { const h = 34 + rnd() * 26; let x = -rnd() * 40; while (x < T) { const w = 44 + rnd() * 60, col = vary(B, rnd, 0.22, 0.04, 0.12); g.fillStyle = hex(col); roundRect(g, x + 3, y + 3, w - 6, h - 6, 8); g.fill(); hg.fillStyle = grey(0.6 + rnd() * 0.3); roundRect(hg, x + 3, y + 3, w - 6, h - 6, 8); hg.fill(); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, 2 + rnd() * 6, 0, 7); g.fill(); } x += w; } y += h; }
  } else if (kind === "brick") {
    g.fillStyle = "#c9bca6"; g.fillRect(0, 0, T, T); hg.fillStyle = grey(0.2); hg.fillRect(0, 0, T, T);
    const rh = T / 16, bw = T / 8;
    for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = hex(vary(B, rnd, 0.16, 0.02, 0.1)); g.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4); hg.fillStyle = grey(0.65 + rnd() * 0.2); hg.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4); }
  } else if (kind === "plaster" || kind === "timber") {
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${0.03 + rnd() * 0.04})`; g.fillRect(rnd() * T, rnd() * T, 2 + rnd() * 5, 2 + rnd() * 5); }
    const grad = g.createLinearGradient(0, T * 0.75, 0, T); grad.addColorStop(0, "rgba(90,70,40,0)"); grad.addColorStop(1, "rgba(90,70,40,0.25)"); g.fillStyle = grad; g.fillRect(0, 0, T, T);
    if (kind === "timber") {
      // Half-timbering: posts at the edges and middle, a rail, braces. One bay per world unit.
      const beam = (x0, y0, x1, y1, wd) => both((ctx, h) => { ctx.strokeStyle = h ? grey(0.85) : "#4a3220"; ctx.lineWidth = wd; ctx.lineCap = "square"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
      for (const x of [14, T / 2, T - 14]) beam(x, 0, x, T, 26);
      for (const y of [14, T * 0.48, T - 14]) beam(0, y, T, y, 24);
      beam(30, T * 0.48, T / 2 - 16, 24, 20); beam(T / 2 + 16, 24, T - 30, T * 0.48, 20);
      for (let i = 0; i < 600; i++) { g.strokeStyle = "rgba(20,10,0,0.25)"; g.lineWidth = 1; const x = rnd() * T, y = rnd() * T; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 6 + rnd() * 10); g.stroke(); }
    }
  } else if (kind === "planks") {
    const n = 8, pw = T / n;
    for (let k = 0; k < n; k++) { const col = vary(B, rnd, 0.16, 0.02, 0.1); g.fillStyle = hex(col); g.fillRect(k * pw + 1, 0, pw - 2, T); hg.fillStyle = grey(0.6 + rnd() * 0.2); hg.fillRect(k * pw + 1, 0, pw - 2, T); for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(30,15,5,${0.1 + rnd() * 0.15})`; g.lineWidth = 1 + rnd(); g.beginPath(); const x = k * pw + 4 + rnd() * (pw - 8); g.moveTo(x, 0); g.bezierCurveTo(x + (rnd() - 0.5) * 8, T * 0.3, x + (rnd() - 0.5) * 8, T * 0.7, x, T); g.stroke(); } g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(k * pw, 0, 2, T); }
  } else if (kind === "bark") {
    for (let i = 0; i < 260; i++) { const x = rnd() * T; g.strokeStyle = hex(vary(B, rnd, 0.3, 0.02, 0.1)); g.lineWidth = 3 + rnd() * 8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (rnd() - 0.5) * 30, T / 3, x + (rnd() - 0.5) * 30, (2 * T) / 3, x, T); g.stroke(); hg.strokeStyle = grey(rnd()); hg.lineWidth = g.lineWidth; hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x, T); hg.stroke(); }
  } else if (kind === "leaves" || kind === "needles") {
    const n = kind === "leaves" ? 1500 : 3000;
    for (let i = 0; i < n; i++) {
      const x = rnd() * T, y = rnd() * T, a = rnd() * 6.28, col = vary(B, rnd, 0.18, 0.03, 0.12), hv = 0.4 + rnd() * 0.5;
      if (kind === "leaves") { g.fillStyle = hex(col); g.beginPath(); g.ellipse(x, y, 11 + rnd() * 7, 6 + rnd() * 3, a, 0, 7); g.fill(); hg.fillStyle = grey(hv); hg.beginPath(); hg.ellipse(x, y, 11, 6, a, 0, 7); hg.fill(); }
      else { g.strokeStyle = hex(col); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); hg.strokeStyle = grey(hv); hg.lineWidth = 1.6; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); hg.stroke(); }
    }
  }
  const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(hc);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  map.colorSpace = THREE.SRGBColorSpace;
  const out = { map, bump };
  cache.set(key, out);
  return out;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** UVs in world units (one texture per `size` units) from each face's direction; `slope` swaps u/v on the top face. */
export function worldUV(geo, size = 1, slope = false) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = slope ? p.getZ(i) : p.getX(i); v = slope ? p.getX(i) : p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

export function mat(kind, base, rnd, { bump = 0.02, rough = 0.9, metal = 0 } = {}) {
  if (!kind) return new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: metal });
  const s = surface(kind, base, rnd);
  return new THREE.MeshStandardMaterial({ map: s.map, bumpMap: s.bump, bumpScale: bump, roughness: rough, metalness: metal });
}

const WALL = { plaster: ["plaster", 0xe9dfc9], timber: ["timber", 0xeee3cc], stone: ["stone", 0x9d968a], wood: ["planks", 0x8a6440], brick: ["brick", 0xa0503a] };
const ROOF = { thatch: ["thatch", 0xb8924e], tiles: ["tiles", 0xb05434], slate: ["slate", 0x56606d], shingle: ["shingle", 0x7d5c3e], copper: ["copper", 0x5b9a80] };
const SHUTTERS = [0x3f6a4a, 0x355a7a, 0x7a3b2e, 0x6b5a3a];

function part(g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}

/** A detailed house: stone base, textured walls, gable ends, two roof slabs with a ridge, chimney, door, windows. */
export function realHouse(parent, rnd, o) {
  const g = new THREE.Group(); g.position.set(o.x ?? 0, 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; parent.add(g);
  const w = o.w ?? 1.6 + rnd() * 0.6, d = o.d ?? 2 + rnd() * 1, h = o.h ?? 1.1 + rnd() * 0.4;
  const [wk, wc] = WALL[o.wall], [rk, rc] = ROOF[o.roof];
  const wallM = mat(wk, wc, rnd, { bump: 0.03 }), roofM = mat(rk, rc, rnd, { bump: 0.05, rough: rk === "slate" ? 0.7 : 0.95 });
  const baseM = mat("stone", 0x8e877b, rnd, { bump: 0.03 });
  part(g, worldUV(new THREE.BoxGeometry(w + 0.12, 0.2, d + 0.12), 1.4), baseM, 0, 0.1, 0);
  part(g, worldUV(new THREE.BoxGeometry(w, h, d), wk === "timber" ? 1 : 1.6), wallM, 0, 0.2 + h / 2, 0);
  const top = 0.2 + h;
  const rh = o.rh ?? w * (0.5 + rnd() * 0.15), over = 0.22, W = w / 2 + over, t = rk === "thatch" ? 0.22 : 0.08;
  // gable ends (wall, under the roof)
  const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rh * (w / 2) / W); tri.closePath();
  const gab = new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }); gab.translate(0, 0, -d / 2);
  part(g, worldUV(gab, wk === "timber" ? 1 : 1.6), wallM, 0, top, 0);
  // roof slabs
  const L = Math.hypot(W, rh) + 0.02, a = Math.atan2(rh, W), D = d + over * 2;
  for (const s of [-1, 1]) {
    const slab = worldUV(new THREE.BoxGeometry(L, t, D), rk === "thatch" ? 2.2 : 2.4, true);
    part(g, slab, roofM, (s * W) / 2, top + rh / 2 + t / 2, 0, 0, 0, -s * a);
  }
  part(g, new THREE.CylinderGeometry(0.08, 0.08, D + 0.02, 10).rotateX(Math.PI / 2), mat(null, new THREE.Color(rc).multiplyScalar(0.55)), 0, top + rh + t * 0.6, 0);
  if (o.chimney) {
    const cx = w * 0.22, cz = d * 0.22, ch = rh * 0.75 + 0.5;
    part(g, worldUV(new THREE.BoxGeometry(0.3, ch, 0.3), 1.2), mat("stone", 0x8a7f74, rnd), cx, top + rh * 0.45 + ch / 2 - 0.2, cz);
    part(g, new THREE.BoxGeometry(0.38, 0.06, 0.38), mat(null, 0x5c554d), cx, top + rh * 0.45 + ch - 0.17, cz);
  }
  // door, windows with frames and shutters
  const frame = mat(null, 0x5a3e28), glass = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.15, metalness: 0.3 });
  const shutter = mat("planks", SHUTTERS[Math.floor(rnd() * SHUTTERS.length)], rnd);
  part(g, new THREE.BoxGeometry(0.46, 0.78, 0.04), frame, 0, 0.2 + 0.39, d / 2 + 0.02);
  part(g, worldUV(new THREE.BoxGeometry(0.36, 0.7, 0.05), 0.5), mat("planks", 0x6e4a2c, rnd), 0, 0.2 + 0.35, d / 2 + 0.03);
  part(g, new THREE.BoxGeometry(0.6, 0.06, 0.3), baseM, 0, 0.03, d / 2 + 0.18);
  const win = (x, z, ry) => {
    const wg = new THREE.Group(); wg.position.set(x, 0.2 + h * 0.6, z); wg.rotation.y = ry; g.add(wg);
    part(wg, new THREE.BoxGeometry(0.36, 0.4, 0.04), frame, 0, 0, 0.01);
    part(wg, new THREE.BoxGeometry(0.27, 0.31, 0.05), glass, 0, 0, 0.02);
    part(wg, new THREE.BoxGeometry(0.03, 0.31, 0.06), frame, 0, 0, 0.03);
    part(wg, new THREE.BoxGeometry(0.27, 0.03, 0.06), frame, 0, 0, 0.03);
    for (const s of [-1, 1]) part(wg, new THREE.BoxGeometry(0.15, 0.38, 0.03), shutter, s * 0.27, 0, 0.02);
    part(wg, new THREE.BoxGeometry(0.42, 0.05, 0.1), frame, 0, -0.22, 0.05);
  };
  for (const s of [-1, 1]) win(s * w * 0.3, d / 2 + 0.02, 0);
  const nSide = Math.max(1, Math.floor(d / 1.1));
  for (let i = 0; i < nSide; i++) { const z = -d / 2 + (d * (i + 0.5)) / nSide; win(w / 2 + 0.02, z, Math.PI / 2); win(-w / 2 - 0.02, z, -Math.PI / 2); }
  return { w, d, h: top, rh };
}

/** A lumpy oak: bark trunk with branches, a crown of displaced leaf clusters (darker inside and below). */
export function realOak(g, rnd, leaf = 0x4f7d34) {
  const bark = mat("bark", 0x5b4330, rnd, { bump: 0.04 });
  part(g, worldUV(new THREE.CylinderGeometry(0.14, 0.26, 1.5, 10), 0.6), bark, 0, 0.75, 0);
  for (let i = 0; i < 4; i++) { const b = part(g, worldUV(new THREE.CylinderGeometry(0.05, 0.1, 0.9, 7), 0.5), bark, 0, 1.4, 0); b.geometry.translate(0, 0.45, 0); b.rotation.set(0.7, (i / 4) * 6.28 + rnd(), 0.2); }
  const leaves = mat("leaves", leaf, rnd, { bump: 0.03, rough: 0.85 });
  leaves.vertexColors = true;
  const n = 11 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.95, y = 1.9 + (rnd() - 0.4) * 0.9, R = 0.42 + rnd() * 0.3;
    const geo = lumpy(new THREE.IcosahedronGeometry(R, 3), rnd, 0.28);
    shadeBelow(geo, y - 1.9);
    part(g, worldUV(geo, 2.2), leaves, Math.cos(a) * r, y, Math.sin(a) * r * 0.9);
  }
}

/** A ragged pine: bark trunk, 7 tiers of needle cones with uneven, drooping rims. */
export function realPine(g, rnd, leaf = 0x3f7048) {
  part(g, worldUV(new THREE.CylinderGeometry(0.08, 0.16, 1.2, 8), 0.5), mat("bark", 0x4f3a28, rnd), 0, 0.6, 0);
  const m = mat("needles", leaf, rnd, { bump: 0.05 }); m.vertexColors = true;
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const r = 1.1 * (1 - i / (tiers + 1)) + 0.1, hgt = 0.8;
    const geo = new THREE.ConeGeometry(r, hgt, 20, 2, true).toNonIndexed();
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k);
      if (y < -hgt / 2 + 0.01) { const f = 0.8 + hash(p.getX(k), 0, p.getZ(k), i) * 0.4; p.setXYZ(k, p.getX(k) * f, y - hash(p.getX(k), 1, p.getZ(k), i) * 0.12, p.getZ(k) * f); }
    }
    shadeBelow(geo, 0.25);
    part(g, worldUV(geo, 1.6), m, 0, 1.0 + i * 0.42, 0, 0, rnd() * 6.28, 0);
  }
}

function hash(x, y, z, s = 0) { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v); }
function lumpy(geo, rnd, amt) {
  const p = geo.attributes.position, seed = rnd() * 10;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + (hash(Math.round(x * 6), Math.round(y * 6), Math.round(z * 6), seed) - 0.5) * amt;
    p.setXYZ(i, x * f, y * f * 0.85, z * f);
  }
  geo.computeVertexNormals(); return geo;
}
// Vertex colours: darker toward the bottom (and the inside of a crown), like real foliage in its own shade.
function shadeBelow(geo, offset) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = Math.max(0.45, Math.min(1.1, 0.75 + (p.getY(i) + offset) * 0.45)); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
}

/** A soft dark patch on the ground under the object (contact shade). */
export function contactShade(scene, box) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 10, 64, 64, 64); grad.addColorStop(0, "rgba(0,0,0,0.55)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set((box.min.x + box.max.x) / 2, 0.01, (box.min.z + box.max.z) / 2);
  m.scale.set((box.max.x - box.min.x) * 1.35, (box.max.z - box.min.z) * 1.35, 1); scene.add(m);
}
