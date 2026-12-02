// Map icon generator (user, 2026-11-29: "top down icons, with colours, in different styles … both in angle and top down").
// Builds houses, towers, mills, trees… from simple 3D shapes with seeded variation, then draws each one from straight
// above and at an angle, in several styles. Driven by render.mjs (headless Chrome): window.renderIcon(spec) -> PNG data URL.
import * as THREE from "/vendor/three.module.js";
import { realHouse, realOak, realPine, mat as rmat, worldUV, contactShade } from "/real.js";
import { put, townHouse, usePalette, model, stack, windmill as kWindmill, watermill as kWatermill } from "/kenney.js";

const SIZE = 320;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// ---------- randomness ----------
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- styles ----------
// painted: soft light, textured roofs, no outline · toon: two-tone shading + dark outline (battle-map token look)
// flat: low-poly faceted, bright · ink: muted colours, brown ink outline (sits on parchment)
const STYLES = {
  painted: { outline: 0, mat: "standard", tex: true, sat: 1, light: 1 },
  toon: { outline: 0.06, outlineColor: 0x1b1410, mat: "toon", tex: true, sat: 1.1, light: 1.05 },
  flat: { outline: 0, mat: "flat", tex: false, sat: 1.2, light: 1.1 },
  ink: { outline: 0.03, outlineColor: 0x4a3420, mat: "toon", tex: true, sat: 0.6, light: 1.05 },
  realistic: { outline: 0, real: true, sat: 1, light: 1 },
  kenney: { outline: 0, model: true }, // Kenney's own models and colours (kenney.js)
  kenneyline: { outline: 1, outlineColor: 0x2a1d14, model: true }, // real.js: detailed textures with relief, soft shadows
};
let style = STYLES.painted;

const gradient = (() => {
  const c = document.createElement("canvas"); c.width = 4; c.height = 1;
  const g = c.getContext("2d"); ["#555", "#999", "#ddd", "#fff"].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();

function tint(hex) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, Math.min(1, hsl.s * style.sat), Math.min(1, hsl.l * style.light)); return c;
}

// Roof and wall textures drawn on a canvas: shingle rows, thatch strokes, planks, stone.
const texCache = new Map();
function texture(kind, color, rnd) {
  const key = kind + color;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const base = new THREE.Color(color);
  g.fillStyle = "#" + base.getHexString(); g.fillRect(0, 0, 128, 128);
  const shade = (k) => "#" + base.clone().multiplyScalar(k).getHexString();
  if (kind === "tiles" || kind === "slate" || kind === "shingle") {
    const rows = kind === "slate" ? 10 : 8;
    for (let r = 0; r < rows; r++) {
      const y = (r * 128) / rows; g.fillStyle = shade(0.55); g.fillRect(0, y, 128, 3);
      for (let x = (r % 2) * 8; x < 128; x += 16) { g.fillStyle = shade(0.78 + rnd() * 0.35); g.fillRect(x + 1, y + 3, 14, 128 / rows - 3); g.fillStyle = shade(0.6); g.fillRect(x, y, 2, 128 / rows); }
    }
  } else if (kind === "thatch") {
    for (let i = 0; i < 900; i++) { const x = rnd() * 128, y = rnd() * 128; g.strokeStyle = shade(0.55 + rnd() * 0.65); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 6); g.stroke(); }
  } else if (kind === "planks") {
    for (let y = 0; y < 128; y += 16) { g.fillStyle = shade(0.75); g.fillRect(0, y, 128, 1.5); }
  } else if (kind === "stone") {
    for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 ? 12 : 0; x < 128; x += 24) { g.fillStyle = shade(0.85 + rnd() * 0.25); g.fillRect(x + 1, y + 1, 22, 14); }
  } else if (kind === "leaves") {
    for (let i = 0; i < 260; i++) { g.fillStyle = shade(0.7 + rnd() * 0.55); g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 3 + rnd() * 5, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t); return t;
}

function material(color, kind, rnd, repeat = 1) {
  const col = tint(color);
  const opts = { color: col };
  if (style.tex && kind) { const t = texture(kind, 0xffffff, rnd).clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat); opts.map = t; }
  if (style.mat === "toon") return new THREE.MeshToonMaterial({ ...opts, gradientMap: gradient });
  if (style.mat === "flat") return new THREE.MeshLambertMaterial({ ...opts, flatShading: true });
  return new THREE.MeshStandardMaterial({ ...opts, roughness: 0.92, metalness: 0 });
}

function outlineFor(mesh) {
  if (!style.outline) return;
  // Ink along the hard edges (roof ridges, wall corners); the outer outline is traced in 2D after rendering.
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 40), new THREE.LineBasicMaterial({ color: style.outlineColor }));
  mesh.add(lines);
}

// ---------- shapes ----------
function add(group, geo, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
  group.add(m); outlineFor(m); return m;
}
function gableGeo(w, d, h) {
  // a roof running along z: triangle (width w, height h) extruded depth d
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g;
}
function hipGeo(w, d, h) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); return g; }

const ROOFS = {
  thatch: [0xc9a25a, "thatch"], tiles: [0xb4553a, "tiles"], slate: [0x5f6b78, "slate"], shingle: [0x7a5a3c, "shingle"], copper: [0x5f9a82, "tiles"],
};
const WALLS = { plaster: [0xe8dcc0, null], timber: [0xd9c8a3, "planks"], stone: [0xa49d90, "stone"], wood: [0x8b6440, "planks"], brick: [0xa65a42, "stone"] };

