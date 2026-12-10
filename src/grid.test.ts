import { describe, expect, it } from "vitest";
import { allFogged, areaSize, areaSquares, fillBits, filled, paintBits, getBit, newBits, packBits, rangeFeet, route, rulerFeet, setBit, shiftArea, sizeDrawn, sizeSquares, unpackBits, type Grid } from "./grid";

const grid = (w: number, h: number, marks: { difficult?: [number, number][]; blocked?: [number, number][] } = {}): Grid => {
  const g: Grid = { w, h, difficult: newBits(w, h), blocked: newBits(w, h) };
  for (const [x, y] of marks.difficult ?? []) setBit(g.difficult!, y * w + x, true);
  for (const [x, y] of marks.blocked ?? []) setBit(g.blocked!, y * w + x, true);
  return g;
};

describe("grid rules (PHB p. 190–192)", () => {
  it("every square is 5 ft, diagonals too", () => {
    const g = grid(10, 10);
    expect(route(g, { x: 0, y: 0 }, { x: 5, y: 0 })!.feet).toBe(25);
    expect(route(g, { x: 0, y: 0 }, { x: 5, y: 5 })!.feet).toBe(25);
    expect(route(g, { x: 0, y: 0 }, { x: 5, y: 3 })!.feet).toBe(25);
    expect(route(g, { x: 2, y: 2 }, { x: 2, y: 2 })!.feet).toBe(0);
    expect(rulerFeet({ x: 0, y: 0 }, { x: 4, y: 7 })).toBe(35);
  });

  it("a difficult square costs 2 squares to enter, and the cheapest way round is taken", () => {
    // a 1-wide corridor of difficult terrain: the only way through costs double
    const g = grid(3, 1, { difficult: [[1, 0]] });
    expect(route(g, { x: 0, y: 0 }, { x: 2, y: 0 })!.feet).toBe(15);
    // in the open, stepping round the difficult square is as cheap as the straight line
    const open = grid(5, 5, { difficult: [[1, 2], [2, 2], [3, 2]] });
    expect(route(open, { x: 2, y: 1 }, { x: 2, y: 3 })!.feet).toBe(15); // straight through costs 2 + 1; round the row would cost 4
    // ending on a difficult square still costs its 2
    expect(route(grid(3, 1, { difficult: [[2, 0]] }), { x: 0, y: 0 }, { x: 2, y: 0 })!.feet).toBe(15);
  });

  it("of the cheapest routes, the one shown keeps to the straight line", () => {
    // a difficult strip down the middle: every way across costs the same, the route goes straight through
    const g = grid(11, 5, { difficult: [0, 1, 2, 3, 4].map((y) => [5, y] as [number, number]) });
    const r = route(g, { x: 2, y: 2 }, { x: 8, y: 2 })!;
    expect(r.feet).toBe(35);
    expect(r.path.every((p) => p.y === 2)).toBe(true);
    expect(r.path).toHaveLength(7);
  });

  it("another creature's space counts as difficult terrain", () => {
    const g = grid(3, 1);
    expect(route(g, { x: 0, y: 0 }, { x: 2, y: 0 }, { others: new Set([1]) })!.feet).toBe(15);
  });

  it("blocked squares can't be entered, and diagonals can't cut their corners", () => {
    const g = grid(3, 3, { blocked: [[1, 0]] });
    expect(route(g, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeNull();
    // (0,0) → (1,1) would cut the corner of the blocked (1,0): go down, then right
    const r = route(g, { x: 0, y: 0 }, { x: 1, y: 1 })!;
    expect(r.feet).toBe(10);
    expect(r.path).toEqual([{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]);
    // walled off entirely
    expect(route(grid(3, 3, { blocked: [[1, 0], [1, 1], [1, 2]] }), { x: 0, y: 0 }, { x: 2, y: 0 })).toBeNull();
  });

  it("a Large creature needs room for its whole space", () => {
    // a 1-square gap in a wall: Medium fits, Large doesn't
    const g = grid(5, 4, { blocked: [[2, 0], [2, 2], [2, 3]] });
    expect(route(g, { x: 0, y: 1 }, { x: 4, y: 1 })!.feet).toBe(20);
    expect(route(g, { x: 0, y: 1 }, { x: 3, y: 1 }, { n: 2 })).toBeNull();
    expect(route(grid(5, 5), { x: 0, y: 0 }, { x: 4, y: 0 }, { n: 2 })).toBeNull(); // would stick out of the map
  });

  it("the limit stops the search", () => {
    expect(route(grid(20, 1), { x: 0, y: 0 }, { x: 19, y: 0 }, {}, 5)).toBeNull();
    expect(route(grid(20, 1), { x: 0, y: 0 }, { x: 5, y: 0 }, {}, 5)!.feet).toBe(25);
  });

  it("range counts from a square next to one creature into the other's space", () => {
    expect(rangeFeet({ x: 0, y: 0 }, { x: 1, y: 0 })).toBe(5);
    expect(rangeFeet({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(15);
    expect(rangeFeet({ x: 0, y: 0, n: 2 }, { x: 4, y: 0 })).toBe(15); // Large at 0–1: 3 squares to x 4
    expect(rangeFeet({ x: 4, y: 0 }, { x: 0, y: 0, n: 2 })).toBe(15);
  });

  it("sizes from the Size Categories table", () => {
    expect(["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"].map(sizeSquares)).toEqual([1, 1, 1, 2, 3, 4]);
    expect(sizeDrawn("Tiny")).toBe(0.5);
    expect(sizeSquares(undefined)).toBe(1);
    expect(filled(grid(10, 10), { x: 2, y: 3 }, 2)).toEqual([32, 33, 42, 43]);
  });

  it("bits pack to text and back", () => {
    for (const [w, h] of [[1, 1], [3, 3], [7, 5], [600, 600]]) {
      const b = newBits(w, h);
      for (let i = 0; i < w * h; i += 7) setBit(b, i, true);
      const back = unpackBits(packBits(b), w, h);
      expect([...back]).toEqual([...b]);
      expect(getBit(back, 0)).toBe(true);
    }
    expect(packBits(newBits(600, 600)).length).toBe(60000);
    expect([...unpackBits("not base64!", 4, 4)]).toEqual([0, 0]);
    expect([...unpackBits(null, 4, 4)]).toEqual([0, 0]);
  });
});

describe("areas on the board", () => {
  it("a rectangle covers its squares", () => {
    expect(areaSquares({ kind: "rect", x: 1, y: 1, w: 2, h: 2 }, 5, 5)).toEqual([6, 7, 11, 12]);
    expect(areaSquares({ kind: "rect", x: 4, y: 4, w: 3, h: 3 }, 5, 5)).toEqual([24]); // cut at the map's edge
    expect(areaSize({ kind: "rect", x: 0, y: 0, w: 3, h: 2 })).toBe("15 × 10 ft");
  });
  it("a circle on a grid corner covers the squares whose middles are inside", () => {
    // radius 1 square (5 ft) on the corner (2, 2): the 4 squares around it
    expect(areaSquares({ kind: "circle", x: 2, y: 2, r: 1 }, 5, 5)).toEqual([6, 7, 11, 12]);
    // 20 ft radius (4 squares): a round blob of 4 × 4 per quarter minus the far corners
    expect(areaSquares({ kind: "circle", x: 10, y: 10, r: 4 }, 20, 20).length).toBe(52);
    expect(areaSize({ kind: "circle", x: 0, y: 0, r: 4 })).toBe("20 ft radius");
  });
  it("a line is 5 ft wide", () => {
    expect(areaSquares({ kind: "line", x1: 0.5, y1: 0.5, x2: 4.5, y2: 0.5 }, 5, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(areaSquares({ kind: "line", x1: 0.5, y1: 0.5, x2: 3.5, y2: 3.5 }, 5, 5)).toEqual([0, 6, 12, 18]);
    expect(areaSize({ kind: "line", x1: 0.5, y1: 0.5, x2: 3.5, y2: 0.5 })).toBe("20 ft line");
  });
  it("moving an area shifts it by whole squares", () => {
    expect(shiftArea({ kind: "circle", x: 2, y: 2, r: 1 }, 1, -1)).toEqual({ kind: "circle", x: 3, y: 1, r: 1 });
    expect(shiftArea({ kind: "line", x1: 0.5, y1: 0.5, x2: 2.5, y2: 0.5 }, 2, 0)).toEqual({ kind: "line", x1: 2.5, y1: 0.5, x2: 4.5, y2: 0.5 });
  });
});

describe("fog", () => {
  it("a brush covers size × size squares round a square, cut at the edges", () => {
    const b = newBits(5, 5);
    paintBits(b, 5, 5, { x: 0, y: 0 }, 3, true);
    expect([0, 1, 5, 6].every((i) => getBit(b, i))).toBe(true);
    expect([2, 10, 12].some((i) => getBit(b, i))).toBe(false);
    paintBits(b, 5, 5, { x: 0, y: 0 }, 1, false);
    expect(getBit(b, 0)).toBe(false);
  });
  it("a rectangle from any two corners", () => {
    const b = newBits(4, 4);
    fillBits(b, 4, 4, { x: 2, y: 3 }, { x: 1, y: 2 }, true);
    expect([9, 10, 13, 14].every((i) => getBit(b, i))).toBe(true);
    expect([5, 8, 11].some((i) => getBit(b, i))).toBe(false);
  });
  it("a token is hidden only when all its squares are", () => {
    const b = newBits(4, 4);
    fillBits(b, 4, 4, { x: 0, y: 0 }, { x: 1, y: 0 }, true);
    expect(allFogged(b, 4, { x: 0, y: 0 }, 1)).toBe(true);
    expect(allFogged(b, 4, { x: 0, y: 0 }, 2)).toBe(false);
  });

  it("a cone: as wide as it is far from its origin", () => {
    // 15 ft cone east from the right edge of square (2, 5): squares 3, 4, 5 along row 5, widening
    const c = { kind: "cone" as const, x: 3, y: 5.5, x2: 6, y2: 5.5 };
    const sq = new Set(areaSquares(c, 20, 20));
    expect(sq.has(5 * 20 + 3)).toBe(true);
    expect(sq.has(5 * 20 + 5)).toBe(true);
    expect(sq.has(5 * 20 + 6)).toBe(false); // past its length
    expect(sq.has(5 * 20 + 2)).toBe(false); // behind the origin
    expect(sq.has(4 * 20 + 5)).toBe(true); // 2.5 squares out, 1 square aside
    expect(sq.has(4 * 20 + 3)).toBe(false); // 0.5 out, 1 aside: too wide yet
    expect(areaSize(c)).toBe("15 ft cone");
  });
});
