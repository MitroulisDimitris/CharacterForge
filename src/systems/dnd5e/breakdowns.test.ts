// The (i) cards on the Sheet: every breakdown adds up to the number the sheet shows.
import { describe, expect, it } from "vitest";
import { emptyBonusFeat, freshCharacter2014, newId, type Character } from "./character";
import { deriveCharacter, type Breakdown, type Derived } from "./derive";
import { ABILITIES, signed } from "./data/core";
import { resources5e } from "./resources";
import { RULES, classOf } from "./rules";

const ALL = ["PHB14", "XGE", "TCE"];
const item = (name: string) => ({ id: newId(), name, qty: 1, weight: 0, equipped: true });
const build = (patch: Partial<Character>): Character => {
  const c = { ...freshCharacter2014(), name: "Test", ...patch };
  const cls = classOf(RULES["2014"], c.cls);
  const arr = [15, 14, 13, 12, 10, 8];
  return { ...c, base: patch.base ?? (Object.fromEntries(cls.recommended.map((a, i) => [a, arr[i]])) as Character["base"]) };
};
const sum = (b: Breakdown) => b.lines.reduce((s, l) => s + l.value, 0);
const num = (t: string) => Number(t.replace(/[^\d-]/g, "").replace(/^\+/, ""));

const CASES: [string, Partial<Character>][] = [
  ["fighter in chain mail with shield and Defense", { cls: "fighter", level: 5, subclass: "champion", species: "human14", background: "soldier14", fightingStyle: "defense", inventory: [item("Chain Mail"), item("Shield"), item("Longsword")] }],
  ["barbarian unarmored", { cls: "barbarian", level: 5, subclass: "berserker", species: "halfOrc14", background: "outlander14" }],
  ["monk unarmored, speed bonus", { cls: "monk", level: 6, subclass: "openHand", species: "human14", background: "hermit14" }],
  ["wizard in robes", { cls: "wizard", level: 3, subclass: "evocation", species: "dwarf14", lineage: "hill", background: "sage14" }],
  ["rogue in studded leather, rolled HP", { cls: "rogue", level: 4, subclass: "thief", species: "human14", background: "criminalSpy2014", hpRolls: [1, 8, 3], inventory: [item("Studded Leather")] }],
  ["cleric in a breastplate (medium armor caps DEX), exhaustion 2", { cls: "cleric", level: 3, subclass: "life", species: "human14", background: "acolyte14", inventory: [item("Breastplate"), item("Shield")], play: { exhaustion: 2 } }],
  ["fighter with exhaustion 5 and 4", { cls: "fighter", level: 6, subclass: "champion", species: "human14", background: "soldier14", inventory: [item("Plate")], play: { exhaustion: 5 } }],
  ["level 1 sorcerer", { cls: "sorcerer", level: 1, subclass: "draconic", species: "human14", background: "sage14" }],
];

