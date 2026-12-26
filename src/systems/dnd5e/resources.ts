// What a 5e character uses up in play (tracked with tappable pips, refilled by rests): spell slots,
// sorcery points, and every limited-use feature (user, 2026-11-22: class, subclass and race).
// The counts come from the features' "uses" text in the rules data (checked against the PHB,
// XGE and TCE), plus the few whose count grows with level (Rage, Ki, Lay on Hands).
import { TABLES } from "./data2014/tables";
import type { Breakdown, ResourcePool } from "../types";
import type { Character } from "./character";
import type { Derived } from "./derive";
import type { Ability } from "./data/core";

const ord = (n: number) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ABIL: Record<string, Ability> = { STR: "STR", DEX: "DEX", CON: "CON", INT: "INT", WIS: "WIS", CHA: "CHA" };

/** "2 × INT mod / Long Rest (min 2)", "1 / Short Rest", "PB / Long Rest", "1 + CHA mod / Long Rest", "2 × PB d6 / Long Rest", "1 / day". */
export function parseUses(uses: string, pb: number, mods: Record<Ability, number>): { max: number; refresh: "short" | "long"; die?: string } | null {
  const m = /^(.*?)\s*\/\s*(Short Rest|Long Rest|day)\s*(?:\(min (\d+)\))?$/i.exec(uses.trim());
  if (!m) return null;
  const refresh = /short/i.test(m[2]) ? "short" : "long";
  let expr = m[1].trim();
  const die = /\s*d(\d+)$/i.exec(expr);
  if (die) expr = expr.slice(0, die.index).trim();
  let max = 0;
  for (const part of expr.split("+").map((x) => x.trim())) {
    const times = /^(\d+)\s*[×x*]\s*PB$/i.exec(part);
    const timesMod = /^(\d+)\s*[×x*]\s*(STR|DEX|CON|INT|WIS|CHA) mod$/i.exec(part);
    const mod = /^(STR|DEX|CON|INT|WIS|CHA) mod$/i.exec(part);
    if (/^\d+$/.test(part)) max += Number(part);
    else if (/^PB$/i.test(part)) max += pb;
    else if (times) max += Number(times[1]) * pb;
    else if (timesMod) max += Number(timesMod[1]) * mods[ABIL[timesMod[2].toUpperCase()]];
    else if (mod) max += mods[ABIL[mod[1].toUpperCase()]];
    else return null;
  }
  if (m[3]) max = Math.max(Number(m[3]), max);
  return { max: Math.max(0, max), refresh, die: die ? `d${die[1]}` : undefined };
}

const ABILITY_WORD: Record<string, string> = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };

/** The (i) card of a pool whose size follows a formula: "1 + CHA mod / Long Rest", "2 × PB d6 / Long Rest". */
export function usesBreakdown(title: string, uses: string, pb: number, mods: Record<Ability, number>, max: number): Breakdown | undefined {
  const m = /^(.*?)\s*\/\s*(Short Rest|Long Rest|day)\s*(?:\(min (\d+)\))?$/i.exec(uses.trim());
  if (!m) return undefined;
  const expr = m[1].trim().replace(/\s*d\d+$/i, "");
  const parts = expr.split("+").map((x) => x.trim());
  if (parts.length === 1 && /^\d+$/.test(parts[0])) return undefined;
  const lines: Breakdown["lines"] = [];
  for (const part of parts) {
    const times = /^(\d+)\s*[×x*]\s*PB$/i.exec(part);
    const timesMod = /^(\d+)\s*[×x*]\s*(STR|DEX|CON|INT|WIS|CHA) mod$/i.exec(part);
    const mod = /^(STR|DEX|CON|INT|WIS|CHA) mod$/i.exec(part);
    if (/^\d+$/.test(part)) lines.push({ label: "Base", value: Number(part) });
    else if (/^PB$/i.test(part)) lines.push({ label: "Proficiency bonus", value: pb });
    else if (times) lines.push({ label: `${times[1]} × proficiency bonus`, note: `${times[1]} × ${pb}`, value: Number(times[1]) * pb });
    else if (timesMod) lines.push({ label: `${timesMod[1]} × ${ABILITY_WORD[timesMod[2].toUpperCase()]} modifier`, value: Number(timesMod[1]) * mods[ABIL[timesMod[2].toUpperCase()]] });
    else if (mod) lines.push({ label: `${ABILITY_WORD[mod[1].toUpperCase()]} modifier`, value: mods[ABIL[mod[1].toUpperCase()]] });
    else return undefined;
  }
  const sum = lines.reduce((a, l) => a + l.value, 0);
  if (m[3] && sum < Number(m[3])) lines.push({ label: `At least ${m[3]}`, value: Number(m[3]) - sum });
  return { title, lines, total: String(max), notes: [] };
}
const one = (title: string, label: string, value: number, note?: string): Breakdown => ({ title, lines: [{ label, note, value }], total: String(value), notes: [] });

