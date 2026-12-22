// The (i) on a to-do that asks to remove something ("Remove 1 spell (6 of 5)"): how the limit is reached and why the
// character is over it (user, 2026-12-22: a changed ability score had lowered the number of prepared spells).
import type { Breakdown } from "./types";

/** The limit's card with the reason on top; undefined while the character is within the limit. */
export function overLimit(bd: Breakdown, have: number, limit: number, note?: string): Breakdown | undefined {
  if (have <= limit) return undefined;
  const n = have - limit;
  return { ...bd, lead: `You have ${have} and the limit is ${limit}, so ${n} ${n === 1 ? "has" : "have"} to go.`, notes: note ? [...bd.notes, note] : bd.notes };
}

/** A limit read from a class table at the class's level (invocations, infusions, metamagic…). */
export const levelLimit = (title: string, className: string, level: number, limit: number): Breakdown => ({
  title,
  lines: [{ label: `${className} level ${level}`, value: limit }],
  total: String(limit),
  notes: [],
});
