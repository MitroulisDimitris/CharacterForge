// 2014 characters at levels 11-20 (docs/levels-11-20.md). Values worked out by hand from the class tables and feature
// texts (PHB, Xanathar's, Tasha's); the tables themselves are compared with the Wiki's in src/classTables.test.ts.
import { describe, expect, it } from "vitest";
import { buildTodos } from "../../todo";
import { getSystem } from "../registry";
import { freshCharacter2014, type Character } from "./character";
import { textAt, type LevelFeature } from "./data/sorcerer";
import { cantripDamage } from "./data/spells";
import { GROW } from "./data2014/grow";
import { deriveCharacter } from "./derive";
import { actionsOf } from "./actions";
import { asClass } from "./multiclass";
import { progression5e } from "./progression";
import { resources5e } from "./resources";
import { classRolls } from "./rollSpecs";
import { RULES, classOf } from "./rules";

const ALL = ["PHB14", "XGE", "TCE"];
const R = RULES["2014"];
/** 15/14/13/12/10/8 in the class's order, a human (+1 to all). */
const build = (patch: Partial<Character>): Character => {
  const c = { ...freshCharacter2014(), name: "T", species: "human14", background: "sage14", level: 20, ...patch };
  const arr = [15, 14, 13, 12, 10, 8];
  return { ...c, base: patch.base ?? (Object.fromEntries(classOf(R, c.cls).recommended.map((a, i) => [a, arr[i]])) as Character["base"]) };
};
const d = (c: Character) => deriveCharacter(c, ALL);
const items = (c: Character) => d(c).featureGroups.flatMap((g) => g.items);
const feat = (c: Character, name: string) => items(c).find((f) => f.name === name)?.text ?? "";
const pool = (c: Character, label: string) => resources5e(c, d(c)).find((p) => p.label.startsWith(label))?.max;
const warns = (c: Character) => d(c).warnings.map((w) => w.text);
const gains = (c: Character) => progression5e.gainsAt(c, d(c), c.level).map((g) => g.name);
const unlocks = (c: Character) => progression5e.unlocksAt(c, d(c), c.level);

describe("the data", () => {
  it("every class and subclass has a feature or a table step at each of its book levels to 20", () => {
    for (const k of R.classes) {
      expect(k.maxLevel, k.id).toBe(20);
      const last = Math.max(...k.features.filter((f) => f.name !== "Ability Score Improvement").map((f) => f.level));
      expect(last, k.id).toBeGreaterThanOrEqual(k.id === "cleric" ? 10 : k.id === "fighter" ? 9 : k.id === "paladin" ? 14 : 18);
      for (const s of k.subclasses) expect(Math.max(...s.features.map((f) => f.level)), `${k.id}/${s.id}`).toBeGreaterThanOrEqual({ paladin: 20, ranger: 15, warlock: 14, wizard: 14, bard: 14, druid: 14, barbarian: 14, artificer: 15 }[k.id as string] ?? 17);
    }
  });

  it("every growth rule finds the words it changes, and only on features that exist", () => {
    for (const [key, rules] of Object.entries(GROW)) {
      const [cls, sub] = key.split(":");
      const k = classOf(R, cls);
      const list: LevelFeature[] = sub ? k.subclasses.find((s) => s.id === sub)!.features : k.features;
      for (const [name, g] of Object.entries(rules)) {
        const f = list.find((x) => x.name === name);
        expect(f, `${key} ${name}`).toBeTruthy();
        for (const [rule, start] of [[g.text, f!.text], [g.uses, f!.uses ?? ""]] as const) {
          let now = start;
          for (const [level, from, to] of rule ?? []) {
            expect(now, `${key} ${name} at ${level}`).toContain(from);
            now = now.split(from).join(to);
          }
        }
      }
    }
  });
});

