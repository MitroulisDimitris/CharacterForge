// Part of deriveCharacter (derive.ts): spellcasting: DC and attack, slots and limits, every spell the character has, and the spell checks.
import { ABILITY_NAMES, signed, type Ability, type AbilityScores } from "../data/core";
import type { Spell } from "../data/spells";
import { spellLimit } from "../data/classes";
import { featIn, inBooks, onClassList } from "../rules";
import { BOOK_NAMES, ORD, classPicks, type ClassPicks, type ClassView, type Ctx } from "./context";
import { ARCANUM_LEVELS, MI_ABILITY, arcanaAt, classSection, masteryAt, secretsAt, signatureAt, type Breakdown, type BreakdownLine, type FeatEntry, type SpellRow } from "./types";
import type { Items } from "./items";
import { levelLimit, overLimit } from "./overLimit";

/**
 * One class's spellcasting, as if it were the only class (PHB p164): its ability, DC and attack, its own slot table,
 * cantrips and spells known / prepared at its class level, and its spells. Two phases, so the warnings keep their
 * order: the rows (with the warnings met while listing them), then `checks` once every row is known.
 */
function classSpells(x: Ctx, k: ClassView, style: string, mods: AbilityScores, { activeItems }: Items) {
  const { R, books, is2014, pb, warnings, bookWarn } = x;
  const c = k.c;
  const { def: CL, subclass, active: subclassActive, option: subOption } = k;
  const level = k.level;
  const sec = (s: string) => classSection(k, s);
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
  // Magical Secrets (bard 10th, 14th, 18th) are part of the Spells Known: the rest is the bard list.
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
    if (secrets.fromClass) preparedLines.push({ label: "Magical Secrets", note: `${{ 2: "Two", 4: "Four", 6: "Six" }[secrets.fromClass]} of your spells known come from any class`, value: -secrets.fromClass });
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

  // an added class's rows say which class they belong to (the Spells tab groups them)
  const casterRow = rowMaker(x, mods, k.first ? undefined : CL.id);

  const spellRows: SpellRow[] = [];
  c.cantrips.forEach((n) => spellRows.push(casterRow(n, CL.name, "Cantrip", castAbility)));
  // Wizard: Spell Mastery (18th) and Signature Spells (20th); warlock: Mystic Arcanum (11th on)
  const mastery = is2014 && masteryAt(CL.id, level) ? c.spellMastery.slice(0, 2) : [];
  const signature = is2014 && signatureAt(CL.id, level) ? c.signatureSpells.slice(0, 2) : [];
  const arcana = is2014 ? arcanaAt(CL.id, level) : 0;
  c.prepared.forEach((n) => spellRows.push(casterRow(n, CL.name, "Prepared", castAbility, mastery.includes(n) ? "At will at its lowest level (Spell Mastery)" : undefined)));
  signature.filter(Boolean).forEach((n) => spellRows.push(casterRow(n, "Signature Spells", "Always", castAbility, "1 / Short Rest without a slot")));
  c.arcanum.slice(0, arcana).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, "Mystic Arcanum", "Always", castAbility, "1 / Long Rest without a slot")));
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
      else warnings.push({ level: "warn", tab: "class", section: sec("subclass"), text: `${subclass!.name}: choose ${subclass!.cantripOptions.join(" or ")}.` });
    }
    subclass!.bonusCantrips?.forEach((n) => spellRows.push(casterRow(n, `${subclass!.name} (bonus cantrip)`, "Always", castAbility)));
    if (subclass!.cantripChoice) {
      if (c.subclassCantrip) spellRows.push(casterRow(c.subclassCantrip, `${subclass!.name} (${subclass!.cantripChoice} cantrip)`, "Always", castAbility));
      else warnings.push({ level: "warn", tab: "class", section: sec("subclass"), text: `${subclass!.name}: choose a ${subclass!.cantripChoice} cantrip.` });
    }
  }
  // Warlock Pact of the Tome and Blessed/Druidic Warrior cantrips (counted apart from the class limit).
  if (CL.pactBoonLevel && level >= CL.pactBoonLevel && c.pactBoon === "tome") {
    c.tomeCantrips.slice(0, 3).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, "Book of Shadows", "Always", "CHA")));
    if (c.tomeCantrips.filter(Boolean).length < 3) warnings.push({ level: "warn", tab: "class", section: sec("pact-boon"), text: `Pact of the Tome: choose ${3 - c.tomeCantrips.filter(Boolean).length} more cantrip(s) from any class's list.` });
  }
  if (style === "blessedWarrior" || style === "druidicWarrior") {
    c.styleCantrips.slice(0, 2).filter(Boolean).forEach((n) => spellRows.push(casterRow(n, style === "blessedWarrior" ? "Blessed Warrior" : "Druidic Warrior", "Always", style === "blessedWarrior" ? "CHA" : "WIS")));
    if (c.styleCantrips.filter(Boolean).length < 2) warnings.push({ level: "warn", tab: "class", section: sec("style-cantrips"), text: `${style === "blessedWarrior" ? "Blessed Warrior: choose two cleric" : "Druidic Warrior: choose two druid"} cantrips.` });
  }
  const checks = (allRows: SpellRow[]) => {
  // spell checks
  const classWord = CL.name.toLowerCase();
  const kindWord = SP?.label === "Prepared" ? "Prepared spells" : "Spells known";
  if (SP && level >= SP.startLevel) {
    if (c.cantrips.length !== cantripLimit)
      warnings.push({ level: c.cantrips.length > cantripLimit ? "error" : "warn", tab: "spells", section: sec("cantrips"), text: `${k.first ? "" : `${CL.name} `}Cantrips: ${c.cantrips.length} of ${cantripLimit} chosen.`, info: overLimit(cantripsBd, c.cantrips.length, cantripLimit) });
    if (SP.spellbook) {
      if (c.spellbook.length !== spellbookLimit)
        warnings.push({ level: c.spellbook.length > spellbookLimit ? "error" : "warn", tab: "spells", section: sec("spells-1"), text: `Spellbook: ${c.spellbook.length} of ${spellbookLimit} spells written in.`, info: overLimit(spellbookBd, c.spellbook.length, spellbookLimit) });
      for (const n of c.prepared) if (!c.spellbook.includes(n)) warnings.push({ level: "error", tab: "spells", section: sec("your-spells"), text: `${n} is prepared but not in your spellbook.` });
    }
    if (c.prepared.length !== preparedLimit)
      warnings.push({ level: c.prepared.length > preparedLimit ? "error" : SP.label === "Prepared" ? "info" : "warn", tab: "spells", section: sec("spells-1"), text: `${k.first ? "" : `${CL.name} `}${k.first ? kindWord : kindWord.toLowerCase()}: ${c.prepared.length} of ${preparedLimit} chosen.`, info: overLimit(preparedBd, c.prepared.length, preparedLimit, SP.table ? undefined : `This number follows your ${ABILITY_NAMES[castAbility]}: when its modifier goes down, so does the number of spells.`) });
    for (const n of [...c.cantrips, ...c.prepared, ...c.spellbook.filter((x) => !c.prepared.includes(x))]) {
      const s = R.getSpell(n);
      if (!s) {
        warnings.push({ level: "warn", tab: "spells", section: sec("your-spells"), text: `${n} isn't a ${c.edition} ${classWord} spell in this app.` });
        continue;
      }
      if (s.level > maxSpellLevel && s.level > 0)
        warnings.push({ level: "error", tab: "spells", section: sec("your-spells"), text: `${n} is a ${ORD[s.level]}-level spell; at ${CL.name} ${level} you can only use up to ${ORD[maxSpellLevel]}-level spells.` });
      if (!onList(s)) {
        const listBook = SP.list === "sorcerer" ? (s.sorcerer ? s.listBook : undefined) : (s.lists ?? []).find((l) => l.startsWith(`${SP.list}@`))?.split("@")[1];
        const missing = !inBooks(books, s.book) ? s.book : listBook && !inBooks(books, listBook) ? listBook : undefined;
        const why = missing ? `needs ${BOOK_NAMES[missing] ?? missing}, which isn't allowed` : `isn't on the ${classWord} spell list`;
        warnings.push({ level: "error", tab: "spells", section: sec("your-spells"), text: `${n} ${why}.` });
      }
    }
    // Magical Secrets: any class's spell (allowed books), of a level the bard can cast, or a cantrip.
    if (secretsLimit && (c.secrets ?? []).length !== secretsLimit)
      warnings.push({ level: (c.secrets ?? []).length > secretsLimit ? "error" : "warn", tab: "class", section: sec("secrets"), text: `Magical Secrets: ${(c.secrets ?? []).length} of ${secretsLimit} chosen.`, info: overLimit(levelLimit("Magical Secrets", CL.name, level, secretsLimit), (c.secrets ?? []).length, secretsLimit) });
    for (const n of (c.secrets ?? []).slice(0, secretsLimit)) {
      const s = R.getSpell(n);
      if (!s) warnings.push({ level: "warn", tab: "class", section: sec("secrets"), text: `Magical Secrets: ${n} isn't a spell in this app.` });
      else if (s.level > maxSpellLevel) warnings.push({ level: "error", tab: "class", section: sec("secrets"), text: `Magical Secrets: ${n} is a ${ORD[s.level]}-level spell; you can cast up to ${ORD[maxSpellLevel]} level.` });
      else if (!inBooks(books, s.book)) warnings.push({ level: "error", tab: "class", section: sec("secrets"), text: `Magical Secrets: ${n} needs ${BOOK_NAMES[s.book] ?? s.book}, which isn't allowed.` });
      else if ([...c.cantrips, ...c.prepared].includes(n)) warnings.push({ level: "warn", tab: "class", section: sec("secrets"), text: `Magical Secrets: you already know ${n} as a bard spell; pick another.` });
    }
    // Mystic Arcanum: one warlock spell of each level, 6th to 9th
    for (let i = 0; i < arcana; i++) {
      const lv = 6 + i;
      const n = c.arcanum[i];
      const at = { tab: "class", section: sec("arcanum") } as const;
      const s = n ? R.getSpell(n) : undefined;
      if (!n) warnings.push({ level: "warn", ...at, text: `Mystic Arcanum: choose ${lv === 8 ? "an" : "a"} ${ORD[lv]}-level warlock spell (warlock ${ARCANUM_LEVELS[i]}).` });
      else if (!s || s.level !== lv || !onList(s)) warnings.push({ level: "error", ...at, text: `Mystic Arcanum: ${n} isn't ${lv === 8 ? "an" : "a"} ${ORD[lv]}-level warlock spell you can choose.` });
    }
    // Spell Mastery and Signature Spells: from the spellbook, of the right level
    const fromBook = (what: string, section: string, picks: string[], levels: number[]) =>
      levels.forEach((lv, i) => {
        const n = picks[i];
        const at = { tab: "class", section: sec(section) } as const;
        if (!n) warnings.push({ level: "warn", ...at, text: `${what}: choose a ${ORD[lv]}-level spell from your spellbook.` });
        else if (R.getSpell(n)?.level !== lv || !c.spellbook.includes(n)) warnings.push({ level: "error", ...at, text: `${what}: ${n} isn't a ${ORD[lv]}-level spell in your spellbook.` });
        else if (picks.indexOf(n) !== i) warnings.push({ level: "error", ...at, text: `${what}: ${n} is chosen twice.` });
        else if (what === "Spell Mastery" && !c.prepared.includes(n)) warnings.push({ level: "info", tab: "spells", section: sec("your-spells"), text: `Spell Mastery: prepare ${n} to cast it without a slot.` });
        else if (what === "Signature Spells" && c.prepared.includes(n)) warnings.push({ level: "info", tab: "spells", section: sec("your-spells"), text: `${n} is always prepared as a Signature Spell; you can prepare another spell instead.` });
      });
    if (is2014 && masteryAt(CL.id, level)) fromBook("Spell Mastery", "spell-mastery", c.spellMastery, [1, 2]);
    if (is2014 && signatureAt(CL.id, level)) fromBook("Signature Spells", "signature-spells", c.signatureSpells, [3, 3]);
  } else if (c.cantrips.length || c.prepared.length) {
    warnings.push({ level: "warn", tab: "spells", section: sec("your-spells"), text: `${CL.name}s don't cast spells at level ${level}; remove the chosen spells.` });
  }
  if (subclassActive && subclass!.spellSchools && SP === subclass!.spell) {
    const off = c.prepared.filter((n) => {
      const s = R.getSpell(n);
      return s && !subclass!.spellSchools!.includes(s.school);
    });
    // one of the 3rd-level picks, and those of 8th, 14th and 20th level, may be from any school (PHB p75, p98)
    const free = 1 + (is2014 ? [8, 14, 20].filter((l) => level >= l).length : 0);
    if (off.length > free)
      warnings.push({ level: "warn", tab: "spells", section: sec("your-spells"), text: `${subclass!.name}: only ${["", "one", "two", "three", "four"][free]} of your spells may be from outside ${subclass!.spellSchools.join(" and ")} at this level (${off.join(", ")}).` });
  }
  const alwaysNames = new Set(allRows.filter((r) => r.kind === "Always" && !["Magical Secrets", "Signature Spells", "Mystic Arcanum"].includes(r.source)).map((r) => r.name));
  for (const n of [...c.prepared, ...c.cantrips]) if (alwaysNames.has(n)) warnings.push({ level: "warn", tab: "spells", section: sec("your-spells"), text: `${n} is already granted by your subclass; choose another spell.` });
  if (CL.sorcery && level >= metamagicLevel) {
    if (c.metamagic.length !== metamagicLimit)
      warnings.push({ level: c.metamagic.length > metamagicLimit ? "error" : "warn", tab: "class", section: sec("metamagic"), text: `Metamagic: ${c.metamagic.length} of ${metamagicLimit} chosen.`, info: overLimit(levelLimit("Metamagic options", CL.name, level, metamagicLimit), c.metamagic.length, metamagicLimit) });
    for (const id of c.metamagic) {
      const m = metamagicList.find((x) => x.id === id);
      if (!m) warnings.push({ level: "warn", tab: "class", section: sec("metamagic"), text: `Unknown Metamagic option "${id}".` });
      else bookWarn(m.name, m.book, "class", sec("metamagic"));
    }
  }
  };
  return {
    SP, castAbility, spellDc, spellAttack, castParts, spellDcBd, spellAttackBd, slots, maxSpellLevel, cantripLimit, secretsLimit, preparedLimit,
    spellbookLimit, cantripsBd, preparedBd, spellbookBd, sorceryPoints, metamagicLimit, metamagicLevel, metamagicList, expandedSpells, onList, rows: spellRows, checks,
  };
}
export type ClassSpells = Omit<ReturnType<typeof classSpells>, "rows" | "checks">;

