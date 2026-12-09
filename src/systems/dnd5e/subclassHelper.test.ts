import { describe, expect, it } from "vitest";
import { CLASSES_2014 } from "./data2014/classes";
import { SUBCLASS_HELP, beginnerSub, matchSubclasses, questionsFor, subKey } from "./data2014/subclassHelper";

/** Every way to answer a class's two subclass questions and the class "how much to keep track of" one (any skipped). */
function allAnswers(cls: string): Record<string, string>[] {
  let out: Record<string, string>[] = [{}];
  for (const x of SUBCLASS_HELP[cls].questions) out = out.flatMap((a) => [a, ...x.options.map(([id]) => ({ ...a, [subKey(cls, x.id)]: id }))]);
  return out.flatMap((a) => [a, ...["simple", "some", "lots"].map((t) => ({ ...a, track: t }))]);
}

describe("subclass helper (Aldric)", () => {
  for (const k of CLASSES_2014) {
    const ids = k.subclasses.map((s) => s.id);
    describe(k.name, () => {
      it("has a profile for every subclass, and no profile for a subclass that's gone", () => {
        expect(Object.keys(SUBCLASS_HELP[k.id]?.subs ?? {}).sort()).toEqual([...ids].sort());
      });
      it("answer ids used by the profiles exist in its questions", () => {
        const known = new Set(SUBCLASS_HELP[k.id].questions.flatMap((x) => x.options.map((o) => o[0])));
        for (const [id, p] of Object.entries(SUBCLASS_HELP[k.id].subs)) for (const t of p.tags) expect(known.has(t), `${id}: ${t}`).toBe(true);
      });
      it("every subclass is a top match for some answers", () => {
        const seen = new Set<string>();
        for (const a of allAnswers(k.id)) for (const m of matchSubclasses(k.id, a, ids)) seen.add(m.id);
        expect(ids.filter((id) => !seen.has(id))).toEqual([]);
      });
      it("every answer is something at least one subclass has (no dead answers)", () => {
        const used = new Set(Object.values(SUBCLASS_HELP[k.id].subs).flatMap((p) => p.tags));
        for (const x of SUBCLASS_HELP[k.id].questions) for (const [id] of x.options) expect(used.has(id), `${x.id}: ${id}`).toBe(true);
      });
      it("at most 3 matches (2 for a class with 4 or fewer), each with a reason; any first answer gives at least one (a clear answer like dragon blood gives just that one)", () => {
        const first = SUBCLASS_HELP[k.id].questions[0].id;
        for (const a of allAnswers(k.id)) {
          const m = matchSubclasses(k.id, a, ids);
          if (!Object.keys(a).length) expect(m).toEqual([]);
          expect(m.length).toBeLessThanOrEqual(ids.length <= 4 ? 2 : 3);
          for (const x of m) expect(x.reason, JSON.stringify(a)).not.toBe("");
          if (a[subKey(k.id, first)]) expect(m.length, JSON.stringify(a)).toBeGreaterThanOrEqual(1);
        }
      });
    });
  }

  it("keeps the Beginner-friendly picks", () => {
    const old = { barbarian: "berserker", bard: "lore", cleric: "life", druid: "moon", fighter: "champion", monk: "openHand", paladin: "devotion", ranger: "hunter", rogue: "thief", sorcerer: "draconic", warlock: "fiend", wizard: "evocation", artificer: "battleSmith" };
    for (const [cls, id] of Object.entries(old)) expect(beginnerSub(cls), cls).toBe(id);
    for (const [cls, h] of Object.entries(SUBCLASS_HELP)) expect(Object.values(h.subs).filter((p) => p.beginner), cls).toHaveLength(1);
  });

  it("hand-checked cases", () => {
    const top = (cls: string, a: Record<string, string>) => matchSubclasses(cls, a, CLASSES_2014.find((k) => k.id === cls)!.subclasses.map((s) => s.id)).map((m) => m.id);
    expect(top("fighter", { [subKey("fighter", "want")]: "plain", [subKey("fighter", "reach")]: "close", track: "simple" })[0]).toBe("champion");
    expect(top("fighter", { [subKey("fighter", "want")]: "magic", [subKey("fighter", "reach")]: "far" })[0]).toBe("arcaneArcher");
    expect(top("wizard", { [subKey("wizard", "magic")]: "blast", [subKey("wizard", "fight")]: "far" })[0]).toBe("evocation");
    expect(top("cleric", { [subKey("cleric", "gift")]: "heal", [subKey("cleric", "stands")]: "life" }).slice(0, 2).sort()).toEqual(["grave", "life"]);
    expect(top("artificer", { [subKey("artificer", "build")]: "cannon", [subKey("artificer", "fight")]: "front" })).toHaveLength(2);
    expect(top("artificer", { [subKey("artificer", "build")]: "cannon" })[0]).toBe("artillerist");
    // only the class's "keep it simple" answer: the simple ones first (the level-up case before any new question)
    for (const id of top("monk", { track: "simple" })) expect(SUBCLASS_HELP.monk.subs[id].level).toBe("simple");
  });

  it("only suggests allowed subclasses", () => {
    const phb = CLASSES_2014.find((k) => k.id === "wizard")!.subclasses.filter((s) => s.book === "PHB14").map((s) => s.id);
    for (const a of allAnswers("wizard")) for (const m of matchSubclasses("wizard", a, phb)) expect(phb).toContain(m.id);
  });

  it("with any choice of books, every answer shown leads to an allowed subclass", () => {
    const combos = [["PHB14"], ["PHB14", "XGE"], ["PHB14", "TCE"], ["PHB14", "XGE", "TCE"]];
    for (const books of combos)
      for (const c of CLASSES_2014.filter((k) => books.includes(k.book ?? "PHB14"))) {
        const ids = c.subclasses.filter((s) => books.includes(s.book)).map((s) => s.id);
        const shown = questionsFor(c.id, ids);
        expect(shown.length, `${books.join("+")} ${c.id}: questions`).toBeGreaterThanOrEqual(1);
        for (const qu of shown)
          for (const [a, label] of qu.options) expect(matchSubclasses(c.id, { [subKey(c.id, qu.id)]: a }, ids).length, `${books.join("+")} ${c.id} "${label}"`).toBeGreaterThanOrEqual(1);
        if (books.length === 3) expect(shown.map((x) => x.options.length)).toEqual(SUBCLASS_HELP[c.id].questions.map((x) => x.options.length));
      }
  });
});
