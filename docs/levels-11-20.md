# Levels 11–20 for every 2014 class (user, 2026-12-26: "no, let's do levels 11-20")

Follows `docs/levels-6-10.md`. Built 2026-12-26 for all 13 classes, about 80 subclasses, multiclass characters, and the
6th- to 9th-level spells. The 2024 Sorcerer still stops at 5.

## Where things are

| What | Where |
|---|---|
| Class tables to 20 (`TABLE_MAX_LEVEL`), subclass spells at 7/9/13/17 | `data2014/tables.ts` |
| Features at 11–20, classes and subclasses | `data2014/features1120.ts`, merged in `data2014/classes.ts` |
| Earlier features whose words or uses change with the level | `data2014/grow.ts` ("from level N, these words become those"); read with `textAt` / `usesAt` / `growthAt` in `data/sorcerer.ts` |
| Spells of 6th–9th level (113) | `data2014/spells69.ts`, made by `scripts/spells69.py` (summaries, saves, damage: `scripts/spells69desc.py`) |
| Mystic Arcanum, Spell Mastery, Signature Spells | `Character.arcanum` / `spellMastery` / `signatureSpells`; levels in `derive/types.ts`; rows and checks in `derive/spellcasting.ts`; cards `components/HighLevelCards.tsx` |
| One pick per group (Hunter's techniques, Totem Warrior's gifts) | `SubclassPicks.groups` |
| Third favored enemy | `Character.favoredEnemy3` |

New fields only have defaults in `normalizeCharacter` (no migration step).

## Rules worked out in the engine

- Primal Champion: +4 STR and CON with a maximum of 24. Diamond Soul: all saves. Slippery Mind: WIS saves.
- Artificer: 4 / 5 / 6 attuned items at 10 / 14 / 18; Soul of Artifice adds 1 to saves per attuned item.
- Unlimited uses (Rage and Wild Shape at 20) have no tracker. Harness Divine Power: three times at cleric 18, paladin 15.
- Mystic Arcanum can't use a spell slot; Spell Mastery needs none (Actions tab, trackers).
- The Actions tab says how many attacks a fighter makes (two, three, four).
- Damage cantrips: 3 dice at 11th, 4 at 17th character level.

## Corrections at lower levels

- Eldritch Knight and Arcane Trickster: one more spell from any school at 8th, 14th and 20th level (the app allowed only one in all).
- Numbers that stayed at their first value now grow: Psionic Energy dice, Halo of Spores, Rune Carver, Giant's Might,
  Fighting Spirit, Experimental Elixir, the Battle Master's dice in the feature's own text.
- Toll the Dead's second die (d12) grows too. Plane Shift is on the druid list (PHB p208).

## Not worked out by the app (text only)

Effects that depend on the moment: Reliable Talent and Indomitable Might on rolls, Foe Slayer, Aura ranges on the board,
Supreme Healing, Overchannel, Superior Inspiration and the other "when you roll initiative with none left" features.
Trap the Soul is on the PHB's wizard list (p211) but has no description there, so it isn't in the app.

## Checks

- `src/classTables.test.ts`: the characters' tables equal the Wiki's class tables, 1–20 (two readings of the same pages).
- `features1120.test.ts`: numbers, choices, level up and down, every growth rule finds its words. New cases in
  `breakdowns.test.ts`, `overLimit.test.ts`, `spells69.test.ts`, `tree/tree.test.ts`.
- Sheets at levels 1–10: `derive-snapshot.ts compare --each` lists every changed value; only the corrections above and the
  new heading "Totem gifts" / "Hunter techniques" differ.
- Browser: `node scripts/qa-levels20.mjs [base] [phone] [light]`.
