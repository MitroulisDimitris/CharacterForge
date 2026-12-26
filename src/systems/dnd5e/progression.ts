// Level-up / level-down for D&D 5e (2014 and 2024): what you gain, what you choose, what you lose.
// Driven by the class tables (data/classes.ts), so it works for any class the app supports.
import { profBonus, signed } from "./data/core";
import { asiLevels } from "./data2014/tables";
import { expertiseLimit, spellLimit } from "./data/classes";
import type { Gain, Progression, Unlock } from "../types";
import { asiChosen, asiKey, type Character } from "./character";
import { ARCANUM_LEVELS, arcanaAt, asiSection, masteryAt, secretsAt, signatureAt, type Derived } from "./derive";
import { growthAt, picksAt, textAt, type LevelFeature } from "./data/sorcerer";
import { RULES, classOf, inBooks } from "./rules";
import { MC_PROFICIENCIES, missingPrereq } from "./data2014/multiclass";
import { ABILITY_NAMES, type Ability } from "./data/core";
import { SLICE_KEYS, addLevelIn, asClass, classLevels, classOrderOf, classPatch, isMulticlass, mergeSlots, tidy } from "./multiclass";

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
const s = (n: number) => (n === 1 ? "" : "s");

/** Plain-words tips for players learning the class. */
const TIPS: Record<string, string> = {
  "Font of Magic": "Sorcery Points refill on a long rest. Spend them on Metamagic, or turn them into an extra spell slot when you run dry.",
  Metamagic: "Metamagic bends your spells. Quickened lets you cast a spell as a bonus action; Twinned hits two targets with a one-target spell.",
  "Innate Sorcery": "Turn it on at the start of a big fight: +1 to your spell save DC and Advantage on spell attacks for a minute.",
  "Sorcerous Restoration": "After a short rest you get some Sorcery Points back, so spending them before resting is never wasted.",
  "Magical Guidance": "Failed an important ability check? 1 Sorcery Point buys a reroll.",
  "Sorcerous Versatility": "At each Ability Score Improvement you can swap a Metamagic option or a cantrip you regret.",
  "Draconic Resilience": "You're tougher than a typical sorcerer: extra HP every level and natural armor when you wear none.",
};

/** What a subclass's powers gain at this class level: not what a new power at this level already says, nor the same growth twice. */
function subGrowth(features: LevelFeature[], fresh: LevelFeature[], cl: number): Gain[] {
  const said = fresh.map((f) => `${f.name} ${f.text}`).join(" ");
  const base = (n: string) => n.replace(/ \((damage|temporary HP)\)$/, "");
  const growing = features.filter((f) => growthAt(f, cl) && !said.includes(f.name));
  return growing
    .filter((f) => base(f.name) === f.name || !growing.some((x) => x.name === base(f.name)))
    // the Battle Master's dice have their own line; one that goes up at every level isn't news
    .filter((f) => f.name !== "Combat Superiority" && !(f.name === "Superiority Dice" && /Superiority/.test(said.replace(f.name, ""))) && !(growthAt(f, cl - 1) && growthAt(f, cl - 2)))
    .map((f) => ({ name: `${base(f.name)} improves`, text: textAt(f, cl) }));
}

const classCount = (d: Derived, kind: "Cantrip" | "Prepared") => d.spellRows.filter((r) => r.kind === kind && r.source === d.cls.name).length;
/** Multiclassing: the class that took character level `level`, and its view on the sheet derived at that level. */
function classAt(c: Character, d: Derived, level: number) {
  const multi = c.edition === "2014" && d.classes.length > 1;
  const id = multi ? classOrderOf({ ...c, level })[level - 1] : c.cls;
  const i = Math.max(0, d.classes.findIndex((k) => k.id === id));
  const view = d.classes[i];
  return { multi, id, view, cl: multi ? view.level : level, group: i };
}
/** The warnings that belong to one class's cards (an added class's sections start with its id). */
export function ownWarnings(dd: Derived, id: string, first: boolean) {
  if (dd.classes.length < 2) return dd.warnings;
  const added = dd.classes.filter((k) => !k.first).map((k) => `${k.id}-`);
  return dd.warnings.filter((w) => (first ? !added.some((p) => w.section?.startsWith(p)) : w.section?.startsWith(`${id}-`)));
}
/** Shared slots before and after a class gains a level (multiclassing). */
function slotsAround(d: Derived, id: string) {
  const parts = (shift: number) =>
    d.classes.map((k) => {
      const lv = k.id === id ? k.level - shift : k.level;
      const SP = k.casting.SP;
      return { id: k.id, level: lv, SP, third: !!SP && SP !== k.def.spell, slots: SP && lv >= SP.startLevel ? (SP.slots[lv] ?? []) : [] };
    });
  return { now: mergeSlots(parts(0)), before: mergeSlots(parts(1)) };
}
const slotText = (slots: number[]) => slots.map((n, i) => (n ? `${n}×${ORD[i + 1]}` : "")).filter(Boolean).join(" / ");

