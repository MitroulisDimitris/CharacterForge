import { ABILITY_NAMES, SKILL_IDS, mod, skillName, type SkillId } from "../data/core";
import { ARTISAN_TOOLS, MUSICAL_INSTRUMENTS } from "../data/equipment";
import { expertiseLimit, type ClassDef } from "../data/classes";
import { FAVORED_ENEMIES, FAVORED_TERRAINS, stylesFor } from "../data2014/classes";
import { INFUSIONS, INVOCATIONS, PACT_BOONS } from "../data2014/warlock";
import type { Character } from "../character";
import type { Derived } from "../derive";
import { inBooks, onClassList } from "../rules";
import type { TabProps } from "../../types";
import { Fragment, useRef, useState, type CSSProperties } from "react";
import { CLASS_PROFILES, STRENGTH_AXES } from "../data2014/profiles";
import { PreviewHead, WithPreview, useHover } from "./Preview";
import { SubclassPicker } from "./SubclassPicker";
import { Radar } from "../../../components/Radar";
import { Card, ChipPicker, Counter, Field, Select } from "../../../components/ui";
import { SKILL_INFO } from "../data/skillInfo";
import { picksAt } from "../data/sorcerer";
import { searchFilter } from "../../../search";
import { bookPage, chipsOf, classIcon, loreOfClass, sparkText, useLore } from "../../../lore";
import { LoreSpark, LoreStory } from "../../../components/Lore";
import { LazyScreen, lazyNamed } from "../../../lazy";
import { AskAldric } from "../../../components/AldricStrip";
import { CLASS_QUESTIONS, matchClasses, type HelperAnswers } from "../data2014/helper";

const Innkeeper = lazyNamed(() => import("./Innkeeper"), "Innkeeper");

/** Everything a class choice resets (picks that belong to the old class). */
export const classResetPatch = (cls: ClassDef, level: number): Partial<Character> => ({
  cls: cls.id,
  subclass: "",
  subclassOption: "",
  classSkills: [],
  cantrips: [],
  prepared: [],
  spellbook: [],
  metamagic: [],
  fightingStyle: "",
  expertise: [],
  favoredEnemy: "",
  favoredTerrain: "",
  favoredEnemy2: "",
  favoredTerrain2: "",
  favoredTerrain3: "",
  fightingStyle2: "",
  deftExpertise: "",
  classTools: [],
  subclassSkills: [],
  subclassCantrip: "",
  subclassPicks: [],
  invocations: [],
  pactBoon: "",
  tomeCantrips: [],
  infusions: [],
  styleCantrips: [],
  equipPicks: {},
  level: Math.min(level, cls.maxLevel),
});

/** A class's strengths chart and key facts (the preview panel on PC, inline under the picked class on phones). */
function ClassProfileCard({ k, previewing, small, onDone }: { k: ClassDef; previewing: boolean; small?: boolean; onDone?: () => void }) {
  const prof = CLASS_PROFILES[k.id];
  const lore = loreOfClass(useLore(), k.id);
  if (!prof) return null;
  const best = STRENGTH_AXES.map((n, i) => [n, prof.strengths[i]] as const)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 2);
  const second = [...prof.strengths].sort((x, y) => y - x)[1];
  return (
    <div className={`preview-card ${small ? "cls-inline" : ""}`} style={{ "--class-color": prof.color } as CSSProperties}>
      {!small && <PreviewHead title={k.name} previewing={previewing} />}
      {lore && <LoreSpark key={`spark-${k.id}`} text={sparkText(lore)} credit={bookPage(lore)} icon={classIcon(k.id)} />}
      {!small && lore && <LoreStory key={`story-${k.id}`} title={`Meet the ${k.name}`} chips={chipsOf(lore)} />}
      <Radar
        axes={[...STRENGTH_AXES]}
        values={prof.strengths}
        max={10}
        color={prof.color}
        width={small ? 270 : 380}
        height={small ? 220 : 310}
        ariaLabel={`${k.name} strengths: ${STRENGTH_AXES.map((n, i) => `${n} ${prof.strengths[i]}`).join(", ")}`}
        label={(i) => (
          <>
            <div className={`radar-num big ${prof.strengths[i] >= second && prof.strengths[i] > 0 ? "strong" : ""}`}>{prof.strengths[i]}</div>
            <div className="radar-axis">{STRENGTH_AXES[i]}</div>
          </>
        )}
      />
      <div className="chip-row">
        <span className="muted small-text">Best at</span>
        {best.map(([n]) => (
          <span key={n} className="best-chip">
            {n}
          </span>
        ))}
      </div>
      <p className="small-text">{prof.plays}</p>
      <div className="mini-stats">
        <div>
          <span>Hit die</span>
          <strong>d{k.hitDie}</strong>
        </div>
        <div>
          <span>Main ability</span>
          <strong>{k.recommended[0]}</strong>
        </div>
        <div>
          <span>For beginners</span>
          <strong className={`easy-${prof.beginner.toLowerCase()}`}>{prof.beginner}</strong>
        </div>
      </div>
      {small ? (
        <button type="button" className="btn primary cls-done" onClick={onDone}>
          Continue with {k.name}
        </button>
      ) : (
        <span className="muted tiny-text">A rough guide to each class's strengths, not a rule.</span>
      )}
    </div>
  );
}

