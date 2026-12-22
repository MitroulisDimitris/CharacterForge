// What an empty screen says (docs/alive-plan.md, idea 4; the user picked warm and funny lines, and dramatic ones for a finished To do
// list). Several lines each, never the same one twice in a row. The useful hint always stays under the line.
import { useEffect, useState } from "react";

export const LINES = {
  characters: [
    "Every legend starts with a name. What's yours?",
    "There's a chair by the fire with nobody in it.",
    "The party is one hero short. Know anyone?",
    "Somewhere, a tavern is missing its troublemaker.",
    "Big sword, big book or big mouth? Pick a hero.",
  ],
  encounters: [
    "The party's getting bored. Give them something to hit.",
    "The goblins have cleared their evening for this.",
    "It's quiet out there. You could fix that.",
    "Somebody has to guard the treasure.",
    "The players bring the snacks. You bring the monsters.",
  ],
  rolls: [
    "The dice are waiting. Go on, tempt them.",
    "That 20 won't roll itself.",
    "The dice have been practising. Probably.",
    "Nobody has rolled a 1 yet. Enjoy it.",
    "Warm hands, cold dice. Your move.",
  ],
  todo: [
    "Your spells are set. Your pack is full. The door is open.",
    "Nothing left to decide. Only to begin.",
    "The preparations are over. The story is not.",
    "Every strap is tight, every page is turned. It is time.",
    "You are ready. Whatever waits out there is not.",
  ],
  search: [
    "Never met {a}. Is that how it's spelled?",
    "No {x} here. Unless it's very good at hiding.",
    "{A}? Sounds like something you'd trip over.",
    "Nobody admits to being {a}.",
    "If you do find {a}, don't pet it.",
  ],
  maps: [
    "Blank parchment. Where are we sending them?",
    "No dungeon yet. The dragon is sleeping on the lawn.",
    "Every great trap starts as an empty corner.",
    "Draw a road. They'll wander off it anyway.",
    "One island, one X, one terrible idea.",
  ],
} as const;
export type Room = keyof typeof LINES;

/** A line's number, never the one before it. */
export const nextLine = (n: number, last: number | undefined, rnd: () => number = Math.random) => {
  if (last === undefined || last < 0 || last >= n) return Math.floor(rnd() * n);
  return (last + 1 + Math.floor(rnd() * (n - 1))) % n;
};

/** The searched word put into a line ("an owlbeer"). */
export const withWord = (line: string, word: string) => {
  const a = `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
  return line.split("{a}").join(a).split("{A}").join(a[0].toUpperCase() + a.slice(1)).split("{x}").join(word);
};

const KEY = "character-forge:lines";
const seen = (): Partial<Record<Room, number>> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
};
const remember = (room: Room, i: number) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...seen(), [room]: i }));
  } catch {
    /* fine: a line may repeat */
  }
};

/** The line itself. `word` is what was searched for; without one (or with a very long one) a search shows no line. */
export function Voice({ room, word }: { room: Room; word?: string }) {
  const [i] = useState(() => nextLine(LINES[room].length, seen()[room]));
  useEffect(() => remember(room, i), [room, i]);
  const w = word?.trim() ?? "";
  if (room === "search" && (!w || w.length > 24)) return null;
  return <p className="voice">{room === "search" ? withWord(LINES[room][i], w) : LINES[room][i]}</p>;
}