describe("class numbers at 11-20", () => {
  it("slots, spells and points at 20", () => {
    for (const id of ["bard", "cleric", "druid", "sorcerer", "wizard"]) expect(d(build({ cls: id })).slots, id).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
    for (const id of ["paladin", "ranger", "artificer"]) expect(d(build({ cls: id })).slots, id).toEqual([4, 3, 3, 3, 2]);
    expect(d(build({ cls: "warlock" })).slots).toEqual([0, 0, 0, 0, 4]);
    const sor = d(build({ cls: "sorcerer" }));
    expect([sor.cantripLimit, sor.preparedLimit, sor.sorceryPoints, sor.metamagicLimit]).toEqual([6, 15, 20, 4]);
    const bard = d(build({ cls: "bard", subclass: "valor" }));
    expect([bard.preparedLimit, bard.secretsLimit]).toEqual([16, 6]); // 22 known
    expect(d(build({ cls: "wizard" })).spellbookLimit).toBe(6 + 2 * 19);
    expect(d(build({ cls: "fighter", level: 13 })).pb).toBe(5);
    expect(d(build({ cls: "fighter", level: 17 })).pb).toBe(6);
  });

  it("Primal Champion: +4 Strength and Constitution, to 24 at most", () => {
    const base = { STR: 15, DEX: 13, CON: 15, INT: 8, WIS: 12, CHA: 10 };
    const at = (level: number) => d(build({ cls: "barbarian", level, base }));
    expect([at(19).scores.STR, at(20).scores.STR, at(20).scores.CON, at(20).scores.DEX]).toEqual([at(19).scores.STR, at(19).scores.STR + 4, at(19).scores.CON + 4, at(19).scores.DEX]);
    const max = d(build({ cls: "barbarian", base: { ...base, STR: 21, CON: 22 } }));
    expect([max.scores.STR, max.scores.CON]).toEqual([24, 24]);
  });

  it("saves: Diamond Soul (all), Slippery Mind (Wisdom)", () => {
    const prof = (c: Character) => d(c).saves.filter((s) => s.proficient).map((s) => s.ability).sort();
    expect(prof(build({ cls: "monk", level: 13 }))).toHaveLength(2);
    expect(prof(build({ cls: "monk", level: 14 }))).toHaveLength(6);
    expect(prof(build({ cls: "rogue", level: 14 }))).toEqual(["DEX", "INT"]);
    expect(prof(build({ cls: "rogue", level: 15 }))).toEqual(["DEX", "INT", "WIS"]);
  });

  it("artificer: 4, 5, 6 attuned items; Soul of Artifice adds one to saves per item", () => {
    expect([9, 10, 14, 18].map((level) => d(build({ cls: "artificer", level })).attunedMax)).toEqual([3, 4, 5, 6]);
    const inventory = ["A", "B"].map((name) => ({ id: name, name, qty: 1, weight: 0, equipped: true, attuned: true }));
    const save = (level: number) => d(build({ cls: "artificer", level, inventory })).saves.find((s) => s.ability === "STR")!.bonus;
    expect(save(20) - save(19)).toBe(2);
  });

  it("feature texts and trackers grow", () => {
    expect(feat(build({ cls: "fighter", level: 11 }), "Extra Attack")).toContain("three times");
    expect(feat(build({ cls: "fighter" }), "Extra Attack")).toContain("four times");
    expect(feat(build({ cls: "paladin", subclass: "devotion", level: 18 }), "Aura of Protection")).toContain("30 ft");
    expect(pool(build({ cls: "fighter", level: 17 }), "Action Surge")).toBe(2);
    expect(pool(build({ cls: "fighter", level: 17 }), "Indomitable")).toBe(3);
    expect(pool(build({ cls: "fighter", subclass: "battleMaster", level: 18 }), "Superiority dice (d12)")).toBe(6);
    expect(pool(build({ cls: "rogue", subclass: "soulknife", level: 17 }), "Psionic Energy dice (d12)")).toBe(12);
    expect(pool(build({ cls: "barbarian", level: 17 }), "Rage")).toBe(6);
    expect(pool(build({ cls: "barbarian" }), "Rage")).toBeUndefined(); // unlimited
    expect(pool(build({ cls: "druid" }), "Wild Shape")).toBeUndefined();
    expect(pool(build({ cls: "cleric", level: 18 }), "Harness Divine Power")).toBe(3);
    expect(pool(build({ cls: "paladin", level: 15 }), "Harness Divine Power")).toBe(3);
    const art = build({ cls: "artificer", level: 11 });
    expect(pool(art, "Spell-Storing Item")).toBe(Math.max(2, 2 * d(art).mods.INT));
  });

  it("rolls: a Champion's critical range, the extra dice", () => {
    const roll = (c: Character, name: string) => classRolls(d(c)).find((r) => r.name === name)?.text;
    expect(roll(build({ cls: "cleric", subclass: "life", level: 14 }), "Divine Strike")).toBe("2d8 radiant");
    expect(roll(build({ cls: "paladin", level: 11 }), "Improved Divine Smite")).toBe("1d8 radiant");
    expect(roll(build({ cls: "rogue", level: 19 }), "Sneak Attack")).toContain("10d6");
    expect(roll(build({ cls: "bard", level: 15 }), "Bardic Inspiration")).toBe("1d12");
  });

  it("the Actions tab: attacks per action, spells without a slot", () => {
    const view = (c: Character) => actionsOf(c, d(c), resources5e(c, d(c)));
    const note = (level: number) => view(build({ cls: "fighter", level, inventory: [{ id: "s", name: "Longsword", qty: 1, weight: 3, equipped: true }] })).attackNote;
    expect([note(10), note(11), note(20)].map((t) => /attack (.*)\.$/.exec(t!)![1])).toEqual(["twice", "three times", "four times"]);
    const empty = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`slot${i + 1}`, 9]));
    const wiz = build({ cls: "wizard", spellbook: ["Misty Step", "Fly"], prepared: ["Misty Step", "Fly"], spellMastery: ["", "Misty Step"], spent: empty });
    const ok = (c: Character, name: string) => [view(c).action, view(c).bonus, view(c).reaction].flatMap((g) => g.spells).find((o) => o.row.name === name)?.ok;
    expect([ok(wiz, "Misty Step"), ok(wiz, "Fly")]).toEqual([true, false]);
    const wl = build({ cls: "warlock", level: 11, arcanum: ["Eyebite"] });
    expect(ok(wl, "Eyebite")).toBe(true);
    expect(ok({ ...wl, spent: { "spell-eyebite": 1 } }, "Eyebite")).toBe(false);
  });

  it("cantrips: two dice at 5th, three at 11th, four at 17th", () => {
    const toll = { ...R.getSpell("Toll the Dead")! };
    expect([1, 5, 11, 17].map((l) => cantripDamage(toll, l)!.match(/\d+d/g)!.join())).toEqual(["1d,1d", "2d,2d", "3d,3d", "4d,4d"]);
  });
});

