/**
 * The battle grid's rules (maps in sessions, docs/maps-in-sessions.md §2), from the Player's Handbook:
 * - p. 192 "Variant: Playing on a Grid": each square is 5 ft; entering a square costs 1 square of movement, diagonals
 *   too (the user, 2026-12-10: every square counts 5 ft, the DMG's 5/10 option isn't used); a square of difficult
 *   terrain costs 2; diagonal movement can't cross the corner of a wall or anything that fills its space; ranges count
 *   from a square next to one creature into the other's space, by the shortest route.
 * - p. 190: every foot in difficult terrain costs 1 extra foot, however many things make it difficult; the space of
 *   another creature, hostile or not, counts as difficult terrain.
 * - p. 191 "Size Categories": Tiny 2½ by 2½ ft, Small and Medium 5 by 5, Large 10 by 10, Huge 15 by 15,
 *   Gargantuan 20 by 20 or larger.
 * Squares are numbered row by row: i = y * w + x. A token stands at its top-left square.
 */

import { fitsBetween, stepOpen, type Edges } from "./edges";

export const SQUARE_FT = 5;

export type Size = "Tiny" | "Small" | "Medium" | "Large" | "Huge" | "Gargantuan";
export const SIZES: Size[] = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];

/** Squares on a side a creature's space covers (PHB p. 191). Tiny fills a quarter of one square: 1 here, drawn smaller. */
export function sizeSquares(size: string | undefined): number {
  switch (size) {
    case "Large": return 2;
    case "Huge": return 3;
    case "Gargantuan": return 4;
    default: return 1;
  }
}
/** How big a token is drawn, in squares (Tiny: half a square on a side). */
export function sizeDrawn(size: string | undefined): number {
  return size === "Tiny" ? 0.5 : sizeSquares(size);
}

/** One bit per square: whether it is difficult, blocking or hidden by the fog. */
export type Bits = Uint8Array;
export const newBits = (w: number, h: number): Bits => new Uint8Array(Math.ceil((w * h) / 8));
export const getBit = (b: Bits, i: number): boolean => ((b[i >> 3] ?? 0) & (1 << (i & 7))) !== 0;
export function setBit(b: Bits, i: number, on: boolean): void {
  if (i < 0 || i >> 3 >= b.length) return;
  if (on) b[i >> 3] |= 1 << (i & 7);
  else b[i >> 3] &= ~(1 << (i & 7));
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Bits as text for the database (base64). A 600 × 600 map: 45,000 bytes → 60,000 characters. */
export function packBits(b: Bits): string {
  let s = "";
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "=");
  }
  return s;
}
/** Text from packBits back to bits for a w × h grid; anything missing or broken reads as all off. */
export function unpackBits(s: string | null | undefined, w: number, h: number): Bits {
  const out = newBits(w, h);
  if (!s) return out;
  const clean = s.replace(/=+$/, "");
  let o = 0;
  for (let i = 0; i < clean.length && o < out.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => B64.indexOf(clean[i + k] ?? "A"));
    if (v.some((x) => x < 0)) return newBits(w, h);
    const n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    out[o++] = (n >> 16) & 255;
    if (o < out.length && i + 2 < clean.length) out[o++] = (n >> 8) & 255;
    if (o < out.length && i + 3 < clean.length) out[o++] = n & 255;
  }
  return out;
}

export type Grid = {
  w: number;
  h: number;
  /** Squares that cost double to enter (the DM marks them). */
  difficult?: Bits;
  /** Squares nobody can enter, whose corners diagonals can't cut (the DM marks them). */
  blocked?: Bits;
  /** Thin walls between squares (the Workshop map's walls, edges.ts): no step crosses one. */
  edges?: Edges;
};
export type Square = { x: number; y: number };

/** Movement over the grid for a creature `n` squares on a side; `others` = squares other creatures fill (difficult). */
export type MoveOpts = { n?: number; others?: Set<number> };

function footprint(g: Grid, x: number, y: number, n: number): { ok: boolean; hard: boolean } {
  if (x < 0 || y < 0 || x + n > g.w || y + n > g.h) return { ok: false, hard: false };
  if (!fitsBetween(g.edges, x, y, n)) return { ok: false, hard: false };
  let hard = false;
  for (let dy = 0; dy < n; dy++)
    for (let dx = 0; dx < n; dx++) {
      const i = (y + dy) * g.w + x + dx;
      if (g.blocked && getBit(g.blocked, i)) return { ok: false, hard: false };
      if ((g.difficult && getBit(g.difficult, i))) hard = true;
    }
  return { ok: true, hard };
}

/** Whether another creature fills any of the squares a step newly enters (its space counts as difficult). */
function crowded(g: Grid, x: number, y: number, n: number, others: Set<number> | undefined): boolean {
  if (!others?.size) return false;
  for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) if (others.has((y + dy) * g.w + x + dx)) return true;
  return false;
}

