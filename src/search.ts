// Search that forgives typos (user, 2026-11-29: "do searches that tolerate typos anywhere").
//
// Rule: if the query appears as typed (ignoring case and accents) in anything in the list, show
// just those, as before. Only when nothing matches exactly do typo matches show: every word of the
// query must be close to (the start of) some word of the entry. "gobiln" finds Goblin, "magic
// misile" finds Magic Missile, "firbal" finds Fireball, "αρης" finds "Άρης".
//
// How close: words of 1–3 letters must be exact, 4–5 letters may have 1 mistake, 6+ may have 2.
// Entries matched by their first field (the name) come before ones matched only in the rest.
// Only the closest typo matches show ("gobiln" is 1 mistake from Goblin, 2 from Mobile: Goblin only).
// A mistake = a letter missing, extra, wrong, or two letters swapped.

import { fold } from "./text";

type Hay = string | readonly (string | undefined | null)[];

const joinHay = (h: Hay) => (typeof h === "string" ? h : h.filter(Boolean).join(" "));
const WORD = /[\p{L}\p{N}]+/gu;

/** How many mistakes a query word of this length may have. */
export const allowedErrors = (len: number) => (len < 4 ? 0 : len < 6 ? 1 : 2);

/**
 * Fewest mistakes between `q` and `w` or any start of `w` at least as long as `q` (so a half-typed
 * word still matches: "firb" ~ "fire…ball"), or Infinity when more than `max`.
 * Optimal string alignment distance (a swap of two neighbours counts once).
 */
export function prefixDistance(q: string, w: string, max: number): number {
  const n = q.length;
  if (w.length < n - max) return Infinity;
  const m = Math.min(w.length, n + max);
  // rows[j] = distance between q[0..i) and w[0..j)
  let prev2: number[] = [];
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= m; j++) {
      const cost = q[i - 1] === w[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && q[i - 1] === w[j - 2] && q[i - 2] === w[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return Infinity;
    prev2 = prev;
    prev = cur;
  }
  // The whole of q against a start of w no shorter than q (or all of w when w is shorter).
  let best = Infinity;
  for (let j = Math.min(n, m); j <= m; j++) best = Math.min(best, prev[j]);
  return best <= max ? best : Infinity;
}

// Folded text and its words, kept per text (the same texts are searched on every key press).
const cache = new Map<string, { text: string; words: string[] }>();
function prepared(raw: string) {
  let p = cache.get(raw);
  if (!p) {
    const text = fold(raw);
    p = { text, words: [...new Set(text.match(WORD) ?? [])] };
    if (cache.size > 20000) cache.clear();
    cache.set(raw, p);
  }
  return p;
}

/** Added to the score of an entry matched outside its name (fuzzy() % NOT_NAME = its mistakes). */
export const NOT_NAME = 100;

/** A query, ready to test entries against. */
export function makeQuery(q: string) {
  const needle = fold(q.trim());
  const qWords = needle.match(WORD) ?? [];
  return {
    empty: !needle,
    /** The query appears as typed (case and accents aside). */
    exact(h: Hay): boolean {
      return !needle || prepared(joinHay(h)).text.includes(needle);
    },
    /**
     * Total mistakes when every query word is close to a word of the entry, else null. With
     * several fields, a match in the first one (the name) alone ranks ahead of the rest.
     */
    fuzzy(h: Hay): number | null {
      if (typeof h === "string" || h.length < 2) return words(joinHay(h));
      const name = h[0] ? words(h[0]) : null;
      if (name != null) return name;
      const all = words(joinHay(h));
      return all == null ? null : all + NOT_NAME;
    },
  };
  function words(raw: string): number | null {
    if (!qWords.length) return null;
    const p = prepared(raw);
    let total = 0;
    for (const qw of qWords) {
      if (p.text.includes(qw)) continue;
      const max = allowedErrors(qw.length);
      if (!max) return null;
      let best = Infinity;
      for (const w of p.words) {
        const d = prefixDistance(qw, w, Math.min(max, best - 1));
        if (d < best) best = d;
        if (best === 1) break;
      }
      if (best === Infinity) return null;
      total += best;
    }
    return total;
  }
}

/**
 * A test for entries of `pool`: exact matches when there are any, else typo matches.
 * An empty query lets everything through.
 */
export function searchFilter<T>(q: string, pool: readonly T[], text: (x: T) => Hay): (x: T) => boolean {
  const Q = makeQuery(q);
  if (Q.empty) return () => true;
  if (pool.some((x) => Q.exact(text(x)))) return (x) => Q.exact(text(x));
  const min = fewestMistakes(pool.map((x) => Q.fuzzy(text(x))));
  return (x) => {
    const d = Q.fuzzy(text(x));
    return d != null && d % NOT_NAME === min;
  };
}

/** The fewest mistakes among these typo scores (null = no match). */
export function fewestMistakes(scores: (number | null)[]): number {
  let min = Infinity;
  for (const d of scores) if (d != null && d % NOT_NAME < min) min = d % NOT_NAME;
  return min;
}

/** `list` narrowed to `q` (see searchFilter); typo matches found by name come first. */
export function searchList<T>(list: readonly T[], q: string, text: (x: T) => Hay): T[] {
  const Q = makeQuery(q);
  if (Q.empty) return [...list];
  const exact = list.filter((x) => Q.exact(text(x)));
  if (exact.length) return exact;
  const rows = list.map((x, i) => ({ x, i, d: Q.fuzzy(text(x)) }));
  const min = fewestMistakes(rows.map((r) => r.d));
  return rows
    .filter((r): r is { x: T; i: number; d: number } => r.d != null && r.d % NOT_NAME === min)
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((r) => r.x);
}

/**
 * Where `q` is in `text`: every exact spot (case and accents aside), or when there's none, every
 * run of words that matches the query words with typos. Positions are in `text` itself.
 */
export function findRanges(text: string, q: string): { from: number; to: number }[] {
  const needle = fold(q.trim());
  if (!needle) return [];
  const hay = fold(text);
  const out: { from: number; to: number }[] = [];
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) out.push({ from: i, to: i + needle.length });
  if (out.length) return out;
  const qWords = needle.match(WORD) ?? [];
  if (!qWords.length || qWords.every((w) => !allowedErrors(w.length))) return [];
  const words = [...hay.matchAll(WORD)].map((m) => ({ w: m[0], at: m.index! }));
  const close = (qw: string, w: string) => w.includes(qw) || prefixDistance(qw, w, allowedErrors(qw.length)) !== Infinity;
  for (let i = 0; i + qWords.length <= words.length; i++) {
    if (qWords.every((qw, k) => close(qw, words[i + k].w))) {
      const last = words[i + qWords.length - 1];
      out.push({ from: words[i].at, to: last.at + last.w.length });
      i += qWords.length - 1;
    }
  }
  return out;
}
