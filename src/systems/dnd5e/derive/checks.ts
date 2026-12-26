// Part of deriveCharacter (derive.ts): the checks on choices still to make (race, class, subclass, ranger, invocations, feats…).
import { picksAt } from "../data/sorcerer";
import { weaponByName } from "../data/equipment";
import { FAVORED_ENEMIES, stylesFor } from "../data2014/classes";
import { INVOCATIONS, PACT_BOONS } from "../data2014/warlock";
import { featIn, inBooks } from "../rules";
import { classPicks, type ClassPicks, type ClassView, type Ctx } from "./context";
import type { Feats } from "./feats";
import { classSkillCount } from "./skills";
import { expertiseLimit } from "../data/classes";
import { classSection } from "./types";
import { levelLimit, overLimit } from "./overLimit";

export function choiceChecks(x: Ctx, k: ClassView, feats: Feats, picks: ClassPicks, speciesSkillCount: number, expertiseMax: number, pickedWeapons: string[], more: ClassView[] = []) {
  const { c, species, lineage, warnings } = x;
  const { feats: list, featTab, featSection } = feats;
  if (species.lineages && !lineage && c.species) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose a ${species.lineageLabel}.` });
  if (speciesSkillCount && c.speciesSkills.length < speciesSkillCount)
    warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose ${speciesSkillCount - c.speciesSkills.length} more ${species.name} skill(s).` });
  classChecks(x, k, picks, expertiseMax, pickedWeapons);
  // Multiclassing: each added class's own choices, in its own cards.
  for (const m of more) classChecks(x, m, classPicks(x, m), expertiseLimit(m.def, m.level), pickedWeapons);
  otherChecks(x, list, featTab, featSection);
}

