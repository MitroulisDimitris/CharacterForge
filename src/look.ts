// How the app looks on this device (Settings → Look, docs/alive-plan.md): theme, the Dark theme's background, how much moves.
// Kept in localStorage: a phone and a PC can differ. What follows the account is in playSettings.ts; the app's size in uiSize.ts.
import { skinOf, type SkinId } from "./skins";

export type ThemeChoice = SkinId | "auto";
export type Background = "charred" | "leather" | "stone" | "plain";
export type Motion = "full" | "calm" | "off";

export const BACKGROUNDS: { id: Background; name: string }[] = [
  { id: "charred", name: "Charred page" },
  { id: "leather", name: "Old leather" },
  { id: "stone", name: "Dungeon wall" },
  { id: "plain", name: "Plain" },
];

const KEYS = { theme: "character-forge:theme", bg: "character-forge:background", motion: "character-forge:motion" };

const get = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const put = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private window: the choice lasts until the page closes */
  }
};
const asks = (query: string) => typeof window !== "undefined" && !!window.matchMedia?.(query).matches;

// ---- theme -----------------------------------------------------------------------------------------------------

const LIGHT = "(prefers-color-scheme: light)";
/** A saved "hero" (the old name of today's Dark) and any removed skin fall back to the default. */
export const themeChoiceOf = (saved: string | null): ThemeChoice => (saved === "auto" ? "auto" : skinOf(saved).id);
export const loadThemeChoice = () => themeChoiceOf(get(KEYS.theme));
export const saveThemeChoice = (t: ThemeChoice) => put(KEYS.theme, t);
/** The skin a choice means right now. */
export const skinFor = (t: ThemeChoice): SkinId => (t === "auto" ? (asks(LIGHT) ? "light" : "dark") : t);
/** Told when the device switches between dark and light. Safari before 14 only knows `addListener`. */
export function onDeviceTheme(tell: () => void): () => void {
  const m = window.matchMedia?.(LIGHT);
  if (!m?.addEventListener) return () => {};
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
}
export function showSkin(id: SkinId) {
  const root = document.documentElement;
  root.dataset.theme = id;
  root.dataset.layout = skinOf(id).layout;
}

// ---- background and motion ---------------------------------------------------------------------------------------

export const backgroundOf = (saved: string | null): Background => BACKGROUNDS.find((b) => b.id === saved)?.id ?? "charred";
export const loadBackground = () => backgroundOf(get(KEYS.bg));
export function setBackground(b: Background) {
  document.documentElement.dataset.bg = b;
  put(KEYS.bg, b);
}

export const motionOf = (saved: string | null): Motion => (saved === "calm" || saved === "off" ? saved : "full");
let motion: Motion = motionOf(get(KEYS.motion));
export const loadMotion = () => motion;
export function setMotion(m: Motion) {
  motion = m;
  document.documentElement.dataset.motion = m;
  put(KEYS.motion, m);
}

/** The device itself asks for less motion: that wins over the setting. */
export const deviceStill = () => asks("(prefers-reduced-motion: reduce)");
/** Nothing may move. */
export const still = () => motion === "off" || deviceStill();
/** Nothing may move by itself (Calm and Off): embers, the tree's slow fire. What answers a touch still may, unless `still()`. */
export const calm = () => motion !== "full" || still();

/** Before the first paint (main.tsx). */
export function applyLook() {
  showSkin(skinFor(loadThemeChoice()));
  const root = document.documentElement;
  root.dataset.bg = loadBackground();
  root.dataset.motion = motion;
}
