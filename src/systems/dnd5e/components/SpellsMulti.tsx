// Spells tab of a multiclass spellcaster (PHB p164): each class knows or prepares its own spells with its own ability,
// save DC and attack, up to the spell level its own table allows; the slots are shared (the Multiclass Spellcaster
// table), Pact Magic slots kept apart. "Your spells" lists every class's spells under its name; "Learn" shows one
// class's list at a time.
import { useState } from "react";
import { ABILITY_NAMES, signed } from "../data/core";
import type { TabProps } from "../../types";
import type { Character } from "../character";
import type { Derived } from "../derive";
import { Card, Counter, Segmented } from "../../../components/ui";
import { ResourcePips } from "../../../components/ResourcePips";
import { ScoreInfo } from "../../../components/ScoreInfo";
import { RollChip } from "../../../components/Dice";
import { resources5e } from "../resources";
import { spellAttackRoll } from "../rollSpecs";
import { asClass, classDerived, classPatch } from "../multiclass";
import { LearnSpells, MySpells } from "./SpellsTab";

const LEVEL_SECTIONS = ["cantrips", "spells-1", "spells-2", "spells-3", "spells-4", "spells-5", "spells-6", "spells-7", "spells-8", "spells-9"];

export function MultiSpells({ c, d, set }: TabProps<Character, Derived>) {
  const core = "PHB14";
  const casters = d.classes.filter((k) => k.casting.SP && k.level >= k.casting.SP.startLevel);
  const views = casters.map((k, i) => {
    const vc = asClass(c, k.id);
    // the slots on the lists are the shared ones; the rest is the class's own
    const vd: Derived = { ...classDerived(d, k), slots: d.slots };
    const sec = (x: string) => (k.first ? x : `${k.id}-${x}`);
    const wizard = !!k.casting.SP?.spellbook;
    const open = vc.cantrips.length < k.casting.cantripLimit || vc.prepared.length < k.casting.preparedLimit || (wizard && vc.spellbook.length < k.casting.spellbookLimit);
    return { k, c: vc, d: vd, sec, wizard, open, set: (p: Partial<Character>) => set(classPatch(c, k.id, p)), granted: (r: { cls?: string }) => r.cls === k.id || (i === 0 && !r.cls) };
  });
  const firstOpen = views.find((v) => v.open);
  const [view, setView] = useState<"mine" | "learn">(firstOpen ? "learn" : "mine");
  const [cls, setCls] = useState((firstOpen ?? views[0]).k.id);
  const shown = views.find((v) => v.k.id === cls) ?? views[0];
  const pools = resources5e(c, d);

  return (
    <div className="stack">
      <Card todo="spellcasting" title="Spellcasting" aside={<span className="muted">{d.classLine}</span>}>
        {views.map((v) => (
          <div className="spell-class" key={v.k.id}>
            <h4>
              {v.k.def.name} {v.k.level} <span className="muted">· {ABILITY_NAMES[v.k.casting.castAbility]}</span>
            </h4>
            <div className="spell-stats">
              <div>
                <strong>{v.k.casting.spellDc}</strong>
                <span>
                  Save DC
                  <ScoreInfo b={v.k.casting.spellDcBd} inline />
                </span>
              </div>
              <div>
                <strong>
                  <RollChip spec={() => spellAttackRoll(d, "", v.k.casting.spellAttack, v.k.casting.castAbility)} label={`Roll a ${v.k.def.name.toLowerCase()} spell attack, ${signed(v.k.casting.spellAttack)}`} icon={false}>
                    {signed(v.k.casting.spellAttack)}
                  </RollChip>
                </strong>
                <span>
                  Spell attack
                  <ScoreInfo b={v.k.casting.spellAttackBd} inline />
                </span>
              </div>
              <div>
                <Counter count={v.c.cantrips.length} max={v.k.casting.cantripLimit} label="Cantrips" info={v.k.casting.cantripsBd} />
                {v.wizard && <Counter count={v.c.spellbook.length} max={v.k.casting.spellbookLimit} label="Spellbook" info={v.k.casting.spellbookBd} />}
                <Counter count={v.c.prepared.length} max={v.k.casting.preparedLimit} label={v.d.spellsKind} info={v.k.casting.preparedBd} />
              </div>
            </div>
          </div>
        ))}
        <p className="muted">
          {views.length > 1
            ? "Your spell slots come from your spellcasting classes together. Each class still picks its own spells, up to the spell level its own level allows; any slot of that level or higher can cast them."
            : "Your spell slots come from this class only."}
          {d.pactSlots ? " Pact Magic slots stay apart and come back on a short rest." : ""}
        </p>
        {pools.length > 0 && (
          <div className="in-play">
            <span className="hero-label">In play · tap to use</span>
            <ResourcePips c={c} pools={pools.filter((p) => p.kind !== "feature")} set={set} />
          </div>
        )}
      </Card>

      <div className="spell-views">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "mine", label: "Your spells" },
            { value: "learn", label: firstOpen ? "Learn spells •" : "Learn or change spells" },
          ]}
        />
        {view === "learn" && views.length > 1 && (
          <Segmented value={shown.k.id} onChange={setCls} options={views.map((v) => ({ value: v.k.id, label: `${v.k.def.name}${v.open ? " •" : ""}` }))} />
        )}
        {/* The To do list asks for these when it jumps to a class's spell list (hidden, not tabbable). */}
        {views.map((v) => (
          <button key={v.k.id} type="button" hidden tabIndex={-1} data-todo-reveals={LEVEL_SECTIONS.map(v.sec).join(" ")} onClick={() => (setView("learn"), setCls(v.k.id))} />
        ))}
        <button type="button" hidden tabIndex={-1} data-todo-reveals={views.map((v) => v.sec("your-spells")).join(" ")} onClick={() => setView("mine")} />
      </div>

      {view === "mine" ? (
        views.map((v) => (
          <section key={v.k.id} className="stack spell-class-part" aria-label={`${v.k.def.name} spells`}>
            <h3 className="hero-label">{v.k.def.name} spells</h3>
            <MySpells c={v.c} d={v.d} core={core} onLearn={() => (setView("learn"), setCls(v.k.id))} sec={v.sec} granted={v.granted} />
          </section>
        ))
      ) : (
        <LearnSpells key={shown.k.id} c={shown.c} d={shown.d} set={shown.set} core={core} always={d.spellRows.filter((r) => (r.kind === "Always" || r.kind === "Innate") && shown.granted(r))} sec={shown.sec} />
      )}
    </div>
  );
}
