// The saved character: only the player's choices. Everything else is derived.
import type { PlayState } from "../../play";
import type { Ability, AbilityScores, SkillId } from "./data/core";
import type { FeatId, MagicInitiateList } from "./data/feats";
import type { Edition } from "./rules";
import { PARRY, clampLevel } from "../parry";
import { SCHEMA_VERSION, migrate, schemaOf } from "./migrations";
import type { ClassSlice } from "./multiclass";

// The save format's version and its steps live in migrations.ts.
export { SCHEMA_VERSION };

export type AbilityMethod = "standard" | "pointbuy" | "rolled" | "manual";
export type CasterAbility = "INT" | "WIS" | "CHA";

/** Extra picks some feats need. */
export interface FeatChoices {
  skills: SkillId[];
  miList: MagicInitiateList;
  miAbility: CasterAbility;
  miCantrips: [string, string];
  miSpell: string;
  /** Skill Expert / Prodigy: the skill that gets expertise. */
  expertise?: SkillId | "";
  /** Fighting Initiate: the style id. */
  style?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  qty: number;
  /** Weight of one item, in lb. */
  weight: number;
  notes?: string;
  /** Worn or held. Missing means yes (characters from before 2026-11-19 keep their numbers). */
  equipped?: boolean;
  /** Attuned to this magic item (at most 3). */
  attuned?: boolean;
}

export interface Coins {
  cp: number;
  sp: number;
  ep: number;
  gp: number;
  pp: number;
}

export interface Details {
  alignment: string;
  gender: string;
  age: string;
  height: string;
  weight: string;
  eyes: string;
  hair: string;
  skin: string;
  faith: string;
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  appearance: string;
  backstory: string;
  allies: string;
  notes: string;
}

export interface Character {
  /** Resources used since the last rest, by pool id (see resources.ts). */
  spent?: Record<string, number>;
  /** The player's own tracker (src/play.ts): HP, conditions, exhaustion… Private. */
  play?: PlayState;
  /** Portrait (src/portrait.ts). */
  portrait?: string;
  schema: number;
  /** Fixed by the game system chosen at creation. */
  edition: Edition;
  name: string;
  playerName: string;
  level: number;
  /** Class id ("sorcerer", "wizard", …). 2024 characters are always Sorcerers. */
  cls: string;
  subclass: string;
  /** Dragon ancestor (2014 Draconic), divine affinity, etc. */
  subclassOption: string;
  /** Multiclassing (multiclass.ts): the class each character level went to, first level first. Missing = every
   *  level is `cls` (the flat class fields are always the first class's). */
  classOrder?: string[];
  /** Multiclassing: each added class's own picks, under the character's field names. */
  multi?: Record<string, ClassSlice>;

  /** Hit points past level 1 default to the average of the hit die; a roll the player chose to make
   *  instead is kept here per level (index 0 = level 2; 0 or missing = the average). */
  hpRolls: number[];
  /** Answers given to Aldric ("Help me choose"): the class questions (fight, out, magic, track) and the subclass
   *  ones (`sub.<class>.<question>`, data2014/subclassHelper.ts), so the subclass helper at level-up can reuse them. */
  helper?: Record<string, string>;

  species: string;
  lineage: string;
  size: "Medium" | "Small";
  speciesSpellAbility: CasterAbility;
  speciesSkills: SkillId[];
  /** The species' chosen tool proficiency (toolChoice). */
  speciesTool?: string;
  /** Species with chosen +1s (Half-Elf, Variant Human): which abilities. */
  legacyAsi: Ability[];
  /** 2014 + Tasha's: move species ability increases freely. */
  customOrigin: boolean;
  /** Abilities receiving the species bonuses, largest bonus first. */
  customAsi: Ability[];
  /** 2014 High Elf extra wizard cantrip. */
  speciesCantrip: string;
  /** The race's feat (Variant Human, Custom Lineage); "" = not chosen yet. */
  humanFeat: FeatId | "";
  /** +1 ability for a species feat that grants one (e.g. Resilient, Fey Touched). */
  humanFeatPlusOne: Ability;
  humanFeatChoices: FeatChoices;

  background: string;
  bgAsiMode: "2-1" | "1-1-1";
  bgPlus2: Ability;
  bgPlus1: Ability;
  bgFeatChoices: FeatChoices;

