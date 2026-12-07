// The subclasses' spell tables for the Wiki's book text (docs/wiki-complete.md task 5): built from the app's checked
// spell data (subclass spells to 5th level, SUBCLASS_SPELLS_7_9), plus the 13th- and 17th-level rows of the paladin,
// ranger and artificer tables that the characters don't reach, read off the page images (2026-12-05; each row also
// matched the scan's text layer or the second reading). Writes scripts/out/class-spell-tables.json for classtext.py.
//   npx vite-node scripts/classSpellTables.ts
import fs from "fs";
import { RULES } from "../src/systems/dnd5e/rules";
import { SUBCLASS_SPELLS_7_9 } from "../src/systems/dnd5e/data2014/tables";

const ROWS_13_17: Record<string, [string[], string[]]> = {
  "paladin:conquest": [["dominate beast", "stoneskin"], ["cloudkill", "dominate person"]],
  "paladin:redemption": [["Otiluke's resilient sphere", "stoneskin"], ["hold monster", "wall of force"]],
  "paladin:glory": [["compulsion", "freedom of movement"], ["commune", "flame strike"]],
  "paladin:watchers": [["aura of purity", "banishment"], ["hold monster", "scrying"]],
  "ranger:gloomStalker": [["greater invisibility"], ["seeming"]],
  "ranger:horizonWalker": [["banishment"], ["teleportation circle"]],
  "ranger:monsterSlayer": [["banishment"], ["hold monster"]],
  "ranger:feyWanderer": [["dimension door"], ["mislead"]],
  "ranger:swarmkeeper": [["arcane eye"], ["insect plague"]],
  "artificer:alchemist": [["blight", "death ward"], ["cloudkill", "raise dead"]],
  "artificer:armorer": [["fire shield", "greater invisibility"], ["passwall", "wall of force"]],
  "artificer:artillerist": [["ice storm", "wall of fire"], ["cone of cold", "wall of force"]],
  "artificer:battleSmith": [["aura of purity", "fire shield"], ["banishing smite", "mass cure wounds"]],
};
const ORD = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
// the book's style: spell names in lower case, names kept ("Melf's acid arrow", "armor of Agathys", "arms of Hadar")
const NAMES = new Set(["agathys", "hadar"]);
const book = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w) => (/'s$/.test(w) || NAMES.has(w) ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
const COL: Record<string, [string, string]> = {
  cleric: ["Cleric Level", "Spells"],
  druid: ["Druid Level", "Circle Spells"],
  paladin: ["Paladin Level", "Spells"],
  ranger: ["Ranger Level", "Spell"],
  artificer: ["Artificer Level", "Spell"],
  sorcerer: ["Sorcerer Level", "Spells"],
  warlock: ["Spell Level", "Spells"],
};
const out: Record<string, string[][]> = {};
for (const c of RULES["2014"].classes) {
  if (!COL[c.id]) continue;
  const groups: [string, { spell: string; minLevel: number }[]][] = c.id === "druid" ? [] : [];
  for (const s of c.subclasses) {
    // warlock patrons keep theirs in `expanded`
    const exp = ((s as unknown as { expanded?: [string, number][] }).expanded ?? []).map(([spell, minLevel]) => ({ spell, minLevel }));
    const base = [...(s.spells ?? []).filter((g) => /spell|Magic/i.test(g.source ?? "") && !g.note), ...exp];
    if (s.id === "land") {
      // one table per land: "Circle spell (Arctic)" in the data, 7th and 9th in SUBCLASS_SPELLS_7_9 ("land:arctic")
      for (const [k, v] of Object.entries(SUBCLASS_SPELLS_7_9.druid).filter(([k]) => k.startsWith("land:"))) {
        const land = k.split(":")[1];
        const lands = (s as unknown as { options?: { id: string; spells: { spell: string; minLevel: number }[] }[] }).options;
        const l = lands?.find((x) => x.id === land);
        if (!l) continue;
        const rows = new Map<number, string[]>();
        for (const g of l.spells) rows.set(g.minLevel, [...(rows.get(g.minLevel) ?? []), g.spell]);
        for (const lv of [7, 9] as const) if (v[lv]) rows.set(lv, v[lv]!);
        out[`sub:druid:land:${land}`] = [COL.druid, ...[...rows].sort((a, b) => a[0] - b[0]).map(([lv, sp]) => [ORD(lv), sp.map(book).join(", ")])];
      }
      continue;
    }
    if (!base.length && !SUBCLASS_SPELLS_7_9[c.id]?.[s.id]) continue;
    const rows = new Map<number, string[]>();
    for (const g of base) rows.set(g.minLevel, [...(rows.get(g.minLevel) ?? []), g.spell]);
    for (const lv of [7, 9] as const) {
      const more = SUBCLASS_SPELLS_7_9[c.id]?.[s.id]?.[lv];
      if (more) rows.set(lv, more);
    }
    const extra = ROWS_13_17[`${c.id}:${s.id}`];
    if (extra) {
      rows.set(13, extra[0]);
      rows.set(17, extra[1]);
    }
    // warlocks: class levels 1, 3, 5, 7, 9 are spell levels 1st to 5th
    const label = (lv: number) => (c.id === "warlock" ? ORD((lv + 1) / 2) : ORD(lv));
    out[`sub:${c.id}:${s.id}`] = [COL[c.id], ...[...rows].sort((a, b) => a[0] - b[0]).map(([lv, sp]) => [label(lv), sp.map(book).join(", ")])];
  }
  void groups;
}
fs.writeFileSync("scripts/out/class-spell-tables.json", JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, "tables");
for (const k of ["sub:cleric:peace", "sub:paladin:glory", "sub:warlock:celestial", "sub:druid:wildfire", "sub:ranger:gloomStalker"]) console.log(k, JSON.stringify(out[k]));

// Tasha's additions to each class's spell list (the "Additional <Class> Spells" lists of its optional class features)
// and the artificer's whole list, by spell level, as Tasha's prints them: a spell from Tasha's chapter 3 has one
// asterisk, one from Xanathar's two. From the app's checked lists (a "bard@TCE" entry = on that list with Tasha's).
import { SPELLS_2014 } from "../src/systems/dnd5e/data2014/spells";
import { LISTS_45, SPELLS_45 } from "../src/systems/dnd5e/data2014/spells45";
import { SPELLS_69, TCE_LISTS_69 } from "../src/systems/dnd5e/data2014/spells69";

type S = { name: string; level: number; book?: string; lists?: string[]; listBook?: string; ritual?: boolean };
const all = [...SPELLS_2014, ...SPELLS_45, ...SPELLS_69] as S[];
const srd = JSON.parse(fs.readFileSync("public/srd-spells.json", "utf8")) as { name: string; level_int: number; can_be_cast_as_ritual?: boolean }[];
// the SRD names some spells without their wizard ("Freezing Sphere" for Otiluke's)
const bare = (n: string) => n.replace(/^\w+'s /, "");
const levelOf = new Map<string, number>([...srd.map((s) => [s.name, s.level_int] as [string, number]), ...all.map((s) => [s.name, s.level] as [string, number])]);
const level = (n: string) => levelOf.get(n) ?? levelOf.get(bare(n)) ?? levelOf.get(bare(n)[0].toUpperCase() + bare(n).slice(1));
const ritual = new Set([...srd.filter((s) => s.can_be_cast_as_ritual).map((s) => s.name), ...all.filter((s) => s.ritual).map((s) => s.name)]);
const bookOf = new Map(all.map((s) => [s.name, s.book]));
const mark = (n: string) => (bookOf.get(n) === "TCE" ? "*" : bookOf.get(n) === "XGE" ? "**" : "") + (ritual.has(n) ? " (ritual)" : "");
const sentence = (n: string) => {
  const b = book(n);
  return b[0].toUpperCase() + b.slice(1);
};
const LEVEL = ["Cantrips", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
const lists: Record<string, string[][]> = {};
for (const cls of ["bard", "cleric", "druid", "paladin", "ranger", "sorcerer", "warlock", "wizard", "artificer"]) {
  const names = new Set<string>();
  for (const s of all) {
    if (cls === "artificer" ? s.lists?.some((l) => l.split("@")[0] === "artificer") : s.lists?.includes(`${cls}@TCE`)) names.add(s.name);
    if (cls === "sorcerer" && s.listBook === "TCE" && s.level <= 3) names.add(s.name);
  }
  for (const n of (LISTS_45 as Record<string, string[]>)[cls] ?? []) if (cls === "artificer" || n.endsWith("@TCE")) names.add(n.replace(/@TCE$/, ""));
  for (const [n, cs] of Object.entries(TCE_LISTS_69)) if (cs.includes(cls)) names.add(n);
  const rows: string[][] = [["Spell Level", "Spells"]];
  for (let lv = 0; lv <= 9; lv++) {
    const here = [...names].filter((n) => level(n) === lv).map((n) => sentence(n) + mark(n)).sort((a, b) => a.localeCompare(b));
    if (here.length) rows.push([LEVEL[lv], here.join(", ")]);
  }
  const unknown = [...names].filter((n) => level(n) === undefined);
  if (unknown.length) console.log(cls, "no level for", unknown);
  lists[cls] = rows;
}
// The artificer's 4th- and 5th-level spells: past the levels the app's characters reach, typed off Tasha's p12 (2026-12-05).
lists.artificer.push(
  ["4th", "Arcane eye, Elemental bane**, Fabricate, Freedom of movement, Leomund's secret chest, Mordenkainen's faithful hound, Mordenkainen's private sanctum, Otiluke's resilient sphere, Stone shape, Stoneskin, Summon construct*"],
  ["5th", "Animate objects, Bigby's hand, Creation, Greater restoration, Skill empowerment**, Transmute rock**, Wall of stone"],
);
fs.writeFileSync("scripts/out/class-spell-lists.json", JSON.stringify(lists, null, 1));
console.log("lists:", Object.entries(lists).map(([k, v]) => `${k} ${v.length - 1} levels`).join(", "));
for (const c of ["bard", "sorcerer", "artificer"]) console.log(c, JSON.stringify(lists[c]));
