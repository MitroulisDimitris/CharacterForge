import { describe, expect, it } from "vitest";
import { findRanges, makeQuery, prefixDistance, searchFilter, searchList } from "./search";

const names = ["Goblin", "Hobgoblin", "Fireball", "Fire Bolt", "Magic Missile", "Dire Wolf", "Wolf", "Owlbear", "Άρης"];
const find = (q: string) => searchList(names, q, (x) => x);

describe("typo-tolerant search", () => {
  it("finds exact matches as before, and only those", () => {
    expect(find("gob")).toEqual(["Goblin", "Hobgoblin"]);
    expect(find("fire")).toEqual(["Fireball", "Fire Bolt"]);
    expect(find("wolf")).toEqual(["Dire Wolf", "Wolf"]);
    expect(find("")).toEqual(names);
  });
  it("forgives typos when nothing matches exactly", () => {
    expect(find("gobiln")[0]).toBe("Goblin");
    expect(find("firbal")).toContain("Fireball");
    expect(find("magic misile")).toEqual(["Magic Missile"]);
    expect(find("majic missle")).toEqual(["Magic Missile"]);
    expect(find("owlbaer")).toEqual(["Owlbear"]);
    expect(find("αρισ")).toEqual(["Άρης"]);
  });
  it("shows only the closest typo matches", () => {
    expect(searchList(["Mobile", "Goblin"], "gobiln", (x) => x)).toEqual(["Goblin"]);
    expect(searchList(["Mobile"], "gobiln", (x) => x)).toEqual(["Mobile"]);
  });
  it("matches half-typed words with a typo", () => {
    expect(find("firb")).toContain("Fireball");
  });
  it("keeps short words exact", () => {
    expect(find("gbo")).toEqual([]);
    expect(find("xyzzy")).toEqual([]);
  });
  it("ranks closer typo matches first", () => {
    expect(searchList(["Goblin Boss", "Goblin"], "gobiln", (x) => x)).toEqual(["Goblin Boss", "Goblin"]);
    expect(searchList(["Magic Mouth", "Magic Missile"], "magic misile", (x) => x)).toEqual(["Magic Missile"]);
    expect(searchList(["Wolves", "Wolf"], "wolff", (x) => x)[0]).toBe("Wolf");
  });
  it("searchFilter works as a predicate over a pool", () => {
    const test = searchFilter("owlbaer", names, (x) => x);
    expect(names.filter(test)).toEqual(["Owlbear"]);
    expect(names.filter(searchFilter("", names, (x) => x))).toEqual(names);
  });
  it("searches several fields", () => {
    const Q = makeQuery("invisble");
    // Found only in the text: ranked after anything found by name.
    expect(Q.fuzzy(["Cloak of Elvenkind", "you become invisible"])).toBe(101);
    expect(Q.fuzzy(["Invisible Stalker", "a monster"])).toBe(1);
    expect(Q.exact(["Cloak", "invisible"])).toBe(false);
  });
  it("prefixDistance counts swaps once", () => {
    expect(prefixDistance("gobiln", "goblin", 2)).toBe(1);
    expect(prefixDistance("goblin", "goblin", 0)).toBe(0);
    expect(prefixDistance("zzzz", "goblin", 1)).toBe(Infinity);
  });
  it("findRanges gives exact spots, else typo runs", () => {
    expect(findRanges("Aldo lies. ALDO hides", "aldo")).toEqual([
      { from: 0, to: 4 },
      { from: 11, to: 15 },
    ]);
    const t = "We met the necromancer at dawn";
    expect(findRanges(t, "necromacner").map((r) => t.slice(r.from, r.to))).toEqual(["necromancer"]);
    expect(findRanges(t, "met teh").map((r) => t.slice(r.from, r.to))).toEqual([]);
    expect(findRanges(t, "the necromacner").map((r) => t.slice(r.from, r.to))).toEqual(["the necromancer"]);
  });
});
