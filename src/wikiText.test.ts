// Book text for the Wiki's feats (docs/wiki-complete.md task 6): every feat from the books has it (Ability Score
// Improvement isn't a feat in the book), races and backgrounds, checked on the pages (2026-12-04/05).
import { describe, expect, it } from "vitest";
import fs from "fs";
import { RULES } from "./systems/dnd5e/rules";
import { featReq } from "./wiki";

const texts = JSON.parse(fs.readFileSync("public/wiki-text-2014.json", "utf8")) as Record<string, { book: string; page: number; text: unknown[] }>;

describe("wiki book text", () => {
  it("every feat has its text and page", () => {
    const missing = RULES["2014"].feats.filter((f) => f.id !== "asi" && !texts[`feat:${f.id}`]?.text.length).map((f) => f.name);
    expect(missing).toEqual([]);
    for (const [k, v] of Object.entries(texts)) expect(v.page, k).toBeGreaterThan(0);
  });

  it("a feat with a prerequisite starts with it, and no scan slips", () => {
    for (const f of RULES["2014"].feats.filter((x) => x.id !== "asi")) {
      const t = texts[`feat:${f.id}`].text.filter((p): p is string => typeof p === "string");
      if (featReq(f)) expect(t[0], f.name).toMatch(/^Prerequisite: /);
      for (const p of t) expect(p, f.name).not.toMatch(/\b[lI]d\d|\bd[lIO]\d|[~^]|\.\.|CHAPTER|\b(\d) (\d) feet/);
    }
  });

  it("every race and background has its text; the dN tables have all their rows", () => {
    for (const s of RULES["2014"].species) expect(texts[`race:${s.id}`]?.text.length, s.name).toBeGreaterThan(0);
    for (const b of RULES["2014"].backgrounds) expect(texts[`bg:${b.id}`]?.text.length, b.name).toBeGreaterThan(0);
    for (const [k, v] of Object.entries(texts))
      for (const p of v.text as { table?: string[][] }[])
        if (p && typeof p === "object" && p.table && /^d\d+$/.test(p.table[0][0])) expect(p.table.slice(1).reduce((n, r) => { const m = /^(\d+)[-\u2013](\d+)$/.exec(r[0]); return n + (m ? (Number(m[2]) || 100) - Number(m[1]) + 1 : 1); }, 0), `${k} ${p.table[0][1]}`).toBe(Number(p.table[0][0].slice(1)));
  });

  it("subraces are headings in their race's text", () => {
    const heads = (k: string) => (texts[k].text as { head?: string }[]).filter((p) => p && typeof p === "object" && p.head).map((p) => p.head);
    expect(heads("race:dwarf14")).toEqual(["Hill Dwarf", "Mountain Dwarf"]);
    expect(heads("race:elf14")).toEqual(["High Elf", "Wood Elf", "Dark Elf (Drow)"]);
  });
});
