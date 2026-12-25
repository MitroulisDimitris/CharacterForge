// What he does once somebody found him in Settings (docs/easter-eggs.md; the finding is in find.ts). Plain DOM in one layer
// over the page: React never sees it, and `stop` puts everything back.
import "./eggs.css";
import { startChase, type Chase } from "./chase";
import type { Egg } from "./find";
import { loadSong } from "./song";
import { playSong, songVolume, songWaits, stopSong, thud, wake } from "./sound";
import kanye from "./kanye.webp";

const RATIO = 655 / 526;
const STOP = "stop";
let layer: HTMLDivElement | null = null;
/** Goes up on every start and stop: whatever belongs to an older run ends by itself. */
let run = 0;
let live = false;
let over = () => {};
let tap: ((x: number, y: number) => void) | null = null;

// ---- helpers. All sizes are the page's own pixels: App size zooms the page, the screen's pixels are divided by it.
const W = () => layer!.clientWidth, H = () => layer!.clientHeight, M = () => Math.min(W(), H());
const zoom = () => layer!.getBoundingClientRect().width / layer!.offsetWidth || 1;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const one = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const box = (e: Element) => {
  const r = e.getBoundingClientRect(), z = zoom();
  return { x: r.x / z, y: r.y / z, w: r.width / z, h: r.height / z };
};
const wait = (ms: number) => {
  const r = run;
  return new Promise<void>((ok, no) => setTimeout(() => (r === run ? ok() : no(STOP)), ms));
};
const linear = (t: number) => t, out = (t: number) => 1 - (1 - t) ** 3, inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), fall = (t: number) => t * t;
/** Runs f(0…1) for ms; `stopped` ends it early (resolves false). */
const tween = (ms: number, f: (t: number) => void, ease = linear, stopped?: () => boolean) => {
  const r = run;
  return new Promise<boolean>((ok, no) => {
    const t0 = performance.now();
    const step = (n: number) => {
      if (r !== run) return no(STOP);
      if (stopped?.()) return ok(false);
      const t = Math.min(1, Math.max(0, n - t0) / ms);
      f(ease(t));
      if (t < 1) requestAnimationFrame(step);
      else ok(true);
    };
    requestAnimationFrame(step);
  });
};
const add = (cls: string, par: HTMLElement = layer!) => {
  const e = document.createElement("div");
  e.className = cls;
  par.append(e);
  return e;
};
const him = (w: number, hot = false, par?: HTMLElement) => {
  const e = add("egg-him" + (hot ? " hot" : ""), par);
  e.style.width = w + "px";
  e.style.transform = "translate(-9999px,0)";
  return e;
};
/** Puts his middle at x, y. */
const put = (e: HTMLElement, x: number, y: number, rot = 0, s = 1) => {
  const w = parseFloat(e.style.width);
  e.style.transform = `translate(${x - w / 2}px,${y - w / RATIO / 2}px) rotate(${rot}deg) scale(${s})`;
};
const jolt = (e: Element, p = 5) => e.animate({ translate: ["0 0", `${-p}px ${p}px`, `${p}px ${-p * 0.5}px`, `${-p * 0.4}px 0`, "0 0"] }, 220);
const hit = (e: HTMLElement) =>
  new Promise<boolean>((ok) =>
    e.addEventListener("pointerdown", (v) => {
      v.stopPropagation();
      ok(true);
    }, { once: true }),
  );