function house(parent, rnd, o) {
  if (style.real) return realHouse(parent, rnd, o);
  const g = new THREE.Group(); g.position.set(o.x ?? 0, 0, o.z ?? 0); g.rotation.y = o.ry ?? 0; parent.add(g);
  const w = o.w ?? 1.6 + rnd() * 0.6, d = o.d ?? 2 + rnd() * 1, h = o.h ?? 1 + rnd() * 0.4;
  const [wc, wt] = WALLS[o.wall], [rc, rt] = ROOFS[o.roof];
  add(g, new THREE.BoxGeometry(w, h, d), material(wc, wt, rnd), 0, h / 2, 0);
  const rh = o.rh ?? w * (0.45 + rnd() * 0.2), over = 0.18;
  const roof = o.hip ? hipGeo(w + over * 2, d + over * 2, rh) : gableGeo(w + over * 2, d + over * 2, rh);
  add(g, roof, material(rc, rt, rnd, 2), 0, h, 0);
  if (!o.hip) add(g, new THREE.BoxGeometry(0.12, 0.1, d + over * 2 + 0.04), material(new THREE.Color(rc).multiplyScalar(0.6).getHex(), null, rnd), 0, h + rh, 0);
  if (o.chimney) add(g, new THREE.BoxGeometry(0.25, 0.7, 0.25), material(0x8a7f74, "stone", rnd), w * 0.22, h + rh * 0.55, d * 0.25);
  // door and windows (seen at an angle)
  add(g, new THREE.BoxGeometry(0.32, 0.6, 0.05), material(0x3a2a1c, null, rnd), 0, 0.3, d / 2 + 0.02);
  for (const sx of [-1, 1]) add(g, new THREE.BoxGeometry(0.26, 0.26, 0.05), material(0x5c7d99, null, rnd), sx * w * 0.3, h * 0.6, d / 2 + 0.02);
  return { w, d, h, rh };
}
function tower(g, rnd, o) {
  const r = o.r ?? 0.7, h = o.h ?? 2.6;
  const [wc, wt] = WALLS[o.wall];
  add(g, new THREE.CylinderGeometry(r, r * 1.05, h, 14), material(wc, wt, rnd, 2), o.x ?? 0, h / 2, o.z ?? 0);
  if (o.crenel) {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(g, new THREE.BoxGeometry(0.22, 0.3, 0.22), material(wc, wt, rnd), (o.x ?? 0) + Math.cos(a) * r * 0.9, h + 0.15, (o.z ?? 0) + Math.sin(a) * r * 0.9, -a); }
  } else {
    const [rc, rt] = ROOFS[o.roof]; add(g, new THREE.ConeGeometry(r * 1.25, r * 1.8, 14), material(rc, rt, rnd, 2), o.x ?? 0, h + r * 0.9, o.z ?? 0);
  }
}

// ---------- the catalogue ----------
// Objects made from Kenney's CC0 kits (kenney.js), in the "kenney" styles only.
function KENNEY_OBJECTS() {
  const K = ["kenney", "kenneyline"];
  const house = (o) => (g, rnd, v) => { usePalette(v.palette); return townHouse(g, rnd, o); };
  const m = (kit, name, s) => (g, rnd, v) => { usePalette(v.palette ?? "natural"); return model(kit, name, s)(g); };
  const list = {
    k_cottage: ["Houses", "Cottage", house({ w: 2, d: 2 })],
    k_house: ["Houses", "Two-storey house", house({ w: 2, d: 3, floors: 2 })],
    k_tallhouse: ["Houses", "Tall house", house({ w: 2, d: 2, floors: 2, high: true })],
    k_woodhouse: ["Houses", "Wooden house", house({ w: 2, d: 2, wood: true })],
    k_longhouse: ["Big houses", "Longhouse", house({ w: 2, d: 4, wood: true, chimney: false })],
    k_hall: ["Big houses", "Hall", house({ w: 2, d: 4, floors: 2, high: true })],
    k_manor: ["Big houses", "Manor house", async (g, rnd, v) => { usePalette(v.palette); await townHouse(g, rnd, { w: 2, d: 3, floors: 2 }); await townHouse(g, rnd, { w: 2, d: 2, x: 2, z: 0.5, ry: Math.PI / 2, chimney: false }); }],
    k_windmill: ["Special buildings", "Windmill", (g, rnd, v) => (usePalette(v.palette ?? "natural"), kWindmill(g, rnd, v.view))],
    k_watermill: ["Special buildings", "Watermill", (g, rnd, v) => { usePalette(v.palette); return kWatermill(g, rnd); }],
    k_tower: ["Special buildings", "Square tower", (g, rnd, v) => (usePalette(v.palette ?? "natural"), stack(g, [["tower-square-base", 1], ["tower-square-mid-windows", 1], ["tower-square-mid", 1], ["tower-square-roof", 2]]))],
    k_hextower: ["Special buildings", "Round tower", (g, rnd, v) => (usePalette(v.palette ?? "natural"), stack(g, [["tower-hexagon-base", 1.31], ["tower-hexagon-mid", 0.46], ["tower-hexagon-mid", 0.46], ["tower-hexagon-mid", 0.46], ["tower-hexagon-roof", 0.83]]))],
    k_crypt: ["Special buildings", "Crypt", m("grave", "crypt")],
    k_cryptlarge: ["Special buildings", "Large crypt", m("grave", "crypt-large")],
    k_stall: ["Town", "Market stall", m("town", "stall-red")],
    k_stallgreen: ["Town", "Market stall (green)", m("town", "stall-green")],
    k_cart: ["Town", "Cart", m("town", "cart")],
    k_carthigh: ["Town", "Hay cart", m("town", "cart-high")],
    k_fountain: ["Town", "Round fountain", m("town", "fountain-round-detail")],
    k_fountainsq: ["Town", "Square fountain", m("town", "fountain-square-detail")],
    k_bridge: ["Town", "Stone bridge", m("castle", "bridge-straight")],
    k_catapult: ["War", "Catapult", m("castle", "siege-catapult")],
    k_trebuchet: ["War", "Trebuchet", m("castle", "siege-trebuchet")],
    k_siegetower: ["War", "Siege tower", m("castle", "siege-tower")],
    k_ram: ["War", "Battering ram", m("castle", "siege-ram")],
    k_grave: ["Graveyard", "Gravestone (cross)", m("grave", "gravestone-cross")],
    k_grave2: ["Graveyard", "Gravestone", m("grave", "gravestone-decorative")],
    k_coffin: ["Graveyard", "Coffin", m("grave", "coffin")],
    k_altar: ["Graveyard", "Stone altar", m("grave", "altar-stone")],
    k_oak: ["Trees", "Oak", m("nature", "tree_oak")],
    k_oakfall: ["Trees", "Oak (autumn)", m("nature", "tree_oak_fall")],
    k_tree: ["Trees", "Round tree", m("nature", "tree_default")],
    k_treedetailed: ["Trees", "Leafy tree", m("nature", "tree_detailed")],
    k_fat: ["Trees", "Broad tree", m("nature", "tree_fat")],
    k_thin: ["Trees", "Slim tree", m("nature", "tree_thin")],
    k_pineround: ["Trees", "Round pine", m("nature", "tree_pineRoundA")],
    k_pinetall: ["Trees", "Tall pine", m("nature", "tree_pineTallA_detailed")],
    k_cone: ["Trees", "Cone tree", m("nature", "tree_cone")],
    k_palm: ["Trees", "Palm", m("nature", "tree_palmDetailedTall")],
    k_towntree: ["Trees", "Town tree", m("town", "tree-high-round")],
    k_crooked: ["Trees", "Crooked tree", m("town", "tree-high-crooked")],
    k_gravepine: ["Trees", "Crooked pine", m("grave", "pine-crooked")],
    k_bush: ["Plants and rocks", "Bush", m("nature", "plant_bushLarge")],
    k_bushdetailed: ["Plants and rocks", "Leafy bush", m("nature", "plant_bushDetailed")],
    k_rock: ["Plants and rocks", "Large rock", m("nature", "rock_largeA")],
    k_rocktall: ["Plants and rocks", "Tall rock", m("nature", "rock_tallB")],
    k_stump: ["Plants and rocks", "Stump", m("nature", "stump_roundDetailed")],
    k_logs: ["Plants and rocks", "Log pile", m("nature", "log_stack")],
    k_mushrooms: ["Plants and rocks", "Mushrooms", m("nature", "mushroom_redGroup")],
    k_tent: ["Small things", "Tent", m("nature", "tent_detailedOpen")],
    k_campfire: ["Small things", "Campfire", m("nature", "campfire_stones")],
  };
  return Object.fromEntries(Object.entries(list).map(([k, [group, name, build]]) => [k, { group, name, styles: K, build }]));
}

