// Lookup data (REQUIREMENTS §4.4): the SRD 5.1 monsters and spells, saved in the app
// (public/srd-monsters.json, public/srd-spells.json; made from Open5e by scripts/fetchSrd.ts),
// loaded once and kept in memory; favorites and recently viewed in this browser.
// The spell list adds the 2014 book spells the SRD leaves out (Chromatic Orb, Hex, Toll the Dead…)
// from the characters' own spell data (user, 2026-11-22).
import { RULES } from "./systems/dnd5e/rules";
import type { Spell as BookSpell } from "./systems/dnd5e/data/spells";
// 6th- to 9th-level book spells the SRD lacks: Wiki only (characters stop at level 10).
import { SPELLS_69, TCE_LISTS_69 } from "./systems/dnd5e/data2014/spells69";
import { bookRef, loadSpellTexts, plainText, type FullSpellText, type SpellPart, type SpellTexts } from "./spellText";
import { searchList } from "./search";

export interface Named {
  name: string;
  desc: string;
}

export interface Monster {
  slug: string;
  name: string;
  size: string;
  type: string;
  subtype: string;
  alignment: string;
  armor_class: number;
  armor_desc: string | null;
  hit_points: number;
  hit_dice: string;
  speed: Record<string, number | boolean>;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  strength_save: number | null;
  dexterity_save: number | null;
  constitution_save: number | null;
  intelligence_save: number | null;
  wisdom_save: number | null;
  charisma_save: number | null;
  skills: Record<string, number>;
  damage_vulnerabilities: string;
  damage_resistances: string;
  damage_immunities: string;
  condition_immunities: string;
  senses: string;
  languages: string;
  challenge_rating: string;
  cr: number;
  actions: Named[] | null;
  bonus_actions: Named[] | null;
  reactions: Named[] | null;
  legendary_desc: string;
  legendary_actions: Named[] | null;
  special_abilities: Named[] | null;
  environments: string[];
  /** The rest of a challenge line the book gives ("for a red, orange, or yellow faerie dragon; 2 (450 XP) for a green…"). */
  challenge_note?: string;
  /** Monster Manual monsters the SRD leaves out (public/mm-monsters.json): "MM". */
  book?: "MM";
}

export interface Spell {
  slug: string;
  name: string;
  desc: string;
  higher_level: string;
  range: string;
  components: string;
  material: string;
  duration: string;
  requires_concentration: boolean;
  can_be_cast_as_ritual: boolean;
  casting_time: string;
  level: string;
  level_int: number;
  school: string;
  dnd_class: string;
  /** Spells from the characters' data (not in the SRD): the book it's from ("…, page 157"). */
  book?: string;
  /** Their full book text, with tables and stat blocks (src/spellText.ts). */
  parts?: SpellPart[];
}

const files = new Map<string, Promise<unknown>>();
/** One of the saved SRD files, loaded once. */
function load<T>(name: string): Promise<T> {
  let p = files.get(name);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}${name}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Couldn't load the ${name.includes("monster") ? "monster" : "spell"} list (${r.status}). Try again in a moment.`))))
      .catch((e) => {
        files.delete(name);
        throw e;
      });
    files.set(name, p);
  }
  return p as Promise<T>;
}
// The SRD monsters plus the rest of the Monster Manual (public/mm-monsters.json, scripts/mmparse.py: read off the
// book's pages and checked), in one list sorted by name.
let monstersAll: Promise<Monster[]> | null = null;
const monstersFile = () =>
  (monstersAll ??= Promise.all([load<Monster[]>("srd-monsters.json"), load<Monster[]>("mm-monsters.json")]).then(
    ([srd, mm]) => [...srd, ...mm].sort((a, b) => a.name.localeCompare(b.name)),
    (e) => {
      monstersAll = null;
      throw e;
    },
  ));
const BOOK_NAMES: Record<string, string> = { PHB14: "Player's Handbook", PHB: "Player's Handbook", XGE: "Xanathar's Guide to Everything", TCE: "Tasha's Cauldron of Everything" };
const CAST: Record<string, string> = { "1A": "1 action", "1BA": "1 bonus action", "1R": "1 reaction", "1m": "1 minute", "10m": "10 minutes" };
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
export const spellSlug = (name: string) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A spell from the characters' 2014 data, in the Lookup's shape. */
export function bookSpell(a: BookSpell, slug = spellSlug(a.name), full?: FullSpellText): Spell {
  const classes = [...new Set([...(a.lists ?? []).map((l) => l.split("@")[0]), ...(a.sorcerer ? ["sorcerer"] : [])])].map((c) => c.charAt(0).toUpperCase() + c.slice(1)).sort();
  return {
    slug,
    name: a.name,
    desc: full ? plainText(full) : a.desc,
    higher_level: full?.higher ?? "",
    parts: full?.text,
    range: a.range,
    components: a.components.replace(/,/g, ", "),
    material: a.material ?? "",
    duration: a.duration,
    requires_concentration: !!a.concentration,
    can_be_cast_as_ritual: !!a.ritual,
    casting_time: CAST[a.time] ?? a.time,
    level: a.level === 0 ? "Cantrip" : `${ordinal(a.level)}-level`,
    level_int: a.level,
    school: a.school,
    dnd_class: classes.join(", "),
    book: full ? bookRef(full) : (BOOK_NAMES[a.book] ?? a.book),
  };
}