export const progression5e: Progression<Character, Derived> = {
  snapshot: (d) => [
    { label: "Hit Points", value: d.noClass ? "—" : d.hpMax },
    { label: "Armor Class", value: d.ac },
    { label: "Proficiency Bonus", value: signed(d.pb) },
    ...(d.caster
      ? [
          { label: "Spell Save DC", value: d.spellDc },
          { label: "Spell Attack", value: signed(d.spellAttack) },
        ]
      : []),
    ...(d.cls.sorcery ? [{ label: "Sorcery Points", value: d.sorceryPoints }] : []),
    ...(d.cls.spell ? [{ label: "Spell Slots", value: slotText(d.slots) || "—" }] : []),
    ...(d.cls.spell?.cantrips.some(Boolean) ? [{ label: "Cantrips", value: d.cantripLimit }] : []),
    ...(d.cls.spell ? [{ label: `Spells ${d.spellsKind.toLowerCase()}`, value: d.preparedLimit }] : []),
    ...(d.cls.sorcery ? [{ label: "Metamagic", value: d.metamagicLimit }] : []),
  ],

  gainsAt(c, d, level) {
    // Multiclassing: class features, slots and subclass at the level of the class that took this level (`cl`);
    // the proficiency bonus and cantrip damage at the character level.
    const { multi, view, cl, group } = classAt(c, d, level);
    const CL = multi ? view.def : classOf(RULES[c.edition], c.cls);
    const SP = CL.spell;
    const sub = multi ? (view.subclassActive ? view.subclass : undefined) : d.subclass;
    const groups = multi ? [d.featureGroups[group]] : d.featureGroups;
    const onSheet = (name: string) => groups.some((g) => g.items.some((i) => i.name === name));
    const gains: Gain[] = [];
    if (multi && cl === 1 && !view.first) {
      const p = MC_PROFICIENCIES[CL.id];
      const what = [...p.armor.map((a) => (a === "shield" ? "shields" : `${a} armor`)), ...(p.simple ? ["simple weapons"] : []), ...(p.martial ? ["martial weapons"] : []), ...(p.weapons ?? []), ...(p.tools ?? []), ...(p.instrument ? ["one musical instrument"] : []), ...(p.skills ? [`${p.skills.count} skill${p.skills.count > 1 ? "s" : ""}${p.skills.from === "class" ? ` from the ${CL.name.toLowerCase()} list` : ""}`] : [])];
      gains.push({ name: `A new class: ${CL.name}`, text: `${what.length ? `You gain proficiency with ${what.join(", ")}.` : "No new proficiencies."} No new saving throws: those come only from your first class.`, tip: `Your ${CL.name.toLowerCase()} features follow your ${CL.name.toLowerCase()} level, not your character level.` });
    }
    CL.features
      .filter((f) => f.level === cl && !["Sorcerer Subclass", "Sorcerous Origin", "Ability Score Improvement", "Metamagic", CL.subclassLabel].includes(f.name))
      // Optional (book-tagged) features only if the derived sheet included them (book allowed).
      // only what's on this character's sheet: allowed Tasha's options, and nothing they replaced
      .filter((f) => onSheet(f.name))
      .forEach((f) => gains.push({ name: f.name + (f.book ? " (Tasha's optional)" : ""), text: textAt(f, cl), tip: TIPS[f.name] }));
    if (multi) {
      const { now, before } = slotsAround(d, view.id);
      if (now.slots.length > before.slots.length)
        gains.push({ name: `${ORD[now.slots.length]}-level spell slots`, text: `You now have ${slotText(now.slots)} spell slots.`, tip: "The spells you know still follow each class's own level; a higher slot can power a lower spell." });
      else if (now.slots.join() !== before.slots.join()) gains.push({ name: "More spell slots", text: `Your slots go from ${slotText(before.slots)} to ${slotText(now.slots)}.` });
      if (now.pactSlots && (now.pactSlots ?? []).join() !== (before.pactSlots ?? []).join()) gains.push({ name: "Pact Magic slots", text: `Your pact slots: ${slotText(now.pactSlots)} (they come back on a short rest).` });
    } else if (SP && level >= SP.startLevel) {
      const now = SP.slots[level];
      const before = level - 1 >= SP.startLevel ? SP.slots[level - 1] : [];
      if (now.length > before.length)
        gains.push({ name: `${ORD[now.length]}-level spell slots`, text: `You now have ${slotText(now)} spell slots.`, tip: `You can now pick ${ORD[now.length]}-level spells.` });
      else if (now.join() !== before.join()) gains.push({ name: "More spell slots", text: `Your slots go from ${slotText(before)} to ${slotText(now)}.` });
    }
    if (CL.sorcery && CL.sorcery.points[cl] > CL.sorcery.points[cl - 1] && cl > 2) gains.push({ name: "More Sorcery Points", text: `You now have ${CL.sorcery.points[cl]} Sorcery Points.` });
    // Features that scale (rages, Sneak Attack, Martial Arts die, Ki, Bardic Inspiration…).
    CL.features
      .filter((f) => growthAt(f, cl) && (f.dyn || !CL.features.some((x) => x.level === cl && x.text.includes(f.name))))
      // only features on this character's sheet (not a Tasha's option it didn't take)
      .filter((f) => onSheet(f.name))
      .forEach((f) => gains.push({ name: `${f.name} improves`, text: growthAt(f, cl) }));
    if (profBonus(level) > profBonus(level - 1))
      gains.push({ name: `Proficiency bonus +${profBonus(level)}`, text: `Your proficiency bonus rises from +${profBonus(level - 1)} to +${profBonus(level)}.`, tip: "Attacks, spell DC, proficient skills and saves all go up by 1." });
    const dice = { 5: ["two", 2], 11: ["three", 3], 17: ["four", 4] }[level];
    if (dice) {
      if (multi ? d.classes.some((k) => k.casting.cantripLimit > 0) : SP?.cantrips.some(Boolean)) gains.push({ name: "Stronger cantrips", text: `Damage cantrips now roll ${dice[0]} dice (e.g. Fire Bolt ${dice[1]}d10).`, tip: "Cantrips scale with your character level, not your spell slots." });
    }
    if (cl >= CL.subclassLevel && sub) {
      const fresh = sub.features.filter((f) => f.level === cl && cl !== CL.subclassLevel);
      fresh.forEach((f) => gains.push({ name: f.name, text: textAt(f, cl), tip: TIPS[f.name] }));
      gains.push(...subGrowth(sub.features, fresh, cl));
      const spells = sub.spells.filter((g) => g.minLevel === cl && cl !== CL.subclassLevel && !g.note).map((g) => g.spell);
      if (spells.length) gains.push({ name: `${sub.name}: new spells`, text: `You always have ${spells.join(" and ")} ${c.edition === "2014" && SP?.label === "Known" ? "known" : "prepared"}; they don't count against your limit.` });
    }
    d.species.traits.filter((t) => t.minLevel === level).forEach((t) => gains.push({ name: t.name, text: t.text }));
    const speciesSpells = [...(d.species.spells ?? []), ...(d.lineage?.spells ?? [])].filter((g) => g.minLevel === level && level > 1);
    if (speciesSpells.length) gains.push({ name: `${d.lineage?.name ?? d.species.name} magic`, text: `You can now cast ${speciesSpells.map((g) => g.spell).join(" and ")} (${speciesSpells[0].note ?? "innate"}).` });
    return gains;
  },

  unlocksAt(c, d, level) {
    // Multiclassing: each choice comes from the class that took this level, at its class level (`cl`); an added
    // class's choices point at its own cards (`at`) and are done when its own warnings are gone (`own`).
    const { multi, id, view, cl, group } = classAt(c, d, level);
    const CL = multi ? view.def : classOf(RULES[c.edition], c.cls);
    const first = view.first;
    const sub = multi ? (view.subclassActive ? view.subclass : undefined) : d.subclassActive ? d.subclass : undefined;
    const SP = CL.spell ?? sub?.spell;
    const own = (dd: Derived) => (multi ? ownWarnings(dd, id, first) : dd.warnings);
    const sec = (x: string) => (multi && !first ? `${id}-${x}` : undefined);
    const at = (x: string) => (sec(x) ? { section: sec(x) } : {});
    const groups = multi ? [d.featureGroups[group]] : d.featureGroups;
    const onSheet = (name: string) => groups.some((g) => g.items.some((i) => i.name === name));
    const viewIn = (dd: Derived) => dd.classes.find((k) => k.id === id);
    const out: Unlock<Derived>[] = [];
    // A new class's first level: the skill (and instrument) its multiclass proficiencies let you choose.
    if (multi && cl === 1 && !first) {
      const p = MC_PROFICIENCIES[CL.id];
      if (p.skills)
        out.push({ id: `${level}:mcskills`, level, title: `Choose ${p.skills.count} ${CL.name} skill${s(p.skills.count)}`, detail: p.skills.from === "any" ? "A new class gives one skill of your choice." : `A new class gives one skill from the ${CL.name.toLowerCase()} list.`, tab: "class", section: `${id}-class-skills`, isDone: (dd) => own(dd).every((w) => w.section !== `${id}-class-skills`) });
      if (p.instrument)
        out.push({ id: `${level}:mctools`, level, title: "Choose a musical instrument", detail: "You're proficient with one musical instrument of your choice.", tab: "class", section: `${id}-tools`, isDone: (dd) => own(dd).every((w) => w.section !== `${id}-tools`) });
    }
    if (cl === CL.subclassLevel)
      out.push({
        id: `${level}:subclass`,
        level,
        title: c.edition === "2014" ? `Choose your ${CL.subclassLabel}` : "Choose your Sorcerer subclass",
        detail: "Your specialty within the class. It gives you features now and at later levels, and sometimes extra spells.",
        tab: "class",
        ...at("subclass"),
        isDone: (dd) => (multi ? !!viewIn(dd)?.subclassActive : dd.subclassActive) && !own(dd).some((w) => w.text === `Choose your ${CL.subclassLabel}.`),
      });
    if (SP && cl >= SP.startLevel) {
      const nc = SP.cantrips[cl] - (SP.cantrips[cl - 1] ?? 0);
      const its = multi ? `${CL.name.toLowerCase()} ` : "";
      // the class's own cantrips and spells (an added class's rows carry its id)
      const count = (dd: Derived, kind: "Cantrip" | "Prepared") => (multi ? dd.spellRows.filter((r) => r.kind === kind && (first ? !r.cls && r.source === CL.name : r.cls === id)).length : classCount(dd, kind));
      if (nc > 0)
        out.push({ id: `${level}:cantrips`, level, title: `Learn ${nc} new ${its}cantrip${s(nc)}`, detail: "Cantrips are spells you can cast at will, as often as you like, without using slots.", tab: "spells", ...at("cantrips"), isDone: (dd) => count(dd, "Cantrip") >= (multi ? (viewIn(dd)?.casting.cantripLimit ?? 0) : dd.cantripLimit) });
      const abilityMod = d.mods[SP.ability];
      const ns = spellLimit(SP, cl, abilityMod) - spellLimit(SP, cl - 1, abilityMod);
      const newSlot = SP.slots[cl].length > (SP.slots[cl - 1] ?? []).length ? ` You can now choose ${ORD[SP.slots[cl].length]}-level ${its}spells.` : "";
      if (ns > 0)
        out.push({
          id: `${level}:spells`,
          level,
          title: SP.label === "Prepared" ? `Prepare ${ns} more ${its}spell${s(ns)}` : `Learn ${ns} new ${its}spell${s(ns)}`,
          detail: (SP.label === "Prepared" ? "Add spells to the list you can cast with your slots." : `Add spells to the ones you know; ${CL.name.toLowerCase()}s can't swap them freely, so pick ones you'll use.`) + newSlot,
          tab: "spells",
          ...at("spells-1"),
          isDone: (dd) => count(dd, "Prepared") >= (multi ? (viewIn(dd)?.casting.preparedLimit ?? 0) : dd.preparedLimit),
        });
    }
    // "level > 1": not at creation (the creation steps ask for these); a new class asks at its 1st level
    if (SP?.spellbook && level > 1)
      out.push(
        cl === 1
          ? { id: `${level}:spellbook`, level, title: `Write ${SP.spellbook[1]} spells into your spellbook`, detail: "A new wizard starts with a spellbook of 1st-level wizard spells.", tab: "spells", ...at("spells-1"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Spellbook:")) }
          : { id: `${level}:spellbook`, level, title: "Copy 2 spells into your spellbook", detail: "Each wizard level adds two wizard spells of a level you can cast to your spellbook for free.", tab: "spells", ...at("spells-1"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Spellbook:")) },
      );
    if (CL.fightingStyle?.level === cl && level > 1)
      out.push({ id: `${level}:style`, level, title: "Choose a Fighting Style", detail: "A combat specialty: Defense (+1 AC in armor), Dueling (+2 damage one-handed), Great Weapon Fighting and more.", tab: "class", ...at("fighting-style"), isDone: (dd) => own(dd).every((w) => w.text !== "Choose a Fighting Style.") });
    const newExpertise = expertiseLimit(CL, cl) - expertiseLimit(CL, cl - 1);
    if (newExpertise > 0 && level > 1)
      out.push({ id: `${level}:expertise`, level, title: `Choose ${newExpertise} ${CL.expertise?.level === cl ? "skills" : "more skills"} for Expertise`, detail: "Your Proficiency Bonus doubles for them: pick the skills you use most.", tab: "class", ...at("expertise"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Expertise:")) });
    if (CL.invocations && CL.invocations[cl] > (CL.invocations[cl - 1] ?? 0)) {
      const n = CL.invocations[cl] - (CL.invocations[cl - 1] ?? 0);
      out.push({ id: `${level}:invocations`, level, title: `Choose ${n} Eldritch Invocation${s(n)}`, detail: "Invocations are permanent magical tricks. Agonizing Blast (CHA to Eldritch Blast damage) is the classic first pick.", tab: "class", ...at("invocations"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Eldritch Invocations:")) });
    }
    const subId = multi ? (sub?.id ?? "") : c.subclass;
    const secrets = (l: number) => { const x = secretsAt(c.edition === "2014" ? CL.id : "", subId, l); return x.fromClass + x.fromLore; };
    if (secrets(cl) > secrets(cl - 1)) {
      const n = secrets(cl) - secrets(cl - 1);
      out.push({ id: `${level}:secrets`, level, title: `Magical Secrets: learn ${n} spells from any class`, detail: "Any class's spell list, of a level you can cast, or a cantrip. They count as bard spells for you.", tab: "class", ...at("secrets"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Magical Secrets:")) });
    }
    const rules = c.edition === "2014" ? CL.id : "";
    if (arcanaAt(rules, cl) > arcanaAt(rules, cl - 1)) {
      const nth = ORD[6 + ARCANUM_LEVELS.indexOf(cl)];
      out.push({ id: `${level}:arcanum`, level, title: `Mystic Arcanum: choose ${nth === "8th" ? "an" : "a"} ${nth}-level spell`, detail: "A warlock spell you can cast once per long rest without a slot.", tab: "class", ...at("arcanum"), isDone: (dd) => own(dd).every((w) => !w.text.includes(`Mystic Arcanum: choose ${nth === "8th" ? "an" : "a"} ${nth}`)) });
    }
    if (masteryAt(rules, cl) && !masteryAt(rules, cl - 1))
      out.push({ id: `${level}:mastery`, level, title: "Spell Mastery: choose two spells", detail: "A 1st-level and a 2nd-level spell from your spellbook that you can cast without a slot, as often as you like. Shield and Misty Step are strong picks.", tab: "class", ...at("spell-mastery"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Spell Mastery: choose")) });
    if (signatureAt(rules, cl) && !signatureAt(rules, cl - 1))
      out.push({ id: `${level}:signature`, level, title: "Signature Spells: choose two spells", detail: "Two 3rd-level spells from your spellbook: always prepared, and each can be cast once per short rest without a slot.", tab: "class", ...at("signature-spells"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Signature Spells: choose")) });
    if (CL.pactBoonLevel === cl)
      out.push({ id: `${level}:pact`, level, title: "Choose your Pact Boon", detail: "Chain (a clever familiar), Blade (a summoned weapon), Tome (three extra cantrips) or Talisman (a lucky amulet).", tab: "class", ...at("pact-boon"), isDone: (dd) => own(dd).every((w) => w.text !== "Choose your Pact Boon.") });
    if (CL.infusions && CL.infusions[cl] > (CL.infusions[cl - 1] ?? 0))
      out.push({ id: `${level}:infusions`, level, title: `Learn ${CL.infusions[cl] - (CL.infusions[cl - 1] ?? 0)} infusions`, detail: "Infusions turn ordinary items into magic ones after a Long Rest. Enhanced Defense and Enhanced Weapon are simple, strong picks.", tab: "class", ...at("infusions"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Infusions:")) });
    const picks = sub?.picks;
    // separate choices, one per level (the Hunter's techniques, the Totem Warrior's gifts)
    const step = picks?.groups?.find((g) => g.level === cl);
    if (step)
      out.push({ id: `${level}:picks`, level, title: `Choose your ${step.label}`, detail: `One of the options your ${sub!.name} offers at this level.`, tab: "class", ...at("subclass"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith(`${step.label}:`)) });
    else if (picks && !picks.groups && picksAt(picks, cl) > picksAt(picks, cl - 1))
      out.push({ id: `${level}:picks`, level, title: `Choose ${picks.label.toLowerCase()}`, detail: `Your ${sub!.name} lets you pick ${picksAt(picks, cl)} ${picks.label.toLowerCase()}.`, tab: "class", ...at("subclass"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith(`${picks.label}:`)) });
    if (CL.sorcery) {
      const nm = CL.sorcery.metamagicKnown[cl] - (CL.sorcery.metamagicKnown[cl - 1] ?? 0);
      if (nm > 0)
        out.push({ id: `${level}:metamagic`, level, title: `Choose ${nm} Metamagic option${s(nm)}`, detail: TIPS.Metamagic, tab: "class", ...at("metamagic"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Metamagic:")) });
    }
    if ((c.edition === "2014" ? asiLevels(CL.id) : [4]).includes(cl))
      out.push({
        id: `${level}:asi`,
        level,
        title: multi ? `${CL.name} ${cl}: Ability Score Improvement or a feat` : "Ability Score Improvement or a feat",
        section: asiSection(cl, multi && !first ? id : undefined),
        detail: `Raise one ability by 2 (or two by 1), or take a feat instead. Most ${CL.name.toLowerCase()}s raise ${CL.primary.split(",")[0]} first.`,
        tab: "abilities",
        // saves from before `asiOpen` (or level-ups before it was tracked): the player marks it done, as before
        isDone: (dd) => !!dd.asiOpen && level > dd.asiFrom && !dd.asiOpen.includes(asiKey(CL.id, cl)),
        // "Done" on this step keeps the pick shown on the card
        onDone: (ch: Character) => asiChosen(asClass(ch, CL.id), cl),
      });
    // Tasha's versatility options: at each Ability Score Improvement level, an optional swap (only when the sheet has it).
    if (c.edition === "2014" && asiLevels(CL.id).includes(cl)) {
      const v = CL.features.find((f) => /Versatility$/.test(f.name) && f.book === "TCE" && onSheet(f.name));
      // where the swap is made: the cantrips (Cleric, Druid), else the class choice it changes
      const where: Record<string, [string, string]> = { cleric: ["spells", "cantrips"], druid: ["spells", "cantrips"], bard: ["class", "expertise"], sorcerer: ["class", "metamagic"], warlock: ["class", "pact-boon"] };
      const [tab, section] = where[CL.id] ?? ["class", "fighting-style"];
      if (v) out.push({ id: `${level}:versatility`, level, title: `Optional: ${v.name}`, detail: v.text, tab, section: sec(section) ?? section, optional: true });
    }
    // A new ranger's 1st-level choices (favored enemy and terrain, or Tasha's options)
    if (multi && !first && CL.id === "ranger" && cl === 1)
      out.push({ id: `${level}:ranger1`, level, title: "Make your ranger choices", detail: "Pick them in the Ranger card on the Class tab.", tab: "class", section: `${id}-ranger`, isDone: (dd) => own(dd).every((w) => w.section !== `${id}-ranger`) });
    // PHB ranger: another favored enemy and terrain at 6th, a third terrain at 10th, a third enemy at 14th (not with Tasha's Deft Explorer / Favored Foe)
    if (c.edition === "2014" && CL.id === "ranger" && (((cl === 6 || cl === 10) && onSheet("Natural Explorer")) || (cl === 14 && onSheet("Favored Enemy"))))
      out.push({ id: `${level}:ranger`, level, title: cl === 6 ? "Choose another favored enemy and terrain" : cl === 10 ? "Choose a third favored terrain" : "Choose a third favored enemy", detail: "Pick them in the Ranger card on the Class tab.", tab: "class", ...at("ranger"), isDone: (dd) => own(dd).every((w) => !/favored (enemy|terrain) \((6th|10th|14th) level\)/.test(w.text)) });
    if (c.edition === "2014" && CL.id === "fighter" && subId === "champion" && cl === 10)
      out.push({ id: `${level}:style2`, level, title: "Choose an Additional Fighting Style", detail: "A second Fighting Style for your Champion.", tab: "class", ...at("fighting-style-2"), isDone: (dd) => own(dd).every((w) => !w.text.startsWith("Additional Fighting Style")) });
    if (level > 1)
      out.push({
        id: `${level}:hp`,
        level,
        title: "Roll your hit die",
        detail: `You gain the average (${CL.hitDie / 2 + 1}) plus your Constitution modifier. If you'd rather leave it to the dice, roll a d${CL.hitDie} and enter it instead.`,
        tab: "class",
        section: "hit-points",
        optional: true,
        whenRolling: `Roll a d${CL.hitDie} for this level; your Constitution modifier is added. For the average (${CL.hitDie / 2 + 1}), press Done without rolling.`,
        isDone: (dd) => !!dd.hpRolled[level - 2],
      });
    // Known-spell casters (and the 2024 Sorcerer) may swap a spell when they level up.
    if (level > 1 && cl > 1 && SP && cl >= SP.startLevel && (SP.label === "Known" || c.edition === "2024"))
      out.push({ id: `${level}:swap`, level, title: "Optional: swap a spell", detail: `When you gain a level you may replace one cantrip and one spell with others from the ${CL.name.toLowerCase()} list.`, tab: "spells", ...at("your-spells"), optional: true });
    return out;
  },

  demote(c, level) {
    if (c.edition !== "2014" || !isMulticlass(c)) return demoteOne(c, level);
    // Multiclassing: take the levels off from the last one, each from the class that took it; a class left with no
    // levels goes away with its choices (PHB p163: level down = the reverse of the level up).
    let cur = c;
    const removed: string[] = [];
    for (let l = c.level; l > level; l--) {
      const order = classOrderOf(cur);
      const id = order[l - 1];
      const view = asClass(cur, id);
      let next: Character = { ...cur, level: l - 1, classOrder: order.slice(0, l - 1) };
      if (view.level <= 1) removed.push(`${classOf(RULES["2014"], id).name} (the class, and its choices)`);
      else {
        const r = demoteOne(view, view.level - 1);
        removed.push(...r.removed);
        const patch = Object.fromEntries(SLICE_KEYS.map((k) => [k, r.c[k]])) as Partial<Character>;
        next = { ...next, ...classPatch(next, id, patch) };
      }
      cur = tidy(next);
    }
    return { c: cur, removed };
  },

  classChoices(c, d, books, allowNew) {
    if (c.edition !== "2014") return null;
    const R = RULES["2014"];
    const name = (a: Ability) => ABILITY_NAMES[a];
    const needs = (ids: string[]) => {
      const low = [...new Set(ids.flatMap((id) => missingPrereq(id, d.scores)))];
      if (!low.length) return undefined;
      // Fighter: Strength or Dexterity
      const either = ids.some((id) => id === "fighter") && low.includes("STR") && low.includes("DEX");
      const rest = low.filter((a) => !(either && (a === "STR" || a === "DEX")));
      return `Needs ${[...(either ? ["Strength or Dexterity 13"] : []), ...rest.map((a) => `${name(a)} 13`)].join(" and ")}`;
    };
    const order = classOrderOf(c);
    const last = order[order.length - 1] ?? c.cls;
    const now = classLevels(c);
    const out = now.map((x) => ({ id: x.id, name: classOf(R, x.id).name, level: x.level, isDefault: x.id === last }));
    if (!allowNew) return out;
    // PHB p163: a new class needs 13 in its own ability scores and in those of every class you already have
    const mine = now.map((x) => x.id);
    for (const cl of R.classes)
      if (!mine.includes(cl.id) && inBooks(books, cl.book)) out.push({ id: cl.id, name: cl.name, level: 0, isDefault: false, ...(needs([cl.id, ...mine]) ? { blocked: needs([cl.id, ...mine]) } : {}) });
    return out;
  },

  keepChoices(c, level) {
    // the levels taken off leave the class order too (a class with none left goes away)
    return c.edition === "2014" ? tidy({ ...c, level }) : { ...c, level };
  },

  promote(c, level, choice) {
    let cur: Character = { ...c, level };
    if (c.edition === "2014" && choice) {
      cur = c;
      while (cur.level < level) cur = addLevelIn(cur, choice, classOf(RULES["2014"], choice).recommended);
    }
    return withOpenAsis(c, cur);
  },
};

/** The Ability Score Improvements reached between two versions of a character are open until chosen (`asiOpen`). */
function withOpenAsis(before: Character, after: Character): Character {
  const was = (id: string) => classLevels(before).find((x) => x.id === id)?.level ?? (before.cls === id && !before.classOrder ? before.level : 0);
  const fresh: string[] = [];
  for (const { id, level } of classLevels(after))
    for (const al of after.edition === "2014" ? asiLevels(id) : [4]) if (al <= level && al > was(id)) fresh.push(asiKey(id, al));
  if (!fresh.length && after.asiOpen) return after;
  // 4th level's own fields start as +2 Charisma: offer the class's main ability instead, unless something was picked before
  const untouched = after.level4Feat === "asi" && after.level4AsiMode === "+2" && after.level4A === "CHA" && after.level4B === "CON";
  if (untouched && fresh.includes(asiKey(after.cls, 4))) {
    const [a, b] = classOf(RULES[after.edition], after.cls).recommended;
    after = { ...after, level4A: a, level4B: b, level4PlusOne: a };
  }
  // the first level-up that tracks them: ASIs reached before stay as they were (their to-dos are marked done by hand)
  const since = after.asiOpen ? {} : { asiFrom: before.level };
  return { ...after, ...since, asiOpen: [...new Set([...(after.asiOpen ?? []), ...fresh])] };
}

/** One class's choices that no longer fit when it goes down to `level` (its class level). */
function demoteOne(c: Character, level: number): { c: Character; removed: string[] } {
  const R = RULES[c.edition];
  const CL = classOf(R, c.cls);
  const SP = CL.spell;
  const removed: string[] = [];
  const maxSpellLevel = SP && level >= SP.startLevel ? SP.slots[level].length : 0;
  let prepared = c.prepared.filter((n) => {
    const sp = R.getSpell(n);
    if (sp && sp.level > maxSpellLevel) {
      removed.push(`${n} (${ORD[sp.level]}-level spell)`);
      return false;
    }
    return true;
  });
  const limit = SP?.table ? SP.table[level] : prepared.length;
  if (prepared.length > limit) {
    prepared.slice(limit).forEach((n) => removed.push(`${n} (over the ${(SP?.label ?? "known").toLowerCase()} limit)`));
    prepared = prepared.slice(0, limit);
  }
  const cantripMax = SP ? SP.cantrips[level] : 0;
  const cantrips = c.cantrips.slice(0, cantripMax);
  c.cantrips.slice(cantripMax).forEach((n) => removed.push(`${n} (cantrip over the limit)`));
  const mmMax = CL.sorcery ? CL.sorcery.metamagicKnown[level] : 0;
  const metamagic = c.metamagic.slice(0, mmMax);
  c.metamagic.slice(mmMax).forEach((m) => removed.push(`Metamagic: ${CL.sorcery?.metamagic.find((x) => x.id === m)?.name ?? m}`));
  const extra: Partial<Character> = {};
  if (CL.invocations) {
    const max = CL.invocations[level] ?? 0;
    c.invocations.slice(max).forEach((x) => removed.push(`Invocation: ${x}`));
    extra.invocations = c.invocations.slice(0, max);
  }
  if (CL.pactBoonLevel && level < CL.pactBoonLevel && c.pactBoon) {
    removed.push("Pact Boon");
    extra.pactBoon = "";
    extra.tomeCantrips = [];
  }
  if (CL.fightingStyle && level < CL.fightingStyle.level && c.fightingStyle) {
    removed.push("Fighting Style");
    extra.fightingStyle = "";
  }
  if (CL.expertise && level >= CL.expertise.level && c.expertise.length > expertiseLimit(CL, level)) {
    removed.push(`Expertise: ${c.expertise.slice(expertiseLimit(CL, level)).join(", ")}`);
    extra.expertise = c.expertise.slice(0, expertiseLimit(CL, level));
  }
  if (CL.expertise && level < CL.expertise.level && c.expertise.length) {
    removed.push("Expertise");
    extra.expertise = [];
  }
  {
    const x = secretsAt(c.edition === "2014" ? CL.id : "", c.subclass, level);
    const max = x.fromClass + x.fromLore;
    if ((c.secrets ?? []).length > max) {
      c.secrets.slice(max).forEach((n) => removed.push(`${n} (Magical Secrets)`));
      extra.secrets = c.secrets.slice(0, max);
    }
  }
  if (CL.infusions) {
    const max = CL.infusions[level] ?? 0;
    if (c.infusions.length > max) removed.push(`${c.infusions.length - max} infusion(s)`);
    extra.infusions = c.infusions.slice(0, max);
  }
  const rules = c.edition === "2014" ? CL.id : "";
  // Mystic Arcanum, Spell Mastery, Signature Spells: gone below their level
  const trim = (key: "arcanum" | "spellMastery" | "signatureSpells", max: number, what: string) => {
    const gone = (c[key] ?? []).slice(max).filter(Boolean);
    if (!gone.length) return;
    gone.forEach((n) => removed.push(`${n} (${what})`));
    extra[key] = c[key].slice(0, max);
  };
  trim("arcanum", arcanaAt(rules, level), "Mystic Arcanum");
  trim("spellMastery", masteryAt(rules, level) ? 2 : 0, "Spell Mastery");
  trim("signatureSpells", signatureAt(rules, level) ? 2 : 0, "Signature Spells");
  const subPicks = CL.subclasses.find((x) => x.id === c.subclass)?.picks;
  if (subPicks && level >= CL.subclassLevel) {
    const option = (id: string) => subPicks.options.find((o) => o.id === id);
    const groupLevel = (g?: string) => subPicks.groups?.find((x) => x.id === g)?.level ?? 0;
    const fits = c.subclassPicks.filter((id) => Math.max(option(id)?.level ?? 0, groupLevel(option(id)?.group)) <= level).slice(0, picksAt(subPicks, level));
    if (fits.length < c.subclassPicks.length) {
      c.subclassPicks.filter((id) => !fits.includes(id)).forEach((id) => removed.push(`${option(id)?.name ?? id} (${subPicks.label})`));
      extra.subclassPicks = fits;
    }
  }
  if (level < CL.subclassLevel && c.subclassPicks.length) {
    removed.push("Subclass picks");
    extra.subclassPicks = [];
  }
  if (SP?.spellbook) {
    const book = c.spellbook.filter((n) => (R.getSpell(n)?.level ?? 1) <= maxSpellLevel).slice(0, SP.spellbook[level]);
    c.spellbook.filter((n) => !book.includes(n)).forEach((n) => removed.push(`${n} (spellbook)`));
    extra.spellbook = book;
    prepared = prepared.filter((n) => book.includes(n));
  }
  return { c: { ...c, ...extra, level, prepared, cantrips, metamagic }, removed };
}
