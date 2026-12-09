// "Help me choose" for the race step (docs/choose-helper-plan.md step 4): Aldric asks what the character is like and
// how they look (user, 2026-12-09: looks is a fair question); the third question, "what helps your class", is answered
// for them: a race that raises the class's main ability scores a little more (the same test as "Good for <Class>").
// Profiles are this app's judgement, read from each race's traits and ability bonuses (data2014/races.ts), not rules.
// A subrace that fits the "like" answer best is named in the reason ("try the Wood Elf").
/** [answer id, chip label, reason shown under a match]. */
export const RACE_QUESTIONS: { id: string; line: string; options: [string, string, string][] }[] = [
  {
    id: "like",
    line: "What's your character like?",
    options: [
      ["sturdy", "Sturdy", "sturdy"],
      ["quick", "Quick and nimble", "quick and nimble"],
      ["clever", "Clever", "clever"],
      ["charming", "Charming", "charming"],
      ["fierce", "Fierce", "fierce"],
      ["versatile", "A bit of everything", "a bit of everything"],
    ],
  },
  {
    id: "looks",
    line: "And to look at?",
    options: [
      ["human", "Close to human", "close to human"],
      ["folk", "Elves, dwarves, the old folk", "one of the old folk"],
      ["small", "Small folk", "small"],
      ["strange", "Something stranger", "something stranger"],
    ],
  },
];

interface RaceProfile {
  tags: string[];
  /** Subraces that lean to an answer the race already has, for "try the Wood Elf" (only named when one fits). */
  lineages?: Record<string, string[]>;
}

export const RACE_HELP: Record<string, RaceProfile> = {
  dwarf14: { tags: ["sturdy", "fierce", "folk"], lineages: { mountain: ["fierce"] } },
  elf14: { tags: ["quick", "clever", "charming", "folk"], lineages: { high: ["clever"], wood: ["quick"], drow: ["charming"] } },
  halfling14: { tags: ["quick", "charming", "sturdy", "small"], lineages: { lightfoot: ["quick", "charming"], stout: ["sturdy"] } },
  human14: { tags: ["versatile", "human"] },
  humanVariant14: { tags: ["versatile", "clever", "human"] },
  dragonborn14: { tags: ["fierce", "charming", "strange"] },
  gnome14: { tags: ["clever", "quick", "small"], lineages: { forest: ["quick"] } },
  halfElf: { tags: ["charming", "versatile", "human", "folk"] },
  halfOrc14: { tags: ["fierce", "sturdy", "human", "strange"] },
  tiefling14: { tags: ["charming", "clever", "strange"] },
  customLineage: { tags: ["versatile", "human", "strange"] },
};

/** Where the race answers are kept in `Character.helper`. */
export const raceKey = (qid: string) => `race.${qid}`;

export interface RaceMatch {
  id: string;
  /** Subrace to try, if one fits the "like" answer best. */
  lineage?: string;
  reason: string;
  score: number;
}

/**
 * The best races (up to 3) among `ids` (the allowed ones, in the list's order) for the saved answers; each matches at
 * least one answer. `fitsClass(id)`: the race raises the class's main ability (worth a little, named as "good for a
 * <class>"). Nothing answered: none.
 */
export function matchRaces(helper: Record<string, string>, ids: string[], fitsClass: (id: string) => boolean, className: string, lineageName: (race: string, lineage: string) => string): RaceMatch[] {
  const like = helper[raceKey("like")];
  const looks = helper[raceKey("looks")];
  if (!like && !looks) return [];
  const reasonOf = (qid: string, a: string) => RACE_QUESTIONS.find((x) => x.id === qid)?.options.find((o) => o[0] === a)?.[2] ?? "";
  return ids
    .filter((id) => RACE_HELP[id])
    .map((id, n) => {
      const p = RACE_HELP[id];
      let s = 0;
      const why: string[] = [];
      let lineage: string | undefined;
      if (like && p.tags.includes(like)) {
        s += 3;
        why.push(reasonOf("like", like));
        const subs = Object.entries(p.lineages ?? {}).filter(([, t]) => t.includes(like));
        if (subs.length === 1) lineage = subs[0][0];
      }
      if (looks && p.tags.includes(looks)) {
        s += 2;
        why.push(reasonOf("looks", looks));
      }
      if (why.length && fitsClass(id)) {
        s += 1;
        why.push(`good for ${/^[aeiou]/i.test(className) ? "an" : "a"} ${className.toLowerCase()}`);
      }
      const tail = lineage ? ` (try the ${lineageName(id, lineage)})` : "";
      return { id, lineage, reason: why.length ? why.join(", ") + tail : "", score: s - n * 0.01 };
    })
    .filter((m) => m.reason)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
