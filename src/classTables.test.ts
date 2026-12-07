// The class tables shown on the Wiki's class pages (src/data/classTables.json, levels 1-20, typed off the page images by
// scripts/classtables.py; docs/wiki-complete.md task 5). Levels 1-10 must match the tables the characters use
// (data2014/tables.ts, checked on the pages for docs/levels-6-10.md); 11-20 were checked against the scan's text layer.
import { describe, expect, it } from "vitest";
import TABLES_JSON from "./data/classTables.json";
import { ARTIFICER_SLOTS, FULL_SLOTS, HALF_SLOTS, PROFICIENCY, TABLES, THIRD_SLOTS } from "./systems/dnd5e/data2014/tables";

interface Table {
  head: string[];
  rows: string[][];
}
const T = TABLES_JSON as unknown as Record<string, Table>;
const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
const col = (t: Table, name: string) => {
  const i = t.head.indexOf(name);
  if (i < 0) throw new Error(`no column ${name} in ${t.head.join(", ")}`);
  return t.rows.map((r) => r[i]);
};
const num = (s: string) => (s === "—" ? 0 : Number(s.replace(/[^\d]/g, "")));
const first10 = (t: Table, name: string) => col(t, name).slice(0, 10).map(num);
const slotsOf = (t: Table, n: number) => t.rows.slice(0, 10).map((r) => ORD.slice(0, n).map((o) => num(r[t.head.indexOf(o)])).filter(Boolean));

describe("class tables, levels 1-20", () => {
  it("every class has 20 rows, every row a full set of cells, proficiency bonus by level", () => {
    for (const id of ["artificer", "barbarian", "bard", "cleric", "druid", "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"]) {
      const t = T[`class:${id}`];
      expect(t.rows.length, id).toBe(20);
      for (const r of t.rows) expect(r.length, `${id} ${r[0]}`).toBe(t.head.length);
      expect(first10(t, "Proficiency Bonus"), id).toEqual(PROFICIENCY.slice(1));
      expect(col(t, "Proficiency Bonus").slice(10).map(num), id).toEqual([4, 4, 5, 5, 5, 5, 6, 6, 6, 6]);
    }
  });

  it("levels 1-10 match the tables the characters use", () => {
    const B = TABLES;
    expect(first10(T["class:barbarian"], "Rages")).toEqual(B.barbarian.rages.slice(1));
    expect(first10(T["class:barbarian"], "Rage Damage")).toEqual(B.barbarian.rageDamage.slice(1));
    expect(first10(T["class:bard"], "Cantrips Known")).toEqual(B.bard.cantrips.slice(1));
    expect(first10(T["class:bard"], "Spells Known")).toEqual(B.bard.known.slice(1));
    for (const id of ["bard", "cleric", "druid", "sorcerer", "wizard"]) expect(slotsOf(T[`class:${id}`], 9), id).toEqual(FULL_SLOTS.slice(1));
    expect(first10(T["class:cleric"], "Cantrips Known")).toEqual(B.cleric.cantrips.slice(1));
    expect(first10(T["class:druid"], "Cantrips Known")).toEqual(B.druid.cantrips.slice(1));
    expect(col(T["class:monk"], "Martial Arts").slice(0, 10).map((s) => Number(s.split("d")[1]))).toEqual(B.monk.martialArts.slice(1));
    expect(first10(T["class:monk"], "Ki Points")).toEqual(B.monk.ki.slice(1));
    expect(first10(T["class:monk"], "Unarmored Movement")).toEqual(B.monk.unarmoredMovement.slice(1));
    expect(slotsOf(T["class:paladin"], 5)).toEqual(HALF_SLOTS.slice(1));
    expect(slotsOf(T["class:ranger"], 5)).toEqual(HALF_SLOTS.slice(1));
    expect(first10(T["class:ranger"], "Spells Known")).toEqual(B.ranger.known.slice(1));
    expect(col(T["class:rogue"], "Sneak Attack").slice(0, 10).map((s) => Number(s.split("d")[0]))).toEqual(B.rogue.sneakAttackDice.slice(1));
    expect(first10(T["class:sorcerer"], "Sorcery Points")).toEqual(B.sorcerer.points.slice(1));
    expect(first10(T["class:sorcerer"], "Cantrips Known")).toEqual(B.sorcerer.cantrips.slice(1));
    expect(first10(T["class:sorcerer"], "Spells Known")).toEqual(B.sorcerer.known.slice(1));
    expect(first10(T["class:warlock"], "Cantrips Known")).toEqual(B.warlock.cantrips.slice(1));
    expect(first10(T["class:warlock"], "Spells Known")).toEqual(B.warlock.known.slice(1));
    expect(first10(T["class:warlock"], "Spell Slots")).toEqual(B.warlock.pactSlots.slice(1));
    expect(first10(T["class:warlock"], "Slot Level")).toEqual(B.warlock.pactSlotLevel.slice(1));
    expect(first10(T["class:warlock"], "Invocations Known")).toEqual(B.warlock.invocations.slice(1));
    expect(first10(T["class:wizard"], "Cantrips Known")).toEqual(B.wizard.cantrips.slice(1));
    expect(first10(T["class:artificer"], "Infusions Known")).toEqual(B.artificer.infusionsKnown.slice(1));
    expect(first10(T["class:artificer"], "Infused Items")).toEqual(B.artificer.infusedItems.slice(1));
    expect(first10(T["class:artificer"], "Cantrips Known")).toEqual(B.artificer.cantrips.slice(1));
    expect(slotsOf(T["class:artificer"], 5)).toEqual(ARTIFICER_SLOTS.slice(1));
  });

  it("the Eldritch Knight and Arcane Trickster tables match too (levels 3-10)", () => {
    for (const [key, t] of [["sub:fighter:eldritchKnight", TABLES.fighter.eldritchKnight], ["sub:rogue:arcaneTrickster", TABLES.rogue.arcaneTrickster]] as const) {
      const tab = T[key];
      expect(tab.rows.length, key).toBe(18);
      expect(col(tab, "Cantrips Known").slice(0, 8).map(num), key).toEqual(t.cantrips.slice(3));
      expect(col(tab, "Spells Known").slice(0, 8).map(num), key).toEqual(t.known.slice(3));
      const slots = tab.rows.slice(0, 8).map((r) => ORD.slice(0, 4).map((o) => num(r[tab.head.indexOf(o)])).filter(Boolean));
      expect(slots, key).toEqual(THIRD_SLOTS.slice(3));
    }
  });

  it("the feature column names a feature on every row that has one, and ASIs where the class gets them", () => {
    const asi = (id: string) => col(T[`class:${id}`], "Features").flatMap((f, i) => (f.includes("Ability Score Improvement") ? [i + 1] : []));
    expect(asi("fighter")).toEqual([4, 6, 8, 12, 14, 16, 19]);
    expect(asi("rogue")).toEqual([4, 8, 10, 12, 16, 19]);
    for (const id of ["barbarian", "bard", "cleric", "druid", "monk", "paladin", "ranger", "sorcerer", "warlock", "wizard", "artificer"]) expect(asi(id), id).toEqual([4, 8, 12, 16, 19]);
  });
});
