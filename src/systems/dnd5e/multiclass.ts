// Multiclassing (2014, docs/multiclassing.md): which class each level went to, and each added class's own picks.
//
// The saved character keeps its first class in the flat fields (`cls`, `subclass`, `cantrips`, `fightingStyle`…), so
// every single-class save is unchanged. A multiclass character adds:
// - `classOrder`: the class each character level went to, in order (["fighter", "fighter", "rogue"]); missing = all `cls`;
// - `multi[classId]`: an added class's picks, under the same field names as the character's own (a ClassSlice).
// `asClass(c, id)` is "the character as seen by one class": its picks in the flat fields and `level` = that class's
// level. The class screens and the per-class parts of the engine read it the way they read a single-class character.
import type { Character } from "./character";
import type { SpellConfig } from "./data/classes";
import type { Derived } from "./derive";
import { MC_SLOTS, casterLevels } from "./data2014/multiclass";

/** The fields that belong to one class (everything else is the character's: race, scores, background, hpRolls…). */
export const SLICE_KEYS = [
  "subclass", "subclassOption", "classSkills", "cantrips", "prepared", "spellbook", "metamagic", "fightingStyle",
  "fightingStyle2", "expertise", "favoredEnemy", "favoredTerrain", "favoredEnemy2", "favoredTerrain2", "favoredTerrain3", "favoredEnemy3",
  "rangerTasha", "deftExpertise", "classTools", "subclassSkills", "subclassCantrip", "subclassPicks", "invocations",
  "pactBoon", "tomeCantrips", "infusions", "styleCantrips", "secrets", "arcanum", "spellMastery", "signatureSpells", "level4Feat", "level4AsiMode", "level4A",
  "level4B", "level4PlusOne", "level4Choices", "laterAsi",
] as const satisfies readonly (keyof Character)[];
export type SliceKey = (typeof SLICE_KEYS)[number];
export type ClassSlice = Partial<Pick<Character, SliceKey>>;
const SLICE = new Set<string>(SLICE_KEYS);

/** The class of every character level, first level first (always `c.level` long). */
export function classOrderOf(c: Pick<Character, "cls" | "level" | "classOrder">): string[] {
  const o = (c.classOrder ?? []).slice(0, c.level);
  while (o.length < c.level) o.push(o[o.length - 1] ?? c.cls);
  if (o.length) o[0] = c.cls; // the first level is always the first class
  return o;
}

/** Each class and its level, in the order the character took them (the first class first). */
export function classLevels(c: Pick<Character, "cls" | "level" | "classOrder">): { id: string; level: number }[] {
  const out: { id: string; level: number }[] = [];
  for (const id of classOrderOf(c)) {
    const e = out.find((x) => x.id === id);
    if (e) e.level++;
    else out.push({ id, level: 1 });
  }
  return out.length ? out : [{ id: c.cls, level: c.level }];
}

export const classLevelOf = (c: Pick<Character, "cls" | "level" | "classOrder">, id: string) => classLevels(c).find((x) => x.id === id)?.level ?? 0;
export const isMulticlass = (c: Pick<Character, "cls" | "level" | "classOrder">) => classLevels(c).length > 1;

/** An added class's picks with nothing chosen yet (ASIs default to +2 in the class's main ability). */
export function newSlice(recommended: string[]): ClassSlice {
  const a = (recommended[0] ?? "STR") as Character["level4A"];
  const b = (recommended[1] ?? a) as Character["level4B"];
  return {
    subclass: "", subclassOption: "", classSkills: [], cantrips: [], prepared: [], spellbook: [], metamagic: [], fightingStyle: "",
    fightingStyle2: "", expertise: [], favoredEnemy: "", favoredTerrain: "", favoredEnemy2: "", favoredTerrain2: "", favoredTerrain3: "", favoredEnemy3: "",
    rangerTasha: false, deftExpertise: "", classTools: [], subclassSkills: [], subclassCantrip: "", subclassPicks: [], invocations: [],
    pactBoon: "", tomeCantrips: [], infusions: [], styleCantrips: [], secrets: [], arcanum: [], spellMastery: [], signatureSpells: [], level4Feat: "asi", level4AsiMode: "+2", level4A: a,
    level4B: b, level4PlusOne: a, level4Choices: { skills: [], miList: "Wizard", miAbility: "INT", miCantrips: ["", ""], miSpell: "" }, laterAsi: {},
  };
}

