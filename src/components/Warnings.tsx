import { useState } from "react";
import type { Warning } from "../systems/types";
import { ScoreInfo } from "./ScoreInfo";

/** Rule checks. On the sheet they start folded to one line (UI rules: calm first). */
export function Warnings({ warnings, onJump, startOpen = true, clean = "Everything checks out for this level." }: { warnings: Warning[]; onJump: (w: Warning) => void; startOpen?: boolean; clean?: string }) {
  const [open, setOpen] = useState(startOpen);
  if (warnings.length === 0) return <div className="warnings clean">✓ {clean}</div>;
  const order = { error: 0, warn: 1, info: 2 };
  const sorted = [...warnings].sort((a, b) => order[a.level] - order[b.level]);
  const problems = warnings.filter((w) => w.level !== "info").length;
  const notes = warnings.length - problems;
  return (
    <div className="warnings">
      <button type="button" className="warnings-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{problems > 0 ? `${problems} thing${problems > 1 ? "s" : ""} to fix${notes ? ` · ${notes} note${notes > 1 ? "s" : ""}` : ""}` : "Notes"}</span>
        {!open && <span className="warnings-preview">{sorted[0].text}{sorted.length > 1 ? ` · and ${sorted.length - 1} more` : ""}</span>}
        <span className="muted">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <ul>
          {sorted.map((w, i) => (
            <li key={i} className={`w-${w.level}`}>
              <span className="w-dot" aria-hidden="true" />
              <span>
                {w.text}
                {w.info && <ScoreInfo b={w.info} inline label={`Why: ${w.text}`} />}
              </span>
              {w.tab && (
                <button type="button" className="link" onClick={() => onJump(w)}>
                  Go
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
