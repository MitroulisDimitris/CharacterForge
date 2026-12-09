// Hit points past level 1: the average of the hit die unless the player chose to roll that level.
import { describe, expect, it } from "vitest";
import { freshCharacter2014, normalizeCharacter, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { progression5e } from "./progression";

const ALL = ["PHB14", "XGE", "TCE"];
// Barbarian d12 (average 7), CON 14 (+2)
const barb = (patch: Partial<Character> = {}): Character => ({
  ...freshCharacter2014(),
  name: "T",
  cls: "barbarian",
  subclass: "berserker",
  species: "human14",
  background: "soldier14",
  base: { STR: 15, DEX: 10, CON: 14, INT: 8, WIS: 10, CHA: 8 },
  ...patch,
});
const hp = (c: Character) => deriveCharacter(c, ALL).hpMax;

describe("hit points default to the average", () => {
  it("a new character has no rolls and gets 7 + CON per level", () => {
    expect(freshCharacter2014().hpRolls).toEqual([]);
    expect(hp(barb({ level: 2 })) - hp(barb({ level: 1 }))).toBe(9);
    expect(hp(barb({ level: 3 })) - hp(barb({ level: 1 }))).toBe(18);
  });
  it("a roll replaces the average for that level only", () => {
    const avg = hp(barb({ level: 3 }));
    expect(hp(barb({ level: 3, hpRolls: [12, 0] })) - avg).toBe(5);
    expect(hp(barb({ level: 3, hpRolls: [0, 1] })) - avg).toBe(-6);
    expect(hp(barb({ level: 3, hpRolls: [12, 1] })) - avg).toBe(-1);
  });
  it("the breakdown adds up and says which levels were rolled", () => {
    const d = deriveCharacter(barb({ level: 4, hpRolls: [0, 12, 0] }), ALL);
    expect(d.breakdowns.hp.lines.reduce((s, l) => s + l.value, 0)).toBe(d.hpMax);
    expect(d.hpRolled).toEqual([false, true, false]);
    expect(d.hpPerLevel).toEqual([7, 12, 7]);
  });
});

// Saves from before 2026-12-09 carry schema 2 (step 2 → 3 in migrations.ts).
describe("older saves", () => {
  it("'average' (the old default) means no rolls, even with leftover numbers", () => {
    expect(normalizeCharacter({ ...barb(), schema: 2, hpMethod: "average", hpRolls: [4, 4, 4, 4] }, "2014").hpRolls).toEqual([]);
  });
  it("'rolled' keeps its rolls", () => {
    const c = normalizeCharacter({ ...barb(), schema: 2, hpMethod: "rolled", hpRolls: [1, 8, 3] }, "2014");
    expect(c.hpRolls).toEqual([1, 8, 3]);
    expect("hpMethod" in c).toBe(false);
  });
  it("a save with neither is all average", () => {
    expect(normalizeCharacter({ ...barb(), hpRolls: undefined }, "2014").hpRolls).toEqual([]);
  });
});

describe("level-up offers the roll as an optional choice", () => {
  const unlock = (c: Character, level: number) => {
    const cc = { ...c, level };
    return progression5e.unlocksAt(cc, deriveCharacter(cc, ALL), level).find((u) => u.id === `${level}:hp`);
  };
  it("from level 2, optional, pointing at the Hit Points card", () => {
    const u = unlock(barb(), 2)!;
    expect(u.optional).toBe(true);
    expect(u.section).toBe("hit-points");
    expect(u.detail).toContain("7");
    expect(unlock(barb(), 1)).toBeUndefined();
  });
  it("is done once a roll is entered", () => {
    const c = barb({ hpRolls: [9] });
    const u = unlock(c, 2)!;
    expect(u.isDone!(deriveCharacter({ ...c, level: 2 }, ALL))).toBe(true);
    const n = unlock(barb(), 2)!;
    expect(n.isDone!(deriveCharacter({ ...barb(), level: 2 }, ALL))).toBe(false);
  });
});
