// Part of deriveCharacter (derive.ts): armor class, initiative, speed, darkvision and resistances.
import { ABILITY_NAMES, type AbilityScores } from "../data/core";
import { armorByName, type Armor } from "../data/equipment";
import type { Breakdown, BreakdownLine, FeatEntry } from "./types";
import { signed } from "../data/core";
import type { ClassPicks, ClassView, Ctx } from "./context";
import type { Items } from "./items";
import type { Proficiencies } from "./proficiencies";

export function defense(x: Ctx, k: ClassView, feats: FeatEntry[], hasFeat: (id: string) => boolean, { style, style2, hasInvocation }: ClassPicks, scores: AbilityScores, mods: AbilityScores, { readItems, isOn, activeItems, itemParts, itemCheck }: Items, { armorProfs, armorProficient }: Proficiencies, pb: number, unskilled: (a: string) => number, unskilledLine: (a: string) => BreakdownLine[]) {
  const { is2014, species, lineage, exhaustion, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const level = k.level;
  // Worn armour and shields (magic ones read from the name: "Chain Mail +1", "Shield, +2").
  const owned = readItems
    .map((x) => {
      const a = x.r.base ? armorByName(x.r.base) : undefined;
      return a ? { ...a, name: x.i.name, magic: isOn(x) ? (x.r.effect!.armor ?? 0) : 0 } : undefined;
    })
    .filter((a): a is Armor & { magic: number } => !!a);
  const bodyArmor = owned.filter((a) => a.category !== "shield");
  for (const a of bodyArmor) if (!armorProficient(a)) warnings.push({ level: "info", tab: "equipment", section: "armor-class", text: `You aren't proficient with ${a.name}, so it isn't counted in your AC (wearing it would block spellcasting and give Disadvantage on STR/DEX rolls).` });
  const shield = owned.find((a) => a.category === "shield");
  const shieldUsable = !!shield && armorProfs.has("shield");
  if (shield && !shieldUsable) warnings.push({ level: "info", tab: "equipment", section: "armor-class", text: "You aren't proficient with shields, so your shield isn't counted in your AC." });
  const medMax = hasFeat("mediumArmorMaster") ? 3 : 2;
  const defense = style === "defense" || style2 === "defense" || feats.some((f) => f.id === "fightingInitiate" && f.choices.style === "defense");
  type AcOption = { ac: number; note: string; armored: boolean; shieldOk: boolean; parts: BreakdownLine[] };
  const dexLine = (dex: number, cap?: number): BreakdownLine[] =>
    dex === 0 ? [] : [{ label: "Dexterity modifier", value: dex, note: cap !== undefined && mods.DEX > cap ? `Your Dexterity modifier is +${mods.DEX}; this armor allows at most +${cap}` : undefined }];
  const acOptions: AcOption[] = [{ ac: 10 + mods.DEX, note: "Unarmored (10 + DEX)", armored: false, shieldOk: true, parts: [{ label: "No armor: base", value: 10 }, ...dexLine(mods.DEX)] }];
  if (CL.unarmored) acOptions.push({ ac: CL.unarmored.ac(scores), note: CL.unarmored.note, armored: false, shieldOk: CL.unarmored.shieldOk, parts: [{ label: CL.unarmored.note, value: CL.unarmored.ac(scores) }] });
  if (subclassActive && subclass!.unarmoredAc) acOptions.push({ ac: subclass!.unarmoredAc(scores), note: subclass!.acNote!, armored: false, shieldOk: true, parts: [{ label: subclass!.acNote!, value: subclass!.unarmoredAc(scores) }] });
  if (hasFeat("dragonHide")) acOptions.push({ ac: 13 + mods.DEX, note: "Dragon Hide (13 + DEX)", armored: false, shieldOk: true, parts: [{ label: "Dragon Hide (feat): base", value: 13 }, ...dexLine(mods.DEX)] });
  if (hasInvocation("armorOfShadows")) acOptions.push({ ac: 13 + mods.DEX, note: "Mage Armor (Armor of Shadows, 13 + DEX)", armored: false, shieldOk: true, parts: [{ label: "Mage Armor (Armor of Shadows): base", value: 13 }, ...dexLine(mods.DEX)] });
  for (const { name, e } of activeItems)
    if (e.acBase) {
      const dex = e.acDexMax == null ? mods.DEX : Math.min(mods.DEX, e.acDexMax);
      acOptions.push({ ac: e.acBase + dex, note: `${name} (${e.acBase}${e.acDexMax === 0 ? "" : " + DEX"})`, armored: false, shieldOk: true, parts: [{ label: `${name}: base`, value: e.acBase }, ...dexLine(dex, e.acDexMax ?? undefined)] });
    }
  for (const a of bodyArmor.filter(armorProficient)) {
    const cap = a.maxDex === undefined ? undefined : a.category === "medium" ? medMax : a.maxDex;
    const dex = cap === undefined ? mods.DEX : Math.min(mods.DEX, cap);
    acOptions.push({
      ac: a.ac + a.magic + dex + (defense ? 1 : 0),
      note: `${a.name} (${a.ac}${a.magic ? ` + ${a.magic} magic` : ""}${a.maxDex === 0 ? "" : " + DEX"}${defense ? " + 1 Defense" : ""})`,
      armored: true,
      shieldOk: true,
      parts: [{ label: `${a.name}: base`, value: a.ac }, ...(a.magic ? [{ label: "Magic bonus", value: a.magic }] : []), ...dexLine(dex, cap), ...(defense ? [{ label: "Defense (fighting style)", value: 1 }] : [])],
    });
  }
  const shieldAc = 2 + (shield?.magic ?? 0);
  const best = acOptions.map((o) => ({ ...o, total: o.ac + (shieldUsable && o.shieldOk ? shieldAc : 0) })).sort((x, y) => y.total - x.total)[0];
  const usingShield = shieldUsable && best.shieldOk;
  // Rings, cloaks, ioun stones; Bracers of Defense only with no armour and no shield.
  const acItems = activeItems.flatMap(({ name, e }) => [
    ...(e.ac ? [{ label: name, value: e.ac }] : []),
    ...(e.acUnarmored && !best.armored && !usingShield ? [{ label: name, value: e.acUnarmored }] : []),
  ]);
  const ac = best.total + acItems.reduce((s, p) => s + p.value, 0);
  const acLines: BreakdownLine[] = [...best.parts, ...(usingShield ? [{ label: shield!.name, value: shieldAc, note: shield!.magic ? `+2 shield, +${shield!.magic} magic` : undefined }] : []), ...acItems.map((p) => ({ label: p.label, value: p.value }))];
  const acNote = best.note + (usingShield ? ` + ${shield!.name === "Shield" ? "Shield" : shield!.name}` : "") + acItems.map((p) => ` + ${p.value} ${p.label}`).join("");
  const wornArmor = best.armored ? bodyArmor.find((a) => best.note.startsWith(a.name)) : undefined;
  if (wornArmor?.strength && scores.STR < wornArmor.strength && !species.traits.some((t) => /not reduced by heavy armor/i.test(t.text))) warnings.push({ level: "info", tab: "equipment", section: "inventory", text: `${wornArmor.name} needs STR ${wornArmor.strength}: your speed drops by 10 ft while wearing it.` });
  if (CL.id === "druid" && owned.some((a) => /mail|plate|chain|splint|breastplate/i.test(a.name))) warnings.push({ level: "info", tab: "equipment", section: "inventory", text: "Druids refuse to wear metal armor; pick hide, leather or padded armor and a wooden shield." });

  const initBonus = subclassActive && subclass!.initiativeBonus ? mods[subclass!.initiativeBonus] : 0;
  const alertBonus = hasFeat("alert") ? (is2014 ? 5 : pb) : 0;
  const initiative = mods.DEX + alertBonus + initBonus + unskilled("DEX") + itemCheck;
  const initiativeBd: Breakdown = {
    title: "Initiative",
    signed: true,
    lines: [
      { label: "Dexterity modifier", value: mods.DEX },
      ...(alertBonus ? [{ label: "Alert (feat)", value: alertBonus }] : []),
      ...(initBonus ? [{ label: subclass!.name, note: `Your ${ABILITY_NAMES[subclass!.initiativeBonus!]} modifier`, value: initBonus }] : []),
      ...unskilledLine("DEX"),
      ...itemParts.check,
    ],
    total: signed(initiative),
    notes: [],
  };
  const armorWorn: "none" | "light" | "medium" | "heavy" = wornArmor ? (wornArmor.category as "light" | "medium" | "heavy") : "none";
  const classSpeed = CL.speedBonus ? CL.speedBonus(level, armorWorn, shieldUsable && best.shieldOk) : 0;
  // Dwarves: "Your speed is not reduced by wearing heavy armor" (PHB p20)
  const heavyArmorOk = species.traits.some((t) => /not reduced by heavy armor/i.test(t.text));
  const strPenalty = !heavyArmorOk && wornArmor?.strength && scores.STR < wornArmor.strength ? 10 : 0;
  const speed = (lineage?.speed ?? species.speed) + (is2014 && hasFeat("mobile") ? 10 : 0) + (hasFeat("squatNimbleness") ? 5 : 0) + classSpeed - strPenalty;
  // Exhaustion (Player's Handbook, appendix A): 2 = speed halved, 5 = speed 0 (4 halves hit points: hitPoints.ts).
  const speedNow = exhaustion >= 5 ? 0 : exhaustion >= 2 ? Math.floor(speed / 2) : speed;
  const speedLines: BreakdownLine[] = [
    { label: `${lineage?.speed !== undefined ? lineage.name : species.name}: base speed`, value: lineage?.speed ?? species.speed },
    ...(is2014 && hasFeat("mobile") ? [{ label: "Mobile (feat)", value: 10 }] : []),
    ...(hasFeat("squatNimbleness") ? [{ label: "Squat Nimbleness (feat)", value: 5 }] : []),
    ...(classSpeed ? [{ label: CL.id === "monk" ? "Unarmored Movement (monk)" : CL.id === "barbarian" ? "Fast Movement (barbarian)" : `${CL.name} features`, value: classSpeed }] : []),
    ...(strPenalty ? [{ label: `${wornArmor!.name} needs STR ${wornArmor!.strength}`, value: -strPenalty }] : []),
    ...(speedNow !== speed ? [{ label: exhaustion >= 5 ? "Exhaustion 5: speed is 0" : `Exhaustion ${exhaustion}: speed halved`, value: speedNow - speed }] : []),
  ];
  const darkvision = Math.max(lineage?.darkvision ?? species.darkvision, subclassActive ? (subclass!.darkvision ?? 0) : 0);
  const resistances = [...species.resistances, ...(lineage?.resistances ?? []), ...(hasFeat("infernalConstitution") ? ["Cold", "Poison"] : [])];
  const immunities = species.immunities ?? [];
  return { ac, acNote, acLines, acItems, initiative, initiativeBd, speed, speedNow, speedLines, darkvision, resistances, immunities };
}
