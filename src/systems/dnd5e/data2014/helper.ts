// "Help me choose" (docs/choose-helper-plan.md): Aldric the innkeeper asks four questions and suggests 2–3 classes.
// Pure data and scoring, no UI (the scene is components/Innkeeper.tsx). A rough guide written for this app, like
// CLASS_PROFILES, not rules.

export type HelperAnswers = Partial<Record<QuestionId, string>>;
export type QuestionId = "fight" | "out" | "magic" | "track";

export interface HelperQuestion {
  id: QuestionId;
  /** What Aldric says. */
  line: string;
  /** [answer id, button label, reason shown under a match]. */
  options: [string, string, string][];
}

export const CLASS_QUESTIONS: HelperQuestion[] = [
  {
    id: "fight",
    line: "Trouble finds you. What do you do?",
    options: [
      ["close", "Get in close and hit hard", "you like getting in close"],
      ["range", "Strike from a distance", "you like keeping your distance"],
      ["protect", "Keep my friends standing", "you want to look after friends"],
      ["sneaky", "Slip round and strike where it hurts", "you like being sneaky"],
      ["control", "Bend the whole fight with magic", "you want to bend the fight with magic"],
    ],
  },
  {
    id: "out",
    line: "And when nobody is fighting?",
    options: [
      ["talk", "Talk people round", "you like talking people round"],
      ["explore", "Explore and notice things", "you like exploring"],
      ["know", "Know things and solve puzzles", "you like knowing things"],
      ["strong", "Be the strong one", "you like being the strong one"],
    ],
  },
  {
    id: "magic",
    line: "Magic. How much of it do you want?",
    options: [
      ["none", "None, thanks", "no magic"],
      ["little", "A little", "a little magic"],
      ["lot", "A lot", "lots of magic"],
    ],
  },
  {
    id: "track",
    line: "Last one. How much do you want to keep track of?",
    options: [
      ["simple", "Keep it simple", "simple to play"],
      ["some", "Some choices", "some choices"],
      ["lots", "Lots of options", "lots of options"],
    ],
  },
];

export const ALDRIC_LINES = {
  intro: "Sit, sit. Everyone who walks through that door is about to become someone. A few questions, and I’ll tell you who I’d bet on.",
  results: "Then here’s where I’d put my coin. Any of the others is fine too, mind.",
};

interface ClassFit {
  /** Fight answers it suits, best first (the first one scores higher). */
  fight: string[];
  out: string[];
  magic: "none" | "little" | "lot";
  track: "simple" | "some" | "lots";
  /** What Aldric says about it. */
  quip: string;
}

export const CLASS_FIT: Record<string, ClassFit> = {
  barbarian: { fight: ["close"], out: ["strong"], magic: "none", track: "simple", quip: "Rage, hit, shrug it off. Hard to kill and simple to play." },
  fighter: { fight: ["close", "range"], out: ["strong", "explore"], magic: "none", track: "simple", quip: "Good with every weapon and never runs out of steam." },
  paladin: { fight: ["close", "protect"], out: ["talk", "strong"], magic: "little", track: "some", quip: "Heavy armour, a sworn oath and a holy smite when it counts." },
  ranger: { fight: ["range"], out: ["explore"], magic: "little", track: "some", quip: "A hunter of the wilds, bow in hand, a little nature magic." },
  rogue: { fight: ["sneaky"], out: ["explore", "talk"], magic: "none", track: "some", quip: "Finds the weak spot and hits it hard. Good with locks and lies." },
  monk: { fight: ["close", "sneaky"], out: ["explore"], magic: "none", track: "some", quip: "Fast fists, quick feet, no armour needed." },
  cleric: { fight: ["protect"], out: ["talk", "know"], magic: "lot", track: "some", quip: "Heals the party and wears armour while doing it." },
  druid: { fight: ["control", "protect"], out: ["explore", "know"], magic: "lot", track: "lots", quip: "Magic of the wild. Later turns into beasts." },
  bard: { fight: ["protect", "control"], out: ["talk"], magic: "lot", track: "lots", quip: "Music, magic and a quick tongue. Helps everyone." },
  sorcerer: { fight: ["range", "control"], out: ["talk"], magic: "lot", track: "some", quip: "Magic in the blood. Fewer spells, bent to your will." },
  warlock: { fight: ["range"], out: ["talk", "know"], magic: "lot", track: "some", quip: "A pact with something powerful. Few spells, always strong." },
  wizard: { fight: ["range", "control"], out: ["know"], magic: "lot", track: "lots", quip: "The most spells of anyone, learned from a book." },
  artificer: { fight: ["protect", "range"], out: ["know"], magic: "little", track: "lots", quip: "Magic through tools and gadgets. Builds, fixes, protects." },
};

const LEVEL: Record<string, number> = { none: 0, little: 1, lot: 2, simple: 0, some: 1, lots: 2 };

const reasonOf = (q: QuestionId, a: string) => CLASS_QUESTIONS.find((x) => x.id === q)?.options.find((o) => o[0] === a)?.[2] ?? "";

export interface ClassMatch {
  id: string;
  quip: string;
  /** "you like keeping your distance, lots of magic" */
  reason: string;
  score: number;
}

/**
 * The best 3 of the given classes for these answers. Magic weighs heavily (a player who wants lots of magic should
 * never be sent to a fighter); ties keep the classes' order. With no answers it returns the first three.
 */
export function matchClasses(answers: HelperAnswers, classIds: string[], count = 3): ClassMatch[] {
  return classIds
    .filter((id) => CLASS_FIT[id])
    .map((id, n) => {
      const f = CLASS_FIT[id];
      let s = 0;
      const why: string[] = [];
      if (answers.fight && f.fight.includes(answers.fight)) {
        s += f.fight[0] === answers.fight ? 4 : 3;
        why.push(reasonOf("fight", answers.fight));
      }
      if (answers.out && f.out.includes(answers.out)) {
        s += 2;
        why.push(reasonOf("out", answers.out));
      }
      if (answers.magic) {
        const d = Math.abs(LEVEL[answers.magic] - LEVEL[f.magic]);
        s += d === 0 ? 3 : d === 1 ? 0 : -6;
        if (d === 0) why.push(reasonOf("magic", answers.magic));
      }
      if (answers.track) {
        const d = Math.abs(LEVEL[answers.track] - LEVEL[f.track]);
        s += d === 0 ? 1.5 : d === 1 ? 0.5 : -1;
        if (d === 0) why.push(reasonOf("track", answers.track));
      }
      return { id, quip: f.quip, reason: why.slice(0, 2).join(", ") || "a good all-rounder", score: s - n * 0.01 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
