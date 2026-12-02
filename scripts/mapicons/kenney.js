// Map icons from Kenney's CC0 3D kits (user, 2026-11-29: the generated ones "lack character, compared to kenney").
// Whole models (windmill, cart, stall, fountain, trees, rocks, tents, castle pieces) are used as they are; houses are
// put together from the Fantasy Town Kit's wall and roof pieces on its 1×1 grid. render.mjs serves the kits at /k/.
import * as THREE from "/vendor/three.module.js";
import { GLTFLoader } from "/vendor/jsm/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const cache = new Map();
const KITS = {
  town: (n) => `/k/fantasy-town-kit/Models/GLB format/${n}.glb`,
  nature: (n) => `/k/nature-kit/Models/GLTF format/${n}.glb`,
  castle: (n) => `/k/castle-kit/Models/GLB format/${n}.glb`,
  grave: (n) => `/k/graveyard-kit/Models/GLB format/${n}.glb`,
};

// ---------- palettes ----------
// Kenney's models take their colours from a 512 px palette picture: 8 columns × 4 rows of swatches (64 × 128 px).
// A palette here repaints chosen swatches ("column,row"), keeping each swatch's light-to-dark gradient.
// Fantasy Town Kit: 1,3 roofs · 0,3 tall roofs · 1,2 walls · 4,3 timber/trim · 5,3 dark wood · 7,3 chimneys and stone.
export const PALETTES = {
  kenney: {},
  redtile: { "1,3": 0xb4533a, "0,3": 0x9c3e2c, "1,2": 0xece2cc, "4,3": 0x6e4a2e, "5,3": 0x55392a, "7,3": 0x8e877b },
  thatch: { "1,3": 0xc9a25a, "0,3": 0xb58a46, "1,2": 0xe9dcc0, "4,3": 0x5e4128, "5,3": 0x4a3322, "7,3": 0x938b7e },
  // castle and graveyard pieces: grey-beige stone, brown wood, slate roofs and dark cloth instead of lavender, coral and blue
  natural: "auto", // every swatch repainted by its colour (naturalColour), for kits laid out differently
  slate: { "1,3": 0x74818f, "0,3": 0x65707e, "1,2": 0xc8bfae, "4,3": 0x4e3a2a, "5,3": 0x3f2e22, "7,3": 0x7d776e },
};
// The Nature Kit colours by material name in Kenney's cartoon palette (teal leaves, coral bark, pale-blue stone);
// for maps they're repainted in natural colours.
const NATURAL = {
  leafsGreen: 0x5f8f3a, leafsDark: 0x3f6d3a, leafsFall: 0xd08a2e, grass: 0x6a9a45,
  stone: 0xa9a59b, stoneDark: 0x87837a, wood: 0x7a5536, woodBark: 0x6e4c32, woodBarkDark: 0x5a3f2c, woodDark: 0x5a3d28,
  woodInner: 0xd8bf96, woodBirch: 0xe8e2d4, dirt: 0x8a6a48, dirtDark: 0x6e5038, water: 0x6fa8c0,
};
const bases = new Map();
const paletteTex = new Map();
const COLORMAP = { town: "fantasy-town-kit", castle: "castle-kit", grave: "graveyard-kit" };
async function palette(name, kit) {
  const key = kit + ":" + name;
  if (paletteTex.has(key)) return paletteTex.get(key);
  if (!bases.has(kit)) bases.set(kit, await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `/k/${COLORMAP[kit]}/Models/GLB format/Textures/colormap.png`; }));
  const base = bases.get(kit);
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); g.drawImage(base, 0, 0);
  const pal = PALETTES[name] === "auto" ? autoPalette(g) : PALETTES[name] ?? {};
  for (const [key, hex] of Object.entries(pal)) {
    const [col, row] = key.split(",").map(Number), x0 = col * 64, y0 = row * 128;
    const img = g.getImageData(x0, y0, 64, 128), d = img.data;
    let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4, avg = (r + gg + b) / (3 * n) || 1, t = new THREE.Color(hex);
    for (let i = 0; i < d.length; i += 4) { const k = (d[i] + d[i + 1] + d[i + 2]) / 3 / avg; d[i] = Math.min(255, t.r * 255 * k); d[i + 1] = Math.min(255, t.g * 255 * k); d[i + 2] = Math.min(255, t.b * 255 * k); }
    g.putImageData(img, x0, y0);
  }
  const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  paletteTex.set(key, tex); return tex;
}
/** Kenney's cartoon colours turned natural: lavender → stone, coral → wood, blue → slate, teal → green, pink → muted red. */
function naturalColour(c) {
  const h = {}; c.getHSL(h); const out = new THREE.Color();
  if (h.l < 0.12) return null;
  if (h.s < 0.3) return out.setHSL(0.09, 0.08, Math.min(0.75, h.l * 0.88));                  // greys and lavender: stone
  if (h.h >= 0.55 && h.h < 0.8) return out.setHSL(0.6, 0.14, h.l * 0.62);                    // blue, purple: slate
  if (h.h >= 0.4 && h.h < 0.55) return out.setHSL(0.27, h.s * 0.55, h.l * 0.62);            // teal: green
  if (h.h >= 0.8 && h.h < 0.97) return out.setHSL(0.0, 0.42, h.l * 0.62);                   // pink: muted red
  if (h.h >= 0.97 || h.h < 0.1) {
    if (h.l > 0.68) return out.setHSL(0.09, 0.3, Math.min(0.8, h.l * 0.9));                   // pale peach: sandstone
    if (h.h >= 0.97 || h.h < 0.03) return out.setHSL(0.0, 0.5, h.l * 0.78);                  // red: cloth, banners
    return out.setHSL(0.07, 0.42, h.l * (h.l > 0.5 ? 0.62 : 0.8));                            // coral, orange: wood
  }
  if (h.h < 0.17) return out.setHSL(h.h, h.s * 0.6, h.l * 0.92);                            // yellow, tan: calmer
  return out.setHSL(h.h, h.s * 0.7, h.l * 0.8);
}
function autoPalette(g) {
  const out = {};
  for (let col = 0; col < 8; col++) for (let row = 0; row < 4; row++) {
    const d = g.getImageData(col * 64, row * 128, 64, 128).data; let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4, c = new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
    const t = naturalColour(c); if (t) out[`${col},${row}`] = t.getHex(THREE.SRGBColorSpace);
  }
  return out;
}
let current = "kenney";
export function usePalette(name) { current = name || "kenney"; }

