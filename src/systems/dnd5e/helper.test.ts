import { describe, expect, it } from "vitest";
import { CLASS_FIT, CLASS_QUESTIONS, matchClasses, type HelperAnswers } from "./data2014/helper";
import { CLASS_PROFILES } from "./data2014/profiles";
import { CLASSES_2014 } from "./data2014/classes";

const ALL = CLASSES_2014.map((k) => k.id);

/** Every way to answer the four questions, each one possibly skipped. */
function allAnswers(): HelperAnswers[] {
  let out: HelperAnswers[] = [{}];
  for (const q of CLASS_QUESTIONS) out = out.flatMap((a) => [a, ...q.options.map(([id]) => ({ ...a, [q.id]: id }))]);
  return out;
}

describe("class helper (Aldric)", () => {
  it("knows every class", () => {
    for (const id of ALL) {
      expect(CLASS_FIT[id], id).toBeDefined();
      expect(CLASS_PROFILES[id], id).toBeDefined();
    }
  });

  it("always gives 3 matches with a reason, the same each time", () => {
    for (const a of allAnswers()) {
      const m = matchClasses(a, ALL);
      expect(m).toHaveLength(3);
      for (const x of m) expect(x.reason.length).toBeGreaterThan(0);
      expect(matchClasses(a, ALL)).toEqual(m);
    }
  });

  it("every class is a top-3 match for some answers", () => {
    const seen = new Set<string>();
    for (const a of allAnswers()) for (const m of matchClasses(a, ALL)) seen.add(m.id);
    expect([...ALL].filter((id) => !seen.has(id))).toEqual([]);
  });

  it("hand-checked cases", () => {
    const top = (a: HelperAnswers) => matchClasses(a, ALL).map((m) => m.id);
    expect(top({ fight: "close", out: "strong", magic: "none", track: "simple" }).slice(0, 2)).toEqual(["barbarian", "fighter"]);
    // the mockup lesson: range + lots of magic + puzzles + lots of options must include the Sorcerer and the Wizard
    const mage = top({ fight: "range", out: "know", magic: "lot", track: "lots" });
    expect(mage).toContain("wizard");
    expect(mage).toContain("sorcerer");
    expect(top({ fight: "protect", magic: "lot" }).slice(0, 2)).toContain("cleric");
    expect(top({ fight: "sneaky", magic: "none" })[0]).toBe("rogue");
  });

  it("only suggests allowed classes (no Artificer without Tasha's)", () => {
    const noTce = ALL.filter((id) => id !== "artificer");
    for (const a of allAnswers()) expect(matchClasses(a, noTce).map((m) => m.id)).not.toContain("artificer");
  });

  it("lots of magic never suggests a class without spells", () => {
    for (const a of allAnswers().filter((x) => x.magic === "lot"))
      for (const m of matchClasses(a, ALL)) expect(CLASS_FIT[m.id].magic, JSON.stringify(a)).not.toBe("none");
  });
});