export const OBJECTS = {
  cottage: { group: "Houses", name: "Cottage", build(g, rnd, v) { house(g, rnd, { wall: v.wall ?? "plaster", roof: v.roof ?? "thatch", chimney: true, w: 1.5, d: 1.9 }); } },
  house: { group: "Houses", name: "House", build(g, rnd, v) { house(g, rnd, { wall: v.wall ?? "timber", roof: v.roof ?? "tiles", chimney: true, h: 1.5 }); } },
  townhouse: { group: "Houses", name: "Town house", build(g, rnd, v) { house(g, rnd, { wall: v.wall ?? "plaster", roof: v.roof ?? "slate", w: 1.3, d: 1.7, h: 2.3, rh: 1 }); } },
  hut: { group: "Houses", name: "Round hut", build(g, rnd, v) {
    add(g, new THREE.CylinderGeometry(0.9, 0.95, 0.9, 14), material(0x9b7a52, "planks", rnd), 0, 0.45, 0);
    add(g, new THREE.ConeGeometry(1.25, 1.3, 14), material(...ROOFS[v.roof ?? "thatch"], rnd, 2), 0, 1.5, 0);
  } },
  longhouse: { group: "Big houses", name: "Longhouse", build(g, rnd, v) { house(g, rnd, { wall: v.wall ?? "wood", roof: v.roof ?? "thatch", w: 1.8, d: 4.2, h: 0.9, rh: 1.4 }); } },
  manor: { group: "Big houses", name: "Manor house", build(g, rnd, v) {
    house(g, rnd, { wall: v.wall ?? "stone", roof: v.roof ?? "slate", w: 1.8, d: 3.4, h: 1.8, chimney: true });
    house(g, rnd, { wall: v.wall ?? "stone", roof: v.roof ?? "slate", w: 1.6, d: 2.2, h: 1.6, x: 1.5, z: 0.6, ry: Math.PI / 2 });
  } },
  inn: { group: "Big houses", name: "Inn", build(g, rnd, v) {
    const { w, d } = house(g, rnd, { wall: v.wall ?? "timber", roof: v.roof ?? "tiles", w: 2.2, d: 3, h: 2.1, chimney: true });
    add(g, new THREE.BoxGeometry(0.06, 0.5, 0.7), material(0x6b4a2a, "planks", rnd), w / 2 + 0.3, 1.5, d * 0.2);
  } },
  barn: { group: "Big houses", name: "Barn", build(g, rnd, v) { house(g, rnd, { wall: v.wall ?? "wood", roof: v.roof ?? "shingle", w: 2.4, d: 3.2, h: 1.6, rh: 1.3 }); } },
  church: { group: "Special buildings", name: "Church", build(g, rnd, v) {
    house(g, rnd, { wall: v.wall ?? "stone", roof: v.roof ?? "slate", w: 1.8, d: 3.4, h: 1.9, z: 0.4 });
    if (style.real) {
      add(g, worldUV(new THREE.BoxGeometry(1.1, 3.6, 1.1), 1.6), rmat("stone", 0x9d968a, rnd, { bump: 0.03 }), 0, 1.8, -1.8);
      add(g, hipGeo(1.35, 1.35, 1.9), rmat("slate", 0x56606d, rnd, { bump: 0.04, rough: 0.7 }), 0, 3.6, -1.8);
      return;
    }
    add(g, new THREE.BoxGeometry(1.1, 3.4, 1.1), material(...WALLS[v.wall ?? "stone"], rnd), 0, 1.7, -1.8);
    add(g, hipGeo(1.3, 1.3, 1.6), material(...ROOFS[v.roof ?? "slate"], rnd), 0, 3.4, -1.8);
  } },
  watchtower: { group: "Special buildings", name: "Watchtower", build(g, rnd, v) { tower(g, rnd, { wall: v.wall ?? "stone", roof: v.roof ?? "tiles", r: 0.75, h: 3 }); } },
  keep: { group: "Special buildings", name: "Castle keep", build(g, rnd, v) {
    add(g, new THREE.BoxGeometry(2.4, 2.6, 2.4), material(...WALLS[v.wall ?? "stone"], rnd, 2), 0, 1.3, 0);
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1; tower(g, rnd, { wall: v.wall ?? "stone", crenel: true, r: 0.55, h: 3.2, x: sx * 1.2, z: sz * 1.2 }); }
    for (let i = -2; i <= 2; i++) for (const [x, z] of [[i * 0.45, 1.15], [i * 0.45, -1.15], [1.15, i * 0.45], [-1.15, i * 0.45]]) add(g, new THREE.BoxGeometry(0.22, 0.3, 0.22), material(...WALLS[v.wall ?? "stone"], rnd), x, 2.75, z);
  } },
  windmill: { group: "Special buildings", name: "Windmill", build(g, rnd, v) {
    tower(g, rnd, { wall: v.wall ?? "plaster", roof: v.roof ?? "shingle", r: 0.7, h: 2.4 });
    const hub = new THREE.Group(); hub.position.set(0, 2.5, 0.95); hub.rotation.z = rnd(); g.add(hub);
    // From above the sails would be a thin line: there they lie over the roof, as a cross (how maps draw a mill).
    if (v.view === "top") { hub.position.set(0, 3.9, 0); hub.rotation.x = -Math.PI / 2; }
    for (let i = 0; i < 4; i++) { const s = add(hub, new THREE.BoxGeometry(0.28, 1.7, 0.04), material(0xe9dfc8, "planks", rnd), 0, 0, 0); s.geometry.translate(0, 0.85, 0); s.rotation.z = (i * Math.PI) / 2; }
  } },
  well: { group: "Small things", name: "Well", build(g, rnd) {
    if (style.real) {
      add(g, worldUV(new THREE.CylinderGeometry(0.55, 0.6, 0.6, 24, 1, true), 0.8), rmat("stone", 0x9a9286, rnd, { bump: 0.04 }), 0, 0.3, 0).material.side = THREE.DoubleSide;
      add(g, new THREE.TorusGeometry(0.57, 0.06, 8, 32).rotateX(Math.PI / 2), rmat(null, 0x8a8378, rnd), 0, 0.6, 0);
      add(g, new THREE.CircleGeometry(0.52, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1d3340, roughness: 0.1, metalness: 0.2 }), 0, 0.4, 0);
      for (const s of [-1, 1]) add(g, worldUV(new THREE.BoxGeometry(0.09, 1.2, 0.09), 0.5), rmat("planks", 0x6b4a2a, rnd), s * 0.52, 0.85, 0);
      add(g, new THREE.CylinderGeometry(0.06, 0.06, 1.1, 10).rotateZ(Math.PI / 2), rmat(null, 0x5a3e28, rnd), 0, 1.15, 0);
      for (const s of [-1, 1]) add(g, worldUV(new THREE.BoxGeometry(0.85, 0.05, 1.3), 1.8, true), rmat("shingle", 0x7d5c3e, rnd, { bump: 0.04 }), s * 0.3, 1.58, 0, 0).rotation.z = -s * 0.75;
      return;
    }
    add(g, new THREE.CylinderGeometry(0.55, 0.6, 0.55, 14), material(...WALLS.stone, rnd), 0, 0.28, 0);
    add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.57, 14), material(0x2a4a5a, null, rnd), 0, 0.29, 0);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.08, 1.1, 0.08), material(0x6b4a2a, null, rnd), s * 0.5, 0.8, 0);
    add(g, gableGeo(1.4, 1.0, 0.45), material(...ROOFS.shingle, rnd), 0, 1.3, 0, Math.PI / 2);
  } },
  tent: { group: "Small things", name: "Tent", build(g, rnd, v) {
    add(g, gableGeo(1.6, 2, 1.1), material(v.cloth ?? [0xd9c9a3, 0xa8442f, 0x4f6f8f][Math.floor(rnd() * 3)], null, rnd), 0, 0, 0);
  } },
  oak: { group: "Trees", name: "Oak", build(g, rnd, v) {
    if (style.real) return realOak(g, rnd, v.leaf ?? 0x4f7d34);
    add(g, new THREE.CylinderGeometry(0.16, 0.24, 1.2, 8), material(0x6b4a2e, null, rnd), 0, 0.6, 0);
    const n = 5 + Math.floor(rnd() * 3), col = v.leaf ?? 0x4f7d34;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = i ? 0.55 + rnd() * 0.3 : 0; add(g, new THREE.IcosahedronGeometry(0.75 + rnd() * 0.3, 1), material(new THREE.Color(col).offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08).getHex(), "leaves", rnd), Math.cos(a) * r, 1.6 + rnd() * 0.5, Math.sin(a) * r); }
  } },
  pine: { group: "Trees", name: "Pine", build(g, rnd, v) {
    if (style.real) return realPine(g, rnd, v.leaf ?? 0x2f5a3a);
    add(g, new THREE.CylinderGeometry(0.1, 0.15, 0.8, 8), material(0x5a3e26, null, rnd), 0, 0.4, 0);
    const col = v.leaf ?? 0x2f5f3c, tiers = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < tiers; i++) { const r = 1.0 - i * 0.22; add(g, new THREE.ConeGeometry(r, 1.1, 9), material(new THREE.Color(col).offsetHSL(0, 0, i * 0.02).getHex(), "leaves", rnd), 0, 1.0 + i * 0.55, 0, rnd()); }
  } },
  birch: { group: "Trees", name: "Birch", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.08, 0.12, 1.8, 8), material(0xe8e4d8, null, rnd), 0, 0.9, 0);
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.28; add(g, new THREE.IcosahedronGeometry(0.45 + rnd() * 0.2, 1), material(0x8fb04f, "leaves", rnd), Math.cos(a) * 0.3, 1.7 + rnd() * 0.6, Math.sin(a) * 0.3); }
  } },
  willow: { group: "Trees", name: "Willow", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.18, 0.26, 1.1, 8), material(0x5c4a34, null, rnd), 0, 0.55, 0);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; const m = add(g, new THREE.ConeGeometry(0.45, 1.6, 6), material(0x7d9a52, "leaves", rnd), Math.cos(a) * 0.7, 1.2, Math.sin(a) * 0.7); m.rotation.x = Math.PI; }
    add(g, new THREE.IcosahedronGeometry(0.9, 1), material(0x7d9a52, "leaves", rnd), 0, 1.9, 0);
  } },
  deadtree: { group: "Trees", name: "Dead tree", build(g, rnd) {
    const bark = material(0x5e4e40, null, rnd);
    add(g, new THREE.CylinderGeometry(0.1, 0.2, 1.8, 7), bark, 0, 0.9, 0);
    for (let i = 0; i < 5; i++) { const b = add(g, new THREE.CylinderGeometry(0.03, 0.07, 0.9, 5), bark, 0, 1.2 + i * 0.15, 0); b.geometry.translate(0, 0.45, 0); b.rotation.set((rnd() - 0.5) * 1.6, rnd() * 6.28, 0.6 + rnd() * 0.5); }
  } },
  palm: { group: "Trees", name: "Palm", build(g, rnd) {
    for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.1, 0.13, 0.42, 7), material(0x8a6a44, null, rnd), i * 0.06, 0.21 + i * 0.4, 0);
    for (let i = 0; i < 7; i++) { const l = add(g, new THREE.ConeGeometry(0.2, 1.5, 4), material(0x4f8a3a, "leaves", rnd), 0.36, 2.5, 0); l.geometry.translate(0, 0.75, 0); l.rotation.set(0, (i / 7) * 6.28, 1.9); l.scale.set(1, 1, 0.3); }
  } },
  bush: { group: "Plants and rocks", name: "Bush", build(g, rnd) {
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.28; add(g, new THREE.IcosahedronGeometry(0.4 + rnd() * 0.2, 1), material(0x5c8a3a, "leaves", rnd), Math.cos(a) * 0.35, 0.35, Math.sin(a) * 0.35); }
  } },
  // ---- from Kenney's kits (style "kenney" only) ----
  ...KENNEY_OBJECTS(),
  rock: { group: "Plants and rocks", name: "Rock", build(g, rnd) {
    for (let i = 0; i < 3; i++) { const geo = new THREE.DodecahedronGeometry(0.5 - i * 0.12, 0); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.8 + rnd() * 0.4), p.getY(k) * (0.6 + rnd() * 0.3), p.getZ(k) * (0.8 + rnd() * 0.4)); geo.computeVertexNormals(); add(g, geo, material(0x8c8a84, null, rnd), i * 0.55 - 0.4, 0.3 - i * 0.05, (rnd() - 0.5) * 0.6); }
  } },
};

