// Pieces of the "Hero" skin layout: class crest with a level ring, and the "⋯" menu for
// secondary actions (UI rules: secondary actions live in a menu, not as visible buttons).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { validPortrait } from "../portrait";
import { pop } from "../alive";
import { RaceMarks } from "./RaceMarks";
import { classColor, ClassIcon } from "./ClassIcon";
import { Dots } from "./HoverBits";
import type { Mood } from "../mood";

export { classColor };


/** Class crest with a ring showing how far along levels 1–max the character is. */
/** Health colour for a share of hit points: green above half, yellow above a quarter, red below. */
export const hpTone = (frac: number) => (frac > 0.5 ? "ok" : frac > 0.25 ? "warn" : "low");

export function Crest({
  identity,
  level,
  maxLevel,
  size = 132,
  badge = true,
  portrait,
  hp,
  species,
  mood,
}: {
  identity: string;
  level: number;
  maxLevel: number;
  size?: number;
  badge?: boolean;
  portrait?: string;
  /**
   * The DM's view (user, 2026-11-24): the ring shows current hit points instead of the level, thin,
   * green / yellow / red. Unknown maximum (0): an empty track.
   */
  hp?: { cur: number; max: number };
  /** On the character's own page: its race's marks around the ring. */
  species?: string;
  /** On the character's own page: how the hero is doing (src/mood.ts). */
  mood?: Mood;
}) {
  // the level badge pops when the level changes
  const badgeRef = useRef<HTMLSpanElement>(null);
  const was = useRef(level);
  useEffect(() => {
    if (was.current !== level) pop(badgeRef.current);
    was.current = level;
  }, [level]);
  const color = classColor(identity);
  const r = size / 2 - (hp ? 2 : 5);
  const len = 2 * Math.PI * r;
  const frac = hp ? (hp.max > 0 ? Math.max(0, Math.min(1, hp.cur / hp.max)) : 0) : 0;
  const filled = hp ? frac : Math.max(0.03, Math.min(1, level / Math.max(1, maxLevel)));
  return (
    <div className={`crest ${species ? "marked" : ""} ${hp ? `crest-hp hp-${hpTone(frac)}` : ""} ${mood ? `mood-${mood}` : ""}`} style={{ width: size, height: size, ...(color ? { ["--crest-color" as string]: color } : {}) }}>
      {species && <RaceMarks species={species} size={size} />}
      <svg aria-hidden="true" width={size} height={size} className="crest-ring">
        <circle cx={size / 2} cy={size / 2} r={r} className="crest-track" />
        {filled > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} className={`crest-fill ${filled >= 1 ? "full" : ""}`} strokeDasharray={len} strokeDashoffset={len * (1 - filled)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        )}
      </svg>
      <div className="crest-core" style={{ width: size * 0.76, height: size * 0.76 }}>
        {validPortrait(portrait) ? (
          <img className="crest-photo" src={portrait} alt="" draggable={false} />
        ) : (
          <ClassIcon identity={identity} size={size * 0.36} />
        )}
      </div>
      {mood === "low" && <i className="mood-bit beat" />}
      {mood === "conc" && <i className="mood-bit orb" />}
      {(mood === "inspired" || mood === "poisoned") && (
        <span className={`mood-bit ${mood === "inspired" ? "sparks" : "bubbles"}`} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} />
          ))}
        </span>
      )}
      {badge && <span ref={badgeRef} className="crest-level">Level {level}</span>}
    </div>
  );
}

/** Phone top bar: shows / hides the rest of the sidebar. A gold dot when something waits. */
export function SideToggle({ open, onToggle, label = "Details", dot = false }: { open: boolean; onToggle: () => void; label?: string; dot?: boolean }) {
  return (
    <button type="button" className="hero-side-toggle" aria-expanded={open} onClick={onToggle}>
      {dot && <span className="toggle-dot" aria-label="Something to do" />}
      {open ? "Close" : label}
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined }}>
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  );
}

/** "⋯" button with a small menu of secondary actions. */
export function MoreMenu({ children, label = "More actions" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="more" ref={ref}>
      <button type="button" className="more-btn" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Dots />
      </button>
      {open && (
        <div className="more-menu" role="menu" onClick={(e) => (e.target as HTMLElement).closest("button") && setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}

/** Short labels for the sidebar's stat tiles. */
export const SHORT: Record<string, string> = {
  "Hit Points": "HP",
  "Armor Class": "AC",
  "Proficiency Bonus": "Prof",
  "Spell Save DC": "Save DC",
  "Spell Attack": "Spell atk",
  "Sorcery Points": "Sorcery",
  "Base Attack": "BAB",
  Perception: "Percep.",
};
