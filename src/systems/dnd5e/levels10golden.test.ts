// Golden tests for 2014 characters at level 10 (task 20 of docs/levels-6-10.md). Values worked out by hand from the
// class tables (PHB, Xanathar's, Tasha's; confirmed on the page images in task 1) and the rules text.
import { describe, expect, it } from "vitest";
import { freshCharacter2014, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { resources5e } from "./resources";
import { classRolls } from "./rollSpecs";
import { RULES, classOf } from "./rules";

const ALL = ["PHB14", "XGE", "TCE"];
const build = (patch: Partial<Character>): Character => {
  const c = { ...freshCharacter2014(), name: "T", species: "human14", background: "sage14", level: 10, ...patch };
  const cls = classOf(RULES["2014"], c.cls);
  const arr = [15, 14, 13, 12, 10, 8];
  return { ...c, base: Object.fromEntries(cls.recommended.map((a, i) => [a, arr[i]])) as Character["base"] };
};
const d = (c: Character) => deriveCharacter(c, ALL);
const feat = (c: Character, name: string) => d(c).featureGroups.flatMap((g) => g.items).find((f) => f.name === name)?.text ?? "";
const pool = (c: Character, label: string) => resources5e(c, d(c)).find((p) => p.label.startsWith(label))?.max;
const slots = (c: Character) => d(c).slots.filter(Boolean);
/** Hit points with average rolls: die + CON at 1st, then (die / 2 + 1) + CON for each of the 9 levels after. */
const avgHp = (die: number, con: number) => die + con + 9 * (die / 2 + 1 + con);

describe("2014 characters at level 10", () => {
  it("every class: proficiency +4 and average hit points", () => {
    for (const k of RULES["2014"].classes) {
      const dd = d(build({ cls: k.id }));
      expect(dd.pb, k.id).toBe(4);
      expect(dd.hpMax, k.id).toBe(avgHp(k.hitDie, dd.mods.CON));
    }
  });

  it("full casters: 4/3/3/3/2 slots; cantrips, spells known, spellbook", () => {
    for (const id of ["bard", "cleric", "druid", "sorcerer", "wizard"]) expect(slots(build({ cls: id })), id).toEqual([4, 3, 3, 3, 2]);
    const wiz = d(build({ cls: "wizard", subclass: "evocation" }));
    expect(wiz.cantripLimit).toBe(5);
    expect(wiz.spellbookLimit).toBe(6 + 2 * 9);
    expect(wiz.preparedLimit).toBe(wiz.mods.INT + 10);
    expect(wiz.spellDc).toBe(8 + 4 + wiz.mods.INT);
    const sor = d(build({ cls: "sorcerer", subclass: "draconic" }));
    expect([sor.cantripLimit, sor.preparedLimit, sor.sorceryPoints, sor.metamagicLimit]).toEqual([6, 11, 10, 3]);
    expect(d(build({ cls: "cleric", subclass: "life" })).cantripLimit).toBe(5);
    expect(d(build({ cls: "druid", subclass: "moon" })).cantripLimit).toBe(4);
    const bard = d(build({ cls: "bard", subclass: "lore" }));
    expect(bard.cantripLimit).toBe(4);
    // 14 known, 2 of them from Magical Secrets (10th); the Lore bard's 2 extra secrets (6th) don't count against them
    expect([bard.preparedLimit, bard.secretsLimit]).toEqual([12, 4]);
    const valor = d(build({ cls: "bard", subclass: "valor" }));
    expect(valor.preparedLimit + valor.secretsLimit).toBe(14);
    expect(classRolls(bard).find((r) => r.name === "Bardic Inspiration")!.text).toBe("1d10");
  });

  it("half casters and the warlock", () => {
    for (const id of ["paladin", "ranger", "artificer"]) expect(slots(build({ cls: id })), id).toEqual([4, 3, 2]);
    const pal = d(build({ cls: "paladin", subclass: "devotion" }));
    expect(pal.preparedLimit).toBe(pal.mods.CHA + 5);
    expect(pool(build({ cls: "paladin", subclass: "devotion" }), "Lay on Hands")).toBe(50);
    expect(d(build({ cls: "ranger", subclass: "hunter" })).preparedLimit).toBe(6);
    const art = d(build({ cls: "artificer", subclass: "battleSmith" }));
    expect(art.preparedLimit).toBe(art.mods.INT + 5);
    expect(art.cantripLimit).toBe(3);
    const wl = d(build({ cls: "warlock", subclass: "fiend" }));
    expect(wl.pact).toBe(true);
    expect(wl.slots).toEqual([0, 0, 0, 0, 2]);
    expect([wl.cantripLimit, wl.preparedLimit]).toEqual([4, 10]);
    expect(wl.warnings.map((w) => w.text)).toContain("Eldritch Invocations: 0 of 5 chosen.");
  });

  it("martial classes", () => {
    const monk = build({ cls: "monk", subclass: "openHand" });
    expect(d(monk).speed).toBe(30 + 20);
    expect(pool(monk, "Ki points")).toBe(10);
    expect(d(monk).attacks.find((a) => a.name === "Unarmed Strike")!.damage).toMatch(/^1d6\+/);
    expect(feat(build({ cls: "rogue", subclass: "thief" }), "Sneak Attack")).toMatch(/^5d6/);
    expect(feat(build({ cls: "barbarian", subclass: "berserker" }), "Rage")).toMatch(/^4 rages/);
    const bm = build({ cls: "fighter", subclass: "battleMaster" });
    expect(pool(bm, "Superiority dice (d10)")).toBe(5);
    expect(pool(bm, "Indomitable")).toBe(1);
    expect(pool(build({ cls: "cleric", subclass: "life" }), "Channel Divinity")).toBe(2);
    expect(pool(build({ cls: "druid", subclass: "land" }), "Wild Shape")).toBe(2);
  });
});
