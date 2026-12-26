// 6th- to 9th-level spells (docs/levels-11-20.md; first made for the Wiki, docs/wiki-complete.md task 2): every one has its book text and page, a class
// list, and none duplicates an SRD spell.
import { describe, expect, it } from "vitest";
import fs from "fs";
import { SPELLS_69 } from "./data2014/spells69";
import { withBookSpells, type Spell } from "../../lookup";
import { RULES } from "./rules";

const texts = JSON.parse(fs.readFileSync("public/spell-text-2014.json", "utf8")) as Record<string, { book: string; page?: number; text: unknown[] }>;
const srd = JSON.parse(fs.readFileSync("public/srd-spells.json", "utf8")) as Spell[];

describe("6th- to 9th-level book spells", () => {
  it("has all 113 (82 of them in the SRD), each with text, summary, page and a class", () => {
    expect(SPELLS_69).toHaveLength(113);
    for (const s of SPELLS_69) {
      expect(s.level, s.name).toBeGreaterThanOrEqual(6);
      const t = texts[s.name];
      expect(t, s.name).toBeTruthy();
      expect(t.page, s.name).toBeGreaterThan(0);
      expect(t.text.length, s.name).toBeGreaterThan(0);
      expect(s.desc.length, s.name).toBeGreaterThan(20);
      expect(s.sorcerer || (s.lists?.length ?? 0) > 0, s.name).toBe(true);
    }
  });

  it("text without scan junk (no stray single letters lines, no sidebars)", () => {
    for (const s of SPELLS_69) {
      if (srd.some((x) => x.name === s.name || s.name.endsWith(x.name))) continue;
      for (const p of texts[s.name].text) {
        if (typeof p !== "string") continue;
        expect(p.length, `${s.name}: ${p}`).toBeGreaterThan(10);
        expect(p, s.name).not.toMatch(/PERSONALIZING|TRAVELING TO|MAGIC ITEMS|[|{}~]/);
      }
    }
  });

  it("joins the Wiki list once each, beside the SRD spells", () => {
    const all = withBookSpells(srd, RULES["2014"].spells);
    for (const s of SPELLS_69) expect(all.filter((x) => x.name === s.name), s.name).toHaveLength(1);
    expect(all.find((x) => x.name === "Psychic Scream")?.dnd_class).toBe("Bard, Sorcerer, Warlock, Wizard");
    expect(all.find((x) => x.name === "Power Word Heal")?.dnd_class).toBe("Bard, Cleric");
    expect(RULES["2014"].spells.filter((x) => x.level >= 6)).toHaveLength(113);
  });
});

describe("Tasha's expanded lists for the SRD's 6th-9th-level spells", () => {
  it("adds the classes to the Wiki's Classes line", () => {
    const all = withBookSpells(srd, RULES["2014"].spells);
    const cls = (n: string) => all.find((x) => x.name === n)?.dnd_class.split(", ") ?? [];
    expect(cls("Sunbeam")).toEqual(expect.arrayContaining(["Cleric", "Druid", "Sorcerer", "Wizard"]));
    expect(cls("Flesh to Stone")).toEqual(expect.arrayContaining(["Druid", "Sorcerer", "Warlock", "Wizard"]));
    expect(cls("Otiluke's Freezing Sphere")).toContain("Sorcerer");
    expect(cls("Weird")).toEqual(["Warlock", "Wizard"]);
  });
});
