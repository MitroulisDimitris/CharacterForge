// Multiclassing (2014): golden cases worked out by hand from the Player's Handbook p163-165 (the book's own examples
// where it gives them) and Tasha's p10. docs/multiclassing.md.
import { describe, expect, it } from "vitest";
import { freshCharacter2014, newId, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { addLevelIn, asClass, classLevels, classLine, classOrderOf, classPatch, tidy } from "./multiclass";
import { MC_SLOTS, casterLevels, missingPrereq } from "./data2014/multiclass";
import { FULL_SLOTS } from "./data2014/tables";
import { progression5e } from "./progression";

const ALL = ["PHB14", "XGE", "TCE"];
const item = (name: string, qty = 1) => ({ id: newId(), name, qty, weight: 0 });
/** No race (no ability increases), the given scores, one class per level in `order`. */
const mc = (order: string[], patch: Partial<Character> = {}, base: Partial<Character["base"]> = {}): Character => ({
  ...freshCharacter2014(),
  name: "Test",
  cls: order[0],
  level: order.length,
  classOrder: order,
  base: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 14, CHA: 14, ...base },
  ...patch,
});
const times = (id: string, n: number) => Array.from({ length: n }, () => id);

describe("multiclassing tables", () => {
  it("the Multiclass Spellcaster table matches the full caster table for levels 1-20", () => {
    for (let l = 1; l <= 20; l++) expect(MC_SLOTS[l]).toEqual(FULL_SLOTS[l]);
    expect(MC_SLOTS[20]).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
  });
  it("caster levels: full, half down, third down, artificer half up", () => {
    expect([casterLevels("wizard", 3, false), casterLevels("ranger", 5, false), casterLevels("fighter", 5, true), casterLevels("fighter", 5, false), casterLevels("artificer", 3, false), casterLevels("warlock", 5, false)]).toEqual([3, 2, 1, 0, 2, 0]);
  });
  it("prerequisites: Fighter needs STR or DEX, Monk needs DEX and WIS", () => {
    const s = { STR: 8, DEX: 13, CON: 10, INT: 10, WIS: 12, CHA: 10 };
    expect(missingPrereq("fighter", s)).toEqual([]);
    expect(missingPrereq("monk", s)).toEqual(["WIS"]);
    expect(missingPrereq("wizard", s)).toEqual(["INT"]);
  });
});

describe("multiclass data helpers", () => {
  it("class order, class levels and the class line", () => {
    const c = mc([...times("fighter", 4), "rogue"]);
    expect(classLevels(c)).toEqual([{ id: "fighter", level: 4 }, { id: "rogue", level: 1 }]);
    expect(classLine(c, (id) => id[0].toUpperCase() + id.slice(1))).toBe("Fighter 4 / Rogue 1");
    // a single-class save has no classOrder: every level is its class
    expect(classOrderOf({ cls: "wizard", level: 3 })).toEqual(["wizard", "wizard", "wizard"]);
  });
  it("an added class's picks live in its slice, read back through asClass", () => {
    let c = addLevelIn(mc(times("fighter", 4)), "rogue", ["DEX", "INT"]);
    expect(c.classOrder).toEqual([...times("fighter", 4), "rogue"]);
    c = { ...c, ...classPatch(c, "rogue", { expertise: ["stealth", "thieves"], name: "Renamed" }) };
    expect(c.multi?.rogue?.expertise).toEqual(["stealth", "thieves"]);
    expect(c.name).toBe("Renamed");
    expect(c.expertise).toEqual([]); // the fighter's own fields are untouched
    const r = asClass(c, "rogue");
    expect([r.cls, r.level, r.expertise]).toEqual(["rogue", 1, ["stealth", "thieves"]]);
    expect(asClass(c, "fighter").level).toBe(4);
    // back to one class: the order and the slice go away
    expect(tidy({ ...c, level: 4, classOrder: times("fighter", 4) })).not.toHaveProperty("multi");
  });
});

