// The save format's steps (migrations.ts): each one on a save from before its change, the whole chain, running twice,
// and saves from a newer copy of the app.
import { describe, expect, it } from "vitest";
import { freshCharacter2014, normalizeCharacter } from "./character";
import { SCHEMA_VERSION, STEPS, migrate, schemaOf } from "./migrations";

const old2 = (patch: Record<string, unknown> = {}) => ({ ...freshCharacter2014(), name: "Old", cls: "fighter", level: 4, schema: 2, ...patch });

describe("the steps", () => {
  it("run 3, 4, 5… up to SCHEMA_VERSION, with no gaps", () => {
    STEPS.forEach((s, i) => expect(s.to).toBe(3 + i));
    expect(STEPS.at(-1)?.to ?? 2).toBe(SCHEMA_VERSION);
  });
  it("each is idempotent: running it on its own output changes nothing", () => {
    const samples = [old2(), old2({ hpMethod: "average", hpRolls: [5, 6] }), old2({ hpMethod: "rolled", hpRolls: [5, 6] })];
    for (const s of STEPS)
      for (const x of samples) {
        const once = s.run(x);
        expect(s.run(once)).toEqual(once);
      }
  });
});

describe("2 → 3: hit points per level", () => {
  it("'average' drops the rolls and the old field", () => {
    const c = migrate(old2({ hpMethod: "average", hpRolls: [4, 4, 4] }));
    expect(c.hpRolls).toEqual([]);
    expect("hpMethod" in c).toBe(false);
  });
  it("'rolled' keeps the rolls", () => {
    const c = migrate(old2({ hpMethod: "rolled", hpRolls: [1, 8, 3] }));
    expect(c.hpRolls).toEqual([1, 8, 3]);
    expect("hpMethod" in c).toBe(false);
  });
});

describe("the chain", () => {
  it("a save with no version counts as 2 and is brought up to date", () => {
    const { schema: _drop, ...noVersion } = old2({ hpMethod: "average", hpRolls: [4] });
    expect(schemaOf(noVersion)).toBe(2);
    const c = normalizeCharacter(noVersion, "2014");
    expect(c.schema).toBe(SCHEMA_VERSION);
    expect(c.hpRolls).toEqual([]);
  });
  it("a schema-1 save runs every step", () => {
    const c = normalizeCharacter(old2({ schema: 1, hpMethod: "average", hpRolls: [4] }), "2014");
    expect(c.schema).toBe(SCHEMA_VERSION);
    expect(c.hpRolls).toEqual([]);
  });
  it("normalizing twice gives the same character as once", () => {
    const once = normalizeCharacter(old2({ hpMethod: "rolled", hpRolls: [2, 9] }), "2014");
    expect(normalizeCharacter(once, "2014")).toEqual(once);
  });
  it("an up-to-date save passes through unchanged by the steps", () => {
    const now = { ...old2(), schema: SCHEMA_VERSION, hpRolls: [3] };
    expect(migrate(now)).toEqual(now);
  });
  it("a save from a newer copy of the app is left alone: its version and unknown fields are kept", () => {
    const newer = { ...old2(), schema: SCHEMA_VERSION + 5, hpMethod: "average", futureField: { x: 1 }, hpRolls: [7] };
    expect(migrate(newer)).toBe(newer);
    const c = normalizeCharacter(newer, "2014") as unknown as Record<string, unknown>;
    expect(c.schema).toBe(SCHEMA_VERSION + 5);
    expect(c.futureField).toEqual({ x: 1 });
    expect(c.hpRolls).toEqual([7]);
  });
});
