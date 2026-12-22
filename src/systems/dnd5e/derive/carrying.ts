// Part of deriveCharacter (derive.ts): the starting-equipment check, weight carried and carrying capacity.
import type { AbilityScores, Feature } from "../data/core";
import type { Breakdown } from "./types";
import type { Ctx } from "./context";

export function carrying(x: Ctx, scores: AbilityScores, speciesFeatures: Feature[]) {
  const { c, level, warnings } = x;
  if (c.edition === "2014" && level === 1 && !c.inventory.length && !Object.values(c.coins).some((v) => v > 0))
    warnings.push({ level: "warn", tab: "equipment", section: "starting-equipment", text: "No equipment yet: take your starting equipment (or starting gold)." });

  // ---------- encumbrance ----------
  const carried = c.inventory.reduce((s, i) => s + i.qty * i.weight, 0);
  const coinCount = c.coins.cp + c.coins.sp + c.coins.ep + c.coins.gp + c.coins.pp;
  const carriedTotal = carried + coinCount / 50;
  // Powerful Build counts as one size larger: double capacity.
  const powerful = speciesFeatures.some((f) => f.name === "Powerful Build");
  const capacity = scores.STR * 15 * (powerful ? 2 : 1);
  const capacityBd: Breakdown = {
    title: "Carrying capacity",
    lines: [{ label: `Strength score ${scores.STR} × 15`, value: scores.STR * 15 }, ...(powerful ? [{ label: "Powerful Build", note: "You count as one size larger when carrying", value: scores.STR * 15 }] : [])],
    total: `${capacity} lb`,
    notes: [],
  };
  // The weight carried: the heaviest things by name, the rest together, then the coins.
  const weighed = c.inventory.map((i) => ({ name: i.name, w: i.qty * i.weight })).filter((x) => x.w > 0).sort((x, y) => y.w - x.w);
  const carriedBd: Breakdown = {
    title: "Weight carried",
    lines: [
      ...weighed.slice(0, 6).map((x) => ({ label: x.name, value: x.w })),
      ...(weighed.length > 6 ? [{ label: `${weighed.length - 6} other items`, value: weighed.slice(6).reduce((s, x) => s + x.w, 0) }] : []),
      ...(coinCount ? [{ label: `${coinCount} coins`, note: "50 coins weigh 1 lb", value: coinCount / 50 }] : []),
    ],
    total: `${Math.round(carriedTotal * 10) / 10} lb`,
    notes: [],
  };
  if (carriedTotal > capacity) warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `Carrying ${carriedTotal.toFixed(1)} lb, over the ${capacity} lb you can carry. Drop or remove something.`, info: { ...carriedBd, lead: `You carry ${Math.round(carriedTotal * 10) / 10} lb and can carry ${capacity} lb.`, more: [capacityBd] } });
  return { carriedTotal, capacity, capacityBd, carriedBd };
}
