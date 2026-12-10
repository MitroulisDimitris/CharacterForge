// Maps in sessions: the DM's panel for areas on the board (user, 2026-12-10: "mark areas, eg cloud of daggers or a
// wall of fire; leave it for the DM to use as he sees fit"). Before drawing: shape, colour, label, difficult terrain,
// only I see it. With an area picked: the same choices, saved at once, and Remove.
import { useEffect, useState } from "react";
import { AREA_COLORS, type Area } from "../board";
import { areaSize, type AreaGeom } from "../grid";

export interface AreaSettings {
  kind: AreaGeom["kind"];
  color: string;
  label: string;
  difficult: boolean;
  hidden: boolean;
}
export const NEW_AREA: AreaSettings = { kind: "circle", color: "red", label: "", difficult: false, hidden: false };

const KINDS: { id: AreaGeom["kind"]; name: string; how: string }[] = [
  { id: "circle", name: "Circle", how: "Press where its middle goes (on a creature: centred on it) and drag out to its edge." },
  { id: "cone", name: "Cone", how: "Press where it starts (a creature's edge) and drag the way it goes, as far as it reaches." },
  { id: "rect", name: "Rectangle", how: "Drag from one corner to the other." },
  { id: "line", name: "Line", how: "Drag from one end to the other (5 ft wide)." },
];

/** `withKind`: a new area, whose label counts as it's typed (the DM may draw straight away); a drawn one saves on leaving the box. */
/** `player`: a player marking their own (always seen by everyone: no "Only I see it"). */
function Choices({ s, onChange, withKind, player }: { s: Omit<AreaSettings, "kind"> & { kind?: AreaGeom["kind"] }; onChange: (p: Partial<AreaSettings>) => void; withKind: boolean; player?: boolean }) {
  const [label, setLabel] = useState(s.label);
  useEffect(() => setLabel(s.label), [s.label]);
  const saveLabel = () => !withKind && label.trim() !== s.label.trim() && onChange({ label: label.trim().slice(0, 80) });
  return (
    <>
      {withKind && (
        <span className="seg" role="group" aria-label="Shape">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`btn mini${s.kind === k.id ? " on" : ""}`} aria-pressed={s.kind === k.id} onClick={() => onChange({ kind: k.id })}>
              {k.name}
            </button>
          ))}
        </span>
      )}
      <span className="area-swatches" role="group" aria-label="Colour">
        {AREA_COLORS.map((c) => (
          <button key={c.id} type="button" className="area-swatch" style={{ background: c.hex }} aria-pressed={s.color === c.id} aria-label={c.name} title={c.name} onClick={() => onChange({ color: c.id })} />
        ))}
      </span>
      <input
        type="text"
        value={label}
        maxLength={80}
        placeholder="Label, e.g. Cloud of Daggers"
        aria-label="Label"
        onChange={(e) => (setLabel(e.target.value), withKind && onChange({ label: e.target.value.slice(0, 80) }))}
        onBlur={saveLabel}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
      />
      <label className="check" title="Moving into its squares costs double">
        <input type="checkbox" checked={s.difficult} onChange={(e) => onChange({ difficult: e.target.checked })} /> Difficult terrain
      </label>
      {!player && (
        <label className="check" title="Players don't see it">
          <input type="checkbox" checked={s.hidden} onChange={(e) => onChange({ hidden: e.target.checked })} /> Only I see it
        </label>
      )}
    </>
  );
}

/** Before drawing a new area. */
export function NewAreaPanel({ s, onChange, onCancel, player }: { s: AreaSettings; onChange: (s: AreaSettings) => void; onCancel: () => void; player?: boolean }) {
  return (
    <div className="area-panel" role="group" aria-label="New area">
      <Choices s={s} withKind player={player} onChange={(p) => onChange({ ...s, ...p })} />
      <button type="button" className="btn mini" onClick={onCancel}>
        Cancel
      </button>
      <p className="hint muted">{KINDS.find((k) => k.id === s.kind)!.how}</p>
    </div>
  );
}

/** An area on the board, picked: change it or remove it. Drag it on the map to move it. */
export function AreaEditor({ area, onChange, onRemove, player }: { area: Area; onChange: (p: Partial<Pick<Area, "color" | "label" | "difficult" | "hidden">>) => void; onRemove: () => void; player?: boolean }) {
  return (
    <div className="area-panel" role="group" aria-label={`Area ${area.label || areaSize(area.geom)}`}>
      <strong>{area.label || "Area"}</strong>
      <span className="muted">{areaSize(area.geom)}</span>
      <Choices s={area} withKind={false} player={player} onChange={onChange} />
      <button type="button" className="btn mini" onClick={onRemove}>
        Remove
      </button>
      <p className="hint muted">Drag it on the map to move it.</p>
    </div>
  );
}
