// The Player's Handbook's own words about each race and class (public/lore-2014.json, made by scripts/lore_phb.py):
// a one-line spark, the opening scenes / quote, the sections, the "Creating a …" questions, name lists and subrace write-ups.
// docs/lore-plan.md. Same loading pattern as wikiText.ts.
import { useEffect, useState } from "react";

export interface NamePool {
  label: string;
  male: string[];
  female: string[];
  other: { label: string; names: string[] }[];
  family: string[];
  /** Family name first (dragonborn clan names, Shou surnames). */
  familyFirst: boolean;
}
export type LorePart = string | { sub: string };
export interface LoreSection {
  head: string;
  aside?: boolean;
  parts: LorePart[];
}
export interface Lore {
  id: string;
  name: string;
  book: string;
  page: number;
  spark: string;
  /** Races: the opening quote and who wrote it. */
  quote?: string[];
  by?: string;
  /** Classes: three opening scenes. */
  scenes?: string[];
  intro: string[];
  sections: LoreSection[];
  names?: { intro: string[]; lists: { label: string; names: string }[] };
  namePools?: NamePool[];
  subraces?: { intro: string; page: number; list: { name: string; parts: string[] }[] };
}
export type LoreFile = Record<string, Lore>;

let file: Promise<LoreFile> | null = null;
export function loadLore(): Promise<LoreFile> {
  file ??= fetch(`${import.meta.env.BASE_URL}lore-2014.json`)
    .then((r) => (r.ok ? (r.json() as Promise<LoreFile>) : Promise.reject(new Error(`lore ${r.status}`))))
    .catch((e) => {
      file = null;
      throw e;
    });
  return file;
}

