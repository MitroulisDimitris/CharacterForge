// Turns the player's choices into everything the sheet shows, plus warnings.
// Works for both the 2014 and 2024 rules (see rules.ts for what differs) and for every class
// (data/classes.ts: 2024 has only the Sorcerer).
//
// The work is done in parts (derive/): feats, ability scores, proficiencies, skills and saves, languages, hit points,
// defense (AC, initiative, speed), spellcasting, attacks, features, carrying, choice checks. This file builds what they
// share (derive/context.ts: the character, its race and background, and one view per class) and calls them in order;
// the order matters only for the order of the warnings. A part gets the class it works on as a ClassView, so
// multiclassing can run the class parts once per class (docs/multiclassing.md).
import { profBonus, signed, skillName, type SkillId } from "./data/core";
import type { Species } from "./data/species";
import type { Background } from "./data/backgrounds";
import { inBooks, RULES, type Edition } from "./rules";
import type { Character } from "./character";
import { BOOK_NAMES, classPicks, classViews, type Ctx } from "./derive/context";
import { pbRanges, type Breakdown, type Warning } from "./derive/types";
import { featsOf } from "./derive/feats";
import { abilityScores } from "./derive/abilities";
import { armorAndWeapons } from "./derive/proficiencies";
import { skillsAndSaves } from "./derive/skills";
import { languagesAndTools } from "./derive/languages";
import { hitPoints } from "./derive/hitPoints";
import { defense } from "./derive/defense";
import { spellcasting, type ClassSpells } from "./derive/spellcasting";
import { attacksOf } from "./derive/attacks";
import { features } from "./derive/features";
import { carrying } from "./derive/carrying";
import { choiceChecks } from "./derive/checks";
import { classLine, mergeSlots } from "./multiclass";
export type { Breakdown, BreakdownLine, Warning } from "./derive/types";
export { POINT_BUY_BUDGET, POINT_BUY_COST, STANDARD_ARRAY, ARCANUM_LEVELS, asiSection, arcanaAt, masteryAt, secretsAt, signatureAt, type Attack, type FeatEntry, type SpellRow } from "./derive/types";

/** Every book each edition knows about (used when no list is given, e.g. tests). */
export const ALL_BOOKS: Record<Edition, string[]> = {
  "2024": ["PHB24", "PHB14", "XGE"],
  "2014": ["PHB14", "XGE", "TCE"],
};

const NO_RACE: Species = { id: "", name: "No race yet", book: "PHB14", sizes: ["Medium", "Small"], speed: 30, darkvision: 0, resistances: [], traits: [], languages: ["Common"], extraLanguages: 0 };
const NO_BACKGROUND: Background = { id: "", name: "No background yet", book: "PHB14", skills: [], tools: "", equipment: "" };

