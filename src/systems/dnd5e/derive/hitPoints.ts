// Part of deriveCharacter (derive.ts): the hit point maximum and its (i) card.
import type { AbilityScores } from "../data/core";
import type { BreakdownLine } from "./types";
import type { ClassView, Ctx } from "./context";
import { classOrderOf } from "../multiclass";

/**
 * Every character level adds a hit die: the maximum at 1st level, then the average or the player's roll. With
 * multiclassing each level uses the die of the class it went to (and only the very first class gets the maximum).
 */
export function hitPoints(x: Ctx, k: ClassView, mods: AbilityScores, hasFeat: (id: string) => boolean, more: ClassView[] = []) {
  const { c, level, species, lineage, exhaustion } = x;
  const { def: CL } = k;
  const hd = CL.hitDie;
  // Multiclassing: each level uses the die of the class it went to (PHB p163); the 1st level is always the first class.
  const order = more.length ? classOrderOf(c) : [];
  const views = [k, ...more];
  const dieAt = (l: number) => (more.length ? (views.find((v) => v.def.id === order[l - 1])?.def.hitDie ?? hd) : hd);
  let hpMax = hd + mods.CON;
  const perLevel: number[] = [];
  const hpRolled: boolean[] = [];
  let conAfterFirst = 0;
  for (let l = 2; l <= level; l++) {
    // the average of the die unless the player chose to roll that level
    const die = dieAt(l);
    const made = c.hpRolls[l - 2] > 0;
    const roll = made ? Math.min(die, c.hpRolls[l - 2]) : die / 2 + 1;
    hpRolled.push(made);
    perLevel.push(roll);
    hpMax += Math.max(1, roll + mods.CON);
    conAfterFirst += Math.max(1, roll + mods.CON) - roll;
  }
  const hpLines: BreakdownLine[] = [{ label: `1st level: the highest roll of your hit die (d${hd})`, value: hd }, { label: "Constitution modifier at 1st level", value: mods.CON }];
  if (level > 1 && more.length) {
    // one line per class: its levels after the 1st, each its own die's average or the player's roll
    for (const v of views) {
      const ls = order.map((id, i) => (id === v.def.id && i > 0 ? i + 1 : 0)).filter(Boolean);
      if (!ls.length) continue;
      const rolls = ls.map((l) => perLevel[l - 2]);
      const nRolled = ls.filter((l) => hpRolled[l - 2]).length;
      const die = v.def.hitDie;
      hpLines.push({ label: `${v.def.name}: ${ls.length} level${ls.length > 1 ? "s" : ""}, ${nRolled === 0 ? `the average of a d${die} (${die / 2 + 1}) each` : nRolled === ls.length ? `your d${die} rolls` : `your rolls and the average of a d${die} (${die / 2 + 1})`}`, value: rolls.reduce((a, b) => a + b, 0), note: nRolled ? rolls.join(", ") : undefined });
    }
    hpLines.push({ label: `Constitution modifier × ${level - 1} level${level > 2 ? "s" : ""}`, value: conAfterFirst, note: conAfterFirst !== mods.CON * (level - 1) ? "You gain at least 1 hit point per level" : undefined });
  } else if (level > 1) {
    const nRolled = hpRolled.filter(Boolean).length;
    hpLines.push({
      label: nRolled === 0 ? `Levels 2–${level}: ${level - 1} × the average of a d${hd} (${hd / 2 + 1})` : nRolled === level - 1 ? `Levels 2–${level}: your hit die rolls` : `Levels 2–${level}: your rolls and the average of a d${hd} (${hd / 2 + 1})`,
      value: perLevel.reduce((a, b) => a + b, 0),
      note: nRolled === 0 ? undefined : perLevel.join(", "),
    });
    hpLines.push({ label: `Constitution modifier × ${level - 1} level${level > 2 ? "s" : ""}`, value: conAfterFirst, note: conAfterFirst !== mods.CON * (level - 1) ? "You gain at least 1 hit point per level" : undefined });
  }
  const hpExtras: string[] = [];
  for (const v of views) {
    const subHp = v.active && v.subclass!.hpBonus ? v.subclass!.hpBonus(v.level) : 0;
    if (subHp) {
      hpMax += subHp;
      hpExtras.push(`${v.subclass!.name} +${subHp}`);
      hpLines.push({ label: v.subclass!.name, value: subHp });
    }
  }
  const raceHpPerLevel = (species.hpPerLevel ?? 0) + (lineage?.hpPerLevel ?? 0);
  if (raceHpPerLevel) {
    hpMax += raceHpPerLevel * level;
    hpExtras.push(`${lineage?.hpPerLevel ? lineage.name : species.name} +${raceHpPerLevel * level}`);
    hpLines.push({ label: lineage?.hpPerLevel ? lineage.name : species.name, value: raceHpPerLevel * level, note: `+${raceHpPerLevel} per level × ${level}` });
  }
  if (hasFeat("tough")) {
    hpMax += 2 * level;
    hpExtras.push(`Tough +${2 * level}`);
    hpLines.push({ label: "Tough (feat)", value: 2 * level, note: `+2 per level × ${level}` });
  }
  if (exhaustion >= 4) {
    hpExtras.push(`Exhaustion ${exhaustion}: maximum halved (${Math.floor(hpMax / 2)})`);
    hpLines.push({ label: `Exhaustion ${exhaustion}: maximum halved`, value: Math.floor(hpMax / 2) - hpMax });
  }
  // Hit Dice: the same die pooled, different dice kept apart (paladin 5 / cleric 5 = 5d10 + 5d8).
  const dice = new Map<number, number>();
  for (const v of views) dice.set(v.def.hitDie, (dice.get(v.def.hitDie) ?? 0) + v.level);
  const hitDiceText = [...dice].sort((a, b) => b[0] - a[0]).map(([d, n]) => `${n}d${d}`).join(" + ");
  const hitDiceLines: BreakdownLine[] = views.map((v) => ({ label: `${v.def.name} level ${v.level}`, note: `One d${v.def.hitDie} hit die per level`, value: v.level }));
  return { hd, hpMax, perLevel, hpRolled, hpLines, hpExtras, hitDiceText, hitDiceLines, hitDice: [...dice].sort((a, b) => b[0] - a[0]).map(([die, count]) => ({ die, count })) };
}
