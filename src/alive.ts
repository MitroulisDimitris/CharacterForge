// Small motions that answer a touch (docs/alive-plan.md, the user's picks of 2026-12-22): press, pop, tick, count, stamp and the
// card cascade. All of them do nothing when motion is off (`still` in look.ts). Styles beside them in styles/alive.css.
import { createElement, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

import { still } from "./look";

/** Play keyframes on an element, unless motion is off. */
export function play(el: Element | null | undefined, frames: Keyframe[], ms: number, opt: KeyframeAnimationOptions = {}): Animation | null {
  if (!el || still() || typeof el.animate !== "function") return null;
  return el.animate(frames, { duration: ms, easing: "ease-out", ...opt });
}

export function pop(el: Element | null | undefined, color?: string) {
  const tint = color ? { color } : {};
  return play(
    el,
    [{ transform: "scale(1)", ...tint }, { transform: "scale(1.24)", offset: 0.35, ...tint }, { transform: "scale(0.94)", offset: 0.7, ...tint }, { transform: "scale(1)" }],
    340,
  );
}

export const shake = (el: Element | null | undefined) =>
  play(el, [0, -5, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 280);

/** Spell slots and other pips: a small pop, one after another. */
export const popPips = (els: Element[]) =>
  els.forEach((el, i) => play(el, [1, 1.12, 0.952, 1].map((s) => ({ transform: `scale(${s})` })), 200, { delay: i * 30 }));

/** The number on its way from the old value to the new one (450 ms). The first value, and any change that comes with a new `reset`, shows at once. */
export function useCount(value: number, reset: unknown = 0): number {
  const [shown, setShown] = useState(value);
  const now = useRef({ value, reset });
  useEffect(() => {
    const from = now.current.value;
    const same = now.current.reset === reset;
    now.current = { value, reset };
    if (!same || from === value || still() || document.hidden) return setShown(value);
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - start) / 450));
      setShown(Math.round(from + (value - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reset]);
  return shown;
}

/** A number that slides in (from below when it grew, from above when it fell) with a green or red flash when it changes. */
export function Tick({ value, text }: { value: number; text?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const old = useRef(value);
  useEffect(() => {
    const from = old.current;
    old.current = value;
    if (from === value) return;
    const up = value > from;
    const color = up ? "var(--ok)" : "var(--err)";
    play(ref.current, [{ transform: `translateY(${up ? 11 : -11}px)`, opacity: 0, color }, { opacity: 1, color, offset: 0.5 }, { transform: "none", opacity: 1 }], 340, {
      easing: "cubic-bezier(0.34, 1.7, 0.5, 1)",
    });
  }, [value]);
  return createElement("span", { ref, className: "tick" }, text ?? value);
}

// ---- cards arriving --------------------------------------------------------------------------------------------

/** The blocks of a page that arrive one after another: its cards, and the options inside a card that holds a list of them. */
function blocksOf(root: Element, viewH: number, depth = 0): Element[] {
  const out: Element[] = [];
  for (const el of root.children) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0 && getComputedStyle(el).display !== "contents") continue;
    const list = !el.matches(".option") && !!el.querySelector(".option");
    const wrapper = !el.matches(".card, .option, button, table") && r.height > viewH * 0.55 && el.childElementCount > 1;
    if (depth < 7 && (list || wrapper || r.height === 0)) out.push(...blocksOf(el, viewH, depth + 1));
    else if (r.bottom > 0 && r.top < viewH) out.push(el);
  }
  return out;
}

/** Cards rise and fade in one after another each time `key` changes (null = not on this page). */
export function useCascade(ref: RefObject<HTMLElement | null>, key: string | number | null) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || key === null || still()) return;
    const at = blocksOf(root, window.innerHeight).map((el) => ({ el, r: el.getBoundingClientRect() }));
    at.sort((a, b) => (Math.abs(a.r.top - b.r.top) > 8 ? a.r.top - b.r.top : a.r.left - b.r.left));
    // 38 ms apart; a long list goes faster, so the last card never waits more than half a second
    const gap = Math.min(38, 500 / Math.max(1, at.length - 1));
    const run = at.map(({ el }, i) =>
      play(el, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], 320, { delay: i * gap, fill: "backwards", easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }),
    );
    return () => run.forEach((a) => a?.cancel());
  }, [ref, key]);
}

// ---- picking a card --------------------------------------------------------------------------------------------

/** A picked option gets its check stamped on. One listener for every option list of the app. */
export function startTouch() {
  // caught on the way down: on the way up React has already marked the card as picked
  document.addEventListener("click", (e) => {
    const card = (e.target as Element | null)?.closest?.(".option:not(.on)");
    if (!card) return;
    // two frames later React has drawn the pick
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!card.isConnected || !card.classList.contains("on")) return;
        play(card, [{ transform: "scale(1)" }, { transform: "scale(0.975)", offset: 0.4 }, { transform: "scale(1)" }], 300);
        play(
          card,
          [
            { opacity: 0, transform: "scale(2) rotate(12deg)" },
            { opacity: 1, transform: "scale(0.92) rotate(-14deg)", offset: 0.55 },
            { opacity: 1, transform: "scale(1) rotate(-8deg)" },
          ],
          300,
          { pseudoElement: "::after" },
        );
      }),
    );
  }, true);
  // iPhones only show :active (the button going down) when something listens for touches
  document.addEventListener("touchstart", () => {}, { passive: true });
}

// ---- tags on My characters ------------------------------------------------------------------------------------

const NEW_KEY = "character-forge:new-characters";
const readNew = (): string[] => {
  try {
    const x = JSON.parse(localStorage.getItem(NEW_KEY) ?? "[]");
    return Array.isArray(x) ? x.filter((i) => typeof i === "string") : [];
  } catch {
    return [];
  }
};
const writeNew = (ids: string[]) => {
  try {
    localStorage.setItem(NEW_KEY, JSON.stringify(ids.slice(-50)));
  } catch {
    /* no storage: no tag */
  }
};
/** "New" stays on a character until it's opened for the first time after it was made. Kept on this device. */
export const isNew = (id: string) => readNew().includes(id);
export const markNew = (id: string) => writeNew([...readNew().filter((x) => x !== id), id]);
export const markOpened = (id: string) => {
  const ids = readNew();
  if (ids.includes(id)) writeNew(ids.filter((x) => x !== id));
};

/**
 * A level the DM awarded and the character hasn't taken yet. Joining a session also leaves a suggestion in the same place, always
 * the session's own level, so that one doesn't count.
 */
export const dmAwarded = (award: number | null | undefined, level: number, sessionLevel: number | null | undefined) => !!award && award > level && award !== sessionLevel;

// ---- embers --------------------------------------------------------------------------------------------------

/** How strong the embers behind the hero are: few and slow at level 1, many and bright at the top level. */
export function emberLook(level: number, maxLevel: number) {
  const p = Math.max(0, Math.min(1, (level - 1) / Math.max(1, maxLevel - 1)));
  return { count: 14 + 50 * p, speed: 36 + 54 * p, alpha: 0.42 + 0.53 * p, size: 1 + 0.4 * p };
}
