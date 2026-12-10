// Maps in sessions: the pen for drawing lines on the board during play (src/boardDrawings.ts). Everyone draws;
// players clear their own lines, the DM can clear everyone's.
import { AREA_COLORS } from "../board";

export function PenPanel({ color, onColor, onClear, onClearAll, onDone }: { color: string; onColor: (c: string) => void; onClear: () => void; onClearAll?: () => void; onDone: () => void }) {
  return (
    <div className="area-panel" role="group" aria-label="Draw">
      <span className="area-swatches" role="group" aria-label="Colour">
        {AREA_COLORS.map((c) => (
          <button key={c.id} type="button" className="area-swatch" style={{ background: c.hex }} aria-pressed={color === c.id} aria-label={c.name} title={c.name} onClick={() => onColor(c.id)} />
        ))}
      </span>
      <button type="button" className="btn mini" onClick={onClear}>
        Clear my lines
      </button>
      {onClearAll && (
        <button type="button" className="btn mini" onClick={onClearAll}>
          Clear all lines
        </button>
      )}
      <button type="button" className="btn mini" onClick={onDone}>
        Done
      </button>
      <p className="hint muted">Draw on the map with your finger or the mouse: everyone sees it.</p>
    </div>
  );
}
