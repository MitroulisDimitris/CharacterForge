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
import { spellcasting } from "./derive/spellcasting";
import { attacksOf } from "./derive/attacks";
import { features } from "./derive/features";
import { carrying } from "./derive/carrying";
import { choiceChecks } from "./derive/checks";
export type { Breakdown, BreakdownLine, Warning } from "./derive/types";
export { POINT_BUY_BUDGET, POINT_BUY_COST, STANDARD_ARRAY, asiSection, secretsAt, type Attack, type FeatEntry, type SpellRow } from "./derive/types";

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
  // One class today (see derive/context.ts).
  // multiclass: loop over every view here; the parts that add up per class (hit dice and HP, spell slots by the
  // multiclass table, proficiencies a second class grants) combine their results instead of taking one.
  const [k] = classViews(c, R);
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const picks = classPicks(x, k);

  if (is2014 && !R.classes.some((x) => x.id === c.cls)) warnings.push({ level: "error", tab: "class", section: "class", text: "Choose a class." });
  if (is2014 && !c.species) warnings.push({ level: "warn", tab: "species", section: "species", text: `Choose a ${R.speciesWord.toLowerCase()}.` });
  if (is2014 && !c.background) warnings.push({ level: "warn", tab: "background", section: "background", text: "Choose a background." });
  bookWarn(`The ${CL.name} class`, CL.book, "class", "class");
  bookWarn(species.name, species.book, "species", "species");
  bookWarn(bg.name, bg.book, "background", "background");
  if (subclassActive) bookWarn(subclass!.name, subclass!.book, "class", "subclass");

  const featInfo = featsOf(x, k);
  const { feats, hasFeat } = featInfo;
  const { bonuses, scores, mods, abilityBd, items } = abilityScores(x, k, feats);
  const { activeItems, attunedCount, itemParts, scoreFrom } = items;
  const profs = armorAndWeapons(x, k, featInfo, bonuses);
  const { armorProfs, martialProf, weaponList } = profs;
  const sk = skillsAndSaves(x, k, featInfo, picks, mods, itemParts, items.itemSave, items.itemCheck);
  const { saves, skills, skillBonus } = sk;
  const { languageLimit, tools } = languagesAndTools(x, k, feats, picks);
  const { hd, hpMax, perLevel, hpRolled, hpLines, hpExtras } = hitPoints(x, k, mods, hasFeat);
  const { ac, acNote, acLines, acItems, initiative, initiativeBd, speed, speedNow, speedLines, darkvision, resistances, immunities } = defense(x, k, feats, hasFeat, picks, scores, mods, items, profs, pb, sk.unskilled, sk.unskilledLine);
  const spells = spellcasting(x, k, feats, picks, mods, items);
  const { SP, castAbility, spellDc, spellAttack, slots, maxSpellLevel, cantripLimit, preparedLimit, secretsLimit, spellbookLimit, expandedSpells, onList, sorceryPoints, metamagicLimit, metamagicLevel, spellRows } = spells;
  const { spellDcBd, spellAttackBd, cantripsBd, preparedBd, spellbookBd } = spells;
  const attacks = attacksOf(x, k, feats, picks, mods, items, profs, spells);
  const { featureGroups, speciesFeatures } = features(x, k, feats, picks, spells);
  const { carriedTotal, capacity, capacityBd, carriedBd } = carrying(x, scores, speciesFeatures);
  choiceChecks(x, k, featInfo, picks, sk.speciesSkillCount, sk.expertiseMax, profs.pickedWeapons);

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
