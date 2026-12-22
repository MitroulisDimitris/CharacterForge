// Part of deriveCharacter (derive.ts): equipped magic items: which ones work now, and the scores they set.
import { mod, type Ability, type AbilityScores } from "../data/core";
import { attuneLimit, needsBase, readItem, type ItemEffect } from "../magicItems";
import type { InventoryItem } from "../character";
import type { Ctx } from "./context";
import type { Breakdown } from "./types";
import { classLevelOf } from "../multiclass";
import { overLimit } from "./overLimit";

/** Only worn/held items count; items that need attunement count only when attuned. Sets `scores` / `mods` in place
 *  when an item sets a score higher (Gauntlets of Ogre Power). */
export function equippedItems(x: Ctx, scores: AbilityScores, mods: AbilityScores) {
  const { c, warnings } = x;
  const carriedItems = c.inventory.filter((i) => i.qty > 0);
  const readItems = carriedItems.filter((i) => i.equipped !== false).map((i) => ({ i, r: readItem(i.name) }));
  const isOn = (x: { i: InventoryItem; r: { effect: ItemEffect | null } }) => !!x.r.effect && (!x.r.effect.attune || !!x.i.attuned);
  const activeItems = readItems.filter(isOn).map((x) => ({ name: x.i.name, e: x.r.effect! }));
  const attunedCount = carriedItems.filter((i) => i.attuned).length;
  // Tasha's artificer, 10th level (Magic Item Adept): four at once
  const attunedMax = attuneLimit(x.is2014 ? classLevelOf(c, "artificer") : 0);
  const attunedBd: Breakdown = {
    title: "Items you can be attuned to",
    lines: [{ label: "Every character", value: attuneLimit(0) }, ...(attunedMax > attuneLimit(0) ? [{ label: "Magic Item Adept", note: "Artificer level 10", value: attunedMax - attuneLimit(0) }] : [])],
    total: String(attunedMax),
    notes: [],
  };
  if (attunedCount > attunedMax) warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `Attuned to ${attunedCount} items; you can be attuned to ${attunedMax} at most. Un-attune ${attunedCount - attunedMax === 1 ? "one" : attunedCount - attunedMax}.`, info: overLimit(attunedBd, attunedCount, attunedMax) });
  for (const x of readItems)
    if (needsBase(x.r)) warnings.push({ level: "info", tab: "equipment", section: "inventory", text: `${x.i.name}: say which weapon it is, so your attacks can use it. Rename it like “${x.i.name} (Longsword)”.` });
  const scoreFrom: Partial<Record<Ability, string>> = {};
  for (const { name, e } of activeItems)
    for (const [a, v] of Object.entries(e.setScore ?? {}) as [Ability, number][])
      if (v > scores[a]) {
        scores[a] = v;
        mods[a] = mod(v);
        scoreFrom[a] = name;
      }
  const itemParts = {
    save: activeItems.filter((x) => x.e.saves).map((x) => ({ label: x.name, value: x.e.saves! })),
    check: activeItems.filter((x) => x.e.checks).map((x) => ({ label: x.name, value: x.e.checks! })),
  };
  const itemSave = itemParts.save.reduce((s, p) => s + p.value, 0);
  const itemCheck = itemParts.check.reduce((s, p) => s + p.value, 0);
  return { readItems, isOn, activeItems, attunedCount, attunedMax, attunedBd, scoreFrom, itemParts, itemSave, itemCheck };
}
export type Items = ReturnType<typeof equippedItems>;
