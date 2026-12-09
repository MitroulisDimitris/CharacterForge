import type { AnySystem, SystemId } from "./types";
import { dnd2014, dnd2024 } from "./dnd5e";

/**
 * Every rule set the app knows, as names only: enough for the pickers ("Coming soon") and the library's filter.
 * D&D 3.5 and Pathfinder 2e aren't open yet, so their code isn't in the main download: `loadSystems` fetches it
 * when a saved character or session uses one (App does this after loading the library).
 */
export interface SystemInfo {
  id: SystemId;
  name: string;
  short: string;
  tagline: string;
  /** The core books' names, for the new-character picker. */
  core: string;
}
export const SYSTEM_LIST: SystemInfo[] = [
  { id: "dnd2024", name: dnd2024.name, short: dnd2024.short, tagline: dnd2024.tagline, core: coreOf(dnd2024) },
  { id: "dnd2014", name: dnd2014.name, short: dnd2014.short, tagline: dnd2014.tagline, core: coreOf(dnd2014) },
  {
    id: "dnd35",
    name: "D&D 3rd edition (3.5)",
    short: "D&D 3.5",
    tagline: "The classic 3.5 rules: skill ranks, feats every few levels, BAB and Fort/Ref/Will saves, spells per day.",
    core: "Player's Handbook v3.5",
  },
  {
    id: "pf2e",
    name: "Pathfinder 2e (Remaster)",
    short: "Pathfinder 2e",
    tagline: "Paizo's Player Core rules: ancestries and heritages, attribute boosts, proficiency ranks and the three-action economy.",
    core: "Player Core",
  },
];
function coreOf(s: AnySystem) {
  return s.books.filter((b) => b.core).map((b) => b.name).join(", ");
}

/** The rule sets whose code is loaded (the 5e ones always; others after `loadSystems`). */
export const SYSTEMS: AnySystem[] = [dnd2024, dnd2014];

const LOADERS: Partial<Record<SystemId, () => Promise<AnySystem>>> = {
  dnd35: () => import("./dnd35").then((m) => m.dnd35 as AnySystem),
  pf2e: () => import("./pf2e").then((m) => m.pf2e as AnySystem),
};

/** Load the code of these rule sets if they aren't yet. True when something new was loaded. */
export async function loadSystems(ids: Iterable<string>): Promise<boolean> {
  const need = [...new Set(ids)].filter((id) => !getSystem(id) && LOADERS[id as SystemId]);
  if (!need.length) return false;
  const loaded = await Promise.all(need.map((id) => LOADERS[id as SystemId]!()));
  for (const s of loaded) if (!getSystem(s.id)) SYSTEMS.push(s);
  return true;
}

/** A loaded rule set (undefined for one not loaded yet: call loadSystems first). */
export const getSystem = (id: string): AnySystem | undefined => SYSTEMS.find((s) => s.id === id);
export const isSystemId = (id: unknown): id is SystemId => typeof id === "string" && SYSTEM_LIST.some((s) => s.id === id);
export const systemInfo = (id: string) => SYSTEM_LIST.find((s) => s.id === id);

/** Rule sets that can be picked for new characters and sessions; the rest show "Coming soon". */
export const AVAILABLE: SystemId[] = ["dnd2014"];
export const isAvailable = (id: string) => (AVAILABLE as string[]).includes(id);
