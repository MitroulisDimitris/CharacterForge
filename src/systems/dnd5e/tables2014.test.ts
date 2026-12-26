// The class tables read off the book pages for levels 1-20 (data2014/tables.ts, task 1 of docs/levels-6-10.md) must agree
// with the numbers the app already uses for levels 1-5 (checked against the SRD and the books on 2026-11-10). A mismatch
// means one of the two was copied wrong.
import { describe, expect, it } from "vitest";
import { CLASSES_2014, classById } from "./data2014/classes";
import { PROFICIENCY, SUBCLASS_SPELLS, TABLES, TABLE_MAX_LEVEL } from "./data2014/tables";

const upTo5 = <T,>(a: readonly T[]) => a.slice(0, 6);
/** Warlock slots as the app stores them: per spell level, all at the pact slot level. */
const pactAsSlots = (n: number, lvl: number) => Array.from({ length: lvl }, (_, i) => (i === lvl - 1 ? n : 0));

describe("2014 class tables (levels 1-20)", () => {
  it("every column runs to level 20", () => {
    const walk = (o: unknown, path: string) => {
      if (path.endsWith(".asi")) return; // a list of levels, not a column
      if (Array.isArray(o)) {
        if (o.length > 3) expect(o.length, path).toBe(TABLE_MAX_LEVEL + 1);
        return;
      }
      if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
    };
    walk(TABLES, "TABLES");
    expect(PROFICIENCY.length).toBe(TABLE_MAX_LEVEL + 1);
  });

  it("spellcasting columns match the app at levels 1-5", () => {
    for (const id of ["bard", "cleric", "druid", "wizard", "paladin", "ranger", "artificer"] as const) {
      const sp = classById(id)!.spell!;
      const t = TABLES[id] as { cantrips?: readonly number[]; known?: readonly number[]; slots: readonly (readonly number[])[]; spellbook?: readonly number[] };
      expect(upTo5(t.slots), `${id} slots`).toEqual(sp.slots.slice(0, 6));
      if (t.cantrips) expect(upTo5(t.cantrips), `${id} cantrips`).toEqual(sp.cantrips.slice(0, 6));
      if (t.known) expect(upTo5(t.known), `${id} known`).toEqual(sp.table!.slice(0, 6));
      if (t.spellbook) expect(upTo5(t.spellbook), `${id} spellbook`).toEqual(sp.spellbook!.slice(0, 6));
    }
  });

  it("sorcerer, warlock and artificer columns match at levels 1-5", () => {
    const sorc = classById("sorcerer")!;
    expect(upTo5(TABLES.sorcerer.cantrips)).toEqual(sorc.spell!.cantrips.slice(0, 6));
    expect(upTo5(TABLES.sorcerer.known)).toEqual(sorc.spell!.table!.slice(0, 6));
    expect(upTo5(TABLES.sorcerer.slots)).toEqual(sorc.spell!.slots.slice(0, 6));
    expect(upTo5(TABLES.sorcerer.points)).toEqual(sorc.sorcery!.points.slice(0, 6));
    expect(upTo5(TABLES.sorcerer.metamagic)).toEqual(sorc.sorcery!.metamagicKnown.slice(0, 6));

    const wl = classById("warlock")!;
    expect(upTo5(TABLES.warlock.cantrips)).toEqual(wl.spell!.cantrips.slice(0, 6));
    expect(upTo5(TABLES.warlock.known)).toEqual(wl.spell!.table!.slice(0, 6));
    for (let l = 1; l <= 5; l++) expect(pactAsSlots(TABLES.warlock.pactSlots[l], TABLES.warlock.pactSlotLevel[l]), `warlock slots ${l}`).toEqual(wl.spell!.slots[l]);
    expect(upTo5(TABLES.warlock.invocations)).toEqual(wl.invocations!.slice(0, 6));

    expect(upTo5(TABLES.artificer.infusionsKnown)).toEqual(classById("artificer")!.infusions!.slice(0, 6));
  });

  it("Eldritch Knight and Arcane Trickster match at levels 3-5", () => {
    for (const [cls, sub, t] of [["fighter", "eldritchKnight", TABLES.fighter.eldritchKnight], ["rogue", "arcaneTrickster", TABLES.rogue.arcaneTrickster]] as const) {
      const s = classById(cls)!.subclasses.find((x) => x.id === sub)!, sp = s.spell!;
      // the book's count includes Mage Hand for the Arcane Trickster; the app stores it as a free extra cantrip
      const free = s.bonusCantrips?.length ?? 0;
      for (let l = 3; l <= 5; l++) {
        expect(t.slots[l], `${sub} slots ${l}`).toEqual(sp.slots[l]);
        expect(t.cantrips[l], `${sub} cantrips ${l}`).toBe(sp.cantrips[l] + free);
        expect(t.known[l], `${sub} known ${l}`).toBe(sp.table![l]);
      }
    }
  });

  it("subclass spell tables name subclasses the app has", () => {
    for (const [cls, subs] of Object.entries(SUBCLASS_SPELLS)) {
      const ids = classById(cls)!.subclasses.map((s) => s.id);
      for (const key of Object.keys(subs)) expect(ids, `${cls}: ${key}`).toContain(key.split(":")[0]);
    }
    expect(CLASSES_2014.length).toBe(13);
  });
});
