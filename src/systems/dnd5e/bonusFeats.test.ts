// Bonus feats and Inspiration (user, 2026-12-04): the player adds bonus feat slots and picks feats; a session
// says how many it gives (featGap: fewer = to-do, more = warning).
import { describe, expect, it } from "vitest";
import { emptyBonusFeat, freshCharacter2014, type Character } from "./character";
import { deriveCharacter } from "./derive";
import { dnd2014 } from "./index";
import { featGap } from "../../sessions";

const ALL = ["PHB14", "XGE", "TCE"];
const build = (patch: Partial<Character>): Character => ({
  ...freshCharacter2014(),
  name: "T",
  cls: "fighter",
  species: "human14",
  background: "sage14",
  level: 6,
  base: { STR: 15, DEX: 13, CON: 14, INT: 10, WIS: 12, CHA: 8 },
  ...patch,
});
const d = (c: Character) => deriveCharacter(c, ALL);

describe("bonus feats", () => {
  it("a picked bonus feat works like any feat: its +1, its effect, listed as a bonus feat", () => {
    const base = d(build({}));
    const c = build({ bonusFeats: [{ ...emptyBonusFeat(), feat: "observant", plusOne: "WIS" }, { ...emptyBonusFeat(), feat: "alert" }] });
    const dd = d(c);
    expect(dd.scores.WIS).toBe(base.scores.WIS + 1);
    expect(dd.initiative).toBe(base.initiative + 5);
    const listed = dd.featureGroups.flatMap((g) => g.items).filter((f) => f.source === "Bonus feat").map((f) => f.name);
    expect(listed).toEqual(["Observant", "Alert"]);
  });

  it("an empty slot is a to-do; the same feat twice is a warning", () => {
    const empty = d(build({ bonusFeats: [emptyBonusFeat()] })).warnings.map((w) => w.text);
    expect(empty).toContain("Bonus feats: choose 1 more (0 of 1).");
    const twice = d(build({ bonusFeats: [{ ...emptyBonusFeat(), feat: "alert" }, { ...emptyBonusFeat(), feat: "alert" }] })).warnings.map((w) => w.text);
    expect(twice).toContain("Alert is already taken: pick another bonus feat.");
    expect(d(build({})).warnings.some((w) => /Bonus feat/.test(w.text))).toBe(false);
  });

  it("is kept by normalize, with inspiration", () => {
    const c = dnd2014.normalize({ ...build({}), bonusFeats: [{ feat: "tough" }], inspiration: true });
    expect(c.bonusFeats).toHaveLength(1);
    expect(c.bonusFeats![0].feat).toBe("tough");
    expect(c.bonusFeats![0].choices.skills).toEqual([]);
    expect(c.inspiration).toBe(true);
    const old = dnd2014.normalize({ ...build({}), bonusFeats: undefined, inspiration: undefined });
    expect([old.bonusFeats, old.inspiration]).toEqual([[], false]);
  });

  it("against a session: fewer = short, more = over, no setting yet = nothing", () => {
    const one = build({ bonusFeats: [{ ...emptyBonusFeat(), feat: "tough" }] });
    expect(featGap("dnd2014", one, 1)).toMatchObject({ slots: 1, chosen: 1, over: false, short: false });
    expect(featGap("dnd2014", one, 2)).toMatchObject({ over: false, short: true });
    expect(featGap("dnd2014", one, 0)).toMatchObject({ over: true, short: false });
    expect(featGap("dnd2014", build({ bonusFeats: [emptyBonusFeat()] }), 1)).toMatchObject({ over: false, short: true });
    expect(featGap("dnd2014", one, undefined)).toBeNull();
  });
});
