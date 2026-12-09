// The heritage card above a race's numbers on the race step (docs/lore-plan.md): its opening quote, the book's section headings as chips,
// the chosen subrace's opening line, and a few names you may hear.
import type { CSSProperties } from "react";
import { LoreSpark, LoreStory } from "../../../components/Lore";
import { RACE_LOOK, bookPage, chipsOf, firstSentences, loreOfRace, raceKeyOf, sparkText, subraceOf, useLore } from "../../../lore";

export function Heritage({ speciesId, lineageId }: { speciesId: string; lineageId?: string }) {
  const lore = loreOfRace(useLore(), speciesId);
  const key = raceKeyOf(speciesId);
  if (!lore || !key || !lore.quote?.length) return null;
  const look = RACE_LOOK[key];
  const sub = lineageId ? subraceOf(lore, speciesId, lineageId) : null;
  const pool = lore.namePools?.[0];
  const names = pool ? [pool.male[0], pool.male[1], pool.female[0], pool.family[0] ?? pool.other[0]?.names[0]].filter(Boolean) : [];
  return (
    <div key={speciesId} className="heritage preview-card" style={{ "--lore-tint": look.tint } as CSSProperties}>
      <div className="heritage-head">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={look.mark} />
        </svg>
        <strong>{lore.name}</strong>
        <span className="lab">Heritage</span>
      </div>
      <LoreSpark text={sparkText(lore)} credit={bookPage(lore)} />
      <LoreStory bare chips={chipsOf(lore)} />
      {sub && (
        <div className="heritage-sub">
          <span className="lab">Subrace</span>
          <p>{firstSentences(sub.parts[0], 1)}</p>
        </div>
      )}
      {names.length > 0 && (
        <div className="heritage-names">
          <span className="lab">Names you may hear</span>
          {names.map((n) => (
            <span key={n} className="trait-chip">
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