// ---------- props for battle maps (painted style; 1 unit = 10 ft) ----------
// `line`: a segment of this length along x, for the builder's line tool (fences, walls). `layer`: drawing order
// on the map: ground (flowers) < low (props) < high (buildings, trees).
const wood = (rnd, c = 0x7a5534) => material(c, "planks", rnd);
const dark = (rnd, c = 0x3c3a38) => material(c, null, rnd);
const stoneM = (rnd, c = 0x9a958c) => material(c, "stone", rnd, 3);
function blob(r, rnd, squash = 0.8) { const geo = new THREE.IcosahedronGeometry(r, 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.85 + rnd() * 0.3), p.getY(k) * squash, p.getZ(k) * (0.85 + rnd() * 0.3)); geo.computeVertexNormals(); return geo; }
const PROPS = {
  barrel: { group: "Props", name: "Barrel", layer: "low", build(g, rnd) {
    const prof = [[0.1, 0], [0.12, 0.08], [0.125, 0.15], [0.12, 0.22], [0.1, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
    add(g, new THREE.LatheGeometry(prof, 14), wood(rnd, 0x8a5e36), 0, 0, 0);
    add(g, new THREE.CircleGeometry(0.1, 14).rotateX(-Math.PI / 2), wood(rnd, 0x6e4a2a), 0, 0.301, 0);
    for (const y of [0.06, 0.24]) add(g, new THREE.TorusGeometry(0.118, 0.008, 6, 20).rotateX(Math.PI / 2), dark(rnd), 0, y, 0);
  } },
  crate: { group: "Props", name: "Crate", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.22, 0.22, 0.22), wood(rnd, 0xa0784a), 0, 0.11, 0, rnd() * 0.2);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.23, 0.03, 0.03), wood(rnd, 0x6e4a2a), 0, 0.225, s * 0.095);
  } },
  crates: { group: "Props", name: "Stack of crates", layer: "low", build(g, rnd) {
    for (const [x, y, z] of [[-0.12, 0, 0], [0.12, 0, 0.02], [0, 0.22, 0.01], [0.02, 0, -0.24]]) add(g, new THREE.BoxGeometry(0.22, 0.22, 0.22), wood(rnd, 0x9a7246), x, y + 0.11, z, (rnd() - 0.5) * 0.3);
  } },
  sacks: { group: "Props", name: "Sacks", layer: "low", build(g, rnd) {
    for (let i = 0; i < 4; i++) add(g, blob(0.1, rnd, 0.7), material(0xc9b48a, "thatch", rnd), (rnd() - 0.5) * 0.3, 0.07, (rnd() - 0.5) * 0.3);
  } },
  chest: { group: "Props", name: "Chest", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.3, 0.14, 0.18), wood(rnd, 0x7a4a26), 0, 0.07, 0);
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.3, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), wood(rnd, 0x6a3e20), 0, 0.14, 0);
    for (const x of [-0.1, 0.1]) add(g, new THREE.BoxGeometry(0.025, 0.25, 0.19), material(0xb08a3a, null, rnd), x, 0.11, 0);
  } },
  table: { group: "Furniture", name: "Table", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.6, 0.04, 0.32), wood(rnd, 0x8a6038), 0, 0.27, 0);
    for (const [x, z] of [[-0.26, -0.13], [0.26, -0.13], [-0.26, 0.13], [0.26, 0.13]]) add(g, new THREE.BoxGeometry(0.04, 0.26, 0.04), wood(rnd, 0x6e4a2a), x, 0.13, z);
  } },
  roundtable: { group: "Furniture", name: "Round table", layer: "low", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.04, 20), wood(rnd, 0x8a6038), 0, 0.27, 0);
    add(g, new THREE.CylinderGeometry(0.04, 0.08, 0.26, 8), wood(rnd, 0x6e4a2a), 0, 0.13, 0);
  } },
  chair: { group: "Furniture", name: "Chair", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.15, 0.03, 0.15), wood(rnd, 0x8a6038), 0, 0.15, 0);
    add(g, new THREE.BoxGeometry(0.15, 0.17, 0.03), wood(rnd, 0x7a5432), 0, 0.25, -0.07);
    for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) add(g, new THREE.BoxGeometry(0.025, 0.15, 0.025), wood(rnd, 0x6e4a2a), x, 0.075, z);
  } },
  bench: { group: "Furniture", name: "Bench", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.55, 0.04, 0.12), wood(rnd, 0x8a6038), 0, 0.16, 0);
    for (const x of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.04, 0.15, 0.1), wood(rnd, 0x6e4a2a), x, 0.075, 0);
  } },
  bed: { group: "Furniture", name: "Bed", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.36, 0.1, 0.66), wood(rnd, 0x6e4a2a), 0, 0.05, 0);
    add(g, new THREE.BoxGeometry(0.33, 0.06, 0.6), material(0xe8e0d0, null, rnd), 0, 0.13, 0.01);
    add(g, new THREE.BoxGeometry(0.34, 0.07, 0.38), material([0x8a3a3a, 0x3a5a8a, 0x4f6a3a][Math.floor(rnd() * 3)], null, rnd), 0, 0.14, 0.12);
    add(g, blob(0.08, rnd, 0.45), material(0xf0ead8, null, rnd), 0, 0.17, -0.22);
    add(g, new THREE.BoxGeometry(0.38, 0.22, 0.04), wood(rnd, 0x5e3e22), 0, 0.11, -0.32);
  } },
  bookshelf: { group: "Furniture", name: "Bookshelf", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.5, 0.6, 0.14), wood(rnd, 0x6a4626), 0, 0.3, 0);
    for (let row = 0; row < 3; row++) { let x = -0.22; while (x < 0.21) { const w = 0.02 + rnd() * 0.025; add(g, new THREE.BoxGeometry(w, 0.13, 0.1), material([0x7a2a2a, 0x2a4a6a, 0x3a5a2a, 0x8a6a2a, 0x5a3a5a][Math.floor(rnd() * 5)], null, rnd), x + w / 2, 0.1 + row * 0.19, 0.03); x += w + 0.004; } }
  } },
  cart: { group: "Props", name: "Cart", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.46, 0.1, 0.75), wood(rnd, 0x8a6038), 0, 0.22, 0);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.03, 0.1, 0.75), wood(rnd, 0x6e4a2a), s * 0.23, 0.31, 0);
    for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14).rotateZ(Math.PI / 2), wood(rnd, 0x5a3e24), s * 0.27, 0.17, 0.05);
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.03, 0.03, 0.55), wood(rnd, 0x6e4a2a), s * 0.12, 0.2, -0.6);
    if (rnd() < 0.6) for (let i = 0; i < 3; i++) add(g, blob(0.09, rnd, 0.7), material(0xc9b48a, "thatch", rnd), (rnd() - 0.5) * 0.25, 0.32, (rnd() - 0.5) * 0.5);
  } },
  stall: { group: "Props", name: "Market stall", layer: "high", build(g, rnd) {
    const cloth = [0xa8442f, 0x3f6a8f, 0xd9b24a, 0x4f7a3f][Math.floor(rnd() * 4)];
    add(g, new THREE.BoxGeometry(0.8, 0.05, 0.4), wood(rnd, 0x8a6038), 0, 0.27, 0.05);
    for (const [x, z] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.22], [0.38, 0.22]]) add(g, new THREE.BoxGeometry(0.035, 0.55, 0.035), wood(rnd, 0x6e4a2a), x, 0.27, z);
    add(g, gableGeo(0.62, 0.92, 0.16), material(cloth, null, rnd), 0, 0.55, 0.01, Math.PI / 2);
    for (let i = 0; i < 6; i++) add(g, blob(0.05, rnd, 0.8), material([0xc0392b, 0xe67e22, 0x8bc34a, 0xf1c40f][Math.floor(rnd() * 4)], null, rnd), -0.3 + i * 0.12, 0.33, 0.08);
  } },
  campfire: { group: "Props", name: "Campfire", layer: "low", build(g, rnd) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; add(g, blob(0.05, rnd, 0.7), material(0x8c8a84, null, rnd), Math.cos(a) * 0.2, 0.03, Math.sin(a) * 0.2); }
    for (let i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6).rotateZ(Math.PI / 2), wood(rnd, 0x5a3e24), 0, 0.04, 0, (i / 3) * Math.PI);
    add(g, new THREE.ConeGeometry(0.09, 0.22, 7), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 0, 0.13, 0);
    add(g, new THREE.ConeGeometry(0.05, 0.14, 7), new THREE.MeshBasicMaterial({ color: 0xffe066 }), 0, 0.1, 0);
  } },
  brazier: { group: "Props", name: "Brazier", layer: "low", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.12, 0.07, 0.08, 12), dark(rnd, 0x45403a), 0, 0.3, 0);
    for (let i = 0; i < 3; i++) { const l = add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), dark(rnd), 0, 0.15, 0, 0); l.position.set(Math.cos(i * 2.1) * 0.07, 0.14, Math.sin(i * 2.1) * 0.07); }
    add(g, new THREE.ConeGeometry(0.08, 0.16, 7), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 0, 0.41, 0);
  } },
  cauldron: { group: "Props", name: "Cauldron", layer: "low", build(g, rnd) {
    add(g, new THREE.SphereGeometry(0.14, 14, 10, 0, 6.29, Math.PI / 2.4, Math.PI / 1.7), dark(rnd, 0x2e2c2a), 0, 0.16, 0).material.side = THREE.DoubleSide;
    add(g, new THREE.CircleGeometry(0.12, 14).rotateX(-Math.PI / 2), material(0x5a8a3a, null, rnd), 0, 0.19, 0);
  } },
  statue: { group: "Props", name: "Statue", layer: "high", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.34, 0.18, 0.34), stoneM(rnd), 0, 0.09, 0);
    add(g, new THREE.CapsuleGeometry(0.07, 0.3, 4, 10), material(0xb5b0a6, null, rnd), 0, 0.42, 0);
    add(g, new THREE.SphereGeometry(0.06, 12, 10), material(0xb5b0a6, null, rnd), 0, 0.68, 0);
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), material(0xa8a39a, null, rnd), 0.11, 0.45, 0.03);
  } },
  gravestone: { group: "Props", name: "Gravestone", layer: "low", build(g, rnd, v) {
    add(g, blob(0.12, rnd, 0.2).scale(1, 1, 1.5), material(0x6b7a45, null, rnd), 0, 0.005, 0.06);
    if (v.cross) { add(g, new THREE.BoxGeometry(0.06, 0.3, 0.06), material(0xb5b0a6, null, rnd), 0, 0.15, -0.1); add(g, new THREE.BoxGeometry(0.2, 0.06, 0.06), material(0xb5b0a6, null, rnd), 0, 0.22, -0.1); }
    else { add(g, new THREE.BoxGeometry(0.22, 0.2, 0.08), material(0xb0aba1, null, rnd), 0, 0.1, -0.1); add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), material(0xb0aba1, null, rnd), 0, 0.2, -0.1); }
  } },
  well2: { group: "Props", name: "Small well", layer: "low", scale: 0.55, build(g, rnd) { OBJECTS.well.build(g, rnd, {}); } },
  signpost: { group: "Props", name: "Signpost", layer: "low", build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.04, 0.6, 0.04), wood(rnd, 0x6e4a2a), 0, 0.3, 0);
    add(g, new THREE.BoxGeometry(0.28, 0.07, 0.02), wood(rnd, 0x9a7246), 0.1, 0.5, 0, 0.3);
    add(g, new THREE.BoxGeometry(0.24, 0.07, 0.02), wood(rnd, 0x9a7246), -0.08, 0.4, 0, -0.5);
  } },
  lamppost: { group: "Props", name: "Lamp post", layer: "high", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.02, 0.03, 0.8, 8), dark(rnd), 0, 0.4, 0);
    add(g, new THREE.BoxGeometry(0.08, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0, 0.82, 0);
    add(g, new THREE.ConeGeometry(0.07, 0.06, 4).rotateY(Math.PI / 4), dark(rnd), 0, 0.9, 0);
  } },
  haystack: { group: "Props", name: "Haystack", layer: "low", build(g, rnd) { add(g, blob(0.3, rnd, 0.75), material(0xd1ad5c, "thatch", rnd, 2), 0, 0.12, 0); } },
  log: { group: "Nature", name: "Fallen log", layer: "low", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.07, 0.08, 0.8, 10).rotateZ(Math.PI / 2), material(0x6b4a2e, "planks", rnd), 0, 0.07, 0);
    for (const s of [-1, 1]) add(g, new THREE.CircleGeometry(0.07, 10).rotateY(s * Math.PI / 2), material(0xc9a77a, null, rnd), s * 0.401, 0.07, 0);
  } },
  stump: { group: "Nature", name: "Stump", layer: "low", build(g, rnd) {
    add(g, new THREE.CylinderGeometry(0.13, 0.17, 0.12, 12), material(0x6b4a2e, "planks", rnd), 0, 0.06, 0);
    add(g, new THREE.CircleGeometry(0.13, 12).rotateX(-Math.PI / 2), material(0xc9a77a, null, rnd), 0, 0.121, 0);
  } },
  flowers: { group: "Nature", name: "Flowers", layer: "ground", build(g, rnd) {
    const col = [0xe74c3c, 0xf1c40f, 0x9b59b6, 0xf5f5f5][Math.floor(rnd() * 4)];
    for (let i = 0; i < 5; i++) add(g, blob(0.09, rnd, 0.35), material(0x5c8a3a, "leaves", rnd), (rnd() - 0.5) * 0.4, 0.02, (rnd() - 0.5) * 0.4);
    for (let i = 0; i < 22; i++) add(g, new THREE.SphereGeometry(0.022, 6, 5), material(col, null, rnd), (rnd() - 0.5) * 0.45, 0.06, (rnd() - 0.5) * 0.45);
  } },
  grass: { group: "Nature", name: "Tall grass", layer: "ground", build(g, rnd) {
    for (let i = 0; i < 14; i++) { const b = add(g, new THREE.ConeGeometry(0.02, 0.22, 4), material(0x7a9a45, null, rnd), (rnd() - 0.5) * 0.3, 0.1, (rnd() - 0.5) * 0.3); b.rotation.set((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6); }
  } },
  reeds: { group: "Nature", name: "Reeds", layer: "low", build(g, rnd) {
    for (let i = 0; i < 12; i++) { const x = (rnd() - 0.5) * 0.35, z = (rnd() - 0.5) * 0.35; add(g, new THREE.CylinderGeometry(0.006, 0.008, 0.4, 4), material(0x8a9a4a, null, rnd), x, 0.2, z); add(g, new THREE.CapsuleGeometry(0.014, 0.06, 2, 6), material(0x6b4a2e, null, rnd), x, 0.38, z); }
  } },
  boat: { group: "Props", name: "Rowboat", layer: "low", build(g, rnd) {
    const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.2, -0.3, 0.18, 0.2); s.lineTo(0.15, 0.45); s.lineTo(-0.15, 0.45); s.lineTo(-0.18, 0.2); s.quadraticCurveTo(-0.2, -0.3, 0, -0.5);
    const hull = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); hull.rotateX(Math.PI / 2); hull.translate(0, 0.12, 0);
    add(g, hull, wood(rnd, 0x7a5534), 0, 0, 0);
    for (const z of [-0.1, 0.2]) add(g, new THREE.BoxGeometry(0.3, 0.02, 0.07), wood(rnd, 0x9a7246), 0, 0.12, z);
    add(g, new THREE.BoxGeometry(0.02, 0.02, 0.6), wood(rnd, 0x9a7246), 0.12, 0.13, 0.05, 0.3);
  } },
  bridge: { group: "Props", name: "Wooden bridge", layer: "low", build(g, rnd) {
    for (let i = 0; i < 14; i++) add(g, new THREE.BoxGeometry(0.5, 0.03, 0.13), wood(rnd, 0x8a6038 + Math.floor(rnd() * 3) * 0x050302), 0, 0.08, -0.9 + i * 0.14, (rnd() - 0.5) * 0.05);
    for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(0.04, 0.04, 2.0), wood(rnd, 0x6e4a2a), s * 0.25, 0.25, 0); for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(0.04, 0.22, 0.04), wood(rnd, 0x5e3e22), s * 0.25, 0.14, -0.9 + i * 0.45); }
  } },
  fence: { group: "Fences and walls", name: "Wooden fence", layer: "low", line: 0.8, build(g, rnd) {
    for (const x of [-0.4, 0.4]) add(g, new THREE.BoxGeometry(0.05, 0.3, 0.05), wood(rnd, 0x6e4a2a), x, 0.15, 0);
    for (const y of [0.11, 0.23]) add(g, new THREE.BoxGeometry(0.82, 0.035, 0.025), wood(rnd, 0x8a6038), 0, y, 0, (rnd() - 0.5) * 0.04);
  } },
  picket: { group: "Fences and walls", name: "Picket fence", layer: "low", line: 0.8, build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.82, 0.03, 0.02), wood(rnd, 0xd8ccb0), 0, 0.14, -0.015);
    for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.045, 0.26, 0.02), wood(rnd, 0xe8dcc0), -0.38 + i * 0.095, 0.13, 0);
  } },
  lowwall: { group: "Fences and walls", name: "Low stone wall", layer: "low", line: 1, build(g, rnd) {
    add(g, new THREE.BoxGeometry(1.0, 0.3, 0.18), stoneM(rnd), 0, 0.15, 0);
    for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.17, 0.05, 0.2), material(0x8c877e, null, rnd), -0.42 + i * 0.168, 0.32, 0, (rnd() - 0.5) * 0.1);
  } },
  wall: { group: "Fences and walls", name: "Stone wall (5 ft)", layer: "high", line: 0.5, build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.5, 0.9, 0.2), stoneM(rnd, 0x8a857c), 0, 0.45, 0);
  } },
  woodwall: { group: "Fences and walls", name: "Wooden wall (5 ft)", layer: "high", line: 0.5, build(g, rnd) {
    add(g, new THREE.BoxGeometry(0.5, 0.9, 0.16), wood(rnd, 0x7a5534), 0, 0.45, 0);
  } },
  door: { group: "Fences and walls", name: "Door (5 ft)", layer: "high", line: 0.5, build(g, rnd) {
    for (const x of [-0.22, 0.22]) add(g, new THREE.BoxGeometry(0.06, 0.9, 0.2), stoneM(rnd, 0x8a857c), x, 0.45, 0);
    add(g, new THREE.BoxGeometry(0.36, 0.7, 0.05), wood(rnd, 0x6a4626), 0, 0.35, 0);
  } },
  hedge: { group: "Fences and walls", name: "Hedge", layer: "low", line: 1, build(g, rnd) {
    for (let i = 0; i < 5; i++) add(g, blob(0.17, rnd, 1.1), material(0x4f7d34, "leaves", rnd), -0.4 + i * 0.2, 0.2, (rnd() - 0.5) * 0.04);
  } },
};
for (const [k, v] of Object.entries(PROPS)) OBJECTS[k] = v;
// Map sizes for the earlier objects (1 unit = 10 ft): shrink those built too big for a 5 ft grid.
Object.assign(OBJECTS.well, { scale: 0.55, layer: "low" });
Object.assign(OBJECTS.tent, { scale: 0.7, layer: "high" });
Object.assign(OBJECTS.bush, { scale: 0.6, layer: "low" });
Object.assign(OBJECTS.rock, { scale: 0.6, layer: "low" });
OBJECTS.gravestone2 = { ...OBJECTS.gravestone, name: "Grave with cross", build: (g, rnd) => PROPS.gravestone.build(g, rnd, { cross: true }) };