  abilityMethod: AbilityMethod;
  base: AbilityScores;
  /** "Rolled": each roll's four d6, rolled one at a time (the lowest is dropped). */
  rolls: number[][];
  /** "Rolled": which roll (index into `rolls`) each ability uses; the player puts them where they want. */
  rollFor: Partial<Record<Ability, number>>;

  level4Feat: FeatId;
  level4AsiMode: "+2" | "+1+1";
  level4A: Ability;
  level4B: Ability;
  level4PlusOne: Ability;
  level4Choices: FeatChoices;
  /** Extra feats the DM gives on top of the class's (user, 2026-12-04): one slot each, `feat` "" = not chosen yet. */
  bonusFeats?: BonusFeat[];
  /** Inspiration (2014) / Heroic Inspiration (2024): the player has it or not. */
  inspiration?: boolean;
  /** The Ability Score Improvements after 4th (2014: 8th, and Fighter 6th, Rogue 10th), by level. Missing = not picked yet. */
  laterAsi: Record<string, AsiPick>;
  /** Ability Score Improvements reached but not chosen yet ("fighter:4", `asiKey`): they give nothing until the player picks
   *  (Chrome QA 2026-12-10: "Level up, choose later" added a default +2 anyway). Missing = not tracked yet (saves from
   *  before): set by the first level-up after, which also sets `asiFrom`. */
  asiOpen?: string[];
  /** The character level `asiOpen` is tracked from: ASI to-dos from level-ups at or below it are marked done by hand. */
  asiFrom?: number;

  classSkills: SkillId[];
  /** A skill granted twice (a race and a background, say) → the skill taken instead (PHB, chapter 4, Proficiencies). */
  skillSwaps?: Partial<Record<SkillId, SkillId>>;
  languages: string[];
  extraTools: string;

  cantrips: string[];
  prepared: string[];
  /** Wizard: spells copied in the spellbook (prepared ones are a subset). */
  spellbook: string[];
  metamagic: string[];

  // ----- level-1 class choices (2014) -----
  fightingStyle: string;
  /** Rogue Expertise: skill ids, or "thieves" for thieves' tools. */
  expertise: string[];
  favoredEnemy: string;
  favoredTerrain: string;
  /** Ranger (PHB): another favored enemy at 6th, more favored terrains at 6th and 10th. */
  favoredEnemy2: string;
  favoredTerrain2: string;
  favoredTerrain3: string;
  /** ... and a third favored enemy at 14th. */
  favoredEnemy3: string;
  /** Champion 10th: Additional Fighting Style. */
  fightingStyle2: string;
  /** Ranger: use Tasha's Favored Foe and Deft Explorer instead. */
  rangerTasha: boolean;
  /** Deft Explorer (Canny): skill with expertise. */
  deftExpertise: string;
  /** Instruments / artisan's tools the class lets you pick. */
  classTools: string[];
  /** Skills picked from the subclass (Knowledge, Nature, Order, Peace). */
  subclassSkills: SkillId[];
  /** Cantrip picked through the subclass (Nature domain: a druid cantrip). */
  subclassCantrip: string;
  /** Subclass multi-picks: maneuvers, runes, arcane shots, disciplines. */
  subclassPicks: string[];
  /** Warlock. */
  invocations: string[];
  pactBoon: string;
  /** Pact of the Tome: three cantrips from any list. */
  tomeCantrips: string[];
  /** Artificer infusions known. */
  infusions: string[];
  /** Blessed Warrior / Druidic Warrior fighting style: two cantrips. */
  styleCantrips: string[];
  /** Bard: spells from any class (Magical Secrets at 10th, 14th and 18th; College of Lore's Additional Magical Secrets at 6th). */
  secrets: string[];
  /** Warlock, Mystic Arcanum: the 6th-, 7th-, 8th- and 9th-level spell, in that order ("" = not chosen). */
  arcanum: string[];
  /** Wizard 18th, Spell Mastery: a 1st-level and a 2nd-level spell. */
  spellMastery: string[];
  /** Wizard 20th, Signature Spells: two 3rd-level spells. */
  signatureSpells: string[];

  // ----- custom background (2014 PHB) -----
  bgCustomSkills: SkillId[];
  bgCustomLanguages: number;
  bgCustomTools: string;
  bgCustomFeature: string;

  // ----- starting equipment -----
  equipMode: "kit" | "gold";
  /** Per class equipment choice: option index and any picked items. */
  equipPicks: Record<string, { option: number; picks: string[] }>;
  /** Starting gold rolled (or typed) when taking gold instead of the kit. */
  startGold: number;

  inventory: InventoryItem[];
  coins: Coins;

