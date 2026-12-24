import { ScoreInfo } from "../../../components/ScoreInfo";
import type { Breakdown } from "../../types";
import { ABILITIES, ABILITY_NAMES, signed } from "../data/core";
import type { Character } from "../character";
import { castersOf, type Derived } from "../derive";
import { EXHAUSTION } from "../../../live";
import { RollChip, useCanRoll, useDice } from "../../../components/Dice";
import { abilityCheck, attackRolls, classRolls, initiativeRoll, savingThrow, skillCheck, spellAttackRoll } from "../rollSpecs";
import { Tick } from "../../../alive";

/** AC, speed, initiative, proficiency and the spell numbers: the top of the Sheet tab. */
export function SheetNumbers({ c, d, set }: { c: Character; d: Derived; set?: (patch: Partial<Character>) => void }) {
  const canRoll = useCanRoll();
  const dice = useDice();
  return (
    <section className={`summary sheet-numbers ${canRoll ? "rollable" : ""}`} aria-label="Key numbers">
      <div className="stat-row">
        <Stat label="Armor Class" value={d.ac} title={d.acNote} info={d.breakdowns.ac} big />
        <Stat label="Speed" value={`${d.speed} ft`} title={d.exhaustion >= 2 ? `${d.baseSpeed} ft without exhaustion` : undefined} info={d.breakdowns.speed} />
        <Stat label="Initiative" value={signed(d.initiative)} roll={canRoll ? () => dice?.roll(initiativeRoll(d)) : undefined} info={d.breakdowns.initiative} />
        <Stat label="Prof. Bonus" value={signed(d.pb)} info={d.breakdowns.pb} />
      </div>
      <Inspiration c={c} set={set} />
      {/* every class that casts (multiclassing: Fighter 5 / Wizard 5 shows the Wizard's), named when there are two */}
      {castersOf(d).map(({ name, k }) => (
        <div className="spell-banner" key={name}>
          {castersOf(d).length > 1 && <span className="spell-banner-class">{name}</span>}
          <span>
            Spell save DC <strong>{k.spellDc}</strong>
            <ScoreInfo b={k.spellDcBd} inline />
          </span>
          <span>
            Spell attack{" "}
            <RollChip spec={() => spellAttackRoll(d, "", k.spellAttack, k.castAbility)} label={`Roll a spell attack, ${signed(k.spellAttack)}`} icon={false}>
              <strong>{signed(k.spellAttack)}</strong>
            </RollChip>
            <ScoreInfo b={k.spellAttackBd} inline />
          </span>
        </div>
      ))}
      {d.exhaustion > 0 && (
        <p className="exhaustion-note" role="note">
          <strong>Exhaustion {d.exhaustion}:</strong> {EXHAUSTION.slice(1, d.exhaustion + 1).join(" · ")}.
        </p>
      )}
    </section>
  );
}