// ---------- sprites for the map builder ----------
// Straight from above, painted style, at a fixed scale (PPU pixels per unit, 1 unit = 10 ft), turned `rot` degrees
// clockwise; the shadow is drawn for that turn (the sun never moves). Returns the picture and where the object's
// centre is in it, so the builder can place it exactly.
const PPU = 140;
window.renderSprite = async function ({ object, variant = {}, seed = 1, rot = 0 }) {
  style = STYLES.painted;
  const rnd = rng(seed);
  const scene = new THREE.Scene();
  const g = new THREE.Group(); scene.add(g);
  await OBJECTS[object].build(g, rnd, { ...variant, view: "top" });
  g.scale.setScalar(OBJECTS[object].scale ?? 1);
  g.rotation.y = (-rot * Math.PI) / 180;
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a48, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-7, 6, 3); scene.add(sun);
  const sh = new THREE.DirectionalLight(0xffffff, 0.05); sh.position.set(-1.6, 10, 1.3); sh.castShadow = true;
  sh.shadow.mapSize.set(2048, 2048); Object.assign(sh.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sh.shadow.radius = 4; scene.add(sh);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g);
  const L = sh.position.clone().normalize();
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const x of [box.min.x, box.max.x]) for (const y of [0, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    for (const p of [new THREE.Vector3(x, y, z), new THREE.Vector3(x, y, z).addScaledVector(L, -y / L.y)]) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  }
  const pad = 0.04; minX -= pad; maxX += pad; minZ -= pad; maxZ += pad;
  const W = Math.max(8, Math.ceil((maxX - minX) * PPU)), H = Math.max(8, Math.ceil((maxZ - minZ) * PPU));
  const cam = new THREE.OrthographicCamera(minX, minX + W / PPU, -minZ, -minZ - H / PPU, 0.1, 100);
  cam.position.set(0, 30, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  // With the camera at x = 0, z = 0 looking down, its frustum is in camera space: x = world x, y = -world z.
  renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0); renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL("image/webp", 0.9);
  scene.traverse((o) => o.geometry?.dispose?.());
  return { url, w: W, h: H, ax: +(-minX * PPU).toFixed(1), ay: +(-minZ * PPU).toFixed(1) };
};