/** One class's choices still to make (its skills, subclass, style, expertise, invocations, ranger picks…). */
function classChecks(x: Ctx, k: ClassView, { styleActive, style2, deftExplorer: tashaRanger }: ClassPicks, expertiseMax: number, pickedWeapons: string[]) {
  const { books, is2014, warnings, bookWarn } = x;
  const c = k.c;
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const level = k.level;
  const sec = (s: string) => classSection(k, s);
  const skillCount = classSkillCount(k);
  if (c.classSkills.length < skillCount) warnings.push({ level: "warn", tab: "class", section: sec("class-skills"), text: `Choose ${skillCount - c.classSkills.length} more ${CL.name} skill(s).` });
  if (is2014 && level >= CL.subclassLevel && CL.subclasses.length && !subclass) warnings.push({ level: "warn", tab: "class", section: sec("subclass"), text: `Choose your ${CL.subclassLabel}.` });
  if (subclassActive && subclass!.options && !subOption) warnings.push({ level: "warn", tab: "class", section: sec("subclass"), text: `Choose your ${subclass!.optionLabel}.` });
  if (subclassActive && subclass!.skillChoice && c.subclassSkills.length < subclass!.skillChoice.count)
    warnings.push({ level: "warn", tab: "class", section: sec("subclass"), text: `${subclass!.name}: choose ${subclass!.skillChoice.count - c.subclassSkills.length} skill(s).` });
  if (styleActive && !stylesFor(CL).some((s) => s.id === c.fightingStyle && inBooks(books, s.book))) warnings.push({ level: "warn", tab: "class", section: sec("fighting-style"), text: "Choose a Fighting Style." });
  if (c.expertise.length < expertiseMax) warnings.push({ level: "warn", tab: "class", section: sec("expertise"), text: `Expertise: choose ${expertiseMax - c.expertise.length} more.` });
  if (subclassActive && subclass!.picks) {
    const want = picksAt(subclass!.picks, level);
    const have = c.subclassPicks.filter((p) => subclass!.picks!.options.some((o) => o.id === p)).length;
    // separate choices (the Hunter's techniques): each reached one needs its own pick
    const groups = (subclass!.picks.groups ?? []).filter((g) => level >= g.level);
    const inGroup = (g: string) => subclass!.picks!.options.filter((o) => o.group === g && c.subclassPicks.includes(o.id)).length;
    if (groups.length) {
      for (const g of groups) {
        const n = inGroup(g.id);
        if (n !== 1) warnings.push({ level: n > 1 ? "error" : "warn", tab: "class", section: sec("subclass"), text: `${g.label}: ${n} of 1 chosen.`, info: overLimit(levelLimit(g.label, CL.name, level, 1), n, 1) });
      }
    } else if (have !== want) warnings.push({ level: have > want ? "error" : "warn", tab: "class", section: sec("subclass"), text: `${subclass!.picks.label}: ${have} of ${want} chosen.`, info: overLimit(levelLimit(subclass!.picks.label, CL.name, level, want), have, want) });
    if (subclass!.picks.rule === "meleeAndRanged" && have === 2) {
      const ranged = pickedWeapons.filter((n) => weaponByName(n)?.ranged).length;
      if (ranged !== 1) warnings.push({ level: "error", tab: "class", section: sec("subclass"), text: `${subclass!.picks.label}: choose one melee and one ranged weapon.` });
    }
  }
  if (CL.invocations && level >= 2) {
    const want = CL.invocations[level];
    if (c.invocations.length !== want) warnings.push({ level: c.invocations.length > want ? "error" : "warn", tab: "class", section: sec("invocations"), text: `Eldritch Invocations: ${c.invocations.length} of ${want} chosen.`, info: overLimit(levelLimit("Eldritch Invocations", CL.name, level, want), c.invocations.length, want) });
    for (const id of c.invocations) {
      const x = INVOCATIONS.find((i) => i.id === id);
      if (!x) continue;
      bookWarn(`The ${x.name} invocation`, x.book, "class", sec("invocations"));
      if (x.level && level < x.level) warnings.push({ level: "error", tab: "class", section: sec("invocations"), text: `${x.name} needs warlock level ${x.level}.` });
      if (x.eldritchBlast && !c.cantrips.includes("Eldritch Blast")) warnings.push({ level: "error", tab: "class", section: sec("invocations"), text: `${x.name} needs the Eldritch Blast cantrip.` });
      if (x.hex && !(c.prepared.includes("Hex") || c.subclass === "hexblade"))
        warnings.push({ level: "error", tab: "class", section: sec("invocations"), text: `${x.name} needs the Hex spell or a warlock feature that curses (Hexblade).` });
      if (x.pact && (c.pactBoon !== x.pact || level < (CL.pactBoonLevel ?? 99))) warnings.push({ level: "error", tab: "class", section: sec("invocations"), text: `${x.name} needs the Pact of the ${x.pact[0].toUpperCase() + x.pact.slice(1)}.` });
    }
  }
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel && !PACT_BOONS.some((b) => b.id === c.pactBoon)) warnings.push({ level: "warn", tab: "class", section: sec("pact-boon"), text: "Choose your Pact Boon." });
  if (CL.infusions && level >= 2 && c.infusions.length !== CL.infusions[level])
    warnings.push({ level: c.infusions.length > CL.infusions[level] ? "error" : "warn", tab: "class", section: sec("infusions"), text: `Infusions: ${c.infusions.length} of ${CL.infusions[level]} known.`, info: overLimit(levelLimit("Infusions known", CL.name, level, CL.infusions[level]), c.infusions.length, CL.infusions[level]) });
  if (CL.choices?.includes("favoredEnemy") && !tashaRanger && !FAVORED_ENEMIES.includes(c.favoredEnemy)) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a favored enemy." });
  if (CL.choices?.includes("naturalExplorer") && !tashaRanger && !c.favoredTerrain) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a favored terrain." });
  // PHB ranger 6th / 10th: one more favored enemy and terrain (none of them twice)
  if (CL.choices?.includes("favoredEnemy") && !tashaRanger && level >= 6) {
    if (!FAVORED_ENEMIES.includes(c.favoredEnemy2) || c.favoredEnemy2 === c.favoredEnemy) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a second favored enemy (6th level)." });
    if (!c.favoredTerrain2 || c.favoredTerrain2 === c.favoredTerrain) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a second favored terrain (6th level)." });
    if (level >= 10 && (!c.favoredTerrain3 || [c.favoredTerrain, c.favoredTerrain2].includes(c.favoredTerrain3))) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a third favored terrain (10th level)." });
    if (level >= 14 && (!FAVORED_ENEMIES.includes(c.favoredEnemy3) || [c.favoredEnemy, c.favoredEnemy2].includes(c.favoredEnemy3))) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Choose a third favored enemy (14th level)." });
  }
  // Champion 10th: Additional Fighting Style
  if (style2 !== undefined && subclassActive && subclass!.id === "champion" && level >= 10 && (!c.fightingStyle2 || c.fightingStyle2 === c.fightingStyle))
    warnings.push({ level: "warn", tab: "class", section: sec("fighting-style-2"), text: "Additional Fighting Style: choose a second style." });
  // pick options with a level requirement (Rune Knight's Hill and Storm runes, 6th-level disciplines)
  if (subclassActive && subclass!.picks)
    for (const o of subclass!.picks.options.filter((x) => x.level && level < x.level && c.subclassPicks.includes(x.id)))
      warnings.push({ level: "error", tab: "class", section: sec("subclass"), text: `${o.name} needs ${CL.name.toLowerCase()} level ${o.level}.` });
  if (tashaRanger && !c.deftExpertise) warnings.push({ level: "warn", tab: "class", section: sec("ranger"), text: "Deft Explorer: choose a skill for expertise." });
}