export function Summary({ c, d, inSheet = false }: { c: Character; d: Derived; inSheet?: boolean }) {
  const canRoll = useCanRoll();
  const dice = useDice();
  const cast = d.noClass ? undefined : castersOf(d)[0]?.k;
  return (
    <div className={`summary ${canRoll ? "rollable" : ""} ${inSheet ? "in-sheet" : ""}`}>
      {!inSheet && (
        <>
          <div className="stat-row">
            <Stat label="Armor Class" value={d.ac} title={d.acNote} info={d.breakdowns.ac} big />
            <Stat label="Hit Points" value={d.noClass ? "—" : d.hpMax} title={d.hpExtras.join(", ") || undefined} info={d.noClass ? undefined : d.breakdowns.hp} big />
            <Stat label="Initiative" value={signed(d.initiative)} roll={canRoll ? () => dice?.roll(initiativeRoll(d)) : undefined} info={d.breakdowns.initiative} />
            <Stat label="Speed" value={`${d.speed} ft`} title={d.exhaustion >= 2 ? `${d.baseSpeed} ft without exhaustion` : undefined} info={d.breakdowns.speed} />
            <Stat label="Prof. Bonus" value={signed(d.pb)} info={d.breakdowns.pb} />
          </div>
          <Inspiration c={c} />
          <div className="spell-strip">
            <div>
              <span className="muted">Spell DC</span>
              <strong>{cast ? cast.spellDc : "—"}</strong>
              {cast && <ScoreInfo b={cast.spellDcBd} />}
            </div>
            <div>
              <span className="muted">Spell Attack</span>
              <strong>
                {cast ? (
                  <RollChip spec={() => spellAttackRoll(d, "", cast.spellAttack, cast.castAbility)} label={`Roll a spell attack, ${signed(cast.spellAttack)}`} icon={false}>
                    {signed(cast.spellAttack)}
                  </RollChip>
                ) : (
                  "—"
                )}
              </strong>
              {cast && <ScoreInfo b={cast.spellAttackBd} />}
            </div>
            {d.cls.sorcery && d.classes.length === 1 && !d.noClass ? (
              <div>
                <span className="muted">Sorcery Pts</span>
                <strong>{d.sorceryPoints}</strong>
              </div>
            ) : (
              <div>
                <span className="muted">{d.hitDiceBySize.length > 1 ? "Hit Dice" : "Hit Die"}</span>
                <strong>{d.noClass ? "—" : d.hitDiceBySize.map((h) => `d${h.die}`).join(" + ")}</strong>
              </div>
            )}
            <div>
              <span className="muted">Slots</span>
              <strong>
                {!d.noClass && d.slots.filter(Boolean).length ? d.slots.map((n, i) => (n ? `${n}×${i + 1}` : "")).filter(Boolean).join(" ") + (d.pact ? " (pact)" : "") : "—"}
                {d.pactSlots ? ` · ${d.pactSlots.map((n, i) => (n ? `${n}×${i + 1}` : "")).filter(Boolean).join(" ")} (pact)` : ""}
              </strong>
            </div>
          </div>
          {d.exhaustion > 0 && (
            <p className="exhaustion-note" role="note">
              <strong>Exhaustion {d.exhaustion}:</strong> {EXHAUSTION.slice(1, d.exhaustion + 1).join(" · ")}.
            </p>
          )}
        </>
      )}

      <div className="abilities-head">
        <h4>Abilities &amp; saving throws</h4>
        <span className="muted prof">
          <span className="dot" /> proficient save
        </span>
      </div>
      <div className="abilities-grid">
        {ABILITIES.map((a) => {
          const save = d.saves.find((x) => x.ability === a);
          const inner = (
            <>
              <span className="ability-name">{a}</span>
              <span className="ability-mod">
                <Tick value={d.mods[a]} text={signed(d.mods[a])} />
              </span>
              <span className="ability-score">
                <Tick value={d.scores[a]} />
              </span>
            </>
          );
          return (
            <div className="ability has-info" key={a}>
              {canRoll ? (
                <button type="button" className="ability-check roll-box" title={`Roll a ${ABILITY_NAMES[a]} check`} aria-label={`Roll a ${ABILITY_NAMES[a]} check, ${signed(d.mods[a])}`} onClick={() => dice?.roll(abilityCheck(d, a))}>
                  {inner}
                </button>
              ) : (
                <div className="ability-check" title={ABILITY_NAMES[a]}>
                  {inner}
                </div>
              )}
              <ScoreInfo b={d.breakdowns.abilities[a]} />
              {save && (
                <span className={`ability-save ${save.proficient ? "prof" : ""}`}>
                  <span className="dot" aria-hidden="true" />
                  <span>Save</span>
                  <RollChip spec={() => savingThrow(d, save)} label={`Roll a ${ABILITY_NAMES[a]} saving throw, ${signed(save.bonus)}${save.proficient ? " (proficient)" : ""}`} icon={false}>
                    <strong>{signed(save.bonus)}</strong>
                  </RollChip>
                  <ScoreInfo b={save.info} inline />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <h4>Skills</h4>
      <ul className="mini-list">
        {d.skills.map((s) => (
          <li key={s.id} className={s.proficient ? "prof" : ""} title={s.sources.join(", ")}>
            <span className="dot" />
            <span>
              {s.name} <small className="muted">{s.ability}</small>
              {s.expert && <small className="pill" title="Expertise: double proficiency">E</small>}
            </span>
            <span className="skill-end">
              <RollChip spec={() => skillCheck(d, s)} label={`Roll ${s.name}, ${signed(s.bonus)}`} icon={false}>
                <strong>{signed(s.bonus)}</strong>
              </RollChip>
              <ScoreInfo b={s.info} inline />
            </span>
          </li>
        ))}
      </ul>

      {canRoll && d.attacks.length > 0 && (
        <>
          <h4>Attacks</h4>
          <ul className="attack-rolls">
            {d.attacks.map((a) => {
              const r = attackRolls(d, a);
              return (
                <li key={a.name}>
                  <span className="attack-rolls-name">
                    {a.name}
                    {a.info && <ScoreInfo b={a.info} inline />}
                  </span>
                  <span className="attack-rolls-chips">
                    {r.hit ? (
                      <RollChip spec={r.hit} label={`Roll ${a.name} attack, ${a.bonus} to hit`}>
                        {r.hitText} to hit
                      </RollChip>
                    ) : (
                      <span className="muted">{a.bonus}</span>
                    )}
                    {r.damage ? (
                      <RollChip spec={r.damage} fire={r.fire} label={`Roll ${a.name} damage, ${r.damageText}`}>
                        {r.damageText}
                      </RollChip>
                    ) : (
                      <span className="muted">{a.damage}</span>
                    )}
                    {r.alt && (
                      <RollChip spec={r.alt} label={`Roll ${a.name} damage with two hands, ${r.altText}`}>
                        {r.altText}
                      </RollChip>
                    )}
                    {r.extras?.map((x) => (
                      <RollChip key={x.text} spec={x.spec} fire={x.fire} label={`Roll ${a.name} extra damage, ${x.text}`}>
                        {x.text}
                      </RollChip>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {canRoll && (
        <>
          <h4>Class dice</h4>
          <ul className="attack-rolls class-rolls">
            {classRolls(d).map((r) => (
              <li key={r.name}>
                <span className="attack-rolls-name">
                  {r.name}
                  <small className="muted">{r.note}</small>
                </span>
                <span className="attack-rolls-chips">
                  <RollChip spec={r.spec} label={`Roll ${r.name}, ${r.text}`}>
                    {r.text}
                  </RollChip>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h4>Senses & Defenses</h4>
      <dl className="kv">
        <dt>Passive Perception</dt>
        <dd>
          {d.passivePerception}
          <ScoreInfo b={d.breakdowns.passive.perception} inline />
        </dd>
        <dt>Passive Insight</dt>
        <dd>
          {d.passiveInsight}
          <ScoreInfo b={d.breakdowns.passive.insight} inline />
        </dd>
        <dt>Passive Investigation</dt>
        <dd>
          {d.passiveInvestigation}
          <ScoreInfo b={d.breakdowns.passive.investigation} inline />
        </dd>
        {d.darkvision > 0 && (
          <>
            <dt>Darkvision</dt>
            <dd>{d.darkvision} ft</dd>
          </>
        )}
        {d.resistances.length > 0 && (
          <>
            <dt>Resistances</dt>
            <dd>{d.resistances.join(", ")}</dd>
          </>
        )}
        {d.immunities.length > 0 && (
          <>
            <dt>Immunities</dt>
            <dd>{d.immunities.join(", ")}</dd>
          </>
        )}
        <dt>Hit Dice</dt>
        <dd>
          {d.hitDice}
          <ScoreInfo b={d.breakdowns.hitDice} inline />
        </dd>
        <dt>Languages</dt>
        <dd>{c.languages.join(", ") || "—"}</dd>
      </dl>
    </div>
  );
}

const inspirationName = (c: Character) => (c.edition === "2024" ? "Heroic Inspiration" : "Inspiration");
const INSPIRATION_TIP = "Your DM gives it for good play. Spend it for advantage on one attack roll, saving throw or ability check.";

/** Inspiration: the player has it or not (PHB 2014 p125; 2024: Heroic Inspiration). Read-only without `set` (the DM's view). */
export function Inspiration({ c, set }: { c: Character; set?: (patch: Partial<Character>) => void }) {
  const on = !!c.inspiration;
  const name = inspirationName(c);
  const star = (
    <svg viewBox="0 0 24 24" width="16" height="16" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path className="insp-star" d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
      {on && <path className="insp-spark" d="M22 0l.8 2.2L25 3l-2.2.8L22 6l-.8-2.2L19 3l2.2-.8z" />}
      {on && <path className="insp-spark two" d="M1 15l.7 1.8 1.8.7-1.8.7L1 20l-.7-1.8-1.8-.7 1.8-.7z" />}
    </svg>
  );
  if (!set)
    return (
      <p className={`inspiration-pill ${on ? "on" : ""}`} title={INSPIRATION_TIP}>
        {star} {on ? `Has ${name}` : `No ${name}`}
      </p>
    );
  return (
    <button type="button" className={`inspiration-pill ${on ? "on" : ""}`} aria-pressed={on} title={INSPIRATION_TIP} onClick={() => set({ inspiration: !on })}>
      {star} {name}
      <span className="muted">{on ? "· tap when you spend it" : "· tap when your DM gives it"}</span>
    </button>
  );
}

function Stat({ label, value, title, big, roll, info }: { label: string; value: string | number; title?: string; big?: boolean; roll?: () => void; info?: Breakdown }) {
  if (roll)
    return (
      <div className="stat-wrap">
        <button type="button" className={`stat roll-box ${info ? "has-info" : ""}`} title={`Roll ${label.toLowerCase()}`} aria-label={`Roll ${label.toLowerCase()}, ${value}`} onClick={roll}>
          <strong>{value}</strong>
          <span>{label}</span>
        </button>
        {info && <ScoreInfo b={info} />}
      </div>
    );
  return (
    <div className={`stat ${big ? "big" : ""} ${info ? "has-info" : ""}`} title={info ? undefined : title}>
      <strong>{value}</strong>
      <span>{label}</span>
      {info && <ScoreInfo b={info} />}
    </div>
  );
}
