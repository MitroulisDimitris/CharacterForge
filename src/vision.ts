// Maps in sessions: what players can see (docs/maps-in-sessions.md, "Sight"). Walls are the map's blocking squares
// (they stop movement and sight). Light per map: bright, dim (you still see; PHB: dim light = lightly obscured) or dark,
// where only light sources and darkvision show anything. PHB light sources: candle 5 ft bright + 5 dim, torch 20 + 20,
// hooded lantern 30 + 30 (Equipment, Adventuring Gear). Darkvision: within its range you see in the dark as in dim light.
// Distances run centre to centre in a straight line. Worked out on each player's computer: like the fog, it hides
// things on screen, not from a determined player (the DM's "Hide from players" does that).
import { sightCrosses, type Edges } from "./edges";
import { getBit, newBits, setBit, sizeSquares, SQUARE_FT, type Bits, type Square } from "./grid";

export type Lighting = "bright" | "dim" | "dark";
export const LIGHTINGS: { id: Lighting; name: string }[] = [
  { id: "bright", name: "Bright" },
  { id: "dim", name: "Dim" },
  { id: "dark", name: "Dark" },
];
/** Light a token can carry: the bright radius in feet (dim light reaches as far again). */
export const LIGHTS: { ft: number; name: string }[] = [
  { ft: 0, name: "No light" },
  { ft: 5, name: "Candle" },
  { ft: 20, name: "Torch" },
  { ft: 30, name: "Lantern" },
];
export const DARKVISIONS = [0, 60, 120];

export interface Eye {
  at: Square;
  size?: string;
  /** Darkvision in feet. */
  sight?: number | null;
  /** The bright radius of the light it carries, in feet. */
  light?: number | null;
}

const centre = (e: Eye) => {
  const n = sizeSquares(e.size);
  return { x: e.at.x + n / 2, y: e.at.y + n / 2 };
};

/**
 * True when a straight line from point a to the middle of square (tx, ty) crosses no wall (the target square itself may
 * be one): no wall square on the way, and no thin wall (`edges`) between two squares it passes through.
 */
export function lineOfSight(w: number, h: number, walls: Bits, a: { x: number; y: number }, tx: number, ty: number, edges?: Edges): boolean {
  const bx = tx + 0.5, by = ty + 0.5, dx = bx - a.x, dy = by - a.y;
  const steps = Math.ceil(Math.hypot(dx, dy) * 4);
  // a point exactly on a grid line (a token's centre) belongs to the square the line is heading into
  let px = Math.floor(a.x + dx * 1e-6), py = Math.floor(a.y + dy * 1e-6);
  for (let i = 1; i <= steps; i++) {
    const x = Math.floor(a.x + (dx * i) / steps), y = Math.floor(a.y + (dy * i) / steps);
    if (edges && (x !== px || y !== py) && sightCrosses(edges, px, py, x, y)) return false;
    px = x;
    py = y;
    if (x === tx && y === ty) return true;
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    if (getBit(walls, y * w + x)) return false;
  }
  return true;
}

/**
 * The squares the viewers see (1 = seen): in line of sight of one of them and lit (bright or dim map, a light source
 * that itself reaches the square, or within that viewer's darkvision). `lights` are every token carrying light.
 */
export function seenSquares(w: number, h: number, walls: Bits, lighting: Lighting, viewers: Eye[], lights: Eye[], edges?: Edges): Bits {
  const out = newBits(w, h);
  const lit = lighting === "dark" ? newBits(w, h) : null;
  if (lit)
    for (const l of lights) {
      const r = ((l.light ?? 0) * 2) / SQUARE_FT;
      if (r <= 0) continue;
      const c = centre(l);
      for (let y = Math.max(0, Math.floor(c.y - r - 1)); y < Math.min(h, Math.ceil(c.y + r + 1)); y++)
        for (let x = Math.max(0, Math.floor(c.x - r - 1)); x < Math.min(w, Math.ceil(c.x + r + 1)); x++) {
          const i = y * w + x;
          if (getBit(lit, i) || Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) > r + 0.01) continue;
          if (lineOfSight(w, h, walls, c, x, y, edges)) setBit(lit, i, true);
        }
    }
  for (const v of viewers) {
    const c = centre(v), dv = (v.sight ?? 0) / SQUARE_FT;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (getBit(out, i)) continue;
        const near = Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y);
        if (lit && !getBit(lit, i) && near > dv + 0.01) continue;
        if (lineOfSight(w, h, walls, c, x, y, edges)) setBit(out, i, true);
      }
  }
  return out;
}

/** True when any square under a token of `n` squares at `at` is seen. */
export const anySeen = (seen: Bits, w: number, at: Square, n: number): boolean => {
  for (let y = at.y; y < at.y + n; y++) for (let x = at.x; x < at.x + n; x++) if (getBit(seen, y * w + x)) return true;
  return false;
};
