// The spell choices of high class levels on the Class tab (docs/levels-11-20.md): a warlock's Mystic Arcanum (11th on),
// a wizard's Spell Mastery (18th) and Signature Spells (20th). One list per spell, only the levels already reached.
import type { Character } from "../character";
import { ARCANUM_LEVELS, arcanaAt, masteryAt, signatureAt, type Derived } from "../derive";
import type { Spell } from "../data/spells";
import { inBooks, onClassList } from "../rules";
import { Card, Counter, Field, Select } from "../../../components/ui";

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

interface Props {
  c: Character;
  d: Derived;
  set: (p: Partial<Character>) => void;
  books: string[];
  sec: (s: string) => string;
}

/** One value of a fixed-length list, "" where nothing is chosen yet. */
const put = (list: string[], i: number, value: string) => Array.from({ length: Math.max(list.length, i + 1) }, (_, k) => (k === i ? value : (list[k] ?? "")));

function SpellField({ label, value, spells, empty, onChange }: { label: string; value: string; spells: Spell[]; empty?: string; onChange: (v: string) => void }) {
  const picked = spells.find((s) => s.name === value);
  return (
    <Field label={label} hint={picked?.desc ?? (spells.length ? undefined : empty)}>
      <Select
        value={value}
        options={[
          { value: "", label: "Choose…" },
          // a pick that no longer fits stays visible, so the to-do lands on it
          ...(value && !picked ? [{ value, label: `${value} · can't be chosen now`, disabled: true }] : []),
          ...spells.map((s) => ({ value: s.name, label: s.name, hint: s.desc })),
        ]}
        onChange={onChange}
      />
    </Field>
  );
}

export function HighLevelCards({ c, d, set, books, sec }: Props) {
  if (c.edition !== "2014") return null;
  const R = d.rules;
  const arcana = arcanaAt(c.cls, c.level);
  const byName = (a: Spell, b: Spell) => a.name.localeCompare(b.name);
  const warlock = (lv: number) => R.spells.filter((s) => s.level === lv && inBooks(books, s.book) && onClassList(s, "warlock", books)).sort(byName);
  const book = (lv: number, not: (string | undefined)[] = []) => R.spells.filter((s) => s.level === lv && c.spellbook.includes(s.name) && !not.includes(s.name)).sort(byName);
  const count = (list: string[], max: number) => list.slice(0, max).filter(Boolean).length;
  return (
    <>
      {arcana > 0 && (
        <Card todo={sec("arcanum")} title="Mystic Arcanum" aside={<Counter count={count(c.arcanum, arcana)} max={arcana} label="Chosen" />}>
          <p className="muted">Each spell can be cast once per long rest, without a slot.</p>
          <div className="grid-3">
            {ARCANUM_LEVELS.slice(0, arcana).map((_, i) => (
              <SpellField key={i} label={`${ORD[6 + i]}-level spell`} value={c.arcanum[i] ?? ""} spells={warlock(6 + i)} onChange={(v) => set({ arcanum: put(c.arcanum, i, v) })} />
            ))}
          </div>
        </Card>
      )}
      {masteryAt(c.cls, c.level) && (
        <Card todo={sec("spell-mastery")} title="Spell Mastery" aside={<Counter count={count(c.spellMastery, 2)} max={2} label="Chosen" />}>
          <p className="muted">While you have them prepared, you cast these two at their lowest level without a slot, as often as you like.</p>
          <div className="grid-3">
            {[1, 2].map((lv, i) => (
              <SpellField key={lv} label={`${ORD[lv]}-level spell`} value={c.spellMastery[i] ?? ""} spells={book(lv)} empty={`Your spellbook has no ${ORD[lv]}-level spell yet.`} onChange={(v) => set({ spellMastery: put(c.spellMastery, i, v) })} />
            ))}
          </div>
        </Card>
      )}
      {signatureAt(c.cls, c.level) && (
        <Card todo={sec("signature-spells")} title="Signature Spells" aside={<Counter count={count(c.signatureSpells, 2)} max={2} label="Chosen" />}>
          <p className="muted">Always prepared, and you can cast each once per short rest at 3rd level without a slot.</p>
          <div className="grid-3">
            {[0, 1].map((i) => (
              <SpellField key={i} label={i ? "Second spell" : "First spell"} value={c.signatureSpells[i] ?? ""} spells={book(3, [c.signatureSpells[1 - i]])} empty="Your spellbook has no 3rd-level spell yet." onChange={(v) => set({ signatureSpells: put(c.signatureSpells, i, v) })} />
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
