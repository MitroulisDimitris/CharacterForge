// "Help me choose" for subclasses (docs/choose-helper-plan.md step 3): two questions per class that split its
// subclasses, plus the class answers already given to Aldric ("keep it simple" → the simpler ones first).
// Profiles are this app's judgement, read from each subclass's own features (data2014/subclasses.ts), not rules:
// `tags` = what it's good at / feels like (matched by the answers), `level` = how much there is to keep track of,
// `beginner` = the fixed "Beginner-friendly" pick of the class (CLAUDE.md UI rule 3).
import type { HelperQuestion } from "./helper";

type Level = "simple" | "some" | "lots";
interface SubProfile {
  tags: string[];
  level: Level;
  beginner?: true;
}
interface ClassSubHelp {
  questions: [SubQuestion, SubQuestion];
  subs: Record<string, SubProfile>;
}
type SubQuestion = Omit<HelperQuestion, "id"> & { id: string };

const q = (id: string, line: string, options: [string, string, string][]): SubQuestion => ({ id, line, options });

export const SUBCLASS_HELP: Record<string, ClassSubHelp> = {
  barbarian: {
    questions: [
      q("rage", "What should your rage do?", [
        ["damage", "Hit even harder", "you want to hit harder"],
        ["protect", "Protect my friends", "you want to protect your friends"],
        ["magic", "Something magical", "you want some magic in it"],
      ]),
      q("spirit", "What's behind your fury?", [
        ["plain", "Just me, angry", "plain fury"],
        ["animal", "Animal spirits", "animal spirits"],
        ["storm", "Storms and wild magic", "storms and wild magic"],
        ["spirits", "Gods or ancestors", "gods or ancestors"],
      ]),
    ],
    subs: {
      berserker: { tags: ["damage", "plain"], level: "simple", beginner: true },
      totemWarrior: { tags: ["protect", "animal"], level: "some" },
      ancestralGuardian: { tags: ["protect", "spirits"], level: "simple" },
      stormHerald: { tags: ["protect", "magic", "storm"], level: "some" },
      zealot: { tags: ["damage", "spirits"], level: "simple" },
      beast: { tags: ["damage", "animal"], level: "some" },
      wildMagic: { tags: ["magic", "storm"], level: "some" },
    },
  },
  bard: {
    questions: [
      q("fight", "When a fight starts, what do you do?", [
        ["weapon", "Fight with a blade myself", "you want to fight yourself"],
        ["support", "Lift up my friends", "you want to lift up your friends"],
        ["hinder", "Spoil the enemy's day", "you like spoiling the enemy's plans"],
      ]),
      q("out", "And between fights?", [
        ["skills", "Know a bit of everything", "you like knowing a bit of everything"],
        ["talk", "Charm and persuade", "you like charming people"],
        ["sneaky", "Secrets and spying", "you like secrets"],
        ["make", "Make things appear", "you like making things"],
        ["show", "Show off", "you like showing off"],
      ]),
    ],
    subs: {
      lore: { tags: ["hinder", "skills"], level: "some", beginner: true },
      valor: { tags: ["weapon", "support", "show"], level: "simple" },
      glamour: { tags: ["support", "talk", "show"], level: "some" },
      swords: { tags: ["weapon", "show"], level: "some" },
      whispers: { tags: ["weapon", "hinder", "sneaky"], level: "some" },
      creation: { tags: ["support", "make"], level: "lots" },
      eloquence: { tags: ["hinder", "support", "talk"], level: "simple" },
    },
  },
  cleric: {
    questions: [
      q("gift", "What should your god give you?", [
        ["heal", "Healing", "you want to heal"],
        ["front", "Armour and a weapon for the front line", "you want to be on the front line"],
        ["blast", "Spells that blast", "you want spells that blast"],
        ["protect", "A shield for the whole party", "you want to shield the party"],
        ["lore", "Secrets and tricks", "you like secrets and tricks"],
      ]),
      q("stands", "What does your god stand for?", [
        ["life", "Life and death", "life and death"],
        ["elements", "Storm, sun or nature", "storm, sun or nature"],
        ["war", "War, law or craft", "war, law or craft"],
        ["night", "Knowledge, tricks or the night", "knowledge, tricks or the night"],
        ["peace", "Peace and friendship", "peace and friendship"],
      ]),
    ],
    subs: {
      knowledge: { tags: ["lore", "night"], level: "some" },
      life: { tags: ["heal", "front", "life"], level: "simple", beginner: true },
      light: { tags: ["blast", "elements"], level: "some" },
      nature: { tags: ["front", "lore", "elements"], level: "some" },
      tempest: { tags: ["front", "blast", "elements"], level: "simple" },
      trickery: { tags: ["lore", "night"], level: "some" },
      war: { tags: ["front", "war"], level: "simple" },
      forge: { tags: ["front", "protect", "war"], level: "simple" },
      grave: { tags: ["heal", "blast", "life"], level: "some" },
      order: { tags: ["front", "protect", "war"], level: "some" },
      peace: { tags: ["heal", "protect", "peace"], level: "some" },
      twilight: { tags: ["protect", "front", "night"], level: "simple" },
    },
  },
  druid: {
    questions: [
      q("gift", "What do you want from nature?", [
        ["shape", "Turn into beasts and fight", "you want to turn into beasts"],
        ["heal", "Heal and help my friends", "you want to heal your friends"],
        ["summon", "Call helpers to my side", "you want helpers at your side"],
        ["spells", "More spells", "you want more spells"],
        ["melee", "Fight up close with magic", "you want to fight up close"],
      ]),
      q("kind", "Which part of nature is yours?", [
        ["land", "The land itself", "the land"],
        ["beasts", "Beasts", "beasts"],
        ["fey", "The fey and dreams", "the fey and dreams"],
        ["stars", "The stars", "the stars"],
        ["decay", "Fire and decay", "fire and decay"],
      ]),
    ],
    subs: {
      land: { tags: ["spells", "land"], level: "some" },
      moon: { tags: ["shape", "melee", "beasts"], level: "lots", beginner: true },
      dreams: { tags: ["heal", "fey"], level: "simple" },
      shepherd: { tags: ["summon", "heal", "beasts"], level: "some" },
      spores: { tags: ["melee", "decay"], level: "some" },
      stars: { tags: ["spells", "heal", "stars"], level: "simple" },
      wildfire: { tags: ["summon", "spells", "decay"], level: "lots" },
    },
  },
  fighter: {
    questions: [
      q("want", "What do you want from a fight?", [
        ["plain", "Hit harder, no fuss", "you want to hit harder with no fuss"],
        ["tricks", "Clever tricks", "you like clever tricks"],
        ["magic", "A bit of magic", "you want a bit of magic"],
        ["guard", "Guard my friends", "you want to guard your friends"],
      ]),
      q("reach", "Sword or bow?", [
        ["close", "Up close", "up close"],
        ["far", "From a distance", "from a distance"],
        ["both", "Both", "a bit of both"],
      ]),
    ],
    subs: {
      champion: { tags: ["plain", "close", "both"], level: "simple", beginner: true },
      battleMaster: { tags: ["tricks", "close", "far", "both"], level: "lots" },
      eldritchKnight: { tags: ["magic", "close"], level: "lots" },
      arcaneArcher: { tags: ["magic", "tricks", "far"], level: "some" },
      cavalier: { tags: ["guard", "close"], level: "some" },
      samurai: { tags: ["plain", "close", "far", "both"], level: "simple" },
      psiWarrior: { tags: ["guard", "magic", "both"], level: "some" },
      runeKnight: { tags: ["guard", "tricks", "close"], level: "some" },
    },
  },
  monk: {
    questions: [
      q("way", "What kind of fighter are you?", [
        ["fists", "Pure fists and feet", "fists and feet"],
        ["stealth", "Shadow and stealth", "shadow and stealth"],
        ["magic", "Fists full of magic", "magic in your fists"],
        ["weapons", "Weapons as an art", "weapons as an art"],
        ["heal", "Heal or harm with a touch", "healing and harming"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["control", "Knock them around", "you like knocking them around"],
        ["mobile", "Dodge and weave", "you like dodging and weaving"],
        ["far", "Strike from a distance", "you like striking from a distance"],
        ["support", "Look after my friends", "you want to look after friends"],
      ]),
    ],
    subs: {
      openHand: { tags: ["fists", "control"], level: "simple", beginner: true },
      shadow: { tags: ["stealth", "mobile"], level: "some" },
      fourElements: { tags: ["magic", "control", "far"], level: "lots" },
      drunkenMaster: { tags: ["fists", "mobile"], level: "simple" },
      kensei: { tags: ["weapons", "far"], level: "some" },
      sunSoul: { tags: ["magic", "far"], level: "simple" },
      mercy: { tags: ["heal", "support"], level: "some" },
      astralSelf: { tags: ["fists", "magic", "control"], level: "some" },
    },
  },
  paladin: {
    questions: [
      q("drive", "What did you swear to?", [
        ["good", "Honour, goodness and mercy", "honour and goodness"],
        ["nature", "Protect the light and green things", "protecting the light"],
        ["hunt", "Punish the wicked, by fear if need be", "punishing the wicked"],
        ["glory", "Glory and great deeds", "glory"],
        ["watch", "Watch for threats from other worlds", "watching for other worlds"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["protect", "Protect my friends", "you want to protect your friends"],
        ["damage", "Hit one foe very hard", "you want to hit one foe hard"],
        ["fear", "Make them afraid", "you like making them afraid"],
        ["mobile", "Move fast and inspire", "you want to move fast"],
      ]),
    ],
    subs: {
      devotion: { tags: ["good", "damage", "protect"], level: "simple", beginner: true },
      ancients: { tags: ["nature", "protect"], level: "simple" },
      vengeance: { tags: ["hunt", "damage"], level: "simple" },
      conquest: { tags: ["hunt", "fear"], level: "some" },
      redemption: { tags: ["good", "protect"], level: "some" },
      glory: { tags: ["glory", "mobile", "damage"], level: "simple" },
      watchers: { tags: ["watch", "protect"], level: "some" },
    },
  },
  ranger: {
    questions: [
      q("hunt", "What do you hunt, and how?", [
        ["monster", "Big monsters, head on", "you hunt big monsters"],
        ["dark", "From the dark, by ambush", "you like ambushes"],
        ["beast", "With an animal at my side", "you want an animal friend"],
        ["planes", "Things from other worlds", "you hunt things from other worlds"],
      ]),
      q("like", "And you'd like…", [
        ["plain", "To be a plain, strong hunter", "a plain, strong hunter"],
        ["companion", "Something fighting with me", "a companion"],
        ["talk", "A bit of charm", "a bit of charm"],
        ["magic", "Tricks against magical foes", "tricks against magic"],
      ]),
    ],
    subs: {
      hunter: { tags: ["monster", "plain"], level: "some", beginner: true },
      beastMaster: { tags: ["beast", "companion"], level: "lots" },
      gloomStalker: { tags: ["dark", "plain"], level: "simple" },
      horizonWalker: { tags: ["planes", "magic"], level: "some" },
      monsterSlayer: { tags: ["monster", "magic"], level: "some" },
      feyWanderer: { tags: ["planes", "talk"], level: "some" },
      swarmkeeper: { tags: ["beast", "companion"], level: "simple" },
    },
  },
  rogue: {
    questions: [
      q("kind", "What kind of rogue are you?", [
        ["thief", "A thief and climber", "a thief"],
        ["kill", "A silent killer", "a silent killer"],
        ["magic", "One with a bit of magic", "a bit of magic"],
        ["talk", "A talker and schemer", "a talker"],
        ["wild", "A scout of the wilds", "a scout"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["ambush", "Strike first, from hiding", "you strike first"],
        ["duel", "Duel someone up close", "you like duelling"],
        ["mobile", "Stay on the move", "you stay on the move"],
        ["help", "Help my friends", "you help your friends"],
      ]),
    ],
    subs: {
      thief: { tags: ["thief", "ambush"], level: "simple", beginner: true },
      assassin: { tags: ["kill", "ambush"], level: "simple" },
      arcaneTrickster: { tags: ["magic", "thief", "ambush"], level: "lots" },
      inquisitive: { tags: ["talk", "duel"], level: "some" },
      mastermind: { tags: ["talk", "help"], level: "some" },
      scout: { tags: ["wild", "mobile"], level: "simple" },
      swashbuckler: { tags: ["talk", "duel", "mobile"], level: "simple" },
      phantom: { tags: ["kill", "magic"], level: "some" },
      soulknife: { tags: ["magic", "mobile"], level: "some" },
    },
  },
  sorcerer: {
    questions: [
      q("source", "Where does your magic come from?", [
        ["dragon", "Dragon blood", "dragon blood"],
        ["divine", "A god's spark", "a god's spark"],
        ["chaos", "Wild chaos or a storm", "chaos and storms"],
        ["dark", "The shadows, or something alien", "the shadows"],
        ["order", "Cosmic order", "cosmic order"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["damage", "Blast them", "you like blasting"],
        ["tough", "Be hard to kill", "you want to be hard to kill"],
        ["support", "Heal and help", "you want to heal and help"],
        ["control", "Twist their minds", "you like twisting minds"],
        ["luck", "Roll the dice and see", "you like a gamble"],
      ]),
    ],
    subs: {
      draconic: { tags: ["dragon", "damage", "tough"], level: "simple", beginner: true },
      wild: { tags: ["chaos", "luck"], level: "some" },
      divineSoul: { tags: ["divine", "support"], level: "lots" },
      shadow: { tags: ["dark", "tough"], level: "some" },
      storm: { tags: ["chaos", "damage"], level: "simple" },
      aberrant: { tags: ["dark", "control"], level: "some" },
      clockwork: { tags: ["order", "support", "tough"], level: "some" },
    },
  },
  warlock: {
    questions: [
      q("patron", "Who did you make your pact with?", [
        ["fiend", "A fiend", "a fiend"],
        ["fey", "A fey lord or lady", "the fey"],
        ["light", "A being of light", "a being of light"],
        ["weapon", "A cursed weapon", "a cursed weapon"],
        ["strange", "Something stranger: the deep, the stars, a genie", "something strange"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["blast", "Blast them from afar", "you like blasting from afar"],
        ["melee", "Fight up close", "you want to fight up close"],
        ["heal", "Heal my friends", "you want to heal"],
        ["trick", "Trick them and slip away", "you like tricks"],
        ["control", "Grab and hold them", "you like holding them in place"],
      ]),
    ],
    subs: {
      archfey: { tags: ["fey", "trick"], level: "simple" },
      fiend: { tags: ["fiend", "blast"], level: "simple", beginner: true },
      greatOldOne: { tags: ["strange", "trick", "blast"], level: "simple" },
      celestial: { tags: ["light", "heal"], level: "some" },
      hexblade: { tags: ["weapon", "melee"], level: "some" },
      fathomless: { tags: ["strange", "control"], level: "some" },
      genie: { tags: ["strange", "blast"], level: "some" },
    },
  },
  wizard: {
    questions: [
      q("magic", "Which magic calls to you?", [
        ["blast", "Blasting", "blasting"],
        ["protect", "Protecting", "protection"],
        ["future", "Seeing ahead, knowing things", "foresight"],
        ["minds", "Minds and illusions", "minds and illusions"],
        ["change", "Summoning, changing, raising the dead", "summoning and changing"],
        ["blade", "A blade in one hand", "a blade and a spell"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["far", "Stay well back", "you stay back"],
        ["tough", "Hold my ground", "you hold your ground"],
        ["close", "Be in the thick of it", "you're in the thick of it"],
        ["control", "Pull the strings", "you pull the strings"],
      ]),
    ],
    subs: {
      abjuration: { tags: ["protect", "tough"], level: "some" },
      conjuration: { tags: ["change", "far"], level: "simple" },
      divination: { tags: ["future", "control"], level: "some" },
      enchantment: { tags: ["minds", "control"], level: "some" },
      evocation: { tags: ["blast", "far"], level: "simple", beginner: true },
      illusion: { tags: ["minds", "far"], level: "some" },
      necromancy: { tags: ["change", "control"], level: "lots" },
      transmutation: { tags: ["change", "tough"], level: "some" },
      warMagic: { tags: ["blast", "protect", "tough"], level: "some" },
      bladesinging: { tags: ["blade", "close"], level: "lots" },
      scribes: { tags: ["future", "far"], level: "some" },
    },
  },
  artificer: {
    questions: [
      q("build", "What do you build?", [
        ["potions", "Potions", "potions"],
        ["armor", "Magic armour", "magic armour"],
        ["cannon", "Cannons", "cannons"],
        ["defender", "A steel companion", "a steel companion"],
      ]),
      q("fight", "In a fight you'd rather…", [
        ["heal", "Heal and help", "you want to heal and help"],
        ["front", "Be on the front line", "you want the front line"],
        ["far", "Blast from a distance", "you like blasting from a distance"],
      ]),
    ],
    subs: {
      alchemist: { tags: ["potions", "heal"], level: "some" },
      armorer: { tags: ["armor", "front"], level: "some" },
      artillerist: { tags: ["cannon", "far"], level: "some" },
      battleSmith: { tags: ["defender", "front", "heal"], level: "some", beginner: true },
    },
  },
};

/** Where a class's subclass answers are kept in `Character.helper`. */
export const subKey = (cls: string, qid: string) => `sub.${cls}.${qid}`;

/** The class's fixed "Beginner-friendly" subclass. */
export const beginnerSub = (cls: string) => Object.entries(SUBCLASS_HELP[cls]?.subs ?? {}).find(([, p]) => p.beginner)?.[0];

const LEVEL: Record<Level, number> = { simple: 0, some: 1, lots: 2 };

export interface SubMatch {
  id: string;
  /** "you want to hit harder with no fuss, simple to play" */
  reason: string;
  score: number;
}

/**
 * The questions to show for the allowed subclasses (`ids`: the books the player chose): only answers that lead to at
 * least one of them, and only questions that still offer a choice (2+ answers). With all three books, all of them.
 */
export function questionsFor(cls: string, ids: string[]): SubQuestion[] {
  const help = SUBCLASS_HELP[cls];
  if (!help) return [];
  const subs = ids.map((id) => help.subs[id]).filter(Boolean);
  return help.questions
    .map((x) => ({ ...x, options: x.options.filter(([a]) => subs.some((p) => p.tags.includes(a))) }))
    .filter((x) => x.options.length >= 2);
}

/**
 * The best subclasses for the answers (`helper`: the character's saved answers, class ones included) among the
 * given ids (the allowed ones, in the list's order): up to 3, or 2 when a class has 4 or fewer, each matching at
 * least one answer (so it has a reason). Nothing answered: none.
 */
export function matchSubclasses(cls: string, helper: Record<string, string>, ids: string[]): SubMatch[] {
  const help = SUBCLASS_HELP[cls];
  if (!help) return [];
  const answers = help.questions.map((x) => [x, helper[subKey(cls, x.id)]] as const).filter(([, a]) => a);
  const track = helper.track as Level | undefined;
  if (!answers.length && !track) return [];
  const count = ids.length <= 4 ? 2 : 3;
  return ids
    .filter((id) => help.subs[id])
    .map((id, n) => {
      const p = help.subs[id];
      let s = 0;
      const why: string[] = [];
      answers.forEach(([qu, a], k) => {
        if (p.tags.includes(a)) {
          s += k === 0 ? 3 : 2;
          why.push(qu.options.find((o) => o[0] === a)?.[2] ?? "");
        }
      });
      if (track && LEVEL[track] !== undefined) {
        const d = Math.abs(LEVEL[track] - LEVEL[p.level]);
        s += d === 0 ? 1 : d === 1 ? 0 : -1;
        if (d === 0) why.push(track === "simple" ? "simple to play" : track === "some" ? "some choices to make" : "lots of options");
      }
      return { id, reason: why.filter(Boolean).slice(0, 2).join(", "), score: s - n * 0.01 };
    })
    .filter((m) => m.reason) // only what really matches something they said
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