describe("choices at 11-20", () => {
  it("Mystic Arcanum: one warlock spell of each level, 6th to 9th, once per long rest", () => {
    const c = build({ cls: "warlock", subclass: "fiend", level: 13, arcanum: ["Eyebite"] });
    expect(warns(c)).toContain("Mystic Arcanum: choose a 7th-level warlock spell (warlock 13).");
    expect(d(c).spellRows.find((r) => r.name === "Eyebite")).toMatchObject({ source: "Mystic Arcanum", kind: "Always" });
    expect(pool(c, "Eyebite")).toBe(1);
    expect(warns({ ...c, arcanum: ["Eyebite", "Fire Storm"] })).toContain("Mystic Arcanum: Fire Storm isn't a 7th-level warlock spell you can choose.");
    expect(warns({ ...c, arcanum: ["Eyebite", "Forcecage"] }).filter((t) => t.startsWith("Mystic"))).toEqual([]);
    expect(d(c).maxSpellLevel).toBe(5);
    expect(d({ ...c, level: 10 }).spellRows.some((r) => r.name === "Eyebite")).toBe(false);
  });

  it("Spell Mastery and Signature Spells: from the spellbook", () => {
    const c = build({ cls: "wizard", subclass: "evocation", spellbook: ["Shield", "Misty Step", "Fireball", "Counterspell"], prepared: ["Shield"], spellMastery: ["Shield", "Misty Step"], signatureSpells: ["Fireball", "Counterspell"] });
    const dd = d(c);
    expect(dd.spellRows.find((r) => r.name === "Shield")!.note).toMatch(/At will/);
    expect(dd.warnings.map((w) => w.text)).toContain("Spell Mastery: prepare Misty Step to cast it without a slot.");
    expect(dd.warnings.filter((w) => w.level !== "info" && /Mastery|Signature/.test(w.text))).toEqual([]);
    expect(dd.spellRows.filter((r) => r.source === "Signature Spells").map((r) => r.name)).toEqual(["Fireball", "Counterspell"]);
    expect(resources5e(c, dd).find((p) => p.label.startsWith("Fireball"))).toMatchObject({ max: 1 });
    expect(warns({ ...c, spellMastery: [], signatureSpells: ["Fireball", "Fireball"] })).toEqual(
      expect.arrayContaining(["Spell Mastery: choose a 1st-level spell from your spellbook.", "Signature Spells: Fireball is chosen twice."]),
    );
  });

  it("a third favored enemy at 14th, with its language", () => {
    const c = build({ cls: "ranger", subclass: "hunter", level: 14, favoredEnemy: "Beasts", favoredEnemy2: "Undead" });
    expect(warns(c)).toContain("Choose a third favored enemy (14th level).");
    expect(d(c).languageLimit - d({ ...c, level: 13 }).languageLimit).toBe(1);
    expect(warns({ ...c, favoredEnemy3: "Dragons" })).not.toContain("Choose a third favored enemy (14th level).");
  });

  it("separate picks: the Hunter's three techniques, the Totem Warrior's two gifts", () => {
    const c = build({ cls: "ranger", subclass: "hunter", level: 15, subclassPicks: ["steelWill", "volley"] });
    expect(warns(c)).toContain("Superior Hunter's Defense: 0 of 1 chosen.");
    expect(items(c).find((f) => f.name === "Volley")!.source).toBe("Multiattack");
    expect(warns({ ...c, subclassPicks: ["steelWill", "volley", "whirlwind"] })).toContain("Multiattack: 2 of 1 chosen.");
    expect(unlocks(c).find((u) => u.id === "15:picks")!.title).toBe("Choose your Superior Hunter's Defense");
    // the postponed choice and the check on the sheet are one to-do
    const todos = buildTodos(d(c).warnings, unlocks(c).filter((u) => u.id === "15:picks")).todos.filter((t) => /Superior/.test(t.text));
    expect(todos).toHaveLength(1);
    expect(unlocks(build({ cls: "barbarian", subclass: "totemWarrior", level: 14 })).map((u) => u.title)).toContain("Choose your Totemic Attunement");
  });

  it("spells once per long rest from the subclass: Alchemist 15, Fey Wanderer 11", () => {
    const alch = build({ cls: "artificer", subclass: "alchemist", level: 15 });
    expect([pool(alch, "Heal ("), pool(alch, "Greater Restoration (")]).toEqual([1, 1]);
    expect(pool(build({ cls: "ranger", subclass: "feyWanderer", level: 11 }), "Summon Fey")).toBe(1);
  });

  it("Eldritch Knight: one more spell from any school at 8th, 14th and 20th", () => {
    const off = ["Charm Person", "Disguise Self", "Detect Magic", "Feather Fall", "Sleep"];
    const text = (level: number) => warns(build({ cls: "fighter", subclass: "eldritchKnight", level, prepared: off })).find((t) => /outside/.test(t)) ?? "";
    expect([3, 8, 14, 20].map((l) => /only (\w+) of/.exec(text(l))?.[1])).toEqual(["one", "two", "three", "four"]);
  });
});

