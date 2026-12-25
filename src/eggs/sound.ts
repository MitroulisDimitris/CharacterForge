// Sound for the easter eggs: the song and short thuds made here. A browser only lets a page make noise after a touch or a
// key, and an iPhone only from the very element that was played inside that touch: so `wake` runs in the click itself.
import { loadSong } from "./song";

let ctx: AudioContext | null = null;
let el: HTMLAudioElement | null = null;
let turn = 0;
let awake = false;

/** 0.05 s of silence, to unlock the player inside a touch. */
function silence(): string {
  const n = 400, v = new DataView(new ArrayBuffer(44 + n));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"), v.setUint32(4, 36 + n, true), text(8, "WAVEfmt "), v.setUint32(16, 16, true), v.setUint16(20, 1, true), v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true), v.setUint32(28, 8000, true), v.setUint16(32, 1, true), v.setUint16(34, 8, true), text(36, "data"), v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...new Uint8Array(v.buffer)));
}

export function wake() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch {
    /* no sound on this device */
  }
  if (awake) return;
  el ??= new Audio();
  el.src = silence();
  el.play().then(() => (awake = true), () => {});
}

export async function playSong() {
  const mine = ++turn, song = await loadSong();
  if (!song || mine !== turn) return;
  el ??= new Audio();
  el.src = song.url;
  el.loop = true;
  el.volume = 1;
  el.currentTime = song.from;
  await el.play().catch(() => {}); // refused until the first touch: `songWaits` tells, and the next touch tries again
}
export function stopSong() {
  turn++;
  el?.pause();
}
export const songWaits = () => !awake;
/** 0…1. An iPhone keeps its own volume. */
export const songVolume = (v: number) => {
  if (el) el.volume = Math.max(0, Math.min(1, v));
};

export function thud(f = 150, loud = 0.5, long = 0.18) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.3, t + long);
  g.gain.setValueAtTime(loud, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + long);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + long);
}
