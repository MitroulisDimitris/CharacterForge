import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { rules2014 } from "./wiki";
import { bookPage, chipsOf, sparkText, firstSentences, loreOfClass, loreOfRace, poolsFor, questionsOf, raceKeyOf, sentencesOf, subraceOf, suggestNames, type LoreFile } from "./lore";

type Lore = {
  id: string; name: string; book: string; page: number;
  quote?: string[]; by?: string; scenes?: string[]; intro: string[];
  sections: { head: string; aside?: boolean; parts: (string | { sub: string })[] }[];
  names?: { intro: string[]; lists: { label: string; names: string }[] };
};
const lore: Record<string, Lore> = JSON.parse(readFileSync("public/lore-2014.json", "utf8"));
const RACES = ["dwarf", "elf", "halfling", "human", "dragonborn", "gnome", "halfElf", "halfOrc", "tiefling"];
const CLASSES = ["barbarian", "bard", "cleric", "druid", "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"];

describe("PHB lore", () => {
  it("has every race and class", () => {
    for (const r of RACES) expect(lore["race:" + r], r).toBeTruthy();
    for (const c of CLASSES) expect(lore["class:" + c], c).toBeTruthy();
  });
  it("classes open with three scenes and end with Creating", () => {
    for (const c of CLASSES) {
      const e = lore["class:" + c];
      expect(e.scenes?.length, c).toBe(3);
      expect(e.intro.length, c).toBeGreaterThan(0);
      expect(e.sections.some((s) => s.head.startsWith("Creating a")), c).toBe(true);
    }
  });
  it("races have a quote, an intro and name lists (humans: ethnicity sections)", () => {
    for (const r of RACES) {
      const e = lore["race:" + r];
      expect(e.quote?.length, r).toBeGreaterThan(0);
      expect(e.intro.length, r).toBeGreaterThan(0);
      if (r !== "human" && r !== "halfElf") expect(e.names?.lists.length, r).toBeGreaterThan(0);
    }
  });
  it("has the subraces of dwarf, elf, halfling and gnome", () => {
    const counts: Record<string, number> = { dwarf: 2, elf: 3, halfling: 2, gnome: 2 };
    for (const [r, n] of Object.entries(counts)) {
      const s = (lore["race:" + r] as Lore & { subraces?: { intro: string; list: { name: string; parts: string[] }[] } }).subraces;
      expect(s?.list.length, r).toBe(n);
      expect(s?.intro.length, r).toBeGreaterThan(20);
      for (const x of s?.list ?? []) expect(x.parts.length, x.name).toBeGreaterThan(0);
    }
  });
  it("has no scan slips left", () => {
    const text = JSON.stringify(lore);
    for (const bad of ["com m", "com forts", "som etim", "em bold", "accom p", "yo u", " iths", "\u0000", "ores are", "  "]) expect(text.includes(bad), bad).toBe(false);
  });
  it("has no paragraph cut off at a page break", () => {
    for (const [k, e] of Object.entries(lore))
      for (const s of e.sections)
        for (const p of s.parts)
          if (typeof p === "string" && !s.aside && !/^\w+ Names: /.test(p)) expect(/[.?!:"')—]$/.test(p.trim()) || /\)$/.test(p.trim()), `${k} / ${s.head}: ${p.slice(-50)}`).toBe(true);
  });
  it("every spark is a line of that entry's own text", () => {
    for (const [k, e] of Object.entries(lore) as [string, Lore & { spark?: string }][]) {
      expect(e.spark, k).toBeTruthy();
      const core = e.spark!.replace(/^…|…$/g, "").replace(/\.$/, "");
      const text = JSON.stringify([e.quote, e.scenes, e.intro, e.sections, e.names]);
      expect(text.includes(core.replace(/"/g, '\\"')), k).toBe(true);
    }
  });
});

describe("lore in the app", () => {
  const file = lore as unknown as LoreFile;
  it("every 2014 core class and race resolves (custom lineage and later books' races have none)", () => {
    for (const k of rules2014.classes) if (CLASSES.includes(k.id)) expect(loreOfClass(file, k.id), k.id).toBeTruthy();
    const phb = rules2014.species.filter((s) => raceKeyOf(s.id));
    expect(phb.length).toBeGreaterThanOrEqual(10);
    for (const s of phb) expect(loreOfRace(file, s.id), s.id).toBeTruthy();
  });
  it("every dwarf, elf, halfling and gnome lineage finds its subrace", () => {
    for (const s of rules2014.species)
      if (raceKeyOf(s.id) && ["dwarf", "elf", "halfling", "gnome"].includes(raceKeyOf(s.id)!))
        for (const l of s.lineages ?? []) expect(subraceOf(loreOfRace(file, s.id), s.id, l.id), `${s.id}/${l.id}`).toBeTruthy();
  });
  it("every class has something to show, the artificer too (Tasha's)", () => {
    for (const k of rules2014.classes) {
      const l = loreOfClass(file, k.id);
      expect(l, k.id).toBeTruthy();
      expect(sparkText(l!).length, k.id).toBeGreaterThan(20);
      expect(sparkText(l!)[0], k.id).toBe(sparkText(l!)[0].toUpperCase());
      expect(chipsOf(l).length, k.id).toBeGreaterThan(0);
    }
    expect(bookPage(loreOfClass(file, "artificer")!)).toBe("Tasha's Cauldron of Everything, page 9");
    expect(chipsOf(loreOfClass(file, "barbarian")).at(-1)?.head).toBe("A scene");
  });
  it("every class has its picture (scripts/classart.py) and its icon", () => {
    for (const k of rules2014.classes) {
      expect(existsSync(`public/class-art/${k.id}.jpg`), k.id).toBe(true);
      expect(existsSync(`public/class-icons/${k.id}.svg`), k.id).toBe(true);
    }
  });
  it("splits sentences and finds the questions", () => {
    expect(sentencesOf('He said "Go." Then he left. Why?')).toEqual(['He said "Go."', "Then he left.", "Why?"]);
    expect(firstSentences("One. Two. Three.", 2)).toBe("One. Two.");
    for (const c of CLASSES) expect(questionsOf(loreOfClass(file, c)).length, c).toBeGreaterThan(0);
    for (const c of CLASSES) expect(chipsOf(loreOfClass(file, c)).length, c).toBeGreaterThanOrEqual(3);
  });
  it("suggests names for every race with name lists", () => {
    let n = 0;
    for (const r of RACES) {
      const pools = poolsFor(file, r);
      expect(pools.length, r).toBeGreaterThan(0);
      for (const { pool } of pools) {
        const got = suggestNames(pool, "any", 6, () => 0.5);
        expect(got.length, r + " " + pool.label).toBeGreaterThan(0);
        n += got.length;
      }
    }
    expect(n).toBeGreaterThan(30);
    const [shou] = poolsFor(file, "human").filter((p) => p.label === "Shou");
    expect(suggestNames(shou.pool, "male", 1, () => 0)[0]).toMatch(/^\S+ \S+$/);
  });
});
