// Multiclassing (2014): the three tables, read off the book pages (docs/multiclassing.md, 2026-12-10).
// - Prerequisites: Player's Handbook p163, "Multiclassing Prerequisites"; Artificer: Tasha's p10, "Multiclassing and
//   the Artificer" (Intelligence 13).
// - Proficiencies a class gives when it isn't your first: Player's Handbook p164, "Multiclassing Proficiencies";
//   Artificer: Tasha's p10.
// - Spell slots of a character with Spellcasting from two or more classes: Player's Handbook p165, "Multiclass
//   Spellcaster: Spell Slots per Spell Level" (checked on the page image, rows 1-20).
import type { Ability, SkillId } from "../data/core";
import type { ArmorCategory } from "../data/equipment";

/** Scores a class needs (13 or more). `any`: one of them is enough (Fighter: STR or DEX); otherwise all of them. */
export const MC_PREREQ: Record<string, { abilities: Ability[]; any?: boolean }> = {
  barbarian: { abilities: ["STR"] },
  bard: { abilities: ["CHA"] },
  cleric: { abilities: ["WIS"] },
  druid: { abilities: ["WIS"] },
  fighter: { abilities: ["STR", "DEX"], any: true },
  monk: { abilities: ["DEX", "WIS"] },
  paladin: { abilities: ["STR", "CHA"] },
  ranger: { abilities: ["DEX", "WIS"] },
  rogue: { abilities: ["DEX"] },
  sorcerer: { abilities: ["CHA"] },
  warlock: { abilities: ["CHA"] },
  wizard: { abilities: ["INT"] },
  artificer: { abilities: ["INT"] },
};

export const MC_MIN_SCORE = 13;

/** What a class gives when it isn't your first: no saving throws, and only these proficiencies. */
export interface McProficiencies {
  armor: ArmorCategory[];
  simple?: boolean;
  martial?: boolean;
  weapons?: string[];
  /** Skills: how many, and from where ("any" = any skill; "class" = the class's own skill list). */
  skills?: { count: number; from: "any" | "class" };
  tools?: string[];
  /** One musical instrument of your choice (Bard). */
  instrument?: boolean;
}

export const MC_PROFICIENCIES: Record<string, McProficiencies> = {
  barbarian: { armor: ["shield"], simple: true, martial: true },
  bard: { armor: ["light"], skills: { count: 1, from: "any" }, instrument: true },
  cleric: { armor: ["light", "medium", "shield"] },
  druid: { armor: ["light", "medium", "shield"] },
  fighter: { armor: ["light", "medium", "shield"], simple: true, martial: true },
  monk: { armor: [], simple: true, weapons: ["Shortsword"] },
  paladin: { armor: ["light", "medium", "shield"], simple: true, martial: true },
  ranger: { armor: ["light", "medium", "shield"], simple: true, martial: true, skills: { count: 1, from: "class" } },
  rogue: { armor: ["light"], skills: { count: 1, from: "class" }, tools: ["Thieves' Tools"] },
  sorcerer: { armor: [] },
  warlock: { armor: ["light"], simple: true },
  wizard: { armor: [] },
  artificer: { armor: ["light", "medium", "shield"], tools: ["Thieves' Tools", "Tinker's Tools"] },
};

/** The Multiclass Spellcaster table: slots per spell level (1st first) by combined caster level (index 1-20). */
export const MC_SLOTS: number[][] = [
  [],
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

/**
 * How much a class adds to the combined caster level (PHB p164; Tasha's p10 for the Artificer): bard, cleric, druid,
 * sorcerer and wizard all their levels; paladin and ranger half, rounded down; Eldritch Knight and Arcane Trickster a
 * third, rounded down; artificer half, rounded up. Warlocks add nothing (Pact Magic stays apart).
 */
export function casterLevels(classId: string, level: number, thirdCaster: boolean): number {
  if (["bard", "cleric", "druid", "sorcerer", "wizard"].includes(classId)) return level;
  if (classId === "paladin" || classId === "ranger") return Math.floor(level / 2);
  if (classId === "artificer") return Math.ceil(level / 2);
  if (thirdCaster) return Math.floor(level / 3);
  return 0;
}

/** The scores a class asks for that this character lacks ([] = qualifies). */
export function missingPrereq(classId: string, scores: Record<Ability, number>): Ability[] {
  const p = MC_PREREQ[classId];
  if (!p) return [];
  const low = p.abilities.filter((a) => scores[a] < MC_MIN_SCORE);
  return p.any ? (low.length === p.abilities.length ? low : []) : low;
}

/** The skill list a non-first class picks its skill from. */
export const mcSkillPool = (classId: string, classSkills: SkillId[] | "any"): SkillId[] | "any" =>
  MC_PROFICIENCIES[classId]?.skills?.from === "any" ? "any" : classSkills;
