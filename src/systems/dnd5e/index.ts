// D&D 5th edition plugins: one engine, two rule sets (2024 and 2014).
import type { GameSystem, TableCard } from "../types";
import { resources5e } from "./resources";
import { diffDerived } from "./preview";
import { blankCharacter, bonusFeatCount, defaultCharacter, freshCharacter2014, normalizeCharacter, type Character } from "./character";
import { RULES, classOf } from "./rules";
import { CREATION_STEPS_2014 } from "./creation";
import { castersOf, deriveCharacter, type Derived } from "./derive";
import { progression5e } from "./progression";
import { isMulticlass } from "./multiclass";
import { MAX_LEVEL } from "./data/sorcerer";
import { TABLE_MAX_LEVEL } from "./data2014/tables";
import { AbilitiesTab } from "./components/AbilitiesTab";
import { BackgroundTab } from "./components/BackgroundTab";
import { ClassTab } from "./components/ClassTab";
import { DetailsTab } from "./components/DetailsTab";
import { EquipmentTab } from "./components/EquipmentTab";
import { SkillsTab } from "./components/SkillsTab";
import { SpeciesTab } from "./components/SpeciesTab";
import { SpellsTab } from "./components/SpellsTab";
import { SheetNumbers, Summary } from "./components/Summary";
import { TableRolls } from "./components/TableRolls";
import { lazyNamed } from "../../lazy";

// The tree (WebGL, GSAP) loads when the tab is opened (src/lazy.tsx).
const ProgressionTab = lazyNamed(() => import("./components/ProgressionTab"), "ProgressionTab");
import { ActionsTab } from "./components/ActionsTab";

// Spells right after Sheet: what players open most in a game (feedback 2026-11-23, phone).
const tabs = (speciesWord: string) => [
  { id: "spells", label: "Spells", Component: SpellsTab },
  { id: "class", label: "Class", Component: ClassTab },
  { id: "species", label: speciesWord, Component: SpeciesTab },
  { id: "background", label: "Background", Component: BackgroundTab },
  { id: "abilities", label: "Abilities", Component: AbilitiesTab },
  { id: "skills", label: "Skills & Languages", Component: SkillsTab },
  { id: "equipment", label: "Equipment", Component: EquipmentTab },
  { id: "details", label: "Details", Component: DetailsTab },
];

const CREDITS_2024 =
  "Includes material from the System Reference Document 5.2 by Wizards of the Coast LLC (CC-BY-4.0).";
const CREDITS_2014 =
  "Includes material from the System Reference Document 5.1 by Wizards of the Coast LLC (CC-BY-4.0).";

const tableCard5e = (_c: Character, d: Derived): TableCard => ({
  darkvision: d.darkvision,
  hpInfo: d.breakdowns.hp,
  ac: d.ac,
  hpMax: d.hpMax,
  speed: d.speed,
  initiative: d.initiative,
  passivePerception: d.passivePerception,
  passiveInsight: d.passiveInsight,
  passiveInvestigation: d.passiveInvestigation,
  spellDc: castersOf(d)[0]?.k.spellDc,
  resistances: d.resistances,
  immunities: d.immunities,
  // multiclassing: dice of several sizes ("5d10 + 5d8"); the short rest rolls the biggest, all of them count
  hitDie: d.hitDiceBySize[0]?.die,
  hitDiceTotal: d.hitDiceBySize.reduce((n, h) => n + h.count, 0) || undefined,
  hitDiceBySize: d.hitDiceBySize.length > 1 ? d.hitDiceBySize.map((h) => ({ die: h.die, count: h.count })) : undefined,
  conMod: d.mods.CON,
  conSave: d.saves.find((x) => x.ability === "CON")?.bonus,
});

