// Types and small helpers the sheet calculation (derive.ts and its parts) shares with the rest of the app.
import { profBonus, signed, type Ability } from "../data/core";
import type { FeatId } from "../data/feats";
import type { Spell } from "../data/spells";
import type { ExtraDamage } from "../magicItems";
import type { AsiPick, FeatChoices } from "../character";
import type { Breakdown } from "../../types";
export type { Breakdown, BreakdownLine, Warning } from "../../types";

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_BUY_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUY_BUDGET = 27;

export const MI_ABILITY: Record<string, Ability> = { Bard: "CHA", Cleric: "WIS", Druid: "WIS", Sorcerer: "CHA", Warlock: "CHA", Wizard: "INT" };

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
  /** Multiclassing: the added class this spell belongs to (missing = the first class, or not a class spell). */
  cls?: string;
}

/** "+2 at levels 1–4 · +3 at levels 5–8 …" from the rule itself (profBonus), for the proficiency bonus card. */
export function pbRanges(): string[] {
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

/** Bard spells from any class: Magical Secrets (2 at 10th, 4 at 14th, 6 at 18th, part of Spells Known) and the College of Lore's Additional
 *  Magical Secrets (2 at 6th, on top). PHB p54-55. */
export const secretsAt = (cls: string, subclass: string, level: number) => ({
  fromClass: cls === "bard" ? (level >= 18 ? 6 : level >= 14 ? 4 : level >= 10 ? 2 : 0) : 0,
  fromLore: cls === "bard" && subclass === "lore" && level >= 6 ? 2 : 0,
});

/** Mystic Arcanum (PHB p108): a warlock's 6th-, 7th-, 8th- and 9th-level spells, from warlock 11, 13, 15 and 17.
 *  `Character.arcanum[i]` holds the one of spell level 6 + i. */
export const ARCANUM_LEVELS = [11, 13, 15, 17];
export const arcanaAt = (cls: string, level: number) => (cls === "warlock" ? ARCANUM_LEVELS.filter((l) => level >= l).length : 0);
/** Wizard 18: Spell Mastery (a 1st- and a 2nd-level spell). Wizard 20: Signature Spells (two 3rd-level ones). PHB p115. */
export const masteryAt = (cls: string, level: number) => cls === "wizard" && level >= 18;
export const signatureAt = (cls: string, level: number) => cls === "wizard" && level >= 20;
/** Favored enemies of a PHB ranger: 1, 2 from 6th, 3 from 14th. */
export const enemiesAt = (level: number) => (level >= 14 ? 3 : level >= 6 ? 2 : 1);

/** Where an ASI level's card is on the Abilities tab (4th keeps the old "feat" id). */
export const asiSection = (level: number, cls?: string) => `${cls ? `${cls}-` : ""}${level === 4 ? "feat" : `feat-${level}`}`;
/** Where an added class's cards live: its own section ids, so two classes never share one (multiclassing). */
export const classSection = (k: { first: boolean; def: { id: string } }, section: string) => (k.first ? section : `${k.def.id}-${section}`);

export interface FeatEntry {
  id: FeatId;
  from: string;
  choices: FeatChoices;
  plusOne: Ability;
  /** Taken at an Ability Score Improvement (4th, 8th…): that level. */
  asiLevel?: number;
  /** A bonus feat from the DM: its slot. */
  bonus?: number;
  /** Multiclassing: an added class's Ability Score Improvement (its class id; its ASI levels are its class levels). */
  cls?: string;
  /** That class's pick (an added class's ASIs live in its slice, not on the character). */
  pick?: AsiPick;
}
