// Golden tests for 2014 characters at levels 6-10 (task 2 of docs/levels-6-10.md: the engine and the class-table
// numbers; class features at 6-10 come with each class's task). Values worked out by hand from the class tables
// (data2014/tables.ts, checked on the book pages).
import { describe, expect, it } from "vitest";
import { freshCharacter2014, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { progression5e } from "./progression";
import { parseUses, resources5e } from "./resources";
import { classRolls, spellDamageAdds, spellDiceBits } from "./rollSpecs";
import { cantripDamage } from "./data/spells";
import { dnd2014 } from "./index";
import { RULES } from "./rules";

const ALL = ["PHB14", "XGE", "TCE"];
/** Human (+1 to all): STR 16, DEX 14, CON 15, INT 11, WIS 13, CHA 9 before improvements. */
const build = (patch: Partial<Character>): Character => ({
  ...freshCharacter2014(),
  name: "T",
  species: "human14",
  background: "sage14",
  base: { STR: 15, DEX: 13, CON: 14, INT: 10, WIS: 12, CHA: 8 },
  ...patch,
});
const d = (c: Character) => deriveCharacter(c, ALL);
const unlocks = (c: Character, level: number) => progression5e.unlocksAt({ ...c, level }, d({ ...c, level }), level).map((u) => u.id);
const featText = (c: Character, name: string) => d(c).featureGroups.flatMap((g) => g.items).find((f) => f.name === name)?.text ?? "";
const pool = (c: Character, label: string) => resources5e(c, d(c)).find((p) => p.label.startsWith(label))?.max;

describe("2014 classes, levels 6-10", () => {
  it("every class goes to level 10", () => {
    for (const k of RULES["2014"].classes) expect(k.maxLevel, k.id).toBe(10);
  });

  it("proficiency bonus +4 from 9th", () => {
    expect(d(build({ cls: "rogue", level: 8 })).pb).toBe(3);
    expect(d(build({ cls: "rogue", level: 9 })).pb).toBe(4);
  });

  it("hit points to 10th", () => {
    // Fighter 10, CON 15 (+2): 10+2 + 9 × (6+2) = 84
    expect(d(build({ cls: "fighter", level: 10 })).hpMax).toBe(84);
    // Wizard 7, CON 15 (+2): 6+2 + 6 × (4+2) = 44
    expect(d(build({ cls: "wizard", level: 7 })).hpMax).toBe(44);
  });

  it("spell slots, cantrips and spells known from the tables", () => {
    const wiz = d(build({ cls: "wizard", level: 10 }));
    expect(wiz.slots).toEqual([4, 3, 3, 3, 2]);
    expect(wiz.cantripLimit).toBe(5);
    expect(d(build({ cls: "cleric", level: 7 })).slots).toEqual([4, 3, 3, 1]);
    expect(d(build({ cls: "paladin", level: 9 })).slots).toEqual([4, 3, 2]);
    const rgr = d(build({ cls: "ranger", level: 10 }));
    expect(rgr.slots).toEqual([4, 3, 2]);
    expect(rgr.preparedLimit).toBe(6);
    const sor = d(build({ cls: "sorcerer", level: 10 }));
    expect([sor.sorceryPoints, sor.metamagicLimit, sor.preparedLimit, sor.cantripLimit]).toEqual([10, 3, 11, 6]);
    const bard = d(build({ cls: "bard", level: 10 }));
    expect([bard.cantripLimit, bard.preparedLimit, bard.secretsLimit]).toEqual([4, 12, 2]); // 14 known: 12 bard spells + 2 Magical Secrets
    const art = d(build({ cls: "artificer", level: 9 }));
    expect(art.slots).toEqual([4, 3, 2]);
  });

  it("warlock pact slots: two 4th-level at 7th, two 5th-level at 9th", () => {
    expect(d(build({ cls: "warlock", level: 7 })).slots).toEqual([0, 0, 0, 2]);
    expect(d(build({ cls: "warlock", level: 9 })).slots).toEqual([0, 0, 0, 0, 2]);
    expect(unlocks(build({ cls: "warlock" }), 7)).toContain("7:invocations");
    expect(unlocks(build({ cls: "warlock" }), 8)).not.toContain("8:invocations");
  });

  it("Eldritch Knight at 10th: 3 cantrips, slots 4 3", () => {
    const ek = d(build({ cls: "fighter", subclass: "eldritchKnight", level: 10 }));
    expect(ek.slots).toEqual([4, 3]);
    expect(ek.cantripLimit).toBe(3);
  });

  it("class numbers that grow: rages, ki, speed, Channel Divinity, Wild Shape", () => {
    expect(featText(build({ cls: "barbarian", level: 9 }), "Rage")).toContain("4 rages per Long Rest, +3 damage");
    expect(pool(build({ cls: "barbarian", level: 6 }), "Rage")).toBe(4);
    expect(pool(build({ cls: "monk", level: 10 }), "Ki")).toBe(10);
    // Human 30 ft + Unarmored Movement +20 at 10th
    expect(d(build({ cls: "monk", level: 10 })).speed).toBe(50);
    expect(d(build({ cls: "monk", level: 6 })).speed).toBe(45);
    expect(pool(build({ cls: "cleric", level: 6 }), "Channel Divinity")).toBe(2);
    expect(pool(build({ cls: "cleric", level: 5 }), "Channel Divinity")).toBe(1);
    expect(featText(build({ cls: "cleric", level: 8 }), "Destroy Undead")).toContain("CR 1 or lower");
    expect(featText(build({ cls: "druid", level: 8 }), "Wild Shape")).toContain("Max CR 1.");
    expect(featText(build({ cls: "druid", level: 6 }), "Wild Shape")).toContain("Max CR 1/2 (no flying)");
  });

  it("Ability Score Improvements at 8th for all, 6th for Fighters, 10th for Rogues", () => {
    expect(unlocks(build({ cls: "wizard" }), 8)).toContain("8:asi");
    expect(unlocks(build({ cls: "wizard" }), 6)).not.toContain("6:asi");
    expect(unlocks(build({ cls: "fighter" }), 6)).toContain("6:asi");
    expect(unlocks(build({ cls: "rogue" }), 10)).toContain("10:asi");
    // Fighter 6: +2 CON at 6th (level 4 left on +2 CHA): CON 15 → 17
    const f6 = build({ cls: "fighter", level: 6, laterAsi: { 6: { feat: "asi", mode: "+2", a: "CON", b: "STR", plusOne: "CON", choices: freshCharacter2014().level4Choices } } });
    expect(d(f6).scores.CON).toBe(17);
    expect(d(f6).scores.CHA).toBe(11);
    // the same pick below its level does nothing
    expect(d({ ...f6, level: 5 }).scores.CON).toBe(15);
    // +1 to two at 8th
    const w8 = build({ cls: "wizard", level: 8, laterAsi: { 8: { feat: "asi", mode: "+1+1", a: "INT", b: "DEX", plusOne: "INT", choices: freshCharacter2014().level4Choices } } });
    expect([d(w8).scores.INT, d(w8).scores.DEX]).toEqual([12, 15]);
  });

  it("a feat can't be taken twice", () => {
    const c = build({ cls: "fighter", level: 6, level4Feat: "alert", laterAsi: { 6: { feat: "alert", mode: "+2", a: "STR", b: "CON", plusOne: "STR", choices: freshCharacter2014().level4Choices } } });
    expect(d(c).warnings.map((w) => w.text)).toContain("Alert is already taken: pick another feat at level 6.");
  });

  it("lowering from 10 to 5 drops what no longer fits", () => {
    const c = build({ cls: "sorcerer", level: 10, metamagic: ["careful", "distant", "empowered"] });
    const { c: low } = progression5e.demote(c, 5, ALL);
    expect(low.level).toBe(5);
    expect(low.metamagic).toEqual(["careful", "distant"]);
  });
});

describe("Shared choices (task 4)", () => {
  it("Expertise grows: Rogue 2 → 4 at 6th, Bard 2 → 4 at 10th", () => {
    const r = build({ cls: "rogue", level: 6, classSkills: ["stealth", "perception", "acrobatics", "deception"], expertise: ["stealth", "perception"] });
    expect(d(r).warnings.map((w) => w.text)).toContain("Expertise: choose 2 more.");
    expect(unlocks(build({ cls: "rogue" }), 6)).toContain("6:expertise");
    expect(unlocks(build({ cls: "bard" }), 10)).toContain("10:expertise");
    expect(unlocks(build({ cls: "bard" }), 9)).not.toContain("9:expertise");
    // lowering back to 5 keeps only the first two
    const four = { ...r, expertise: ["stealth", "perception", "acrobatics", "deception"] };
    expect(progression5e.demote(four, 5, ALL).c.expertise).toEqual(["stealth", "perception"]);
  });

  it("Magical Secrets: two at bard 10 (two of the Spells Known), two more for Lore at 6", () => {
    const bard10 = build({ cls: "bard", subclass: "valor", level: 10 });
    expect(d(bard10).secretsLimit).toBe(2);
    expect(d(bard10).preparedLimit).toBe(12); // 14 known, 2 of them are the secrets
    expect(d(build({ cls: "bard", subclass: "lore", level: 6 })).secretsLimit).toBe(2);
    expect(d(build({ cls: "bard", subclass: "lore", level: 6 })).preparedLimit).toBe(9);
    expect(d(build({ cls: "bard", subclass: "lore", level: 10 })).secretsLimit).toBe(4);
    expect(unlocks(build({ cls: "bard", subclass: "lore" }), 6)).toContain("6:secrets");
    // any class's spell of a level the bard can cast
    const ok = d({ ...bard10, secrets: ["Fireball", "Counterspell"] });
    expect(ok.warnings.filter((w) => w.text.startsWith("Magical Secrets"))).toEqual([]);
    expect(ok.spellRows.some((r) => r.name === "Fireball" && r.source === "Magical Secrets")).toBe(true);
    const tooHigh = d({ ...bard10, secrets: ["Fireball", "Chain Lightning"] });
    expect(tooHigh.warnings.map((w) => w.text).join(" ")).toMatch(/Magical Secrets: (Chain Lightning isn't a spell in this app|Chain Lightning is a 6th-level spell)/);
  });

  it("Tasha's versatility swaps are offered (optional) at improvement levels", () => {
    const u = progression5e.unlocksAt({ ...build({ cls: "cleric" }), level: 8 }, d({ ...build({ cls: "cleric" }), level: 8 }), 8);
    expect(u.find((x) => x.id === "8:versatility")).toMatchObject({ optional: true, title: "Optional: Cantrip Versatility" });
  });
});

describe("Barbarian 6-10 (task 5)", () => {
  it("class features and growing numbers", () => {
    expect(featText(build({ cls: "barbarian", level: 7 }), "Feral Instinct")).toContain("Advantage on initiative");
    expect(featText(build({ cls: "barbarian", level: 9 }), "Brutal Critical")).toContain("Roll 1 additional weapon damage die");
    expect(featText(build({ cls: "barbarian", level: 8 }), "Brutal Critical")).toBe("");
  });
  it("every path has its 6th and 10th-level features", () => {
    for (const p of RULES["2014"].classes.find((k) => k.id === "barbarian")!.subclasses)
      for (const lvl of [6, 10]) expect(p.features.some((f) => f.level === lvl), `${p.id} ${lvl}`).toBe(true);
  });
  it("Totem Warrior picks an Aspect of the Beast at 6th; numbers grow by level", () => {
    expect(unlocks(build({ cls: "barbarian", subclass: "totemWarrior" }), 6)).toContain("6:picks");
    expect(featText(build({ cls: "barbarian", subclass: "ancestralGuardian", level: 10 }), "Spirit Shield")).toContain("3d6");
    expect(featText(build({ cls: "barbarian", subclass: "stormHerald", level: 10 }), "Storm Aura")).toContain("sea 2d6");
    expect(pool(build({ cls: "barbarian", subclass: "beast", level: 10 }), "Infectious Fury")).toBe(4);
  });
});

describe("Bard 6-10 (task 6)", () => {
  it("class features and growing numbers", () => {
    expect(featText(build({ cls: "bard", level: 6 }), "Countercharm")).toContain("Advantage on saves against being frightened or charmed");
    expect(featText(build({ cls: "bard", level: 9 }), "Song of Rest")).toContain("1d8");
    expect(featText(build({ cls: "bard", level: 10 }), "Bardic Inspiration")).toContain("d10");
  });
  it("every college has its 6th-level feature; numbers grow", () => {
    for (const p of RULES["2014"].classes.find((k) => k.id === "bard")!.subclasses) expect(p.features.some((f) => f.level === 6), p.id).toBe(true);
    expect(featText(build({ cls: "bard", subclass: "whispers", level: 10 }), "Psychic Blades")).toContain("5d6");
    expect(featText(build({ cls: "bard", subclass: "glamour", level: 10 }), "Mantle of Inspiration")).toMatch(/^11 /);
    expect(pool(build({ cls: "bard", subclass: "glamour", level: 6 }), "Mantle of Majesty")).toBe(1);
  });
});

describe("The other classes 6-10 (tasks 7-17)", () => {
  const cls = (id: string) => RULES["2014"].classes.find((k) => k.id === id)!;
  const rows = (c: Character) => d(c).spellRows.map((r) => r.name);
  const texts = (c: Character) => d(c).warnings.map((w) => w.text);

  it("every subclass of every class has a feature between 6th and 10th level", () => {
    for (const k of RULES["2014"].classes)
      for (const s of k.subclasses) expect(s.features.some((f) => f.level >= 6 && f.level <= 10), `${k.id}: ${s.id}`).toBe(true);
  });

  it("subclass spells at 7th and 9th (domains, circles, oaths, patrons)", () => {
    const life = build({ cls: "cleric", subclass: "life", level: 7 });
    expect(rows(life)).toEqual(expect.arrayContaining(["Death Ward", "Guardian of Faith"]));
    expect(rows({ ...life, level: 6 })).not.toContain("Death Ward");
    expect(rows(build({ cls: "druid", subclass: "land", subclassOption: "arctic", level: 9 }))).toContain("Cone of Cold");
    expect(rows(build({ cls: "paladin", subclass: "vengeance", level: 9 }))).toEqual(expect.arrayContaining(["Haste", "Protection from Energy"]));
    expect(cls("warlock").subclasses.find((s) => s.id === "fiend")!.expanded).toEqual(expect.arrayContaining([["Fire Shield", 7], ["Flame Strike", 9]]));
    expect(cls("warlock").subclasses.find((s) => s.id === "genie")!.options!.find((o) => o.id === "dao")!.expanded).toEqual(expect.arrayContaining([["Stone Shape", 7], ["Wall of Stone", 9]]));
  });

  it("numbers on the sheet: Aura of Protection, Remarkable Athlete, WIS saves at 7th", () => {
    const pal5 = d(build({ cls: "paladin", level: 5 })), pal6 = d(build({ cls: "paladin", level: 6 }));
    // base CHA 8 + 1 (human) = 9 → −1, so the aura gives its minimum, +1
    expect(pal6.saves.find((s) => s.ability === "WIS")!.bonus - pal5.saves.find((s) => s.ability === "WIS")!.bonus).toBe(1);
    const champ = (l: number) => d(build({ cls: "fighter", subclass: "champion", level: l })).skills.find((s) => s.id === "acrobatics")!;
    expect(champ(7).bonus - champ(6).bonus).toBe(2); // ceil(3 / 2), not proficient
    const sam = (l: number) => d(build({ cls: "fighter", subclass: "samurai", level: l })).saves.find((s) => s.ability === "WIS")!.proficient;
    expect([sam(6), sam(7)]).toEqual([false, true]);
  });

  it("Champion's second style, the PHB ranger's extra enemy and terrains", () => {
    const champ = build({ cls: "fighter", subclass: "champion", level: 10, fightingStyle: "dueling", inventory: [{ id: "mail", name: "Chain Mail", qty: 1, weight: 0 }] });
    expect(texts(champ)).toContain("Additional Fighting Style: choose a second style.");
    expect(d({ ...champ, fightingStyle2: "defense" }).ac).toBe(d(champ).ac + 1);
    expect(unlocks(build({ cls: "fighter", subclass: "champion" }), 10)).toContain("10:style2");
    const ranger = build({ cls: "ranger", level: 6, favoredEnemy: "Undead", favoredTerrain: "Forest" });
    expect(texts(ranger)).toEqual(expect.arrayContaining(["Choose a second favored enemy (6th level).", "Choose a second favored terrain (6th level)."]));
    expect(texts({ ...ranger, favoredEnemy2: "Fiends", favoredTerrain2: "Swamp" }).filter((t) => t.includes("(6th level)"))).toEqual([]);
    expect(unlocks(build({ cls: "ranger" }), 6)).toContain("6:ranger");
  });

  it("picks that grow: maneuvers, runes (Hill and Storm from 7th), disciplines, kensei weapons", () => {
    expect(unlocks(build({ cls: "fighter", subclass: "battleMaster" }), 7)).toContain("7:picks");
    expect(featText(build({ cls: "fighter", subclass: "battleMaster", level: 10 }), "Superiority Dice")).toContain("5 superiority dice (d10)");
    const rk = build({ cls: "fighter", subclass: "runeKnight", level: 6, subclassPicks: ["fire", "hill"] });
    expect(texts(rk)).toContain("Hill Rune needs fighter level 7.");
    expect(texts({ ...rk, level: 7 })).not.toContain("Hill Rune needs fighter level 7.");
    expect(unlocks(build({ cls: "monk", subclass: "fourElements" }), 6)).toContain("6:picks");
    expect(unlocks(build({ cls: "monk", subclass: "kensei" }), 6)).toContain("6:picks");
    expect(unlocks(build({ cls: "ranger", subclass: "hunter" }), 7)).toContain("7:picks");
  });

  it("invocations and infusions with level requirements", () => {
    const wl = build({ cls: "warlock", level: 7, invocations: ["agonizingBlast", "sculptorOfFlesh", "dreadfulWord", "devilsSight"] });
    expect(texts(wl).filter((t) => t.includes("Sculptor of Flesh"))).toEqual([]);
    expect(texts({ ...build({ cls: "artificer", level: 9 }), infusions: ["helmOfAwareness"] })).toContain("Infusions: Helm of Awareness needs artificer level 10.");
  });

  it("class features and uses", () => {
    expect(pool(build({ cls: "fighter", level: 9 }), "Indomitable")).toBe(1);
    expect(featText(build({ cls: "druid", subclass: "moon", level: 9 }), "Circle Forms (6th)")).toContain("up to CR 3");
    expect(featText(build({ cls: "monk", level: 7 }), "Evasion")).toContain("no damage on a success");
    expect(featText(build({ cls: "rogue", subclass: "scout", level: 9 }), "Superior Mobility")).toContain("+10 ft");
    expect(featText(build({ cls: "ranger", level: 6, rangerTasha: true }, ), "Favored Foe")).toContain("1d6");
    expect(featText(build({ cls: "paladin", subclass: "conquest", level: 8 }), "Aura of Conquest")).toMatch(/^4 psychic/);
  });
});

describe("In play at 6-10 (task 18)", () => {
  const MODS = { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 };
  // counted by hand in resources.ts
  const SPECIAL = ["Balm of the Summer Court", "Healing Light", "Eldritch Cannon"];
  const rolls = (c: Character) => classRolls(d(c)).map((r) => `${r.name}: ${r.text}`);

  it("every feature's uses text up to 10th level becomes a tracker", () => {
    const bad: string[] = [];
    for (const k of RULES["2014"].classes)
      for (const f of [...k.features, ...k.subclasses.flatMap((s) => s.features)])
        if (f.level <= 10 && f.uses && !SPECIAL.includes(f.name) && !parseUses(f.uses, 3, MODS)) bad.push(`${k.id}: ${f.name} (${f.uses})`);
    expect(bad).toEqual([]);
  });

  it("pools that grow: superiority dice, Psionic Energy dice, once-a-day invocations", () => {
    expect(pool(build({ cls: "fighter", subclass: "battleMaster", level: 6 }), "Superiority dice (d8)")).toBe(4);
    expect(pool(build({ cls: "fighter", subclass: "battleMaster", level: 7 }), "Superiority dice (d8)")).toBe(5);
    expect(pool(build({ cls: "fighter", subclass: "battleMaster", level: 10 }), "Superiority dice (d10)")).toBe(5);
    expect(pool(build({ cls: "rogue", subclass: "soulknife", level: 5 }), "Psionic Energy dice (d8)")).toBe(6);
    expect(pool(build({ cls: "warlock", level: 7, invocations: ["agonizingBlast", "sculptorOfFlesh", "devilsSight", "mireTheMind"] }), "Sculptor of Flesh")).toBe(1);
    expect(pool(build({ cls: "fighter", level: 9 }), "Indomitable")).toBe(1);
    expect(pool(build({ cls: "cleric", level: 10 }), "Divine Intervention")).toBe(1);
    expect(pool(build({ cls: "druid", subclass: "dreams", level: 7 }), "Balm of the Summer Court")).toBe(7);
    expect(pool(build({ cls: "warlock", subclass: "celestial", level: 7 }), "Healing Light")).toBe(8);
  });

  it("roll chips for the new dice", () => {
    expect(rolls(build({ cls: "cleric", subclass: "life", level: 8 }))).toContain("Divine Strike: 1d8 radiant");
    expect(rolls(build({ cls: "cleric", subclass: "light", level: 8 })).some((r) => r.startsWith("Divine Strike"))).toBe(false);
    expect(rolls(build({ cls: "fighter", subclass: "battleMaster", level: 10 }))).toContain("Superiority Die: 1d10");
    expect(rolls(build({ cls: "warlock", subclass: "fathomless", level: 10 }))).toEqual(expect.arrayContaining(["Tentacle of the Deeps: 2d8 cold", "Guardian Coil: 2d8"]));
    expect(rolls(build({ cls: "artificer", subclass: "battleSmith", level: 9 }))).toContain("Arcane Jolt (damage): 2d6 force");
    expect(rolls(build({ cls: "ranger", level: 6, rangerTasha: true }))).toContain("Favored Foe: 1d6");
  });
});

describe("feature bonuses on spell damage", () => {
  const bonus = (c: Character, spell: string) => {
    const dd = d(c);
    const s = dd.rules.getSpell(spell)!;
    const text = s.level === 0 ? cantripDamage(s, c.level)! : s.damage!;
    return spellDiceBits(text, { label: spell, mod: 0, adds: spellDamageAdds(dd, s, dd.castAbility) })
      .filter((b) => b.spec)
      .map((b) => b.spec!.parts?.map((p) => p.label).join(",") ?? "");
  };
  it("Potent Spellcasting: WIS on cleric cantrips from 8th", () => {
    const cleric = build({ cls: "cleric", subclass: "light", level: 8, cantrips: ["Sacred Flame"] });
    expect(bonus(cleric, "Sacred Flame")).toEqual(["Wisdom (Potent Spellcasting)"]);
    expect(bonus({ ...cleric, level: 7 }, "Sacred Flame")).toEqual([""]);
  });
  it("Elemental Affinity: CHA on the ancestry's damage type only", () => {
    const sor = build({ cls: "sorcerer", subclass: "draconic", subclassOption: "red", level: 6 });
    expect(bonus(sor, "Fire Bolt")).toEqual(["Charisma (Elemental Affinity)"]);
    expect(bonus(sor, "Ray of Frost")).toEqual([""]);
    expect(bonus({ ...sor, level: 5 }, "Fire Bolt")).toEqual([""]);
  });
  it("Empowered Evocation: INT on wizard evocation spells at 10th", () => {
    const wiz = build({ cls: "wizard", subclass: "evocation", level: 10 });
    expect(bonus(wiz, "Fire Bolt")).toEqual(["Intelligence (Empowered Evocation)"]);
    expect(bonus(wiz, "Chill Touch")).toEqual([""]);
  });
  it("the bonus shows on the chip and isn't added to 'increases by' dice", () => {
    const bits = spellDiceBits("1d10 fire. It increases by 1d10 when you reach 5th level.", { label: "X", mod: 0, adds: [{ part: { label: "A", value: 3 } }] }).filter((b) => b.spec);
    expect(bits.map((b) => b.text)).toEqual(["1d10 + 3", "1d10"]);
  });
});

describe("importing a file without a subclass", () => {
  it("gets the class's first subclass, or none below the subclass level", () => {
    const fighter = dnd2014.normalize({ edition: "2014", cls: "fighter", level: 7 });
    expect(fighter.subclass).toBe(RULES["2014"].classes.find((k) => k.id === "fighter")!.subclasses[0].id);
    expect(fighter.subclassOption).toBe("");
    expect(dnd2014.normalize({ edition: "2014", cls: "fighter", level: 2 }).subclass).toBe("");
    expect(dnd2014.normalize({ edition: "2014", cls: "fighter", level: 7, subclass: "draconic" }).subclass).not.toBe("draconic");
    expect(dnd2014.normalize({ edition: "2014", cls: "fighter", level: 7, subclass: "" }).subclass).toBe("");
    expect(dnd2014.normalize({ edition: "2014", cls: "sorcerer", level: 3, subclass: "draconic" }).subclass).toBe("draconic");
  });
});
