// Part of deriveCharacter (derive.ts): spellcasting: DC and attack, slots and limits, every spell the character has, and the spell checks.
import { ABILITY_NAMES, signed, type Ability, type AbilityScores } from "../data/core";
import type { Spell } from "../data/spells";
import { spellLimit } from "../data/classes";
import { featIn, inBooks, onClassList } from "../rules";
import { BOOK_NAMES, ORD, type ClassPicks, type ClassView, type Ctx } from "./context";
import { MI_ABILITY, secretsAt, type Breakdown, type BreakdownLine, type FeatEntry, type SpellRow } from "./types";
import type { Items } from "./items";

/** Slots, limits and lists come from the class level; with multiclassing, each class gets its own part and the
 *  slots come from the Multiclass Spellcaster table. */
export function spellcasting(x: Ctx, k: ClassView, feats: FeatEntry[], { style }: ClassPicks, mods: AbilityScores, { activeItems }: Items) {
  const { c, R, books, is2014, pb, species, lineage, bg, warnings, bookWarn } = x;
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const level = k.level;
  // Class spellcasting, or a third-caster subclass's (Eldritch Knight, Arcane Trickster).
  const SP = CL.spell ?? (subclassActive ? subclass!.spell : undefined);
  const castAbility: Ability = SP?.ability ?? "CHA";
  const spellDc = 8 + pb + mods[castAbility] + activeItems.reduce((s, x) => s + (x.e.spellDc ?? 0), 0);
  const spellAttack = pb + mods[castAbility] + activeItems.reduce((s, x) => s + (x.e.spellAttack ?? 0), 0);
  // Who gives the spellcasting: the class, or a third-caster subclass.
  const casterName = SP && SP !== CL.spell && subclassActive ? subclass!.name : CL.name;
  const castParts = (withBase: boolean, key: "spellDc" | "spellAttack"): BreakdownLine[] => [
    ...(withBase ? [{ label: "Base", value: 8 }] : []),
    { label: "Proficiency bonus", value: pb },
    { label: `${ABILITY_NAMES[castAbility]} modifier`, note: "Your spellcasting ability", value: mods[castAbility] },
    ...activeItems.filter((x) => x.e[key]).map((x) => ({ label: x.name, value: x.e[key]! })),
  ];
  const spellDcBd: Breakdown = { title: "Spell save DC", lines: castParts(true, "spellDc"), total: String(spellDc), notes: [] };
  const spellAttackBd: Breakdown = { title: "Spell attack bonus", signed: true, lines: castParts(false, "spellAttack"), total: signed(spellAttack), notes: [] };
  const slots = SP && level >= SP.startLevel ? SP.slots[level] : [];
  const maxSpellLevel = slots.length;
  const cantripLimit = SP ? (SP.cantrips[level] ?? 0) : 0;
  // Magical Secrets (bard 10th) are two of the Spells Known: the rest is the bard list.
  const secrets = secretsAt(is2014 ? CL.id : "", subclassActive ? subclass!.id : "", level);
  const secretsLimit = secrets.fromClass + secrets.fromLore;
  const preparedLimit = SP ? spellLimit(SP, level, mods[castAbility]) - secrets.fromClass : 0;
  const spellbookLimit = SP?.spellbook ? SP.spellbook[level] : 0;
  const tableLine = (what: string, n: number): BreakdownLine => ({ label: `${casterName} level ${level}`, note: what, value: n });
  const cantripsBd: Breakdown = { title: "Cantrips known", lines: SP ? [tableLine("Cantrips known at this level", cantripLimit)] : [], total: String(cantripLimit), notes: [] };
  const preparedLines: BreakdownLine[] = [];
  if (SP && level >= SP.startLevel) {
    if (SP.table) preparedLines.push(tableLine(`${SP.label === "Prepared" ? "Spells you can prepare" : "Spells known"} at this level`, SP.table[level] ?? 0));
    else {
      const lv = SP.formula === "half" ? Math.floor(level / 2) : level;
      preparedLines.push({ label: `${ABILITY_NAMES[castAbility]} modifier`, value: mods[castAbility] });
      preparedLines.push({ label: SP.formula === "half" ? `Half your ${casterName} level` : `Your ${casterName} level`, note: SP.formula === "half" ? `${level} ÷ 2, rounded down` : undefined, value: lv });
      if (mods[castAbility] + lv < 1) preparedLines.push({ label: "At least 1 spell", value: 1 - (mods[castAbility] + lv) });
    }
    if (secrets.fromClass) preparedLines.push({ label: "Magical Secrets", note: "Two of your spells known come from any class", value: -secrets.fromClass });
  }
  const preparedBd: Breakdown = { title: SP?.label === "Prepared" ? "Spells you can prepare" : "Spells known", lines: preparedLines, total: String(preparedLimit), notes: [] };
  const spellbookBd: Breakdown = { title: "Spellbook", lines: SP?.spellbook ? [tableLine("Spells in your spellbook at this level", spellbookLimit)] : [], total: String(spellbookLimit), notes: [] };
  const sorceryPoints = CL.sorcery?.points[level] ?? 0;
  const metamagicLimit = CL.sorcery?.metamagicKnown[level] ?? 0;
  const metamagicLevel = CL.sorcery?.metamagicLevel ?? 99;
  const metamagicList = CL.sorcery?.metamagic ?? [];
  // Spells a subclass adds to this character's class list (warlock patrons).
  const expandedSpells = subclassActive
    ? [...(subclass!.expanded ?? []), ...(subOption?.expanded ?? [])].map(([n]) => n)
    : [];
  const onList = (s: Spell) => (SP ? onClassList(s, SP.list, books, expandedSpells) : false);

  const casterRow = (name: string, source: string, kind: SpellRow["kind"], ability: Ability, note?: string): SpellRow => {
    const spell = R.getSpell(name);
    return { spell, name, level: spell?.level ?? (kind === "Cantrip" || note === "Cantrip" ? 0 : 1), source, kind, ability, saveDc: 8 + pb + mods[ability], attackBonus: pb + mods[ability], note };
  };

  const spellRows: SpellRow[] = [];
  c.cantrips.forEach((n) => spellRows.push(casterRow(n, CL.name, "Cantrip", castAbility)));
  c.prepared.forEach((n) => spellRows.push(casterRow(n, CL.name, "Prepared", castAbility)));
  (c.secrets ?? []).slice(0, secretsLimit).forEach((n) => spellRows.push(casterRow(n, "Magical Secrets", "Always", castAbility)));
  if (subclassActive) {
    const always = is2014 && SP?.label === "Known" ? "known" : "always prepared";
    subclass!.spells
      .filter((g) => level >= g.minLevel)
      .forEach((g) => spellRows.push(casterRow(g.spell, `${g.source} (${always})`, R.getSpell(g.spell)?.level === 0 ? "Cantrip" : "Always", castAbility, g.note)));
    if (subOption?.spell) spellRows.push(casterRow(subOption.spell, `${subclass!.optionLabel}: ${subOption.name} (${always})`, "Always", castAbility));
    subOption?.spells?.filter((g) => level >= g.minLevel).forEach((g) => spellRows.push(casterRow(g.spell, `${g.source} (${always})`, "Always", castAbility, g.note)));
    if (subclass!.cantripOptions) {
      if (c.subclassCantrip && subclass!.cantripOptions.includes(c.subclassCantrip)) spellRows.push(casterRow(c.subclassCantrip, `${subclass!.name} (bonus cantrip)`, "Always", subclass!.spell?.ability ?? "INT"));
      else warnings.push({ level: "warn", tab: "class", section: "subclass", text: `${subclass!.name}: choose ${subclass!.cantripOptions.join(" or ")}.` });
    }
    subclass!.bonusCantrips?.forEach((n) => spellRows.push(casterRow(n, `${subclass!.name} (bonus cantrip)`, "Always", castAbility)));
    if (subclass!.cantripChoice) {
      if (c.subclassCantrip) spellRows.push(casterRow(c.subclassCantrip, `${subclass!.name} (${subclass!.cantripChoice} cantrip)`, "Always", castAbility));
      else warnings.push({ level: "warn", tab: "class", section: "subclass", text: `${subclass!.name}: choose a ${subclass!.cantripChoice} cantrip.` });
    }
  }
  // Warlock Pact of the Tome and Blessed/Druidic Warrior cantrips (counted apart from the class limit).
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel && c.pactBoon === "tome") {
    c.tomeCantrips.slice(0, 3).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, "Book of Shadows", "Always", "CHA")));
    if (c.tomeCantrips.filter(Boolean).length < 3) warnings.push({ level: "warn", tab: "class", section: "pact-boon", text: `Pact of the Tome: choose ${3 - c.tomeCantrips.filter(Boolean).length} more cantrip(s) from any class's list.` });
  }
  if (style === "blessedWarrior" || style === "druidicWarrior") {
    c.styleCantrips.slice(0, 2).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, style === "blessedWarrior" ? "Blessed Warrior" : "Druidic Warrior", "Always", style === "blessedWarrior" ? "CHA" : "WIS")));
    if (c.styleCantrips.filter(Boolean).length < 2) warnings.push({ level: "warn", tab: "class", section: "style-cantrips", text: `${style === "blessedWarrior" ? "Blessed Warrior: choose two cleric" : "Druidic Warrior: choose two druid"} cantrips.` });
  }
  const speciesAbility: Ability = species.spellAbilityChoice ? c.speciesSpellAbility : (lineage?.spellAbility ?? species.spellAbility ?? "CHA");
  [...(species.spells ?? []), ...(lineage?.spells ?? [])]
    .filter((g) => x.level >= g.minLevel) // race spells come with the character level
    .forEach((g) => spellRows.push(casterRow(g.spell, g.source, "Innate", speciesAbility, g.note)));
  if (lineage?.cantripChoice) {
    if (c.speciesCantrip) spellRows.push(casterRow(c.speciesCantrip, `${lineage.name} (${lineage.cantripChoice} cantrip)`, "Innate", speciesAbility, "Cantrip"));
    else warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${lineage.name}: choose a ${lineage.cantripChoice.toLowerCase()} cantrip.` });
  }
  const halfFeatAbility = (f: FeatEntry, fallback: Ability) => {
    const p = featIn(R, f.id).plusOne;
    return p?.includes(f.plusOne) ? f.plusOne : (p?.[0] ?? fallback);
  };
  for (const f of feats) {
    if (f.id === "magicInitiate") {
      const list = f.from.startsWith("Background") && bg.featList ? bg.featList : f.choices.miList;
      const ab = is2014 ? MI_ABILITY[list] : f.choices.miAbility;
      f.choices.miCantrips.filter(Boolean).forEach((n) => spellRows.push(casterRow(n, `Magic Initiate (${list})`, "Innate", ab, "Cantrip")));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, `Magic Initiate (${list})`, "Innate", ab, "1 / Long Rest without a slot"));
    }
    if (f.id === "feyTouched" || f.id === "shadowTouched") {
      const ab = halfFeatAbility(f, "INT");
      const name = featIn(R, f.id).name;
      spellRows.push(casterRow(f.id === "feyTouched" ? "Misty Step" : "Invisibility", name, "Innate", ab, "1 / Long Rest without a slot"));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, name, "Innate", ab, "1 / Long Rest without a slot"));
    }
    if (f.id === "telekinetic") spellRows.push(casterRow("Mage Hand", "Telekinetic", "Innate", halfFeatAbility(f, "INT"), "Cantrip, invisible, no components"));
    if (f.id === "telepathic") spellRows.push(casterRow("Detect Thoughts", "Telepathic", "Innate", halfFeatAbility(f, "INT"), "1 / Long Rest without a slot"));
    if (f.id === "artificerInitiate") {
      if (f.choices.miCantrips[0]) spellRows.push(casterRow(f.choices.miCantrips[0], "Artificer Initiate", "Innate", "INT", "Cantrip"));
      if (f.choices.miSpell) spellRows.push(casterRow(f.choices.miSpell, "Artificer Initiate", "Innate", "INT", "1 / Long Rest without a slot"));
    }
    if (f.id === "woodElfMagic") {
      if (f.choices.miCantrips[0]) spellRows.push(casterRow(f.choices.miCantrips[0], "Wood Elf Magic", "Innate", "WIS", "Cantrip"));
      spellRows.push(casterRow("Longstrider", "Wood Elf Magic", "Innate", "WIS", "1 / Long Rest without a slot"));
    }
  }

  // spell checks
  const classWord = CL.name.toLowerCase();
  const kindWord = SP?.label === "Prepared" ? "Prepared spells" : "Spells known";
  if (SP && level >= SP.startLevel) {
    if (c.cantrips.length !== cantripLimit)
      warnings.push({ level: c.cantrips.length > cantripLimit ? "error" : "warn", tab: "spells", section: "cantrips", text: `Cantrips: ${c.cantrips.length} of ${cantripLimit} chosen.` });
    if (SP.spellbook) {
      if (c.spellbook.length !== spellbookLimit)
        warnings.push({ level: c.spellbook.length > spellbookLimit ? "error" : "warn", tab: "spells", section: "spells-1", text: `Spellbook: ${c.spellbook.length} of ${spellbookLimit} spells written in.` });
      for (const n of c.prepared) if (!c.spellbook.includes(n)) warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} is prepared but not in your spellbook.` });
    }
    if (c.prepared.length !== preparedLimit)
      warnings.push({ level: c.prepared.length > preparedLimit ? "error" : SP.label === "Prepared" ? "info" : "warn", tab: "spells", section: "spells-1", text: `${kindWord}: ${c.prepared.length} of ${preparedLimit} chosen.` });
    for (const n of [...c.cantrips, ...c.prepared, ...c.spellbook.filter((x) => !c.prepared.includes(x))]) {
      const s = R.getSpell(n);
      if (!s) {
        warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${n} isn't a ${c.edition} ${classWord} spell in this app.` });
        continue;
      }
      if (s.level > maxSpellLevel && s.level > 0)
        warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} is a ${ORD[s.level]}-level spell; at ${CL.name} ${level} you can only use up to ${ORD[maxSpellLevel]}-level spells.` });
      if (!onList(s)) {
        const listBook = SP.list === "sorcerer" ? (s.sorcerer ? s.listBook : undefined) : (s.lists ?? []).find((l) => l.startsWith(`${SP.list}@`))?.split("@")[1];
        const missing = !inBooks(books, s.book) ? s.book : listBook && !inBooks(books, listBook) ? listBook : undefined;
        const why = missing ? `needs ${BOOK_NAMES[missing] ?? missing}, which isn't allowed` : `isn't on the ${classWord} spell list`;
        warnings.push({ level: "error", tab: "spells", section: "your-spells", text: `${n} ${why}.` });
      }
    }
    // Magical Secrets: any class's spell (allowed books), of a level the bard can cast, or a cantrip.
    if (secretsLimit && (c.secrets ?? []).length !== secretsLimit)
      warnings.push({ level: (c.secrets ?? []).length > secretsLimit ? "error" : "warn", tab: "class", section: "secrets", text: `Magical Secrets: ${(c.secrets ?? []).length} of ${secretsLimit} chosen.` });
    for (const n of (c.secrets ?? []).slice(0, secretsLimit)) {
      const s = R.getSpell(n);
      if (!s) warnings.push({ level: "warn", tab: "class", section: "secrets", text: `Magical Secrets: ${n} isn't a spell in this app.` });
      else if (s.level > maxSpellLevel) warnings.push({ level: "error", tab: "class", section: "secrets", text: `Magical Secrets: ${n} is a ${ORD[s.level]}-level spell; you can cast up to ${ORD[maxSpellLevel]} level.` });
      else if (!inBooks(books, s.book)) warnings.push({ level: "error", tab: "class", section: "secrets", text: `Magical Secrets: ${n} needs ${BOOK_NAMES[s.book] ?? s.book}, which isn't allowed.` });
      else if ([...c.cantrips, ...c.prepared].includes(n)) warnings.push({ level: "warn", tab: "class", section: "secrets", text: `Magical Secrets: you already know ${n} as a bard spell; pick another.` });
    }
  } else if (c.cantrips.length || c.prepared.length) {
    warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${CL.name}s don't cast spells at level ${level}; remove the chosen spells.` });
  }
  if (subclassActive && subclass!.spellSchools && SP === subclass!.spell) {
    const off = c.prepared.filter((n) => {
      const s = R.getSpell(n);
      return s && !subclass!.spellSchools!.includes(s.school);
    });
    if (off.length > 1)
      warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${subclass!.name}: only one of your spells may be from outside ${subclass!.spellSchools.join(" and ")} at this level (${off.join(", ")}).` });
  }
  const alwaysNames = new Set(spellRows.filter((r) => r.kind === "Always" && r.source !== "Magical Secrets").map((r) => r.name));
  for (const n of [...c.prepared, ...c.cantrips]) if (alwaysNames.has(n)) warnings.push({ level: "warn", tab: "spells", section: "your-spells", text: `${n} is already granted by your subclass; choose another spell.` });
  if (CL.sorcery && level >= metamagicLevel) {
    if (c.metamagic.length !== metamagicLimit)
      warnings.push({ level: c.metamagic.length > metamagicLimit ? "error" : "warn", tab: "class", section: "metamagic", text: `Metamagic: ${c.metamagic.length} of ${metamagicLimit} chosen.` });
    for (const id of c.metamagic) {
      const m = metamagicList.find((x) => x.id === id);
      if (!m) warnings.push({ level: "warn", tab: "class", section: "metamagic", text: `Unknown Metamagic option "${id}".` });
      else bookWarn(m.name, m.book, "class", "metamagic");
    }
  }

  const itemNames = c.inventory.map((i) => i.name.toLowerCase());
  for (const r of spellRows) {
    const cost = r.spell?.costly;
    if (!cost) continue;
    const key = cost.item.split(" ")[0].toLowerCase();
    if (!itemNames.some((n) => n.includes(key)))
      warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `${r.name} needs ${cost.item}${cost.consumed ? " (used up)" : ""}. A focus can't replace a component with a gold cost, and you don't have one.` });
  }
  return {
    SP, castAbility, spellDc, spellAttack, castParts, spellDcBd, spellAttackBd, slots, maxSpellLevel, cantripLimit, secretsLimit, preparedLimit,
    spellbookLimit, cantripsBd, preparedBd, spellbookBd, sorceryPoints, metamagicLimit, metamagicLevel, metamagicList, expandedSpells, onList, spellRows,
  };
}
export type Spellcasting = ReturnType<typeof spellcasting>;
