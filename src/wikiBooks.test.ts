// The Wiki's book filter (docs/wiki-complete.md task 1): every entry has a book, and the counts per book don't drop.
import { describe, expect, it } from "vitest";
import fs from "fs";
import { localEntries } from "./wiki";
import { bookCode, bookCounts } from "./wikiBooks";
import { withBookSpells, type Spell } from "./lookup";
import { RULES } from "./systems/dnd5e/rules";
import { SPELLS_69 } from "./systems/dnd5e/data2014/spells69";

describe("wiki books", () => {
  it("reads codes and reference lines", () => {
    expect(bookCode("PHB14")).toBe("PHB");
    expect(bookCode("Xanathar's Guide to Everything, page 150")).toBe("XGE");
    expect(bookCode("Tasha's Cauldron of Everything")).toBe("TCE");
    expect(bookCode("Dungeon Master's Guide, page 150")).toBe("DMG");
    expect(bookCode("")).toBeUndefined();
  });

  it("every local Wiki entry has its book", () => {
    const missing = localEntries().filter((e) => !e.book).map((e) => `${e.sec}:${e.id}`);
    expect(missing).toEqual([]);
  });

  it("every spell has its book", () => {
    const srd = JSON.parse(fs.readFileSync("public/srd-spells.json", "utf8")) as Spell[];
    const pages = JSON.parse(fs.readFileSync("public/spell-pages-2014.json", "utf8")) as Record<string, number>;
    const all = withBookSpells(srd.map((x) => (pages[x.name] ? { ...x, book: `Player's Handbook, page ${pages[x.name]}` } : x)), [...RULES["2014"].spells, ...SPELLS_69]);
    const missing = all.filter((s) => !bookCode(s.book)).map((s) => s.name);
    expect(missing).toEqual([]);
    const counts = Object.fromEntries(bookCounts(all, (s) => bookCode(s.book)).map((c) => [c.id, c.count]));
    // Counts per book only grow (task 9): raise these when spells are added.
    expect(counts.PHB).toBeGreaterThanOrEqual(361);
    expect(counts.XGE).toBeGreaterThanOrEqual(95);
    expect(counts.TCE).toBeGreaterThanOrEqual(21);
  });
});