export const dnd2024: GameSystem<Character, Derived> = {
  id: "dnd2024",
  name: "D&D 5e — 2024 rules",
  short: "D&D 2024",
  tagline: "The current Player's Handbook (2024). Backgrounds give ability increases and an origin feat.",
  books: [
    { id: "PHB24", name: "Player's Handbook (2024)", abbr: "PHB'24", core: true },
    { id: "PHB14", name: "Legacy options from the Player's Handbook (2014)", abbr: "PHB'14", note: "e.g. the Half-Elf and the 2014 Criminal / Spy background" },
    { id: "XGE", name: "Xanathar's Guide to Everything", abbr: "XGE", note: "Extra spells such as Melf's Minute Meteors" },
  ],
  maxLevel: MAX_LEVEL,
  templates: [
    { id: "parry", name: "Parry Hotter (level 5)", description: "Half-Elf Draconic Sorcerer, the corrected level 5 sheet.", books: ["PHB24", "PHB14", "XGE"], make: defaultCharacter },
    { id: "blank", name: "Blank Sorcerer", description: "Level 1 with nothing chosen yet.", books: ["PHB24"], make: () => blankCharacter("2024") },
  ],
  normalize: (raw) => normalizeCharacter(raw, "2024"),
  derive: (c, books) => deriveCharacter({ ...c, edition: "2024" }, books),
  tabs: tabs("Species"),
  Summary,
  SheetNumbers,
  TableRolls,
  Progress: ProgressionTab,
  progression: progression5e,
  resources: resources5e,
  tableCard: tableCard5e,
  bonusFeats: bonusFeatCount,
  concentrationSpells: (_c, d) => [...new Set(d.spellRows.filter((r) => r.spell?.concentration).map((r) => r.name))].sort(),
  describeChange: (a, b) => diffDerived(a, b),
  buildPdf: async (c, d) => (await import("./pdf")).buildPdf(c, d, CREDITS_2024),
  credits: CREDITS_2024,
};

export const dnd2014: GameSystem<Character, Derived> = {
  id: "dnd2014",
  name: "D&D 5e — 2014 rules",
  short: "D&D 2014",
  tagline: "The original 5th edition Player's Handbook, with Xanathar's and Tasha's. All 12 classes plus the Artificer, built step by step from level 1.",
  books: [
    { id: "PHB14", name: "Player's Handbook (2014)", abbr: "PHB", core: true },
    { id: "XGE", name: "Xanathar's Guide to Everything", abbr: "XGE", note: "More subclasses (e.g. Forge and Grave domains, Celestial and Hexblade patrons, Divine Soul), racial feats, many spells" },
    { id: "TCE", name: "Tasha's Cauldron of Everything", abbr: "TCE", note: "The Artificer, more subclasses, optional class features, custom origin and Custom Lineage, new feats and spells" },
  ],
  maxLevel: TABLE_MAX_LEVEL,
  maxLevelFor: (c) => classOf(RULES["2014"], c.cls).maxLevel,
  templates: [],
  creation: { fresh: freshCharacter2014, steps: CREATION_STEPS_2014 },
  normalize: (raw) => {
    const c = normalizeCharacter(raw, "2014");
    const cls = classOf(RULES["2014"], c.cls);
    const level = Math.min(c.level, cls.maxLevel);
    // A file without a subclass (or with another class's) would keep the sample character's ("draconic"): use the
    // class's first subclass once the class has one at this level, else none yet.
    const given = raw && typeof raw === "object" ? (raw as Partial<Character>).subclass : undefined;
    const fits = typeof given === "string" && (given === "" || cls.subclasses.some((s) => s.id === given));
    if (fits) return { ...c, level };
    const subclass = level >= cls.subclassLevel ? cls.subclasses[0]?.id ?? "" : "";
    return { ...c, level, subclass, subclassOption: subclass === c.subclass ? c.subclassOption : "" };
  },
  derive: (c, books) => deriveCharacter({ ...c, edition: "2014" }, books),
  // Actions right after Sheet (user, 2026-12-08): what you can do on your turn.
  tabs: [{ id: "actions", label: "Actions", Component: ActionsTab, afterSheet: true }, ...tabs("Race")],
  Summary,
  SheetNumbers,
  TableRolls,
  Progress: ProgressionTab,
  progression: progression5e,
  resources: resources5e,
  tableCard: tableCard5e,
  bonusFeats: bonusFeatCount,
  isMulticlass: (c) => c.edition === "2014" && isMulticlass(c),
  concentrationSpells: (_c, d) => [...new Set(d.spellRows.filter((r) => r.spell?.concentration).map((r) => r.name))].sort(),
  describeChange: (a, b) => diffDerived(a, b),
  buildPdf: async (c, d) => (await import("./pdf")).buildPdf(c, d, CREDITS_2014),
  credits: CREDITS_2014,
};
