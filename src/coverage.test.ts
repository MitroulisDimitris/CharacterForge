import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { RULE_BOOK } from "./wiki";

// Task 9 (docs/wiki-complete.md, docs/wiki-coverage.md): what the Wiki holds from each book never goes down.
// Raise a number here when a step adds pages; a drop means something was lost.
const json = <T,>(f: string) => JSON.parse(readFileSync(f, "utf-8")) as T;
const perBook = (b: string) => RULE_BOOK.filter((p) => p.book === b).length;

describe("the Wiki's coverage of the books never drops (task 9)", () => {
  it("Rules pages per book", () => {
    expect(perBook("PHB14")).toBeGreaterThanOrEqual(88);
    expect(perBook("XGE")).toBeGreaterThanOrEqual(84);
    expect(perBook("TCE")).toBeGreaterThanOrEqual(56);
    expect(perBook("DMG")).toBeGreaterThanOrEqual(236);
    expect(perBook("MM")).toBeGreaterThanOrEqual(21);
  });

  it("DMG pages cover the whole of pp. 9-98 (8.5): every chapter keeps its pages", () => {
    const inRange = RULE_BOOK.filter((p) => p.book === "DMG" && p.page >= 9 && p.page <= 98);
    expect(inRange.length).toBeGreaterThanOrEqual(87);
    for (const ch of ["A World of Your Own (DMG)", "Creating a Multiverse (DMG)", "Creating Adventures (DMG)", "Creating NPCs (DMG)"])
      expect(inRange.filter((p) => p.chapter === ch).length, ch).toBeGreaterThanOrEqual(11);
  });

  it("spells, monsters, items and feats with their text", () => {
    expect(Object.keys(json<Record<string, unknown>>("public/spell-text-2014.json")).length).toBeGreaterThanOrEqual(364);
    expect(json<unknown[]>("public/srd-monsters.json").length).toBeGreaterThanOrEqual(322);
    expect(json<unknown[]>("public/mm-monsters.json").length).toBeGreaterThanOrEqual(111);
    expect(json<unknown[]>("public/srd-items.json").length).toBeGreaterThan(0);
    const texts = Object.keys(json<Record<string, unknown>>("public/wiki-text-2014.json"));
    const n = (p: string) => texts.filter((k) => k.startsWith(p)).length;
    expect(n("rule:")).toBeGreaterThanOrEqual(485);
    expect(n("sub:")).toBeGreaterThanOrEqual(101);
    expect(n("feat:")).toBeGreaterThanOrEqual(72);
    expect(n("class:")).toBeGreaterThanOrEqual(13);
  });
});