  details: Details;
}

let idCounter = 0;
export const newId = () => `i${Date.now().toString(36)}${(idCounter++).toString(36)}`;

export const emptyFeatChoices = (): FeatChoices => ({
  skills: [],
  miList: "Wizard",
  miAbility: "INT",
  miCantrips: ["", ""],
  miSpell: "",
});

const item = (name: string, qty: number, weight: number): InventoryItem => ({ id: newId(), name, qty, weight });

const PARRY_INVENTORY = (): InventoryItem[] => [
  item("Dagger", 2, 1),
  item("Spear", 1, 3),
  item("Arcane Focus (Crystal)", 1, 1),
  item("Backpack", 1, 5),
  item("Oil (flask)", 2, 1),
  item("Rations (1 day)", 10, 2),
  item("Rope (50 ft)", 1, 5),
  item("Tinderbox", 1, 1),
  item("Torch", 10, 1),
  item("Waterskin", 1, 5),
  item("Caltrops", 20, 0.1),
  item("Crowbar", 1, 5),
];

const parryDetails = (): Details => {
  const { alignment, gender, age, height, weight, eyes, hair, skin, faith, personality, ideals, bonds, flaws, appearance, backstory, allies, notes } = PARRY;
  return { alignment, gender, age, height, weight, eyes, hair, skin, faith, personality, ideals, bonds, flaws, appearance, backstory, allies, notes };
};

const emptyDetails = (): Details => ({
  alignment: "",
  gender: "",
  age: "",
  height: "",
  weight: "",
  eyes: "",
  hair: "",
  skin: "",
  faith: "",
  personality: "",
  ideals: "",
  bonds: "",
  flaws: "",
  appearance: "",
  backstory: "",
  allies: "",
  notes: "",
});

/** A level 1 character with nothing chosen yet. */
export function blankCharacter(edition: Edition): Character {
  return {
    schema: SCHEMA_VERSION,
    edition,
    name: "New Sorcerer",
    playerName: "",
    level: 1,
    cls: "sorcerer",
    subclass: "draconic",
    subclassOption: "",
    hpRolls: [],
    species: edition === "2014" ? "human14" : "human",
    lineage: "",
    size: "Medium",
    speciesSpellAbility: "CHA",
    speciesSkills: [],
    legacyAsi: [],
    customOrigin: false,
    customAsi: [],
    speciesCantrip: "",
    humanFeat: "alert",
    humanFeatPlusOne: "CHA",
    humanFeatChoices: emptyFeatChoices(),
    background: edition === "2014" ? "acolyte14" : "acolyte",
    bgAsiMode: "2-1",
    bgPlus2: "CHA",
    bgPlus1: "WIS",
    bgFeatChoices: emptyFeatChoices(),
    abilityMethod: "standard",
    base: { STR: 8, DEX: 13, CON: 14, INT: 10, WIS: 12, CHA: 15 },
    rolls: [],
    rollFor: {},
    level4Feat: "asi",
    level4AsiMode: "+2",
    level4A: "CHA",
    level4B: "CON",
    level4PlusOne: "CHA",
    level4Choices: emptyFeatChoices(),
    laterAsi: {},
    classSkills: [],
    languages: ["Common"],
    extraTools: "",
    cantrips: [],
    prepared: [],
    spellbook: [],
    metamagic: [],
    fightingStyle: "",
    expertise: [],
    favoredEnemy: "",
    favoredTerrain: "",
    favoredEnemy2: "",
    favoredTerrain2: "",
    favoredTerrain3: "",
    favoredEnemy3: "",
    fightingStyle2: "",
    rangerTasha: false,
    deftExpertise: "",
    classTools: [],
    subclassSkills: [],
    subclassCantrip: "",
    subclassPicks: [],
    invocations: [],
    pactBoon: "",
    tomeCantrips: [],
    infusions: [],
    styleCantrips: [],
    secrets: [],
    arcanum: [],
    spellMastery: [],
    signatureSpells: [],
    bgCustomSkills: [],
    bgCustomLanguages: 2,
    bgCustomTools: "",
    bgCustomFeature: "",
    equipMode: "kit",
    equipPicks: {},
    startGold: 0,
    inventory: [],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    details: emptyDetails(),
  };
}