export type Route = { squares: number; feet: number; path: Square[] };

/**
 * The cheapest way from one square to another: what moving there costs in squares and feet, and the squares crossed.
 * null when it can't be reached. `limit` (squares) stops the search early, for long maps.
 */
export function route(g: Grid, from: Square, to: Square, opts: MoveOpts = {}, limit = Infinity): Route | null {
  const n = opts.n ?? 1;
  if (from.x === to.x && from.y === to.y) return { squares: 0, feet: 0, path: [from] };
  if (!footprint(g, to.x, to.y, n).ok) return null;
  const N = g.w * g.h;
  const cost = new Int32Array(N).fill(-1);
  const start = from.y * g.w + from.x;
  const goal = to.y * g.w + to.x;
  // costs are 1 or 2 per step, so a queue of buckets by cost is enough
  const buckets: number[][] = [[start]];
  cost[start] = 0;
  const free = (x: number, y: number) => footprint(g, x, y, n).ok;
  for (let c = 0; c < buckets.length && c <= limit; c++) {
    const list = buckets[c];
    if (!list) continue;
    for (const i of list) {
      if (cost[i] !== c) continue;
      if (i === goal) return { squares: c, feet: c * SQUARE_FT, path: straightest(g, n, opts.others, cost, from, to) };
      const x = i % g.w, y = Math.floor(i / g.w);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          const f = footprint(g, nx, ny, n);
          if (!f.ok) continue;
          // Corners: a diagonal step needs both straight steps beside it open
          if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
          if (!stepOpen(g.edges, x, y, dx, dy, n)) continue;
          const step = f.hard || crowded(g, nx, ny, n, opts.others) ? 2 : 1;
          const j = ny * g.w + nx, nc = c + step;
          if (nc > limit) continue;
          if (cost[j] === -1 || nc < cost[j]) {
            cost[j] = nc;
            (buckets[nc] ??= []).push(j);
          }
        }
    }
  }
  return null;
}

/**
 * Of all the cheapest routes, the one that keeps closest to the straight line (so the route shown doesn't wander when
 * several cost the same). Walks back from the goal: each step goes to a square whose cost plus the step's equals the
 * current square's. Costs below the goal's are final when the goal is reached (squares are taken cheapest first).
 */
function straightest(g: Grid, n: number, others: Set<number> | undefined, cost: Int32Array, from: Square, to: Square): Square[] {
  const lx = to.x - from.x, ly = to.y - from.y, len = Math.hypot(lx, ly) || 1;
  const off = (x: number, y: number) => Math.abs((x - from.x) * ly - (y - from.y) * lx) / len;
  const free = (x: number, y: number) => footprint(g, x, y, n).ok;
  const path: Square[] = [{ ...to }];
  let x = to.x, y = to.y;
  while (x !== from.x || y !== from.y) {
    const f = footprint(g, x, y, n);
    const step = f.hard || crowded(g, x, y, n, others) ? 2 : 1;
    let best: Square | null = null, bestOff = Infinity;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const px = x - dx, py = y - dy;
        if (px < 0 || py < 0 || px >= g.w || py >= g.h) continue;
        const k = py * g.w + px;
        if (cost[k] === -1 || cost[k] + step !== cost[y * g.w + x]) continue;
        if (dx && dy && (!free(px + dx, py) || !free(px, py + dy))) continue;
        if (!stepOpen(g.edges, px, py, dx, dy, n)) continue;
        const o = off(px, py) + (dx && dy ? 0.001 : 0); // a tie: the straight step
        if (o < bestOff) (bestOff = o), (best = { x: px, y: py });
      }
    if (!best) break; // can't happen: the goal was reached this way
    x = best.x;
    y = best.y;
    path.push(best);
  }
  return path.reverse();
}

/** Range between two creatures (PHB p. 192): squares from one's space to the other's, in feet. */
export function rangeFeet(a: Square & { n?: number }, b: Square & { n?: number }): number {
  const an = a.n ?? 1, bn = b.n ?? 1;
  const dx = Math.max(0, b.x - (a.x + an - 1), a.x - (b.x + bn - 1));
  const dy = Math.max(0, b.y - (a.y + an - 1), a.y - (b.y + bn - 1));
  return Math.max(dx, dy) * SQUARE_FT;
}

/** A straight ruler from one square to another, every square 5 ft (diagonals too). */
export const rulerFeet = (a: Square, b: Square): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * SQUARE_FT;

/** The squares a token fills, as indexes (for `others`). */
export function filled(g: Grid, at: Square, n: number): number[] {
  const out: number[] = [];
  for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) if (at.x + dx < g.w && at.y + dy < g.h) out.push((at.y + dy) * g.w + at.x + dx);
  return out;
}

/**
 * Areas the DM marks on the board (a spell's cloud, a wall of fire, a trap: the DM decides what they mean), in squares.
 * rect: whole squares from (x, y), w × h. circle: centred on a grid corner (x, y), radius r squares (5 ft each).
 * line: from one square's middle to another's, 5 ft wide.
 */
