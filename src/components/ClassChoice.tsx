// Level up: which class the new level goes to (multiclassing). The current classes first; other classes one step
// away ("Another class…"), the ones the scores don't allow greyed with the reason.
import { useState } from "react";
import type { ClassChoice } from "../systems/types";

export function ClassChoicePicker({ choices, pick, onPick, levels, off }: { choices: ClassChoice[]; pick?: string; onPick: (id: string) => void; levels: number; off?: string }) {
  const mine = choices.filter((x) => x.level > 0);
  const others = choices.filter((x) => x.level === 0);
  const pickedNew = others.some((x) => x.id === pick);
  const [showAll, setShowAll] = useState(pickedNew);
  const open = showAll || pickedNew;
  // none of the other classes is allowed yet: no link to a list of greyed-out cards, just the rule (phone tour 2026-12-10)
  const openCount = others.filter((x) => !x.blocked).length;
  const noneOpen = others.length > 0 && openCount === 0 && !pickedNew;
  const option = (x: ClassChoice) => (
    <button
      key={x.id}
      type="button"
      className={`mc-option${x.id === pick ? " on" : ""}`}
      aria-pressed={x.id === pick}
      disabled={!!x.blocked}
      onClick={() => onPick(x.id)}
      title={x.blocked}
    >
      <strong>{x.name}</strong>
      <small>{x.blocked ?? (x.level ? `${x.level} → ${x.level + levels}` : "New class")}</small>
    </button>
  );
  return (
    <section className="mc-choice" aria-label="Which class">
      <h4>Which class?</h4>
      <p className="muted">
        {noneOpen
          ? "A new class needs 13 in its main ability and in your current class's main ability, so this level goes to a class you have."
          : levels > 1
            ? `All ${levels} new levels go to the class you pick.`
            : "The new level can go to a class you have, or start another one."}
        {off ? ` Multiclassing is off in ${off}, so only your classes are offered.` : ""}
      </p>
      <div className="mc-options">{mine.map(option)}</div>
      {others.length > 0 &&
        !noneOpen &&
        (open ? (
          <>
            <p className="muted mc-note">A new class needs 13 in its main ability and in your current class's. It gives only some of its proficiencies, and no saving throws.</p>
            <div className="mc-options">{others.map(option)}</div>
          </>
        ) : (
          <button type="button" className="link" onClick={() => setShowAll(true)}>
            Another class… ({openCount} open to you)
          </button>
        ))}
    </section>
  );
}
