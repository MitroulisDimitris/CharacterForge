// The little (i) at the top right of a number on the Sheet (user feedback 2026-12-05, "see the breakdown of a score"):
// tap it for a small card that lists every part of the number and where it comes from. A bottom sheet on phones.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Breakdown } from "../systems/types";

const round = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number, first: boolean, signedFirst: boolean) => {
  const v = round(n);
  return first && !signedFirst ? String(v) : v < 0 ? `−${-v}` : `+${v}`;
};

/** One block of the card: its lines, the total and the notes. */
function Block({ b, head }: { b: Breakdown; head?: boolean }) {
  const signedFirst = b.signed ?? b.total.startsWith("+");
  return (
    <>
      {b.lead && <p className="score-pop-lead">{b.lead}</p>}
      {head && <h4 className="score-pop-sub">{b.title}</h4>}
      <ul>
        {b.lines.map((l, i) => (
          <li key={i}>
            <span>
              {l.label}
              {l.note && <small>{l.note}</small>}
            </span>
            <strong>{fmt(l.value, i === 0, signedFirst)}</strong>
          </li>
        ))}
      </ul>
      <p className="score-pop-total">
        <span>Total</span>
        <strong>{b.total}</strong>
      </p>
      {b.notes.length > 0 && (
        <ul className="score-pop-notes">
          {b.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The (i) button. `inline` sits in a row of text (skills, pools) instead of the top right corner of a tile; `label` replaces its spoken name. */
export function ScoreInfo({ b, inline = false, label }: { b: Breakdown; inline?: boolean; label?: string }) {
  const [at, setAt] = useState<DOMRect | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const close = () => {
    setAt(null);
    btn.current?.focus();
  };
  useEffect(() => {
    if (!at) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at]);
  const W = 300;
  // Under the button, or above it when the lower part of the screen is too short for the card.
  const above = !!at && window.innerHeight - at.bottom < 340 && at.top > window.innerHeight - at.bottom;
  const left = at ? Math.max(8, Math.min(at.right - W, window.innerWidth - W - 8)) : 0;
  const style = at ? (above ? { bottom: window.innerHeight - at.top + 8, left, width: W } : { top: at.bottom + 8, left, width: W }) : undefined;
  return (
    <>
      <button ref={btn} type="button" className={`score-info${inline ? " inline" : ""}`} aria-label={label ?? `How ${b.title.toLowerCase()} is worked out`} aria-expanded={!!at} onClick={() => setAt(btn.current!.getBoundingClientRect())}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 11v6" />
          <path d="M12 7.2v.1" />
        </svg>
      </button>
      {at &&
        createPortal(
          <div className="score-pop-backdrop" onPointerDown={close}>
            <section className="score-pop" role="dialog" aria-label={`${b.title}: how it adds up`} style={style} onPointerDown={(e) => e.stopPropagation()}>
              <header>
                <h3>{b.title}</h3>
                <button type="button" className="score-pop-x" aria-label="Close" onClick={close} autoFocus>
                  ×
                </button>
              </header>
              <Block b={b} />
              {b.more?.map((m) => (
                <Block key={m.title} b={m} head />
              ))}
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
