// What a spell's row does while it's pointed at (docs/alive-plan.md, idea 12): fire rises, frost falls, lightning strikes. A small 2D
// canvas behind the row's words, loaded with the first hover (components/ElementFx.tsx). Sizes are CSS pixels.
import type { Element5e } from "./spellElement";

const GLOW: Record<Element5e, string> = { fire: "#ff9a4a", cold: "#9fdcff", bolt: "#b9c8ff", necro: "#b98ae0", holy: "#ffe08a", poison: "#8fd694" };
/** On parchment the same effects are inked: darker colours, painted over instead of adding light. */
const INK: Record<Element5e, string> = { fire: "#d4611a", cold: "#2f7fae", bolt: "#5a55b8", necro: "#7a4aa8", holy: "#c08a10", poison: "#3d8a45" };
/** New bits a second, for a row of 800 × 50. */
const RATE: Record<Element5e, number> = { fire: 70, cold: 30, bolt: 0, necro: 13, holy: 22, poison: 17 };

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

const sprites = new Map<string, HTMLCanvasElement>();
function sprite(color: string, light: boolean): HTMLCanvasElement {
  const key = color + light;
  const had = sprites.get(key);
  if (had) return had;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, light ? color : "#fff");
  r.addColorStop(light ? 0.3 : 0.15, color);
  r.addColorStop(light ? 0.6 : 0.45, color + (light ? "55" : "44"));
  r.addColorStop(1, `${color}00`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  sprites.set(key, c);
  return c;
}

/** Plays while `on()` says so, dies down after, then calls `done`. Returns a stop for when the row goes away. */
export function wake(canvas: HTMLCanvasElement, kind: Element5e, on: () => boolean, done: () => void): () => void {
  const g = canvas.getContext("2d");
  const host = canvas.parentElement;
  if (!g || !host) return done(), () => {};
  const light = document.documentElement.dataset.theme === "light";
  const color = (light ? INK : GLOW)[kind];
  const add: GlobalCompositeOperation = light || kind === "poison" ? "source-over" : "lighter";
  const W = host.clientWidth;
  const H = host.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  g.scale(dpr, dpr);
  const R = Math.random;
  const share = Math.min(3, Math.max(0.4, (W * H) / 40000));
  const k = Math.min(1.7, Math.max(0.8, H / 50));
  const born = (): Bit => {
    const s = R();
    const b = { vx: 0, age: 0 };
    if (kind === "cold") return { ...b, x: R() * W * 1.05 - W * 0.05, y: -6, vx: 12, vy: (16 + R() * 20) * k, life: 2.8, size: 4 + s * 7 };
    if (kind === "holy") return { ...b, x: R() * W, y: H * (0.3 + R() * 0.8), vy: -(7 + R() * 9) * k, life: 2.3, size: 6 + s * 11 };
    if (kind === "necro") return { ...b, x: R() < 0.5 ? -20 : W + 20, y: H * R(), vy: 0, life: 3.6, size: (50 + s * 60) * k };
    if (kind === "poison") return { ...b, x: R() * W, y: H + 8, vy: -(12 + R() * 14) * k, life: 3, size: 4 + s * 9 };
    return { ...b, x: R() * W, y: H + 4, vx: (R() - 0.5) * 16, vy: -(26 + R() * 44) * k, life: 1.2, size: 8 + s * 17 };
  };
  let bits: Bit[] = [];
  let heat = 0;
  let owed = 0;
  let strike = 0;
  let flash = 0;
  let path: [number, number][] = [];
  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
    last = now;
    const t = now / 1000;
    const want = on() ? 1 : 0;
    heat += (want - heat) * Math.min(1, dt * (want ? 6 : 4));
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, W, H);
    if (!want && heat < 0.02) return done();
    raf = requestAnimationFrame(frame);
    // the glow it comes from: the ground for fire, the sky for light and frost
    const top = kind === "holy" || kind === "cold";
    const wash = g.createLinearGradient(0, top ? 0 : H, 0, top ? H : 0);
    wash.addColorStop(0, `${color}55`);
    wash.addColorStop(1, `${color}00`);
    g.globalAlpha = heat * (kind === "fire" ? 0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7) : kind === "bolt" ? 0.45 : 0.7);
    g.fillStyle = wash;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = add;
    if (kind === "bolt") {
      strike -= dt;
      if (strike < 0 && want) {
        // along the row, end to end
        strike = 0.22 + R() * 0.55;
        flash = 1;
        const from = R() * W * 0.55;
        path = [[from, H * R()]];
        for (let x = from; x < Math.min(W, from + W * 0.5); ) path.push([(x += 14 + R() * 26), H * (0.1 + R() * 0.8)]);
      }
      flash -= dt * 4.5;
      if (flash > 0)
        for (const [w, a, c] of [[7, 0.2, color], [3, 0.45, color], [1.2, 1, light ? "#3b3690" : "#fff"]] as [number, number, string][]) {
          g.globalAlpha = flash * a * heat;
          g.lineWidth = w;
          g.strokeStyle = c;
          g.beginPath();
          path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.stroke();
        }
      return;
    }
    owed += RATE[kind] * share * dt * heat;
    for (; owed > 1; owed--) if (want) bits.push(born());
    bits = bits.filter((b) => {
      b.age += dt;
      if (b.age > b.life) return false;
      const f = b.age / b.life;
      if (kind === "necro") {
        b.vx += ((W / 2 - b.x) * 0.3 - b.vx) * dt * 2;
        b.vy = Math.sin(t * 1.5 + b.size) * 9;
      }
      b.x += (b.vx + (kind === "fire" ? Math.sin(t * 6 + b.size * 3) * 14 : kind === "cold" ? Math.sin(t * 1.4 + b.size * 3) * 10 : 0)) * dt;
      b.y += b.vy * dt;
      g.globalAlpha = Math.sin(f * Math.PI) * heat * (kind === "necro" ? (light ? 0.14 : 0.22) : light ? 0.7 : 0.8);
      if (kind === "poison") {
        g.strokeStyle = color;
        g.fillStyle = `${color}33`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(b.x + Math.sin(t * 2 + b.size) * 3, b.y, b.size * 0.6, 0, 7);
        g.fill();
        g.stroke();
      } else {
        const z = kind === "fire" ? b.size * (1 - f * 0.6) : b.size;
        g.drawImage(sprite(kind === "fire" && f > 0.5 ? (light ? "#b82e43" : "#e0485e") : color, light), b.x - z / 2, b.y - z / 2, z, z);
      }
      return true;
    });
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
