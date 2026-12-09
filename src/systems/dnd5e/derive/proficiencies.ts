// Part of deriveCharacter (derive.ts): armor and weapon proficiencies, and whether each feat's prerequisites are met.
import { ABILITY_NAMES, type Ability } from "../data/core";
import type { Armor, ArmorCategory, Weapon } from "../data/equipment";
import { featIn } from "../rules";
import type { ClassView, Ctx } from "./context";
import type { Feats } from "./feats";

/** Weapons races are trained in (2014). Keyed by species id or lineage id. */
const RACE_WEAPONS: Record<string, string[]> = {
  dwarf14: ["Battleaxe", "Handaxe", "Light Hammer", "Warhammer"],
  high: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  wood: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  drow: ["Rapier", "Shortsword", "Hand Crossbow"],
};

export function armorAndWeapons(x: Ctx, k: ClassView, { feats, featTab, featSection }: Feats, bonuses: Record<Ability, { amount: number; from: string }[]>) {
  const { c, R, species, lineage, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const level = k.level;
  const armorProfs = new Set<ArmorCategory>(CL.armor);
  if (subclassActive) subclass!.armor?.forEach((a) => armorProfs.add(a));
  if (lineage?.id === "mountain" && species.id === "dwarf14") ["light", "medium"].forEach((a) => armorProfs.add(a as ArmorCategory));
  for (const f of feats) {
    const a = featIn(R, f.id).armor;
    if (a) armorProfs.add(a);
    if (f.id === "moderatelyArmored") armorProfs.add("shield");
  }
  const martialProf = !!CL.weapons.martial || (subclassActive && !!subclass!.martial);
  // Weapons a subclass picks (Bladesinging, Kensei) count only once that subclass is active.
  const pickedWeapons = subclassActive && subclass!.picks?.grants ? c.subclassPicks.filter((p) => subclass!.picks!.options.some((o) => o.id === p)) : [];
  const weaponList = new Set([
    ...(CL.weapons.list ?? []),
    ...(RACE_WEAPONS[species.id] ?? []),
    ...(lineage ? (RACE_WEAPONS[lineage.id] ?? []) : []),
    ...(subclassActive ? (subclass!.weapons ?? []) : []),
    ...pickedWeapons,
  ]);
  const weaponProficient = (w: Weapon) => (w.simple ? !!CL.weapons.simple : martialProf) || weaponList.has(w.name);
  const armorProficient = (a: Armor) => armorProfs.has(a.category);

  // ---------- feat prerequisites ----------
  const isCaster = (!!CL.spell && level >= CL.spell.startLevel) || (subclassActive && !!subclass!.spell);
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
  return { armorProfs, martialProf, pickedWeapons, weaponList, weaponProficient, armorProficient };
}
export type Proficiencies = ReturnType<typeof armorAndWeapons>;