/** The character as seen by one of its classes: that class's picks in the flat fields, `level` = the class level. */
export function asClass(c: Character, id: string): Character {
  const level = classLevelOf(c, id) || (id === c.cls ? c.level : 0);
  if (id === c.cls) return level === c.level ? c : { ...c, level };
  return { ...c, ...newSlice([]), ...(c.multi?.[id] ?? {}), cls: id, level };
}

/** A patch made on `asClass(c, id)` turned into a patch of the real character: class fields go to the class's slice. */
export function classPatch(c: Character, id: string, patch: Partial<Character>): Partial<Character> {
  if (id === c.cls) return patch;
  const own: Partial<Character> = {};
  const slice: ClassSlice = {};
  for (const [k, v] of Object.entries(patch)) {
    if (k === "level" || k === "cls") continue; // the class view's own level and id are not the character's
    if (SLICE.has(k)) (slice as Record<string, unknown>)[k] = v;
    else (own as Record<string, unknown>)[k] = v;
  }
  if (!Object.keys(slice).length) return own;
  return { ...own, multi: { ...(c.multi ?? {}), [id]: { ...(c.multi?.[id] ?? {}), ...slice } } };
}

/** One more character level, in class `id` (a new class gets an empty slice). */
export function addLevelIn(c: Character, id: string, recommended: string[]): Character {
  const order = [...classOrderOf(c), id];
  const multi = id === c.cls || c.multi?.[id] ? c.multi : { ...(c.multi ?? {}), [id]: newSlice(recommended) };
  return tidy({ ...c, level: c.level + 1, classOrder: order, multi });
}

/** Drops `classOrder` when every level is the first class, and the slices of classes no longer taken. */
export function tidy(c: Character): Character {
  const order = classOrderOf(c);
  const ids = new Set(order);
  const out: Character = { ...c };
  if (order.every((x) => x === c.cls)) delete out.classOrder;
  else out.classOrder = order;
  const multi = Object.fromEntries(Object.entries(c.multi ?? {}).filter(([k]) => ids.has(k) && k !== c.cls));
  if (Object.keys(multi).length) out.multi = multi;
  else delete out.multi;
  return out;
}

/** "Fighter 4 / Rogue 1" (or "Fighter 5" for one class). */
export function classLine(c: Pick<Character, "cls" | "level" | "classOrder">, name: (id: string) => string): string {
  return classLevels(c).map((x) => `${name(x.id)} ${x.level}`).join(" / ");
}

/** One class's spellcasting for the slot merge: its own slot table row at its class level. */
export interface CastingPart {
  id: string;
  level: number;
  SP?: SpellConfig;
  /** Spellcasting from a subclass (Eldritch Knight, Arcane Trickster): a third of the levels count. */
  third: boolean;
  slots: number[];
}

/** Spell slots of a multiclass character (PHB p164-165): with Spellcasting from two or more classes, the Multiclass
 *  Spellcaster table at the combined caster level; with one, that class's own row. Warlock Pact Magic slots stay apart
 *  (`pactSlots`, only when another class also has slots); with only Pact Magic, they are the slots (`pact`). */
export function mergeSlots(parts: CastingPart[]): { slots: number[]; pactSlots?: number[]; pact: boolean } {
  const casting = parts.filter((p) => p.SP && p.level >= p.SP.startLevel);
  const shared = casting.filter((p) => !p.SP!.pact);
  const pactPart = casting.find((p) => p.SP!.pact);
  const casterLevel = shared.reduce((n, p) => n + casterLevels(p.id, p.level, p.third), 0);
  const slots = shared.length >= 2 ? MC_SLOTS[casterLevel] : shared.length === 1 ? shared[0].slots : (pactPart?.slots ?? []);
  return { slots, pactSlots: shared.length && pactPart ? pactPart.slots : undefined, pact: !shared.length && !!pactPart };
}

/** One class's part of the sheet, shaped like a one-class sheet for its cards (multiclassing). */
export function classDerived(d: Derived, k: Derived["classes"][number]): Derived {
  const SP = k.casting.SP;
  return {
    ...d,
    ...k.casting,
    cls: k.def,
    level: k.level,
    subclass: k.subclass,
    subclassActive: k.subclassActive,
    subOption: k.subOption,
    spell: SP,
    spellsKind: SP?.label ?? "Known",
    caster: !!SP && k.level >= SP.startLevel,
  };
}
