import { describe, expect, it } from "vitest";
import { getBit, newBits, setBit } from "./grid";
import { anySeen, lineOfSight, seenSquares } from "./vision";

const W = 20, H = 10;
const wallAt = (xs: [number, number][]) => {
  const b = newBits(W, H);
  for (const [x, y] of xs) setBit(b, y * W + x, true);
  return b;
};
const seen = (b: Uint8Array, x: number, y: number) => getBit(b, y * W + x);

describe("sight", () => {
  it("a wall blocks what's behind it, not itself", () => {
    const walls = wallAt([[5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7], [5, 8], [5, 9]]);
    const a = { x: 2.5, y: 4.5 };
    expect(lineOfSight(W, H, walls, a, 5, 4)).toBe(true);
    expect(lineOfSight(W, H, walls, a, 8, 4)).toBe(false);
    expect(lineOfSight(W, H, walls, a, 4, 0)).toBe(true);
  });

  it("bright and dim maps: everything in line of sight", () => {
    const walls = wallAt([[10, 4]]);
    for (const l of ["bright", "dim"] as const) {
      const s = seenSquares(W, H, walls, l, [{ at: { x: 2, y: 4 } }], []);
      expect(seen(s, 19, 0)).toBe(true);
      expect(seen(s, 10, 4)).toBe(true); // the wall itself
      expect(seen(s, 14, 4)).toBe(false); // straight behind it
    }
  });

  it("dark: only darkvision and light", () => {
    const walls = newBits(W, H);
    const none = seenSquares(W, H, walls, "dark", [{ at: { x: 2, y: 4 } }], []);
    expect(seen(none, 3, 4)).toBe(false); // only their own square
    expect(none.reduce((n, b) => n + (b ? 1 : 0), 0)).toBe(1);
    // 60 ft darkvision = 12 squares from the middle of the token
    const dv = seenSquares(W, H, walls, "dark", [{ at: { x: 2, y: 4 }, sight: 60 }], []);
    expect(seen(dv, 14, 4)).toBe(true);
    expect(seen(dv, 15, 4)).toBe(false);
    // a torch (20 ft bright + 20 dim = 8 squares) carried by someone else lights round them, seen from afar
    const torch = { at: { x: 15, y: 4 }, light: 20 };
    const t = seenSquares(W, H, walls, "dark", [{ at: { x: 2, y: 4 } }], [torch]);
    expect(seen(t, 15, 4)).toBe(true);
    expect(seen(t, 19, 4)).toBe(true);
    expect(seen(t, 6, 4)).toBe(false); // 9 squares from the torch: dark
  });

  it("a light behind a wall doesn't light this side", () => {
    const walls = wallAt([[10, 3], [10, 4], [10, 5]]);
    const me = { at: { x: 2, y: 4 }, light: 30 };
    const s = seenSquares(W, H, walls, "dark", [me], [me, { at: { x: 12, y: 4 }, light: 30 }]);
    expect(seen(s, 4, 4)).toBe(true); // their own lantern
    expect(seen(s, 12, 4)).toBe(false); // the far lantern is behind the wall
  });

  it("anySeen: a big token counts when any of its squares is seen", () => {
    const s = newBits(W, H);
    setBit(s, 5 * W + 7, true);
    expect(anySeen(s, W, { x: 6, y: 4 }, 2)).toBe(true);
    expect(anySeen(s, W, { x: 3, y: 4 }, 2)).toBe(false);
  });
});
