// How big the whole app is drawn (user, 2026-12-10: a − / + under the Dark / Light switch). CSS `zoom` on the page,
// kept in localStorage beside the skin. Any vh / vw in the CSS is written calc(100vh / var(--z, 1)) so it still means the screen. The map builder always draws at 100% (src/styles/skins.css).

export const UI_SIZES = [0.8, 0.85, 0.9, 0.95, 1, 1.1, 1.2] as const;
const KEY = "character-forge:ui-size";

export function readUiSize(): number {
  const v = Number(localStorage.getItem(KEY));
  return (UI_SIZES as readonly number[]).includes(v) ? v : 1;
}

/** Puts a size on the page (1 = none) and remembers it. */
export function applyUiSize(size: number, save = true) {
  const root = document.documentElement;
  // --z: screen-size units (vh, vw) grow with the zoom too, so the CSS divides them by it: calc(100vh / var(--z, 1))
  if (size === 1) (root.style.removeProperty("zoom"), root.style.removeProperty("--z"));
  else (root.style.setProperty("zoom", String(size)), root.style.setProperty("--z", String(size)));
  root.dataset.uiSize = String(size);
  if (save) {
    if (size === 1) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(size));
  }
  window.dispatchEvent(new Event("ui-size"));
}

/** The next size up (+1) or down (−1), or the same one at either end. */
export const stepUiSize = (size: number, dir: 1 | -1) => {
  const i = UI_SIZES.indexOf(size as (typeof UI_SIZES)[number]);
  return UI_SIZES[Math.max(0, Math.min(UI_SIZES.length - 1, (i < 0 ? 4 : i) + dir))];
};
