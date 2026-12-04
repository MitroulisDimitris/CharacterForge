// The 4th- and 5th-level spells (task 3 of docs/levels-6-10.md): data from scripts/spells45.py, lists read off the book
// pages, full text in public/spell-text-2014.json. The list checks against the books are scripts/listcheck*.py.
import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { freshCharacter2014 } from "./character";
import { deriveCharacter } from "./derive";
import { SUBCLASS_SPELLS_7_9 } from "./data2014/tables";
import { RULES } from "./rules";

const R = RULES["2014"];
const text = JSON.parse(readFileSync("public/spell-text-2014.json", "utf8")) as Record<string, { text: unknown[]; book: string; page?: number }>;
const on = (cls: string, lvl: number) => R.spells.filter((s) => s.level === lvl && (cls === "sorcerer" ? s.sorcerer : (s.lists ?? []).some((l) => l.split("@")[0] === cls)));
const titled = (n: string) => n.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(Of|And|The|With|From)\b/g, (w) => w.toLowerCase());

describe("4th- and 5th-level spells (2014)", () => {
  it("every class list that reaches them has them (counts from the book lists)", () => {
    // PHB + Xanathar's + Tasha's, counted on the pages
    const want: Record<string, [number, number]> = { bard: [10, 19], cleric: [10, 16], druid: [23, 19], paladin: [7, 8], ranger: [8, 7], sorcerer: [16, 19], warlock: [10, 14], wizard: [34, 36] };
    for (const [cls, [four, five]] of Object.entries(want)) {
      expect(on(cls, 4).length, `${cls} 4th`).toBe(four);
      expect(on(cls, 5).length, `${cls} 5th`).toBe(five);
    }
  });

  it("each one has its full book text and a book page", () => {
    for (const s of R.spells.filter((x) => x.level >= 4)) {
      const t = text[s.name];
      expect(t, s.name).toBeTruthy();
      expect(t.text.length, s.name).toBeGreaterThan(0);
      expect(t.page, s.name).toBeGreaterThan(0);
    }
  });

  it("every subclass spell of 7th and 9th level is in the app", () => {
    const names = new Set(R.spells.map((s) => s.name.toLowerCase()));
    for (const subs of Object.values(SUBCLASS_SPELLS_7_9))
      for (const lv of Object.values(subs)) for (const list of Object.values(lv)) for (const n of list ?? []) expect(names.has(n.toLowerCase()), titled(n)).toBe(true);
  });

  it("a wizard can put 4th- and 5th-level spells in the spellbook at 9th level, not before", () => {
    const base = { ...freshCharacter2014(), name: "W", cls: "wizard", species: "human14", background: "sage14" };
    const book = ["Cone of Cold", "Polymorph"];
    const at = (level: number) => deriveCharacter({ ...base, level, spellbook: book, prepared: book }, ["PHB14", "XGE", "TCE"]).warnings.map((w) => w.text);
    expect(at(9).filter((t) => /Cone of Cold|Polymorph/.test(t))).toEqual([]);
    expect(at(7).some((t) => t.includes("Cone of Cold"))).toBe(true);
  });
});
