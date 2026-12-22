// The contract every game system plugin implements. The app shell (library,
// wizard, editor, storage, export) only talks to systems through this.
import type { FC } from "react";

import type { PlayState } from "../play";

export type SystemId = "dnd2024" | "dnd2014" | "dnd35" | "pf2e";

export interface Book {
  id: string;
  name: string;
  abbr: string;
  /** Core books are always on. */
  core?: boolean;
  note?: string;
}

export interface Warning {
  level: "error" | "warn" | "info";
  text: string;
  /** Tab id to jump to. */
  tab?: string;
  /** The section on that tab that fixes it (a card's `todo` id). */
  section?: string;
  /** Over a limit: how the limit is reached, for the (i) on the to-do. */
  info?: Breakdown;
}

/** Fields every system's character has, so the shell can show and edit them. */
export interface BaseCharacter {
  name: string;
  playerName: string;
  level: number;
  /** Resources used since the last rest, by pool id (see resources.ts). */
  spent?: Record<string, number>;
  /** Small square picture (JPEG data URL, src/portrait.ts) shown in the crest. */
  portrait?: string;
  /** The player's own in-play tracker (HP, conditions, death saves, Hit Dice); private, never sent to sessions. */
  play?: PlayState;
}

/** One line of "what changes" (a preview, or what a pick just did). */
export interface ChangeLine {
  label: string;
  from?: string;
  to?: string;
  /** up = better, down = worse, info = neutral / something to sort out. */
  tone: "up" | "down" | "info";
}

/** Something used up in play that a rest gives back (spell slots, sorcery points, ki…). */
export interface ResourcePool {
  id: string;
  label: string;
  max: number;
  /** Which rest refills it. */
  refresh: "short" | "long";
  kind: "slot" | "points" | "feature";
  /** How the maximum is reached, for the (i) beside the pool's name. */
  info?: Breakdown;
}

export interface DerivedBase {
  warnings: Warning[];
  /** e.g. "Half-Elf · Sorcerer (Draconic Sorcery)" */
  identity: string;
}

export interface TabProps<C, D> {
  c: C;
  d: D;
  set: (patch: Partial<C>) => void;
  /** Book ids allowed for this character (fixed at creation). */
  books: string[];
}

/** The Progression tab (the class as a tree), with what the shell hands it around level-ups. */
export interface ProgressProps<C, D> extends TabProps<C, D> {
  /** A level-up just happened: tell its story (`n` changes each time). */
  celebrate?: { level: number; n: number } | null;
  /** The story is told. */
  onCelebrated?: () => void;
  /** Open the level-up dialog. */
  onLevelUp?: () => void;
  /** The hero sidebar already shows the Level up button (wide screens). */
  sidebarLevelUp?: boolean;
  /** Open another tab. */
  onTab?: (tab: string) => void;
}

export interface Template<C> {
  id: string;
  name: string;
  description: string;
  /** Books this template needs; the wizard pre-ticks them. */
  books: string[];
  make(): C;
}

/** A headline number compared before/after a level change. */
export interface StatLine {
  label: string;
  value: string | number;
}

/** Something you get automatically at a level (shown, nothing to choose). */
export interface Gain {
  name: string;
  text: string;
  /** Short plain-words tip for players learning the rules. */
  tip?: string;
}

/** A choice a level unlocks. Ids are stable ("5:cantrips") so skipped ones can be resurfaced later. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Unlock<D = any> {
  id: string;
  level: number;
  title: string;
  /** What this is, in plain words. */
  detail: string;
  /** Tab whose controls make the choice. */
  tab: string;
  /** The section on that tab (a card's `todo` id). */
  section?: string;
  /** Lets the app tell when the choice has been made; without it the player marks it done. */
  isDone?: (d: D) => boolean;
  /** Nice-to-know, not required (e.g. "you may swap a spell"). */
  optional?: boolean;
  /** Hit points: what the step says when the player's setting is to roll them (then it's a choice, not a note). */
  whenRolling?: string;
  /** A patch to the character when the player presses Done on this step (e.g. keep the pick the card shows). */
  onDone?: (c: any) => object;
}

export interface Progression<C, D> {
  /** Headline numbers to compare across a level change. */
  snapshot(d: D): StatLine[];
  /** Automatic gains at exactly `level` (d is derived at that level). */
  gainsAt(c: C, d: D, level: number): Gain[];
  /** Choices granted at exactly `level` (d is derived at that level). */
  unlocksAt(c: C, d: D, level: number): Unlock<D>[];
  /** Lower the level and drop choices that no longer fit; lists what was removed. */
  demote(c: C, level: number, books: string[]): { c: C; removed: string[] };
  /** Multiclassing: the classes the next levels may go to (the current ones first; `allowNew` = other classes too).
   *  null = this rule set has one class per character. */
  classChoices?(c: C, d: D, books: string[], allowNew: boolean): ClassChoice[] | null;
  /** The character raised to `level`, every new level in class `choice` (without: just the level). */
  promote?(c: C, level: number, choice?: string): C;
  /** Lower the level but keep every choice (without: just the level). */
  keepChoices?(c: C, level: number): C;
}

/** A class the next level can go to (level up, multiclassing). */
export interface ClassChoice {
  id: string;
  name: string;
  /** The level in it now (0 = a new class). */
  level: number;
  /** The class the last level went to: picked to start with. */
  isDefault: boolean;
  /** Why it can't be taken ("Needs Wisdom 13"). */
  blocked?: string;
}