/** Psionic Energy die size (Psi Warrior, Soulknife): d6, d8 from 5th, d10 from 11th, d12 from 17th (TCE p43, p63). */
export const psiDie = (level: number) => (level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6);

// What the dice are called in the books.
const DIE_NAMES: Record<string, string> = { "Combat Superiority": "Superiority dice", "Psionic Power": "Psionic Energy dice" };

/** Pools tracked in play, in sheet order: slots, sorcery points, then features A–Z. */
export function resources5e(_c: Character, d: Derived): ResourcePool[] {
  const multi = d.classes.length > 1;
  const casterName = d.spell && d.spell !== d.cls.spell && d.subclassActive ? d.subclass!.name : d.cls.name;
  // Multiclassing: the slots of the Multiclass Spellcaster table (or of the one spellcasting class), pact slots apart.
  const slotSource = multi ? (d.pact ? `${d.classes.find((x) => x.casting.SP?.pact)?.def.name ?? "Warlock"} level ${d.classes.find((x) => x.casting.SP?.pact)?.level ?? d.level}` : "Your spellcasting classes together") : `${casterName} level ${d.level}`;
  const pactClass = d.classes.find((x) => x.casting.SP?.pact);
  const sorcerer = d.classes.find((x) => x.casting.sorceryPoints);
  const sorceryPoints = multi ? (sorcerer?.casting.sorceryPoints ?? 0) : d.sorceryPoints;
  const out: ResourcePool[] = [
    ...d.slots.flatMap((n, i) =>
      n
        ? [
            {
              id: `slot${i + 1}`,
              label: d.pact ? `Pact slots (${ord(i + 1)})` : `${ord(i + 1)}-level slots`,
              max: n,
              refresh: d.pact ? ("short" as const) : ("long" as const),
              kind: "slot" as const,
              info: one(d.pact ? `Pact slots (${ord(i + 1)})` : `${ord(i + 1)}-level slots`, slotSource, n, d.pact ? "Pact Magic: the slots table" : multi && !d.pact ? "The Multiclass Spellcaster table" : "Spell slots at this level"),
            },
          ]
        : [],
    ),
    ...(d.pactSlots ?? []).flatMap((n, i) =>
      n
        ? [{ id: `pact${i + 1}`, label: `Pact slots (${ord(i + 1)})`, max: n, refresh: "short" as const, kind: "slot" as const, info: one(`Pact slots (${ord(i + 1)})`, `${pactClass?.def.name ?? "Warlock"} level ${pactClass?.level ?? 0}`, n, "Pact Magic: the slots table") }]
        : [],
    ),
    ...(sorceryPoints ? [{ id: "sorcery", label: "Sorcery points", max: sorceryPoints, refresh: "long" as const, kind: "points" as const, info: one("Sorcery points", `Sorcerer level ${multi ? sorcerer!.level : d.level}`, sorceryPoints, "One point per level") }] : []),
  ];
  const feats: ResourcePool[] = [];
  const add = (id: string, label: string, max: number, refresh: "short" | "long", kind: ResourcePool["kind"] = "feature", info?: Breakdown) => {
    if (max <= 0) return;
    const had = feats.findIndex((p) => p.id === id);
    // the same feature from two classes (Channel Divinity): the most uses of one, they don't add up (PHB p164)
    if (had < 0) feats.push({ id, label, max, refresh, kind, info });
    else if (max > feats[had].max) feats[had] = { id, label, max, refresh, kind, info };
  };
  let level = d.level;
  let cls = d.cls.id;
  let clsName = d.cls.name;
  const byLevel = (what: string, label: string, n: number) => one(what, `${clsName} level ${level}`, n, label);
  for (const [gi, g] of d.featureGroups.entries()) {
    const fromFeats = g.title === "Feats & Background";
    // each class's own group (the first groups, in class order) counts at that class's level
    const k = gi < d.classes.length ? d.classes[gi] : d.classes[0];
    level = k.level;
    cls = k.id;
    clsName = k.def.name;
    for (const f of g.items) {
      const id = `f-${slug(f.name)}`;
      // Counts that grow with the class level (the data says them in the feature's text).
      if (cls === "barbarian" && f.name === "Rage" && (TABLES.barbarian.rages[level] ?? 2) >= 99) continue; // 20th level: unlimited
      else if (cls === "barbarian" && f.name === "Rage") add(id, "Rage", TABLES.barbarian.rages[level] ?? 2, "long", "feature", byLevel("Rages", "Rages per Long Rest at this level", TABLES.barbarian.rages[level] ?? 2));
      else if (cls === "cleric" && f.name === "Channel Divinity") add(id, "Channel Divinity", TABLES.cleric.channelDivinity[level] ?? 1, "short", "feature", byLevel("Channel Divinity", "Uses per rest at this level", TABLES.cleric.channelDivinity[level] ?? 1));
      // Harness Divine Power (Tasha's): twice from cleric 6th / paladin 7th, three times from cleric 18th / paladin 15th (TCE p30, p53).
      else if (f.name === "Harness Divine Power") add(id, f.name, (cls === "cleric" && level >= 18) || (cls === "paladin" && level >= 15) ? 3 : (cls === "cleric" && level >= 6) || (cls === "paladin" && level >= 7) ? 2 : 1, "long");
      else if (cls === "monk" && f.name === "Ki") add(id, "Ki points", level, "short", "points", byLevel("Ki points", "One ki point per monk level", level));
      else if (cls === "paladin" && f.name === "Lay on Hands") add(id, "Lay on Hands (HP)", 5 * level, "long", "points", { title: "Lay on Hands", lines: [{ label: `5 × paladin level ${level}`, value: 5 * level }], total: `${5 * level} HP`, notes: [] });
      // Battle Master: 5 dice from 7th, d10 from 10th; Psionic Energy dice: d8 from 5th (PHB p73, TCE p43/p63)
      else if (f.name === "Combat Superiority" && TABLES.fighter.battleMaster.dice[level]) add(id, `Superiority dice (d${TABLES.fighter.battleMaster.die[level]})`, TABLES.fighter.battleMaster.dice[level], "short", "points", byLevel("Superiority dice", "Dice at this level", TABLES.fighter.battleMaster.dice[level]));
      else if (f.name === "Psionic Power") add(id, `Psionic Energy dice (d${psiDie(level)})`, 2 * d.pb, "long", "points", { title: "Psionic Energy dice", lines: [{ label: "2 × proficiency bonus", note: `2 × ${d.pb}`, value: 2 * d.pb }], total: String(2 * d.pb), notes: [] });
      // Invocations cast "once per Long Rest" (Mire the Mind, Sculptor of Flesh…)
      else if (f.name.startsWith("Invocation: ") && /\(once per (Long|Short) Rest\)/.test(f.text)) add(id, f.name.slice(12), 1, /Short/.test(f.text) ? "short" : "long");
      // Dice pools that grow with the level (XGE p23, XGE p55); Eldritch Cannon: once free, then a spell slot (TCE p18)
      else if (cls === "druid" && f.name === "Balm of the Summer Court") add(id, "Balm of the Summer Court (d6)", level, "long", "points", byLevel("Balm of the Summer Court", "One die per druid level", level));
      else if (cls === "warlock" && f.name === "Healing Light") add(id, "Healing Light (d6)", 1 + level, "long", "points", { title: "Healing Light", lines: [{ label: "Base", value: 1 }, { label: `Warlock level ${level}`, value: level }], total: String(1 + level), notes: [] });
      else if (f.name === "Eldritch Cannon") add(id, "Eldritch Cannon (free)", 1, "long");
      else if (fromFeats && f.name === "Lucky") add(id, "Luck points", 3, "long");
      else if (f.uses) {
        const u = parseUses(f.uses, d.pb, d.mods);
        if (!u) continue;
        // Font of Inspiration (bard 5): Bardic Inspiration comes back on a short rest too.
        const refresh = cls === "bard" && f.name === "Bardic Inspiration" && level >= 5 ? "short" : u.refresh;
        const name = DIE_NAMES[f.name] ?? f.name;
        const label = u.die ? `${name} (${u.die})` : name;
        add(id, label, u.max, refresh, u.die || u.max > 6 ? "points" : "feature", usesBreakdown(label, f.uses, d.pb, d.mods, u.max));
      }
    }
  }
  // Paladins get Channel Divinity with their oath (once per short rest).
  const paladin = d.classes.find((x) => x.id === "paladin");
  if (paladin && paladin.level >= 3 && paladin.subclassActive) add("f-channel-divinity", "Channel Divinity", 1, "short");
  // Spells cast once per rest without a slot (racial magic, Magic Initiate, Fey Touched, Mystic Arcanum, Signature Spells…).
  for (const r of d.spellRows)
    if (r.note && /^1 \/ (Long|Short) Rest/i.test(r.note) && r.level > 0) add(`spell-${slug(r.name)}`, `${r.name} (${r.source})`, 1, /^1 \/ Short/i.test(r.note) ? "short" : "long");
  feats.sort((a, b) => a.label.localeCompare(b.label));
  return [...out, ...feats];
}
