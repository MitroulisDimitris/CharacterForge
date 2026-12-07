// The Monster Manual's monsters beyond the SRD (public/mm-monsters.json, scripts/mmparse.py; docs/wiki-complete.md task 3).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Monster } from "./lookup";
import { mmPage } from "./monsters";
import { cleanSpell, monsterSpells } from "./monsterSpells";

const mm = JSON.parse(readFileSync("public/mm-monsters.json", "utf8")) as Monster[];
const srd = JSON.parse(readFileSync("public/srd-monsters.json", "utf8")) as Monster[];
const spellNames = new Set(
  [
    ...(JSON.parse(readFileSync("public/srd-spells.json", "utf8")) as { name: string }[]).map((s) => s.name),
    ...Object.keys(JSON.parse(readFileSync("public/spell-text-2014.json", "utf8")) as Record<string, unknown>),
  ].map((n) => n.toLowerCase().replace(/[’']/g, "'")),
);
const mod = (n: number) => Math.floor((n - 10) / 2);
const avg = (dice: string) =>
  Math.floor(
    [...dice.matchAll(/([+-]?)\s*(\d+d\d+|\d+)/g)].reduce((t, [, sign, term]) => {
      const [n, d] = term.split("d").map(Number);
      const v = term.includes("d") ? (n * (d + 1)) / 2 : Number(term);
      return t + (sign === "-" ? -v : v);
    }, 0),
  );
const HIT_DIE: Record<string, number> = { Tiny: 4, Small: 6, Medium: 8, Large: 10, Huge: 12, Gargantuan: 20 };

describe("Monster Manual monsters beyond the SRD", () => {
  it("are all there, none twice, none an SRD monster", () => {
    expect(mm.length).toBeGreaterThanOrEqual(111);
    const slugs = mm.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const srdSlugs = new Set(srd.map((m) => m.slug));
    expect(slugs.filter((s) => srdSlugs.has(s))).toEqual([]);
    for (const name of ["Beholder", "Mind Flayer", "Death Knight", "Yuan-ti Abomination", "Kuo-toa Archpriest", "Githyanki Knight", "Demilich", "Flameskull"])
      expect(mm.map((m) => m.name)).toContain(name);
  });

  it("every stat block adds up: hit dice, ability scores, a page in the book", () => {
    for (const m of mm) {
      const where = `${m.name}`;
      expect(m.book, where).toBe("MM");
      expect(mmPage(m.slug), where).toBeGreaterThan(0);
      for (const a of ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"] as const) expect(m[a], `${where} ${a}`).toBeGreaterThanOrEqual(1);
      const [, n, d, b] = /^(\d+)d(\d+)([+-]\d+)?$/.exec(m.hit_dice) ?? [];
      expect(n, `${where} hit dice ${m.hit_dice}`).toBeTruthy();
      if (!/^Swarm/.test(m.name)) expect(Number(d), `${where} hit die`).toBe(HIT_DIE[m.size]);
      expect(Number(b ?? 0), `${where} hit dice bonus`).toBe(Number(n) * mod(m.constitution));
      // The demilich's "80 (20d4)" is as the book prints it.
      if (m.slug !== "demilich") expect(avg(m.hit_dice), `${where} hit points`).toBe(m.hit_points);
      expect(m.armor_class, where).toBeGreaterThan(0);
      expect(m.challenge_rating, where).toMatch(/^(\d+|1\/[248])$/);
      expect((m.actions ?? []).length + (m.special_abilities ?? []).length, `${where} has traits or actions`).toBeGreaterThan(0);
      for (const a of [...(m.actions ?? []), ...(m.special_abilities ?? []), ...(m.reactions ?? []), ...(m.legendary_actions ?? [])]) {
        expect(a.name, `${where}: an entry with no name`).not.toBe("");
        for (const [, total, dice] of a.desc.matchAll(/(\d+) \((\d+d\d+(?: [+-] \d+)?)\)/g)) expect(avg(dice), `${where} ${a.name}: ${total} (${dice})`).toBe(Number(total));
      }
    }
  });

  it("spellcasters' spells are read and are real spells", () => {
    const unknown: string[] = [];
    let casters = 0;
    for (const m of mm) {
      const blocks = monsterSpells(m);
      if (blocks.length) casters++;
      for (const b of blocks)
        for (const r of b.rows)
          for (const s of r.spells) {
            const name = cleanSpell(s).name.toLowerCase().replace(/[’']/g, "'");
            if (!spellNames.has(name)) unknown.push(`${m.name}: ${name}`);
          }
    }
    expect(casters).toBeGreaterThanOrEqual(20);
    expect(unknown).toEqual([]);
  });
});
