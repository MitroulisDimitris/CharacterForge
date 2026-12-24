// Part of deriveCharacter (derive.ts): the feats (origin, Ability Score Improvements, bonus feats) and where each one's choices are made.
import type { FeatId } from "../data/feats";
import { asiIsOpen, asiPick } from "../character";
import { asiLevels } from "../data2014/tables";
import { featIn } from "../rules";
import { asiSection, type FeatEntry } from "./types";
import type { ClassView, Ctx } from "./context";

/** Ability Score Improvements come from class levels (4th, 8th; Fighter 6th, Rogue 10th), each class its own. */
export function featsOf(x: Ctx, k: ClassView, more: ClassView[] = []) {
  const { c, R, is2014, species, bg, warnings, bookWarn } = x;
  const CL = k.def;
  const level = k.level;
  const L4 = `${CL.name} 4`;
  const feats: FeatEntry[] = [];
  if (!is2014 && !bg.legacy && bg.feat) feats.push({ id: bg.feat, from: `Background: ${bg.name}`, choices: c.bgFeatChoices, plusOne: "CHA" });
  if (species.originFeat && !c.humanFeat) warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `Choose your ${species.name} feat.` });
  if (species.originFeat && c.humanFeat) feats.push({ id: c.humanFeat, from: `${R.speciesWord}: ${species.name}`, choices: c.humanFeatChoices, plusOne: c.humanFeatPlusOne });
  // Ability Score Improvements (or feats): 4th for all; 2014 also 8th, Fighter 6th, Rogue 10th (data2014/tables.ts).
  for (const al of is2014 ? asiLevels(CL.id) : [4]) {
    if (level < al) continue;
    if (asiIsOpen(c, CL.id, al)) continue; // reached, not chosen yet: its level-up to-do asks for it
    const p = asiPick(c, al, CL.recommended);
    feats.push({ id: p.feat, from: al === 4 ? L4 : `${CL.name} ${al}`, choices: p.choices, plusOne: p.plusOne, asiLevel: al });
  }
  // Multiclassing: an added class's ASIs at its own class levels, picked in its slice.
  for (const m of more)
    for (const al of asiLevels(m.def.id)) {
      if (m.level < al) continue;
      if (asiIsOpen(c, m.def.id, al)) continue;
      const p = asiPick(m.c, al, m.def.recommended);
      feats.push({ id: p.feat, from: `${m.def.name} ${al}`, choices: p.choices, plusOne: p.plusOne, asiLevel: al, cls: m.def.id, pick: p });
    }
  // Bonus feats the DM gives (user, 2026-12-04): empty slots are a to-do.
  (c.bonusFeats ?? []).forEach((b, i) => {
    if (b.feat) feats.push({ id: b.feat, from: "Bonus feat", choices: b.choices, plusOne: b.plusOne, bonus: i });
  });
  const openBonus = (c.bonusFeats ?? []).filter((b) => !b.feat).length;
  if (openBonus) warnings.push({ level: "warn", tab: "abilities", section: "bonus-feats", text: `Bonus feats: choose ${openBonus} more (${(c.bonusFeats ?? []).length - openBonus} of ${(c.bonusFeats ?? []).length}).` });
  const hasFeat = (id: FeatId) => feats.some((f) => f.id === id);
  const featTab = (f: FeatEntry) => (f.asiLevel || f.bonus !== undefined ? "abilities" : f.from.startsWith("Background") ? "background" : "species");
  /** Where a feat's choices are made: the level 4 feat card, a bonus feat, the background's origin feat, or the race's choices. */
  const featSection = (f: FeatEntry) => (f.asiLevel ? asiSection(f.asiLevel, f.cls) : f.bonus !== undefined ? "bonus-feats" : f.from.startsWith("Background") ? "origin-feat" : "species-choices");
  for (const f of feats) bookWarn(`The ${featIn(R, f.id).name} feat`, featIn(R, f.id).book, featTab(f), featSection(f));
  feats.forEach((f, i) => {
    if (f.id !== "asi" && f.asiLevel && feats.findIndex((g) => g.id === f.id) < i)
      warnings.push({ level: "warn", tab: "abilities", section: asiSection(f.asiLevel, f.cls), text: `${featIn(R, f.id).name} is already taken: pick another feat at ${f.cls ? `${f.from.replace(/ \d+$/, "")} ` : ""}level ${f.asiLevel}.` });
    if (f.bonus !== undefined && feats.findIndex((g) => g.id === f.id) < i)
      warnings.push({ level: "warn", tab: "abilities", section: "bonus-feats", text: `${featIn(R, f.id).name} is already taken: pick another bonus feat.` });
  });
  return { feats, hasFeat, featTab, featSection };
}
export type Feats = ReturnType<typeof featsOf>;
