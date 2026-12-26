// One class's cards on the Class tab: features and level table, skills, tools, fighting style, expertise, invocations,
// pact boon, infusions, ranger picks, subclass, Metamagic, Magical Secrets. With multiclassing the Class tab shows these
// once per class, each with the class as if it were the only one (`asClass`: its picks, its class level) and its own
// section ids (`sec`: "rogue-expertise"), so the to-dos land on the right card.
import { SKILL_IDS, skillName, type SkillId } from "../data/core";
import { ARTISAN_TOOLS, MUSICAL_INSTRUMENTS } from "../data/equipment";
import { expertiseLimit, type ClassDef } from "../data/classes";
import { FAVORED_ENEMIES, FAVORED_TERRAINS, stylesFor } from "../data2014/classes";
import { INFUSIONS, INVOCATIONS, PACT_BOONS } from "../data2014/warlock";
import { MC_PROFICIENCIES } from "../data2014/multiclass";
import type { Character } from "../character";
import type { Derived } from "../derive";
import { inBooks, onClassList } from "../rules";
import type { TabProps } from "../../types";
import { useState } from "react";
import { HighLevelCards } from "./HighLevelCards";
import { SubclassPicker } from "./SubclassPicker";
import { Card, ChipPicker, Counter, Field, Select } from "../../../components/ui";
import { SKILL_INFO } from "../data/skillInfo";
import { picksAt } from "../data/sorcerer";
import { searchFilter } from "../../../search";
import { ABILITY_NAMES } from "../data/core";

/** What a class gives when it isn't the first one (PHB p164). */
export function mcProficiencyText(CL: ClassDef): string {
  const p = MC_PROFICIENCIES[CL.id];
  if (!p) return "None";
  const what = [
    ...p.armor.map((a) => (a === "shield" ? "shields" : `${a} armor`)),
    ...(p.simple ? ["simple weapons"] : []),
    ...(p.martial ? ["martial weapons"] : []),
    ...(p.weapons ?? []),
    ...(p.tools ?? []),
    ...(p.instrument ? ["one musical instrument"] : []),
    ...(p.skills ? [`${p.skills.count} skill${p.skills.count > 1 ? "s" : ""}${p.skills.from === "class" ? ` from the ${CL.name.toLowerCase()} list` : ""}`] : []),
  ];
  return what.length ? what.join(", ") : "No proficiencies";
}

export { classDerived } from "../multiclass";

export interface ClassCardsProps extends TabProps<Character, Derived> {
  /** This class's section id for a card ("expertise", or "rogue-expertise" for an added class). */
  sec: (s: string) => string;
  /** The first class (saving throws, all its proficiencies) or an added one. */
  first: boolean;
  /** The character has two or more classes. */
  multi: boolean;
  /** The whole character's sheet (skills from every class). */
  whole: Derived;
  /** Multiclassing: the subclass preview's sheet with a patch on this class. */
  previewWith?: (patch: Partial<Character>) => Derived;
}


