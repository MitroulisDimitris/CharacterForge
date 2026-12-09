// The Actions tab's rows (docs/actions-tab.md): the right things in the right group for a few characters, what is
// greyed out and why, and that the feature table still matches the features the sheet can show.
import { describe, expect, it } from "vitest";
import { freshCharacter2014, newId, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { RULES, classOf } from "./rules";
import { resources5e } from "./resources";
import { actionsOf } from "./actions";
import { ACTION_KINDS } from "./data2014/actionKinds";
import { STANDARD_ACTIONS } from "./data2014/standardActions";
import { INVOCATIONS, INFUSIONS, PACT_BOONS } from "./data2014/warlock";

const ALL = ["PHB14", "XGE", "TCE"];
const item = (name: string, qty = 1) => ({ id: newId(), name, qty, weight: 0, equipped: true });
const build = (patch: Partial<Character>): Character => {
  const c = { ...freshCharacter2014(), name: "Test", ...patch };
  const cls = classOf(RULES["2014"], c.cls);
  const arr = [15, 14, 13, 12, 10, 8];
  return { ...c, base: patch.base ?? (Object.fromEntries(cls.recommended.map((a, i) => [a, arr[i]])) as Character["base"]) };
};
const view = (patch: Partial<Character>) => {
  const c = build(patch);
  const d = deriveCharacter(c, ALL);
  return { c, d, v: actionsOf(c, d, resources5e(c, d)) };
};
const names = (rows: { name: string }[]) => rows.map((r) => r.name);

describe("Actions tab", () => {
  it("a fighter: Action Surge is free, Second Wind a bonus action, two attacks, standard actions", () => {
    const { v } = view({ cls: "fighter", level: 5, subclass: "champion", species: "human14", background: "soldier14", inventory: [item("Longsword"), item("Chain Mail")] });
    expect(names(v.free.rows)).toContain("Action Surge");
    expect(names(v.bonus.rows)).toContain("Second Wind");
    expect(v.attackNote).toMatch(/twice/);
    expect(names(v.action.rows)).toEqual(expect.arrayContaining(["Longsword", "Dash", "Disengage", "Dodge", "Help", "Hide", "Ready", "Search", "Use an Object"]));
    expect(names(v.reaction.rows)).toContain("Opportunity attack");
    expect(names(v.always)).toEqual(expect.arrayContaining(["Grapple", "Shove"]));
  });

  it("a used-up feature is greyed out and says when it comes back", () => {
    const { c, d } = view({ cls: "fighter", level: 5, subclass: "champion", species: "human14", background: "soldier14" });
    const used = { ...c, spent: { "f-action-surge": 1 } };
    const v = actionsOf(used, d, resources5e(used, d));
    const row = v.free.rows.find((r) => r.name === "Action Surge")!;
    expect(row.ok).toBe(false);
    expect(row.why).toMatch(/short rest/);
    expect(v.free.rows.find((r) => r.name === "Action Surge")?.pool?.left).toBe(0);
  });

  it("a rogue: Cunning Action is a bonus action, Uncanny Dodge a reaction, Sneak Attack a boost", () => {
    const { v } = view({ cls: "rogue", level: 5, subclass: "thief", species: "human14", background: "criminalSpy2014" });
    expect(names(v.bonus.rows)).toContain("Cunning Action");
    expect(names(v.reaction.rows)).toContain("Uncanny Dodge");
    expect(names(v.boost.rows)).toContain("Sneak Attack");
    expect(v.bonus.rows.find((r) => r.name === "Sneak Attack")).toBeUndefined();
  });

  it("a monk: Flurry of Blows, Patient Defense and Step of the Wind cost 1 ki each", () => {
    const { v } = view({ cls: "monk", level: 5, subclass: "openHand", species: "human14", background: "hermit14" });
    for (const n of ["Flurry of Blows", "Patient Defense", "Step of the Wind"]) {
      const r = v.bonus.rows.find((x) => x.name === n);
      expect(r, n).toBeTruthy();
      expect(r!.cost).toBe("1 ki point");
      expect(r!.pool?.id).toBe("f-ki");
    }
    expect(names(v.bonus.rows)).toContain("Martial Arts");
  });

  it("a sorcerer: Quickened Spell costs 2 sorcery points and is a bonus action", () => {
    const { v } = view({ cls: "sorcerer", level: 5, subclass: "draconic", species: "human14", background: "sage14", metamagic: ["quickened", "twinned"] });
    const q = v.bonus.rows.find((r) => r.name === "Metamagic: Quickened Spell");
    expect(q?.cost).toBe("2 sorcery points");
    expect(q?.pool?.id).toBe("sorcery");
    expect(names(v.boost.rows)).toContain("Metamagic: Twinned Spell");
    expect(v.boost.rows.find((r) => r.name === "Metamagic: Twinned Spell")?.cost).toMatch(/= spell level/);
  });

  it("a cleric: spells by casting time, greyed out when no slot is left, the bonus-action rule appears", () => {
    const { c, d } = view({ cls: "cleric", level: 3, subclass: "life", species: "human14", background: "acolyte14", prepared: ["Cure Wounds", "Healing Word", "Bless", "Shield of Faith", "Guiding Bolt"], cantrips: ["Sacred Flame", "Guidance", "Light"] });
    const pools = resources5e(c, d);
    const full = actionsOf(c, d, pools);
    expect(full.action.spells.map((s) => s.row.name)).toEqual(expect.arrayContaining(["Sacred Flame", "Cure Wounds", "Bless"]));
    expect(full.bonus.spells.map((s) => s.row.name)).toEqual(expect.arrayContaining(["Healing Word", "Shield of Faith"]));
    expect(full.action.spells[0].row.level).toBe(0);
    const spellNames = [...full.action.spells, ...full.bonus.spells].map((x) => x.row.name);
    expect(new Set(spellNames).size).toBe(spellNames.length); // a domain spell that is also prepared is one row
    expect(full.bonus.tip).toMatch(/cantrip/);
    expect(names(full.action.rows)).toContain("Channel Divinity");
    const none = { ...c, spent: { slot1: 99, slot2: 99 } };
    const v = actionsOf(none, d, pools);
    expect(v.action.spells.find((s) => s.row.name === "Cure Wounds")?.ok).toBe(false);
    expect(v.action.spells.find((s) => s.row.name === "Cure Wounds")?.why).toMatch(/slot/);
    expect(v.action.spells.find((s) => s.row.name === "Sacred Flame")?.ok).toBe(true);
  });

  it("conditions change the options: stunned blocks actions and reactions, restrained stops Dash, poisoned gives attack disadvantage", () => {
    const base = { cls: "fighter" as const, level: 5, subclass: "champion", species: "human14", background: "soldier14", inventory: [item("Longsword")] };
    const stunned = view({ ...base, play: { conditions: ["stunned"] } }).v;
    expect(stunned.blocked).toMatch(/Stunned/);
    expect(stunned.action.rows.find((r) => r.name === "Longsword")?.ok).toBe(false);
    expect(stunned.reaction.rows.find((r) => r.name === "Opportunity attack")?.ok).toBe(false);
    expect(stunned.free.rows.find((r) => r.name === "Move")?.ok).toBe(false);
    const restrained = view({ ...base, play: { conditions: ["restrained"] } }).v;
    expect(restrained.blocked).toBeNull();
    expect(restrained.action.rows.find((r) => r.name === "Dash")?.ok).toBe(false);
    expect(restrained.action.rows.find((r) => r.name === "Dash")?.why).toMatch(/speed is 0/i);
    expect(restrained.action.rows.find((r) => r.name === "Longsword")?.tags.join()).toMatch(/Disadvantage/);
    const poisoned = view({ ...base, play: { conditions: ["poisoned"] } }).v;
    expect(poisoned.action.rows.find((r) => r.name === "Longsword")?.tags.join()).toMatch(/Disadvantage \(Poisoned\)/);
    expect(poisoned.action.rows.find((r) => r.name === "Dash")?.ok).toBe(true);
    const fine = view(base).v;
    expect(fine.effects).toEqual([]);
    expect(fine.action.rows.find((r) => r.name === "Longsword")?.tags).toEqual([]);
  });

  it("concentration: a second concentration spell says the first would end", () => {
    const { c, d, v } = view({ cls: "cleric", level: 3, subclass: "life", species: "human14", background: "acolyte14", prepared: ["Bless", "Cure Wounds", "Shield of Faith"], play: { conc: "Bless" } });
    expect(resources5e(c, d).length).toBeGreaterThan(0);
    expect(v.bonus.spells.find((s) => s.row.name === "Shield of Faith")?.tags.join()).toMatch(/Ends concentration on Bless/);
  });

  it("the standard actions carry the book's words", () => {
    const dash = STANDARD_ACTIONS.find((s) => s.id === "dash")!;
    expect(dash.text[0]).toMatch(/^When you take the Dash action/);
    expect(STANDARD_ACTIONS.find((s) => s.id === "grapple")!.text.join(" ")).toMatch(/free hand/);
    expect(STANDARD_ACTIONS.find((s) => s.id === "opportunity")!.text[0]).toMatch(/provoking creature\. The attack interrupts/);
    for (const s of STANDARD_ACTIONS) expect(s.text.length, s.id).toBeGreaterThan(0);
  });
});

describe("the action kinds table", () => {
  const R = RULES["2014"] as any;
  const known = new Set<string>();
  const add = (n?: string) => n && known.add(n);
  for (const cl of R.classes) {
    cl.features.forEach((f: any) => add(f.name));
    cl.sorcery?.metamagic.forEach((m: any) => add(m.name));
    for (const s of cl.subclasses) {
      s.features.forEach((f: any) => add(f.name));
      (s.options ?? []).forEach((o: any) => add(o.name));
      (s.picks?.options ?? []).forEach((o: any) => add(o.name));
    }
  }
  R.species.forEach((s: any) => {
    s.traits.forEach((t: any) => add(t.name));
    (s.lineages ?? []).forEach((l: any) => add(l.name));
  });
  R.feats.forEach((f: any) => add(f.name));
  INVOCATIONS.forEach((i: any) => add(i.name));
  INFUSIONS.forEach((i: any) => add(i.name));
  PACT_BOONS.forEach((i: any) => add(i.name));

  it("every entry still names a feature the sheet can show", () => {
    const gone = Object.keys(ACTION_KINDS)
      .map((k) => k.split("|")[0])
      .filter((n) => !known.has(n));
    expect(gone).toEqual([]);
  });

  it("every entry has a kind or options, and costs name a known pool", () => {
    for (const [name, e] of Object.entries(ACTION_KINDS)) {
      expect(e.kind || e.options?.length, name).toBeTruthy();
      if (e.cost) expect(["ki", "sorcery", "superiority", "psi", "channel"], name).toContain(e.cost.pool);
    }
  });
});
