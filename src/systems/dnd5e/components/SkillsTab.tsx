import { RARE_LANGUAGES, SKILL_IDS, STANDARD_LANGUAGES, signed, skillName, type SkillId } from "../data/core";
import { SKILL_INFO } from "../data/skillInfo";
import { useState } from "react";
import type { Character } from "../character";
import type { Derived } from "../derive";
import type { TabProps } from "../../types";
import { Card, ChipPicker, Counter, Field } from "../../../components/ui";

export function SkillsTab({ c, d, set }: TabProps<Character, Derived>) {
  return (
    <div className="stack">
      <ClassSkillsAgain c={c} d={d} set={set} />
      <SkillSwap c={c} d={d} set={set} />
      <Card todo="skills" title="Skills" aside={<span className="muted">Change picks on the Class, {d.rules.speciesWord} and Background tabs</span>}>
        <table className="skill-table">
          <thead>
            <tr>
              <th>Skill</th>
              <th>Ability</th>
              <th>Bonus</th>
              <th>Proficient from</th>
            </tr>
          </thead>
          <tbody>
            {d.skills.map((s) => (
              <tr key={s.id} className={s.proficient ? "prof" : ""}>
                <td>
                  <span className="dot" /> {s.name}
                </td>
                <td className="muted">{s.ability}</td>
                <td>
                  <strong>{signed(s.bonus)}</strong>
                </td>
                <td className="muted">{s.sources.join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card todo="languages" title="Languages" aside={<Counter count={c.languages.length} max={d.languageLimit} label="Known" />}>
        <p className="muted">
          {d.species.languages
            ? `${d.species.name}: ${d.species.languages.join(", ")}. You can know ${d.languageLimit} in total, counting picks from your ${d.rules.speciesWord.toLowerCase()}, background and subclass.`
            : "Common plus two languages of your choice. Rare languages need your DM's OK."}
        </p>
        <h4>Standard</h4>
        <ChipPicker options={STANDARD_LANGUAGES.map((l) => ({ value: l, label: l }))} selected={c.languages} max={d.languageLimit} onChange={(languages) => set({ languages })} />
        <h4>Rare</h4>
        <ChipPicker options={RARE_LANGUAGES.map((l) => ({ value: l, label: l }))} selected={c.languages} max={d.languageLimit} onChange={(languages) => set({ languages })} />
      </Card>

      <Card todo="tools-other" title="Tools & other proficiencies">
        <dl className="kv wide">
          <dt>Weapons</dt>
          <dd>{d.weaponText || "None"}</dd>
          <dt>Armor</dt>
          <dd>{d.armorText}</dd>
          <dt>Tools</dt>
          <dd>{d.tools || "None"}</dd>
        </dl>
        <Field label="Other tools" hint="e.g. the specific gaming set or instrument you chose, or tools from the Skilled feat">
          <input value={c.extraTools} onChange={(e) => set({ extraTools: e.target.value })} placeholder="Playing Card Set" />
        </Field>
      </Card>
    </div>
  );
}

/** A skill both your race and background give: pick any other one instead (it stays here, so it can be changed). */
function SkillSwap({ c, d, set }: Pick<TabProps<Character, Derived>, "c" | "d" | "set">) {
  if (!d.skillClashes.length) return null;
  const left = d.skillClashes.filter((x) => !x.pick).length;
  return (
    <Card todo="skill-swap" title="Replacement skill" aside={<Counter count={d.skillClashes.length - left} max={d.skillClashes.length} label="Chosen" />}>
      {d.skillClashes.map(({ skill, from, pick }) => (
        <div key={skill} className="stack small-gap">
          <p className="muted">
            {from.join(" and ")} both give you {skillName(skill)}. Pick any other skill instead.
          </p>
          <ChipPicker<SkillId>
            options={SKILL_IDS.filter((s) => s !== skill).map((s) => ({ value: s, label: skillName(s), hint: SKILL_INFO[s] }))}
            selected={pick ? [pick] : []}
            max={1}
            locked={d.skills.filter((s) => s.proficient && s.id !== pick).map((s) => s.id)}
            lockedLabel="proficient"
            onChange={([next]) => {
              const { [skill]: _old, ...rest } = c.skillSwaps ?? {};
              set({ skillSwaps: next ? { ...rest, [skill]: next } : rest });
            }}
          />
        </div>
      ))}
    </Card>
  );
}

/** While a class skill clashes with one from the background or race, the class's picks are here too, to swap it. */
function ClassSkillsAgain({ c, d, set }: Pick<TabProps<Character, Derived>, "c" | "d" | "set">) {
  const clash = d.warnings.find((w) => w.section === "class-skills" && /granted twice/.test(w.text));
  const CL = d.cls;
  // once open, it stays until the swap is finished (unticking the doubled skill ends the clash before the new pick)
  const [open, setOpen] = useState(false);
  const unfinished = c.classSkills.length < CL.skills.count;
  if (clash && !open) setOpen(true);
  if (open && !clash && !unfinished) setOpen(false);
  if (!(clash || (open && unfinished)) || !CL.skills.count) return null;
  const pool: SkillId[] = CL.skills.from === "any" ? SKILL_IDS : CL.skills.from;
  const elsewhere = d.skills.filter((s) => s.proficient && !s.sources.includes(CL.name)).map((s) => s.id);
  return (
    <Card todo="class-skills" title={`${CL.name} skills`} aside={<Counter count={c.classSkills.length} max={CL.skills.count} label="Chosen" />}>
      {clash && <p className="muted">{clash.text}</p>}
      <ChipPicker
        options={pool.map((s) => ({ value: s, label: skillName(s), hint: SKILL_INFO[s] }))}
        selected={c.classSkills}
        max={CL.skills.count}
        locked={elsewhere.filter((s) => !c.classSkills.includes(s))}
        lockedLabel={`from ${d.rules.speciesWord.toLowerCase()}/background`}
        onChange={(classSkills) => set({ classSkills })}
      />
    </Card>
  );
}