describe("score breakdowns add up to the numbers on the sheet", () => {
  for (const [name, patch] of CASES) {
    it(name, () => {
      const d = deriveCharacter(build(patch), ALL);
      const b = d.breakdowns;
      expect(sum(b.ac), "AC").toBe(d.ac);
      expect(sum(b.hp), "HP").toBe(d.hpMax);
      expect(sum(b.speed), "speed").toBe(d.speed);
      expect(sum(b.pb), "proficiency bonus").toBe(d.pb);
      expect(num(b.ac.total)).toBe(d.ac);
      expect(num(b.hp.total)).toBe(d.hpMax);
      expect(num(b.speed.total)).toBe(d.speed);
      expect(num(b.pb.total)).toBe(d.pb);
    });
  }

  it("a dwarf's speed is not reduced by heavy armor, a human's is when STR is too low", () => {
    const weak = { STR: 8, DEX: 12, CON: 14, INT: 10, WIS: 10, CHA: 10 };
    const dwarf = deriveCharacter(build({ cls: "fighter", level: 1, species: "dwarf14", lineage: "hill", background: "soldier14", base: weak, inventory: [item("Chain Mail")] }), ALL);
    const human = deriveCharacter(build({ cls: "fighter", level: 1, species: "human14", background: "soldier14", base: weak, inventory: [item("Chain Mail")] }), ALL);
    expect(dwarf.speed).toBe(25);
    expect(human.speed).toBe(20);
    expect(human.breakdowns.speed.lines.map((l) => l.label).join()).toMatch(/Chain Mail needs STR 13/);
  });

  it("names the parts in plain words", () => {
    const d = deriveCharacter(build(CASES[0][1]), ALL);
    const labels = d.breakdowns.ac.lines.map((l) => l.label).join(" | ");
    expect(labels).toMatch(/Chain Mail: base/);
    expect(labels).toMatch(/Shield/);
    expect(labels).toMatch(/Defense/);
    const hp = d.breakdowns.hp.lines.map((l) => l.label).join(" | ");
    expect(hp).toMatch(/1st level/);
    expect(hp).toMatch(/Constitution modifier × 4 levels/);
    expect(d.breakdowns.pb.notes[0]).toMatch(/\+2 at levels 1–4/);
  });
});

// ---------- the (i) cards on the rolls and the other numbers ----------
const sumR = (b: Breakdown) => Math.round(b.lines.reduce((s, l) => s + l.value, 0) * 100) / 100;

/** Every card adds up to the number the sheet shows next to it. */
function checkAll(d: Derived, c: Character) {
  const b = d.breakdowns;
  for (const a of ABILITIES) {
    expect(sumR(b.abilities[a]), `${a} score`).toBe(d.scores[a]);
    expect(b.abilities[a].total).toBe(String(d.scores[a]));
  }
  for (const s of d.saves) expect(sumR(s.info), `${s.ability} save`).toBe(s.bonus);
  for (const s of d.skills) expect(sumR(s.info), s.name).toBe(s.bonus);
  expect(sumR(b.initiative), "initiative").toBe(d.initiative);
  expect(sumR(b.passive.perception), "passive Perception").toBe(d.passivePerception);
  expect(sumR(b.passive.insight), "passive Insight").toBe(d.passiveInsight);
  expect(sumR(b.passive.investigation), "passive Investigation").toBe(d.passiveInvestigation);
  expect(sumR(b.capacity), "capacity").toBe(d.capacity);
  expect(sumR(b.languages), "languages").toBe(d.languageLimit);
  expect(sumR(b.attuned), "attuned items").toBe(d.attunedMax);
  expect(sumR(b.carried), "weight carried").toBeCloseTo(d.carried, 1);
  if (d.caster) {
    expect(sumR(b.spellDc), "spell save DC").toBe(d.spellDc);
    expect(sumR(b.spellAttack), "spell attack").toBe(d.spellAttack);
    expect(sumR(b.cantrips), "cantrips known").toBe(d.cantripLimit);
    expect(sumR(b.prepared), "spells prepared / known").toBe(d.preparedLimit);
    if (d.spell?.spellbook) expect(sumR(b.spellbook), "spellbook").toBe(d.spellbookLimit);
  }
  for (const a of d.attacks) {
    if (!a.info) continue;
    if (/^[+-]\d+$/.test(a.bonus)) expect(sumR(a.info), `${a.name} to hit`).toBe(Number(a.bonus));
    else expect(sumR(a.info), `${a.name} DC`).toBe(Number(/(\d+)$/.exec(a.bonus)![1]));
    const m = a.info.more?.[0];
    if (m) {
      const flat = Number(/d\d+([+-]\d+)?/.exec(a.damage)?.[1] ?? 0);
      expect(sumR(m), `${a.name} damage`).toBe(flat);
    }
  }
  for (const p of resources5e(c, d)) if (p.info) expect(sumR(p.info), `${p.label} pool`).toBe(p.max);
}