export type AreaGeom =
  | { kind: "rect"; x: number; y: number; w: number; h: number }
  | { kind: "circle"; x: number; y: number; r: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  // PHB "Areas of Effect": a cone's width at a point equals that point's distance from its origin. From (x, y) towards
  // (x2, y2), as long as that distance (whole squares).
  | { kind: "cone"; x: number; y: number; x2: number; y2: number };

/** The squares an area covers: a square counts when its middle is inside (for difficult terrain). */
export function areaSquares(a: AreaGeom, w: number, h: number): number[] {
  const out: number[] = [];
  const inside = (x: number, y: number): boolean => {
    const cx = x + 0.5, cy = y + 0.5;
    if (a.kind === "rect") return x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h;
    if (a.kind === "circle") return (cx - a.x) ** 2 + (cy - a.y) ** 2 <= a.r * a.r;
    if (a.kind === "cone") {
      const L = Math.hypot(a.x2 - a.x, a.y2 - a.y);
      if (!L) return false;
      const ux = (a.x2 - a.x) / L, uy = (a.y2 - a.y) / L, t = (cx - a.x) * ux + (cy - a.y) * uy;
      return t > 0 && t <= L + 1e-9 && Math.abs((cx - a.x) * -uy + (cy - a.y) * ux) <= t / 2 + 1e-9;
    }
    const dx = a.x2 - a.x1, dy = a.y2 - a.y1, len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((cx - a.x1) * dx + (cy - a.y1) * dy) / len2)) : 0;
    return Math.hypot(cx - (a.x1 + t * dx), cy - (a.y1 + t * dy)) <= 0.5;
  };
  const [x0, y0, x1, y1] =
    a.kind === "rect" ? [a.x, a.y, a.x + a.w, a.y + a.h] : a.kind === "cone" ? (() => { const L = Math.hypot(a.x2 - a.x, a.y2 - a.y); return [a.x - L, a.y - L, a.x + L, a.y + L]; })() : a.kind === "circle" ? [a.x - a.r, a.y - a.r, a.x + a.r, a.y + a.r] : [Math.min(a.x1, a.x2) - 1, Math.min(a.y1, a.y2) - 1, Math.max(a.x1, a.x2) + 1, Math.max(a.y1, a.y2) + 1];
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y1)); y++)
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x1)); x++) if (inside(x, y)) out.push(y * w + x);
  return out;
}

/** Move an area by whole squares. */
export function shiftArea(a: AreaGeom, dx: number, dy: number): AreaGeom {
  if (a.kind === "line") return { ...a, x1: a.x1 + dx, y1: a.y1 + dy, x2: a.x2 + dx, y2: a.y2 + dy };
  if (a.kind === "cone") return { ...a, x: a.x + dx, y: a.y + dy, x2: a.x2 + dx, y2: a.y2 + dy };
  return { ...a, x: a.x + dx, y: a.y + dy };
}

/** How big an area is, in feet, for its label ("20 ft radius", "15 × 10 ft", "60 ft line"). */
export function areaSize(a: AreaGeom): string {
  if (a.kind === "rect") return `${a.w * SQUARE_FT} × ${a.h * SQUARE_FT} ft`;
  if (a.kind === "circle") return `${a.r * SQUARE_FT} ft radius`;
  if (a.kind === "cone") return `${Math.round(Math.hypot(a.x2 - a.x, a.y2 - a.y)) * SQUARE_FT} ft cone`;
  return `${(Math.max(Math.abs(a.x2 - a.x1), Math.abs(a.y2 - a.y1)) + 1) * SQUARE_FT} ft line`;
}

/** Fog (1 = hidden from players): set a square brush of `size` squares centred on a square, or a rectangle. */
export function paintBits(b: Bits, w: number, h: number, at: Square, size: number, on: boolean): void {
  const r0 = Math.floor((size - 1) / 2);
  for (let y = at.y - r0; y < at.y - r0 + size; y++) for (let x = at.x - r0; x < at.x - r0 + size; x++) if (x >= 0 && y >= 0 && x < w && y < h) setBit(b, y * w + x, on);
}
export function fillBits(b: Bits, w: number, h: number, a: Square, c: Square, on: boolean): void {
  for (let y = Math.max(0, Math.min(a.y, c.y)); y <= Math.min(h - 1, Math.max(a.y, c.y)); y++)
    for (let x = Math.max(0, Math.min(a.x, c.x)); x <= Math.min(w - 1, Math.max(a.x, c.x)); x++) setBit(b, y * w + x, on);
}
/** Whether every square a token fills is under the fog (then players don't see it). */
export const allFogged = (b: Bits, w: number, at: Square, n: number): boolean => {
  for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) if (!getBit(b, (at.y + dy) * w + at.x + dx)) return false;
  return true;
};