export function deriveCharacter(c: Character, books: string[] = ALL_BOOKS[c.edition]) {
  const R = RULES[c.edition];
  const is2014 = c.edition === "2014";
  const level = c.level;
  const pb = profBonus(level);
  // 2014 characters built from scratch may not have picked these yet: use empty placeholders
  // (no bonuses, skills or traits) rather than borrowing the first option's.
  const species = R.species.find((s) => s.id === c.species) ?? (is2014 && !c.species ? NO_RACE : R.species[0]);
  const lineage = species.lineages?.find((l) => l.id === c.lineage);
  const bg = R.backgrounds.find((b) => b.id === c.background) ?? (is2014 && !c.background ? NO_BACKGROUND : R.backgrounds[0]);
  const warnings: Warning[] = [];
  const bookWarn = (what: string, book: string | undefined, tab: string, section?: string) => {
    if (!inBooks(books, book)) warnings.push({ level: "error", tab, section, text: `${what} is from ${BOOK_NAMES[book!] ?? book}, which isn't allowed for this character.` });
  };
  // Exhaustion from the player's tracker (Player's Handbook, appendix A): 2 = speed halved,
  // 4 = hit point maximum halved, 5 = speed 0. The disadvantages (1 and 3) are listed on the sheet.
  const exhaustion = Math.max(0, Math.min(6, c.play?.exhaustion ?? 0));
  const x: Ctx = { c, R, books, is2014, level, pb, species, lineage, bg, exhaustion, warnings, bookWarn };
  // One view per class (derive/context.ts): the first class, then the added ones (`more`, multiclassing). Each part
  // combines what adds up across classes (feats, proficiencies, skills, hit points, AC, spells, features, checks).
  const [k, ...more] = classViews(c, R);
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const picks = classPicks(x, k);

  if (is2014 && !R.classes.some((x) => x.id === c.cls)) warnings.push({ level: "error", tab: "class", section: "class", text: "Choose a class." });
  if (is2014 && !c.species) warnings.push({ level: "warn", tab: "species", section: "species", text: `Choose a ${R.speciesWord.toLowerCase()}.` });
  if (is2014 && !c.background) warnings.push({ level: "warn", tab: "background", section: "background", text: "Choose a background." });
  bookWarn(`The ${CL.name} class`, CL.book, "class", "class");
  bookWarn(species.name, species.book, "species", "species");
  bookWarn(bg.name, bg.book, "background", "background");
  if (subclassActive) bookWarn(subclass!.name, subclass!.book, "class", "subclass");
  for (const m of more) {
    bookWarn(`The ${m.def.name} class`, m.def.book, "class", `${m.def.id}-class`);
    if (m.active) bookWarn(m.subclass!.name, m.subclass!.book, "class", `${m.def.id}-subclass`);
  }

  const featInfo = featsOf(x, k, more);
  const { feats, hasFeat } = featInfo;
  const { bonuses, scores, mods, abilityBd, items } = abilityScores(x, k, feats);
  const { activeItems, attunedCount, attunedMax, attunedBd, itemParts, scoreFrom } = items;
  const profs = armorAndWeapons(x, k, featInfo, bonuses, more);
  const { armorProfs, martialProf, weaponList } = profs;
  const sk = skillsAndSaves(x, k, featInfo, picks, mods, itemParts, items.itemSave, items.itemCheck, more);
  const { saves, skills, skillBonus, skillClashes } = sk;
  const { languageLimit, languagesBd, tools } = languagesAndTools(x, k, feats, picks, more);
  const { hpMax, perLevel, hpRolled, hpLines, hpExtras, hitDiceText, hitDiceLines, hitDice } = hitPoints(x, k, mods, hasFeat, more);
  const { ac, acNote, acLines, acItems, initiative, initiativeBd, speed, speedNow, speedLines, darkvision, resistances, immunities } = defense(x, k, feats, hasFeat, picks, scores, mods, items, profs, pb, sk.unskilled, sk.unskilledLine, more);
  const spells = spellcasting(x, k, feats, picks, mods, items, more);
  const { SP, castAbility, spellDc, spellAttack, slots, maxSpellLevel, cantripLimit, preparedLimit, secretsLimit, spellbookLimit, expandedSpells, onList, sorceryPoints, metamagicLimit, metamagicLevel, spellRows } = spells;
  const { spellDcBd, spellAttackBd, cantripsBd, preparedBd, spellbookBd } = spells;
  const attacks = attacksOf(x, k, feats, picks, mods, items, profs, spells, more);
  const { featureGroups, speciesFeatures } = features(x, k, feats, picks, spells, more);
  const { carriedTotal, capacity, capacityBd, carriedBd } = carrying(x, scores, speciesFeatures);
  choiceChecks(x, k, featInfo, picks, sk.speciesSkillCount, sk.expertiseMax, profs.pickedWeapons, more);

  // Spell slots (PHB p164): with Spellcasting from two or more classes, the Multiclass Spellcaster table from the
  // combined caster level; with one, that class's own table. Warlock Pact Magic slots stay apart (`pactSlots`).
  const merged = more.length
    ? mergeSlots([{ k, s: spells as ClassSpells }, ...spells.parts.map((p) => ({ k: p.k, s: p as ClassSpells }))].map(({ k: v, s: p }) => ({ id: v.def.id, level: v.level, SP: p.SP, third: !!p.SP && p.SP !== v.def.spell, slots: p.slots })))
    : undefined;
  const mcSlots = merged ? merged.slots : slots;
  const pactSlots = merged?.pactSlots;

  const observant = is2014 && hasFeat("observant") ? 5 : 0;
  const passive = (id: SkillId) => 10 + skillBonus(id);
  const passiveBd = (id: SkillId, extra: number): Breakdown => ({
    title: `Passive ${skillName(id)}`,
    lines: [{ label: "Base", value: 10 }, ...skills.find((x) => x.id === id)!.info.lines, ...(extra ? [{ label: "Observant (feat)", value: extra }] : [])],
    total: String(passive(id) + extra),
    notes: [`Passive ${skillName(id)} = 10 + your ${skillName(id)} bonus.`],
  });
  const speciesShort = c.species || !is2014 ? species.name.replace(" (2014 legacy)", "") : "No race yet";
  const noClass = is2014 && !R.classes.some((x) => x.id === c.cls);
  const className = noClass ? "No class yet" : more.length ? classLine(c, (id) => R.classes.find((x) => x.id === id)?.name ?? id) : `${CL.name} ${level}`;
  const identity = `${lineage && species.lineageLabel === "Subrace" ? lineage.name : speciesShort} · ${className}${subclassActive && !more.length ? ` (${subclass!.name})` : ""}`;

  const armorText = [...armorProfs].map((a) => (a === "shield" ? "shields" : `${a} armor`)).join(", ") || "None";
  const weaponText = [CL.weaponText, ...(martialProf && !CL.weapons.martial ? ["martial weapons"] : []), ...[...weaponList].filter((w) => !(CL.weapons.list ?? []).includes(w))].join(", ");

  return {
    edition: c.edition,
    rules: R,
    cls: CL,
    /** Creation, before a class is picked: `cls` is only a placeholder, so don't show its numbers. */
    noClass,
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
    skillClashes,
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
    hitDice: hitDiceText,
    /** Hit Dice by die size (multiclassing keeps different dice apart). */
    hitDiceBySize: hitDice,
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
    /** Spell slots: the class's own, or with two spellcasting classes the Multiclass Spellcaster table's. */
    slots: mcSlots,
    /** The spells the first class may choose go up to this level (with multiclassing, its own table; slots may go higher). */
    pact: merged ? merged.pact : !!SP?.pact,
    /** Multiclassing: Warlock Pact Magic slots next to another class's Spellcasting slots (refill on a short rest). */
    pactSlots,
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
    attunedMax,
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
      languages: languagesBd,
      attuned: attunedBd,
      hitDice: { title: "Hit Dice", lines: hitDiceLines, total: hitDiceText, notes: more.length && hitDice.length > 1 ? ["Hit Dice of different sizes are kept apart; spend either kind on a short rest."] : [] } as Breakdown,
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
    /** Multiclassing: every class, the first one first, each with its own level, subclass and spellcasting. */
    classes: [k, ...more].map((v, i) => ({
      id: v.def.id,
      def: v.def,
      level: v.level,
      first: v.first,
      subclass: v.subclass,
      subclassActive: v.active,
      subOption: v.option,
      casting: i === 0 ? spellsCore(spells) : spellsCore(spells.parts[i - 1]),
    })),
    /** "Fighter 4 / Rogue 1" (multiclassing), or "Fighter 5". */
    classLine: className,
    /** Ability Score Improvements reached but not chosen yet ("fighter:4"): they add nothing until picked. */
    asiOpen: c.asiOpen,
    /** The character level that's tracked from (older ASI to-dos are marked done by hand). */
    asiFrom: c.asiFrom ?? 0,
  };
}

