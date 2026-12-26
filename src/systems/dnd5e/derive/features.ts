// Part of deriveCharacter (derive.ts): the feature lists: class, race, background and feats.
import { ABILITY_NAMES, skillName, type Feature, type SkillId } from "../data/core";
import { asiPick } from "../character";
import { FIGHTING_STYLES } from "../data2014/classes";
import { INFUSIONS, INVOCATIONS, PACT_BOONS } from "../data2014/warlock";
import { BACKGROUND_FEATURES } from "../data2014/backgrounds";
import { featIn, inBooks } from "../rules";
import { textAt, usesAt, type LevelFeature } from "../data/sorcerer";
import { classSection, type FeatEntry } from "./types";
import { classPicks, type ClassPicks, type ClassView, type Ctx } from "./context";
import type { ClassSpells, Spellcasting } from "./spellcasting";

/** A feature as the sheet shows it at a class level (the growth rules applied, and gone from the result). */
function shown({ grow, ...f }: LevelFeature, text: string, level: number): Feature {
  return { ...f, text, ...(grow?.uses ? { uses: usesAt({ ...f, grow }, level) } : {}) };
}

/** One class's features up to its class level, with the picks made for it. */
function classFeatureList(x: Ctx, k: ClassView, tashaRanger: boolean, { SP, sorceryPoints, metamagicLevel, metamagicList }: Pick<ClassSpells, "SP" | "sorceryPoints" | "metamagicLevel" | "metamagicList">) {
  const { books, warnings } = x;
  const c = k.c;
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const level = k.level;
  const hidden = new Set(["Ability Score Improvement", CL.subclassLabel, "Sorcerer Subclass", "Sorcerous Origin"]);
  const classFeatures: Feature[] = [];
  CL.features
    .filter((f) => f.level <= level && inBooks(books, f.book) && !hidden.has(f.name))
    .filter((f) => (f.replaces ? tashaRanger : !(tashaRanger && CL.features.some((x) => x.replaces === f.name))))
    .forEach((f) => {
      let text = textAt(f, level);
      if (f.name === "Font of Magic") text = `You have ${sorceryPoints} Sorcery Points. ` + text;
      if (f.name === "Sorcerous Restoration" && !x.is2014) text += ` (up to ${Math.floor(level / 2)} SP)`;
      if (f.name === "Fighting Style") {
        const st = FIGHTING_STYLES.find((x) => x.id === c.fightingStyle);
        text = st ? `${st.name}: ${st.text}` : "Not chosen yet.";
      }
      if (f.name === "Favored Enemy") text = `${[c.favoredEnemy, level >= 6 ? c.favoredEnemy2 : "", level >= 14 ? c.favoredEnemy3 : ""].filter(Boolean).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Natural Explorer") text = `${[c.favoredTerrain, level >= 6 ? c.favoredTerrain2 : "", level >= 10 ? c.favoredTerrain3 : ""].filter(Boolean).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Expertise") text = `${c.expertise.map((e) => (e === "thieves" ? "Thieves' Tools" : skillName(e as SkillId))).join(", ") || "Not chosen yet"}. ` + text;
      if (f.name === "Lay on Hands") text = `Pool: ${5 * level} HP. ` + text;
      if (f.name === "Spellcasting" && SP?.spellbook) text = `Spellbook: ${c.spellbook.length} spells. ` + text;
      classFeatures.push(shown(f, text, level));
    });
  if (subclassActive) {
    classFeatures.push({ name: subclass!.name, source: `${CL.name} ${CL.subclassLevel}`, text: subclass!.summary + (subOption ? ` ${subclass!.optionLabel}: ${subOption.name}.` : "") });
    subclass!.features.filter((f) => f.level <= level).forEach((f) => classFeatures.push(f.dyn || f.grow ? shown(f, textAt(f, level), level) : f));
    if (subOption?.text) classFeatures.push({ name: `${subclass!.optionLabel}: ${subOption.name}`, source: subclass!.name, text: subOption.text });
    const picks = subclass!.picks;
    if (picks) picks.options.filter((o) => c.subclassPicks.includes(o.id)).forEach((o) => classFeatures.push({ name: o.name, source: picks.groups?.find((g) => g.id === o.group)?.label ?? picks.label, text: o.text }));
  }
  if (CL.invocations && level >= 2)
    INVOCATIONS.filter((x) => c.invocations.includes(x.id)).forEach((x) => classFeatures.push({ name: `Invocation: ${x.name}`, source: "Eldritch Invocations", text: x.text }));
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel) {
    const boon = PACT_BOONS.find((b) => b.id === c.pactBoon);
    if (boon) classFeatures.push({ name: boon.name, source: "Pact Boon", text: boon.text });
  }
  if (CL.infusions && level >= 2)
    for (const x of INFUSIONS.filter((i) => i.level && level < i.level && c.infusions.includes(i.id)))
      warnings.push({ level: "error", tab: "class", section: classSection(k, "infusions"), text: `Infusions: ${x.name} needs artificer level ${x.level}.` });
  if (CL.infusions && level >= 2) INFUSIONS.filter((x) => c.infusions.includes(x.id)).forEach((x) => classFeatures.push({ name: `Infusion: ${x.name}`, source: "Infuse Item", text: x.text }));
  if (CL.sorcery && level >= metamagicLevel)
    metamagicList.filter((m) => c.metamagic.includes(m.id)).forEach((m) => classFeatures.push({ name: `Metamagic: ${m.name}`, source: m.cost, text: m.text }));
  return classFeatures;
}