const page = () => document.querySelector<HTMLElement>(".hero-shell")!;
const panel = () => document.querySelector<HTMLElement>(".set-panel")!;
const inView = (e: Element) => {
  const r = box(e);
  return r.w > 0 && r.h > 0 && r.x >= 0 && r.y >= 0 && r.x + r.w <= W() && r.y + r.h <= H();
};
const under = (x: number, y: number) => document.elementsFromPoint(x * zoom(), y * zoom());
/** Taps are for him, not for the page. */
const block = () => {
  layer!.classList.add("blocks");
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

/** The way out of what doesn't end by itself. */
function door() {
  if (layer!.querySelector(".egg-door")) return;
  const d = document.createElement("button");
  d.type = "button";
  d.className = "egg-door";
  d.setAttribute("aria-label", "Way out");
  d.append(document.createElement("i"));
  d.addEventListener("pointerdown", (e) => e.stopPropagation());
  d.onclick = () => {
    tap = null;
    d.classList.add("open");
    thud(110, 0.4, 0.3);
    void wait(480).then(() => stop(), () => {});
  };
  layer!.append(d);
  d.animate({ transform: ["translateY(110%)", "none"] }, { duration: 500, easing: "ease-out" });
  if (layer!.classList.contains("blocks")) d.focus({ preventScroll: true });
  thud(90, 0.4, 0.3);
}

type Side = "panel" | "bottom" | "left" | "right" | "top";
/** He looks round an edge: a box that ends at that edge, and he slides out of it. */
function peeker(side: Side, w: number) {
  const t = box(panel()), edge = add("egg-edge"), h = w / RATIO;
  edge.style.width = W() + "px";
  edge.style.height = (side === "panel" ? t.y : H()) + "px";
  const k = him(w, true, edge), y = rnd(0.3, 0.75) * H(), lean = rnd(-6, 6);
  const x = side === "panel" ? t.x + rnd(0.15, 0.85) * t.w : rnd(0.2, 0.8) * W();
  type Spot = [number, number, number];
  const spots: Record<Side, [Spot, Spot]> = {
    panel: [[x, t.y + h * 0.55, 0], [x, t.y + h * 0.5 - Math.min(h * 0.72, t.y - 6), lean]],
    bottom: [[x, H() + h * 0.6, 0], [x, H() - h * 0.22, lean]],
    left: [[-h * 0.7, y, 90], [h * 0.22, y, 80]],
    right: [[W() + h * 0.7, y, -90], [W() - h * 0.22, y, -80]],
    top: [[x, -h * 0.6, 180], [x, h * 0.28, 180 + lean]],
  };
  const [hid, shown] = spots[side];
  const go = (a: Spot, b: Spot, ms: number, ease: (t: number) => number) => tween(ms, (q) => put(k, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q), ease);
  return {
    k,
    show: (ms: number) => go(hid, shown, ms, out),
    hide: async (ms: number) => {
      await go(shown, hid, ms, fall);
      edge.remove();
    },
  };
}

// ---- 5 taps on the title: every tap throws one
async function throwing() {
  block();
  type Body = { e: HTMLElement; r: number; x: number; y: number; vx: number; vy: number; a: number; va: number; free: boolean };
  const all: Body[] = [];
  let n = 0;
  const toss = (x: number, y: number) => {
    const w = M() * rnd(0.2, 0.32), b: Body = { e: him(w), r: (w / RATIO) * 0.47, x, y, vx: 0, vy: 0, a: 0, va: 0, free: false };
    const x0 = W() / 2 + rnd(-0.2, 0.2) * W(), y0 = H() * 1.25, big = rnd(2.2, 3), spin = rnd(-300, 300);
    all.push(b);
    if (++n === 3) door();
    if (all.length > 45) all.shift()!.e.remove();
    tween(230, (t) => put(b.e, x0 + (x - x0) * t, y0 + (y - y0) * t - Math.sin(t * Math.PI) * H() * 0.08, spin * (1 - t), big + (1 - big) * t)).then(
      () => {
        thud(rnd(120, 190));
        const struck = under(x, y).map((e) => e.closest(".set-row, .settings [role=tab], .settings-title, .main-nav-link, .drawer-title")).find(Boolean);
        if (struck) jolt(struck);
        Object.assign(b, { free: true, vx: rnd(-160, 160), vy: rnd(-180, -60), va: rnd(-220, 220) });
      },
      () => {},
    );
  };
  const step = (h: number) => {
    const free = all.filter((b) => b.free);
    for (const b of free) {
      b.vy += H() * 3.2 * h;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.a += b.va * h;
    }
    // they push each other apart, so they pile up
    for (let i = 0; i < free.length; i++)
      for (let j = i + 1; j < free.length; j++) {
        const a = free[i], b = free[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, deep = a.r + b.r - d;
        if (deep <= 0) continue;
        const nx = dx / d, ny = dy / d, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, p = v < 0 ? -v * 0.6 : 0;
        for (const [q, s] of [[a, -1], [b, 1]] as const) {
          q.x += s * nx * deep * 0.45;
          q.y += s * ny * deep * 0.45;
          q.vx = (q.vx + s * nx * p) * 0.99;
          q.vy += s * ny * p;
          q.va *= 0.96;
        }
      }
    for (const b of free) {
      if (b.y > H() - b.r) {
        if (b.vy > H() * 0.5) thud(80, 0.15, 0.1);
        b.y = H() - b.r;
        b.vy *= -0.32;
        b.vx *= 0.985;
        b.va += ((b.vx / b.r) * 57 - b.va) * 0.2;
      }
      if (b.x < b.r) (b.x = b.r), (b.vx = Math.abs(b.vx) * 0.5);
      if (b.x > W() - b.r) (b.x = W() - b.r), (b.vx = -Math.abs(b.vx) * 0.5);
    }
  };
  let last = performance.now();
  const mine = run;
  const frame = (now: number) => {
    if (mine !== run) return;
    const d = Math.min(0.033, Math.max(0, now - last) / 1000);
    last = now;
    step(d / 2);
    step(d / 2);
    for (const b of all) if (b.free) put(b.e, b.x, b.y, b.a);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  toss(W() * 0.5, H() * 0.4);
  tap = toss;
}

// ---- half a minute of nothing: he stares, then peekaboo. The page stays usable: he came uninvited.
const signs = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
/** Resolves at the next sign of life. */
const moved = () =>
  new Promise<void>((ok) => {
    const yes = () => {
      signs.forEach((s) => window.removeEventListener(s, yes, true));
      ok();
    };
    signs.forEach((s) => window.addEventListener(s, yes, { capture: true, passive: true }));
  });

async function peekaboo(waits: boolean) {
  let hits = 0, missed = 0, stay = 1500, last: Side = "bottom";
  if (waits) {
    const p = peeker("bottom", M() * 0.45), tapped = hit(p.k);
    await p.show(1500);
    if (await Promise.race([tapped, moved().then(() => wait(900)).then(() => false)])) hits++, thud(240, 0.6);
    await p.hide(160);
    await wait(600);
  }
  door();
  while (hits < 6 && missed < 3) {
    const room = box(panel()).y, sides: Side[] = room > 90 && room < H() * 0.8 ? ["panel", "bottom", "left", "right", "top"] : ["bottom", "left", "right", "top"];
    last = one(sides.filter((s) => s !== last));
    const p = peeker(last, M() * rnd(0.38, 0.5)), tapped = hit(p.k);
    await p.show(260);
    const got = await Promise.race([tapped, wait(stay).then(() => false)]);
    if (got) {
      hits++;
      missed = 0;
      stay *= 0.82;
      thud(240, 0.6);
      p.k.animate({ scale: ["1", "1.15 .7", "1"] }, 180);
      await wait(150);
    } else missed++;
    await p.hide(got ? 130 : 260);
    await wait(rnd(250, 900));
  }
  if (hits < 6) return stop();
  await wait(900);
  await jumpscare(1700);
}

// ---- past the biggest size: right in front of you, at once
async function jumpscare(ms = 3800) {
  block();
  layer!.querySelector(".egg-door")?.remove();
  await Promise.race([loadSong(), wait(1500)]); // the song has to be there with him
  const w = M() * 1.5, b = him(w), y = Math.max(H() * 0.6, H() - w / RATIO / 2 + 4); // never floating above the bottom edge
  thud(60, 0.9, 0.6);
  await tween(140, (t) => put(b, W() / 2, y, 0, 0.05 + 0.95 * t), out);
  for (const e of [layer!, panel()]) e.animate({ translate: ["0 0", "-9px 7px", "8px -6px", "-6px -4px", "4px 5px", "0 0"] }, 330);
  await wait(ms);
  await tween(260, (t) => put(b, W() / 2, y + H() * 1.4 * t), fall);
  stop();
}

// ---- …or the thief: he takes one button. It always comes back.
async function thief() {
  block();
  const b = one([...panel().querySelectorAll<HTMLElement>(".set-seg button, .set-size button")].filter(inView));
  if (!b) return jumpscare();
  const t = box(b), w = Math.max(120, M() * 0.36), k = him(w, true), side = one([1, -1]);
  const from = side > 0 ? W() + w : -w, x = t.x + t.w / 2, y = t.y + t.h / 2 - (w / RATIO) * 0.3;
  let caught = false, loot: HTMLElement | null = null;
  const isCaught = () => caught;
  void hit(k).then(() => (caught = true));
  const walk = (a: number, c: number, ms: number) =>
    tween(ms, (q) => {
      const s = (q * ms) / 130;
      put(k, a + (c - a) * q, y - Math.abs(Math.sin(s)) * w * 0.05, Math.sin(s) * 5);
    }, linear, isCaught);
  const hold = (par: HTMLElement, top: string) => {
    loot = add("egg-loot", par);
    loot.textContent = b.textContent;
    loot.style.cssText = `left:50%;top:${top};translate:-50% -50%;width:${t.w}px;height:${t.h}px`;
  };
  const home = async () => {
    const l = loot!, f = box(l);
    l.style.cssText = `left:0;top:0;width:${t.w}px;height:${t.h}px`;
    layer!.append(l);
    thud(260);
    await tween(380, (q) => (l.style.transform = `translate(${f.x + (t.x - f.x) * q}px,${f.y + (t.y - f.y) * q - Math.sin(q * Math.PI) * 60}px) rotate(${q * 360}deg)`), inOut);
    l.remove();
    b.removeAttribute("data-egg-gone");
    jolt(b.parentElement!, 3);
  };
  if (await walk(from, x, 1100)) await wait(380);
  if (!caught) {
    hold(k, "80%");
    b.setAttribute("data-egg-gone", "");
    thud(200);
    await wait(420);
    await walk(x, from, 900);
  }
  if (isCaught()) {
    if (loot) await home();
    else thud(240);
    const f = box(k), s = Math.sign(from);
    await tween(420, (q) => put(k, f.x + f.w / 2 + s * q * (W() + w), f.y + f.h / 2 - Math.sin(q * 3) * 60, s * q * 400));
  } else {
    k.remove();
    // he shows off with it; the third time he gives it back by himself
    for (let i = 0, got = false; i < 3 && !got; i++) {
      await wait(rnd(500, 1100));
      const p = peeker(one<Side>(["left", "right", "bottom"]), w * 1.1), tapped = hit(p.k);
      hold(p.k, "62%");
      await p.show(300);
      got = await Promise.race([tapped, wait(2300).then(() => false)]);
      if (got || i === 2) await home();
      await p.hide(180);
    }
  }
  stop();
}

// ---- can't make up your mind about Motion: he moves the furniture
async function furniture() {
  block();
  const c = panel(), t = box(c), w = Math.max(170, M() * 0.52), edge = w * 0.29, x = t.x - edge, total = W() - t.x + 40, k = him(w);
  const y = Math.min(t.y + t.h * 0.55, H() * 0.65); // a long card: where you can see him
  c.style.transformOrigin = `50% ${y - t.y}px`;
  const shift = (m: number, r: number) => (c.style.transform = `translateX(${m}px) rotate(${r}deg)`);
  await tween(900, (q) => put(k, -w + (x + w) * q, y - Math.abs(Math.sin(q * 9)) * 8, Math.sin(q * 9) * 4));
  await wait(700);
  let moved = 0;
  for (const part of [0.05, 0.13, 1]) {
    const a = moved, b = total * part, last = part === 1;
    if (!last) await tween(200, (q) => put(k, x + a - 14 * q, y, -6 * q)); // a step back, then the shove
    thud(90, 0.6, 0.25);
    await tween(last ? 900 : 300, (q) => {
      const m = a + (b - a) * q;
      put(k, x + m, y, 8 * (1 - q));
      shift(m, (last ? 4 : 1.5) * q);
    }, last ? inOut : out);
    moved = b;
    await wait(last ? 200 : 650);
  }
  k.remove();
  await wait(900);
  const big = him(M() * 0.95), rise = (q: number) => put(big, W() / 2, H() + M() * (0.42 - 0.76 * q));
  await tween(1400, rise, inOut);
  await wait(2200);
  await tween(500, (q) => rise(1 - q), inOut);
  big.remove();
  await wait(500);
  const k2 = him(w), rx = t.x + t.w + edge;
  await tween(1100, (q) => {
    const m = total * (1 - q);
    put(k2, rx + m, y, -Math.sin(q * 10) * 4);
    shift(m, 2.5 + Math.sin(q * 10) * (1 - q));
  }, out);
  thud();
  await wait(400);
  await tween(700, (q) => put(k2, rx + q * W(), y, q * 6));
  stop(true); // over, but the card stays crooked until you straighten it
  c.style.cursor = "pointer";
  c.addEventListener("pointerdown", () => {
    if (!c.style.transform) return;
    straighten();
    c.animate({ transform: ["rotate(2.5deg)", "rotate(-1deg)", "none"] }, 260);
    thud(180, 0.3);
  }, { once: true });
}
function straighten() {
  document.documentElement.classList.remove("egg-clip");
  const c = panel();
  if (c) c.style.transform = c.style.transformOrigin = c.style.cursor = "";
}

// ---- call yourself Ye: the chase (PC), then everything is him
async function everything() {
  block();
  const all = [...page().querySelectorAll<HTMLElement>("button, a, input, strong, p, h1, .brand, .drawer-title, .main-nav-link")].filter((e) => inView(e) && !e.hidden);
  for (const [, e] of all.map((e) => [Math.random(), e] as const).sort((a, b) => a[0] - b[0])) {
    e.setAttribute("data-egg-ye", "");
    e.animate({ scale: ["1", "2.1", "1.5"] }, 200);
    thud(rnd(120, 260), 0.4);
    await wait(Math.min(75, 2200 / all.length));
  }
  tap = (x, y) => {
    const e = under(x, y).find((e) => e.hasAttribute("data-egg-ye"));
    if (!e) return;
    jolt(e);
    thud(rnd(120, 260), 0.4);
  };
  await wait(700);
  door();
}

let game: Chase | null = null;
let locked = false;
const canChase = () => W() >= 700 && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const grab = () => {
  if (document.pointerLockElement || !layer) return;
  try {
    void (layer.requestPointerLock() as Promise<void> | undefined)?.catch?.(() => {});
  } catch {
    /* the arrow keys turn too */
  }
};
function endGame() {
  game?.stop();
  game = null;
  held.clear();
  if (document.pointerLockElement) document.exitPointerLock();
}
async function chase() {
  block();
  if (!canChase()) return everything();
  const face = new Image();
  face.src = kanye;
  grab();
  await face.decode().catch(() => {});
  await wait(0);
  const k = Math.min(0.6, Math.sqrt(220_000 / (W() * H()))), w = Math.round((W() * k) / 8) * 8, h = Math.round((H() * k) / 8) * 8;
  const canvas = document.createElement("canvas"), first = snapshot(w, h), mine = run;
  canvas.className = "egg-game";
  canvas.onclick = grab;
  layer!.append(canvas);
  await new Promise<void>((ok, no) => {
    game = startChase({ canvas, W: w, H: h, page: first, face, volume: songVolume, ended: () => (mine === run ? ok() : no(STOP)) });
    if (import.meta.env.DEV) (window as { eggGame?: Chase }).eggGame = game; // for scripts/qa-eggs.mjs
  });
  endGame();
  canvas.remove();
  songVolume(1);
  await everything();
}
/** The Settings page as a small picture: what the bad video starts from. */
function snapshot(w: number, h: number) {
  const c = document.createElement("canvas"), x = c.getContext("2d")!, k = w / W();
  c.width = w;
  c.height = h;
  x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg") || "#110e0c";
  x.fillRect(0, 0, w, h);
  x.textBaseline = "middle";
  for (const e of page().querySelectorAll<HTMLElement>("*")) {
    const r = box(e);
    if (!r.w || !r.h || r.y > H() || r.y + r.h < 0) continue;
    const css = getComputedStyle(e);
    if (css.visibility === "hidden") continue;
    if (!/^rgba\(.*, 0\)$|^transparent$/.test(css.backgroundColor)) {
      x.fillStyle = css.backgroundColor;
      x.fillRect(r.x * k, r.y * k, r.w * k, r.h * k);
    }
    const text = e.childElementCount ? "" : e.textContent;
    if (!text) continue;
    x.font = `${css.fontWeight} ${parseFloat(css.fontSize) * k}px ${css.fontFamily}`;
    x.fillStyle = css.color;
    x.fillText(text, (r.x + parseFloat(css.paddingLeft)) * k, (r.y + r.h / 2) * k);
  }
  return c;
}
const KEYS: Record<string, ["go" | "side" | "turn" | "jump", number]> = {
  KeyW: ["go", 1], ArrowUp: ["go", 1], KeyS: ["go", -1], ArrowDown: ["go", -1], KeyA: ["side", -1], KeyD: ["side", 1], ArrowLeft: ["turn", -1], ArrowRight: ["turn", 1], Space: ["jump", 1],
};
const held = new Set<string>();
function steer() {
  if (!game) return;
  Object.assign(game.input, { go: 0, side: 0, turn: 0, jump: 0 });
  for (const c of held) game.input[KEYS[c][0]] += KEYS[c][1];
}

// ---- listening, only while he's around
function keydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    return stop();
  }
  if (e.ctrlKey || e.metaKey || e.altKey || !layer?.classList.contains("blocks")) return;
  if (game && KEYS[e.code]) {
    held.add(e.code);
    steer();
  }
  // the page underneath must not hear Enter, Space or Tab; the door does
  if (!layer.contains(document.activeElement) || e.key === "Tab" || game) if (!/^F\d+$/.test(e.key)) e.preventDefault();
}
function keyup(e: KeyboardEvent) {
  if (held.delete(e.code)) steer();
}
function letGo() {
  held.clear();
  steer();
}
function lockChange() {
  const had = locked;
  locked = !!document.pointerLockElement;
  if (had && !locked && game) stop(); // Esc gives the mouse back and ends it
}
function look(e: MouseEvent) {
  if (locked && game) game.input.look += Math.max(-120, Math.min(120, e.movementX)) * 0.0032;
}
/** He came by himself, so the browser kept the song quiet: the first touch starts it. */
function firstTouch() {
  if (!songWaits()) return;
  wake();
  void playSong();
}
const hidden = () => document.hidden && stop();
const still = (e: Event) => layer?.classList.contains("blocks") && e.preventDefault();
function listen(on: boolean) {
  const f = on ? "addEventListener" : "removeEventListener";
  window[f]("keydown", keydown as EventListener, true);
  window[f]("keyup", keyup as EventListener);
  window[f]("blur", letGo);
  window[f]("pointerdown", firstTouch, true);
  window[f]("wheel", still, { passive: false, capture: true } as AddEventListenerOptions);
  document[f]("pointerlockchange", lockChange);
  document[f]("mousemove", look as EventListener);
  document[f]("visibilitychange", hidden);
}

const ACTS: Record<Egg, (waits: boolean) => Promise<void>> = { chase, scare: () => jumpscare(), thief, peek: peekaboo, push: furniture, throw: throwing };

export function play(egg: Egg, { waits = false, done }: { waits?: boolean; done: () => void }) {
  stop();
  if (!panel()) return done();
  layer = document.createElement("div");
  layer.className = "egg";
  layer.addEventListener("pointerdown", (e) => tap?.(e.clientX / zoom(), e.clientY / zoom()));
  document.body.append(layer);
  document.documentElement.classList.add("egg-clip");
  live = true;
  over = done;
  listen(true);
  void playSong();
  ACTS[egg](waits).catch((e) => {
    if (e === STOP) return;
    stop();
    throw e;
  });
}

/** Back to plain Settings. `crooked`: leave the card as he left it. */
export function stop(crooked = false) {
  run++;
  tap = null;
  if (!crooked) straighten();
  if (!live) return;
  live = false;
  endGame();
  locked = false;
  listen(false);
  stopSong();
  layer?.remove();
  layer = null;
  for (const a of ["data-egg-ye", "data-egg-gone"]) document.querySelectorAll(`[${a}]`).forEach((e) => e.removeAttribute(a));
  over();
}
