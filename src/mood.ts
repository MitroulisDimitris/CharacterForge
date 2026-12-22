// How the hero is doing, shown on the crest of the character's own page (docs/alive-plan.md, idea 11). One mood at a time: the most
// urgent. Styles: styles/crestLife.css.
import type { PlayState } from "./play";

export type Mood = "low" | "poisoned" | "raging" | "conc" | "hurt" | "inspired" | "ok";

/** `max` 0 = hit points unknown. */
export function moodOf(hp: number, max: number, p: PlayState, inspired: boolean): Mood {
  const share = max > 0 ? hp / max : 1;
  if (share <= 0.25) return "low";
  if (p.conditions?.includes("poisoned")) return "poisoned";
  if (p.rage) return "raging";
  if (p.conc) return "conc";
  if (share <= 0.5) return "hurt";
  return inspired ? "inspired" : "ok";
}

/** Starts or ends a rage. Here, not in play.ts: the rules engine's screens use it, and play.ts leads back to the engine (combat → cloud). */
export function setRage(p: PlayState, on: boolean): PlayState {
  const { rage: _, ...rest } = p;
  return on ? { ...rest, rage: true } : rest;
}