/** The custom background's and the feats' choices, and the size. */
function otherChecks(x: Ctx, feats: Feats["feats"], featTab: Feats["featTab"], featSection: Feats["featSection"]) {
  const { c, R, species, bg, warnings } = x;
  if (bg.custom) {
    if (c.bgCustomSkills.length < 2) warnings.push({ level: "warn", tab: "background", section: "custom-background", text: `Custom background: choose ${2 - c.bgCustomSkills.length} more skill(s).` });
    if (!c.bgCustomFeature) warnings.push({ level: "info", tab: "background", section: "custom-background", text: "Custom background: pick the feature you borrow (agree it with your DM)." });
  }
  for (const f of feats) {
    const tab = featTab(f);
    if (f.id === "skilled" && f.choices.skills.length < 3) warnings.push({ level: "warn", tab, section: featSection(f), text: `Skilled (${f.from}): choose ${3 - f.choices.skills.length} more skill(s).` });
    if (f.id === "magicInitiate" && (!f.choices.miSpell || f.choices.miCantrips.some((x) => !x)))
      warnings.push({ level: "warn", tab, section: featSection(f), text: `Magic Initiate (${f.from}): fill in two cantrips and one 1st-level spell.` });
    if (f.id === "feyTouched" && !f.choices.miSpell) warnings.push({ level: "warn", tab, section: featSection(f), text: `Fey Touched (${f.from}): choose a 1st-level divination or enchantment spell.` });
    if (f.id === "shadowTouched" && !f.choices.miSpell) warnings.push({ level: "warn", tab, section: featSection(f), text: `Shadow Touched (${f.from}): choose a 1st-level illusion or necromancy spell.` });
    if ((f.id === "skillExpert" || f.id === "prodigy") && (!f.choices.skills[0] || !f.choices.expertise))
      warnings.push({ level: "warn", tab, section: featSection(f), text: `${featIn(R, f.id).name} (${f.from}): choose a skill and a skill for expertise.` });
    if (f.id === "fightingInitiate" && !f.choices.style) warnings.push({ level: "warn", tab, section: featSection(f), text: `Fighting Initiate (${f.from}): choose a fighting style.` });
  }
  if (!species.sizes.includes(c.size)) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${species.name} can't be ${c.size}.` });
}