// ---------- scene, camera, render ----------
// The object's outer outline: everything clearly solid (not the faint shadow) grown by `px`, drawn behind it.
function traceOutline(src, color, px) {
  const c = document.createElement("canvas"); c.width = c.height = SIZE; const g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const solid = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) solid[i] = d[i * 4 + 3] > 200 ? 1 : 0;
  const col = new THREE.Color(color), out = g.createImageData(SIZE, SIZE), o = out.data;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    let hit = 0;
    for (let dy = -px; dy <= px && !hit; dy++) for (let dx = -px; dx <= px; dx++) {
      if (dx * dx + dy * dy > px * px) continue;
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < SIZE && yy < SIZE && solid[yy * SIZE + xx]) { hit = 1; break; }
    }
    if (hit) { const i = (y * SIZE + x) * 4; o[i] = col.r * 255; o[i + 1] = col.g * 255; o[i + 2] = col.b * 255; o[i + 3] = 255; }
  }
  const c2 = document.createElement("canvas"); c2.width = c2.height = SIZE; const g2 = c2.getContext("2d");
  g2.drawImage(src, 0, 0);                       // shadow and object
  const c3 = document.createElement("canvas"); c3.width = c3.height = SIZE; c3.getContext("2d").putImageData(out, 0, 0);
  g2.drawImage(c3, 0, 0);                        // outline over the shadow
  g2.drawImage(src, 0, 0);                       // object over its outline (its shadow too, faint: fine)
  return c2.toDataURL("image/png");
}

