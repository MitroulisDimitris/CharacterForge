// The 2014 class tables for levels 1-20 (1-10: docs/levels-6-10.md, 2026-12-03; 11-20: docs/levels-11-20.md,
// 2026-12-26, from src/data/classTables.json, which was read off the same pages; classTables.test.ts compares the two).
// Every array is indexed by class level (index 0 = level 0, unused), the same shape as the `spell` blocks in
// classes.ts, so the engine can read them directly. Slots: index = character level, value = slots per spell level
// (1st first). Checked against the page images (reference/books/tables610/*.png): PHB p47 Barbarian, p53 Bard, p57
// Cleric, p65 Druid, p75 Eldritch Knight, p77 Monk, p83 Paladin, p90 Ranger, p95 Rogue, p98 Arcane Trickster, p100
// Sorcerer, p106 Warlock, p113 Wizard; TCE p10 Artificer, p43-44 Psi Warrior and Rune Knight. classes.test checks
// levels 1-5 against the numbers the app already had (verified 2026-11-10).

export const TABLE_MAX_LEVEL = 20;

/** Proficiency bonus by level (every class table). */
export const PROFICIENCY = [0, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6];

/** Bard, Cleric, Druid, Sorcerer, Wizard (identical columns in all five tables). */
export const FULL_SLOTS = [[], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
/** Paladin and Ranger. */
export const HALF_SLOTS = [[], [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];
/** Artificer (half caster, but slots from 1st level). */
export const ARTIFICER_SLOTS = [[], [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];
/** Eldritch Knight and Arcane Trickster (by fighter / rogue level, from 3rd). */
export const THIRD_SLOTS = [[], [], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3],
  [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
];

export const TABLES = {
  barbarian: {
    /** 99 = unlimited (20th). */
    rages: [0, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 99],
    rageDamage: [0, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4],
    brutalCriticalDice: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  },
  bard: {
    cantrips: [0, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    known: [0, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    slots: FULL_SLOTS,
    inspirationDie: [0, 6, 6, 6, 6, 8, 8, 8, 8, 8, 10, 10, 10, 10, 10, 12, 12, 12, 12, 12, 12],
    songOfRestDie: [0, 0, 6, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12],
  },
  cleric: {
    cantrips: [0, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    slots: FULL_SLOTS,
    channelDivinity: [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3],
    /** Destroy Undead: the highest CR destroyed (5th: 1/2, 8th: 1). */
    destroyUndead: ["", "", "", "", "", "1/2", "1/2", "1/2", "1", "1", "1", "2", "2", "2", "3", "3", "3", "4", "4", "4", "4"],
  },
  druid: {
    cantrips: [0, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    slots: FULL_SLOTS,
    /** Beast Shapes table (PHB p66): highest CR, and the limit (2nd: no flying or swimming; 4th: no flying; 8th: none). */
    wildShapeCR: ["", "", "1/4", "1/4", "1/2", "1/2", "1/2", "1/2", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1", "1"],
    wildShapeLimit: ["", "", "noFlyNoSwim", "noFlyNoSwim", "noFly", "noFly", "noFly", "noFly", "", "", "", "", "", "", "", "", "", "", "", "", ""],
  },
  fighter: {
    asi: [4, 6, 8, 12, 14, 16, 19],
    indomitable: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
    eldritchKnight: { cantrips: [0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], known: [0, 0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13], slots: THIRD_SLOTS },
    /** Battle Master (PHB p73, text): dice 4 → 5 at 7th, 6 at 15th; d8 → d10 at 10th, d12 at 18th; maneuvers 3, +2 at 7th, 10th and 15th. */
    battleMaster: { dice: [0, 0, 0, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6], die: [0, 0, 0, 8, 8, 8, 8, 8, 8, 8, 10, 10, 10, 10, 10, 10, 10, 10, 12, 12, 12], maneuvers: [0, 0, 0, 3, 3, 3, 3, 5, 5, 5, 7, 7, 7, 7, 7, 9, 9, 9, 9, 9, 9] },
    /** Arcane Archer (XGE p28, text): two options at 3rd, one more at 7th, 10th, 15th and 18th. */
    arcaneShotOptions: [0, 0, 0, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 6, 6, 6],
    /** Psi Warrior (TCE p43): dice = twice the proficiency bonus; d6, d8 from 5th, d10 from 11th, d12 from 17th. */
    psionicDie: [0, 0, 0, 6, 6, 8, 8, 8, 8, 8, 8, 10, 10, 10, 10, 10, 10, 12, 12, 12, 12],
    /** Rune Knight Runes Known (TCE p44): 2 at 3rd, 3 at 7th, 4 at 10th, 5 at 15th. */
    runes: [0, 0, 0, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5],
  },
  monk: {
    martialArts: [0, 4, 4, 4, 4, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 8, 8, 10, 10, 10, 10],
    ki: [0, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    unarmoredMovement: [0, 0, 10, 10, 10, 10, 15, 15, 15, 15, 20, 20, 20, 20, 25, 25, 25, 25, 30, 30, 30],
  },
  paladin: { slots: HALF_SLOTS },
  ranger: { known: [0, 0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11], slots: HALF_SLOTS },
  rogue: {
    asi: [4, 8, 10, 12, 16, 19],
    sneakAttackDice: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10],
    arcaneTrickster: { cantrips: [0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], known: [0, 0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13], slots: THIRD_SLOTS },
  },
  sorcerer: {
    points: [0, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    cantrips: [0, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    known: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    slots: FULL_SLOTS,
    /** Metamagic: two at 3rd, a third at 10th, a fourth at 17th. */
    metamagic: [0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4],
  },
  warlock: {
    cantrips: [0, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    known: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    pactSlots: [0, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4],
    pactSlotLevel: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    invocations: [0, 0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8],
  },
  wizard: {
    cantrips: [0, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    slots: FULL_SLOTS,
    /** Spellbook: six at 1st, two more each level. */
    spellbook: [0, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44],
  },
  artificer: {
    infusionsKnown: [0, 0, 4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12],
    infusedItems: [0, 0, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6],
    cantrips: [0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
    slots: ARTIFICER_SLOTS,
  },
} as const;

/** Every class gets an Ability Score Improvement at 4th, 8th, 12th, 16th and 19th; Fighter also at 6th and 14th, Rogue at 10th. */
export const asiLevels = (cls: string): readonly number[] => (cls === "fighter" ? TABLES.fighter.asi : cls === "rogue" ? TABLES.rogue.asi : [4, 8, 12, 16, 19]);

/**
 * Subclass spells gained at class level 7 and 9, and 13 and 17 for the half casters (paladin oaths, ranger subclasses and artificer specialists: 9th, 13th and 17th,
 * their 3rd-level spells). Names as in the books. Checked on the page or from clean text with every name readable:
 * PHB p59-63 domains, p68 Circle of the Land, p86-88 oaths, p108-110 patrons; XGE p18 Forge, p20 Grave, p38-39 oaths,
 * p42-43 rangers, p54-55 patrons; TCE p14-19 specialists, p31-34 domains, p36 Spores, p40 Wildfire, p53-55 oaths,
 * p58-60 rangers, p67-68 sorcerers, p72-73 patrons. Warlock patrons list spell levels 4 and 5 (learned when the warlock
 * has slots of that level, 7th and 9th); the Genie adds its kind's spells to the Genie spells.
 */
export const SUBCLASS_SPELLS: Record<string, Record<string, Partial<Record<7 | 9 | 13 | 17, string[]>>>> = {
  cleric: {
    knowledge: { 7: ["arcane eye", "confusion"], 9: ["legend lore", "scrying"] },
    life: { 7: ["death ward", "guardian of faith"], 9: ["mass cure wounds", "raise dead"] },
    light: { 7: ["guardian of faith", "wall of fire"], 9: ["flame strike", "scrying"] },
    nature: { 7: ["dominate beast", "grasping vine"], 9: ["insect plague", "tree stride"] },
    tempest: { 7: ["control water", "ice storm"], 9: ["destructive wave", "insect plague"] },
    trickery: { 7: ["dimension door", "polymorph"], 9: ["dominate person", "modify memory"] },
    war: { 7: ["freedom of movement", "stoneskin"], 9: ["flame strike", "hold monster"] },
    forge: { 7: ["fabricate", "wall of fire"], 9: ["animate objects", "creation"] },
    grave: { 7: ["blight", "death ward"], 9: ["antilife shell", "raise dead"] },
    order: { 7: ["compulsion", "locate creature"], 9: ["commune", "dominate person"] },
    peace: { 7: ["aura of purity", "Otiluke's resilient sphere"], 9: ["greater restoration", "Rary's telepathic bond"] },
    twilight: { 7: ["aura of life", "greater invisibility"], 9: ["circle of power", "mislead"] },
  },
  druid: {
    "land:arctic": { 7: ["freedom of movement", "ice storm"], 9: ["commune with nature", "cone of cold"] },
    "land:coast": { 7: ["control water", "freedom of movement"], 9: ["conjure elemental", "scrying"] },
    "land:desert": { 7: ["blight", "hallucinatory terrain"], 9: ["insect plague", "wall of stone"] },
    "land:forest": { 7: ["divination", "freedom of movement"], 9: ["commune with nature", "tree stride"] },
    "land:grassland": { 7: ["divination", "freedom of movement"], 9: ["dream", "insect plague"] },
    "land:mountain": { 7: ["stone shape", "stoneskin"], 9: ["passwall", "wall of stone"] },
    "land:swamp": { 7: ["freedom of movement", "locate creature"], 9: ["insect plague", "scrying"] },
    "land:underdark": { 7: ["greater invisibility", "stone shape"], 9: ["cloudkill", "insect plague"] },
    spores: { 7: ["blight", "confusion"], 9: ["cloudkill", "contagion"] },
    wildfire: { 7: ["aura of life", "fire shield"], 9: ["flame strike", "mass cure wounds"] },
  },
  paladin: {
    devotion: { 9: ["beacon of hope", "dispel magic"], 13: ["freedom of movement", "guardian of faith"], 17: ["commune", "flame strike"] },
    ancients: { 9: ["plant growth", "protection from energy"], 13: ["ice storm", "stoneskin"], 17: ["commune with nature", "tree stride"] },
    vengeance: { 9: ["haste", "protection from energy"], 13: ["banishment", "dimension door"], 17: ["hold monster", "scrying"] },
    conquest: { 9: ["bestow curse", "fear"], 13: ["dominate beast", "stoneskin"], 17: ["cloudkill", "dominate person"] },
    redemption: { 9: ["counterspell", "hypnotic pattern"], 13: ["Otiluke's resilient sphere", "stoneskin"], 17: ["hold monster", "wall of force"] },
    glory: { 9: ["haste", "protection from energy"], 13: ["compulsion", "freedom of movement"], 17: ["commune", "flame strike"] },
    watchers: { 9: ["counterspell", "nondetection"], 13: ["aura of purity", "banishment"], 17: ["hold monster", "scrying"] },
  },
  ranger: {
    gloomStalker: { 9: ["fear"], 13: ["greater invisibility"], 17: ["seeming"] },
    horizonWalker: { 9: ["haste"], 13: ["banishment"], 17: ["teleportation circle"] },
    monsterSlayer: { 9: ["magic circle"], 13: ["banishment"], 17: ["hold monster"] },
    feyWanderer: { 9: ["dispel magic"], 13: ["dimension door"], 17: ["mislead"] },
    swarmkeeper: { 9: ["gaseous form"], 13: ["arcane eye"], 17: ["insect plague"] },
  },
  sorcerer: {
    aberrant: { 7: ["Evard's black tentacles", "summon aberration"], 9: ["Rary's telepathic bond", "telekinesis"] },
    clockwork: { 7: ["freedom of movement", "summon construct"], 9: ["greater restoration", "wall of force"] },
  },
  warlock: {
    archfey: { 7: ["dominate beast", "greater invisibility"], 9: ["dominate person", "seeming"] },
    fiend: { 7: ["fire shield", "wall of fire"], 9: ["flame strike", "hallow"] },
    greatOldOne: { 7: ["dominate beast", "Evard's black tentacles"], 9: ["dominate person", "telekinesis"] },
    celestial: { 7: ["guardian of faith", "wall of fire"], 9: ["flame strike", "greater restoration"] },
    hexblade: { 7: ["phantasmal killer", "staggering smite"], 9: ["banishing smite", "cone of cold"] },
    fathomless: { 7: ["control water", "summon elemental"], 9: ["Bigby's hand", "cone of cold"] },
    genie: { 7: ["phantasmal killer"], 9: ["creation"] },
    "genie:dao": { 7: ["stone shape"], 9: ["wall of stone"] },
    "genie:djinni": { 7: ["greater invisibility"], 9: ["seeming"] },
    "genie:efreeti": { 7: ["fire shield"], 9: ["flame strike"] },
    "genie:marid": { 7: ["control water"], 9: ["cone of cold"] },
  },
  artificer: {
    alchemist: { 9: ["gaseous form", "mass healing word"], 13: ["blight", "death ward"], 17: ["cloudkill", "raise dead"] },
    armorer: { 9: ["hypnotic pattern", "lightning bolt"], 13: ["fire shield", "greater invisibility"], 17: ["passwall", "wall of force"] },
    artillerist: { 9: ["fireball", "wind wall"], 13: ["ice storm", "wall of fire"], 17: ["cone of cold", "wall of force"] },
    battleSmith: { 9: ["aura of vitality", "conjure barrage"], 13: ["aura of purity", "fire shield"], 17: ["banishing smite", "mass cure wounds"] },
  },
};
