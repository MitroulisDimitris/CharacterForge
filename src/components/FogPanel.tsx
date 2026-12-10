// Maps in sessions: the DM's fog tools (user, 2026-12-10: "whatever the DM allows"): start a map hidden and reveal it
// as the party explores, or start it shown and hide what players shouldn't see yet. Reveal or hide with a brush (1, 3
// or 5 squares) or a rectangle; or all at once.
export interface FogTool {
  mode: "reveal" | "hide";
  size: number;
  rect: boolean;
  /** "walls": the same painting, on the map's walls (SightPanel.tsx). */
  layer?: "fog" | "walls";
}
export const NEW_FOG: FogTool = { mode: "reveal", size: 3, rect: false };

export function FogPanel({ tool, onChange, onAll, onDone }: { tool: FogTool; onChange: (t: FogTool) => void; onAll: (hide: boolean) => void; onDone: () => void }) {
  const seg = (on: boolean) => `btn mini${on ? " on" : ""}`;
  return (
    <div className="area-panel" role="group" aria-label="Fog">
      <span className="seg" role="group" aria-label="Reveal or hide">
        <button type="button" className={seg(tool.mode === "reveal")} aria-pressed={tool.mode === "reveal"} onClick={() => onChange({ ...tool, mode: "reveal" })}>
          Reveal
        </button>
        <button type="button" className={seg(tool.mode === "hide")} aria-pressed={tool.mode === "hide"} onClick={() => onChange({ ...tool, mode: "hide" })}>
          Hide
        </button>
      </span>
      <span className="seg" role="group" aria-label="Brush">
        {[1, 3, 5].map((n) => (
          <button key={n} type="button" className={seg(!tool.rect && tool.size === n)} aria-pressed={!tool.rect && tool.size === n} onClick={() => onChange({ ...tool, size: n, rect: false })} title={`A brush ${n * 5} ft wide`}>
            {n * 5} ft
          </button>
        ))}
        <button type="button" className={seg(tool.rect)} aria-pressed={tool.rect} onClick={() => onChange({ ...tool, rect: true })}>
          Rectangle
        </button>
      </span>
      <button type="button" className="btn mini" onClick={() => onAll(true)}>
        Hide everything
      </button>
      <button type="button" className="btn mini" onClick={() => onAll(false)}>
        Reveal everything
      </button>
      <button type="button" className="btn mini" onClick={onDone}>
        Done
      </button>
      <p className="hint muted">
        {tool.rect ? "Drag across the map" : "Paint on the map"} to {tool.mode} it. Players see nothing under the fog; you see through it, dimmed.
      </p>
    </div>
  );
}
