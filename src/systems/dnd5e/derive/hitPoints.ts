// Part of deriveCharacter (derive.ts): the hit point maximum and its (i) card.
import type { AbilityScores } from "../data/core";
import type { BreakdownLine } from "./types";
import type { ClassView, Ctx } from "./context";

/**
 * Every character level adds a hit die: the maximum at 1st level, then the average or the player's roll. With
 * multiclassing each level uses the die of the class it went to (and only the very first class gets the maximum).
 */
export function hitPoints(x: Ctx, k: ClassView, mods: AbilityScores, hasFeat: (id: string) => boolean) {
  const { c, level, species, lineage, exhaustion } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const hd = CL.hitDie;
  let hpMax = hd + mods.CON;
  const perLevel: number[] = [];
  const hpRolled: boolean[] = [];
  let conAfterFirst = 0;
  for (let l = 2; l <= level; l++) {
    // the average of the die unless the player chose to roll that level
    const made = c.hpRolls[l - 2] > 0;
    const roll = made ? Math.min(hd, c.hpRolls[l - 2]) : hd / 2 + 1;
    hpRolled.push(made);
    perLevel.push(roll);
    hpMax += Math.max(1, roll + mods.CON);
    conAfterFirst += Math.max(1, roll + mods.CON) - roll;
  }
  const hpLines: BreakdownLine[] = [{ label: `1st level: the highest roll of your hit die (d${hd})`, value: hd }, { label: "Constitution modifier at 1st level", value: mods.CON }];
  if (level > 1) {
    const nRolled = hpRolled.filter(Boolean).length;
    hpLines.push({
      label: nRolled === 0 ? `Levels 2–${level}: ${level - 1} × the average of a d${hd} (${hd / 2 + 1})` : nRolled === level - 1 ? `Levels 2–${level}: your hit die rolls` : `Levels 2–${level}: your rolls and the average of a d${hd} (${hd / 2 + 1})`,
      value: perLevel.reduce((a, b) => a + b, 0),
      note: nRolled === 0 ? undefined : perLevel.join(", "),
    });
    hpLines.push({ label: `Constitution modifier × ${level - 1} level${level > 2 ? "s" : ""}`, value: conAfterFirst, note: conAfterFirst !== mods.CON * (level - 1) ? "You gain at least 1 hit point per level" : undefined });
  }
  const hpExtras: string[] = [];
  const subHp = subclassActive && subclass!.hpBonus ? subclass!.hpBonus(k.level) : 0;
  if (subHp) {
    hpMax += subHp;
    hpExtras.push(`${subclass!.name} +${subHp}`);
    hpLines.push({ label: subclass!.name, value: subHp });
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
  return { hd, hpMax, perLevel, hpRolled, hpLines, hpExtras };
}
