// Maps in sessions: sight on the board (rules in src/vision.ts). With "players see only what their tokens see" on a
// map, each player's board darkens what none of their own tokens can see (all the party's, when they have none on
// this map) and leaves out the tokens standing there. Lighting matters only then.
import { useMemo } from "react";
import type { SessionMap, Token } from "../board";
import { getBit, newBits, setBit, sizeSquares, type Bits, type Square } from "../grid";
import { anySeen, seenSquares, type Eye } from "../vision";
import { hasEdges, type Edges } from "../edges";

/** Null when sight doesn't apply (the DM, or a map without it); else the squares this player sees. */
// Worked out from where tokens are saved (not every frame of a drag): a big map is a ray per square per viewer.
export function useSight(map: SessionMap, tokens: Token[], walls: Bits, me: string | undefined, isHost: boolean, edges?: Edges): Bits | null {
  const eyesOf = (ts: Token[]): Eye[] => ts.map((t) => ({ at: { x: t.x, y: t.y }, size: t.size, sight: t.sight, light: t.light }));
  // nothing to hide when nothing blocks sight and it isn't dark
  const on = !isHost && !!map.vision && (map.lighting === "dark" || walls.some((b) => b !== 0) || hasEdges(edges));
  const mine = tokens.filter((t) => t.kind === "player" && !!me && t.member_id === me);
  const viewers = mine.length ? mine : tokens.filter((t) => t.kind === "player");
  const lights = tokens.filter((t) => (t.light ?? 0) > 0);
  const key = on ? JSON.stringify([eyesOf(viewers), eyesOf(lights), map.lighting]) : "";
  return useMemo(
    () => (on ? seenSquares(map.w, map.h, walls, map.lighting ?? "bright", eyesOf(viewers), eyesOf(lights), edges) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, walls, edges, map.w, map.h],
  );
}

/** The squares not seen (for drawing them dark). */
export function unseenOf(seen: Bits, w: number, h: number): Bits {
  const out = newBits(w, h);
  for (let i = 0; i < w * h; i++) if (!getBit(seen, i)) setBit(out, i, true);
  return out;
}

export const tokenSeen = (seen: Bits | null, w: number, t: Token, at: Square) => !seen || anySeen(seen, w, at, sizeSquares(t.size));