/** A spell row with its save DC and attack bonus from the ability that casts it. */
function rowMaker(x: Ctx, mods: AbilityScores, cls?: string) {
  const { R, pb } = x;
  return (name: string, source: string, kind: SpellRow["kind"], ability: Ability, note?: string): SpellRow => {
    const spell = R.getSpell(name);
    return { spell, name, level: spell?.level ?? (kind === "Cantrip" || note === "Cantrip" ? 0 : 1), source, kind, ability, saveDc: 8 + pb + mods[ability], attackBonus: pb + mods[ability], note, ...(cls ? { cls } : {}) };
  };
}

/** Every class's spellcasting (an added class's in `parts`), then race and feat spells, then the checks. */
export function spellcasting(x: Ctx, k: ClassView, feats: FeatEntry[], { style }: ClassPicks, mods: AbilityScores, items: Items, more: ClassView[] = []) {
  const { c, R, is2014, species, lineage, bg, warnings } = x;
  const main = classSpells(x, k, style, mods, items);
  const spellRows: SpellRow[] = [...main.rows];
  const casterRow = rowMaker(x, mods);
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

  main.checks(spellRows);
  // Multiclassing: each added class's own spellcasting, after the first class's.
  const parts = more.map((m) => {
    const p = classSpells(x, m, classPicks(x, m).style, mods, items);
    p.checks(p.rows);
    spellRows.push(...p.rows);
    const { rows: _rows, checks: _checks, ...rest } = p;
    return { k: m, ...rest };
  });

  const itemNames = c.inventory.map((i) => i.name.toLowerCase());
  for (const r of spellRows) {
    const cost = r.spell?.costly;
    if (!cost) continue;
    const key = cost.item.split(" ")[0].toLowerCase();
    if (!itemNames.some((n) => n.includes(key)))
      warnings.push({ level: "warn", tab: "equipment", section: "inventory", text: `${r.name} needs ${cost.item}${cost.consumed ? " (used up)" : ""}. A focus can't replace a component with a gold cost, and you don't have one.` });
  }
  const { rows: _rows, checks: _checks, ...first } = main;
  return { ...first, spellRows, parts };
}
export type Spellcasting = ReturnType<typeof spellcasting>;
