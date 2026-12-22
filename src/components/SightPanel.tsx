// Maps in sessions: the DM's walls and light (rules in src/vision.ts). Walls are painted squares that block movement
// and sight; lighting and "players see only what their tokens see" are per map. Light a token carries and its
// darkvision are set on the token (SessionMap.tsx, the picked token's tools).
import type { SessionMap } from "../board";
import { LIGHTINGS, type Lighting } from "../vision";
import type { FogTool } from "./FogPanel";

export const NEW_WALLS: FogTool = { mode: "hide", size: 1, rect: false, layer: "walls" };

export function SightPanel({
  map,
  tool,
  onTool,
  onMap,
  onClearWalls,
  onDone,
}: {
  map: SessionMap;
  tool: FogTool;
  onTool: (t: FogTool) => void;
  onMap: (patch: { lighting?: Lighting; vision?: boolean }) => void;
  onClearWalls: () => void;
  onDone: () => void;
}) {
  const seg = (on: boolean) => `btn mini${on ? " on" : ""}`;
  const lighting = map.lighting ?? "bright";
  return (
    <div className="area-panel" role="group" aria-label="Walls and light">
      <span className="seg" role="group" aria-label="Add or remove walls">
        <button type="button" className={seg(tool.mode === "hide")} aria-pressed={tool.mode === "hide"} onClick={() => onTool({ ...tool, mode: "hide" })}>
          Add walls
        </button>
        <button type="button" className={seg(tool.mode === "reveal")} aria-pressed={tool.mode === "reveal"} onClick={() => onTool({ ...tool, mode: "reveal" })}>
          Remove walls
        </button>
      </span>
      <span className="seg" role="group" aria-label="Brush">
        <button type="button" className={seg(!tool.rect)} aria-pressed={!tool.rect} onClick={() => onTool({ ...tool, size: 1, rect: false })}>
          5 ft
        </button>
        <button type="button" className={seg(tool.rect)} aria-pressed={tool.rect} onClick={() => onTool({ ...tool, rect: true })}>
          Rectangle
        </button>
      </span>
      <button type="button" className="btn mini" onClick={onClearWalls}>
        Clear walls
      </button>
      <span className="seg" role="group" aria-label="Light on this map">
        {LIGHTINGS.map((l) => (
          <button key={l.id} type="button" className={seg(lighting === l.id)} aria-pressed={lighting === l.id} onClick={() => onMap({ lighting: l.id })}>
            {l.name}
          </button>
        ))}
      </span>
      <label className="check">
        <input type="checkbox" checked={!!map.vision} onChange={(e) => onMap({ vision: e.target.checked })} />
        Players see only what their tokens see
      </label>
      <button type="button" className="btn mini" onClick={onDone}>
        Done
      </button>
      <p className="hint muted">
        Walls stop movement and sight{map.walls ? ", the ones from your Workshop map (red lines) too" : ""}. {map.vision ? (lighting === "dark" ? "In the dark, players see only by light (pick a token to give it a torch) and darkvision." : lighting === "dim" ? "Dim light: players still see what's in sight." : "Players see what's in their tokens' line of sight.") : "Tick the box to hide from players what their tokens can't see."}
      </p>
    </div>
  );
}