const CASES2: [string, Partial<Character>][] = [
  ["bard 10: Jack of All Trades and Magical Secrets", { cls: "bard", level: 10, subclass: "lore", species: "human14", background: "sage14" }],
  ["champion 7: Remarkable Athlete", { cls: "fighter", level: 7, subclass: "champion", species: "human14", background: "soldier14", inventory: [item("Longsword +1"), item("Longbow"), item("Shield")], fightingStyle: "archery" }],
  ["paladin 6: Aura of Protection, Lay on Hands", { cls: "paladin", level: 6, subclass: "devotion", species: "human14", background: "soldier14", inventory: [item("Longsword"), item("Chain Mail")] }],
  ["cleric with WIS 8 (at least 1 spell)", { cls: "cleric", level: 1, species: "human14", background: "acolyte14", base: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 8, CHA: 10 } }],
  ["wizard with STR 8 (negative numbers), spellbook", { cls: "wizard", level: 5, subclass: "evocation", species: "human14", background: "sage14", base: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 }, inventory: [item("Dagger"), item("Longsword")] }],
  ["Alert and Observant feats", { cls: "rogue", level: 3, subclass: "thief", species: "human14", background: "criminalSpy2014", bonusFeats: [{ ...emptyBonusFeat(), feat: "alert" }, { ...emptyBonusFeat(), feat: "observant", plusOne: "WIS" }] }],
  ["Gauntlets of Ogre Power, Cloak of Protection, a score over 20", { cls: "barbarian", level: 5, subclass: "berserker", species: "halfOrc14", background: "outlander14", base: { STR: 10, DEX: 12, CON: 14, INT: 8, WIS: 10, CHA: 10 }, inventory: [{ ...item("Gauntlets of Ogre Power"), attuned: true }, { ...item("Cloak of Protection"), attuned: true }, item("Greataxe")] }],
  ["monk: Unarmed Strike and Ki", { cls: "monk", level: 5, subclass: "openHand", species: "human14", background: "hermit14", inventory: [item("Shortsword")] }],
  ["hexblade warlock: Charisma attacks, Eldritch Blast", { cls: "warlock", level: 3, subclass: "hexblade", species: "human14", background: "sage14", cantrips: ["Eldritch Blast"], inventory: [item("Longsword")] }],
  ["sorcerer 5: sorcery points and slots", { cls: "sorcerer", level: 5, subclass: "draconic", species: "human14", background: "sage14" }],
  ["a score over 20 stops at 20", { cls: "barbarian", level: 5, subclass: "berserker", species: "halfOrc14", background: "outlander14", base: { STR: 18, DEX: 12, CON: 14, INT: 8, WIS: 10, CHA: 10 }, bonusFeats: [{ ...emptyBonusFeat(), feat: "athlete", plusOne: "STR" }] }],
  ["warlock with a Rod of the Pact Keeper: class cantrips use the sheet's spell numbers", { cls: "warlock", level: 3, subclass: "fiend", species: "human14", background: "sage14", cantrips: ["Eldritch Blast", "Poison Spray"], inventory: [{ ...item("Rod of the Pact Keeper, +1"), attuned: true }] }],
  ["fighter with Dueling", { cls: "fighter", level: 3, subclass: "champion", species: "human14", background: "soldier14", fightingStyle: "dueling", inventory: [item("Longsword"), item("Greatsword"), item("Longbow")] }],
  // multiclassing: hit points by each level's die, shared and pact slots, trackers per class
  ["paladin 5 / cleric 5", { cls: "paladin", level: 10, classOrder: [..."ppppp"].map(() => "paladin").concat([..."ccccc"].map(() => "cleric")), subclass: "devotion", multi: { cleric: { subclass: "life" } }, species: "human14", background: "acolyte14", inventory: [item("Chain Mail"), item("Shield")] }],
  ["warlock 2 / sorcerer 3", { cls: "warlock", level: 5, classOrder: ["warlock", "warlock", "sorcerer", "sorcerer", "sorcerer"], species: "human14", background: "sage14", cantrips: ["Eldritch Blast"], multi: { sorcerer: { subclass: "draconic", cantrips: ["Fire Bolt"] } } }],
  ["fighter 4 / rogue 1, rolled HP", { cls: "fighter", level: 5, classOrder: ["fighter", "fighter", "fighter", "fighter", "rogue"], subclass: "champion", species: "human14", background: "soldier14", hpRolls: [3, 10, 1, 8], inventory: [item("Longsword")] }],
  ["barbarian 1 / monk 2", { cls: "barbarian", level: 3, classOrder: ["barbarian", "monk", "monk"], species: "human14", background: "hermit14" }],
  ["a heavy carrier with coins", { cls: "fighter", level: 2, species: "human14", background: "soldier14", coins: { cp: 120, sp: 10, ep: 0, gp: 55, pp: 0 }, inventory: [{ ...item("Chain Mail"), weight: 55 }, { ...item("Rope"), weight: 10 }, { ...item("Pack"), weight: 12.3 }] }],
  ["barbarian 20: Primal Champion over the usual maximum", { cls: "barbarian", level: 20, subclass: "berserker", species: "human14", background: "outlander14", base: { STR: 22, DEX: 14, CON: 15, INT: 8, WIS: 10, CHA: 10 } }],
  ["monk 14: Diamond Soul", { cls: "monk", level: 14, subclass: "openHand", species: "human14", background: "hermit14" }],
  ["rogue 15: Slippery Mind", { cls: "rogue", level: 15, subclass: "thief", species: "human14", background: "criminalSpy2014" }],
  ["artificer 20: six attuned items, Soul of Artifice, Spell-Storing Item", { cls: "artificer", level: 20, subclass: "battleSmith", species: "human14", background: "sage14", inventory: ["A", "B", "C", "D", "E", "F"].map((n) => ({ ...item(n), attuned: true })) }],
  ["warlock 17: Mystic Arcanum", { cls: "warlock", level: 17, subclass: "fiend", species: "human14", background: "sage14", arcanum: ["Eyebite", "Forcecage", "Glibness", "Foresight"] }],
  ["wizard 20: Signature Spells", { cls: "wizard", level: 20, subclass: "evocation", species: "human14", background: "sage14", spellbook: ["Fireball", "Fly"], signatureSpells: ["Fireball", "Fly"] }],
  ["ranger 14: a third favored enemy's language", { cls: "ranger", level: 14, subclass: "hunter", species: "human14", background: "outlander14", favoredEnemy: "Undead", favoredEnemy2: "Beasts", favoredEnemy3: "Dragons" }],
];

