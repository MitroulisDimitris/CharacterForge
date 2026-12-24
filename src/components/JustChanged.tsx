// A small note after each pick: what it just changed ("Charisma 15 → 17 · Spell save DC 12 → 13").
// Systems describe the change with `describeChange`; the note fades after a few seconds.
import { useEffect, useRef, useState } from "react";
import type { AnySystem, ChangeLine } from "../systems/types";
import { record } from "../trail";

export function JustChanged({ system, d, page }: { system: AnySystem; d: unknown; /** Changing it (the next step) puts the note away. */ page?: number }) {
  const prev = useRef(d);
  const [leaving, setLeaving] = useState(false);
  const [shown, setShown] = useState<{ lines: ChangeLine[]; key: number } | null>(null);

  // before the next effect: a change made by the step's own Next still shows
  useEffect(() => setShown(null), [page]);

  useEffect(() => {
    const before = prev.current;
    prev.current = d;
    if (before === d || !system.describeChange) return;
    const lines = system.describeChange(before, d).filter((l) => l.tone !== "info" || l.from || l.to);
    if (!lines.length) return;
    record(`Changed: ${lines.slice(0, 4).map((l) => `${l.label}${l.from || l.to ? ` ${l.from ?? ""}→${l.to ?? ""}` : ""}`).join("; ")}`);
    setShown({ lines, key: Date.now() });
  }, [d, system]);

  useEffect(() => {
    if (!shown) return;
    // it fades for a moment and still takes the tap: one meant for × mustn't land on the card behind (QA 2026-12-25)
    setLeaving(false);
    const fade = setTimeout(() => setLeaving(true), 5000);
    const t = setTimeout(() => setShown(null), 5450);
    return () => (clearTimeout(fade), clearTimeout(t));
  }, [shown]);

  if (!shown) return null;
  const MAX = 6;
  return (
    <div className={`just-changed ${leaving ? "leaving" : ""}`} key={shown.key} role="status" aria-live="polite">
      <div className="just-changed-head">
        <span>Just changed</span>
        <button type="button" aria-label="Close" onClick={() => setShown(null)}>
          ×
        </button>
      </div>
      <ul>
        {shown.lines.slice(0, MAX).map((l, i) => (
          <li key={i} className={l.tone}>
            <span>{l.label}</span>
            {(l.from || l.to) && (
              <strong>
                {l.from}
                {l.from && l.to ? " → " : ""}
                {l.to}
              </strong>
            )}
          </li>
        ))}
      </ul>
      {shown.lines.length > MAX && <span className="muted">and {shown.lines.length - MAX} more</span>}
    </div>
  );
}