/** Class features (one list per class), race traits, background and feats. */
export function features(x: Ctx, k: ClassView, feats: FeatEntry[], { deftExplorer: tashaRanger }: ClassPicks, spells: Spellcasting, more: ClassView[] = []) {
  const { c, R, species, lineage, bg } = x;
  const CL = k.def;
  const classFeatures = classFeatureList(x, k, tashaRanger, spells);
  // Multiclassing: each added class's own list. Extra Attack from two classes doesn't add up (PHB p164).
  const moreGroups = more.map((m) => {
    const part = spells.parts.find((p) => p.k === m)!;
    const list = classFeatureList(x, m, classPicks(x, m).deftExplorer, part);
    return { title: `${m.def.name} Features`, items: list };
  });
  let extraSeen = classFeatures.some((f) => f.name === "Extra Attack");
  for (const g of moreGroups)
    g.items = g.items.map((f) => {
      if (f.name !== "Extra Attack") return f;
      if (!extraSeen) {
        extraSeen = true;
        return f;
      }
      return { ...f, text: `${f.text} Extra Attack from two classes doesn't add up: only the better one counts.` };
    });
  const speciesFeatures: Feature[] = species.traits.filter((t) => !t.minLevel || t.minLevel <= x.level); // by character level
  if (lineage) speciesFeatures.push({ name: `${species.lineageLabel}: ${lineage.name}`, source: species.name, text: lineage.text });
  const otherFeatures: Feature[] = [];
  if (bg.custom) {
    const bf = BACKGROUND_FEATURES.find((x) => x.id === c.bgCustomFeature);
    otherFeatures.push(bf ? { name: bf.name, source: `Background (from ${bf.from})`, text: bf.text } : bg.feature!);
  } else if (bg.feature) otherFeatures.push(bg.feature);
  for (const f of feats) {
    const feat = featIn(R, f.id);
    let text = feat.text;
    if (f.id === "asi" && f.asiLevel) {
      const p = f.pick ?? asiPick(c, f.asiLevel, CL.recommended);
      text = p.mode === "+2" ? `+2 ${ABILITY_NAMES[p.a]}.` : `+1 ${ABILITY_NAMES[p.a]}, +1 ${ABILITY_NAMES[p.b]}.`;
    }
    else if (feat.plusOne) text = `+1 ${ABILITY_NAMES[feat.plusOne.includes(f.plusOne) ? f.plusOne : feat.plusOne[0]]}. ${text}`;
    if (f.id === "fightingInitiate") {
      const st = FIGHTING_STYLES.find((x) => x.id === f.choices.style);
      text = st ? `${st.name}: ${st.text}` : `${text} (choose a style)`;
    }
    otherFeatures.push({ name: feat.name, source: f.from, text });
  }
  const featureGroups: { title: string; items: Feature[] }[] = [
    { title: `${CL.name} Features`, items: classFeatures },
    ...moreGroups,
    { title: `${species.name.replace(" (2014 legacy)", "")} Traits`, items: speciesFeatures },
    { title: "Feats & Background", items: otherFeatures },
  ].filter((g) => g.items.length > 0);
  return { featureGroups, speciesFeatures };
}
