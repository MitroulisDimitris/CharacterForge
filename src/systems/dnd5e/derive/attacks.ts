// Part of deriveCharacter (derive.ts): the attacks: weapons, Martial Arts, damage cantrips.
import { ABILITY_NAMES, signed, type Ability, type AbilityScores } from "../data/core";
import { cantripDamage } from "../data/spells";
import { weaponByName, type Weapon } from "../data/equipment";
import type { Attack, Breakdown, FeatEntry } from "./types";
import { classPicks, type ClassPicks, type ClassView, type Ctx } from "./context";
import type { Items } from "./items";
import type { Proficiencies } from "./proficiencies";
import type { Spellcasting } from "./spellcasting";

export function attacksOf(x: Ctx, k: ClassView, feats: FeatEntry[], { style, style2 }: ClassPicks, mods: AbilityScores, { readItems, isOn, activeItems }: Items, { weaponProficient, pickedWeapons }: Proficiencies, { spellRows, spellAttack, spellDc, castParts, parts: castingParts }: Spellcasting, more: ClassView[] = []) {
  const { pb } = x;
  const { def: CL, subclass } = k;
  // Multiclassing: fighting styles from every class, Martial Arts from the monk levels, Hex Warrior from any class.
  const morePicks = more.map((m) => classPicks(x, m));
  const monkView = [k, ...more].find((v) => v.def.martialArts);
  const hexWarrior = [k, ...more].some((v) => v.active && v.subclass!.weaponCha);
  const attacks: Attack[] = [];
  const seen = new Set<string>();
  // The (i) card of an attack: the to-hit parts, then the damage bonus under it.
  const partLabel = (p: { label: string }, ab: Ability) => (p.label === ABILITY_NAMES[ab] ? `${p.label} modifier` : p.label === "Proficiency" ? "Proficiency bonus" : p.label === "Archery" ? "Archery (fighting style)" : p.label === "Dueling" ? "Dueling (fighting style)" : p.label);
  const attackInfo = (name: string, hit: { label: string; value: number }[], dmg: { label: string; value: number }[], dice: string, ab: Ability, notes: string[]): Breakdown => {
    const hitTotal = hit.reduce((s, p) => s + p.value, 0);
    const dmgTotal = dmg.reduce((s, p) => s + p.value, 0);
    return {
      title: `${name}: attack`,
      signed: true,
      lines: hit.map((p) => ({ label: partLabel(p, ab), value: p.value })),
      total: signed(hitTotal),
      notes,
      more: [{ title: `${name}: damage`, signed: true, lines: dmg.map((p) => ({ label: partLabel(p, ab), value: p.value })), total: `${dice}${dmgTotal ? ` ${dmgTotal > 0 ? "+" : "−"} ${Math.abs(dmgTotal)}` : ""}`, notes: [`Roll ${dice} and add ${signed(dmgTotal)}.`] }],
    };
  };
  const kensei = subclass?.picks?.grants === "monkWeapon" ? pickedWeapons : [];
  const monkWeapon = (w: Weapon) =>
    !!monkView && (w.name === "Shortsword" || kensei.includes(w.name) || (w.simple && !w.ranged && !/Heavy|Two-Handed/.test(w.properties)));
  const dueling = style === "dueling" || style2 === "dueling" || morePicks.some((p) => p.style === "dueling" || p.style2 === "dueling") || feats.some((f) => f.id === "fightingInitiate" && f.choices.style === "dueling");
  const archery = style === "archery" || style2 === "archery" || morePicks.some((p) => p.style === "archery" || p.style2 === "archery") || feats.some((f) => f.id === "fightingInitiate" && f.choices.style === "archery");
  const maDie = monkView ? monkView.def.martialArts!(monkView.level) : undefined;
  const bowBonus = (w: Weapon) => activeItems.filter((x) => x.e.rangedDamage?.weapons.includes(w.name)).map((x) => ({ label: x.name, value: x.e.rangedDamage!.bonus }));
  for (const x of readItems) {
    const w = x.r.base ? weaponByName(x.r.base) : undefined;
    if (!w || seen.has(x.i.name)) continue;
    seen.add(x.i.name);
    const magic = isOn(x) ? x.r.effect!.weapon ?? 0 : 0;
    const prof = weaponProficient(w);
    let ab: Ability = w.finesse || monkWeapon(w) ? (mods.DEX >= mods.STR ? "DEX" : "STR") : w.ranged ? "DEX" : "STR";
    if (hexWarrior && prof && !/Two-Handed/.test(w.properties) && mods.CHA > mods[ab]) ab = "CHA";
    const m = mods[ab];
    const parts = [
      { label: ABILITY_NAMES[ab], value: m },
      ...(prof ? [{ label: "Proficiency", value: pb }] : []),
      ...(archery && w.ranged ? [{ label: "Archery", value: 2 }] : []),
      ...(magic ? [{ label: x.i.name, value: magic }] : []),
    ];
    // Dueling (PHB p72): +2 damage with a melee weapon held in one hand and no other weapon.
    const duelingBonus = dueling && !w.ranged && !/Two-Handed/.test(w.properties) ? 2 : 0;
    const dmgParts = [{ label: ABILITY_NAMES[ab], value: m }, ...(magic ? [{ label: x.i.name, value: magic }] : []), ...(duelingBonus ? [{ label: "Dueling", value: duelingBonus }] : []), ...bowBonus(w)];
    const toHit = parts.reduce((s, p) => s + p.value, 0);
    const dmgBonus = dmgParts.reduce((s, p) => s + p.value, 0);
    let dice = w.damage;
    if (monkWeapon(w) && maDie && Number(maDie.slice(2)) > Number(dice.split("d")[1] ?? 0) && !dice.startsWith("2")) dice = maDie;
    const info = attackInfo(x.i.name, parts, dmgParts, dice, ab, [
      ...(prof ? [] : [`You aren't proficient with the ${w.name}, so your proficiency bonus isn't added to the attack.`]),
      ...(monkWeapon(w) ? ["Monk weapon: Dexterity or Strength, whichever is higher."] : w.finesse ? ["Finesse: Dexterity or Strength, whichever is higher."] : []),
      ...(duelingBonus ? ["Dueling: the +2 damage counts only while you hold no other weapon."] : []),
    ]);
    attacks.push({
      info,
      name: x.i.name,
      bonus: signed(toHit),
      damage: `${dice}${dmgBonus ? signed(dmgBonus) : ""} ${w.type}`,
      notes: `${w.simple ? "Simple" : "Martial"}, ${w.properties}${prof ? "" : " · not proficient (no PB)"}${ab === "CHA" ? " · Hex Warrior (CHA)" : ""}`,
      parts,
      dmgParts,
      extra: isOn(x) ? x.r.effect!.extra : undefined,
      via: w.ranged ? "ranged" : "melee",
    });
  }
  if (maDie) {
    const ab: Ability = mods.DEX >= mods.STR ? "DEX" : "STR";
    attacks.push({
      name: "Unarmed Strike",
      bonus: signed(mods[ab] + pb),
      damage: `${maDie}${mods[ab] ? signed(mods[ab]) : ""} Bludgeoning`,
      notes: "Martial Arts; one more as a Bonus Action after the Attack action",
      via: "melee",
      info: attackInfo("Unarmed Strike", [{ label: ABILITY_NAMES[ab], value: mods[ab] }, { label: "Proficiency", value: pb }], [{ label: ABILITY_NAMES[ab], value: mods[ab] }], maDie, ab, ["Martial Arts: Dexterity or Strength, whichever is higher."]),
    });
  }
  for (const r of spellRows) {
    if (r.level !== 0 || !r.spell?.damage || seen.has(r.name)) continue;
    seen.add(r.name);
    const dmg = cantripDamage(r.spell, x.level)!; // cantrips scale with the character level
    // The class's own cantrips use the sheet's spell attack / save DC (a Rod of the Pact Keeper counts); racial and feat ones their own.
    // an added class's cantrip uses that class's spell attack and DC
    const part = r.cls ? castingParts.find((p) => p.k.def.id === r.cls) : undefined;
    const own = r.kind === "Cantrip" && (r.cls ? !!part : r.source === CL.name);
    const cast = part ?? { spellAttack, spellDc, castParts };
    const atkBonus = own ? cast.spellAttack : r.attackBonus;
    const saveDc = own ? cast.spellDc : r.saveDc;
    const hit = r.spell.attack ? signed(atkBonus) : r.spell.save ? `${r.spell.save} ${saveDc}` : "—";
    const cantripInfo: Breakdown | undefined = r.spell.attack
      ? { title: `${r.name}: attack`, signed: true, lines: own ? cast.castParts(false, "spellAttack") : [{ label: "Proficiency bonus", value: pb }, { label: `${ABILITY_NAMES[r.ability]} modifier`, note: "Your spellcasting ability", value: mods[r.ability] }], total: signed(atkBonus), notes: [] }
      : r.spell.save
        ? { title: `${r.name}: save DC`, lines: own ? cast.castParts(true, "spellDc") : [{ label: "Base", value: 8 }, { label: "Proficiency bonus", value: pb }, { label: `${ABILITY_NAMES[r.ability]} modifier`, note: "Your spellcasting ability", value: mods[r.ability] }], total: String(saveDc), notes: [] }
        : undefined;
    attacks.push({ name: r.name, bonus: hit, damage: dmg, notes: `${r.spell.range}, ${r.spell.components}`, via: r.spell.attack ?? (r.spell.save ? "area" : undefined), info: cantripInfo });
  }
  return attacks;
}
