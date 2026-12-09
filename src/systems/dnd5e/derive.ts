// Turns the player's choices into everything the sheet shows, plus warnings.
// Works for both the 2014 and 2024 rules (see rules.ts for what differs) and for every class
// (data/classes.ts: 2024 has only the Sorcerer).
import { assignedCount, ROLL_COUNT } from "./rolls";
import {
  ABILITIES,
  ABILITY_NAMES,
  SKILLS,
  mod,
  profBonus,
  signed,
  skillName,
  type Ability,
  type AbilityScores,
  type Feature,
  type SkillId,
} from "./data/core";
import type { FeatId } from "./data/feats";
import { picksAt } from "./data/sorcerer";
import type { Species } from "./data/species";
import type { Background } from "./data/backgrounds";
import { cantripDamage, type Spell } from "./data/spells";
import { armorByName, weaponByName, type Armor, type ArmorCategory, type Weapon } from "./data/equipment";
import { MAX_ATTUNED, needsBase, readItem, type ExtraDamage, type ItemEffect } from "./magicItems";
import { expertiseLimit, spellLimit } from "./data/classes";
import { FAVORED_ENEMIES, FIGHTING_STYLES, stylesFor } from "./data2014/classes";
import { INFUSIONS, INVOCATIONS, PACT_BOONS } from "./data2014/warlock";
import { BACKGROUND_FEATURES } from "./data2014/backgrounds";
import type { Breakdown, BreakdownLine, Warning } from "../types";
export type { Breakdown, BreakdownLine } from "../types";
import { asiPick, type Character, type FeatChoices, type InventoryItem } from "./character";
import { asiLevels } from "./data2014/tables";
import { RULES, classOf, featIn, inBooks, onClassList, type Edition } from "./rules";

