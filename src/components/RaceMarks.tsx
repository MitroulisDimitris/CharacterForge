// Small marks around the hero's crest, a different shape for each people (docs/alive-plan.md, idea 7). The colour is the race's own
// (RACE_LOOK in lore.ts). The bottom stays free for the level badge.
import type { CSSProperties } from "react";
import { RACE_LOOK, raceKeyOf } from "../lore";

const LEAF = "M0-5.5C3-2 3 2 0 4.5-3 2-3-2 0-5.5z";
const DOT = "M0-2.2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4z";
/** How many go around the full circle, and the shape: drawn around 0,0 with its top pointing outwards. `line` = outline only. */
const SHAPES: Record<string, { n: number; d: string; line?: boolean; d2?: string }> = {
  human: { n: 12, d: DOT },
  elf: { n: 16, d: LEAF },
  dwarf: { n: 8, d: "M-3.5-3.5h7v7h-7z" },
  tiefling: { n: 12, d: "M0-6.5C1-3 3.5-1.5 3 1.5A3 3 0 0 1-3 1.5C-3-.5-1-1 0-6.5z" },
  halfling: { n: 12, d: "M0-3a3 3 0 1 0 0 6 3 3 0 1 0 0-6z", line: true },
  dragonborn: { n: 16, d: "M-4.5 2.5L0-3.5 4.5 2.5", line: true },
  gnome: { n: 20, d: "M0-4.5V2.5", line: true },
  halfElf: { n: 16, d: LEAF, d2: DOT },
  halfOrc: { n: 10, d: "M-3.2 3.5C-3.5-1-1.5-4 1.5-6 1-2 2 1 3.2 3.5z" },
};

export function RaceMarks({ species, size }: { species: string; size: number }) {
  const key = raceKeyOf(species);
  const s = key ? SHAPES[key] : undefined;
  if (!key || !s) return null;
  const box = size + 34;
  const r = size / 2 + 10;
  return (
    <svg
      className={`race-marks ${s.line ? "line" : ""}`}
      width={box}
      height={box}
      viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
      style={{ "--race": RACE_LOOK[key].tint } as CSSProperties}
      aria-hidden="true"
    >
      {Array.from({ length: s.n }, (_, i) => {
        const a = (360 / s.n) * i;
        return Math.abs(a - 180) < 34 ? null : <path key={i} d={s.d2 && i % 2 ? s.d2 : s.d} transform={`rotate(${a}) translate(0 ${-r})`} />;
      })}
    </svg>
  );
}