describe("every (i) card adds up to its number", () => {
  for (const [name, patch] of [...CASES, ...CASES2]) {
    it(name, () => {
      const c = build(patch);
      checkAll(deriveCharacter(c, ALL), c);
    });
  }

  it("names the parts of a roll in plain words", () => {
    const c = build(CASES2[1][1]);
    const d = deriveCharacter(c, ALL);
    const skill = d.skills.find((x) => x.id === "athletics")!;
    expect(skill.info.lines.map((l) => l.label)).toContain("Strength modifier");
    expect(skill.info.lines.find((l) => l.label === "Proficiency bonus")).toBeTruthy();
    const unskilled = d.skills.find((x) => x.ability === "DEX" && !x.proficient)!;
    expect(unskilled.info.lines.map((l) => l.label)).toContain("Remarkable Athlete");
    const sword = d.attacks.find((a) => a.name === "Longsword +1")!;
    expect(sword.info!.lines.map((l) => l.label).join()).toMatch(/Proficiency bonus/);
    expect(sword.info!.more![0].total).toMatch(/^1d8 \+ \d/);
    const bow = d.attacks.find((a) => a.name === "Longbow")!;
    expect(bow.info!.lines.map((l) => l.label)).toContain("Archery (fighting style)");
  });

  it("says why a save, a skill or a weapon has no proficiency bonus", () => {
    const d = deriveCharacter(build(CASES2[4][1]), ALL);
    expect(d.saves.find((s) => s.ability === "STR")!.info.notes.join()).toMatch(/aren't proficient/);
    expect(d.skills.find((x) => x.id === "athletics")!.info.notes.join()).toMatch(/aren't proficient/);
    expect(d.attacks.find((a) => a.name === "Longsword")!.info!.notes.join()).toMatch(/aren't proficient with the Longsword/);
    expect(d.breakdowns.abilities.STR.total).toBe(String(d.scores.STR));
  });

  it("Gauntlets of Ogre Power show as a line, the cap at 20 as a negative one", () => {
    const d = deriveCharacter(build(CASES2[6][1]), ALL);
    const str = d.breakdowns.abilities.STR;
    expect(str.lines.map((l) => l.label)).toContain("Gauntlets of Ogre Power");
    expect(d.scores.STR).toBe(19);
    const capped = deriveCharacter(build(CASES2[10][1]), ALL);
    expect(capped.scores.STR).toBe(20);
    expect(capped.breakdowns.abilities.STR.lines.some((l) => l.value < 0 && /stop at 20/.test(l.label))).toBe(true);
  });

  it("Bard Magical Secrets take two spells from the known total", () => {
    const d = deriveCharacter(build(CASES2[0][1]), ALL);
    const lines = d.breakdowns.prepared.lines;
    expect(lines.find((l) => l.label === "Magical Secrets")?.value).toBe(-2);
  });

  it("a cleric with a low Wisdom still gets one prepared spell", () => {
    const d = deriveCharacter(build(CASES2[3][1]), ALL);
    expect(d.preparedLimit).toBe(1);
    expect(d.breakdowns.prepared.lines.map((l) => l.label)).toContain("At least 1 spell");
  });

  it("every ability's card says what its modifier is", () => {
    const d = deriveCharacter(build(CASES2[4][1]), ALL);
    expect(d.breakdowns.abilities.STR.notes[0]).toMatch(/= -1$/);
  });

  it("a class cantrip's attack and save DC are the sheet's spell attack and DC, Rod of the Pact Keeper included", () => {
    const d = deriveCharacter(build(CASES2[11][1]), ALL);
    expect(d.spellAttack).toBeGreaterThan(d.pb + d.mods.CHA);
    const blast = d.attacks.find((a) => a.name === "Eldritch Blast")!;
    expect(blast.bonus).toBe(signed(d.spellAttack));
    const spray = d.attacks.find((a) => a.name === "Poison Spray")!;
    expect(spray.bonus).toMatch(new RegExp(`${d.spellDc}$`));
    expect(blast.info!.lines.map((l) => l.label).join()).toMatch(/Rod of the Pact Keeper/);
  });

  it("Dueling adds 2 damage to a one-handed melee weapon, not to a two-handed one or a bow", () => {
    const d = deriveCharacter(build(CASES2[12][1]), ALL);
    const dmg = (n: string) => d.attacks.find((a) => a.name === n)!.info!.more![0];
    expect(dmg("Longsword").lines.map((l) => l.label)).toContain("Dueling (fighting style)");
    expect(dmg("Greatsword").lines.map((l) => l.label)).not.toContain("Dueling (fighting style)");
    expect(dmg("Longbow").lines.map((l) => l.label)).not.toContain("Dueling (fighting style)");
  });

  it("Hit Dice card", () => {
    const d = deriveCharacter(build(CASES2[2][1]), ALL);
    expect(d.breakdowns.hitDice.total).toBe(d.hitDice);
    expect(sumR(d.breakdowns.hitDice)).toBe(d.level);
  });
});
