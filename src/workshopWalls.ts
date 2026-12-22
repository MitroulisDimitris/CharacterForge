// Maps in sessions: the Workshop map's walls as thin walls on the session board (edges.ts). A wall piece is a line
// piece: placed at its middle (x, y in feet), turned by `rot` degrees, as long as its `line` (1 = 10 ft) times its
// stretch (`sx`, from the line tool) or its scale `s` (as the builder draws it: drawItem in scripts/mapicons/builder.html).
// Doors, the portcullis, fences, hedges and low walls don't block (you open, see through or climb them).
import { addWallLine, newEdges, packEdges } from "./edges";

/** Wall pieces and their length (`line`, in 10 ft units, as in public/map-builder/assets.js). */
export const WALL_PIECES: Record<string, number> = { wall: 0.5, woodwall: 0.5, dwall: 0.5, cavewall: 1 };

export type WorkshopItem = { a: string; x: number; y: number; rot?: number; s?: number; sx?: number };

/** The map's walls, packed for `session_maps.walls` ("" when it has none). `w`, `h` in 5 ft squares. */
export function workshopWalls(items: WorkshopItem[] | undefined, w: number, h: number): string {
  const e = newEdges(w, h);
  for (const it of items ?? []) {
    const line = WALL_PIECES[it.a];
    if (!line || !Number.isFinite(it.x) || !Number.isFinite(it.y)) continue;
    const len = line * 10 * (it.sx && it.sx !== 1 ? it.sx : it.s ?? 1);
    const r = ((it.rot ?? 0) * Math.PI) / 180;
    const hx = (Math.cos(r) * len) / 2, hy = (Math.sin(r) * len) / 2;
    addWallLine(e, (it.x - hx) / 5, (it.y - hy) / 5, (it.x + hx) / 5, (it.y + hy) / 5);
  }
  return packEdges(e);
}
