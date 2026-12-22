// Tappable pips for spell slots, sorcery points and other pools. Filled pip = still available.
// Tap a filled pip to spend it (and the ones after it); tap an empty pip to get it back. Big pools
// (Lay on Hands) get − / + instead. Rests live in the Sheet's "In play" panel (InPlay.tsx), which
// also brings back HP and Hit Dice.
import { useEffect, useRef, type ReactNode } from "react";
import type { BaseCharacter, ResourcePool } from "../systems/types";
import { availableOf, clickPip, setAvailable } from "../resources";
import { ScoreInfo } from "./ScoreInfo";
import { popPips } from "../alive";
import { setRage } from "../mood";

/** The row of pips: the ones just used or won back pop, one after another. */
function Pips({ label, avail, children }: { label: string; avail: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(avail);
  useEffect(() => {
    const from = was.current;
    was.current = avail;
    if (from !== avail && ref.current) popPips([...ref.current.children].slice(Math.min(from, avail), Math.max(from, avail)));
  }, [avail]);
  return (
    <span ref={ref} className="pool-pips" role="group" aria-label={label}>
      {children}
    </span>
  );
}

export function ResourcePips({
  c,
  pools,
  set,
  compact = false,
}: {
  c: BaseCharacter;
  pools: ResourcePool[];
  set: (patch: Partial<BaseCharacter>) => void;
  compact?: boolean;
  /** Kept for callers; rests are in the In play panel now. */
  noRests?: boolean;
}) {
  if (!pools.length) return null;
  // spending a use of Rage starts the rage, taking it back ends it (the crest and the Status line show it)
  const use = (p: ResourcePool, patch: Partial<BaseCharacter>, less: boolean) => set(p.label === "Rage" ? { ...patch, play: setRage(c.play ?? {}, less) } : patch);
  return (
    <div className={`pools ${compact ? "compact" : ""}`}>
      {pools.map((p) => {
        const avail = availableOf(c, p);
        return (
          <div className="pool" key={p.id}>
            <span className={`pool-label ${p.kind}`}>
              {p.label}
              {p.info && <ScoreInfo b={p.info} inline />}
            </span>
            {p.max > 10 ? (
              <span className="stepper pool-stepper" role="group" aria-label={`${p.label}: ${avail} of ${p.max} left`}>
                <button type="button" aria-label={`Use one ${p.label}`} disabled={!avail} onClick={() => set(setAvailable(c, p, avail - 1))}>
                  −
                </button>
                <strong>{avail}</strong>
                <button type="button" aria-label={`Get one ${p.label} back`} disabled={avail >= p.max} onClick={() => set(setAvailable(c, p, avail + 1))}>
                  +
                </button>
              </span>
            ) : (
            <Pips label={`${p.label}: ${avail} of ${p.max} left`} avail={avail}>
              {Array.from({ length: p.max }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  className={`pip ${p.kind} ${i < avail ? "on" : ""}`}
                  aria-label={i < avail ? `Use ${p.label} (${avail} left)` : `Get back ${p.label}`}
                  title={i < avail ? "Tap to use" : "Tap to get it back"}
                  onClick={() => use(p, clickPip(c, p, i), i < avail)}
                />
              ))}
            </Pips>
            )}
            <span className="pool-count">
              {avail}/{p.max}
            </span>
          </div>
        );
      })}
    </div>
  );
}
