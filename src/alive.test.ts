import { describe, expect, it } from "vitest";
import { dmAwarded, emberLook } from "./alive";
import { LINES, nextLine, withWord } from "./voice";
import { classColor } from "./components/Hero";
import { moodOf, setRage } from "./mood";
import { heal, longRest, takeDamage } from "./play";
import { elementOf } from "./spellElement";

describe("alive", () => {
  it("never says the same line twice in a row", () => {
    for (const lines of Object.values(LINES)) {
      expect(lines.length).toBe(5);
      for (let last = 0; last < 5; last++) for (const r of [0, 0.3, 0.6, 0.999]) expect(nextLine(5, last, () => r)).not.toBe(last);
    }
    expect(nextLine(5, undefined, () => 0.999)).toBe(4);
    expect(nextLine(5, 9, () => 0.5)).toBe(2); // a saved number from a longer list
  });
  it("puts the searched word in, with its article", () => {
    expect(withWord(LINES.search[2], "grobnar")).toBe("A grobnar? Sounds like something you'd trip over.");
    expect(withWord(LINES.search[3], "owlbeer")).toBe("Nobody admits to being an owlbeer.");
    for (const l of LINES.search) expect(withWord(l, "x")).not.toMatch(/[{}]/);
  });
  it("tags only a level the DM awarded", () => {
    expect(dmAwarded(4, 3, null)).toBe(true);
    expect(dmAwarded(4, 3, 3)).toBe(true);
    expect(dmAwarded(5, 3, 5)).toBe(false); // the suggestion from joining a level 5 session
    expect(dmAwarded(3, 3, 1)).toBe(false); // taken
    expect(dmAwarded(null, 3, 1)).toBe(false);
  });
  it("embers grow with the level", () => {
    expect(emberLook(1, 10)).toEqual({ count: 14, speed: 36, alpha: 0.42, size: 1 });
    expect(emberLook(10, 10).count).toBe(64);
    expect(emberLook(20, 10).count).toBe(64);
    expect(emberLook(6, 10).count).toBeGreaterThan(emberLook(5, 10).count);
  });
  it("shows the most urgent mood", () => {
    const busy = { conditions: ["poisoned"], conc: "Bless", rage: true };
    expect(moodOf(5, 20, busy, true)).toBe("low");
    expect(moodOf(20, 20, busy, true)).toBe("poisoned");
    expect(moodOf(9, 20, { conc: "Bless", rage: true }, true)).toBe("raging");
    expect(moodOf(9, 20, { conc: "Bless" }, true)).toBe("conc");
    expect(moodOf(10, 20, {}, true)).toBe("hurt");
    expect(moodOf(11, 20, {}, true)).toBe("inspired");
    expect(moodOf(11, 20, {}, false)).toBe("ok");
    expect(moodOf(0, 0, {}, false)).toBe("ok"); // hit points unknown
  });
  it("a rage ends at 0 HP and with a long rest, not from a hit", () => {
    const p = setRage({}, true);
    expect(p.rage).toBe(true);
    expect(takeDamage(p, 20, 5, "").play.rage).toBe(true);
    expect(heal(p, 20, 5).play.rage).toBe(true);
    expect(takeDamage(p, 20, 20, "").play.rage).toBeUndefined();
    expect(longRest(p, 3).play.rage).toBeUndefined();
    expect(setRage(p, false)).toEqual({});
  });
  it("knows a spell's element from its damage", () => {
    expect(elementOf("8d6 fire")).toBe("fire");
    expect(elementOf("1d8 thunder")).toBe("bolt");
    expect(elementOf("1d8 + mod healing")).toBe("holy");
    expect(elementOf("3d8 force")).toBeNull();
    expect(elementOf(undefined)).toBeNull();
  });
  it("finds the class colour", () => {
    expect(classColor("Half-Elf · Sorcerer (Draconic Bloodline)")).toBe("#e0485e");
    expect(classColor("Human")).toBeUndefined();
  });
});
