// Maps in sessions: the areas the DM marks on the board (a spell's cloud, a wall of fire, a trap; what they mean is the
// DM's call), drawn over the map picture and under the tokens. Geometry rules: areaSquares / areaSize in src/grid.ts.
import { areaHex, type Area } from "../board";
import { areaSize, type AreaGeom } from "../grid";

/** One area's shape, in stage pixels (`px` per square); `inv` keeps lines and text the same size at any zoom. */
function Shape({ g, hex, px, inv, dashed, ...rest }: { g: AreaGeom; hex: string; px: number; inv: number; dashed?: boolean } & Record<string, unknown>) {
  const stroke = { stroke: hex, strokeWidth: 2.5 * inv, strokeDasharray: dashed ? `${6 * inv} ${5 * inv}` : undefined };
  if (g.kind === "rect") return <rect x={g.x * px} y={g.y * px} width={g.w * px} height={g.h * px} fill={hex} fillOpacity={0.36} {...stroke} {...rest} />;
  if (g.kind === "circle") return <circle cx={g.x * px} cy={g.y * px} r={g.r * px} fill={hex} fillOpacity={0.36} {...stroke} {...rest} />;
  if (g.kind === "cone") {
    const L = Math.hypot(g.x2 - g.x, g.y2 - g.y) || 1, nx = -(g.y2 - g.y) / L / 2, ny = (g.x2 - g.x) / L / 2;
    const pts = [[g.x, g.y], [g.x2 + nx * L, g.y2 + ny * L], [g.x2 - nx * L, g.y2 - ny * L]].map(([x, y]) => `${x * px},${y * px}`).join(" ");
    return <polygon points={pts} fill={hex} fillOpacity={0.36} strokeLinejoin="round" {...stroke} {...rest} />;
  }
  return (
    <g {...rest}>
      <line x1={g.x1 * px} y1={g.y1 * px} x2={g.x2 * px} y2={g.y2 * px} stroke={hex} strokeOpacity={0.4} strokeWidth={px} strokeLinecap="square" />
      <line x1={g.x1 * px} y1={g.y1 * px} x2={g.x2 * px} y2={g.y2 * px} {...stroke} />
    </g>
  );
}

const middle = (g: AreaGeom, px: number): [number, number] =>
  g.kind === "rect" ? [(g.x + g.w / 2) * px, (g.y + g.h / 2) * px] : g.kind === "cone" ? [((2 * g.x + g.x2) / 3) * px + 0, ((2 * g.y + g.y2) / 3) * px] : g.kind === "circle" ? [g.x * px, g.y * px] : [((g.x1 + g.x2) / 2) * px, ((g.y1 + g.y2) / 2) * px];

export function BoardAreas({
  areas,
  px,
  w,
  h,
  inv,
  picked,
  moved,
  drawing,
  drawColor,
  canPick,
}: {
  areas: Area[];
  px: number;
  w: number;
  h: number;
  inv: number;
  picked: string | null;
  /** The picked area while it's being dragged (not saved yet). */
  moved: { id: string; geom: AreaGeom } | null;
  /** The area being drawn. */
  drawing: AreaGeom | null;
  drawColor: string;
  /** The DM can pick areas (players' clicks go through them to the map). */
  canPick: boolean;
}) {
  if (!areas.length && !drawing) return null;
  return (
    <svg className={`board-areas${canPick ? " can-pick" : ""}`} width={w * px} height={h * px} aria-hidden="true">
      {areas.map((a) => {
        const g = moved?.id === a.id ? moved.geom : a.geom;
        const hex = areaHex(a.color);
        const [mx, my] = middle(g, px);
        const text = a.label;
        return (
          <g key={a.id} className={`area${picked === a.id ? " picked" : ""}${a.hidden ? " hidden-area" : ""}`}>
            <Shape g={g} hex={hex} px={px} inv={inv} dashed={a.difficult} data-area={a.id} />
            {(text || picked === a.id) && (
              <text x={mx} y={my} style={{ fontSize: 14 * inv, strokeWidth: 3 * inv }}>
                {[text, picked === a.id ? areaSize(g) : "", a.difficult && picked === a.id ? "difficult terrain" : ""].filter(Boolean).join(" · ")}
              </text>
            )}
          </g>
        );
      })}
      {drawing && (
        <g className="area drawing">
          <Shape g={drawing} hex={areaHex(drawColor)} px={px} inv={inv} />
          <text x={middle(drawing, px)[0]} y={middle(drawing, px)[1]} style={{ fontSize: 14 * inv, strokeWidth: 3 * inv }}>
            {areaSize(drawing)}
          </text>
        </g>
      )}
    </svg>
  );
}
