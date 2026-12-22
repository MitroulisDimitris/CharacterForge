// Embers rising behind the hero sidebar in the class colour (docs/alive-plan.md, idea 2): few at level 1, many at the top level.
// A plain 2D canvas (no second WebGL layer beside the Progression tree). It rests when the tab is hidden, when the sidebar is off
// screen and while motion is turned off on the device.
import { useEffect, useRef } from "react";
import { emberLook } from "../alive";
import { calm } from "../look";

interface Ember {
  x: number;
  y: number;
  /** Its own share of the speed and size. */
  k: number;
  sway: number;
  age: number;
  life: number;
}

/** A soft glowing dot, drawn once and stamped for every ember. */
function dot(color: string, light: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, light ? color : "#fff3d8");
  r.addColorStop(0.18, color);
  r.addColorStop(0.45, `${color}44`);
  r.addColorStop(1, `${color}00`);
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return c;
}

export function Embers({ color, level, maxLevel, light }: { color: string; level: number; maxLevel: number; light: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const want = useRef(emberLook(level, maxLevel));
  want.current = emberLook(level, maxLevel);
  useEffect(() => {
    const canvas = cv.current;
    const side = box.current?.parentElement;
    const g = canvas?.getContext("2d");
    if (!canvas || !side || !g || calm() || typeof ResizeObserver === "undefined") return;
    const sprite = dot(color, light);
    const look = { ...want.current };
    const embers: Ember[] = [];
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let seen = true;
    let first = true;
    const spawn = (anywhere: boolean): Ember => {
      const life = 4 + Math.random() * 5;
      return { x: Math.random() * w, y: h * (0.12 + Math.random() * 0.9), k: 0.5 + Math.random(), sway: Math.random() * 7, age: anywhere ? Math.random() * life : 0, life };
    };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 30 || !w) return; // about 30 pictures a second are plenty for slow embers
      const dt = Math.min(0.08, (t - last) / 1000);
      last = t;
      const to = want.current;
      for (const k of ["count", "speed", "alpha", "size"] as const) look[k] += (to[k] - look[k]) * Math.min(1, dt * 1.6);
      // the numbers are for a full-height sidebar; a phone's bar gets its share
      const n = Math.max(6, Math.round(look.count * Math.min(1, (w * h) / (290 * 850))));
      while (embers.length < n) embers.push(spawn(first));
      first = false;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = light ? "source-over" : "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.age += dt;
        e.y -= look.speed * e.k * dt;
        e.x += Math.sin(e.age * 1.3 + e.sway) * 9 * dt;
        if (e.age > e.life || e.y < -8) {
          if (embers.length > n) embers.splice(i, 1);
          else embers[i] = spawn(false);
          continue;
        }
        const p = e.age / e.life;
        const flicker = 0.8 + 0.2 * Math.sin(e.age * 9 + e.sway * 3);
        g.globalAlpha = Math.min(1, p * 6) * (1 - p) ** 0.7 * look.alpha * flicker * (light ? 0.7 : 1);
        const s = (7 + 9 * (e.k - 0.5)) * look.size;
        g.drawImage(sprite, e.x - s / 2, e.y - s / 2, s, s);
      }
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (seen && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const size = new ResizeObserver(() => {
      w = side.clientWidth;
      h = side.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    });
    size.observe(side);
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    view.observe(side);
    document.addEventListener("visibilitychange", run);
    run();
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", run);
    };
  }, [color, light]);
  return (
    <div ref={box} className="embers" aria-hidden="true">
      <canvas ref={cv} />
    </div>
  );
}