window.renderIcon = async function ({ object, variant = {}, seed = 1, styleName = "painted", view = "top" }) {
  style = STYLES[styleName];
  const rnd = rng(seed);
  const scene = new THREE.Scene();
  const g = new THREE.Group(); scene.add(g);
  await OBJECTS[object].build(g, rnd, { ...variant, view });
  g.rotation.y = view === "top" ? (rnd() - 0.5) * 0.3 : 0;
  const real = !!style.real, RS = real ? SIZE * 2 : SIZE; // realistic: drawn at twice the size, then shrunk (smoother)
  renderer.setSize(RS, RS);
  renderer.toneMapping = real ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.add(real ? new THREE.HemisphereLight(0xdfeaff, 0x7a6a50, 1.1) : style.model ? new THREE.HemisphereLight(0xffffff, 0xbcb09c, 2.0) : new THREE.HemisphereLight(0xfff4e0, 0x6a5a48, styleName === "flat" ? 1.1 : 0.9));
  const sun = new THREE.DirectionalLight(style.model ? 0xfff4e4 : 0xffffff, style.model ? 1.8 : styleName === "toon" || styleName === "ink" ? 1.6 : 2.2);
  // The sun shades the sides (low, from the left so roof slopes differ); a second, high light only casts the
  // shadow, so shadows stay short and the object fills the picture.
  if (view === "top" || view === "steep") sun.position.set(-7, 6, 3); else sun.position.set(-4, 8, 5);
  scene.add(sun);
  const shadowLight = real ? sun : new THREE.DirectionalLight(0xffffff, 0.05);
  if (real) { sun.color.set(0xfff0d8); sun.intensity = 3.2; if (view === "top") sun.position.set(-5, 12, 3); else sun.position.set(-4, 9, 5); shadowLight.shadow.bias = -0.0004; }
  else shadowLight.position.set(-2.5, 10, 2);
  shadowLight.castShadow = true; shadowLight.shadow.mapSize.set(2048, 2048);
  Object.assign(shadowLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); shadowLight.shadow.radius = 5;
  scene.add(shadowLight);
  if (real) contactShade(scene, new THREE.Box3().setFromObject(g));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: real ? 0.42 : 0.32 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  if (view === "top") { cam.position.set(0, 30, 0); cam.up.set(0, 0, -1); }
  else if (view === "steep") { cam.position.set(0, 30 * Math.sin(1.05), 30 * Math.cos(1.05)); } // looking down at about 60°, from the front
  else { cam.position.set(14, 14 * 0.85, 14); }
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  // Fit the object (plus its shadow, a little) in the frame.
  const box = new THREE.Box3().setFromObject(g);
  const pts = [];
  const L = shadowLight.position.clone().normalize();
  for (const x of [box.min.x, box.max.x]) for (const y of [0, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const p = new THREE.Vector3(x, y, z);
    pts.push(p.clone().applyMatrix4(cam.matrixWorldInverse));
    // where this corner's shadow falls on the ground (shortened a little: the shadow fades out)
    pts.push(p.clone().addScaledVector(L, (-y / L.y) * 0.8).setY(0).applyMatrix4(cam.matrixWorldInverse));
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const half = Math.max(maxX - minX, maxY - minY) / 2 * (style.real ? 1.2 : 1.12), cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  Object.assign(cam, { left: cx - half, right: cx + half, top: cy + half, bottom: cy - half }); cam.updateProjectionMatrix();
  renderer.setClearColor(0x000000, 0);
  renderer.render(scene, cam);
  let url;
  if (style.outline) url = traceOutline(renderer.domElement, style.outlineColor, styleName === "toon" ? 3 : 2);
  else if (RS !== SIZE) { const c = document.createElement("canvas"); c.width = c.height = SIZE; const cg = c.getContext("2d"); cg.imageSmoothingQuality = "high"; cg.drawImage(renderer.domElement, 0, 0, SIZE, SIZE); url = c.toDataURL("image/png"); }
  else url = renderer.domElement.toDataURL("image/png");
  scene.traverse((o) => { o.geometry?.dispose?.(); });
  return url;
};
window.OBJECTS = Object.fromEntries(Object.entries(OBJECTS).map(([k, v]) => [k, { group: v.group, name: v.name, styles: v.styles, layer: v.layer, line: v.line }]));
window.ready = true;
