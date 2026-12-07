// The book text of the Wiki's classes, subclasses and Tasha's optional features (public/wiki-text-2014.json, made by
// scripts/classtext.py and checked against a second reading of each page; docs/wiki-complete.md task 5).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { WikiTexts } from "./wikiText";
import { RULES } from "./systems/dnd5e/rules";

const T = JSON.parse(readFileSync("public/wiki-text-2014.json", "utf8")) as WikiTexts;
const R = RULES["2014"];
const classKeys = Object.keys(T).filter((k) => /^(class|sub|opt):/.test(k));

describe("class book text", () => {
  it("covers the classes and most subclasses", () => {
    expect(classKeys.length).toBeGreaterThanOrEqual(109);
    // every PHB class has its class features
    for (const c of R.classes.filter((c) => c.book === "PHB14")) expect(T[`class:${c.id}`], c.id).toBeTruthy();
    // and they run to 20th level: the last feature of each class is there
    const last: Record<string, string> = { barbarian: "Primal Champion", bard: "Superior Inspiration", cleric: "Divine Intervention", druid: "Archdruid", fighter: "Indomitable", monk: "Perfect Self", paladin: "Cleansing Touch", ranger: "Foe Slayer", rogue: "Stroke of Luck", sorcerer: "Sorcerous Restoration", warlock: "Eldritch Master", wizard: "Signature Spells" };
    for (const [id, head] of Object.entries(last)) {
      const heads = T[`class:${id}`].text.flatMap((p) => (typeof p === "object" && "head" in p ? [p.head] : []));
      expect(heads, id).toContain(head);
    }
  });

  it("keys match the app's classes and subclasses, and every subclass has its features as headings", () => {
    const known = new Set(R.classes.flatMap((c) => [`class:${c.id}`, `opt:${c.id}`, ...c.subclasses.map((s) => `sub:${c.id}:${s.id}`)]));
    for (const k of classKeys) {
      expect(known.has(k), k).toBe(true);
      if (k.startsWith("sub:")) expect(T[k].text.some((p) => typeof p === "object" && "head" in p), k).toBe(true);
    }
  });

  it("no scan junk, no leftover check marks, tables are whole", () => {
    for (const k of classKeys)
      for (const p of T[k].text) {
        if (typeof p === "string") {
          expect(p, k).not.toMatch(/[{}|\\~]|\[\||¶/);
          expect(p, k).not.toMatch(/\b(?!and-|or-|to-)[a-z]+- [a-z]+\b/); // a word left split at a line break
          expect(p.trim(), k).toBe(p);
        } else if ("table" in p) {
          const [head, ...rows] = p.table;
          for (const r of rows) expect(r.length, `${k} ${r[0]}`).toBe(head.length);
        }
      }
  });

  it("every book page is a real page of its book", () => {
    for (const k of classKeys) {
      const { book, page } = T[k];
      expect(["PHB14", "XGE", "TCE"], k).toContain(book);
      expect(page, k).toBeGreaterThan(0);
      expect(page, k).toBeLessThan(book === "PHB14" ? 320 : book === "XGE" ? 200 : 200);
    }
  });
});
