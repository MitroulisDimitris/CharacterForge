// Features whose wording or uses change with the class level, by class or "class:subclass", then feature name
// (docs/levels-11-20.md, 2026-12-26). A rule says "from level N, these words become those", in level order; the
// feature keeps one text and `textAt` / `usesAt` (data/sorcerer.ts) apply the rules. features1120.test.ts checks that
// every rule finds the words it changes.
import type { Grow, LevelFeature } from "../data/sorcerer";

const AURA: Grow[] = [[18, "within 10 ft", "within 30 ft"]];
const STRIKE = { "Divine Strike": { text: [[14, "1d8", "2d8"]] as Grow[] } };
// Psionic Energy dice (TCE p43, p63)
const PSI = {
  "Psionic Power": {
    text: [[5, "d6s", "d8s"], [11, "d8s", "d10s"], [17, "d10s", "d12s"]] as Grow[],
    uses: [[5, "d6", "d8"], [11, "d8", "d10"], [17, "d10", "d12"]] as Grow[],
  },
};

export const GROW: Record<string, Record<string, { text?: Grow[]; uses?: Grow[] }>> = {
  cleric: {
    "Divine Intervention": {
      text: [
        [20, " and roll d100; on a roll equal to or lower than your cleric level, your god intervenes", ": your god intervenes, with no roll needed"],
        [20, "If it does, you can't use this again for 7 days; otherwise, after a long rest.", "You can use this again after 7 days."],
      ],
    },
  },
  druid: { "Wild Shape": { uses: [[20, "2 / Short Rest", "Unlimited"]] } },
  fighter: {
    "Extra Attack": { text: [[11, "twice", "three times"], [20, "three times", "four times"]] },
    "Action Surge": { text: [[17, "one additional action.", "one additional action (once on the same turn)."]], uses: [[17, "1", "2"]] },
    Indomitable: { uses: [[13, "1", "2"], [17, "2", "3"]] },
  },
  paladin: { "Aura of Protection": { text: AURA }, "Aura of Courage": { text: AURA } },
  "cleric:life": STRIKE,
  "cleric:nature": STRIKE,
  "cleric:tempest": STRIKE,
  "cleric:trickery": STRIKE,
  "cleric:war": STRIKE,
  "cleric:forge": STRIKE,
  "cleric:order": STRIKE,
  "cleric:twilight": STRIKE,
  "druid:spores": { "Halo of Spores": { text: [[6, "1d4", "1d6"], [10, "1d6", "1d8"], [14, "1d8", "1d10"]] } },
  "fighter:battleMaster": { "Combat Superiority": { uses: [[7, "4 ", "5 "], [10, "d8", "d10"], [15, "5 ", "6 "], [18, "d10", "d12"]] } },
  "fighter:samurai": { "Fighting Spirit": { text: [[10, "5 temporary", "10 temporary"], [15, "10 temporary", "15 temporary"]] } },
  "fighter:psiWarrior": PSI,
  "fighter:runeKnight": {
    "Rune Carver": { text: [[7, "two runes", "three runes"], [10, "three runes", "four runes"], [15, "four runes", "five runes"], [15, "once per", "twice per"]] },
    "Giant's Might": { text: [[10, "+1d6", "+1d8"], [18, "+1d8", "+1d10"]] },
  },
  "paladin:devotion": { "Aura of Devotion": { text: AURA } },
  "paladin:ancients": { "Aura of Warding": { text: AURA } },
  "paladin:conquest": { "Aura of Conquest": { text: AURA } },
  "paladin:redemption": { "Aura of the Guardian": { text: AURA } },
  "paladin:watchers": { "Aura of the Sentinel": { text: AURA } },
  "paladin:glory": { "Aura of Alacrity": { text: [[18, "within 5 ft", "within 10 ft"]] } },
  "ranger:horizonWalker": { "Planar Warrior": { text: [[11, "+1d8", "+2d8"]] } },
  "ranger:feyWanderer": { "Dreadful Strikes": { text: [[11, "+1d4", "+1d6"]] } },
  "ranger:swarmkeeper": { "Gathered Swarm": { text: [[11, "+1d6", "+1d8"]] } },
  "rogue:soulknife": PSI,
  "wizard:divination": { Portent: { text: [[14, "two d20s", "three d20s"]] } },
  "artificer:alchemist": { "Experimental Elixir": { text: [[6, "a random elixir", "two random elixirs"], [15, "two random", "three random"]] } },
  "artificer:battleSmith": { "Arcane Jolt": { text: [[15, "2d6", "4d6"]] } },
};

/** A class's (or "class:subclass") features with their growth rules attached. */
export const withGrow = (key: string, features: LevelFeature[]): LevelFeature[] => {
  const rules = GROW[key];
  return rules ? features.map((f) => (rules[f.name] ? { ...f, grow: rules[f.name] } : f)) : features;
};
