// Part of deriveCharacter (derive.ts): armor and weapon proficiencies, and whether each feat's prerequisites are met.
import { ABILITY_NAMES, type Ability } from "../data/core";
import type { Armor, ArmorCategory, Weapon } from "../data/equipment";
import { featIn } from "../rules";
import type { ClassView, Ctx } from "./context";
import type { Feats } from "./feats";
import { MC_PROFICIENCIES } from "../data2014/multiclass";

/** Weapons races are trained in (2014). Keyed by species id or lineage id. */
const RACE_WEAPONS: Record<string, string[]> = {
  dwarf14: ["Battleaxe", "Handaxe", "Light Hammer", "Warhammer"],
  high: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  wood: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  drow: ["Rapier", "Shortsword", "Hand Crossbow"],
};

/** The first class gives all its proficiencies; an added class only the Multiclassing Proficiencies table's, plus
 *  what its subclass grants (Life Domain's heavy armor, Hexblade's medium armor and martial weapons). */
export function armorAndWeapons(x: Ctx, k: ClassView, { feats, featTab, featSection }: Feats, bonuses: Record<Ability, { amount: number; from: string }[]>, more: ClassView[] = []) {
  const { c, R, species, lineage, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const armorProfs = new Set<ArmorCategory>(CL.armor);
  if (subclassActive) subclass!.armor?.forEach((a) => armorProfs.add(a));
  if (lineage?.id === "mountain" && species.id === "dwarf14") ["light", "medium"].forEach((a) => armorProfs.add(a as ArmorCategory));
  for (const f of feats) {
    const a = featIn(R, f.id).armor;
    if (a) armorProfs.add(a);
    if (f.id === "moderatelyArmored") armorProfs.add("shield");
  }
  let martialProf = !!CL.weapons.martial || (subclassActive && !!subclass!.martial);
  let simpleProf = !!CL.weapons.simple;
  const moreWeapons: string[] = [];
  const morePicked: string[] = [];
  for (const m of more) {
    const mc = MC_PROFICIENCIES[m.def.id];
    mc?.armor.forEach((a) => armorProfs.add(a));
    if (mc?.simple) simpleProf = true;
    if (mc?.martial) martialProf = true;
    moreWeapons.push(...(mc?.weapons ?? []));
    if (m.active) {
      m.subclass!.armor?.forEach((a) => armorProfs.add(a));
      if (m.subclass!.martial) martialProf = true;
      moreWeapons.push(...(m.subclass!.weapons ?? []));
      if (m.subclass!.picks?.grants) morePicked.push(...m.c.subclassPicks.filter((p) => m.subclass!.picks!.options.some((o) => o.id === p)));
    }
  }
  // Weapons a subclass picks (Bladesinging, Kensei) count only once that subclass is active.
  const pickedWeapons = [...(subclassActive && subclass!.picks?.grants ? c.subclassPicks.filter((p) => subclass!.picks!.options.some((o) => o.id === p)) : []), ...morePicked];
  const weaponList = new Set([
    ...(CL.weapons.list ?? []),
    ...(RACE_WEAPONS[species.id] ?? []),
    ...(lineage ? (RACE_WEAPONS[lineage.id] ?? []) : []),
    ...(subclassActive ? (subclass!.weapons ?? []) : []),
    ...pickedWeapons,
    ...moreWeapons,
  ]);
  const weaponProficient = (w: Weapon) => (w.simple ? simpleProf : martialProf) || weaponList.has(w.name);
  const armorProficient = (a: Armor) => armorProfs.has(a.category);

  // ---------- feat prerequisites ----------
  const isCaster = [k, ...more].some((v) => (!!v.def.spell && v.level >= v.def.spell.startLevel) || (v.active && !!v.subclass!.spell));
  for (const f of feats) {
    const req = featIn(R, f.id).req;
    if (!req) continue;
    const name = featIn(R, f.id).name;
    const fail = (why: string) => warnings.push({ level: "warn", tab: featTab(f), section: featSection(f), text: `${name} needs ${why}.` });
    if (req.ability && !req.ability[0].some((a) => c.base[a] + bonuses[a].filter((b) => b.from !== name).reduce((s, b) => s + b.amount, 0) >= req.ability![1]))
      fail(`${req.ability[0].map((a) => ABILITY_NAMES[a]).join(" or ")} ${req.ability[1]} or higher`);
    if (req.spellcasting && !isCaster) fail("the ability to cast at least one spell");
    if (req.armor && !armorProfs.has(req.armor) && featIn(R, f.id).armor !== req.armor) fail(`proficiency with ${req.armor} armor`);
    if (req.martial && !martialProf) fail("proficiency with a martial weapon");
    const raceOk = (req.species?.includes(species.id) ?? false) || (req.lineage?.includes(lineage?.id ?? "") ?? false) || (!!req.small && c.size === "Small");
    if ((req.species || req.lineage || req.small) && !raceOk) fail(`a specific ${R.speciesWord.toLowerCase()}`);
  }
  return { armorProfs, martialProf, simpleProf, pickedWeapons, weaponList, weaponProficient, armorProficient };
}
export type Proficiencies = ReturnType<typeof armorAndWeapons>;
