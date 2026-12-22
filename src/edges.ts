// Maps in sessions: thin walls between squares (Chrome QA 2026-12-10: the Workshop's walls didn't reach the session map).
// The Workshop draws walls along the grid lines, between squares, so they are kept as edges, not as blocked squares: a
// wall stops a move across its edge and a line of sight through it, and a 5 ft corridor between two walls stays open.
// Stored packed in `session_maps.walls` (migration 20261211_board_walls.sql), made from the Workshop map's wall pieces
// by `workshopWalls.ts` each time the map is added or updated. The DM's painted walls (`blocked` squares) are apart.
import { getBit, newBits, packBits, setBit, unpackBits, type Bits } from "./grid";

/**
 * Edges of a w × h grid. `h`: the horizontal edges, (h + 1) rows of w, edge (x, y) is the top side of square (x, y).
 * `v`: the vertical edges, h rows of (w + 1), edge (x, y) is the left side of square (x, y).
 */
export type Edges = { w: number; h: number; hz: Bits; vt: Bits };

export const newEdges = (w: number, h: number): Edges => ({ w, h, hz: newBits(w, h + 1), vt: newBits(w + 1, h) });

const hzAt = (e: Edges, x: number, y: number) => x >= 0 && x < e.w && y >= 0 && y <= e.h && getBit(e.hz, y * e.w + x);
const vtAt = (e: Edges, x: number, y: number) => x >= 0 && x <= e.w && y >= 0 && y < e.h && getBit(e.vt, y * (e.w + 1) + x);

export function setHz(e: Edges, x: number, y: number, on = true) {
  if (x >= 0 && x < e.w && y >= 0 && y <= e.h) setBit(e.hz, y * e.w + x, on);
}
export function setVt(e: Edges, x: number, y: number, on = true) {
  if (x >= 0 && x <= e.w && y >= 0 && y < e.h) setBit(e.vt, y * (e.w + 1) + x, on);
}

export const hasEdges = (e: Edges | null | undefined) => !!e && (e.hz.some((b) => b !== 0) || e.vt.some((b) => b !== 0));

/** One string: the horizontal edges' bits, then the vertical ones'. */
export function packEdges(e: Edges): string {
  if (!hasEdges(e)) return "";
  const all = newBits(e.w * (e.h + 1) + (e.w + 1) * e.h, 1);
  const nh = e.w * (e.h + 1);
  for (let i = 0; i < nh; i++) if (getBit(e.hz, i)) setBit(all, i, true);
  for (let i = 0; i < (e.w + 1) * e.h; i++) if (getBit(e.vt, i)) setBit(all, nh + i, true);
  return packBits(all);
}

export function unpackEdges(s: string | null | undefined, w: number, h: number): Edges {
  const e = newEdges(w, h);
  if (!s) return e;
  const nh = w * (h + 1), n = nh + (w + 1) * h;
  const all = unpackBits(s, n, 1);
  for (let i = 0; i < nh; i++) if (getBit(all, i)) setBit(e.hz, i, true);
  for (let i = 0; i < (w + 1) * h; i++) if (getBit(all, nh + i)) setBit(e.vt, i, true);
  return e;
}

/** A wall between two squares side by side (dx, dy one of ±1, 0). */
export function wallBetween(e: Edges, x: number, y: number, dx: number, dy: number): boolean {
  if (dx === 1) return vtAt(e, x + 1, y);
  if (dx === -1) return vtAt(e, x, y);
  if (dy === 1) return hzAt(e, x, y + 1);
  if (dy === -1) return hzAt(e, x, y);
  return false;
}

/**
 * Whether a creature `n` squares on a side at (x, y) can step by (dx, dy) without crossing a wall. A diagonal step
 * needs both straight ways round the corner open (as walls of squares already do: no cutting a wall's corner).
 */
export function stepOpen(e: Edges | undefined, x: number, y: number, dx: number, dy: number, n = 1): boolean {
  if (!e) return true;
  if (dx && dy) return stepOpen(e, x, y, dx, 0, n) && stepOpen(e, x + dx, y, 0, dy, n) && stepOpen(e, x, y, 0, dy, n) && stepOpen(e, x, y + dy, dx, 0, n);
  for (let k = 0; k < n; k++) {
    if (dx === 1 && vtAt(e, x + n, y + k)) return false;
    if (dx === -1 && vtAt(e, x, y + k)) return false;
    if (dy === 1 && hzAt(e, x + k, y + n)) return false;
    if (dy === -1 && hzAt(e, x + k, y)) return false;
  }
  return true;
}

/** Whether a creature `n` squares on a side fits at (x, y): no wall runs through its space. */
export function fitsBetween(e: Edges | undefined, x: number, y: number, n: number): boolean {
  if (!e || n < 2) return true;
  for (let k = 0; k < n; k++)
    for (let j = 1; j < n; j++) if (hzAt(e, x + k, y + j) || vtAt(e, x + j, y + k)) return false;
  return true;
}

/**
 * Whether a line of sight passing from square (x0, y0) into the next square (x1, y1) crosses a wall. Crossing at a
 * corner (both change) is blocked only when both ways round it are: a wall that ends at the corner doesn't hide.
 */
export function sightCrosses(e: Edges, x0: number, y0: number, x1: number, y1: number): boolean {
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  if (!dx && !dy) return false;
  if (!dx || !dy) return wallBetween(e, x0, y0, dx, dy);
  const viaX = wallBetween(e, x0, y0, dx, 0) || wallBetween(e, x0 + dx, y0, 0, dy);
  const viaY = wallBetween(e, x0, y0, 0, dy) || wallBetween(e, x0, y0 + dy, dx, 0);
  return viaX && viaY;
}

/** Marks the edges along a line between two grid corners (in squares): a straight run, or a staircase for a slant. */
export function addWallLine(e: Edges, ax: number, ay: number, bx: number, by: number): void {
  let x = Math.round(ax), y = Math.round(ay);
  const tx = Math.round(bx), ty = Math.round(by);
  const sx = Math.sign(tx - x), sy = Math.sign(ty - y);
  const lx = tx - x, ly = ty - y;
  // walk corner to corner, always taking the step that stays closest to the straight line
  while (x !== tx || y !== ty) {
    const offX = Math.abs((x + sx - Math.round(ax)) * ly - (y - Math.round(ay)) * lx);
    const offY = Math.abs((x - Math.round(ax)) * ly - (y + sy - Math.round(ay)) * lx);
    if (x !== tx && (y === ty || offX <= offY)) {
      setHz(e, Math.min(x, x + sx), y);
      x += sx;
    } else {
      setVt(e, x, Math.min(y, y + sy));
      y += sy;
    }
  }
}