export function ClassCards(props: ClassCardsProps) {
  const { c, d, set, books, sec, first, multi, whole } = props;
  const R = d.rules;
  const CL = d.cls;
  const grantedElsewhere = whole.skills.filter((s) => s.proficient && !s.sources.includes(CL.name)).map((s) => s.id);
  const subclasses = CL.subclasses.filter((s) => inBooks(books, s.book));
  const metamagic = (CL.sorcery?.metamagic ?? []).filter((m) => inBooks(books, m.book));
  const features = CL.features.filter((f) => inBooks(books, f.book));
  const sub = d.subclass;
  // an added class: only the skills (and instrument) of the multiclass table
  const mc = first ? undefined : MC_PROFICIENCIES[CL.id];
  const skillCount = first ? CL.skills.count : (mc?.skills?.count ?? 0);
  const skillAny = first ? CL.skills.from === "any" : mc?.skills?.from === "any";
  const skillPool: SkillId[] = skillAny || CL.skills.from === "any" ? SKILL_IDS : CL.skills.from;
  const toolCount = first ? (CL.toolChoice?.count ?? 0) : mc?.instrument ? 1 : 0;
  const SP = CL.spell;
  const levels = Array.from({ length: Math.max(CL.maxLevel, c.level) }, (_, i) => i + 1);
  const tashaOk = books.includes("TCE");
  const proficientSkills = whole.skills.filter((s) => s.proficient).map((s) => s.id);

  return (
    <>
      <Card todo={sec("class-features")} title={multi ? `${CL.name} ${c.level}` : `${CL.name} (${c.edition} rules)`} aside={<span className="muted">Hit Die d{CL.hitDie} · {first ? `Saves ${CL.saves.join(", ")}` : "No saving throws (not your first class)"}</span>}>
        <p className="lead">{CL.summary}</p>
        {first ? (
          <dl className="prof-list">
            {/* the class's own; the whole character's list (race, background, feats too) is on Skills & Languages */}
            <dt>Armor</dt>
            <dd>{CL.armor.map((a) => (a === "shield" ? "shields" : `${a} armor`)).join(", ") || "None"}</dd>
            <dt>Weapons</dt>
            <dd>{CL.weaponText || "None"}</dd>
            <dt>Tools</dt>
            <dd>{[...CL.tools, ...(CL.toolChoice ? [CL.toolChoice.label] : [])].join(", ") || "None"}</dd>
            <dt>Raise first</dt>
            <dd>{CL.primary}</dd>
          </dl>
        ) : (
          <dl className="prof-list">
            <dt>Gives you</dt>
            <dd>{mcProficiencyText(CL)}</dd>
            <dt>Raise first</dt>
            <dd>{CL.primary}</dd>
          </dl>
        )}
        <details className="level-table-wrap">
          <summary>What you get at each level</summary>
        <table className="level-table">
          <thead>
            <tr>
              <th>Level</th>
              {!multi && <th>PB</th>}
              <th>Features</th>
              {CL.sorcery && <th>SP</th>}
              {SP && <th>Cantrips</th>}
              {SP && <th>{SP.label}</th>}
              {SP && !multi && <th>Slots</th>}
            </tr>
          </thead>
          <tbody>
            {levels.map((l) => (
              <tr key={l} className={l === c.level ? "current" : l > c.level ? "future" : ""}>
                <td>{l}</td>
                {!multi && <td>+{2 + Math.floor((l - 1) / 4)}</td>}
                <td>{features.filter((f) => f.level === l && !f.replaces).map((f) => f.name).join(", ")}</td>
                {CL.sorcery && <td>{CL.sorcery.points[l] || "—"}</td>}
                {SP && <td>{SP.cantrips[l] || "—"}</td>}
                {SP && <td>{l < SP.startLevel ? "—" : SP.table ? SP.table[l] : `${ABILITY_NAMES[SP.ability].slice(0, 3).toUpperCase()} mod + ${SP.formula === "half" ? "½ " : ""}level`}</td>}
                {SP && !multi && <td>{l < SP.startLevel ? "—" : SP.slots[l].map((n, i) => (n ? `${n}×${i + 1}` : "")).filter(Boolean).join(" ") + (SP.pact ? " (pact)" : "")}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        </details>
      </Card>

      {skillCount > 0 && (
      <Card todo={sec("class-skills")} title={`${CL.name} skills`} aside={<Counter count={c.classSkills.length} max={skillCount} label="Chosen" />}>
        <p className="muted">{skillAny ? `Choose any ${skillCount === 1 ? "skill" : `${skillCount} skills`}.` : `Choose ${skillCount} from the ${CL.name.toLowerCase()} list.`}</p>
        <ChipPicker
          options={skillPool.map((s) => ({ value: s, label: skillName(s), hint: SKILL_INFO[s] }))}
          selected={c.classSkills}
          max={skillCount}
          locked={grantedElsewhere.filter((s) => !c.classSkills.includes(s))}
          lockedLabel={`from ${R.speciesWord.toLowerCase()}/background`}
          onChange={(classSkills) => set({ classSkills })}
        />
      </Card>
      )}

      {CL.toolChoice && toolCount > 0 && (
        <Card todo={sec("tools")} title="Tool proficiencies" aside={<Counter count={c.classTools.filter(Boolean).length} max={toolCount} label="Chosen" />}>
          <p className="muted">{first ? CL.toolChoice.label : "One musical instrument of your choice"}.</p>
          <ChipPicker
            options={(CL.toolChoice.pool === "instrument" ? MUSICAL_INSTRUMENTS : CL.toolChoice.pool === "artisan" ? ARTISAN_TOOLS : [...ARTISAN_TOOLS, ...MUSICAL_INSTRUMENTS]).map((t) => ({ value: t, label: t }))}
            selected={c.classTools}
            max={toolCount}
            onChange={(classTools) => set({ classTools })}
          />
        </Card>
      )}

      {CL.fightingStyle && c.level >= CL.fightingStyle.level && (
        <Card todo={sec("fighting-style")} title="Fighting Style" aside={<span className="muted">Pick one</span>}>
          <div className="option-grid compact">
            {stylesFor(CL).filter((s) => inBooks(books, s.book)).map((s) => (
              <button type="button" key={s.id} className={`option ${c.fightingStyle === s.id ? "on" : ""}`} aria-pressed={c.fightingStyle === s.id} onClick={() => set({ fightingStyle: s.id, styleCantrips: [] })}>
                <strong>
                  {s.name} {s.book !== "PHB14" && <span className="pill">{s.book}</span>}
                </strong>
                <span>{s.text}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {CL.id === "fighter" && c.subclass === "champion" && c.level >= 10 && (
        <Card todo={sec("fighting-style-2")} title="Additional Fighting Style" aside={<span className="muted">Pick one more</span>}>
          <div className="option-grid compact">
            {stylesFor(CL)
              .filter((s) => inBooks(books, s.book) && s.id !== c.fightingStyle)
              .map((s) => (
                <button type="button" key={s.id} className={`option ${c.fightingStyle2 === s.id ? "on" : ""}`} aria-pressed={c.fightingStyle2 === s.id} onClick={() => set({ fightingStyle2: s.id })}>
                  <strong>{s.name}</strong>
                  <span>{s.text}</span>
                </button>
              ))}
          </div>
        </Card>
      )}

      {(c.fightingStyle === "blessedWarrior" || c.fightingStyle === "druidicWarrior") && CL.fightingStyle && c.level >= CL.fightingStyle.level && (
        <Card todo={sec("style-cantrips")} title={c.fightingStyle === "blessedWarrior" ? "Blessed Warrior cantrips" : "Druidic Warrior cantrips"} aside={<Counter count={c.styleCantrips.length} max={2} label="Chosen" />}>
          <ChipPicker
            options={R.spells.filter((s) => s.level === 0 && onClassList(s, c.fightingStyle === "blessedWarrior" ? "cleric" : "druid", books)).map((s) => ({ value: s.name, label: s.name }))}
            selected={c.styleCantrips}
            max={2}
            onChange={(styleCantrips) => set({ styleCantrips })}
          />
        </Card>
      )}

      {CL.expertise && c.level >= CL.expertise.level && (
        <Card todo={sec("expertise")} title="Expertise" aside={<Counter count={c.expertise.length} max={expertiseLimit(CL, c.level)} label="Chosen" />}>
          <p className="muted">
            Double your Proficiency Bonus for {expertiseLimit(CL, c.level)} of your skill proficiencies{CL.expertise.thieves ? " (thieves' tools can be one of them)" : ""}. Pick your skills first.
          </p>
          {c.level >= CL.expertise.level && (
            <ChipPicker
              options={[...proficientSkills.map((s) => ({ value: s as string, label: skillName(s), hint: SKILL_INFO[s] })), ...(CL.expertise.thieves ? [{ value: "thieves", label: "Thieves' Tools" }] : [])]}
              selected={c.expertise}
              max={expertiseLimit(CL, c.level)}
              onChange={(expertise) => set({ expertise })}
            />
          )}
        </Card>
      )}

      {d.secretsLimit > 0 && <SecretsCard c={c} d={d} set={set} books={books} sec={sec} />}
      <HighLevelCards c={c} d={d} set={set} books={books} sec={sec} />

      {CL.invocations && (CL.invocations[c.level] ?? 0) > 0 && (
        <Card todo={sec("invocations")} title="Eldritch Invocations" aside={<Counter count={c.invocations.length} max={CL.invocations[c.level]} label="Known" />}>
          <div className="option-grid compact">
            {INVOCATIONS.filter((x) => inBooks(books, x.book) && (!x.level || x.level <= c.level || c.invocations.includes(x.id))).map((x) => {
              const on = c.invocations.includes(x.id);
              const needs = [x.level && `warlock ${x.level}`, x.eldritchBlast && "Eldritch Blast", x.pact && `Pact of the ${x.pact[0].toUpperCase() + x.pact.slice(1)}`, x.hex && "Hex or a curse feature"].filter(Boolean).join(", ");
              const unmet = (!!x.level && c.level < x.level) || (x.eldritchBlast && !c.cantrips.includes("Eldritch Blast")) || (!!x.pact && c.pactBoon !== x.pact) || (!!x.hex && !c.prepared.includes("Hex") && c.subclass !== "hexblade");
              return (
                <button
                  type="button"
                  key={x.id}
                  className={`option ${on ? "on" : ""}`}
                  aria-pressed={on}
                  disabled={c.level < 2 || (!on && (unmet || c.invocations.length >= CL.invocations![c.level]))}
                  onClick={() => set({ invocations: on ? c.invocations.filter((i) => i !== x.id) : [...c.invocations, x.id] })}
                >
                  <strong>
                    {x.name} {x.book !== "PHB14" && <span className="pill">{x.book}</span>}
                  </strong>
                  <span>{x.text}</span>
                  {needs && <small className="muted">Needs {needs}</small>}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {CL.pactBoonLevel && c.level >= CL.pactBoonLevel && (
        <Card todo={sec("pact-boon")} title="Pact Boon">
          <div className="option-grid compact">
            {PACT_BOONS.filter((b) => inBooks(books, b.book)).map((b) => (
              <button type="button" key={b.id} className={`option ${c.pactBoon === b.id ? "on" : ""}`} aria-pressed={c.pactBoon === b.id} onClick={() => set({ pactBoon: b.id })}>
                <strong>{b.name}</strong>
                <span>{b.text}</span>
              </button>
            ))}
          </div>
          {c.pactBoon === "tome" && c.level >= CL.pactBoonLevel && (
            <>
              <h4>Book of Shadows: three cantrips from any class</h4>
              <ChipPicker options={R.spells.filter((s) => s.level === 0 && inBooks(books, s.book)).map((s) => ({ value: s.name, label: s.name }))} selected={c.tomeCantrips} max={3} onChange={(tomeCantrips) => set({ tomeCantrips })} />
            </>
          )}
        </Card>
      )}

      {CL.infusions && (CL.infusions[c.level] ?? 0) > 0 && (
        <Card todo={sec("infusions")} title="Infusions" aside={<Counter count={c.infusions.length} max={CL.infusions[c.level]} label="Known" />}>
          <div className="option-grid compact">
            {INFUSIONS.filter((x) => !x.level || x.level <= c.level || c.infusions.includes(x.id)).map((x) => {
              const on = c.infusions.includes(x.id);
              return (
                <button type="button" key={x.id} className={`option ${on ? "on" : ""}`} aria-pressed={on} disabled={c.level < 2 || (!on && (c.infusions.length >= CL.infusions![c.level] || (!!x.level && c.level < x.level)))} onClick={() => set({ infusions: on ? c.infusions.filter((i) => i !== x.id) : [...c.infusions, x.id] })}>
                  <strong>{x.name}</strong>
                  <span>{x.text}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {(CL.choices?.includes("favoredEnemy") || CL.choices?.includes("naturalExplorer")) && (
        <Card todo={sec("ranger")} title="Ranger: Favored Enemy & Natural Explorer">
          {tashaOk && (
            <label className="check wrap">
              <input type="checkbox" checked={c.rangerTasha} onChange={(e) => set({ rangerTasha: e.target.checked })} /> Use Tasha's optional replacements instead: Favored Foe (extra 1d4 damage on a marked creature) and Deft Explorer (expertise in one skill, two languages). Most players find these stronger in play.
            </label>
          )}
          {c.rangerTasha && tashaOk ? (
            <div className="grid-3">
              <Field label="Deft Explorer: expertise skill" hint="A skill you're proficient in.">
                <Select
                  value={c.deftExpertise}
                  options={[
                    { value: "", label: "Choose…" },
                    // a pick that lost its proficiency stays visible, so the to-do's "Show me where" lands on it (feedback 2026-11-17)
                    ...(c.deftExpertise && !proficientSkills.includes(c.deftExpertise as SkillId) ? [{ value: c.deftExpertise, label: `${skillName(c.deftExpertise as SkillId)} · not proficient now`, disabled: true }] : []),
                    ...proficientSkills.map((s) => ({ value: s as string, label: skillName(s), hint: SKILL_INFO[s] })),
                  ]}
                  onChange={(deftExpertise) => set({ deftExpertise })}
                />
              </Field>
            </div>
          ) : (
            <div className="grid-3">
              <Field label="Favored enemy" hint="You also learn one language your favored enemy speaks.">
                <Select value={c.favoredEnemy} options={[{ value: "", label: "Choose…" }, ...FAVORED_ENEMIES.map((e) => ({ value: e, label: e }))]} onChange={(favoredEnemy) => set({ favoredEnemy })} />
              </Field>
              <Field label="Favored terrain">
                <Select value={c.favoredTerrain} options={[{ value: "", label: "Choose…" }, ...FAVORED_TERRAINS.map((e) => ({ value: e, label: e }))]} onChange={(favoredTerrain) => set({ favoredTerrain })} />
              </Field>
              {c.level >= 6 && (
                <>
                  <Field label="Second favored enemy (6th)" hint="And one more language it speaks.">
                    <Select value={c.favoredEnemy2} options={[{ value: "", label: "Choose…" }, ...FAVORED_ENEMIES.filter((e) => e !== c.favoredEnemy).map((e) => ({ value: e, label: e }))]} onChange={(favoredEnemy2) => set({ favoredEnemy2 })} />
                  </Field>
                  <Field label="Second favored terrain (6th)">
                    <Select value={c.favoredTerrain2} options={[{ value: "", label: "Choose…" }, ...FAVORED_TERRAINS.filter((e) => e !== c.favoredTerrain).map((e) => ({ value: e, label: e }))]} onChange={(favoredTerrain2) => set({ favoredTerrain2 })} />
                  </Field>
                </>
              )}
              {c.level >= 10 && (
                <Field label="Third favored terrain (10th)">
                  <Select value={c.favoredTerrain3} options={[{ value: "", label: "Choose…" }, ...FAVORED_TERRAINS.filter((e) => e !== c.favoredTerrain && e !== c.favoredTerrain2).map((e) => ({ value: e, label: e }))]} onChange={(favoredTerrain3) => set({ favoredTerrain3 })} />
                </Field>
              )}
              {c.level >= 14 && (
                <Field label="Third favored enemy (14th)" hint="And one more language it speaks.">
                  <Select value={c.favoredEnemy3} options={[{ value: "", label: "Choose…" }, ...FAVORED_ENEMIES.filter((e) => e !== c.favoredEnemy && e !== c.favoredEnemy2).map((e) => ({ value: e, label: e }))]} onChange={(favoredEnemy3) => set({ favoredEnemy3 })} />
                </Field>
              )}
            </div>
          )}
        </Card>
      )}

      {CL.subclasses.length > 0 && c.level >= CL.subclassLevel ? (
        <Card todo={sec("subclass")} title={CL.subclassLabel}>
          {subclasses.length > 0 && <SubclassPicker {...props} previewWith={props.previewWith} />}
          {sub && d.subclassActive && sub.options && (
            <div className="grid-3">
              <Field label={sub.optionLabel ?? "Option"} hint={d.subOption?.text ?? (d.subOption?.spell ? `Grants ${d.subOption.spell}.` : undefined)}>
                <Select
                  value={c.subclassOption}
                  options={[{ value: "", label: "Choose…" }, ...sub.options.map((o) => ({ value: o.id, label: o.name + (o.spell ? ` — ${o.spell}` : "") }))]}
                  onChange={(subclassOption) => set({ subclassOption })}
                />
              </Field>
            </div>
          )}
          {sub && d.subclassActive && sub.skillChoice && (
            <>
              <h4>
                {sub.name}: {sub.skillChoice.expertise ? "skills with expertise" : "skill"}
              </h4>
              <ChipPicker
                options={sub.skillChoice.from.map((s) => ({ value: s, label: skillName(s), hint: SKILL_INFO[s] }))}
                selected={c.subclassSkills}
                max={sub.skillChoice.count}
                locked={grantedElsewhere.filter((s) => !c.subclassSkills.includes(s) && !d.skills.find((x) => x.id === s)?.sources.includes(sub.name))}
                onChange={(subclassSkills) => set({ subclassSkills })}
              />
            </>
          )}
          {sub && d.subclassActive && sub.cantripOptions && (
            <div className="grid-3">
              <Field label={`${sub.name}: bonus cantrip`}>
                <Select value={c.subclassCantrip} options={[{ value: "", label: "Choose…" }, ...sub.cantripOptions.map((n) => ({ value: n, label: n }))]} onChange={(subclassCantrip) => set({ subclassCantrip })} />
              </Field>
            </div>
          )}
          {sub && d.subclassActive &&
            sub.picks?.groups
              ?.filter((g) => c.level >= g.level)
              .map((g) => {
                const inGroup = sub.picks!.options.filter((o) => o.group === g.id);
                const others = c.subclassPicks.filter((p) => !inGroup.some((o) => o.id === p));
                return (
                  <div key={g.id}>
                    <h4>
                      {g.label} <Counter count={c.subclassPicks.length - others.length} max={1} label="Chosen" />
                    </h4>
                    <div className="option-grid compact">
                      {inGroup.map((o) => {
                        const on = c.subclassPicks.includes(o.id);
                        return (
                          <button type="button" key={o.id} className={`option ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set({ subclassPicks: on ? others : [...others, o.id] })}>
                            <strong>{o.name}</strong>
                            <span>{o.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          {sub && d.subclassActive && sub.picks && !sub.picks.groups && (
            <>
              <h4>
                {sub.picks.label} <Counter count={c.subclassPicks.length} max={picksAt(sub.picks, c.level)} label="Chosen" />
              </h4>
              <div className="option-grid compact">
                {sub.picks.options.filter((o) => !o.level || o.level <= c.level || c.subclassPicks.includes(o.id)).map((o) => {
                  const on = c.subclassPicks.includes(o.id);
                  return (
                    <button type="button" key={o.id} className={`option ${on ? "on" : ""}`} aria-pressed={on} disabled={!on && (c.subclassPicks.length >= picksAt(sub.picks, c.level) || (!!o.level && c.level < o.level))} onClick={() => set({ subclassPicks: on ? c.subclassPicks.filter((p) => p !== o.id) : [...c.subclassPicks, o.id] })}>
                      <strong>{o.name}</strong>
                      <span>{o.text}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {sub && d.subclassActive && sub.cantripChoice && (
            <div className="grid-3">
              <Field label={`${sub.name}: ${sub.cantripChoice} cantrip`} hint="Doesn't count against your cantrips known.">
                <Select
                  value={c.subclassCantrip}
                  options={[{ value: "", label: "Choose…" }, ...R.spells.filter((s) => s.level === 0 && onClassList(s, sub.cantripChoice!, books)).map((s) => ({ value: s.name, label: s.name }))]}
                  onChange={(subclassCantrip) => set({ subclassCantrip })}
                />
              </Field>
            </div>
          )}
        </Card>
      ) : null}

      {CL.sorcery && c.level >= d.metamagicLevel && (
        <Card todo={sec("metamagic")}
          title="Metamagic"
          aside={<Counter count={c.metamagic.length} max={d.metamagicLimit} label="Known" />}
        >
          <div className="option-grid compact">
            {metamagic.map((m) => {
              const on = c.metamagic.includes(m.id);
              const full = c.metamagic.length >= d.metamagicLimit;
              return (
                <button
                  type="button"
                  key={m.id}
                  className={`option ${on ? "on" : ""}`}
                  disabled={c.level < d.metamagicLevel || (!on && full)}
                  aria-pressed={on}
                  onClick={() => set({ metamagic: on ? c.metamagic.filter((x) => x !== m.id) : [...c.metamagic, m.id] })}
                >
                  <strong>
                    {m.name} <span className="pill">{m.cost}</span>
                  </strong>
                  <span>{m.text}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

    </>
  );
}

/** Magical Secrets: spells from any class's list (of a level the bard can cast, or cantrips), found by search. */
function SecretsCard({ c, d, set, books, sec }: { c: Character; d: Derived; set: (p: Partial<Character>) => void; books: string[]; sec: (s: string) => string }) {
  const R = d.rules;
  const [q, setQ] = useState("");
  const maxLevel = d.maxSpellLevel;
  const known = new Set([...c.cantrips, ...c.prepared]);
  const pool = R.spells.filter((s) => s.level <= maxLevel && inBooks(books, s.book) && (s.sorcerer || (s.lists ?? []).length > 0) && !known.has(s.name));
  const classesOf = (s: (typeof pool)[number]) =>
    [...new Set([...(s.sorcerer ? ["Sorcerer"] : []), ...(s.lists ?? []).map((l) => l.split("@")[0])].map((x) => x[0].toUpperCase() + x.slice(1)))].join(", ");
  const found = q.trim() ? pool.filter(searchFilter(q, pool, (s) => [s.name, s.school, classesOf(s)])).filter((s) => !c.secrets.includes(s.name)).slice(0, 12) : [];
  const full = c.secrets.length >= d.secretsLimit;
  return (
    <Card todo={sec("secrets")} title="Magical Secrets" aside={<Counter count={c.secrets.length} max={d.secretsLimit} label="Chosen" />}>
      <p className="muted">Spells from any class's list, of a level you can cast, or cantrips. They count as bard spells for you.</p>
      {c.secrets.length > 0 && (
        <div className="chip-picker">
          {c.secrets.map((n) => (
            <button type="button" key={n} className="chip on" aria-pressed="true" title="Remove" onClick={() => set({ secrets: c.secrets.filter((x) => x !== n) })}>
              {n} ×
            </button>
          ))}
        </div>
      )}
      {!full && (
        <>
          <input className="search" type="search" value={q} placeholder="Search any class's spells: fireball, counterspell…" aria-label="Search spells for Magical Secrets" onChange={(e) => setQ(e.target.value)} />
          {found.length > 0 && (
            <div className="option-grid compact">
              {found.map((s) => (
                <button type="button" key={s.name} className="option" onClick={() => (set({ secrets: [...c.secrets, s.name] }), setQ(""))}>
                  <strong>{s.name}</strong>
                  <span className="muted">
                    {s.level === 0 ? "Cantrip" : `${["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"][s.level]} level`} · {classesOf(s)}
                  </span>
                  <span>{s.desc}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