describe("levelling up and down", () => {
  it("says what grows, and doesn't say it twice", () => {
    expect(gains(build({ cls: "wizard", level: 11 }))).toEqual(expect.arrayContaining(["6th-level spell slots", "Stronger cantrips"]));
    expect(gains(build({ cls: "wizard", level: 17 }))).toEqual(expect.arrayContaining(["9th-level spell slots", "Stronger cantrips", "Proficiency bonus +6"]));
    expect(gains(build({ cls: "fighter", level: 11 }))).toContain("Extra Attack improves");
    expect(gains(build({ cls: "fighter", level: 17 }))).toEqual(expect.arrayContaining(["Action Surge improves", "Indomitable improves"]));
    const bm = gains(build({ cls: "fighter", subclass: "battleMaster", level: 18 }));
    expect(bm.filter((g) => /Superiority/.test(g))).toHaveLength(1);
    for (const k of R.classes)
      for (const s of k.subclasses)
        for (let level = 11; level <= 20; level++) {
          const names = gains(build({ cls: k.id, subclass: s.id, level }));
          expect(new Set(names).size, `${k.id}/${s.id} ${level}: ${names}`).toBe(names.length);
          expect(names.length + unlocks(build({ cls: k.id, subclass: s.id, level })).length, `${k.id}/${s.id} ${level}`).toBeGreaterThan(0);
        }
  });

  it("asks for the new choices, and each is done once chosen", () => {
    const at = (c: Character, id: string) => unlocks(c).find((u) => u.id === id);
    const wl = build({ cls: "warlock", level: 15, arcanum: ["Eyebite", "Forcecage"] });
    expect(at(wl, "15:arcanum")!.title).toBe("Mystic Arcanum: choose a 8th-level spell".replace("a 8th", "an 8th"));
    expect(at(wl, "15:arcanum")!.isDone!(d(wl))).toBe(false);
    expect(at(wl, "15:arcanum")!.isDone!(d({ ...wl, arcanum: ["Eyebite", "Forcecage", "Glibness"] }))).toBe(true);
    const wiz = build({ cls: "wizard", level: 18, spellbook: ["Shield", "Misty Step"], spellMastery: ["Shield", "Misty Step"] });
    expect(at(wiz, "18:mastery")!.isDone!(d(wiz))).toBe(true);
    expect(at(build({ cls: "wizard", level: 20 }), "20:signature")).toBeTruthy();
    expect(at(build({ cls: "ranger", level: 14 }), "14:ranger")!.title).toBe("Choose a third favored enemy");
    expect([12, 14, 16, 19].every((l) => at(build({ cls: "fighter", level: l }), `${l}:asi`))).toBe(true);
  });

  it("going down takes away what no longer fits", () => {
    const wl = progression5e.demote(build({ cls: "warlock", level: 17, arcanum: ["Eyebite", "Forcecage", "Glibness", "Foresight"] }), 13, ALL);
    expect(wl.c.arcanum).toEqual(["Eyebite", "Forcecage"]);
    expect(wl.removed).toEqual(expect.arrayContaining(["Glibness (Mystic Arcanum)", "Foresight (Mystic Arcanum)"]));
    const wiz = progression5e.demote(build({ cls: "wizard", spellMastery: ["Shield", "Misty Step"], signatureSpells: ["Fireball", "Fly"] }), 17, ALL).c;
    expect([wiz.spellMastery, wiz.signatureSpells]).toEqual([[], []]);
    const hunter = progression5e.demote(build({ cls: "ranger", subclass: "hunter", level: 15, subclassPicks: ["steelWill", "volley", "standTide"] }), 10, ALL);
    expect(hunter.c.subclassPicks).toEqual(["steelWill"]);
  });

  it("saved characters: level 20 stays 20, old saves get the new fields empty", () => {
    const c = (getSystem("dnd2014")!.normalize as (r: unknown) => Character)(JSON.parse(JSON.stringify({ ...build({ cls: "wizard" }), arcanum: undefined, spellMastery: undefined, signatureSpells: undefined, favoredEnemy3: undefined })));
    expect(c.level).toBe(20);
    expect([c.arcanum, c.spellMastery, c.signatureSpells, c.favoredEnemy3]).toEqual([[], [], [], ""]);
  });

  it("multiclassing: an added warlock's arcanum is its own", () => {
    const order = [...Array.from({ length: 5 }, () => "bard"), ...Array.from({ length: 11 }, () => "warlock")];
    const c = build({ cls: "bard", level: 16, classOrder: order, multi: { warlock: { arcanum: ["Eyebite"] } } } as Partial<Character>);
    expect(asClass(c, "warlock").arcanum).toEqual(["Eyebite"]);
    expect(d(c).spellRows.some((r) => r.name === "Eyebite" && r.cls === "warlock")).toBe(true);
    expect(pool(c, "Eyebite")).toBe(1);
  });
});

it("textAt leaves the words alone below the first level of a rule", () => {
  const f: LevelFeature = { level: 1, name: "x", source: "x", text: "one", grow: { text: [[5, "one", "two"]] } };
  expect([textAt(f, 4), textAt(f, 5)]).toEqual(["one", "two"]);
});
