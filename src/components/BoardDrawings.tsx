// Maps in sessions: lines drawn on the board during play (src/boardDrawings.ts), over the map and under the tokens.
import { areaHex } from "../board";
import type { Drawing } from "../boardDrawings";

const path = (pts: [number, number][], px: number) => pts.map(([x, y], i) => `${i ? "L" : "M"}${(x * px).toFixed(1)} ${(y * px).toFixed(1)}`).join(" ");

export function BoardDrawings({ drawings, pending, penColor, px, w, h, inv }: { drawings: Drawing[]; pending: [number, number][] | null; penColor: string; px: number; w: number; h: number; inv: number }) {
  return (
    <svg className="board-drawings" width={w} height={h} aria-hidden="true">
      {drawings.map((d) => (
        <path key={d.id} d={path(d.points, px)} stroke={areaHex(d.color)} strokeWidth={4 * inv} />
      ))}
      {pending && <path d={path(pending, px)} stroke={areaHex(penColor)} strokeWidth={4 * inv} />}
    </svg>
  );
}
