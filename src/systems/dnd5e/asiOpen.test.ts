// A skipped Ability Score Improvement gives nothing until chosen (Chrome QA 2026-12-10).
import { describe, expect, it } from "vitest";
import { asiChosen, freshCharacter2014, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { asClass, classPatch } from "./multiclass";
import { progression5e } from "./progression";

const ALL = ["PHB14", "XGE", "TCE"];
const base = { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 14, CHA: 9 };
const fighter3 = (): Character => ({ ...freshCharacter2014(), name: "T", cls: "fighter", level: 3, classOrder: ["fighter", "fighter", "fighter"], base, laterAsi: {}, level4A: "CHA", level4B: "CON" } as Character);

describe("open Ability Score Improvements", () => {
  it("reaching an ASI marks it open and adds nothing", () => {
    const c = progression5e.promote!(fighter3(), 4, "fighter");
    expect(c.asiOpen).toEqual(["fighter:4"]);
    const d = deriveCharacter(c, ALL);
    expect(d.scores.CHA).toBe(9);
    expect(d.asiOpen).toEqual(["fighter:4"]);
    const step = progression5e.unlocksAt(c, d, 4).find((u) => u.id.endsWith(":asi"))!;
    expect(step.isDone!(d)).toBe(false);
    expect(step.isDone!(deriveCharacter({ ...c, ...asiChosen(c, 4) }, ALL))).toBe(true);
  });
  it("choosing it applies the pick and clears the warning", () => {
    const c = progression5e.promote!(fighter3(), 4, "fighter");
    const kept = { ...c, ...asiChosen(c, 4) };
    expect(kept.asiOpen).toEqual([]);
    // the untouched default (+2 Charisma) becomes the class's main ability (QA 2026-12-25)
    expect(deriveCharacter(kept, ALL).scores.STR).toBe(16);
    expect(deriveCharacter(kept, ALL).scores.CHA).toBe(9);
  });
  it("a pick made before is kept, not replaced by the class's main ability", () => {
    const c = progression5e.promote!({ ...fighter3(), level4A: "DEX" }, 4, "fighter");
    expect(c.level4A).toBe("DEX");
  });
  it("multiclass: a second class's ASI is open by its own key", () => {
    let c: Character = { ...fighter3(), level: 7, classOrder: ["fighter", "fighter", "fighter", "fighter", "wizard", "wizard", "wizard"], asiOpen: [] };
    c = progression5e.promote!(c, 8, "wizard");
    expect(c.asiOpen).toEqual(["wizard:4"]);
    expect(deriveCharacter(c, ALL).asiOpen).toEqual(["wizard:4"]);
    const done = { ...c, ...classPatch(c, "wizard", asiChosen(asClass(c, "wizard"), 4)) };
    expect(done.asiOpen).toEqual([]);
  });
  it("a save from before: its old ASI to-do stays until marked done, newer ones are tracked", () => {
    const old = { ...fighter3(), level: 4, classOrder: ["fighter", "fighter", "fighter", "fighter"] };
    const step4 = progression5e.unlocksAt(old, deriveCharacter(old, ALL), 4).find((u) => u.id.endsWith(":asi"))!;
    expect(step4.isDone!(deriveCharacter(old, ALL))).toBe(false);
    const up = progression5e.promote!(old, 6, "fighter");
    expect([up.asiOpen, up.asiFrom]).toEqual([["fighter:6"], 4]);
    const d = deriveCharacter(up, ALL);
    expect(step4.isDone!(d)).toBe(false);
    const step6 = progression5e.unlocksAt(up, d, 6).find((u) => u.id.endsWith(":asi"))!;
    expect(step6.isDone!(d)).toBe(false);
    expect(step6.isDone!(deriveCharacter({ ...up, ...asiChosen(up, 6) }, ALL))).toBe(true);
  });
  it("old characters (no asiOpen) keep their ASIs", () => {
    const c = { ...fighter3(), level: 4, classOrder: ["fighter", "fighter", "fighter", "fighter"] };
    expect(deriveCharacter(c, ALL).scores.CHA).toBe(11);
  });
});