/** Parry Hotter, the level 5 version from the corrected sheet (2024 rules). */
export function defaultCharacter(): Character {
  return {
    ...blankCharacter("2024"),
    name: PARRY.name,
    playerName: PARRY.playerName,
    level: 5,
    subclass: "draconic",
    species: "halfElf",
    speciesSkills: ["perception", "sleightOfHand"],
    legacyAsi: ["STR", "CON"],
    background: "criminalSpy2014",
    bgPlus2: "DEX",
    bgPlus1: "CON",
    abilityMethod: "rolled",
    base: { STR: 12, DEX: 14, CON: 12, INT: 14, WIS: 12, CHA: 16 },
    classSkills: ["insight", "persuasion"],
    languages: ["Common", "Elvish", "Celestial"],
    cantrips: ["Fire Bolt", "Minor Illusion", "Shocking Grasp", "Mage Hand", "Chill Touch"],
    prepared: ["Shield", "Magic Missile", "Invisibility", "Suggestion", "Misty Step", "Hold Person", "Fireball", "Counterspell", "Melf's Minute Meteors"],
    metamagic: ["quickened", "twinned"],
    inventory: PARRY_INVENTORY(),
    details: parryDetails(),
  };
}

/** Parry under the 2014 rules: Half-Elf, Criminal (Spy), Draconic Bloodline (green dragon). */
export function parry2014(): Character {
  return {
    ...defaultCharacter(),
    edition: "2014",
    subclass: "draconic",
    subclassOption: "green",
    background: "criminalSpy2014",
    languages: ["Common", "Elvish", "Celestial", "Draconic"],
    prepared: ["Shield", "Magic Missile", "Misty Step", "Hold Person", "Fireball", "Counterspell"],
  };
}

/** A 2014 character built from scratch: nothing chosen yet (the creation steps fill it in). */
export function freshCharacter2014(): Character {
  return {
    ...blankCharacter("2014"),
    name: "",
    cls: "",
    subclass: "",
    species: "",
    humanFeat: "",
    background: "",
    abilityMethod: "standard",
    base: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    languages: ["Common"],
  };
}

/** Bring an older or hand-edited save up to date: the format steps (migrations.ts), then defaults for missing fields. */
export function normalizeCharacter(raw: unknown, edition: Edition = "2024"): Character {
  const d = edition === "2014" ? parry2014() : defaultCharacter();
  if (!raw || typeof raw !== "object") return d;
  const r = migrate(raw as Record<string, unknown>) as Partial<Character>;
  const hpRolls = Array.isArray(r.hpRolls) ? r.hpRolls.map((x) => (typeof x === "number" && x > 0 ? Math.floor(x) : 0)) : [];
  return {
    ...d,
    ...r,
    hpRolls,
    helper: r.helper && typeof r.helper === "object" ? Object.fromEntries(Object.entries(r.helper).filter(([, v]) => typeof v === "string")) : {},
    edition,
    // base scores are 3 to 18 whatever the method (a typed 99 was once kept: Chrome QA 2026-12-10)
    base: Object.fromEntries(Object.entries({ ...d.base, ...(r.base ?? {}) }).map(([a, v]) => [a, typeof v === "number" && Number.isFinite(v) ? Math.min(18, Math.max(3, Math.round(v))) : (d.base as Record<string, number>)[a]])) as AbilityScores,
    coins: { ...d.coins, ...(r.coins ?? {}) },
    details: { ...d.details, ...(r.details ?? {}) },
    humanFeatChoices: { ...emptyFeatChoices(), ...(r.humanFeatChoices ?? {}) },
    bgFeatChoices: { ...emptyFeatChoices(), ...(r.bgFeatChoices ?? {}) },
    level4Choices: { ...emptyFeatChoices(), ...(r.level4Choices ?? {}) },
    bonusFeats: Array.isArray(r.bonusFeats)
      ? r.bonusFeats.filter((b) => b && typeof b === "object").map((b) => ({ ...emptyBonusFeat(), ...b, choices: { ...emptyFeatChoices(), ...(b.choices ?? {}) } }))
      : [],
    inspiration: r.inspiration === true,
    secrets: Array.isArray(r.secrets) ? r.secrets.filter((x: unknown) => typeof x === "string") : [],
    arcanum: Array.isArray(r.arcanum) ? r.arcanum.filter((x: unknown) => typeof x === "string") : [],
    spellMastery: Array.isArray(r.spellMastery) ? r.spellMastery.filter((x: unknown) => typeof x === "string") : [],
    signatureSpells: Array.isArray(r.signatureSpells) ? r.signatureSpells.filter((x: unknown) => typeof x === "string") : [],
    asiOpen: Array.isArray(r.asiOpen) ? r.asiOpen.filter((x: unknown) => typeof x === "string") : undefined,
    asiFrom: typeof r.asiFrom === "number" ? r.asiFrom : undefined,
    laterAsi:
      r.laterAsi && typeof r.laterAsi === "object"
        ? Object.fromEntries(Object.entries(r.laterAsi).map(([l, p]) => [l, { ...p, choices: { ...emptyFeatChoices(), ...(p?.choices ?? {}) } }]))
        : {},
    cls: edition === "2024" ? "sorcerer" : typeof r.cls === "string" ? r.cls : "sorcerer",
    // multiclassing (2014 only): kept as saved; a missing or broken list means one class
    classOrder: edition === "2014" && Array.isArray(r.classOrder) && r.classOrder.every((x: unknown) => typeof x === "string") ? r.classOrder : undefined,
    multi: edition === "2014" && r.multi && typeof r.multi === "object" ? r.multi : undefined,
    skillSwaps: r.skillSwaps && typeof r.skillSwaps === "object" ? r.skillSwaps : undefined,
    equipPicks: r.equipPicks && typeof r.equipPicks === "object" ? r.equipPicks : {},
    inventory: Array.isArray(r.inventory) ? r.inventory.map((i) => ({ ...i, id: i.id || newId() })) : d.inventory,
    level: clampLevel(r.level, edition === "2014" ? 20 : 5, d.level),
    // a save from a newer copy of the app keeps its version (and its unknown fields, above)
    schema: Math.max(schemaOf(r as Record<string, unknown>), SCHEMA_VERSION),
  };
}