/** The lore once loaded (null before, or if the file can't be loaded: the pages show without it). */
export function useLore(): LoreFile | null {
  const [t, setT] = useState<LoreFile | null>(null);
  useEffect(() => {
    let live = true;
    loadLore().then(
      (x) => live && setT(x),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return t;
}

/** Species ids in the app → the lore's race key. Variant human shares the human text; custom lineage and later books' races have none. */
const RACE_KEY: Record<string, string> = {
  dwarf14: "dwarf",
  elf14: "elf",
  halfling14: "halfling",
  human14: "human",
  humanVariant14: "human",
  dragonborn14: "dragonborn",
  gnome14: "gnome",
  halfElf: "halfElf",
  halfOrc14: "halfOrc",
  tiefling14: "tiefling",
};
/** "<race key>:<lineage id>" → the subrace's name in the lore. */
const SUBRACE_NAME: Record<string, string> = {
  "dwarf:hill": "Hill Dwarf",
  "dwarf:mountain": "Mountain Dwarf",
  "elf:high": "High Elf",
  "elf:wood": "Wood Elf",
  "elf:drow": "Dark Elf (Drow)",
  "halfling:lightfoot": "Lightfoot",
  "halfling:stout": "Stout",
  "gnome:forest": "Forest Gnome",
  "gnome:rock": "Rock Gnome",
};

export const raceKeyOf = (speciesId: string): string | null => RACE_KEY[speciesId] ?? null;
export const loreOfRace = (lore: LoreFile | null, speciesId: string): Lore | null => {
  const k = RACE_KEY[speciesId];
  return (k && lore?.[`race:${k}`]) || null;
};
export const loreOfClass = (lore: LoreFile | null, classId: string): Lore | null => lore?.[`class:${classId}`] ?? null;
export const subraceOf = (lore: Lore | null, speciesId: string, lineageId: string) => {
  const name = SUBRACE_NAME[`${RACE_KEY[speciesId]}:${lineageId}`];
  return name ? (lore?.subraces?.list.find((s) => s.name === name) ?? null) : null;
};

/** Sentences of a paragraph (no regex lookbehind: Safari before 16.4 fails to parse the module). */
export const sentencesOf = (s: string): string[] => (s.match(/[^.!?]*[.!?]+["')]*(?:\s+|$)/g) ?? [s]).map((x) => x.trim()).filter(Boolean);
export const firstSentences = (s: string, n: number): string => sentencesOf(s).slice(0, n).join(" ");

/** Where a bare book credit points: "Player's Handbook, page 46". */
export const bookPage = (l: Lore) => `${l.book === "TCE" ? "Tasha's Cauldron of Everything" : "Player's Handbook"}, page ${l.page}`;

/** The class picture (public/class-art, cut from the book by scripts/classart.py). */
export const classArt = (classId: string) => `${import.meta.env.BASE_URL}class-art/${classId}.jpg`;

/** The class icon (public/class-icons: game-icons.net, CC BY 3.0; white shapes, tinted by CSS). */
export const classIcon = (classId: string) => `${import.meta.env.BASE_URL}class-icons/${classId}.svg`;

/** The one line that says what this class or people is about (the book's own sentence; a leading "…" is dropped and the first letter capitalised). */
export const sparkText = (l: Lore): string => l.spark.replace(/^…\s*/, "").replace(/^./, (c) => c.toUpperCase());

/** The sections to offer as chips: class sections (the last, "Creating a X", becomes "Who are you?") or a race's (no name lists, ethnicity table, or the uncommon-races sidebar). */
export interface Chip {
  head: string;
  /** The section's paragraphs (the Quick Build rules are left out). */
  paras: string[];
}
export function chipsOf(l: Lore | null): Chip[] {
  if (!l) return [];
  const out: Chip[] = [];
  for (const s of l.sections) {
    if (/Names and Ethnicities$|^Uncommon Races$/.test(s.head)) continue;
    const paras: string[] = [];
    for (const p of s.parts) {
      if (typeof p !== "string") {
        if (p.sub === "Quick Build") break;
        continue;
      }
      paras.push(p);
    }
    if (!paras.length) continue;
    out.push({ head: /^Creating an? /.test(s.head) ? "Who are you?" : s.head, paras });
  }
  // The book's opening scenes (classes) or epigraph (races): a story rather than information, so it's the last chip, not the first thing you see.
  const scenes = l.scenes?.length ? l.scenes : l.quote?.length ? [[l.quote[0], l.by].filter(Boolean).join(" — ")] : [];
  if (scenes.length) out.push({ head: "A scene", paras: scenes });
  return out;
}

/** The questions the class chapter asks ("What led you to take up the adventuring life?"), in the book's order. */
export function questionsOf(l: Lore | null): string[] {
  const sec = l?.sections.find((s) => /^Creating an? /.test(s.head));
  if (!sec) return [];
  const out: string[] = [];
  for (const p of sec.parts) {
    if (typeof p !== "string") {
      if (p.sub === "Quick Build") break;
      continue;
    }
    for (const x of sentencesOf(p)) if (x.endsWith("?")) out.push(x);
  }
  return out;
}

/** A thin colour and a small mark for each race (a design choice, not the book's): used for hairlines and the heritage ring, never to recolour a screen. */
export const RACE_LOOK: Record<string, { tint: string; mark: string }> = {
  dwarf: { tint: "#c08a4e", mark: "M4 7h16l-2.5 4H13v3h4v3H7v-3h4v-3H6.5z" },
  elf: { tint: "#7fb9a3", mark: "M15 3a9 9 0 1 0 6 12 7 7 0 0 1-6-12z" },
  halfling: { tint: "#d9a05a", mark: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15.5 12a1 1 0 1 1-.01 0" },
  human: { tint: "#c9b27a", mark: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" },
  dragonborn: { tint: "#4fb3a9", mark: "M4 8a4 4 0 0 0 8 0 M12 8a4 4 0 0 0 8 0 M8 13a4 4 0 0 0 8 0 M4 18a4 4 0 0 0 8 0 M12 18a4 4 0 0 0 8 0" },
  gnome: { tint: "#5db5bb", mark: "M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M4.9 19.1L7 17 M17 7l2.1-2.1" },
  halfElf: { tint: "#a99ad8", mark: "M4 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0 M10 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0" },
  halfOrc: { tint: "#93a66a", mark: "M6 5c-1 8 2 13 6 15 M18 5c1 8-2 13-6 15 M4 5h16" },
  tiefling: { tint: "#c76aa3", mark: "M6 4c-3 3-2 8 2 9 M18 4c3 3 2 8-2 9 M8 13c0 4 8 4 8 0" },
};

// ---- name suggestions (Details step) --------------------------------------------------------------------------

export interface SuggestPool {
  /** What the player picks between: "Calishite", "Elf", "Half-Orc"… */
  label: string;
  pool: NamePool;
}
/** The pools to draw from: a half-elf may use elven or human names, a half-orc orc or human names (the book says so); humans have one pool per ethnicity. */
export function poolsFor(lore: LoreFile | null, key: string | null): SuggestPool[] {
  if (!lore || !key) return [];
  const own = (k: string) => (lore[`race:${k}`]?.namePools ?? []).map((pool) => ({ label: pool.label, pool }));
  if (key === "halfElf") return [...own("elf"), ...own("human")];
  if (key === "halfOrc") return [...own("halfOrc"), ...own("human")];
  return own(key);
}

export type NameKind = "male" | "female" | "any" | string;
/** A few names from a pool: given names of the chosen kind, with a family name where the people have one ("Thorin Ironfist"; dragonborn and Shou put it first). */
export function suggestNames(p: NamePool, kind: NameKind, n = 6, rnd: () => number = Math.random): string[] {
  const given =
    kind === "male" ? p.male : kind === "female" ? p.female : kind === "any" ? [...p.male, ...p.female] : (p.other.find((o) => o.label === kind)?.names ?? []);
  const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
  const out = new Set<string>();
  for (let i = 0; i < 60 && out.size < Math.min(n, given.length); i++) {
    const g = pick(given);
    if (!g) break;
    const f = p.family.length && !p.other.some((o) => o.label === kind) ? pick(p.family) : "";
    out.add(!f ? g : p.familyFirst ? `${f} ${g}` : `${g} ${f}`);
  }
  return [...out];
}