export type { Warning };

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_BUY_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUY_BUDGET = 27;
const ORD = ["0th", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

/** Every book each edition knows about (used when no list is given, e.g. tests). */
export const ALL_BOOKS: Record<Edition, string[]> = {
  "2024": ["PHB24", "PHB14", "XGE"],
  "2014": ["PHB14", "XGE", "TCE"],
};

const BOOK_NAMES: Record<string, string> = {
  PHB24: "the Player's Handbook (2024)",
  PHB14: "the Player's Handbook (2014)",
  XGE: "Xanathar's Guide to Everything",
  TCE: "Tasha's Cauldron of Everything",
};

const MI_ABILITY: Record<string, Ability> = { Bard: "CHA", Cleric: "WIS", Druid: "WIS", Sorcerer: "CHA", Warlock: "CHA", Wizard: "INT" };

/** Weapons races are trained in (2014). Keyed by species id or lineage id. */
const RACE_WEAPONS: Record<string, string[]> = {
  dwarf14: ["Battleaxe", "Handaxe", "Light Hammer", "Warhammer"],
  high: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  wood: ["Longsword", "Shortsword", "Shortbow", "Longbow"],
  drow: ["Rapier", "Shortsword", "Hand Crossbow"],
};

const NO_RACE: Species = { id: "", name: "No race yet", book: "PHB14", sizes: ["Medium", "Small"], speed: 30, darkvision: 0, resistances: [], traits: [], languages: ["Common"], extraLanguages: 0 };
const NO_BACKGROUND: Background = { id: "", name: "No background yet", book: "PHB14", skills: [], tools: "", equipment: "" };

export interface SpellRow {
  spell: Spell | undefined;
  name: string;
  level: number;
  source: string;
  /** "Prepared" counts against the limit (prepared or known); "Always" doesn't. */
  kind: "Cantrip" | "Prepared" | "Always" | "Innate";
  ability: Ability;
  saveDc: number;
  attackBonus: number;
  note?: string;
}

/** "+2 at levels 1–4 · +3 at levels 5–8 …" from the rule itself (profBonus), for the proficiency bonus card. */
function pbRanges(): string[] {
  const out: string[] = [];
  let from = 1;
  for (let l = 2; l <= 21; l++) {
    if (l === 21 || profBonus(l) !== profBonus(from)) {
      out.push(`${signed(profBonus(from))} at levels ${from}–${l - 1}`);
      from = l;
    }
  }
  return out;
}

export interface Attack {
  name: string;
  bonus: string;
  damage: string;
  notes: string;
  /** Where the to-hit bonus comes from (the dice result window lists these). */
  parts?: { label: string; value: number }[];
  /** Where the damage bonus comes from. */
  dmgParts?: { label: string; value: number }[];
  /** The (i) card: how the to-hit bonus and the damage bonus add up. */
  info?: Breakdown;
  /** Extra damage dice from the weapon's magic (some only "while lit", "against undead"). */
  extra?: ExtraDamage[];
  /** How it deals damage (the damage animation opens with it): a weapon shot or thrown at range, a melee
   *  strike, or a saving throw (a save cantrip). */
  via?: "ranged" | "melee" | "area";
}

/** Bard spells from any class: Magical Secrets (2 at 10th, part of Spells Known) and the College of Lore's Additional
 *  Magical Secrets (2 at 6th, on top). PHB p54-55. */
export const secretsAt = (cls: string, subclass: string, level: number) => ({
  fromClass: cls === "bard" && level >= 10 ? 2 : 0,
  fromLore: cls === "bard" && subclass === "lore" && level >= 6 ? 2 : 0,
});

/** Where an ASI level's card is on the Abilities tab (4th keeps the old "feat" id). */
export const asiSection = (level: number) => (level === 4 ? "feat" : `feat-${level}`);

export interface FeatEntry {
  id: FeatId;
  from: string;
  choices: FeatChoices;
  plusOne: Ability;
  /** Taken at an Ability Score Improvement (4th, 8th…): that level. */
  asiLevel?: number;
  /** A bonus feat from the DM: its slot. */
  bonus?: number;
}

export function deriveCharacter(c: Character, books: string[] = ALL_BOOKS[c.edition]) {
  const R = RULES[c.edition];
  const CL = classOf(R, c.cls);
  const is2014 = c.edition === "2014";
  const level = c.level;
  const pb = profBonus(level);
  // 2014 characters built from scratch may not have picked these yet: use empty placeholders
  // (no bonuses, skills or traits) rather than borrowing the first option's.
  const species = R.species.find((s) => s.id === c.species) ?? (is2014 && !c.species ? NO_RACE : R.species[0]);
  const lineage = species.lineages?.find((l) => l.id === c.lineage);
  const bg = R.backgrounds.find((b) => b.id === c.background) ?? (is2014 && !c.background ? NO_BACKGROUND : R.backgrounds[0]);
  const subclass = CL.subclasses.find((s) => s.id === c.subclass) ?? (c.subclass === "" && is2014 ? undefined : CL.subclasses[0]);
  const subclassActive = !!subclass && level >= CL.subclassLevel;
  const subOption = subclass?.options?.find((o) => o.id === c.subclassOption);
  const L4 = `${CL.name} 4`;
  const warnings: Warning[] = [];
  const bookWarn = (what: string, book: string | undefined, tab: string, section?: string) => {
    if (!inBooks(books, book)) warnings.push({ level: "error", tab, section, text: `${what} is from ${BOOK_NAMES[book!] ?? book}, which isn't allowed for this character.` });
  };

  if (is2014 && !R.classes.some((x) => x.id === c.cls)) warnings.push({ level: "error", tab: "class", section: "class", text: "Choose a class." });
  if (is2014 && !c.species) warnings.push({ level: "warn", tab: "species", section: "species", text: `Choose a ${R.speciesWord.toLowerCase()}.` });
  if (is2014 && !c.background) warnings.push({ level: "warn", tab: "background", section: "background", text: "Choose a background." });
  bookWarn(`The ${CL.name} class`, CL.book, "class", "class");
  bookWarn(species.name, species.book, "species", "species");
  bookWarn(bg.name, bg.book, "background", "background");
  if (subclassActive) bookWarn(subclass!.name, subclass!.book, "class", "subclass");

  // ---------- feats ----------
  const feats: FeatEntry[] = [];
  if (!is2014 && !bg.legacy && bg.feat) feats.push({ id: bg.feat, from: `Background: ${bg.name}`, choices: c.bgFeatChoices, plusOne: "CHA" });
  if (species.originFeat) feats.push({ id: c.humanFeat, from: `${R.speciesWord}: ${species.name}`, choices: c.humanFeatChoices, plusOne: c.humanFeatPlusOne });
  // Ability Score Improvements (or feats): 4th for all; 2014 also 8th, Fighter 6th, Rogue 10th (data2014/tables.ts).
  for (const al of is2014 ? asiLevels(c.cls) : [4]) {
    if (level < al) continue;
    const p = asiPick(c, al, CL.recommended);
    feats.push({ id: p.feat, from: al === 4 ? L4 : `${CL.name} ${al}`, choices: p.choices, plusOne: p.plusOne, asiLevel: al });
  }
  // Bonus feats the DM gives (user, 2026-12-04): empty slots are a to-do.
  (c.bonusFeats ?? []).forEach((b, i) => {
    if (b.feat) feats.push({ id: b.feat, from: "Bonus feat", choices: b.choices, plusOne: b.plusOne, bonus: i });
  });
  const openBonus = (c.bonusFeats ?? []).filter((b) => !b.feat).length;
  if (openBonus) warnings.push({ level: "warn", tab: "abilities", section: "bonus-feats", text: `Bonus feats: choose ${openBonus} more (${(c.bonusFeats ?? []).length - openBonus} of ${(c.bonusFeats ?? []).length}).` });
  const hasFeat = (id: FeatId) => feats.some((f) => f.id === id);
  const featTab = (f: FeatEntry) => (f.asiLevel || f.bonus !== undefined ? "abilities" : f.from.startsWith("Background") ? "background" : "species");
  /** Where a feat's choices are made: the level 4 feat card, a bonus feat, the background's origin feat, or the race's choices. */
  const featSection = (f: FeatEntry) => (f.asiLevel ? asiSection(f.asiLevel) : f.bonus !== undefined ? "bonus-feats" : f.from.startsWith("Background") ? "origin-feat" : "species-choices");
  for (const f of feats) bookWarn(`The ${featIn(R, f.id).name} feat`, featIn(R, f.id).book, featTab(f), featSection(f));
  feats.forEach((f, i) => {
    if (f.id !== "asi" && f.asiLevel && feats.findIndex((g) => g.id === f.id) < i)
      warnings.push({ level: "warn", tab: "abilities", section: asiSection(f.asiLevel), text: `${featIn(R, f.id).name} is already taken: pick another feat at level ${f.asiLevel}.` });
    if (f.bonus !== undefined && feats.findIndex((g) => g.id === f.id) < i)
      warnings.push({ level: "warn", tab: "abilities", section: "bonus-feats", text: `${featIn(R, f.id).name} is already taken: pick another bonus feat.` });
  });

  // ---------- ability scores ----------
  const bonuses: Record<Ability, { amount: number; from: string }[]> = { STR: [], DEX: [], CON: [], INT: [], WIS: [], CHA: [] };
  const addBonus = (a: Ability, amount: number, from: string) => bonuses[a].push({ amount, from });

  const speciesAsiApplies = is2014 || bg.legacy;
  if (speciesAsiApplies && (species.asi || lineage?.asi)) {
    const grants: { amount: number; ability?: Ability }[] = [];
    for (const [a, n] of Object.entries(species.asi?.fixed ?? {})) grants.push({ amount: n!, ability: a as Ability });
    for (const [a, n] of Object.entries(lineage?.asi ?? {})) grants.push({ amount: n!, ability: a as Ability });
    const chooseCount = species.asi?.chooseCount ?? 0;
    const chooseAmount = species.asi?.chooseAmount ?? 1;
    const picks = c.legacyAsi.filter((a, i, arr) => arr.indexOf(a) === i && !(species.asi?.exclude ?? []).includes(a)).slice(0, chooseCount);
    picks.forEach((a) => grants.push({ amount: chooseAmount, ability: a }));
    for (let i = picks.length; i < chooseCount; i++) grants.push({ amount: chooseAmount });
    if (picks.length < chooseCount) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose ${chooseCount - picks.length} more ability score(s) for ${species.name}.` });

    if (is2014 && c.customOrigin && books.includes("TCE")) {
      // Tasha's: move every bonus to abilities of your choice (each to a different ability).
      const amounts = grants.map((g) => g.amount).sort((a, b) => b - a);
      const targets = c.customAsi.filter((a, i, arr) => arr.indexOf(a) === i).slice(0, amounts.length);
      targets.forEach((a, i) => addBonus(a, amounts[i], `${species.name} (custom origin)`));
      if (targets.length < amounts.length) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Custom origin: assign ${amounts.length - targets.length} more ability bonus(es).` });
    } else {
      grants.filter((g) => g.ability).forEach((g) => addBonus(g.ability!, g.amount, lineage?.asi && g.ability && lineage.asi[g.ability] === g.amount ? lineage.name : species.name));
    }
  } else if (!is2014 && bg.legacy) {
    warnings.push({ level: "warn", tab: "background", section: "background", text: "A 2014 background with a 2024 species gives no ability score increases. Pick a 2024 background or the Half-Elf." });
  }
  if (!is2014 && !bg.legacy && bg.abilities) {
    if (c.bgAsiMode === "1-1-1") bg.abilities.forEach((a) => addBonus(a, 1, bg.name));
    else {
      const p2 = bg.abilities.includes(c.bgPlus2) ? c.bgPlus2 : bg.abilities[0];
      let p1 = bg.abilities.includes(c.bgPlus1) ? c.bgPlus1 : bg.abilities[1];
      if (p1 === p2) p1 = bg.abilities.find((a) => a !== p2)!;
      addBonus(p2, 2, bg.name);
      addBonus(p1, 1, bg.name);
    }
    if (species.asi) warnings.push({ level: "info", tab: "species", section: "species-choices", text: `With a 2024 background, ${species.name}'s own ability increases are ignored (2024 rule for older species).` });
  }

  for (const f of feats) {
    const feat = featIn(R, f.id);
    if (f.id === "asi" && f.asiLevel) {
      const p = asiPick(c, f.asiLevel, CL.recommended);
      const from = f.asiLevel === 4 ? "Ability Score Improvement" : `Ability Score Improvement (${f.asiLevel})`;
      if (p.mode === "+2") addBonus(p.a, 2, from);
      else {
        addBonus(p.a, 1, from);
        addBonus(p.b === p.a ? ABILITIES.find((a) => a !== p.a)! : p.b, 1, from);
      }
    } else if (feat.plusOne) {
      addBonus(feat.plusOne.includes(f.plusOne) ? f.plusOne : feat.plusOne[0], 1, feat.name);
    }
  }

  const scores = {} as AbilityScores;
  const mods = {} as AbilityScores;
  for (const a of ABILITIES) {
    const raw = c.base[a] + bonuses[a].reduce((s, b) => s + b.amount, 0);
    scores[a] = Math.min(20, raw);
    mods[a] = mod(scores[a]);
    if (raw > 20) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `${ABILITY_NAMES[a]} would be ${raw}; ability scores cap at 20, so ${raw - 20} point(s) are wasted.` });
  }

  // ---------- equipped magic items (REQUIREMENTS 4.5a) ----------
  // Only worn/held items count; items that need attunement count only when attuned.
  const carriedItems = c.inventory.filter((i) => i.qty > 0);
  const readItems = carriedItems.filter((i) => i.equipped !== false).map((i) => ({ i, r: readItem(i.name) }));
  const isOn = (x: { i: InventoryItem; r: { effect: ItemEffect | null } }) => !!x.r.effect && (!x.r.effect.attune || !!x.i.attuned);
  const activeItems = readItems.filter(isOn).map((x) => ({ name: x.i.name, e: x.r.effect! }));
  const attunedCount = carriedItems.filter((i) => i.attuned).length;
  if (attunedCount > MAX_ATTUNED) warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `Attuned to ${attunedCount} items; a character can be attuned to ${MAX_ATTUNED} at most. Un-attune one.` });
  for (const x of readItems)
    if (needsBase(x.r)) warnings.push({ level: "info", tab: "equipment", section: "inventory", text: `${x.i.name}: say which weapon it is, so your attacks can use it. Rename it like “${x.i.name} (Longsword)”.` });
  const scoreFrom: Partial<Record<Ability, string>> = {};
  for (const { name, e } of activeItems)
    for (const [a, v] of Object.entries(e.setScore ?? {}) as [Ability, number][])
      if (v > scores[a]) {
        scores[a] = v;
        mods[a] = mod(v);
        scoreFrom[a] = name;
      }
  const itemParts = {
    save: activeItems.filter((x) => x.e.saves).map((x) => ({ label: x.name, value: x.e.saves! })),
    check: activeItems.filter((x) => x.e.checks).map((x) => ({ label: x.name, value: x.e.checks! })),
  };
  const itemSave = itemParts.save.reduce((s, p) => s + p.value, 0);
  const itemCheck = itemParts.check.reduce((s, p) => s + p.value, 0);

  // The (i) card on each ability score: base, then every increase with where it came from.
  const METHOD_NAME: Record<string, string> = { standard: "Standard array", pointbuy: "Point buy", rolled: "Rolled" };
  const abilityBd = {} as Record<Ability, Breakdown>;
  for (const a of ABILITIES) {
    const raw = c.base[a] + bonuses[a].reduce((s, b) => s + b.amount, 0);
    const capped = Math.min(20, raw);
    const lines: BreakdownLine[] = [{ label: "Base score", note: METHOD_NAME[c.abilityMethod], value: c.base[a] }, ...bonuses[a].map((b) => ({ label: b.from, value: b.amount }))];
    if (raw > 20) lines.push({ label: "Scores stop at 20", value: 20 - raw });
    if (scores[a] !== capped) lines.push({ label: scoreFrom[a] ?? "Item", note: `Sets your score to ${scores[a]} when that is higher`, value: scores[a] - capped });
    abilityBd[a] = { title: `${ABILITY_NAMES[a]} score`, lines, total: String(scores[a]), notes: [`Modifier: (score − 10) ÷ 2, rounded down = ${signed(mods[a])}`] };
  }

  const baseVals = ABILITIES.map((a) => c.base[a]);
  if (c.abilityMethod === "standard") {
    const sorted = [...baseVals].sort((x, y) => y - x);
    if (sorted.join() !== STANDARD_ARRAY.join()) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Standard array: use each of 15, 14, 13, 12, 10, 8 exactly once." });
  } else if (c.abilityMethod === "pointbuy") {
    const bad = baseVals.some((v) => !(v in POINT_BUY_COST));
    const spent = baseVals.reduce((s, v) => s + (POINT_BUY_COST[v] ?? 99), 0);
    if (bad) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Point buy: base scores must be between 8 and 15." });
    else if (spent > POINT_BUY_BUDGET) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: `Point buy: ${spent} of ${POINT_BUY_BUDGET} points spent.` });
    else if (spent < POINT_BUY_BUDGET) warnings.push({ level: "info", tab: "abilities", section: "ability-scores", text: `Point buy: ${POINT_BUY_BUDGET - spent} point(s) left to spend.` });
  } else if (c.abilityMethod === "rolled" && (c.rolls?.length || baseVals.every((v) => v === 10))) {
    // Rolled one by one, then each roll put on an ability (rolls.ts).
    const n = c.rolls?.length ?? 0;
    const put = assignedCount(c);
    if (n < ROLL_COUNT) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `Roll ${ROLL_COUNT - n} more ability score${ROLL_COUNT - n > 1 ? "s" : ""} (${n} of ${ROLL_COUNT}).` });
    else if (put < ROLL_COUNT) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `Put ${ROLL_COUNT - put} more roll${ROLL_COUNT - put > 1 ? "s" : ""} on an ability (${put} of ${ROLL_COUNT}).` });
  } else if (baseVals.some((v) => v < 3 || v > 18)) {
    warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Base scores must be between 3 and 18." });
  }

  // ---------- armor and weapon proficiencies ----------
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

  // ---------- proficiencies ----------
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
  const hasInvocation = (id: string) => CL.invocations && level >= 2 && c.invocations.includes(id);
  if (hasInvocation("beguilingInfluence")) (["deception", "persuasion"] as SkillId[]).forEach((s) => addSkill(s, "Beguiling Influence"));
  for (const f of feats) {
    if (f.id === "skilled") f.choices.skills.slice(0, 3).forEach((s) => addSkill(s, "Skilled"));
    if (f.id === "skillExpert" || f.id === "prodigy") f.choices.skills.slice(0, 1).forEach((s) => addSkill(s, featIn(R, f.id).name));
    if (f.id === "squatNimbleness") f.choices.skills.slice(0, 1).forEach((s) => addSkill(s, "Squat Nimbleness"));
  }
  for (const [s, from] of skillSources) {
    if (from.length > 1)
      warnings.push({ level: "warn", tab: from.includes(CL.name) ? "class" : "skills", section: from.includes(CL.name) ? "class-skills" : "skills", text: `${skillName(s)} is granted twice (${from.join(" + ")}). Pick a different skill for one of them.` });
  }

  // Expertise (double proficiency).
  const expertise = new Map<string, string>();
  const expertiseMax = expertiseLimit(CL, level);
  c.expertise.slice(0, expertiseMax).forEach((s) => expertise.set(s, "Expertise"));
  if (subclassActive && subclass!.expertiseSkills) subclass!.skills?.forEach((s) => expertise.set(s, subclass!.name));
  if (subclassActive && subclass!.skillChoice?.expertise) c.subclassSkills.slice(0, subclass!.skillChoice.count).forEach((s) => expertise.set(s, subclass!.name));
  const deftExplorer = CL.id === "ranger" && c.rangerTasha && books.includes("TCE");
  if (deftExplorer && c.deftExpertise) expertise.set(c.deftExpertise, "Deft Explorer");
  for (const f of feats) if ((f.id === "skillExpert" || f.id === "prodigy") && f.choices.expertise) expertise.set(f.choices.expertise, featIn(R, f.id).name);
  for (const [s, from] of expertise) {
    if (s !== "thieves" && !skillSources.has(s as SkillId)) warnings.push({ level: "warn", tab: "skills", section: "expertise", text: `${from}: you need proficiency in ${skillName(s as SkillId)} to have expertise in it.` });
  }

  const saveProfs = new Set<Ability>(CL.saves);
  const saveFrom: Partial<Record<Ability, string>> = {};
  CL.saves.forEach((a) => (saveFrom[a] = `${CL.name} class`));
  if (subclassActive && subclass!.saveAt && level >= subclass!.saveAt.level) {
    saveProfs.add(subclass!.saveAt.ability);
    saveFrom[subclass!.saveAt.ability] ??= subclass!.name;
  }
  for (const f of feats) {
    if (f.id !== "resilient") continue;
    const a = f.plusOne;
    if (saveProfs.has(a)) warnings.push({ level: "warn", tab: featTab(f), section: featSection(f), text: `Resilient (${a}) gives a save you already have. Pick a different ability for full value.` });
    saveProfs.add(a);
    saveFrom[a] ??= "Resilient (feat)";
  }
  // Paladin's Aura of Protection (6th): + CHA modifier (min +1) to the paladin's own saves too
  const aura = is2014 && CL.id === "paladin" && level >= 6 ? Math.max(1, mods.CHA) : 0;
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
  const jack = CL.id === "bard" && level >= 2 ? Math.floor(pb / 2) : 0;
  // Champion's Remarkable Athlete (7th): half PB, rounded up, on STR, DEX and CON checks without proficiency.
  const athlete = subclassActive && subclass!.id === "champion" && level >= 7 ? Math.ceil(pb / 2) : 0;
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

  // ---------- languages / tools ----------
  const subclassLanguages = subclassActive ? (subclass!.languages ?? []) : [];
  const classLanguages = CL.languages ?? [];
  let languageLimit = species.languages ? species.languages.length + (species.extraLanguages ?? 0) + (lineage?.extraLanguages ?? 0) : 3;
  if (is2014) languageLimit += bg.custom ? Math.min(2, Math.max(0, c.bgCustomLanguages)) : (bg.languages ?? 0);
  languageLimit += subclassLanguages.length + classLanguages.length;
  if (subclassActive) languageLimit += subclass!.extraLanguages ?? 0;
  if (CL.choices?.includes("favoredEnemy") && !deftExplorer) languageLimit += level >= 6 ? 2 : 1;
  if (deftExplorer) languageLimit += 2;
  for (const f of feats) languageLimit += featIn(R, f.id).languages ?? 0;
  if (c.languages.length < languageLimit) warnings.push({ level: "info", tab: "skills", section: "languages", text: `You can know ${languageLimit} languages; ${c.languages.length} chosen.` });
  if (c.languages.length > languageLimit) warnings.push({ level: "warn", tab: "skills", section: "languages", text: `${c.languages.length} languages chosen but only ${languageLimit} allowed.` });
  for (const l of [...subclassLanguages, ...classLanguages]) if (!c.languages.includes(l)) warnings.push({ level: "info", tab: "skills", section: "languages", text: `${l === "Druidic" || l === "Thieves' Cant" ? CL.name : subclass?.name} lets you speak ${l}; add it to your languages.` });
  const speciesTool = species.toolChoice?.includes(c.speciesTool ?? "") ? c.speciesTool! : "";
  if (species.toolChoice && !speciesTool)
    warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${species.name}: choose your tool proficiency (${species.toolChoice.join(", ").toLowerCase()}).` });
  const toolList = [bg.custom ? c.bgCustomTools : bg.tools, speciesTool, ...CL.tools, ...c.classTools.slice(0, CL.toolChoice?.count ?? 0), ...(subclassActive ? (subclass!.tools ?? []) : []), c.extraTools].filter(Boolean);
  const tools = [...new Set(toolList)].join(", ");
  if (CL.toolChoice && c.classTools.filter(Boolean).length < CL.toolChoice.count)
    warnings.push({ level: "warn", tab: "class", section: "tools", text: `${CL.name}: choose ${CL.toolChoice.label.toLowerCase()}.` });

  // ---------- HP ----------
  const hd = CL.hitDie;
  let hpMax = hd + mods.CON;
  const perLevel: number[] = [];
  const hpRolled: boolean[] = [];
  let conAfterFirst = 0;
  for (let l = 2; l <= level; l++) {
    // the average of the die unless the player chose to roll that level
    const made = c.hpRolls[l - 2] > 0;
    const roll = made ? Math.min(hd, c.hpRolls[l - 2]) : hd / 2 + 1;
    hpRolled.push(made);
    perLevel.push(roll);
    hpMax += Math.max(1, roll + mods.CON);
    conAfterFirst += Math.max(1, roll + mods.CON) - roll;
  }
  const hpLines: BreakdownLine[] = [{ label: `1st level: the highest roll of your hit die (d${hd})`, value: hd }, { label: "Constitution modifier at 1st level", value: mods.CON }];
  if (level > 1) {
    const nRolled = hpRolled.filter(Boolean).length;
    hpLines.push({
      label: nRolled === 0 ? `Levels 2–${level}: ${level - 1} × the average of a d${hd} (${hd / 2 + 1})` : nRolled === level - 1 ? `Levels 2–${level}: your hit die rolls` : `Levels 2–${level}: your rolls and the average of a d${hd} (${hd / 2 + 1})`,
      value: perLevel.reduce((a, b) => a + b, 0),
      note: nRolled === 0 ? undefined : perLevel.join(", "),
    });
    hpLines.push({ label: `Constitution modifier × ${level - 1} level${level > 2 ? "s" : ""}`, value: conAfterFirst, note: conAfterFirst !== mods.CON * (level - 1) ? "You gain at least 1 hit point per level" : undefined });
  }
  const hpExtras: string[] = [];
  const subHp = subclassActive && subclass!.hpBonus ? subclass!.hpBonus(level) : 0;
  if (subHp) {
    hpMax += subHp;
    hpExtras.push(`${subclass!.name} +${subHp}`);
    hpLines.push({ label: subclass!.name, value: subHp });
  }
  const raceHpPerLevel = (species.hpPerLevel ?? 0) + (lineage?.hpPerLevel ?? 0);
  if (raceHpPerLevel) {
    hpMax += raceHpPerLevel * level;
    hpExtras.push(`${lineage?.hpPerLevel ? lineage.name : species.name} +${raceHpPerLevel * level}`);
    hpLines.push({ label: lineage?.hpPerLevel ? lineage.name : species.name, value: raceHpPerLevel * level, note: `+${raceHpPerLevel} per level × ${level}` });
  }
  if (hasFeat("tough")) {
    hpMax += 2 * level;
    hpExtras.push(`Tough +${2 * level}`);
    hpLines.push({ label: "Tough (feat)", value: 2 * level, note: `+2 per level × ${level}` });
  }

  // ---------- armor class ----------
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
  const styleActive = !!CL.fightingStyle && level >= CL.fightingStyle.level;
  const style = styleActive ? c.fightingStyle : "";
  // Champion 10th: a second style
  const style2 = styleActive && subclassActive && subclass!.id === "champion" && level >= 10 ? c.fightingStyle2 : "";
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
  // Exhaustion from the player's tracker (Player's Handbook, appendix A): 2 = speed halved,
  // 4 = hit point maximum halved, 5 = speed 0. The disadvantages (1 and 3) are listed on the sheet.
  const exhaustion = Math.max(0, Math.min(6, c.play?.exhaustion ?? 0));
  const speedNow = exhaustion >= 5 ? 0 : exhaustion >= 2 ? Math.floor(speed / 2) : speed;
  const speedLines: BreakdownLine[] = [
    { label: `${lineage?.speed !== undefined ? lineage.name : species.name}: base speed`, value: lineage?.speed ?? species.speed },
    ...(is2014 && hasFeat("mobile") ? [{ label: "Mobile (feat)", value: 10 }] : []),
    ...(hasFeat("squatNimbleness") ? [{ label: "Squat Nimbleness (feat)", value: 5 }] : []),
    ...(classSpeed ? [{ label: CL.id === "monk" ? "Unarmored Movement (monk)" : CL.id === "barbarian" ? "Fast Movement (barbarian)" : `${CL.name} features`, value: classSpeed }] : []),
    ...(strPenalty ? [{ label: `${wornArmor!.name} needs STR ${wornArmor!.strength}`, value: -strPenalty }] : []),
    ...(speedNow !== speed ? [{ label: exhaustion >= 5 ? "Exhaustion 5: speed is 0" : `Exhaustion ${exhaustion}: speed halved`, value: speedNow - speed }] : []),
  ];
  if (exhaustion >= 4) {
    hpExtras.push(`Exhaustion ${exhaustion}: maximum halved (${Math.floor(hpMax / 2)})`);
    hpLines.push({ label: `Exhaustion ${exhaustion}: maximum halved`, value: Math.floor(hpMax / 2) - hpMax });
  }
  const darkvision = Math.max(lineage?.darkvision ?? species.darkvision, subclassActive ? (subclass!.darkvision ?? 0) : 0);
  const resistances = [...species.resistances, ...(lineage?.resistances ?? []), ...(hasFeat("infernalConstitution") ? ["Cold", "Poison"] : [])];
  const immunities = species.immunities ?? [];

  // ---------- spellcasting ----------
  // Class spellcasting, or a third-caster subclass's (Eldritch Knight, Arcane Trickster).
  const SP = CL.spell ?? (subclassActive ? subclass!.spell : undefined);
  const castAbility: Ability = SP?.ability ?? "CHA";
  const spellDc = 8 + pb + mods[castAbility] + activeItems.reduce((s, x) => s + (x.e.spellDc ?? 0), 0);
  const spellAttack = pb + mods[castAbility] + activeItems.reduce((s, x) => s + (x.e.spellAttack ?? 0), 0);
  // Who gives the spellcasting: the class, or a third-caster subclass.
  const casterName = SP && SP !== CL.spell && subclassActive ? subclass!.name : CL.name;
  const castParts = (withBase: boolean, key: "spellDc" | "spellAttack"): BreakdownLine[] => [
    ...(withBase ? [{ label: "Base", value: 8 }] : []),
    { label: "Proficiency bonus", value: pb },
    { label: `${ABILITY_NAMES[castAbility]} modifier`, note: "Your spellcasting ability", value: mods[castAbility] },
    ...activeItems.filter((x) => x.e[key]).map((x) => ({ label: x.name, value: x.e[key]! })),
  ];
  const spellDcBd: Breakdown = { title: "Spell save DC", lines: castParts(true, "spellDc"), total: String(spellDc), notes: [] };
  const spellAttackBd: Breakdown = { title: "Spell attack bonus", signed: true, lines: castParts(false, "spellAttack"), total: signed(spellAttack), notes: [] };
  const slots = SP && level >= SP.startLevel ? SP.slots[level] : [];
  const maxSpellLevel = slots.length;
  const cantripLimit = SP ? (SP.cantrips[level] ?? 0) : 0;
  // Magical Secrets (bard 10th) are two of the Spells Known: the rest is the bard list.
  const secrets = secretsAt(is2014 ? CL.id : "", subclassActive ? subclass!.id : "", level);
  const secretsLimit = secrets.fromClass + secrets.fromLore;
  const preparedLimit = SP ? spellLimit(SP, level, mods[castAbility]) - secrets.fromClass : 0;
  const spellbookLimit = SP?.spellbook ? SP.spellbook[level] : 0;
  const tableLine = (what: string, n: number): BreakdownLine => ({ label: `${casterName} level ${level}`, note: what, value: n });
  const cantripsBd: Breakdown = { title: "Cantrips known", lines: SP ? [tableLine("Cantrips known at this level", cantripLimit)] : [], total: String(cantripLimit), notes: [] };
  const preparedLines: BreakdownLine[] = [];
  if (SP && level >= SP.startLevel) {
    if (SP.table) preparedLines.push(tableLine(`${SP.label === "Prepared" ? "Spells you can prepare" : "Spells known"} at this level`, SP.table[level] ?? 0));
    else {
      const lv = SP.formula === "half" ? Math.floor(level / 2) : level;
      preparedLines.push({ label: `${ABILITY_NAMES[castAbility]} modifier`, value: mods[castAbility] });
      preparedLines.push({ label: SP.formula === "half" ? `Half your ${casterName} level` : `Your ${casterName} level`, note: SP.formula === "half" ? `${level} ÷ 2, rounded down` : undefined, value: lv });
      if (mods[castAbility] + lv < 1) preparedLines.push({ label: "At least 1 spell", value: 1 - (mods[castAbility] + lv) });
    }
    if (secrets.fromClass) preparedLines.push({ label: "Magical Secrets", note: "Two of your spells known come from any class", value: -secrets.fromClass });
  }
  const preparedBd: Breakdown = { title: SP?.label === "Prepared" ? "Spells you can prepare" : "Spells known", lines: preparedLines, total: String(preparedLimit), notes: [] };
  const spellbookBd: Breakdown = { title: "Spellbook", lines: SP?.spellbook ? [tableLine("Spells in your spellbook at this level", spellbookLimit)] : [], total: String(spellbookLimit), notes: [] };
  const sorceryPoints = CL.sorcery?.points[level] ?? 0;
  const metamagicLimit = CL.sorcery?.metamagicKnown[level] ?? 0;
  const metamagicLevel = CL.sorcery?.metamagicLevel ?? 99;
  const metamagicList = CL.sorcery?.metamagic ?? [];
  // Spells a subclass adds to this character's class list (warlock patrons).
  const expandedSpells = subclassActive
    ? [...(subclass!.expanded ?? []), ...(subOption?.expanded ?? [])].map(([n]) => n)
    : [];
  const onList = (s: Spell) => (SP ? onClassList(s, SP.list, books, expandedSpells) : false);

  const casterRow = (name: string, source: string, kind: SpellRow["kind"], ability: Ability, note?: string): SpellRow => {
    const spell = R.getSpell(name);
    return { spell, name, level: spell?.level ?? (kind === "Cantrip" || note === "Cantrip" ? 0 : 1), source, kind, ability, saveDc: 8 + pb + mods[ability], attackBonus: pb + mods[ability], note };
  };

  const spellRows: SpellRow[] = [];
  c.cantrips.forEach((n) => spellRows.push(casterRow(n, CL.name, "Cantrip", castAbility)));
  c.prepared.forEach((n) => spellRows.push(casterRow(n, CL.name, "Prepared", castAbility)));
  (c.secrets ?? []).slice(0, secretsLimit).forEach((n) => spellRows.push(casterRow(n, "Magical Secrets", "Always", castAbility)));
  if (subclassActive) {
    const always = is2014 && SP?.label === "Known" ? "known" : "always prepared";
    subclass!.spells
      .filter((g) => level >= g.minLevel)
      .forEach((g) => spellRows.push(casterRow(g.spell, `${g.source} (${always})`, R.getSpell(g.spell)?.level === 0 ? "Cantrip" : "Always", castAbility, g.note)));
    if (subOption?.spell) spellRows.push(casterRow(subOption.spell, `${subclass!.optionLabel}: ${subOption.name} (${always})`, "Always", castAbility));
    subOption?.spells?.filter((g) => level >= g.minLevel).forEach((g) => spellRows.push(casterRow(g.spell, `${g.source} (${always})`, "Always", castAbility, g.note)));
    if (subclass!.cantripOptions) {
      if (c.subclassCantrip && subclass!.cantripOptions.includes(c.subclassCantrip)) spellRows.push(casterRow(c.subclassCantrip, `${subclass!.name} (bonus cantrip)`, "Always", subclass!.spell?.ability ?? "INT"));
      else warnings.push({ level: "warn", tab: "class", section: "subclass", text: `${subclass!.name}: choose ${subclass!.cantripOptions.join(" or ")}.` });
    }
    subclass!.bonusCantrips?.forEach((n) => spellRows.push(casterRow(n, `${subclass!.name} (bonus cantrip)`, "Always", castAbility)));
    if (subclass!.cantripChoice) {
      if (c.subclassCantrip) spellRows.push(casterRow(c.subclassCantrip, `${subclass!.name} (${subclass!.cantripChoice} cantrip)`, "Always", castAbility));
      else warnings.push({ level: "warn", tab: "class", section: "subclass", text: `${subclass!.name}: choose a ${subclass!.cantripChoice} cantrip.` });
    }
  }
  // Warlock Pact of the Tome and Blessed/Druidic Warrior cantrips (counted apart from the class limit).
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel && c.pactBoon === "tome") {
    c.tomeCantrips.slice(0, 3).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, "Book of Shadows", "Always", "CHA")));
    if (c.tomeCantrips.filter(Boolean).length < 3) warnings.push({ level: "warn", tab: "class", section: "pact-boon", text: `Pact of the Tome: choose ${3 - c.tomeCantrips.filter(Boolean).length} more cantrip(s) from any class's list.` });
  }
  if (style === "blessedWarrior" || style === "druidicWarrior") {
    c.styleCantrips.slice(0, 2).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, style === "blessedWarrior" ? "Blessed Warrior" : "Druidic Warrior", "Always", style === "blessedWarrior" ? "CHA" : "WIS")));
    if (c.styleCantrips.filter(Boolean).length < 2) warnings.push({ level: "warn", tab: "class", section: "style-cantrips", text: `${style === "blessedWarrior" ? "Blessed Warrior: choose two cleric" : "Druidic Warrior: choose two druid"} cantrips.` });
  }
  const speciesAbility: Ability = species.spellAbilityChoice ? c.speciesSpellAbility : (lineage?.spellAbility ?? species.spellAbility ?? "CHA");
  [...(species.spells ?? []), ...(lineage?.spells ?? [])]
    .filter((g) => level >= g.minLevel)
    .forEach((g) => spellRows.push(casterRow(g.spell, g.source, "Innate", speciesAbility, g.note)));
  if (lineage?.cantripChoice) {
    if (c.speciesCantrip) spellRows.push(casterRow(c.speciesCantrip, `${lineage.name} (${lineage.cantripChoice} cantrip)`, "Innate", speciesAbility, "Cantrip"));
    else warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${lineage.name}: choose a ${lineage.cantripChoice.toLowerCase()} cantrip.` });
  }
  const halfFeatAbility = (f: FeatEntry, fallback: Ability) => {
    const p = featIn(R, f.id).plusOne;
    return p?.includes(f.plusOne) ? f.plusOne : (p?.[0] ?? fallback);
  };
  for (const f of feats) {
    if (f.id === "magicInitiate") {
      const list = f.from.startsWith("Background") && bg.featList ? bg.featList : f.choices.miList;
      const ab = is2014 ? MI_ABILITY[list] : f.choices.miAbility;
      f.choices.miCantrips.filter(Boolean).forEach((n) => spellRows.push(casterRow(n, `Magic Initiate (${list})`, "Innate", ab, "Cantrip")));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, `Magic Initiate (${list})`, "Innate", ab, "1 / Long Rest without a slot"));
    }
    if (f.id === "feyTouched" || f.id === "shadowTouched") {
      const ab = halfFeatAbility(f, "INT");
      const name = featIn(R, f.id).name;
      spellRows.push(casterRow(f.id === "feyTouched" ? "Misty Step" : "Invisibility", name, "Innate", ab, "1 / Long Rest without a slot"));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, name, "Innate", ab, "1 / Long Rest without a slot"));
    }
    if (f.id === "telekinetic") spellRows.push(casterRow("Mage Hand", "Telekinetic", "Innate", halfFeatAbility(f, "INT"), "Cantrip, invisible, no components"));
    if (f.id === "telepathic") spellRows.push(casterRow("Detect Thoughts", "Telepathic", "Innate", halfFeatAbility(f, "INT"), "1 / Long Rest without a slot"));
    if (f.id === "artificerInitiate") {
      if (f.choices.miCantrips[0]) spellRows.push(casterRow(f.choices.miCantrips[0], "Artificer Initiate", "Innate", "INT", "Cantrip"));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, "Artificer Initiate", "Innate", "INT", "1 / Long Rest without a slot"));
    }
    if (f.id === "woodElfMagic") {
      if (f.choices.miCantrips[0]) spellRows.push(casterRow(f.choices.miCantrips[0], "Wood Elf Magic", "Innate", "WIS", "Cantrip"));
      spellRows.push(casterRow("Longstrider", "Wood Elf Magic", "Innate", "WIS", "1 / Long Rest without a slot"));
    }
  }

  // spell checks
  const classWord = CL.name.toLowerCase();
  const kindWord = SP?.label === "Prepared" ? "Prepared spells" : "Spells known";
  if (SP && level >= SP.startLevel) {
    if (c.cantrips.length !== cantripLimit)
      warnings.push({ level: c.cantrips.length > cantripLimit ? "error" : "warn", tab: "spells", section: "cantrips", text: `Cantrips: ${c.cantrips.length} of ${cantripLimit} chosen.` });
    if (SP.spellbook) {
      if (c.spellbook.length !== spellbookLimit)
        warnings.push({ level: c.spellbook.length > spellbookLimit ? "error" : "warn", tab: "spells", section: "spells-1", text: `Spellbook: ${c.spellbook.length} of ${spellbookLimit} spells written in.` });
      for (const n of c.prepared) if (!c.spellbook.includes(n)) warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} is prepared but not in your spellbook.` });
    }
    if (c.prepared.length !== preparedLimit)
      warnings.push({ level: c.prepared.length > preparedLimit ? "error" : SP.label === "Prepared" ? "info" : "warn", tab: "spells", section: "spells-1", text: `${kindWord}: ${c.prepared.length} of ${preparedLimit} chosen.` });
    for (const n of [...c.cantrips, ...c.prepared, ...c.spellbook.filter((x) => !c.prepared.includes(x))]) {
      const s = R.getSpell(n);
      if (!s) {
        warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${n} isn't a ${c.edition} ${classWord} spell in this app.` });
        continue;
      }
      if (s.level > maxSpellLevel && s.level > 0)
        warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} is a ${ORD[s.level]}-level spell; at ${CL.name} ${level} you can only use up to ${ORD[maxSpellLevel]}-level spells.` });
      if (!onList(s)) {
        const listBook = SP.list === "sorcerer" ? (s.sorcerer ? s.listBook : undefined) : (s.lists ?? []).find((l) => l.startsWith(`${SP.list}@`))?.split("@")[1];
        const missing = !inBooks(books, s.book) ? s.book : listBook && !inBooks(books, listBook) ? listBook : undefined;
        const why = missing ? `needs ${BOOK_NAMES[missing] ?? missing}, which isn't allowed` : `isn't on the ${classWord} spell list`;
        warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} ${why}.` });
      }
    }
    // Magical Secrets: any class's spell (allowed books), of a level the bard can cast, or a cantrip.
    if (secretsLimit && (c.secrets ?? []).length !== secretsLimit)
      warnings.push({ level: (c.secrets ?? []).length > secretsLimit ? "error" : "warn", tab: "class", section: "secrets", text: `Magical Secrets: ${(c.secrets ?? []).length} of ${secretsLimit} chosen.` });
    for (const n of (c.secrets ?? []).slice(0, secretsLimit)) {
      const s = R.getSpell(n);
      if (!s) warnings.push({ level: "warn", tab: "class", section: "secrets", text: `Magical Secrets: ${n} isn't a spell in this app.` });
      else if (s.level > maxSpellLevel) warnings.push({ level: "error", tab: "class", section: "secrets", text: `Magical Secrets: ${n} is a ${ORD[s.level]}-level spell; you can cast up to ${ORD[maxSpellLevel]} level.` });
      else if (!inBooks(books, s.book)) warnings.push({ level: "error", tab: "class", section: "secrets", text: `Magical Secrets: ${n} needs ${BOOK_NAMES[s.book] ?? s.book}, which isn't allowed.` });
      else if ([...c.cantrips, ...c.prepared].includes(n)) warnings.push({ level: "warn", tab: "class", section: "secrets", text: `Magical Secrets: you already know ${n} as a bard spell; pick another.` });
    }
  } else if (c.cantrips.length || c.prepared.length) {
    warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${CL.name}s don't cast spells at level ${level}; remove the chosen spells.` });
  }
  if (subclassActive && subclass!.spellSchools && SP === subclass!.spell) {
    const off = c.prepared.filter((n) => {
      const s = R.getSpell(n);
      return s && !subclass!.spellSchools!.includes(s.school);
    });
    if (off.length > 1)
      warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${subclass!.name}: only one of your spells may be from outside ${subclass!.spellSchools.join(" and ")} at this level (${off.join(", ")}).` });
  }
  const alwaysNames = new Set(spellRows.filter((r) => r.kind === "Always" && r.source !== "Magical Secrets").map((r) => r.name));
  for (const n of [...c.prepared, ...c.cantrips]) if (alwaysNames.has(n)) warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${n} is already granted by your subclass; choose another spell.` });
  if (CL.sorcery && level >= metamagicLevel) {
    if (c.metamagic.length !== metamagicLimit)
      warnings.push({ level: c.metamagic.length > metamagicLimit ? "error" : "warn", tab: "class", section: "metamagic", text: `Metamagic: ${c.metamagic.length} of ${metamagicLimit} chosen.` });
    for (const id of c.metamagic) {
      const m = metamagicList.find((x) => x.id === id);
      if (!m) warnings.push({ level: "warn", tab: "class", section: "metamagic", text: `Unknown Metamagic option "${id}".` });
      else bookWarn(m.name, m.book, "class", "metamagic");
    }
  }

  const itemNames = c.inventory.map((i) => i.name.toLowerCase());
  for (const r of spellRows) {
    const cost = r.spell?.costly;
    if (!cost) continue;
    const key = cost.item.split(" ")[0].toLowerCase();
    if (!itemNames.some((n) => n.includes(key)))
      warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `${r.name} needs ${cost.item}${cost.consumed ? " (used up)" : ""}. A focus can't replace a component with a gold cost, and you don't have one.` });
  }

  // ---------- attacks ----------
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
    CL.id === "monk" && (w.name === "Shortsword" || kensei.includes(w.name) || (w.simple && !w.ranged && !/Heavy|Two-Handed/.test(w.properties)));
  const dueling = style === "dueling" || style2 === "dueling" || feats.some((f) => f.id === "fightingInitiate" && f.choices.style === "dueling");
  const archery = style === "archery" || style2 === "archery" || feats.some((f) => f.id === "fightingInitiate" && f.choices.style === "archery");
  const maDie = CL.martialArts ? CL.martialArts(level) : undefined;
  const bowBonus = (w: Weapon) => activeItems.filter((x) => x.e.rangedDamage?.weapons.includes(w.name)).map((x) => ({ label: x.name, value: x.e.rangedDamage!.bonus }));
  for (const x of readItems) {
    const w = x.r.base ? weaponByName(x.r.base) : undefined;
    if (!w || seen.has(x.i.name)) continue;
    seen.add(x.i.name);
    const magic = isOn(x) ? x.r.effect!.weapon ?? 0 : 0;
    const prof = weaponProficient(w);
    let ab: Ability = w.finesse || monkWeapon(w) ? (mods.DEX >= mods.STR ? "DEX" : "STR") : w.ranged ? "DEX" : "STR";
    if (subclassActive && subclass!.weaponCha && prof && !/Two-Handed/.test(w.properties) && mods.CHA > mods[ab]) ab = "CHA";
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
    const dmg = cantripDamage(r.spell, level)!;
    // The class's own cantrips use the sheet's spell attack / save DC (a Rod of the Pact Keeper counts); racial and feat ones their own.
    const own = r.kind === "Cantrip" && r.source === CL.name;
    const atkBonus = own ? spellAttack : r.attackBonus;
    const saveDc = own ? spellDc : r.saveDc;
    const hit = r.spell.attack ? signed(atkBonus) : r.spell.save ? `${r.spell.save} ${saveDc}` : "—";
    const cantripInfo: Breakdown | undefined = r.spell.attack
      ? { title: `${r.name}: attack`, signed: true, lines: own ? castParts(false, "spellAttack") : [{ label: "Proficiency bonus", value: pb }, { label: `${ABILITY_NAMES[r.ability]} modifier`, note: "Your spellcasting ability", value: mods[r.ability] }], total: signed(atkBonus), notes: [] }
      : r.spell.save
        ? { title: `${r.name}: save DC`, lines: own ? castParts(true, "spellDc") : [{ label: "Base", value: 8 }, { label: "Proficiency bonus", value: pb }, { label: `${ABILITY_NAMES[r.ability]} modifier`, note: "Your spellcasting ability", value: mods[r.ability] }], total: String(saveDc), notes: [] }
        : undefined;
    attacks.push({ name: r.name, bonus: hit, damage: dmg, notes: `${r.spell.range}, ${r.spell.components}`, via: r.spell.attack ?? (r.spell.save ? "area" : undefined), info: cantripInfo });
  }

  // ---------- features ----------
  const tashaRanger = deftExplorer;
  const hidden = new Set(["Ability Score Improvement", CL.subclassLabel, "Sorcerer Subclass", "Sorcerous Origin"]);
  const classFeatures: Feature[] = [];
  CL.features
    .filter((f) => f.level <= level && inBooks(books, f.book) && !hidden.has(f.name))
    .filter((f) => (f.replaces ? tashaRanger : !(tashaRanger && CL.features.some((x) => x.replaces === f.name))))
    .forEach((f) => {
      let text = f.text;
      if (f.dyn) text = f.dyn(level) + text;
      if (f.name === "Font of Magic") text = `You have ${sorceryPoints} Sorcery Points. ` + text;
      if (f.name === "Sorcerous Restoration") text += ` (up to ${Math.floor(level / 2)} SP)`;
      if (f.name === "Fighting Style") {
        const st = FIGHTING_STYLES.find((x) => x.id === c.fightingStyle);
        text = st ? `${st.name}: ${st.text}` : "Not chosen yet.";
      }
      if (f.name === "Favored Enemy") text = `${[c.favoredEnemy, level >= 6 ? c.favoredEnemy2 : ""].filter(Boolean).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Natural Explorer") text = `${[c.favoredTerrain, level >= 6 ? c.favoredTerrain2 : "", level >= 10 ? c.favoredTerrain3 : ""].filter(Boolean).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Expertise") text = `${c.expertise.map((e) => (e === "thieves" ? "Thieves' Tools" : skillName(e as SkillId))).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Lay on Hands") text = `Pool: ${5 * level} HP. ` + text;
      if (f.name === "Spellcasting" && SP?.spellbook) text = `Spellbook: ${c.spellbook.length} spells. ` + text;
      classFeatures.push({ ...f, text });
    });
  if (subclassActive) {
    classFeatures.push({ name: subclass!.name, source: `${CL.name} ${CL.subclassLevel}`, text: subclass!.summary + (subOption ? ` ${subclass!.optionLabel}: ${subOption.name}.` : "") });
    subclass!.features.filter((f) => f.level <= level).forEach((f) => classFeatures.push(f.dyn ? { ...f, text: f.dyn(level) + f.text } : f));
    if (subOption?.text) classFeatures.push({ name: `${subclass!.optionLabel}: ${subOption.name}`, source: subclass!.name, text: subOption.text });
    const picks = subclass!.picks;
    if (picks) picks.options.filter((o) => c.subclassPicks.includes(o.id)).forEach((o) => classFeatures.push({ name: o.name, source: picks.label, text: o.text }));
  }
  if (CL.invocations && level >= 2)
    INVOCATIONS.filter((x) => c.invocations.includes(x.id)).forEach((x) => classFeatures.push({ name: `Invocation: ${x.name}`, source: "Eldritch Invocations", text: x.text }));
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel) {
    const boon = PACT_BOONS.find((b) => b.id === c.pactBoon);
    if (boon) classFeatures.push({ name: boon.name, source: "Pact Boon", text: boon.text });
  }
  if (CL.infusions && level >= 2)
    for (const x of INFUSIONS.filter((i) => i.level && level < i.level && c.infusions.includes(i.id)))
      warnings.push({ level: "error", tab: "class", section: "infusions", text: `Infusions: ${x.name} needs artificer level ${x.level}.` });
  if (CL.infusions && level >= 2) INFUSIONS.filter((x) => c.infusions.includes(x.id)).forEach((x) => classFeatures.push({ name: `Infusion: ${x.name}`, source: "Infuse Item", text: x.text }));
  if (CL.sorcery && level >= metamagicLevel)
    metamagicList.filter((m) => c.metamagic.includes(m.id)).forEach((m) => classFeatures.push({ name: `Metamagic: ${m.name}`, source: m.cost, text: m.text }));
  const speciesFeatures: Feature[] = species.traits.filter((t) => !t.minLevel || t.minLevel <= level);
  if (lineage) speciesFeatures.push({ name: `${species.lineageLabel}: ${lineage.name}`, source: species.name, text: lineage.text });
  const otherFeatures: Feature[] = [];
  if (bg.custom) {
    const bf = BACKGROUND_FEATURES.find((x) => x.id === c.bgCustomFeature);
    otherFeatures.push(bf ? { name: bf.name, source: `Background (from ${bf.from})`, text: bf.text } : bg.feature!);
  } else if (bg.feature) otherFeatures.push(bg.feature);
  for (const f of feats) {
    const feat = featIn(R, f.id);
    let text = feat.text;
    if (f.id === "asi" && f.asiLevel) {
      const p = asiPick(c, f.asiLevel, CL.recommended);
      text = p.mode === "+2" ? `+2 ${ABILITY_NAMES[p.a]}.` : `+1 ${ABILITY_NAMES[p.a]}, +1 ${ABILITY_NAMES[p.b]}.`;
    }
    else if (feat.plusOne) text = `+1 ${ABILITY_NAMES[feat.plusOne.includes(f.plusOne) ? f.plusOne : feat.plusOne[0]]}. ${text}`;
    if (f.id === "fightingInitiate") {
      const st = FIGHTING_STYLES.find((x) => x.id === f.choices.style);
      text = st ? `${st.name}: ${st.text}` : `${text} (choose a style)`;
    }
    otherFeatures.push({ name: feat.name, source: f.from, text });
  }
  const featureGroups: { title: string; items: Feature[] }[] = [
    { title: `${CL.name} Features`, items: classFeatures },
    { title: `${species.name.replace(" (2014 legacy)", "")} Traits`, items: speciesFeatures },
    { title: "Feats & Background", items: otherFeatures },
  ].filter((g) => g.items.length > 0);

  // Nothing to fight with: no items and no money (a skipped starting kit gives AC 10 + DEX).
  if (c.edition === "2014" && level === 1 && !c.inventory.length && !Object.values(c.coins).some((v) => v > 0))
    warnings.push({ level: "warn", tab: "equipment", section: "starting-equipment", text: "No equipment yet: take your starting equipment (or starting gold)." });

  // ---------- encumbrance ----------
  const carried = c.inventory.reduce((s, i) => s + i.qty * i.weight, 0);
  const coinCount = c.coins.cp + c.coins.sp + c.coins.ep + c.coins.gp + c.coins.pp;
  const carriedTotal = carried + coinCount / 50;
  // Powerful Build counts as one size larger: double capacity.
  const powerful = speciesFeatures.some((f) => f.name === "Powerful Build");
  const capacity = scores.STR * 15 * (powerful ? 2 : 1);
  const capacityBd: Breakdown = {
    title: "Carrying capacity",
    lines: [{ label: `Strength score ${scores.STR} × 15`, value: scores.STR * 15 }, ...(powerful ? [{ label: "Powerful Build", note: "You count as one size larger when carrying", value: scores.STR * 15 }] : [])],
    total: `${capacity} lb`,
    notes: [],
  };
  // The weight carried: the heaviest things by name, the rest together, then the coins.
  const weighed = c.inventory.map((i) => ({ name: i.name, w: i.qty * i.weight })).filter((x) => x.w > 0).sort((x, y) => y.w - x.w);
  const carriedBd: Breakdown = {
    title: "Weight carried",
    lines: [
      ...weighed.slice(0, 6).map((x) => ({ label: x.name, value: x.w })),
      ...(weighed.length > 6 ? [{ label: `${weighed.length - 6} other items`, value: weighed.slice(6).reduce((s, x) => s + x.w, 0) }] : []),
      ...(coinCount ? [{ label: `${coinCount} coins`, note: "50 coins weigh 1 lb", value: coinCount / 50 }] : []),
    ],
    total: `${Math.round(carriedTotal * 10) / 10} lb`,
    notes: [],
  };
  if (carriedTotal > capacity) warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `Carrying ${carriedTotal.toFixed(1)} lb, over the ${capacity} lb you can carry. Drop or remove something.` });

  // ---------- other choices ----------
  if (species.lineages && !lineage && c.species) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose a ${species.lineageLabel}.` });
  if (speciesSkillCount && c.speciesSkills.length < speciesSkillCount)
    warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose ${speciesSkillCount - c.speciesSkills.length} more ${species.name} skill(s).` });
  if (c.classSkills.length < CL.skills.count) warnings.push({ level: "warn", tab: "class", section: "class-skills", text: `Choose ${CL.skills.count - c.classSkills.length} more ${CL.name} skill(s).` });
  if (is2014 && level >= CL.subclassLevel && CL.subclasses.length && !subclass) warnings.push({ level: "warn", tab: "class", section: "subclass", text: `Choose your ${CL.subclassLabel}.` });
  if (subclassActive && subclass!.options && !subOption) warnings.push({ level: "warn", tab: "class", section: "subclass", text: `Choose your ${subclass!.optionLabel}.` });
  if (subclassActive && subclass!.skillChoice && c.subclassSkills.length < subclass!.skillChoice.count)
    warnings.push({ level: "warn", tab: "class", section: "subclass", text: `${subclass!.name}: choose ${subclass!.skillChoice.count - c.subclassSkills.length} skill(s).` });
  if (styleActive && !stylesFor(CL).some((s) => s.id === c.fightingStyle && inBooks(books, s.book))) warnings.push({ level: "warn", tab: "class", section: "fighting-style", text: "Choose a Fighting Style." });
  if (c.expertise.length < expertiseMax) warnings.push({ level: "warn", tab: "class", section: "expertise", text: `Expertise: choose ${expertiseMax - c.expertise.length} more.` });
  if (subclassActive && subclass!.picks) {
    const want = picksAt(subclass!.picks, level);
    const have = c.subclassPicks.filter((p) => subclass!.picks!.options.some((o) => o.id === p)).length;
    if (have !== want) warnings.push({ level: have > want ? "error" : "warn", tab: "class", section: "subclass", text: `${subclass!.picks.label}: ${have} of ${want} chosen.` });
    if (subclass!.picks.rule === "meleeAndRanged" && have === 2) {
      const ranged = pickedWeapons.filter((n) => weaponByName(n)?.ranged).length;
      if (ranged !== 1) warnings.push({ level: "error", tab: "class", section: "subclass", text: `${subclass!.picks.label}: choose one melee and one ranged weapon.` });
    }
  }
  if (CL.invocations && level >= 2) {
    const want = CL.invocations[level];
    if (c.invocations.length !== want) warnings.push({ level: c.invocations.length > want ? "error" : "warn", tab: "class", section: "invocations", text: `Eldritch Invocations: ${c.invocations.length} of ${want} chosen.` });
    for (const id of c.invocations) {
      const x = INVOCATIONS.find((i) => i.id === id);
      if (!x) continue;
      bookWarn(`The ${x.name} invocation`, x.book, "class", "invocations");
      if (x.level && level < x.level) warnings.push({ level: "error", tab: "class", section: "invocations", text: `${x.name} needs warlock level ${x.level}.` });
      if (x.eldritchBlast && !c.cantrips.includes("Eldritch Blast")) warnings.push({ level: "error", tab: "class", section: "invocations", text: `${x.name} needs the Eldritch Blast cantrip.` });
      if (x.hex && !(c.prepared.includes("Hex") || c.subclass === "hexblade"))
        warnings.push({ level: "error", tab: "class", section: "invocations", text: `${x.name} needs the Hex spell or a warlock feature that curses (Hexblade).` });
      if (x.pact && (c.pactBoon !== x.pact || level < (CL.pactBoonLevel ?? 99))) warnings.push({ level: "error", tab: "class", section: "invocations", text: `${x.name} needs the Pact of the ${x.pact[0].toUpperCase() + x.pact.slice(1)}.` });
    }
  }
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel && !PACT_BOONS.some((b) => b.id === c.pactBoon)) warnings.push({ level: "warn", tab: "class", section: "pact-boon", text: "Choose your Pact Boon." });
  if (CL.infusions && level >= 2 && c.infusions.length !== CL.infusions[level])
    warnings.push({ level: c.infusions.length > CL.infusions[level] ? "error" : "warn", tab: "class", section: "infusions", text: `Infusions: ${c.infusions.length} of ${CL.infusions[level]} known.` });
  if (CL.choices?.includes("favoredEnemy") && !tashaRanger && !FAVORED_ENEMIES.includes(c.favoredEnemy)) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Choose a favored enemy." });
  if (CL.choices?.includes("naturalExplorer") && !tashaRanger && !c.favoredTerrain) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Choose a favored terrain." });
  // PHB ranger 6th / 10th: one more favored enemy and terrain (none of them twice)
  if (CL.choices?.includes("favoredEnemy") && !tashaRanger && level >= 6) {
    if (!FAVORED_ENEMIES.includes(c.favoredEnemy2) || c.favoredEnemy2 === c.favoredEnemy) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Choose a second favored enemy (6th level)." });
    if (!c.favoredTerrain2 || c.favoredTerrain2 === c.favoredTerrain) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Choose a second favored terrain (6th level)." });
    if (level >= 10 && (!c.favoredTerrain3 || [c.favoredTerrain, c.favoredTerrain2].includes(c.favoredTerrain3))) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Choose a third favored terrain (10th level)." });
  }
  // Champion 10th: Additional Fighting Style
  if (style2 !== undefined && subclassActive && subclass!.id === "champion" && level >= 10 && (!c.fightingStyle2 || c.fightingStyle2 === c.fightingStyle))
    warnings.push({ level: "warn", tab: "class", section: "fighting-style-2", text: "Additional Fighting Style: choose a second style." });
  // pick options with a level requirement (Rune Knight's Hill and Storm runes, 6th-level disciplines)
  if (subclassActive && subclass!.picks)
    for (const o of subclass!.picks.options.filter((x) => x.level && level < x.level && c.subclassPicks.includes(x.id)))
      warnings.push({ level: "error", tab: "class", section: "subclass", text: `${o.name} needs ${CL.name.toLowerCase()} level ${o.level}.` });
  if (tashaRanger && !c.deftExpertise) warnings.push({ level: "warn", tab: "class", section: "ranger", text: "Deft Explorer: choose a skill for expertise." });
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

  const observant = is2014 && hasFeat("observant") ? 5 : 0;
  const passive = (id: SkillId) => 10 + skillBonus(id);
  const passiveBd = (id: SkillId, extra: number): Breakdown => ({
    title: `Passive ${skillName(id)}`,
    lines: [{ label: "Base", value: 10 }, ...skills.find((x) => x.id === id)!.info.lines, ...(extra ? [{ label: "Observant (feat)", value: extra }] : [])],
    total: String(passive(id) + extra),
    notes: [`Passive ${skillName(id)} = 10 + your ${skillName(id)} bonus.`],
  });
  const speciesShort = c.species || !is2014 ? species.name.replace(" (2014 legacy)", "") : "No race yet";
  const className = is2014 && !R.classes.some((x) => x.id === c.cls) ? "No class yet" : `${CL.name} ${level}`;
  const identity = `${lineage && species.lineageLabel === "Subrace" ? lineage.name : speciesShort} · ${className}${subclassActive ? ` (${subclass!.name})` : ""}`;

  const armorText = [...armorProfs].map((a) => (a === "shield" ? "shields" : `${a} armor`)).join(", ") || "None";
  const weaponText = [CL.weaponText, ...(martialProf && !CL.weapons.martial ? ["martial weapons"] : []), ...[...weaponList].filter((w) => !(CL.weapons.list ?? []).includes(w))].join(", ");

  return {
    edition: c.edition,
    rules: R,
    cls: CL,
    level,
    pb,
    species,
    lineage,
    bg,
    subclass,
    subclassActive,
    subOption,
    feats,
    bonuses,
    scores,
    mods,
    saves,
    skills,
    tools,
    armorText,
    weaponText,
    languageLimit,
    hpMax: exhaustion >= 4 ? Math.floor(hpMax / 2) : hpMax,
    /** Exhaustion level from the player's tracker (0 = none). */
    exhaustion,
    /** Speed before exhaustion. */
    baseSpeed: speed,
    hpPerLevel: perLevel,
    /** Which levels (from 2nd) use a roll the player made instead of the average. */
    hpRolled,
    hpExtras,
    hitDice: `${level}d${hd}`,
    ac,
    acNote,
    initiative,
    speed: speedNow,
    darkvision,
    resistances,
    immunities,
    caster: !!SP && level >= SP.startLevel,
    /** Active spellcasting (the class's, or an Eldritch Knight / Arcane Trickster subclass's). */
    spell: SP,
    castAbility,
    spellDc,
    spellAttack,
    slots,
    pact: !!SP?.pact,
    maxSpellLevel,
    cantripLimit,
    preparedLimit,
    secretsLimit,
    spellbookLimit,
    spellsKind: SP?.label ?? "Known",
    expandedSpells,
    onList,
    sorceryPoints,
    metamagicLimit,
    metamagicLevel,
    spellRows,
    attacks,
    /** Equipped magic items that work right now (REQUIREMENTS 4.5a). */
    activeItems,
    attunedCount,
    itemParts,
    /** Scores set by an item (Gauntlets of Ogre Power). */
    scoreFrom,
    acParts: acItems,
    breakdowns: {
      ac: { title: "Armor Class", lines: acLines, total: String(ac), notes: [] } as Breakdown,
      hp: { title: "Hit Point maximum", lines: hpLines, total: String(exhaustion >= 4 ? Math.floor(hpMax / 2) : hpMax), notes: [] } as Breakdown,
      speed: { title: "Speed", lines: speedLines, total: `${speedNow} ft`, notes: [] } as Breakdown,
      abilities: abilityBd,
      initiative: initiativeBd,
      spellDc: spellDcBd,
      spellAttack: spellAttackBd,
      cantrips: cantripsBd,
      prepared: preparedBd,
      spellbook: spellbookBd,
      capacity: capacityBd,
      carried: carriedBd,
      hitDice: { title: "Hit Dice", lines: [{ label: `${CL.name} level ${level}`, note: `One d${hd} hit die per level`, value: level }], total: `${level}d${hd}`, notes: [] } as Breakdown,
      passive: { perception: passiveBd("perception", observant), insight: passiveBd("insight", 0), investigation: passiveBd("investigation", observant) },
      pb: {
        title: "Proficiency bonus",
        lines: [{ label: `Character level ${level}`, value: pb }],
        total: signed(pb),
        notes: pbRanges(),
      } as Breakdown,
    },
    featureGroups,
    carried: carriedTotal,
    capacity,
    passivePerception: passive("perception") + observant,
    passiveInsight: passive("insight"),
    passiveInvestigation: passive("investigation") + observant,
    warnings,
    identity,
  };
}

export type Derived = ReturnType<typeof deriveCharacter>;