describe("multiclass characters", () => {
  it("Ranger 4 / Wizard 3 (PHB p164): slots of a 5th-level caster, each class its own spells", () => {
    const d = deriveCharacter(mc([...times("ranger", 4), ...times("wizard", 3)], {}, { INT: 16 }), ALL);
    expect(d.slots).toEqual([4, 3, 2]); // "four 1st-level slots, three 2nd-level slots, and two 3rd-level slots"
    const [ranger, wizard] = d.classes;
    expect([ranger.level, wizard.level]).toEqual([4, 3]);
    expect(ranger.casting.preparedLimit).toBe(3); // "you know three 1st-level ranger spells"
    expect(ranger.casting.maxSpellLevel).toBe(1); // no 2nd-level ranger spells
    expect(wizard.casting.cantripLimit).toBe(3); // "three wizard cantrips"
    expect(wizard.casting.spellbookLimit).toBe(10); // "your spellbook contains ten wizard spells"
    expect(wizard.casting.maxSpellLevel).toBe(2); // "two of which ... can be 2nd-level spells"
    expect(wizard.casting.preparedLimit).toBe(6); // "If your Intelligence is 16, you can prepare six wizard spells"
    expect(wizard.casting.castAbility).toBe("INT");
    expect(d.pb).toBe(3); // character level 7
    expect(d.classLine).toBe("Ranger 4 / Wizard 3");
  });

  it("Paladin 5 / Cleric 5: hit dice kept apart, hit points from each class's die", () => {
    const d = deriveCharacter(mc([...times("paladin", 5), ...times("cleric", 5)]), ALL);
    expect(d.hitDice).toBe("5d10 + 5d8");
    expect(d.hitDiceBySize).toEqual([{ die: 10, count: 5 }, { die: 8, count: 5 }]); // the short rest counts all 10
    expect(d.hpMax).toBe(12 + 4 * 8 + 5 * 7); // 1st: 10 + CON 2; paladin 2-5: 6 + 2; cleric 1-5: 5 + 2
    expect(d.slots).toEqual([4, 3, 3, 1]); // paladin half (2) + cleric 5 = 7
    expect(d.saves.filter((s) => s.proficient).map((s) => s.ability)).toEqual(["WIS", "CHA"]); // paladin's only
  });

  it("Fighter 4 / Rogue 1: only the rogue's multiclass proficiencies, its own skill and expertise picks", () => {
    const d = deriveCharacter(mc([...times("fighter", 4), "rogue"], { fightingStyle: "defense", classSkills: ["athletics", "perception"] }), ALL);
    expect(d.saves.filter((s) => s.proficient).map((s) => s.ability)).toEqual(["STR", "CON"]);
    expect(d.tools).toContain("Thieves' Tools");
    const w = d.warnings.filter((x) => x.section?.startsWith("rogue-")).map((x) => [x.section, x.text]);
    expect(w).toContainEqual(["rogue-class-skills", "Choose 1 more Rogue skill(s)."]);
    expect(w).toContainEqual(["rogue-expertise", "Expertise: choose 2 more."]);
    expect(d.hpMax).toBe(12 + 3 * 8 + 7); // fighter d10 max + 2, three fighter levels 6 + 2, rogue 5 + 2
    expect(d.featureGroups.map((g) => g.title).slice(0, 2)).toEqual(["Fighter Features", "Rogue Features"]);
    expect(d.featureGroups[1].items.map((f) => f.name)).toContain("Sneak Attack");
  });

  it("an added class's picks count: rogue skill, expertise, its subclass", () => {
    const c = mc([...times("fighter", 4), "rogue"], {}, {});
    const withPicks = { ...c, multi: { rogue: { classSkills: ["stealth" as const], expertise: ["stealth", "thieves"] } } };
    const d = deriveCharacter(withPicks, ALL);
    const stealth = d.skills.find((s) => s.id === "stealth")!;
    expect([stealth.proficient, stealth.expert]).toEqual([true, true]);
    expect(d.warnings.some((x) => x.section === "rogue-expertise" || x.section === "rogue-class-skills")).toBe(false);
  });

  it("Paladin 5 / Fighter 3 (no Eldritch Knight): one Spellcasting class keeps its own table", () => {
    const d = deriveCharacter(mc([...times("paladin", 5), ...times("fighter", 3)], { multi: { fighter: { subclass: "champion" } } }), ALL);
    expect(d.slots).toEqual([4, 2]);
  });

  it("Ranger 2 / Paladin 2: two Spellcasting classes use the shared table", () => {
    expect(deriveCharacter(mc([...times("ranger", 2), ...times("paladin", 2)]), ALL).slots).toEqual([3]); // 1 + 1 = 2nd level caster
    expect(deriveCharacter(mc(times("ranger", 2)), ALL).slots).toEqual([2]);
  });

  it("Artificer 1 / Wizard 1: artificer levels round up (Tasha's p10)", () => {
    expect(deriveCharacter(mc(["artificer", "wizard"]), ALL).slots).toEqual([3]);
  });

  it("Warlock 2 / Sorcerer 3: Pact Magic slots stay apart", () => {
    const d = deriveCharacter(mc([...times("warlock", 2), ...times("sorcerer", 3)]), ALL);
    expect(d.slots).toEqual([4, 2]); // the sorcerer's own table
    expect(d.pact).toBe(false);
    expect(d.pactSlots).toEqual([2]);
  });

  it("Unarmored Defense comes from the class that gave it first", () => {
    const base = { DEX: 14, CON: 16, WIS: 12 };
    expect(deriveCharacter(mc(["barbarian", "monk"], {}, base), ALL).ac).toBe(15); // 10 + DEX 2 + CON 3
    expect(deriveCharacter(mc(["monk", "barbarian"], {}, base), ALL).ac).toBe(13); // 10 + DEX 2 + WIS 1
  });

  it("Fighter 5 / Ranger 5: Extra Attack doesn't add up", () => {
    const d = deriveCharacter(mc([...times("fighter", 5), ...times("ranger", 5)]), ALL);
    const ranger = d.featureGroups.find((g) => g.title === "Ranger Features")!;
    expect(ranger.items.find((f) => f.name === "Extra Attack")!.text).toMatch(/only the better one counts/);
  });

  it("an added Fighter gives martial weapons and its Fighting Style", () => {
    const c = mc(["wizard", "fighter"], { inventory: [item("Longsword")], multi: { fighter: { fightingStyle: "dueling" } } }, { STR: 16 });
    const d = deriveCharacter(c, ALL);
    expect(d.attacks.find((a) => a.name === "Longsword")).toMatchObject({ bonus: "+5", damage: "1d8+5 Slashing" }); // STR 3 + PB 2; Dueling +2
  });

  it("each class's Ability Score Improvements come at its own class levels", () => {
    const c = mc([...times("fighter", 4), ...times("rogue", 4)], { level4Feat: "asi", level4AsiMode: "+2", level4A: "STR", multi: { rogue: { level4Feat: "asi", level4AsiMode: "+2", level4A: "DEX" } } });
    const d = deriveCharacter(c, ALL);
    expect([d.scores.STR, d.scores.DEX]).toEqual([16, 16]);
  });
});