export async function piece(kit, name) {
  const url = KITS[kit](name);
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url));
  const gltf = await cache.get(url);
  const o = gltf.scene.clone(true);
  const pal = kit === "town" ? current : COLORMAP[kit] ? (current === "kenney" ? "kenney" : "natural") : "kenney";
  const tex = pal !== "kenney" ? await palette(pal, kit) : null;
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.material = m.material.clone();
    m.material.metalness = 0; m.material.roughness = 1; // matte, like Kenney's own previews
    if (tex) m.material.map = tex;
    if (kit === "nature" && NATURAL[m.material.name] != null) m.material.color.setHex(NATURAL[m.material.name]);
  });
  return o;
}

/** Put a piece at (x, y, z), turned by ry (quarter turns are the kit's way). */
export async function put(g, kit, name, x = 0, y = 0, z = 0, ry = 0, s = 1) {
  const o = await piece(kit, name);
  o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o;
}

const Q = Math.PI / 2;
/**
 * A house of w × d cells (ridge along z), `floors` storeys. Walls: "wall" or "wall-wood" families; the front
 * (+z) gets a door, the rest windows or plain walls; roof slopes from both long sides to the ridge.
 */
export async function townHouse(parent, rnd, { w = 2, d = 2, floors = 1, wood = false, high = false, chimney = true, x: gx = 0, z: gz = 0, ry: gry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = gry; parent.add(g);
  const fam = wood ? "wall-wood" : "wall";
  const pick = (opts) => opts[Math.floor(rnd() * opts.length)];
  const ox = -(w - 1) / 2, oz = -(d - 1) / 2; // centre the house
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) {
      const x = ox + i, z = oz + k, y = f;
      const edges = [];
      if (i === w - 1) edges.push(0);       // +x side (the kit's walls face +x when not turned)
      if (k === 0) edges.push(1);           // -z
      if (i === 0) edges.push(2);           // -x
      if (k === d - 1) edges.push(3);       // +z: the front
      for (const e of edges) {
        let name = `${fam}`;
        if (f === 0 && e === 3 && i === Math.floor((w - 1) / 2)) name = `${fam}-door`;
        else if (rnd() < 0.65) name = pick([`${fam}-window-shutters`, `${fam}-window-small`, `${fam}-window-glass`]);
        await put(g, "town", name, x, y, z, e * Q === 0 ? 0 : [0, Q, Math.PI, -Q][e]);
      }
    }
  }
  const top = floors;
  const roof = high ? "roof-high" : "roof";
  for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) {
    const x = ox + i, z = oz + k;
    if (w === 1) { await put(g, "town", high ? "roof-high-gable" : "roof-gable", x, top, z, 0); continue; }
    // left half slopes up toward +x, right half up toward -x; the end rows close the gable
    const end = k === 0 || k === d - 1;
    const name = end ? (i < w / 2 ? `${roof}-left` : `${roof}-right`) : roof;
    await put(g, "town", name, x, top, z, i < w / 2 ? 0 : Math.PI);
  }
  if (chimney) await put(g, "town", "chimney", ox + w - 1, top, oz, 0);
}

/** A whole model as it is. */
export const model = (kit, name, s = 1) => (g) => put(g, kit, name, 0, 0, 0, 0, s);

/** Stack castle-kit pieces, each [name, height]. */
export async function stack(g, parts) { let y = 0; for (const [name, h] of parts) { await put(g, "castle", name, 0, y, 0); y += h; } return y; }

/** A windmill: a hexagonal stone tower with the town kit's sails (lying over the roof when seen from above). */
export async function windmill(g, rnd, view) {
  const top = await stack(g, [["tower-hexagon-base", 1.31], ["tower-hexagon-mid", 0.46], ["tower-hexagon-mid", 0.46], ["tower-hexagon-roof", 0.83]]);
  // The sails model stands in the y-z plane, hub on the x axis: turn it to face +z, then spin it on its hub.
  const hub = new THREE.Group(); g.add(hub);
  const s = await put(hub, "town", "windmill", 0, 0, 0, 0, 0.9);
  s.rotation.x = rnd() * 1.5;
  if (view === "top") { hub.position.set(0, top + 0.15, 0); hub.rotation.set(0, 0, Math.PI / 2); }
  else { hub.position.set(0, top - 0.7, 0.55); hub.rotation.set(0, -Math.PI / 2, 0); }
}
/** A watermill: a small wooden house with the wheel on its side. */
export async function watermill(g, rnd) {
  await townHouse(g, rnd, { w: 2, d: 2, wood: true, chimney: false });
  await put(g, "town", "watermill", 1.35, 0.55, 0, 0, 0.9);
}
