// Details step: "✦ Suggest" names from the race's own name lists, and the class chapter's "Creating a …" questions as backstory starters.
import { useMemo, useState } from "react";
import { bookPage, loreOfClass, poolsFor, questionsOf, raceKeyOf, suggestNames, useLore, type NameKind } from "../../../lore";
import { Card, Select, Segmented } from "../../../components/ui";

const kindOfGender = (g: string): "male" | "female" | "any" => (/^\s*(f|woman|girl)/i.test(g) ? "female" : /^\s*(m|man|boy)/i.test(g) ? "male" : "any");

/** The button and the little panel of names under the Character name field. */
export function NameSuggest({ speciesId, gender, onPick }: { speciesId: string; gender: string; onPick: (name: string) => void }) {
  const lore = useLore();
  const key = raceKeyOf(speciesId);
  const pools = useMemo(() => poolsFor(lore, key), [lore, key]);
  const [open, setOpen] = useState(false);
  const [which, setWhich] = useState(0);
  const [kindPick, setKindPick] = useState<NameKind | null>(null);
  const [seed, setSeed] = useState(0);
  const at = Math.min(which, pools.length - 1);
  const pool = pools[at]?.pool;
  const kinds: { value: NameKind; label: string }[] = pool
    ? [
        ...(pool.male.length && pool.female.length ? [{ value: "any", label: "Any" }] : []),
        ...(pool.male.length ? [{ value: "male", label: "Male" }] : []),
        ...(pool.female.length ? [{ value: "female", label: "Female" }] : []),
        ...pool.other.map((o) => ({ value: o.label, label: o.label })),
      ]
    : [];
  const wanted = kindPick ?? kindOfGender(gender);
  const kind: NameKind = kinds.some((k) => k.value === wanted) ? wanted : wanted === "any" ? "any" : (kinds[0]?.value ?? "any");
  const names = useMemo(() => (pool ? suggestNames(pool, kind, 6) : []), [pool, kind, seed, open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!pool) return null;
  return (
    <div className="name-suggest">
      <button type="button" className="btn ghost small" aria-expanded={open} onClick={() => setOpen(!open)}>
        ✦ Suggest a name
      </button>
      {open && (
        <div className="name-suggest-panel">
          {pools.length > 1 && (
            <Select
              value={String(at)}
              options={pools.map((p, i) => ({ value: String(i), label: p.label }))}
              onChange={(v) => (setWhich(Number(v)), setKindPick(null))}
            />
          )}
          {kinds.length > 1 && <Segmented value={kind} options={kinds.slice(0, 4)} onChange={(v) => setKindPick(v)} />}
          <div className="name-chips">
            {names.map((n) => (
              <button type="button" key={n} className="trait-chip name-chip" onClick={() => (onPick(n), setOpen(false))}>
                {n}
              </button>
            ))}
            <button type="button" className="name-more" onClick={() => setSeed(seed + 1)}>
              ↻ More
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Creating a Wizard": one question at a time from the class chapter. */
export function BackstoryQuestions({ classId, backstory, onUse }: { classId: string; backstory: string; onUse: (text: string) => void }) {
  const lore = loreOfClass(useLore(), classId);
  const qs = useMemo(() => questionsOf(lore), [lore]);
  const [i, setI] = useState(0);
  if (!lore || !qs.length) return null;
  const q = qs[i % qs.length];
  return (
    <Card title={`Creating a ${lore.name.replace(/^./, (x) => x.toUpperCase())}`} aside={<span className="muted">{bookPage(lore)}</span>}>
      <p className="lore-question">{q}</p>
      <div className="lore-actions">
        {qs.length > 1 && (
          <button type="button" className="btn ghost small" onClick={() => setI(i + 1)}>
            ↻ Another question
          </button>
        )}
        <button type="button" className="btn small" onClick={() => onUse(backstory.trim() ? `${backstory.replace(/\s+$/, "")}\n\n${q}\n` : `${q}\n`)}>
          Start my backstory with this
        </button>
      </div>
    </Card>
  );
}
