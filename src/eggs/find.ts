// Easter eggs in Settings (user, 2026-12-25; docs/easter-eggs.md): where they hide. Only the finding is here and comes with the
// page; what happens then (`show.ts`, the chase, the picture, the song) loads when somebody is getting warm.
import { useEffect, useMemo, useRef } from "react";
import { calm, deviceStill } from "../look";
import { loadSong } from "./song";
import { wake } from "./sound";

export type Egg = "chase" | "scare" | "thief" | "peek" | "push" | "throw";

const IDLE = 30_000;
const load = () => import("./show");
/** The first time past the biggest size it's the jumpscare, then the two take turns. */
let next: "scare" | "thief" = "scare";

/** Counts quick repeats: how many within `ms` of the first. */
export function quick(ms: number, now = () => performance.now()) {
  let n = 0, first = 0;
  return () => {
    if (!n || now() - first > ms) (n = 0), (first = now());
    return ++n;
  };
}
export const isYe = (name: string) => /^\s*(ye|kanye(\s+west)?)\s*$/i.test(name);

const titles = () => document.querySelectorAll(".settings-title, .settings-page .drawer-title");
const nudge = (frames: PropertyIndexedKeyframes) => titles().forEach((t) => t.animate(frames, 200));

export interface Eggs {
  /** A tap on the word Settings: five quick ones. */
  title: () => void;
  /** Motion was switched: six times in a row. */
  motion: () => void;
  /** + pressed when the app is already at its biggest. The number to show, or null: nothing more to see. */
  bigger: (times: number) => string | null;
  /** The name about to be saved. True: he was called, don't save it. */
  name: (name: string) => boolean;
}

export function useEggs(): Eggs {
  const live = useRef(false);
  const eggs = useMemo(() => {
    const taps = quick(2500), flips = quick(5000);
    const warm = () => void Promise.all([load(), loadSong()]).catch(() => {});
    const start = (egg: Egg, waits = false) => {
      if (live.current || deviceStill()) return;
      live.current = true;
      if (!waits) wake();
      load().then(
        (m) => live.current && m.play(egg, { waits, done: () => (live.current = false) }),
        () => (live.current = false),
      );
    };
    return {
      start,
      warm,
      title: () => {
        if (live.current || deviceStill()) return;
        const n = taps();
        if (n === 3) warm();
        if (n > 2) nudge({ rotate: ["0deg", `${-n}deg`, `${n}deg`, "0deg"] });
        if (n === 5) start("throw");
      },
      motion: () => {
        if (live.current) return;
        const n = flips();
        if (n === 4) warm();
        if (n === 6) start("push");
      },
      bigger: (times: number) => {
        if (live.current || deviceStill()) return null;
        if (times === 1) warm();
        nudge({ scale: ["1", `${1 + times * 0.12}`, "1"] });
        if (times < 4) return ["130%", "160%", "250%"][times - 1];
        start(next);
        next = next === "scare" ? "thief" : "scare";
        return null;
      },
      name: (name: string) => {
        if (!isYe(name) || deviceStill()) return false;
        start("chase");
        return true;
      },
    };
  }, []);

  // Nobody touches anything for half a minute: he comes to look. Once each time the page is opened, and only with full Motion.
  useEffect(() => {
    let timer = 0, seen = false;
    const typing = () => document.activeElement instanceof HTMLInputElement;
    const wait = () => {
      window.clearTimeout(timer);
      if (seen) return;
      timer = window.setTimeout(() => {
        if (document.hidden || live.current || typing() || calm()) return wait();
        seen = true;
        eggs.start("peek", true);
      }, IDLE);
    };
    const signs = ["pointermove", "pointerdown", "keydown", "wheel", "scroll"] as const;
    signs.forEach((s) => window.addEventListener(s, wait, { passive: true, capture: true }));
    wait();
    return () => {
      window.clearTimeout(timer);
      signs.forEach((s) => window.removeEventListener(s, wait, { capture: true }));
      if (live.current) void load().then((m) => m.stop());
      live.current = false;
    };
  }, [eggs]);
  return eggs;
}