/** One step of a guided, from-scratch character creation. */
export interface CreationStep<C, D> {
  id: string;
  title: string;
  /** Plain-words explanation shown above the step. */
  intro: (c: C, d: D) => string;
  Component: FC<TabProps<C, D>>;
  /** Warning tabs this step covers (its open warnings are listed under it). */
  tabs: string[];
  /** If set, the step can't be skipped until this returns null. */
  blocker?: (c: C, d: D) => string | null;
  /** Changes made when the player presses Next (e.g. the picked starting kit goes in). */
  onNext?: (c: C, d: D) => Partial<C> | null;
}

/** What the host needs at the table (REQUIREMENTS §3.3), the same shape for every rule set. */
/** One part of a number on the sheet: what it is and how much it adds (the (i) cards). */
export interface BreakdownLine {
  label: string;
  /** A signed amount that goes into the total. */
  value: number;
  /** Where it comes from, smaller. */
  note?: string;
}
/** How a number on the sheet is reached: each part with where it comes from, and the total. */
export interface Breakdown {
  title: string;
  /** One sentence above the lines (why the card is shown). */
  lead?: string;
  lines: BreakdownLine[];
  /** The total as shown on the sheet ("16", "+3", "30 ft"). */
  total: string;
  /** Rules worth knowing about this number. */
  notes: string[];
  /** Every line is a signed amount, the first too ("+3 Strength modifier"). Default: the first line is the base. */
  signed?: boolean;
  /** More sections under the first (an attack's damage under its to-hit). */
  more?: Breakdown[];
}

export interface TableCard {
  /** How the hit point maximum is reached, for the (i) on the hit points. */
  hpInfo?: Breakdown;
  ac: number;
  hpMax: number;
  speed: number;
  initiative: number;
  passivePerception: number;
  passiveInsight?: number;
  /** Darkvision in feet (0: none), for sight on the session board. */
  darkvision?: number;
  passiveInvestigation?: number;
  spellDc?: number;
  /** Damage types the character resists (e.g. "Fire"), for the host's damage box. */
  resistances?: string[];
  immunities?: string[];
  /** Hit dice (5e): the die, how many the character has, and the CON modifier each one adds. */
  hitDie?: number;
  hitDiceTotal?: number;
  /** Multiclassing: every die size and how many (biggest first); missing = all are `hitDie`. */
  hitDiceBySize?: { die: number; count: number }[];
  conMod?: number;
  /** Constitution saving throw bonus (concentration checks). */
  conSave?: number;
}

export interface GameSystem<C extends BaseCharacter = BaseCharacter, D extends DerivedBase = DerivedBase> {
  progression: Progression<C, D>;
  id: SystemId;
  name: string;
  short: string;
  tagline: string;
  books: Book[];
  maxLevel: number;
  /** Highest level for this particular character (e.g. a class without level-up support yet). */
  maxLevelFor?: (c: C) => number;
  /** Bonus feats the DM gives (user, 2026-12-04): the character's slots and how many have a feat picked. Systems without feats leave it out. */
  bonusFeats?: (c: C) => { slots: number; chosen: number };
  /** The character has two or more classes (multiclassing; sessions can forbid it). Systems without it leave it out. */
  isMulticlass?: (c: C) => boolean;
  /** Starting points offered by the wizard (empty when the system uses guided creation). */
  templates: Template<C>[];
  /** Guided creation from scratch, replacing templates in the wizard. */
  creation?: { fresh: () => C; steps: CreationStep<C, D>[] };
  normalize(raw: unknown): C;
  derive(c: C, books: string[]): D;
  /** `afterSheet`: shown right after Sheet, before Progression (the Actions tab). */
  tabs: { id: string; label: string; Component: FC<TabProps<C, D>>; afterSheet?: boolean }[];
  /** The Progression tab, shown right after Sheet; a level-up plays its story there. */
  Progress?: FC<ProgressProps<C, D>>;
  /** `inSheet`: on the Sheet tab, where HP, slots and other pools have their own trackers. */
  Summary: FC<{ c: C; d: D; inSheet?: boolean }>;
  /** The key numbers (AC, speed, initiative...) at the top of the Sheet tab; when set, `Summary`
   *  leaves them out there. */
  SheetNumbers?: FC<{ c: C; d: D; set?: (patch: Partial<C>) => void }>;
  /** Dice at the table: everything the character can roll, in groups, on a player's session page. */
  TableRolls?: FC<{ c: C; d: D }>;
  /** Pools to track in play (shown as tappable pips with Short/Long rest buttons). */
  resources?: (c: C, d: D) => ResourcePool[];
  /** Spells the character can concentrate on (the In play panel's picker). */
  concentrationSpells?: (c: C, d: D) => string[];
  /** Short card for the host's party view. */
  tableCard?: (c: C, d: D) => TableCard;
  /** What changed between two derived states (shown as a short note after each pick). */
  describeChange?: (before: D, after: D) => ChangeLine[];
  buildPdf(c: C, d: D, books: string[]): Promise<Uint8Array>;
  /** Licensing/credits line shown in the app and on the PDF. */
  credits: string;
  /** Notes about data confidence, shown in the wizard. */
  dataNote?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySystem = GameSystem<any, any>;

export const bookName = (system: AnySystem, id: string) => system.books.find((b) => b.id === id)?.name ?? id;
export const bookAbbr = (system: AnySystem, id: string) => system.books.find((b) => b.id === id)?.abbr ?? id;