export type SetChar = (patch: Partial<Character>) => void;

/** One bonus feat slot. */
export interface BonusFeat {
  feat: FeatId | "";
  plusOne: Ability;
  choices: FeatChoices;
}
export const emptyBonusFeat = (): BonusFeat => ({ feat: "", plusOne: "STR", choices: emptyFeatChoices() });
/** Bonus feat slots and how many have a feat picked. */
export const bonusFeatCount = (c: { bonusFeats?: BonusFeat[] }) => ({ slots: c.bonusFeats?.length ?? 0, chosen: (c.bonusFeats ?? []).filter((b) => b.feat).length });

/** One Ability Score Improvement: +2 to one ability or +1 to two, or a feat instead. */
export interface AsiPick {
  feat: FeatId;
  mode: "+2" | "+1+1";
  a: Ability;
  b: Ability;
  plusOne: Ability;
  choices: FeatChoices;
}

/** The pick at an ASI level. Level 4 keeps its own fields (older saves); later ones default to +2 to the class's main ability. */
export function asiPick(c: Character, level: number, recommended: Ability[]): AsiPick {
  if (level === 4) return { feat: c.level4Feat, mode: c.level4AsiMode, a: c.level4A, b: c.level4B, plusOne: c.level4PlusOne, choices: c.level4Choices };
  return c.laterAsi?.[level] ?? { feat: "asi", mode: "+2", a: recommended[0], b: recommended[1] ?? recommended[0], plusOne: recommended[0], choices: emptyFeatChoices() };
}

/** An Ability Score Improvement's key in `asiOpen`: the class it comes from and that class's level. */
export const asiKey = (cls: string, level: number) => `${cls}:${level}`;
/** Whether that ASI is reached but not chosen yet. */
export const asiIsOpen = (c: Pick<Character, "asiOpen">, cls: string, level: number) => !!c.asiOpen?.includes(asiKey(cls, level));
/** The patch that marks an ASI chosen (`c` is the character or a class view of it: `cls` is the class). */
export const asiChosen = (c: Pick<Character, "asiOpen" | "cls">, level: number): Partial<Character> =>
  asiIsOpen(c, c.cls, level) ? { asiOpen: (c.asiOpen ?? []).filter((k) => k !== asiKey(c.cls, level)) } : {};

/** The character patch that changes the pick at an ASI level (and so chooses it). */
export function asiPatch(c: Character, level: number, recommended: Ability[], patch: Partial<AsiPick>): Partial<Character> {
  const next = { ...asiPick(c, level, recommended), ...patch };
  if (level === 4) return { ...asiChosen(c, level), level4Feat: next.feat, level4AsiMode: next.mode, level4A: next.a, level4B: next.b, level4PlusOne: next.plusOne, level4Choices: next.choices };
  return { ...asiChosen(c, level), laterAsi: { ...(c.laterAsi ?? {}), [level]: next } };
}