export type Derived = ReturnType<typeof deriveCharacter>;

/** The classes whose spellcasting has started, each with its own DC and attack (PHB p164: a Fighter 5 / Wizard 5 casts
 *  with the Wizard's). Use this, not `d.caster` / `d.spellDc` (the first class's only), wherever a sheet shows them. */
export function castersOf(d: Derived) {
  return d.classes.filter((v) => v.casting.SP && v.level >= v.casting.SP.startLevel).map((v) => ({ id: v.id, name: v.def.name, k: v.casting }));
}

/** One class's spellcasting numbers (for the Spells tab and the trackers of that class). */
function spellsCore(s: Omit<ClassSpells, "castParts">) {
  const { SP, castAbility, spellDc, spellAttack, slots, maxSpellLevel, cantripLimit, preparedLimit, secretsLimit, spellbookLimit, expandedSpells, onList, sorceryPoints, metamagicLimit, metamagicLevel, spellDcBd, spellAttackBd, cantripsBd, preparedBd, spellbookBd } = s;
  return { SP, castAbility, spellDc, spellAttack, slots, maxSpellLevel, cantripLimit, preparedLimit, secretsLimit, spellbookLimit, expandedSpells, onList, sorceryPoints, metamagicLimit, metamagicLevel, spellDcBd, spellAttackBd, cantripsBd, preparedBd, spellbookBd };
}
