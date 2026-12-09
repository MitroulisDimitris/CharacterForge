import { describe, expect, it } from "vitest";
import { RACES_2014 } from "./data2014/races";
import { RACE_HELP, RACE_QUESTIONS, matchRaces, raceKey } from "./data2014/raceHelper";

const ALL = RACES_2014.map((r) => r.id);
const name = (race: string, l: string) => RACES_2014.find((r) => r.id === race)?.lineages?.find((x) => x.id === l)?.name ?? l;
const none = (_id: string) => false;

function allAnswers(): Record<string, string>[] {
  let out: Record<string, string>[] = [{}];
  for (const q of RACE_QUESTIONS) out = out.flatMap((a) => [a, ...q.options.map(([id]) => ({ ...a, [raceKey(q.id)]: id }))]);
  return out;
}

describe("race helper (Aldric)", () => {
  it("has a profile for every race, and subraces that exist", () => {
    expect(Object.keys(RACE_HELP).sort()).toEqual([...ALL].sort());
    for (const [id, p] of Object.entries(RACE_HELP))
      for (const l of Object.keys(p.lineages ?? {})) expect(RACES_2014.find((r) => r.id === id)?.lineages?.some((x) => x.id === l), `${id}: ${l}`).toBe(true);
  });

  it("no dead answers, and profiles only use known answers", () => {
    const known = new Set(RACE_QUESTIONS.flatMap((q) => q.options.map((o) => o[0])));
    const used = new Set(Object.values(RACE_HELP).flatMap((p) => [...p.tags, ...Object.values(p.lineages ?? {}).flat()]));
    for (const t of used) expect(known.has(t), t).toBe(true);
    for (const t of known) expect(used.has(t), t).toBe(true);
  });

  it("subrace leanings are answers the race has, and each subrace listed gets named for some answer", () => {
    for (const [id, p] of Object.entries(RACE_HELP))
      for (const [l, t] of Object.entries(p.lineages ?? {})) {
        for (const x of t) expect(p.tags.includes(x), `${id}.${l}: ${x}`).toBe(true);
        expect(allAnswers().some((a) => matchRaces(a, ALL, none, "Fighter", name).some((m) => m.id === id && m.lineage === l)), `${id}.${l}`).toBe(true);
      }
  });

  it("says a or an", () => {
    expect(matchRaces({ [raceKey("like")]: "clever" }, ["gnome14"], () => true, "Artificer", name)[0].reason).toContain("good for an artificer");
  });

  it("every race is a top match for some answers", () => {
    const seen = new Set<string>();
    for (const a of allAnswers()) for (const m of matchRaces(a, ALL, none, "Fighter", name)) seen.add(m.id);
    expect(ALL.filter((id) => !seen.has(id))).toEqual([]);
  });

  it("at most 3 matches, each with a reason; any answer gives at least one", () => {
    for (const a of allAnswers()) {
      const m = matchRaces(a, ALL, none, "Fighter", name);
      expect(m.length).toBeLessThanOrEqual(3);
      if (Object.keys(a).length) expect(m.length, JSON.stringify(a)).toBeGreaterThanOrEqual(1);
      else expect(m).toEqual([]);
      for (const x of m) expect(x.reason).not.toBe("");
    }
  });

  it("hand-checked cases", () => {
    const top = (a: Record<string, string>, fits = none) => matchRaces(a, ALL, fits, "Fighter", name);
    expect(top({ [raceKey("like")]: "sturdy", [raceKey("looks")]: "folk" })[0].id).toBe("dwarf14");
    expect(top({ [raceKey("like")]: "quick", [raceKey("looks")]: "small" })[0].id).toBe("halfling14");
    expect(top({ [raceKey("like")]: "charming", [raceKey("looks")]: "strange" }).map((m) => m.id).slice(0, 2).sort()).toEqual(["dragonborn14", "tiefling14"]);
    // the subrace that fits is named
    const elf = top({ [raceKey("like")]: "quick", [raceKey("looks")]: "folk" }).find((m) => m.id === "elf14");
    expect(elf?.lineage).toBe("wood");
    expect(elf?.reason).toContain("Wood Elf");
    // a race that raises the class's main ability wins a tie, and says so
    const strong = top({ [raceKey("like")]: "fierce" }, (id) => id === "halfOrc14");
    expect(strong[0].id).toBe("halfOrc14");
    expect(strong[0].reason).toContain("good for a fighter");
  });

  it("only suggests allowed races (no Custom Lineage without Tasha's)", () => {
    const phb = RACES_2014.filter((r) => r.book === "PHB14").map((r) => r.id);
    for (const a of allAnswers()) expect(matchRaces(a, phb, none, "Fighter", name).map((m) => m.id)).not.toContain("customLineage");
  });
});