/** Book names the SRD files without the wizard's name ("Evard's Black Tentacles" is the SRD's "Black Tentacles"). */
const SRD_NAME: Record<string, string> = {
  "Mordenkainen's Private Sanctum": "Private Sanctum",
  "Mordenkainen's Faithful Hound": "Faithful Hound",
  "Mordenkainen's Magnificent Mansion": "Magnificent Mansion",
  "Mordenkainen's Sword": "Arcane Sword",
  "Tasha's Hideous Laughter": "Hideous Laughter",
  "Melf's Acid Arrow": "Acid Arrow",
  "Bigby's Hand": "Arcane Hand",
  "Evard's Black Tentacles": "Black Tentacles",
  "Tenser's Floating Disk": "Floating Disk",
  "Otiluke's Freezing Sphere": "Freezing Sphere",
  "Otiluke's Resilient Sphere": "Resilient Sphere",
  "Otto's Irresistible Dance": "Irresistible Dance",
  "Leomund's Secret Chest": "Secret Chest",
  "Leomund's Tiny Hut": "Tiny Hut",
  "Drawmij's Instant Summons": "Instant Summons",
  "Nystul's Magic Aura": "Arcanist's Magic Aura",
  "Rary's Telepathic Bond": "Telepathic Bond",
};

/** The SRD spells plus the 2014 book spells it leaves out. */
export function withBookSpells(srdFile: Spell[], book: BookSpell[], texts: SpellTexts = {}): Spell[] {
  // An SRD spell with a wizard's name in the book shows under the book's name (its slug, the address, stays).
  const bookName = Object.fromEntries(Object.entries(SRD_NAME).map(([b, n]) => [n, b]));
  // The book's own text (public/spell-text-2014.json) where there is one: the SRD file rewords a few spells.
  const srd = srdFile.map((s) => {
    const name = bookName[s.name] ?? s.name;
    const full = texts[name];
    // Tasha's expanded lists add some of the SRD's 6th-9th-level spells to more classes (Sunbeam for clerics).
    const more = (TCE_LISTS_69[name] ?? []).map((c) => c.charAt(0).toUpperCase() + c.slice(1));
    const dnd_class = more.length ? [...new Set([...s.dnd_class.split(",").map((c) => c.trim()).filter(Boolean), ...more])].sort().join(", ") : s.dnd_class;
    return full ? { ...s, name, dnd_class, desc: plainText(full), higher_level: full.higher, parts: full.text, book: bookRef(full) } : { ...s, name, dnd_class };
  });
  const names = new Set(srd.map((s) => s.name.toLowerCase()));
  const slugs = new Set(srd.map((s) => s.slug));
  const extra = book
    .filter((a) => !names.has(a.name.toLowerCase()))
    .map((a) => {
      const slug = spellSlug(a.name);
      return bookSpell(a, slugs.has(slug) ? `${slug}-book` : slug, texts[a.name]);
    });
  return [...srd, ...extra];
}

let spellsAll: Promise<Spell[]> | null = null;
const spellsFile = () =>
  (spellsAll ??= Promise.all([
    load<Spell[]>("srd-spells.json"),
    loadSpellTexts().catch(() => ({}) as SpellTexts),
    load<Record<string, number>>("spell-pages-2014.json").catch(() => ({}) as Record<string, number>),
  ]).then(
    // Every SRD spell is in the 2014 Player's Handbook (pages: scripts/spellpages.py).
    ([srd, texts, pages]) => withBookSpells(srd.map((x) => (pages[x.name] ? { ...x, book: `Player's Handbook, page ${pages[x.name]}` } : x)), [...RULES["2014"].spells, ...SPELLS_69], texts),
    (e) => {
      spellsAll = null;
      throw e;
    },
  ));
export async function searchMonsters(q: string): Promise<Monster[]> {
  return searchList(await monstersFile(), q, (m) => m.name).slice(0, 40);
}
export async function searchSpells(q: string): Promise<Spell[]> {
  return searchList(await spellsFile(), q, (s) => s.name).slice(0, 30);
}
export async function getMonster(slug: string): Promise<Monster> {
  const m = (await monstersFile()).find((x) => x.slug === slug);
  if (!m) throw new Error("That monster isn't in the list.");
  return m;
}
export async function getSpell(slug: string): Promise<Spell> {
  const s = (await spellsFile()).find((x) => x.slug === slug);
  if (!s) throw new Error("That spell isn't in the list.");
  return s;
}

/** "fire; bludgeoning, piercing, and slashing from nonmagical attacks" → short chips. */
export function splitList(s: string): string[] {
  if (!s?.trim()) return [];
  return s
    .split(/;\s*/)
    .flatMap((part) => (/from|that|except/i.test(part) ? [part.trim()] : part.split(/,\s*(?:and\s+)?|\s+and\s+/)))
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
}

