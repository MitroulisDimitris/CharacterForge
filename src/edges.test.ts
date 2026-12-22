// Thin walls between squares (edges.ts) and the Workshop's wall pieces (workshopWalls.ts).
import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { addWallLine, hasEdges, newEdges, packEdges, setHz, setVt, stepOpen, unpackEdges, wallBetween } from "./edges";
import { route } from "./grid";
import { lineOfSight, seenSquares } from "./vision";
import { newBits, getBit } from "./grid";
import { WALL_PIECES, workshopWalls } from "./workshopWalls";

describe("thin walls", () => {
  it("pack and unpack keep every edge", () => {
    const e = newEdges(7, 5);
    setHz(e, 0, 0); setHz(e, 6, 5); setVt(e, 7, 4); setVt(e, 3, 2);
    const back = unpackEdges(packEdges(e), 7, 5);
    expect([wallBetween(back, 0, 0, 0, -1), wallBetween(back, 6, 4, 0, 1), wallBetween(back, 6, 4, 1, 0), wallBetween(back, 2, 2, 1, 0), wallBetween(back, 3, 3, 1, 0)]).toEqual([true, true, true, true, false]);
    expect(packEdges(newEdges(3, 3))).toBe("");
    expect(hasEdges(unpackEdges("", 3, 3))).toBe(false);
  });
  it("a wall line between corners: straight, and a staircase on a slant", () => {
    const e = newEdges(6, 6);
    addWallLine(e, 1, 2, 4, 2); // along y = 2, x 1..4
    expect([1, 2, 3].every((x) => wallBetween(e, x, 1, 0, 1))).toBe(true);
    expect(wallBetween(e, 0, 1, 0, 1) || wallBetween(e, 4, 1, 0, 1)).toBe(false);
    const d = newEdges(6, 6);
    addWallLine(d, 0, 0, 2, 2);
    expect(stepOpen(d, 0, 0, 1, 1)).toBe(false);
  });
  it("moves: a wall stops a step across it, not one along it; a 5 ft corridor stays open", () => {
    const e = newEdges(5, 3);
    // a corridor along row 1, walls above and below it from x 0 to 5
    addWallLine(e, 0, 1, 5, 1);
    addWallLine(e, 0, 2, 5, 2);
    const g = { w: 5, h: 3, edges: e };
    expect(route(g, { x: 0, y: 1 }, { x: 4, y: 1 })?.squares).toBe(4);
    expect(route(g, { x: 0, y: 0 }, { x: 0, y: 1 })).toBeNull();
    expect(stepOpen(e, 2, 1, 0, 1)).toBe(false);
    expect(stepOpen(e, 2, 1, 1, 1)).toBe(false);
    // a Large creature (2×2) can't fit
    expect(route({ w: 5, h: 3, edges: e }, { x: 0, y: 1 }, { x: 3, y: 1 }, { n: 2 })).toBeNull();
  });
  it("a door gap: the way round goes through it", () => {
    const e = newEdges(5, 5);
    addWallLine(e, 0, 2, 2, 2);
    addWallLine(e, 3, 2, 5, 2); // a gap at x 2..3
    const r = route({ w: 5, h: 5, edges: e }, { x: 0, y: 0 }, { x: 0, y: 4 });
    expect(r?.path.some((p) => p.x === 2 && (p.y === 1 || p.y === 2))).toBe(true);
    expect(r!.squares).toBeGreaterThan(4);
  });
  it("sight: a wall hides what's behind it; a wall ending at a corner doesn't", () => {
    const e = newEdges(5, 5);
    addWallLine(e, 2, 0, 2, 5); // a vertical wall along x = 2
    const none = newBits(5, 5);
    expect(lineOfSight(5, 5, none, { x: 0.5, y: 2.5 }, 4, 2, e)).toBe(false);
    expect(lineOfSight(5, 5, none, { x: 0.5, y: 2.5 }, 1, 4, e)).toBe(true);
    const seen = seenSquares(5, 5, none, "bright", [{ at: { x: 0, y: 2 } }], [], e);
    expect(getBit(seen, 2 * 5 + 1)).toBe(true);
    expect(getBit(seen, 2 * 5 + 3)).toBe(false);
    const stub = newEdges(5, 5);
    addWallLine(stub, 2, 0, 2, 2); // ends at the corner (2, 2)
    expect(lineOfSight(5, 5, none, { x: 1.5, y: 2.5 }, 3, 1, stub)).toBe(true);
  });
});

describe("the Workshop's walls", () => {
  it("wall pieces become edges; a 5 ft wall on a grid line is one edge", () => {
    // as in the Chrome QA tavern: a stone wall centred on x 12.5, y 10, along x
    const e = unpackEdges(workshopWalls([{ a: "wall", x: 12.5, y: 10, rot: 0, s: 1 }], 6, 6), 6, 6);
    expect(wallBetween(e, 2, 1, 0, 1)).toBe(true);
    expect(wallBetween(e, 1, 1, 0, 1) || wallBetween(e, 3, 1, 0, 1)).toBe(false);
    // turned 90°: along y, on x = 15
    const v = unpackEdges(workshopWalls([{ a: "dwall", x: 15, y: 7.5, rot: 90 }], 6, 6), 6, 6);
    expect(wallBetween(v, 2, 1, 1, 0)).toBe(true);
    // a stretched cave wall: 10 ft × 2 = 20 ft
    const c = unpackEdges(workshopWalls([{ a: "cavewall", x: 10, y: 5, rot: 0, sx: 2 }], 6, 6), 6, 6);
    expect([0, 1, 2, 3].map((x) => wallBetween(c, x, 0, 0, 1))).toEqual([true, true, true, true]);
    // doors and fences don't block
    expect(workshopWalls([{ a: "door", x: 12.5, y: 10, rot: 0 }, { a: "fence", x: 12.5, y: 10, rot: 0 }], 6, 6)).toBe("");
  });
  it("the wall pieces' lengths match the builder's catalogue", () => {
    const src = readFileSync("public/map-builder/assets.js", "utf8");
    const assets = JSON.parse(src.slice(src.indexOf("["), src.lastIndexOf("]") + 1)) as { id: string; line: number | null }[];
    for (const [id, line] of Object.entries(WALL_PIECES)) expect([id, assets.find((a) => a.id === id)?.line]).toEqual([id, line]);
  });
});
