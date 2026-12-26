// Part of deriveCharacter (derive.ts): ability scores: base, race and feat increases, items, the method checks.
import { assignedCount, ROLL_COUNT } from "../rolls";
import { ABILITIES, ABILITY_NAMES, mod, signed, type Ability, type AbilityScores } from "../data/core";
import { asiPick } from "../character";
import { featIn } from "../rules";
import { POINT_BUY_BUDGET, POINT_BUY_COST, STANDARD_ARRAY, type Breakdown, type BreakdownLine, type FeatEntry } from "./types";
import { equippedItems } from "./items";
import type { ClassView, Ctx } from "./context";

export function abilityScores(x: Ctx, k: ClassView, feats: FeatEntry[]) {
  const { c, R, books, is2014, species, lineage, bg, warnings } = x;
  const CL = k.def;
  const bonuses: Record<Ability, { amount: number; from: string }[]> = { STR: [], DEX: [], CON: [], INT: [], WIS: [], CHA: [] };
  const addBonus = (a: Ability, amount: number, from: string) => bonuses[a].push({ amount, from });

  const speciesAsiApplies = is2014 || bg.legacy;
  if (speciesAsiApplies && (species.asi || lineage?.asi)) {
    const grants: { amount: number; ability?: Ability }[] = [];
    for (const [a, n] of Object.entries(species.asi?.fixed ?? {})) grants.push({ amount: n!, ability: a as Ability });
    for (const [a, n] of Object.entries(lineage?.asi ?? {})) grants.push({ amount: n!, ability: a as Ability });
    const chooseCount = species.asi?.chooseCount ?? 0;
    const chooseAmount = species.asi?.chooseAmount ?? 1;
    const picks = c.legacyAsi.filter((a, i, arr) => arr.indexOf(a) === i && !(species.asi?.exclude ?? []).includes(a)).slice(0, chooseCount);
    picks.forEach((a) => grants.push({ amount: chooseAmount, ability: a }));
    for (let i = picks.length; i < chooseCount; i++) grants.push({ amount: chooseAmount });
    if (picks.length < chooseCount) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose ${chooseCount - picks.length} more ability score(s) for ${species.name}.` });

    if (is2014 && c.customOrigin && books.includes("TCE")) {
      // Tasha's: move every bonus to abilities of your choice (each to a different ability).
      const amounts = grants.map((g) => g.amount).sort((a, b) => b - a);
      const targets = c.customAsi.filter((a, i, arr) => arr.indexOf(a) === i).slice(0, amounts.length);
      targets.forEach((a, i) => addBonus(a, amounts[i], `${species.name} (custom origin)`));
      if (targets.length < amounts.length) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Custom origin: assign ${amounts.length - targets.length} more ability bonus(es).` });
    } else {
      grants.filter((g) => g.ability).forEach((g) => addBonus(g.ability!, g.amount, lineage?.asi && g.ability && lineage.asi[g.ability] === g.amount ? lineage.name : species.name));
    }
  } else if (!is2014 && bg.legacy) {
    warnings.push({ level: "warn", tab: "background", section: "background", text: "A 2014 background with a 2024 species gives no ability score increases. Pick a 2024 background or the Half-Elf." });
  }
  if (!is2014 && !bg.legacy && bg.abilities) {
    if (c.bgAsiMode === "1-1-1") bg.abilities.forEach((a) => addBonus(a, 1, bg.name));
    else {
      const p2 = bg.abilities.includes(c.bgPlus2) ? c.bgPlus2 : bg.abilities[0];
      let p1 = bg.abilities.includes(c.bgPlus1) ? c.bgPlus1 : bg.abilities[1];
      if (p1 === p2) p1 = bg.abilities.find((a) => a !== p2)!;
      addBonus(p2, 2, bg.name);
      addBonus(p1, 1, bg.name);
    }
    if (species.asi) warnings.push({ level: "info", tab: "species", section: "species-choices", text: `With a 2024 background, ${species.name}'s own ability increases are ignored (2024 rule for older species).` });
  }

  for (const f of feats) {
    const feat = featIn(R, f.id);
    if (f.id === "asi" && f.asiLevel) {
      const p = f.pick ?? asiPick(c, f.asiLevel, CL.recommended);
      const from = f.asiLevel === 4 ? "Ability Score Improvement" : `Ability Score Improvement (${f.asiLevel})`;
      if (p.mode === "+2") addBonus(p.a, 2, from);
      else {
        addBonus(p.a, 1, from);
        addBonus(p.b === p.a ? ABILITIES.find((a) => a !== p.a)! : p.b, 1, from);
      }
    } else if (feat.plusOne) {
      addBonus(feat.plusOne.includes(f.plusOne) ? f.plusOne : feat.plusOne[0], 1, feat.name);
    }
  }

  // Barbarian 20, Primal Champion: +4 Strength and Constitution, and their maximum is 24 (PHB p49)
  const champion = is2014 && CL.id === "barbarian" && k.level >= 20;
  const cap = (a: Ability) => (champion && (a === "STR" || a === "CON") ? 24 : 20);
  if (champion) (["STR", "CON"] as Ability[]).forEach((a) => addBonus(a, 4, "Primal Champion"));

  const scores = {} as AbilityScores;
  const mods = {} as AbilityScores;
  for (const a of ABILITIES) {
    const raw = c.base[a] + bonuses[a].reduce((s, b) => s + b.amount, 0);
    scores[a] = Math.min(cap(a), raw);
    mods[a] = mod(scores[a]);
    if (raw > cap(a)) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `${ABILITY_NAMES[a]} would be ${raw}; ability scores cap at ${cap(a)}, so ${raw - cap(a)} point(s) are wasted.` });
  }

  // ---------- equipped magic items (REQUIREMENTS 4.5a) ----------
  const items = equippedItems(x, scores, mods);
  const { scoreFrom } = items;

  // The (i) card on each ability score: base, then every increase with where it came from.
  const METHOD_NAME: Record<string, string> = { standard: "Standard array", pointbuy: "Point buy", rolled: "Rolled" };
  const abilityBd = {} as Record<Ability, Breakdown>;
  for (const a of ABILITIES) {
    const raw = c.base[a] + bonuses[a].reduce((s, b) => s + b.amount, 0);
    const capped = Math.min(cap(a), raw);
    const lines: BreakdownLine[] = [{ label: "Base score", note: METHOD_NAME[c.abilityMethod], value: c.base[a] }, ...bonuses[a].map((b) => ({ label: b.from, value: b.amount }))];
    if (raw > cap(a)) lines.push({ label: `Scores stop at ${cap(a)}`, value: cap(a) - raw });
    if (scores[a] !== capped) lines.push({ label: scoreFrom[a] ?? "Item", note: `Sets your score to ${scores[a]} when that is higher`, value: scores[a] - capped });
    abilityBd[a] = { title: `${ABILITY_NAMES[a]} score`, lines, total: String(scores[a]), notes: [`Modifier: (score − 10) ÷ 2, rounded down = ${signed(mods[a])}`] };
  }

  const baseVals = ABILITIES.map((a) => c.base[a]);
  if (c.abilityMethod === "standard") {
    const sorted = [...baseVals].sort((x, y) => y - x);
    if (sorted.join() !== STANDARD_ARRAY.join()) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Standard array: use each of 15, 14, 13, 12, 10, 8 exactly once." });
  } else if (c.abilityMethod === "pointbuy") {
    const bad = baseVals.some((v) => !(v in POINT_BUY_COST));
    const spent = baseVals.reduce((s, v) => s + (POINT_BUY_COST[v] ?? 99), 0);
    if (bad) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Point buy: base scores must be between 8 and 15." });
    else if (spent > POINT_BUY_BUDGET) warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: `Point buy: ${spent} of ${POINT_BUY_BUDGET} points spent.` });
    else if (spent < POINT_BUY_BUDGET) warnings.push({ level: "info", tab: "abilities", section: "ability-scores", text: `Point buy: ${POINT_BUY_BUDGET - spent} point(s) left to spend.` });
  } else if (c.abilityMethod === "rolled" && (c.rolls?.length || baseVals.every((v) => v === 10))) {
    // Rolled one by one, then each roll put on an ability (rolls.ts).
    const n = c.rolls?.length ?? 0;
    const put = assignedCount(c);
    if (n < ROLL_COUNT) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `Roll ${ROLL_COUNT - n} more ability score${ROLL_COUNT - n > 1 ? "s" : ""} (${n} of ${ROLL_COUNT}).` });
    else if (put < ROLL_COUNT) warnings.push({ level: "warn", tab: "abilities", section: "ability-scores", text: `Put ${ROLL_COUNT - put} more roll${ROLL_COUNT - put > 1 ? "s" : ""} on an ability (${put} of ${ROLL_COUNT}).` });
  } else if (baseVals.some((v) => v < 3 || v > 18)) {
    warnings.push({ level: "error", tab: "abilities", section: "ability-scores", text: "Base scores must be between 3 and 18." });
  }
  return { bonuses, scores, mods, abilityBd, items };
}
