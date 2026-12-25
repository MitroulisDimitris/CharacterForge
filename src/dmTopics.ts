// The Wiki's DM section (user, 2026-12-26): what only a Dungeon Master looks for, taken out of Rules and put in topics by what
// you're doing, not by book. A page (src/data/ruleBook.json) belongs to the topic that names it, else to the one that has its chapter.
import type { RuleBookPage } from "./wiki";

export interface DmTopic {
  id: string;
  name: string;
  desc: string;
  chapters?: string[];
  pages?: string[];
}

const w = (s: string) => s.trim().split(/\s+/);

export const DM_GROUPS: { title: string; topics: DmTopic[] }[] = [
  {
    title: "At the table",
    topics: [
      { id: "calls", name: "Checks and rulings", desc: "Which roll to ask for, how hard it is, what failing means, experience.", chapters: ["Running the Game (DMG)"] },
      { id: "fights", name: "Running a fight", desc: "Objects, mobs, areas on a grid, improvised damage, siege weapons.", pages: w("objects tracking-combat improvising-damage adjudicating-aoe handling-mobs using-miniatures reaction-timing siege-equipment tce-parleying") },
      { id: "chases", name: "Chases", desc: "How a chase runs, and what gets in the way.", pages: w("chases chase-complications") },
      {
        id: "traps",
        name: "Traps",
        desc: "Ready-made traps, simple and complex, and how to make your own.",
        pages: w("traps complex-traps collapsing-roof falling-net fire-breathing-statue pits poison-darts poison-needle rolling-sphere sphere-of-annihilation xge-traps-revisited xge-simple-traps xge-example-simple-traps xge-designing-simple-traps xge-complex-traps xge-example-complex-traps xge-designing-complex-traps xge-defeating-complex-traps"),
      },
      { id: "afflictions", name: "Disease, poison, madness", desc: "What they do, how long they last, how to end them.", pages: w("diseases poisons madness fear-and-horror") },
      {
        id: "hazards",
        name: "Weather and hazards",
        desc: "Survival, foraging, getting lost, brown mold, avalanches, sea and sky.",
        pages: w("wilderness-survival wilderness-hazards foraging becoming-lost dungeon-hazards unusual-environments the-sea the-sky tce-environmental-hazards tce-natural-hazards"),
      },
      { id: "strange", name: "Magical places", desc: "Haunted, infested or mirrored lands, eldritch storms, unearthly roads.", chapters: ["DM Tools (Tasha's)"] },
      { id: "options", name: "Optional rules", desc: "Rest variants, hero points, firearms, morale, more actions.", chapters: ["Optional Rules (DMG)"] },
    ],
  },
  {
    title: "Preparing",
    topics: [
      { id: "adventures", name: "Adventures", desc: "Goals, villains' plans, mysteries, twists and side quests.", chapters: ["Creating Adventures (DMG)"] },
      {
        id: "encounters",
        name: "Building encounters",
        desc: "How hard a fight is, how many a day, quick matchups.",
        pages: w("dmg-creating-encounters dmg-combat-encounters dmg-multipart-encounters dmg-encounters-on-a-budget dmg-adventuring-day dmg-modifying-encounters dmg-fun-encounters xge-encounter-building xge-quick-matchups"),
      },
      {
        id: "random",
        name: "Random encounters",
        desc: "Roll one for the forest, the sea, the city and eight more places.",
        pages: w("xge-random-encounters xge-enc-arctic xge-enc-coastal xge-enc-desert xge-enc-forest xge-enc-grassland xge-enc-hill xge-enc-mountain xge-enc-swamp xge-enc-underdark xge-enc-underwater xge-enc-urban urban-encounters dmg-random-encounters dmg-checking-random-encounters dmg-random-encounter-tables"),
      },
      { id: "dungeons", name: "Dungeons", desc: "Who built it, what's in each room; roll one up as you go.", chapters: ["Random Dungeons (DMG)"], pages: w("dungeons dungeon-creator dungeon-purpose dungeon-inhabitants mapping-a-dungeon") },
      { id: "outdoors", name: "Wilderness and towns", desc: "Mapping them, monuments, random buildings, shops and taverns.", chapters: ["Adventure Environments (DMG)"] },
      { id: "puzzles", name: "Puzzles", desc: "Thirteen puzzles with their hints and handouts.", chapters: ["Puzzles (Tasha's)"] },
      {
        id: "treasure",
        name: "Treasure and rewards",
        desc: "Coins, hoards, gems and art; boons, titles, land and favours.",
        pages: w("types-of-treasure random-treasure individual-treasure treasure-hoards gemstones art-objects other-rewards supernatural-gifts marks-of-prestige letters-of-recommendation medals parcels-of-land special-favors special-rights stronghold-reward titles training-reward epic-boons"),
      },
      { id: "magic", name: "Magic items", desc: "Random tables, rarity and prices, sentient items, artifacts.", chapters: ["Treasure (DMG)"], pages: w("xge-awarding-magic-items xge-magic-item-tables xge-recharging-without-a-dawn") },
      { id: "npcs", name: "NPCs and villains", desc: "Looks, habits, secrets and schemes; hirelings and sidekicks.", chapters: ["Creating NPCs (DMG)"], pages: w("tce-sidekicks tce-sidekick-expert tce-sidekick-spellcaster tce-sidekick-warrior") },
      { id: "names", name: "Names", desc: "Roll a name for any race, or from seventeen human cultures.", pages: w("xge-names-nonhuman xge-names-human") },
      { id: "monsters", name: "About monsters", desc: "Reading a stat block; lists by environment and by challenge.", chapters: ["Introduction (MM)", "Monster Lists (DMG)"] },
      { id: "make", name: "Make your own", desc: "Monsters, spells, magic items, races, classes, backgrounds.", chapters: ["Workshop (DMG)"] },
    ],
  },
  {
    title: "Your world and campaign",
    topics: [
      { id: "start", name: "Being the DM", desc: "Knowing your players, table rules, session zero, shared campaigns.", chapters: ["Introduction (DMG)", "Session Zero and Sidekicks (Tasha's)"], pages: w("table-rules dmg-play-style xge-shared-campaigns xge-shared-designing xge-shared-characters xge-shared-treasure") },
      { id: "world", name: "Building a world", desc: "Gods, governments, factions, money, languages, magic.", chapters: ["A World of Your Own (DMG)"] },
      { id: "campaign", name: "The campaign", desc: "How it starts, what shakes the world, time, how it ends.", pages: w("dmg-creating-a-campaign dmg-campaign-events dmg-world-shaking-events dmg-tracking-time dmg-ending-a-campaign dmg-calendar-of-harptos dmg-tiers-of-play dmg-higher-level-start linking-adventures campaign-tracking") },
      { id: "planes", name: "The planes", desc: "The Feywild, the Nine Hells and every other plane.", chapters: ["Creating a Multiverse (DMG)"] },
      { id: "patrons", name: "Group patrons", desc: "Someone the whole party works for, and the jobs they give.", chapters: ["Group Patrons (Tasha's)"] },
      { id: "downtime", name: "Downtime", desc: "Carousing, crafting, crime, research, training, rivals, strongholds.", chapters: ["Between Adventures (DMG)", "DM Tools (Xanathar's)"] },
    ],
  },
];

export const DM_TOPICS = DM_GROUPS.flatMap((g) => g.topics);
const BY_PAGE = new Map(DM_TOPICS.flatMap((t) => (t.pages ?? []).map((p) => [p, t] as const)));
const BY_CHAPTER = new Map(DM_TOPICS.flatMap((t) => (t.chapters ?? []).map((c) => [c, t] as const)));

/** The DM topic of a page; undefined: it's for everyone and stays in Rules. */
export const dmTopicOf = (p: Pick<RuleBookPage, "id" | "chapter">): DmTopic | undefined => BY_PAGE.get(p.id) ?? BY_CHAPTER.get(p.chapter);