describe("multiclass level up and down", () => {
  const unlocks = (c: Character, level: number) => progression5e.unlocksAt({ ...c, level }, deriveCharacter({ ...c, level }, ALL), level);
  it("Fighter 4 → Rogue 1: the rogue's skill and expertise, a d8 hit die, in the rogue's own cards", () => {
    const c = progression5e.promote!(mc(times("fighter", 4)), 5, "rogue");
    expect(c.classOrder).toEqual([...times("fighter", 4), "rogue"]);
    const u = unlocks(c, 5);
    const byId = Object.fromEntries(u.map((x) => [x.id.split(":")[1], x]));
    expect(byId.mcskills).toMatchObject({ section: "rogue-class-skills" });
    expect(byId.expertise).toMatchObject({ section: "rogue-expertise" });
    expect(byId.hp.detail).toMatch(/d8/);
    expect(byId.asi).toBeUndefined(); // rogue 1, not fighter 5
    const d = deriveCharacter(c, ALL);
    expect(byId.expertise.isDone!(d)).toBe(false);
    const done = deriveCharacter({ ...c, multi: { rogue: { ...c.multi!.rogue, classSkills: ["stealth"], expertise: ["stealth", "thieves"] } } }, ALL);
    expect(byId.expertise.isDone!(done)).toBe(true);
    expect(byId.mcskills.isDone!(done)).toBe(true);
    const gains = progression5e.gainsAt(c, d, 5).map((g) => g.name);
    expect(gains).toContain("A new class: Rogue");
    expect(gains).toContain("Sneak Attack");
    expect(gains).toContain("Proficiency bonus +3"); // character level 5
  });

  it("a new Wizard at character level 5 writes six spells into its spellbook", () => {
    const c = progression5e.promote!(mc(times("fighter", 4), {}, { INT: 14 }), 5, "wizard");
    const u = unlocks(c, 5);
    expect(u.find((x) => x.id === "5:spellbook")?.title).toBe("Write 6 spells into your spellbook");
    expect(u.find((x) => x.id === "5:cantrips")?.section).toBe("wizard-cantrips");
  });

  it("the shared slots are the level-up gain (ranger 4 → wizard 1)", () => {
    const c = progression5e.promote!(mc(times("ranger", 4)), 5, "wizard");
    const gains = progression5e.gainsAt(c, deriveCharacter(c, ALL), 5);
    expect(gains.find((g) => g.name === "2nd-level spell slots")?.text).toBe("You now have 4×1st / 2×2nd spell slots."); // ranger 4 alone: 3×1st / 0
    expect(deriveCharacter(c, ALL).slots).toEqual([4, 2]); // ranger 2 + wizard 1 = 3rd-level caster
  });

  it("level down: the last level comes off its own class; a class left with none goes away", () => {
    const c = { ...mc([...times("fighter", 4), "rogue"]), fightingStyle: "defense", multi: { rogue: { expertise: ["stealth", "thieves"] } } };
    const r = progression5e.demote(c, 4, ALL);
    expect(r.c.classOrder).toBeUndefined();
    expect(r.c.multi).toBeUndefined();
    expect(r.c.fightingStyle).toBe("defense");
    expect(r.removed).toEqual(["Rogue (the class, and its choices)"]);
    const two = progression5e.demote({ ...mc(["rogue", "rogue", "rogue", "fighter", "fighter", "rogue"]), expertise: ["stealth", "thieves"] }, 4, ALL);
    expect(two.c.classOrder).toEqual(["rogue", "rogue", "rogue", "fighter"]);
    expect(two.c.expertise).toEqual(["stealth", "thieves"]);
  });

  it("which class: the current ones, then the ones the scores allow (theirs and the current class's)", () => {
    const c = mc(times("fighter", 4), {}, { STR: 14, DEX: 10, WIS: 12, INT: 13, CHA: 8 });
    const ch = progression5e.classChoices!(c, deriveCharacter(c, ALL), ALL, true)!;
    expect(ch[0]).toMatchObject({ id: "fighter", level: 4, isDefault: true });
    expect(ch.find((x) => x.id === "wizard")?.blocked).toBeUndefined();
    expect(ch.find((x) => x.id === "monk")?.blocked).toBe("Needs Dexterity 13 and Wisdom 13");
    expect(ch.find((x) => x.id === "paladin")?.blocked).toBe("Needs Charisma 13");
    // a fighter with neither Strength nor Dexterity 13 can't add a class at all
    const weak = mc(times("fighter", 2), {}, { STR: 12, DEX: 12, INT: 16 });
    expect(progression5e.classChoices!(weak, deriveCharacter(weak, ALL), ALL, true)!.find((x) => x.id === "wizard")?.blocked).toBe("Needs Strength or Dexterity 13");
    // multiclassing off: only the classes it has
    expect(progression5e.classChoices!(c, deriveCharacter(c, ALL), ALL, false)!.map((x) => x.id)).toEqual(["fighter"]);
  });
});
