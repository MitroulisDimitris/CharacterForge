// What every part of the sheet calculation shares (derive.ts builds it once and hands it to each part).
//
// Two kinds of level, kept apart for multiclassing (docs/multiclassing.md):
// - the CHARACTER level (`x.level`): proficiency bonus, cantrip damage, hit points from race and feats, race spells
//   and traits, hit dice in total;
// - a CLASS level (`k.level` of a ClassView): that class's features, spell slots and limits, subclass, ASIs,
//   Metamagic, invocations, Martial Arts die...
// Today a character has one class, so both are the same number; a multiclass character will get one ClassView per class.
import type { Background } from "../data/backgrounds";
import type { ClassDef } from "../data/classes";
import type { Lineage, Species } from "../data/species";
import type { Subclass, SubclassOption } from "../data/sorcerer";
import type { Warning } from "../../types";
import type { Character } from "../character";
import { classOf, type EditionRules } from "../rules";

export const ORD = ["0th", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];

export const BOOK_NAMES: Record<string, string> = {
  PHB24: "the Player's Handbook (2024)",
  PHB14: "the Player's Handbook (2014)",
  XGE: "Xanathar's Guide to Everything",
  TCE: "Tasha's Cauldron of Everything",
};

/** The character as a whole. */
export interface Ctx {
  c: Character;
  R: EditionRules;
  books: string[];
  is2014: boolean;
  /** Character level. */
  level: number;
  pb: number;
  species: Species;
  lineage?: Lineage;
  bg: Background;
  /** Exhaustion level from the player's tracker (0 = none). */
  exhaustion: number;
  /** Every check, in the order the sheet lists them (each part adds its own). */
  warnings: Warning[];
  /** Adds an error when something comes from a book this character doesn't allow. */
  bookWarn: (what: string, book: string | undefined, tab: string, section?: string) => void;
}

/** One of the character's classes, at its own class level. */
export interface ClassView {
  def: ClassDef;
  /** Class level. */
  level: number;
  subclass?: Subclass;
  /** The subclass counts from the class level that grants it. */
  active: boolean;
  option?: SubclassOption;
}

/**
 * The character's classes. One today (the `cls` field, at the character level); multiclassing will add one view per
 * class from `classOrder`, each at its own class level and with its own picks (`multi`).
 */
export function classViews(c: Character, R: EditionRules): ClassView[] {
  const def = classOf(R, c.cls);
  const subclass = def.subclasses.find((s) => s.id === c.subclass) ?? (c.subclass === "" && c.edition === "2014" ? undefined : def.subclasses[0]);
  const active = !!subclass && c.level >= def.subclassLevel;
  return [{ def, level: c.level, subclass, active, option: subclass?.options?.find((o) => o.id === c.subclassOption) }];
}

/** A class's own picks that several parts of the sheet read (fighting styles, Tasha's ranger, invocations). */
export function classPicks(x: Ctx, k: ClassView) {
  const { c, books } = x;
  const CL = k.def;
  const level = k.level;
  const styleActive = !!CL.fightingStyle && level >= CL.fightingStyle.level;
  const style = styleActive ? c.fightingStyle : "";
  return {
    styleActive,
    style,
    // Champion 10th: a second style
    style2: styleActive && k.active && k.subclass!.id === "champion" && level >= 10 ? c.fightingStyle2 : "",
    /** Tasha's ranger options (Deft Explorer / Favored Foe in place of Natural Explorer / Favored Enemy). */
    deftExplorer: CL.id === "ranger" && c.rangerTasha && books.includes("TCE"),
    hasInvocation: (id: string) => !!CL.invocations && level >= 2 && c.invocations.includes(id),
  };
}
export type ClassPicks = ReturnType<typeof classPicks>;