/** The few things that change how a fight goes, in plain words (§4.4: host-first summary). */
export function keyTraits(m: Monster): string[] {
  const out: string[] = [];
  const fly = m.speed?.fly;
  if (fly) out.push(`Flies ${fly} ft`);
  if (m.speed?.burrow) out.push(`Burrows ${m.speed.burrow} ft`);
  if (m.legendary_actions?.length) out.push(`Legendary actions (${m.legendary_actions.length})`);
  const names = (m.special_abilities ?? []).map((a) => a.name);
  const important = [/spellcasting/i, /magic resistance/i, /legendary resistance/i, /pack tactics/i, /regeneration/i, /incorporeal/i, /sunlight sensitivity/i, /amphibious/i, /pounce|charge|trampling/i, /shapechanger/i, /undead fortitude/i, /siege/i];
  for (const n of names) if (important.some((re) => re.test(n)) && !out.includes(n)) out.push(n.replace(/\s*\(.*\)$/, ""));
  return out.slice(0, 4);
}

export const crText = (m: Monster) => m.challenge_rating;
export const abilityMod = (score: number) => {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : String(m);
};
export const speedText = (m: Monster) =>
  Object.entries(m.speed ?? {})
    .filter(([k, v]) => typeof v === "number" && k !== "hover")
    .map(([k, v]) => (k === "walk" ? `${v} ft` : `${k} ${v} ft`))
    .join(", ");

// ---------- favorites + recently viewed (this browser) ----------

/** Monsters, spells and conditions are shared with the session Lookup; the rest are Wiki-only. */
export type LookupKind = "monster" | "spell" | "condition" | "item" | "class" | "race" | "background" | "feat" | "rule";
export interface LookupRef {
  kind: LookupKind;
  slug: string;
  name: string;
}
const FAV_KEY = "character-forge:lookup:favorites";
const RECENT_KEY = "character-forge:lookup:recent";
const read = (k: string): LookupRef[] => {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (k: string, v: LookupRef[]) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};
export const favorites = () => read(FAV_KEY);
export const recent = () => read(RECENT_KEY);
export const isFavorite = (r: LookupRef) => favorites().some((x) => x.kind === r.kind && x.slug === r.slug);
export function toggleFavorite(r: LookupRef) {
  const f = favorites();
  write(FAV_KEY, isFavorite(r) ? f.filter((x) => !(x.kind === r.kind && x.slug === r.slug)) : [r, ...f].slice(0, 50));
}
export function addRecent(r: LookupRef) {
  write(RECENT_KEY, [r, ...recent().filter((x) => !(x.kind === r.kind && x.slug === r.slug))].slice(0, 12));
}

// ---------- the whole SRD monster list (for encounter suggestions) ----------

export interface MonsterBrief {
  slug: string;
  name: string;
  size: string;
  type: string;
  armor_class: number;
  hit_points: number;
  challenge_rating: string;
  cr: number;
  environments: string[];
}

/** All the monsters (SRD + the rest of the Monster Manual) with only what lists and suggestions need. */
export const allMonsters = (): Promise<MonsterBrief[]> => monstersFile();

// ---------- the whole SRD spell list (browse spells) ----------

export interface SpellBrief {
  slug: string;
  name: string;
  level_int: number;
  school: string;
  dnd_class: string;
  casting_time: string;
  range: string;
  duration: string;
  requires_concentration: boolean;
  can_be_cast_as_ritual: boolean;
  /** "Player's Handbook, page 157" (the Wiki's book filter). */
  book?: string;
}

/** All ~320 SRD spells (browse spells). */
export const allSpells = (): Promise<SpellBrief[]> => spellsFile();

/** Places to pick from, each covering the data's own (messier) names. */
export const PLACES: { id: string; label: string; match: string[] }[] = [
  { id: "arctic", label: "Arctic / tundra", match: ["Arctic", "Tundra"] },
  { id: "coastal", label: "Coast", match: ["Coastal"] },
  { id: "desert", label: "Desert", match: ["Desert"] },
  { id: "forest", label: "Forest", match: ["Forest"] },
  { id: "grassland", label: "Grassland", match: ["Grassland"] },
  { id: "hill", label: "Hills", match: ["Hill", "Hills"] },
  { id: "jungle", label: "Jungle", match: ["Jungle"] },
  { id: "mountain", label: "Mountains", match: ["Mountain", "Mountains"] },
  { id: "swamp", label: "Swamp", match: ["Swamp"] },
  { id: "underdark", label: "Underdark / caves", match: ["Underdark", "Caverns"] },
  { id: "urban", label: "Town / city", match: ["Urban", "Settlement", "Sewer"] },
  { id: "ruins", label: "Ruins / tombs / temples", match: ["Ruin", "Tomb", "Temple"] },
  { id: "water", label: "Water", match: ["Water", "Underwater"] },
];
