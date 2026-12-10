// Maps in sessions: the DM's notes from the Workshop map (pins with a line of text), drawn on the DM's board only.
// Players never get them: they live in the Workshop map's data (`maps`, owner-only), read by loadNotes in src/maps.ts.
import type { MapNote } from "../maps";

/** Pins in stage pixels (`px` per square); notes are in feet, 5 ft a square; `inv` keeps them the same size at any zoom. */
export function BoardNotes({ notes, px, inv }: { notes: MapNote[]; px: number; inv: number }) {
  return (
    <div className="board-notes" aria-label="Your notes on this map">
      {notes.map((n) => (
        <div key={n.id} className="board-note" style={{ left: (n.x / 5) * px, top: (n.y / 5) * px, transform: `scale(${inv})` }}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M12 22s-7-7-7-12a7 7 0 0 1 14 0c0 5-7 12-7 12z" />
            <circle cx="12" cy="10" r="2.6" />
          </svg>
          {n.text && <span>{n.text}</span>}
        </div>
      ))}
    </div>
  );
}
