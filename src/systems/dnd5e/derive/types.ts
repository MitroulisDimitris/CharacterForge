// Types and small helpers the sheet calculation (derive.ts and its parts) shares with the rest of the app.
import { profBonus, signed, type Ability } from "../data/core";
import type { FeatId } from "../data/feats";
import type { Spell } from "../data/spells";
import type { ExtraDamage } from "../magicItems";
import type { FeatChoices } from "../character";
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
