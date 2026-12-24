// A skill granted twice by fixed sources (Half-Orc + Soldier: Intimidation) can be replaced by any other (QA 2026-12-25).
import { describe, expect, it } from "vitest";
import { freshCharacter2014, normalizeCharacter, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { progression5e } from "./progression";

const orc = (patch: Partial<Character> = {}): Character => ({ ...freshCharacter2014(), cls: "fighter", species: "halfOrc14", background: "soldier14", classSkills: ["perception", "survival"], ...patch });
const clash = (c: Character) => deriveCharacter(c).warnings.filter((w) => /granted twice/.test(w.text));
const has = (c: Character, id: string) => deriveCharacter(c).skills.find((s) => s.id === id)!;

describe("replacement skill", () => {
  it("is asked for, in its own section", () => {
    expect(clash(orc()).map((w) => w.section)).toEqual(["skill-swap"]);
  });
  it("a pick gives the proficiency and clears the to-do", () => {
    const c = orc({ skillSwaps: { intimidation: "stealth" } });
    expect(clash(c)).toEqual([]);
    expect(has(c, "stealth").proficient).toBe(true);
    expect(has(c, "stealth").bonus).toBe(2);
    expect(has(c, "intimidation").proficient).toBe(true);
    expect(clash(normalizeCharacter(JSON.parse(JSON.stringify(c)), "2014"))).toEqual([]);
  });
  it("a pick that's already proficient doesn't count", () => {
    expect(clash(orc({ skillSwaps: { intimidation: "perception" } })).length).toBe(1);
  });
  it("gives nothing once the clash is gone", () => {
    expect(has(orc({ species: "elf14", skillSwaps: { intimidation: "stealth" } }), "stealth").proficient).toBe(false);
  });
  it("a doubled class skill is still changed among the class's own", () => {
    const c = orc({ species: "human14", classSkills: ["intimidation", "survival"] });
    expect(clash(c).map((w) => w.section)).toEqual(["class-skills"]);
    expect(deriveCharacter(c).skillClashes).toEqual([]);
  });
  it("no class yet: no borrowed hit points", () => {
    const d = deriveCharacter(freshCharacter2014());
    expect(d.noClass).toBe(true);
    expect(progression5e.snapshot(d)[0].value).toBe("—");
  });
});
