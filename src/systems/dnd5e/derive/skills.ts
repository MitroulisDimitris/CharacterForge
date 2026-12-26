// Part of deriveCharacter (derive.ts): skills, expertise, saving throws and the half-proficiency features.
import { ABILITIES, ABILITY_NAMES, SKILLS, signed, skillName, type Ability, type AbilityScores, type SkillId } from "../data/core";
import { expertiseLimit } from "../data/classes";
import { featIn } from "../rules";
import type { Breakdown, BreakdownLine } from "./types";
import type { ClassPicks, ClassView, Ctx } from "./context";
import type { Feats } from "./feats";
import { MC_PROFICIENCIES } from "../data2014/multiclass";
import { classPicks } from "./context";

/** How many skills a class lets you pick: all its own for the first class, the Multiclassing table's for an added one. */
export const classSkillCount = (k: ClassView) => (k.first ? k.def.skills.count : (MC_PROFICIENCIES[k.def.id]?.skills?.count ?? 0));

/** Saving throws come from the first class only (multiclassing); an added class gives its multiclass skill pick, and
 *  its own expertise and subclass skills. */
export function skillsAndSaves(x: Ctx, k: ClassView, { feats, featTab, featSection }: Feats, { hasInvocation, deftExplorer }: ClassPicks, mods: AbilityScores, itemParts: { save: { label: string; value: number }[]; check: { label: string; value: number }[] }, itemSave: number, itemCheck: number, more: ClassView[] = []) {
  const { c, R, is2014, pb, species, lineage, bg, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const level = k.level;
  const skillSources = new Map<SkillId, string[]>();
  const addSkill = (s: SkillId, from: string) => skillSources.set(s, [...(skillSources.get(s) ?? []), from]);
  if (bg.custom) c.bgCustomSkills.slice(0, 2).forEach((s) => addSkill(s, bg.name));
  else bg.skills.forEach((s) => addSkill(s, bg.name));
  species.skills?.forEach((s) => addSkill(s, species.name));
  lineage?.skills?.forEach((s) => addSkill(s, lineage.name));
  const speciesSkillCount = species.skillChoice?.count ?? lineage?.skillChoiceCount ?? 0;
  if (speciesSkillCount) c.speciesSkills.slice(0, speciesSkillCount).forEach((s) => addSkill(s, species.name));
  c.classSkills.slice(0, CL.skills.count).forEach((s) => addSkill(s, CL.name));
  if (subclassActive && subclass!.skillChoice) c.subclassSkills.slice(0, subclass!.skillChoice.count).forEach((s) => addSkill(s, subclass!.name));
  if (subclassActive) subclass!.skills?.forEach((s) => addSkill(s, subclass!.name));
  if (hasInvocation("beguilingInfluence")) (["deception", "persuasion"] as SkillId[]).forEach((s) => addSkill(s, "Beguiling Influence"));
  for (const m of more) {
    m.c.classSkills.slice(0, classSkillCount(m)).forEach((s) => addSkill(s, m.def.name));
    if (m.active && m.subclass!.skillChoice) m.c.subclassSkills.slice(0, m.subclass!.skillChoice.count).forEach((s) => addSkill(s, m.subclass!.name));
    if (m.active) m.subclass!.skills?.forEach((s) => addSkill(s, m.subclass!.name));
    if (classPicks(x, m).hasInvocation("beguilingInfluence")) (["deception", "persuasion"] as SkillId[]).forEach((s) => addSkill(s, "Beguiling Influence"));
  }
  for (const f of feats) {
    if (f.id === "skilled") f.choices.skills.slice(0, 3).forEach((s) => addSkill(s, "Skilled"));
    if (f.id === "skillExpert" || f.id === "prodigy") f.choices.skills.slice(0, 1).forEach((s) => addSkill(s, featIn(R, f.id).name));
    if (f.id === "squatNimbleness") f.choices.skills.slice(0, 1).forEach((s) => addSkill(s, "Squat Nimbleness"));
  }
  // A clash usually shows up after the class step (a background or race gives the same skill), so the first class's
  // skill picks are offered again on the Skills tab while there is one (SkillsTab.tsx; Chrome QA 2026-12-10).
  // Two fixed sources (a race and a background) can't be repicked: any other skill instead (PHB, chapter 4), `skillSwaps`.
  const skillClashes: { skill: SkillId; from: string[]; pick?: SkillId }[] = [];
  for (const [s, from] of [...skillSources]) {
    if (from.length < 2) continue;
    const own = from.includes(CL.name);
    const want = own ? undefined : c.skillSwaps?.[s];
    const pick = want && SKILLS.some((k) => k.id === want) && !skillSources.has(want) ? want : undefined;
    if (pick) addSkill(pick, `${from[from.length - 1]} (instead of ${skillName(s)})`);
    if (!own) skillClashes.push({ skill: s, from, pick });
    if (!pick)
      warnings.push({ level: "warn", tab: "skills", section: own ? "class-skills" : "skill-swap", text: `${skillName(s)} is granted twice (${from.join(" + ")}). Pick a different skill for one of them.` });
  }

  // Expertise (double proficiency).
  const expertise = new Map<string, string>();
  const expertiseMax = expertiseLimit(CL, level);
  c.expertise.slice(0, expertiseMax).forEach((s) => expertise.set(s, "Expertise"));
  if (subclassActive && subclass!.expertiseSkills) subclass!.skills?.forEach((s) => expertise.set(s, subclass!.name));
  if (subclassActive && subclass!.skillChoice?.expertise) c.subclassSkills.slice(0, subclass!.skillChoice.count).forEach((s) => expertise.set(s, subclass!.name));
  if (deftExplorer && c.deftExpertise) expertise.set(c.deftExpertise, "Deft Explorer");
  for (const m of more) {
    m.c.expertise.slice(0, expertiseLimit(m.def, m.level)).forEach((s) => expertise.set(s, "Expertise"));
    if (m.active && m.subclass!.expertiseSkills) m.subclass!.skills?.forEach((s) => expertise.set(s, m.subclass!.name));
    if (m.active && m.subclass!.skillChoice?.expertise) m.c.subclassSkills.slice(0, m.subclass!.skillChoice.count).forEach((s) => expertise.set(s, m.subclass!.name));
    if (classPicks(x, m).deftExplorer && m.c.deftExpertise) expertise.set(m.c.deftExpertise, "Deft Explorer");
  }
  for (const f of feats) if ((f.id === "skillExpert" || f.id === "prodigy") && f.choices.expertise) expertise.set(f.choices.expertise, featIn(R, f.id).name);
  for (const [s, from] of expertise) {
    if (s !== "thieves" && !skillSources.has(s as SkillId)) {
      // Deft Explorer's pick lives on the Class tab: send the to-do there (feedback 2026-11-17)
      if (from === "Deft Explorer") warnings.push({ level: "warn", tab: "class", section: more.some((m) => m.def.id === "ranger") ? "ranger-ranger" : "ranger", text: `Deft Explorer: you're no longer proficient in ${skillName(s as SkillId)}; choose another skill for expertise.` });
      else warnings.push({ level: "warn", tab: "skills", section: "expertise", text: `${from}: you need proficiency in ${skillName(s as SkillId)} to have expertise in it.` });
    }
  }

  const saveProfs = new Set<Ability>(CL.saves);
  const saveFrom: Partial<Record<Ability, string>> = {};
  CL.saves.forEach((a) => (saveFrom[a] = `${CL.name} class`));
  for (const v of [k, ...more])
    if (v.active && v.subclass!.saveAt && v.level >= v.subclass!.saveAt.level) {
      saveProfs.add(v.subclass!.saveAt.ability);
      saveFrom[v.subclass!.saveAt.ability] ??= v.subclass!.name;
    }
  for (const f of feats) {
    if (f.id !== "resilient") continue;
    const a = f.plusOne;
    if (saveProfs.has(a)) warnings.push({ level: "warn", tab: featTab(f), section: featSection(f), text: `Resilient (${a}) gives a save you already have. Pick a different ability for full value.` });
    saveProfs.add(a);
    saveFrom[a] ??= "Resilient (feat)";
  }
  // Monk 14, Diamond Soul: every save; rogue 15, Slippery Mind: Wisdom (PHB p79, p96)
  if (is2014)
    for (const v of [k, ...more]) {
      const [gets, from]: [readonly Ability[], string] = v.def.id === "monk" && v.level >= 14 ? [ABILITIES, "Diamond Soul"] : v.def.id === "rogue" && v.level >= 15 ? [["WIS"], "Slippery Mind"] : [[], ""];
      for (const a of gets) {
        saveProfs.add(a);
        saveFrom[a] ??= from;
      }
    }
  // Paladin's Aura of Protection (6th): + CHA modifier (min +1) to the paladin's own saves too
  const aura = is2014 && [k, ...more].some((v) => v.def.id === "paladin" && v.level >= 6) ? Math.max(1, mods.CHA) : 0;
  const saves = ABILITIES.map((a) => {
    const proficient = saveProfs.has(a);
    const bonus = mods[a] + (proficient ? pb : 0) + itemSave + aura;
    const info: Breakdown = {
      title: `${ABILITY_NAMES[a]} saving throw`,
      signed: true,
      lines: [
        { label: `${ABILITY_NAMES[a]} modifier`, value: mods[a] },
        ...(proficient ? [{ label: "Proficiency bonus", note: saveFrom[a], value: pb }] : []),
        ...(aura ? [{ label: "Aura of Protection", note: "Your Charisma modifier, at least +1", value: aura }] : []),
        ...itemParts.save,
      ],
      total: signed(bonus),
      notes: proficient ? [] : ["You aren't proficient in this save, so your proficiency bonus isn't added."],
    };
    return { ability: a, proficient, bonus, info };
  });
  // Bard Jack of All Trades: half PB on checks without proficiency (initiative too).
  const jack = [k, ...more].some((v) => v.def.id === "bard" && v.level >= 2) ? Math.floor(pb / 2) : 0;
  // Champion's Remarkable Athlete (7th): half PB, rounded up, on STR, DEX and CON checks without proficiency.
  const athlete = [k, ...more].some((v) => v.active && v.subclass!.id === "champion" && v.level >= 7) ? Math.ceil(pb / 2) : 0;
  const unskilled = (a: string) => Math.max(jack, ["STR", "DEX", "CON"].includes(a) ? athlete : 0);
  // Which of the two half-proficiency features gives the unproficient bonus on an ability's checks.
  const unskilledLine = (a: string): BreakdownLine[] => {
    const u = unskilled(a);
    if (!u) return [];
    const isAthlete = ["STR", "DEX", "CON"].includes(a) && athlete > 0 && u === athlete;
    return [{ label: isAthlete ? "Remarkable Athlete" : "Jack of All Trades", note: `Half your proficiency bonus, rounded ${isAthlete ? "up" : "down"}, on checks you aren't proficient in`, value: u }];
  };
  const skills = SKILLS.map((s) => {
    const prof = skillSources.has(s.id);
    const expert = prof && expertise.has(s.id);
    const bonus = mods[s.ability] + (prof ? pb : unskilled(s.ability)) + (expert ? pb : 0) + itemCheck;
    const info: Breakdown = {
      title: `${s.name} (${ABILITY_NAMES[s.ability as Ability]})`,
      signed: true,
      lines: [
        { label: `${ABILITY_NAMES[s.ability as Ability]} modifier`, value: mods[s.ability] },
        ...(prof ? [{ label: "Proficiency bonus", note: (skillSources.get(s.id) ?? []).join(" + "), value: pb }] : unskilledLine(s.ability)),
        ...(expert ? [{ label: "Expertise", note: expertise.get(s.id) === "Expertise" ? "Double proficiency" : `Double proficiency (${expertise.get(s.id)})`, value: pb }] : []),
        ...itemParts.check,
      ],
      total: signed(bonus),
      notes: prof || unskilled(s.ability) ? [] : ["You aren't proficient in this skill, so your proficiency bonus isn't added."],
    };
    return { id: s.id, name: s.name, ability: s.ability as Ability, proficient: prof, expert, sources: skillSources.get(s.id) ?? [], bonus, info };
  });
  const skillBonus = (id: SkillId) => skills.find((s) => s.id === id)!.bonus;
  return { speciesSkillCount, expertiseMax, saves, skills, skillClashes, skillBonus, unskilled, unskilledLine };
}
