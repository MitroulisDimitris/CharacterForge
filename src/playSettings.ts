// Settings → Dice and play: they follow the account (profiles.settings, migration 20261222_profile_settings.sql). A copy stays
// on the device, so they work at once, offline, and before the migration has run.
import { useSyncExternalStore } from "react";

export interface PlaySettings {
  /** "numbers" = the result shows at once, no dice on the screen. */
  dice: "3d" | "numbers";
  /** What a level-up suggests for hit points. */
  hp: "average" | "roll";
  /** Optional books left unticked for new characters (so a book added later starts ticked). */
  skipBooks: string[];
  /** Keep a phone's or tablet's screen on while a session is open. */
  awake: boolean;
}

export const PLAY_DEFAULTS: PlaySettings = { dice: "3d", hp: "average", skipBooks: [], awake: true };

/** Anything saved → complete settings. */
export function playSettingsOf(raw: unknown): PlaySettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof PlaySettings, unknown>>;
  return {
    dice: r.dice === "numbers" ? "numbers" : "3d",
    hp: r.hp === "roll" ? "roll" : "average",
    skipBooks: Array.isArray(r.skipBooks) ? r.skipBooks.filter((b): b is string => typeof b === "string") : [],
    awake: r.awake !== false,
  };
}

let now = PLAY_DEFAULTS;
const tell = new Set<() => void>();
export const playSettings = () => now;
function show(next: PlaySettings) {
  now = next;
  tell.forEach((f) => f());
}
export const usePlaySettings = () =>
  useSyncExternalStore((f) => (tell.add(f), () => void tell.delete(f)), playSettings, playSettings);

// ---- device copy + account ---------------------------------------------------------------------------------------

type Save = (settings: PlaySettings) => Promise<void>;
interface Copy {
  settings: PlaySettings;
  /** Not on the account yet (offline, or the column isn't there). */
  unsent: boolean;
}
const keyOf = (userId: string) => `character-forge:play:${userId}`;
function readCopy(userId: string): Copy | null {
  try {
    const c = JSON.parse(localStorage.getItem(keyOf(userId)) ?? "null");
    return c && typeof c === "object" ? { settings: playSettingsOf(c.settings), unsent: c.unsent === true } : null;
  } catch {
    return null;
  }
}
function writeCopy(userId: string, c: Copy) {
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

let queue: Promise<void> = Promise.resolve();
/** One save at a time, so a slow older one can't land on top of a newer one. */
function send(userId: string, save: Save) {
  queue = queue.then(async () => {
    const c = readCopy(userId);
    if (!c?.unsent) return;
    try {
      await save(c.settings);
      const later = readCopy(userId);
      if (later && JSON.stringify(later.settings) === JSON.stringify(c.settings)) writeCopy(userId, { settings: c.settings, unsent: false });
    } catch {
      /* stays marked unsent: sent at the next change or the next start */
    }
  });
  return queue;
}

/** On login: the account's settings, unless this device holds a change the account never got. */
export function startPlaySettings(userId: string, account: unknown, save: Save) {
  const copy = readCopy(userId);
  const has = !!account && typeof account === "object" && Object.keys(account).length > 0;
  if (copy?.unsent || (copy && !has)) {
    show(copy.settings);
    if (copy.unsent) return send(userId, save);
    return Promise.resolve();
  }
  show(playSettingsOf(account));
  if (has) writeCopy(userId, { settings: now, unsent: false });
  return Promise.resolve();
}

export function changePlaySettings(userId: string, patch: Partial<PlaySettings>, save: Save) {
  show({ ...now, ...patch });
  writeCopy(userId, { settings: now, unsent: true });
  return send(userId, save);
}