/**
 * Class picker (2014): one card per class, with its role in plain words.
 * PC: a preview panel beside the cards. Phones (user, 2026-11-17): one tap picks a class and opens
 * its chart under it; "Continue with …" (or coming back with a class chosen) folds the list to one line.
 */
export function ClassPicker({ c, d, set, books }: TabProps<Character, Derived>) {
  const classes = d.rules.classes.filter((k) => inBooks(books, k.book));
  const { hover, bind } = useHover<string>();
  const shownId = hover ?? c.cls;
  const shown = classes.find((k) => k.id === shownId) ?? classes[0];
  const picked = classes.find((k) => k.id === c.cls);
  const [browsing, setBrowsing] = useState(!picked);
  const [details, setDetails] = useState(true);
  const top = useRef<HTMLDivElement>(null);
  const folded = !!picked && !browsing;
  // "Help me choose": Aldric's answers are saved on the character (reopening goes straight to the matches, and the
  // subclass helper at level-up reuses them).
  const answers: HelperAnswers = Object.fromEntries(CLASS_QUESTIONS.map((x) => [x.id, c.helper?.[x.id]]).filter(([, v]) => v));
  const setAnswers = (a: HelperAnswers) => set({ helper: { ...c.helper, ...a } });
  const [talking, setTalking] = useState(false);
  const [marked, setMarked] = useState(() => Object.keys(answers).length > 0);
  const suits = marked && Object.keys(answers).length ? new Set(matchClasses(answers, classes.map((k) => k.id)).map((m) => m.id)) : null;
  const done = () => {
    setBrowsing(false);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  return (
    <div ref={top} className="class-picker">
      {picked && folded && (
        <div className="cls-folded" style={{ "--class-color": CLASS_PROFILES[picked.id]?.color } as CSSProperties}>
          <span className="cls-dot" aria-hidden="true" />
          <div>
            <span className="hero-label">Your class</span>
            <strong>
              {picked.name}{" "}
              <span className="cls-folded-sub">
                d{picked.hitDie} · {picked.recommended[0]}
              </span>
            </strong>
          </div>
          <button type="button" className="btn ghost" onClick={() => (setBrowsing(true), setDetails(false))}>
            Change
          </button>
        </div>
      )}
      {!folded && (
        <div className="aldric-row">
          <AskAldric again={!!suits} onClick={() => setTalking(true)} />
          {suits && (
            <button type="button" className="btn ghost aldric-hide" onClick={() => setMarked(false)}>
              Hide his picks
            </button>
          )}
        </div>
      )}
      {talking && (
        <LazyScreen inline fallback={null}>
          <Innkeeper
            classes={classes}
            answers={answers}
            onAnswers={(a) => (setAnswers(a), setMarked(true))}
            onClose={() => setTalking(false)}
            onChoose={(id) => {
              const k = classes.find((x) => x.id === id);
              if (k && k.id !== c.cls) set(classResetPatch(k, c.level));
              setTalking(false);
              setBrowsing(true);
              setDetails(true);
            }}
          />
        </LazyScreen>
      )}
      <WithPreview panel={<ClassProfileCard k={shown} previewing={!!hover && hover !== c.cls} />}>
        <div className={`option-grid compact-classes ${folded ? "folded" : ""}`}>
          {classes.map((k) => {
            const kp = CLASS_PROFILES[k.id];
            const on = c.cls === k.id;
            return (
              <Fragment key={k.id}>
                <button
                  type="button"
                  className={`option ${on ? "on" : ""}`}
                  aria-pressed={on}
                  style={kp ? ({ "--class-color": kp.color } as CSSProperties) : undefined}
                  onClick={() => {
                    if (on) setDetails((x) => !x);
                    else {
                      set(classResetPatch(k, c.level));
                      setDetails(true);
                    }
                  }}
                  {...bind(k.id)}
                >
                  <strong>
                    {k.name} <span className="pill">d{k.hitDie}</span>
                    {k.book !== "PHB14" && <span className="pill">{k.book}</span>}
                    {suits?.has(k.id) && <span className="fit-tag">Suits you</span>}
                  </strong>
                  <span>{k.summary}</span>
                  <small className="muted">
                    Main ability: {k.primary}
                    {k.spell ? ` · Spells from level ${k.spell.startLevel}` : " · No spells"}
                  </small>
                </button>
                {on && details && <ClassProfileCard k={k} previewing={false} small onDone={done} />}
              </Fragment>
            );
          })}
        </div>
      </WithPreview>
    </div>
  );
}

export function ClassTab(props: TabProps<Character, Derived>) {
  const { c, d, set, books } = props;
  const R = d.rules;
  const CL = d.cls;
  const is2014 = c.edition === "2014";
  const grantedElsewhere = d.skills.filter((s) => s.proficient && !s.sources.includes(CL.name)).map((s) => s.id);
  const conMod = mod(d.scores.CON);
  const avgHp = CL.hitDie / 2 + 1;
  const subclasses = CL.subclasses.filter((s) => inBooks(books, s.book));
  const metamagic = (CL.sorcery?.metamagic ?? []).filter((m) => inBooks(books, m.book));
  const features = CL.features.filter((f) => inBooks(books, f.book));
  const sub = d.subclass;
  const skillPool: SkillId[] = CL.skills.from === "any" ? SKILL_IDS : CL.skills.from;
  const SP = CL.spell;
  const levels = Array.from({ length: Math.max(CL.maxLevel, c.level) }, (_, i) => i + 1);
  const tashaOk = books.includes("TCE");
  const proficientSkills = d.skills.filter((s) => s.proficient).map((s) => s.id);

  return (
    <div className="stack">
      {/* The class is picked at level 1; past that, changing it would mean multiclassing (not supported). */}
      {is2014 && c.level === 1 && (
        <Card todo="class" title="Class" aside={<span className="muted">Changing it clears your class choices</span>}>
          <ClassPicker {...props} />
          <p className="credits muted">Class icons: Delapouite and Lorc, game-icons.net (CC BY 3.0).</p>
        </Card>
      )}

      <Card todo="class-features" title={`${CL.name} (${c.edition} rules)`} aside={<span className="muted">Hit Die d{CL.hitDie} · Saves {CL.saves.join(", ")}</span>}>
        <p className="lead">{CL.summary}</p>
        <dl className="prof-list">
          <dt>Armor</dt>
          <dd>{d.armorText}</dd>
          <dt>Weapons</dt>
          <dd>{d.weaponText}</dd>
          <dt>Tools</dt>
          <dd>{d.tools || "None"}</dd>
          <dt>Raise first</dt>
          <dd>{CL.primary}</dd>
        </dl>
        <details className="level-table-wrap">
          <summary>What you get at each level</summary>
        <table className="level-table">
          <thead>
            <tr>
              <th>Level</th>
              <th>PB</th>
              <th>Features</th>
              {CL.sorcery && <th>SP</th>}
              {SP && <th>Cantrips</th>}
              {SP && <th>{SP.label}</th>}
              {SP && <th>Slots</th>}
            </tr>
          </thead>
          <tbody>
            {levels.map((l) => (
              <tr key={l} className={l === c.level ? "current" : l > c.level ? "future" : ""}>
                <td>{l}</td>
                <td>+{2 + Math.floor((l - 1) / 4)}</td>
                <td>{features.filter((f) => f.level === l && !f.replaces).map((f) => f.name).join(", ")}</td>
                {CL.sorcery && <td>{CL.sorcery.points[l] || "—"}</td>}
                {SP && <td>{SP.cantrips[l] || "—"}</td>}
                {SP && <td>{l < SP.startLevel ? "—" : SP.table ? SP.table[l] : `${ABILITY_NAMES[SP.ability].slice(0, 3).toUpperCase()} mod + ${SP.formula === "half" ? "½ " : ""}level`}</td>}
                {SP && <td>{l < SP.startLevel ? "—" : SP.slots[l].map((n, i) => (n ? `${n}×${i + 1}` : "")).filter(Boolean).join(" ") + (SP.pact ? " (pact)" : "")}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        </details>
      </Card>

      <Card todo="class-skills" title={`${CL.name} skills`} aside={<Counter count={c.classSkills.length} max={CL.skills.count} label="Chosen" />}>
        <p className="muted">{CL.skills.from === "any" ? `Choose any ${CL.skills.count} skills.` : `Choose ${CL.skills.count} from the ${CL.name.toLowerCase()} list.`}</p>
        <ChipPicker
          options={skillPool.map((s) => ({ value: s, label: skillName(s), hint: SKILL_INFO[s] }))}
          selected={c.classSkills}
          max={CL.skills.count}
          locked={grantedElsewhere.filter((s) => !c.classSkills.includes(s))}
          lockedLabel={`from ${R.speciesWord.toLowerCase()}/background`}
          onChange={(classSkills) => set({ classSkills })}
        />
      </Card>

      {CL.toolChoice && (
        <Card todo="tools" title="Tool proficiencies" aside={<Counter count={c.classTools.filter(Boolean).length} max={CL.toolChoice.count} label="Chosen" />}>
          <p className="muted">{CL.toolChoice.label}.</p>
          <ChipPicker
            options={(CL.toolChoice.pool === "instrument" ? MUSICAL_INSTRUMENTS : CL.toolChoice.pool === "artisan" ? ARTISAN_TOOLS : [...ARTISAN_TOOLS, ...MUSICAL_INSTRUMENTS]).map((t) => ({ value: t, label: t }))}
            selected={c.classTools}
            max={CL.toolChoice.count}
            onChange={(classTools) => set({ classTools })}
          />
        </Card>
      )}

      {CL.fightingStyle && c.level >= CL.fightingStyle.level && (
        <Card todo="fighting-style" title="Fighting Style" aside={<span className="muted">Pick one</span>}>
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
        <Card todo="fighting-style-2" title="Additional Fighting Style" aside={<span className="muted">Pick one more</span>}>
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
        <Card todo="style-cantrips" title={c.fightingStyle === "blessedWarrior" ? "Blessed Warrior cantrips" : "Druidic Warrior cantrips"} aside={<Counter count={c.styleCantrips.length} max={2} label="Chosen" />}>
          <ChipPicker
            options={R.spells.filter((s) => s.level === 0 && onClassList(s, c.fightingStyle === "blessedWarrior" ? "cleric" : "druid", books)).map((s) => ({ value: s.name, label: s.name }))}
            selected={c.styleCantrips}
            max={2}
            onChange={(styleCantrips) => set({ styleCantrips })}
          />
        </Card>
      )}

      {CL.expertise && c.level >= CL.expertise.level && (
        <Card todo="expertise" title="Expertise" aside={<Counter count={c.expertise.length} max={expertiseLimit(CL, c.level)} label="Chosen" />}>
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

      {d.secretsLimit > 0 && <SecretsCard c={c} d={d} set={set} books={books} />}

      {CL.invocations && (CL.invocations[c.level] ?? 0) > 0 && (
        <Card todo="invocations" title="Eldritch Invocations" aside={<Counter count={c.invocations.length} max={CL.invocations[c.level]} label="Known" />}>
          <div className="option-grid compact">
            {INVOCATIONS.filter((x) => inBooks(books, x.book)).map((x) => {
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
        <Card todo="pact-boon" title="Pact Boon">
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
        <Card todo="infusions" title="Infusions" aside={<Counter count={c.infusions.length} max={CL.infusions[c.level]} label="Known" />}>
          <div className="option-grid compact">
            {INFUSIONS.map((x) => {
              const on = c.infusions.includes(x.id);
              return (
                <button type="button" key={x.id} className={`option ${on ? "on" : ""}`} aria-pressed={on} disabled={c.level < 2 || (!on && (c.infusions.length >= CL.infusions![c.level] || (!!x.level && c.level < x.level)))} onClick={() => set({ infusions: on ? c.infusions.filter((i) => i !== x.id) : [...c.infusions, x.id] })}>
                  <strong>{x.name}</strong>
                  <span>{x.text}{x.level ? ` Needs artificer ${x.level}.` : ""}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {(CL.choices?.includes("favoredEnemy") || CL.choices?.includes("naturalExplorer")) && (
        <Card todo="ranger" title="Ranger: Favored Enemy & Natural Explorer">
          {tashaOk && (
            <label className="check">
              <input type="checkbox" checked={c.rangerTasha} onChange={(e) => set({ rangerTasha: e.target.checked })} /> Use Tasha's optional replacements instead: Favored Foe (extra 1d4 damage on a marked creature) and Deft Explorer (expertise in one skill, two languages). Most players find these stronger in play.
            </label>
          )}
          {c.rangerTasha && tashaOk ? (
            <div className="grid-3">
              <Field label="Deft Explorer: expertise skill" hint="A skill you're proficient in.">
                <Select value={c.deftExpertise} options={[{ value: "", label: "Choose…" }, ...proficientSkills.map((s) => ({ value: s as string, label: skillName(s), hint: SKILL_INFO[s] }))]} onChange={(deftExpertise) => set({ deftExpertise })} />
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
            </div>
          )}
        </Card>
      )}

      {CL.subclasses.length > 0 && c.level >= CL.subclassLevel ? (
        <Card todo="subclass" title={CL.subclassLabel}>
          {subclasses.length > 0 && <SubclassPicker {...props} />}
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
          {sub && d.subclassActive && sub.picks && (
            <>
              <h4>
                {sub.picks.label} <Counter count={c.subclassPicks.length} max={picksAt(sub.picks, c.level)} label="Chosen" />
              </h4>
              <div className="option-grid compact">
                {sub.picks.options.map((o) => {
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
        <Card todo="metamagic"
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

      <Card todo="hit-points" title="Hit Points" aside={<strong className="hp-total">{d.hpMax} HP</strong>}>
        <p className="muted">
          At level 1 you get the maximum of your hit die ({CL.hitDie}) plus your Constitution modifier.
          {c.level > 1 ? ` Each later level adds the average (${avgHp}) plus CON. If you'd rather roll, enter the roll for that level.` : ` Each later level adds the average (${avgHp}) plus CON, unless you choose to roll it when you level up.`}
        </p>
        <div className="hp-rows">
          <div className="hp-row">
            <span>Level 1</span>
            <span className="muted">{CL.hitDie} (max)</span>
            <span>
              {CL.hitDie} {conMod >= 0 ? "+" : "−"} {Math.abs(conMod)} CON
            </span>
          </div>
          {Array.from({ length: c.level - 1 }, (_, i) => i + 2).map((l) => {
            const rolled = d.hpRolled[l - 2];
            const setRoll = (v: number) => {
              const rolls = Array.from({ length: c.level - 1 }, (_, i) => c.hpRolls[i] ?? 0);
              rolls[l - 2] = v;
              set({ hpRolls: rolls });
            };
            return (
              <div className="hp-row" key={l}>
                <span>Level {l}</span>
                {rolled ? (
                  <span className="hp-roll">
                    <input
                      type="number"
                      min={1}
                      max={CL.hitDie}
                      value={c.hpRolls[l - 2]}
                      aria-label={`Hit die roll for level ${l}`}
                      onChange={(e) => setRoll(Math.min(CL.hitDie, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
                    />
                    <button type="button" className="link" onClick={() => setRoll(0)}>
                      Use the average
                    </button>
                  </span>
                ) : (
                  <span className="hp-roll">
                    <span className="muted">{avgHp} (average)</span>
                    <button type="button" className="link" onClick={() => setRoll(avgHp)}>
                      I rolled instead
                    </button>
                  </span>
                )}
                <span>
                  {d.hpPerLevel[l - 2]} {conMod >= 0 ? "+" : "−"} {Math.abs(conMod)} CON
                </span>
              </div>
            );
          })}
          {d.hpExtras.map((x) => (
            <div className="hp-row extra" key={x}>
              <span>{x}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/** Magical Secrets: spells from any class's list (of a level the bard can cast, or cantrips), found by search. */
function SecretsCard({ c, d, set, books }: { c: Character; d: Derived; set: (p: Partial<Character>) => void; books: string[] }) {
  const R = d.rules;
  const [q, setQ] = useState("");
  const maxLevel = d.slots.length;
  const known = new Set([...c.cantrips, ...c.prepared]);
  const pool = R.spells.filter((s) => s.level <= maxLevel && inBooks(books, s.book) && (s.sorcerer || (s.lists ?? []).length > 0) && !known.has(s.name));
  const classesOf = (s: (typeof pool)[number]) =>
    [...new Set([...(s.sorcerer ? ["Sorcerer"] : []), ...(s.lists ?? []).map((l) => l.split("@")[0])].map((x) => x[0].toUpperCase() + x.slice(1)))].join(", ");
  const found = q.trim() ? pool.filter(searchFilter(q, pool, (s) => [s.name, s.school, classesOf(s)])).filter((s) => !c.secrets.includes(s.name)).slice(0, 12) : [];
  const full = c.secrets.length >= d.secretsLimit;
  return (
    <Card todo="secrets" title="Magical Secrets" aside={<Counter count={c.secrets.length} max={d.secretsLimit} label="Chosen" />}>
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
