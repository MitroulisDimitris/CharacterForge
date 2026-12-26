# Multiclassing for 2014 characters (plan, 2026-12-03)

The user asked (2026-12-03): "we have to add it. Plan on how to add it. In session settings a DM can allow / not allow
multiclassing (default option is allow)." This file is the plan, and (§5) where the work stands.

Sources: Player's Handbook chapter 6, "Multiclassing", pages 163–164 (`reference/books/PHB.md`, around line 9178);
Tasha's, "Multiclassing and the Artificer", page 10 (`TCE.md` line 723). OCR text: confirm tables on the page images.
The **Multiclass Spellcaster table** is not in the OCR text (it's a table on page 165): read it from the page image.

## 1. The rules (from the books)

- **When:** at any level-up you may take a level in a new class instead of your current one. So the earliest is
  character level 2. Your **character level** = all class levels added up.
- **Prerequisites:** 13 or more in the new class's ability **and** in every class you already have
  (PHB table: Barbarian STR; Bard CHA; Cleric WIS; Druid WIS; Fighter STR **or** DEX; Monk DEX **and** WIS;
  Paladin STR **and** CHA; Ranger DEX **and** WIS; Rogue DEX; Sorcerer CHA; Warlock CHA; Wizard INT;
  Artificer INT, from Tasha's).
- **XP and proficiency bonus:** from the character level, not the class level.
- **Hit points:** the 1st-level maximum only for the very first class; a new class gives its die as for later levels.
  Hit Dice of different sizes are tracked separately (paladin 5 / cleric 5 = 5d10 + 5d8).
- **Proficiencies from a new class:** only the Multiclassing Proficiencies table (PHB p164): Barbarian shields,
  simple, martial; Bard light armor, 1 skill, 1 instrument; Cleric light, medium, shields; Druid light, medium,
  shields; Fighter light, medium, shields, simple, martial; Monk simple, shortswords; Paladin light, medium, shields,
  simple, martial; Ranger light, medium, shields, simple, martial, 1 class skill; Rogue light, 1 class skill,
  thieves' tools; Sorcerer –; Warlock light, simple; Wizard –; Artificer light, medium, shields, thieves' tools,
  tinker's tools. **No saving throws** from a second class.
- **Class features:** a class level gives that class's features for its class level, with these special cases:
  - **Channel Divinity:** effects from both classes, but uses only from the class level that grants them.
  - **Extra Attack:** doesn't add up (fighter's own 3 and 4 attacks are the exception); Thirsting Blade adds nothing
    on top of Extra Attack.
  - **Unarmored Defense:** only once (the first one you got).
  - **Spellcasting:** spells known / prepared, cantrips and the spellbook count **per class**, as if single-classed,
    each with its own ability. **Slots** come from one shared table: full levels of bard, cleric, druid, sorcerer,
    wizard + half (round down) paladin and ranger + a third (round down) of Eldritch Knight / Arcane Trickster
    levels + half (round **up**) artificer levels → Multiclass Spellcaster table. You may get slots of a level you
    know no spells for: usable to upcast lower spells. With only one Spellcasting class, use that class's own table.
  - **Pact Magic:** warlock slots stay separate (refill on a short rest); both kinds of slot can cast either kind of spell.
- **Ability Score Improvements** come at **class** levels (each class's own table), not character levels.

## 2. How the app stores it (decision)

Keep every existing character valid without a migration:

- `level` stays the **character level** (sessions, the library, level awards and the PDF keep working).
- `cls`, `subclass`, `subclassOption` and every flat choice field (`fightingStyle`, `invocations`, `metamagic`,
  `cantrips`, `prepared`, `spellbook`, `expertise`, `laterAsi`…) stay **the first class's**.
- New, optional `classOrder?: string[]`: the class each character level went to, in order
  (`["fighter","fighter","fighter","fighter","rogue"]`). Missing = every level is `cls`. It gives the class levels,
  which die each `hpRolls` entry uses, and what a level-down removes (the last entry).
- New, optional `multi?: Record<classId, ClassSlice>`: each added class's own picks (subclass, subclassOption,
  its skill / instrument, cantrips, prepared, spellbook, fighting style, expertise, invocations, pact boon,
  metamagic, infusions, subclass picks, ASIs by class level…). A `ClassSlice` uses the same field names as
  `Character`, so the existing per-class code can run on "the character as seen by class X".
- ASI fields are read as **class levels** of their class (for a single-class character nothing changes).

## 3. Session setting (the user's request)

- New column `sessions.allow_multiclass boolean not null default true` (migration for the user to run;
  `SESSION_COLS` falls back when it's missing, like `selectMembers` does for `version`).
- The host turns it on/off in the session's settings, beside "Allowed books" / "Lock joining":
  **Multiclassing: Allowed / Not allowed** (default Allowed). The session page shows a "No multiclassing" pill when off.
- Level-up offers other classes only when **every session the character plays in allows it** (a per-session version
  follows only its own session). A character in no session may always multiclass.
- Proposed (to confirm with the user):
  - Joining a session that doesn't allow it with a character that already has two classes: **blocked with a reason**,
    the same way as books ("Has more than one class, which this session doesn't allow."). The player can still make a
    per-session version.
  - Turning it off when members already multiclassed: they **keep** their classes; only new multiclass levels stop.

## 4. Tasks

1. **Book tables:** the Multiclass Spellcaster table, the Prerequisites and Proficiencies tables, read on the page
   images (PHB p163–165, TCE p10) into `data2014/multiclass.ts`; a test like `tables2014.test.ts`.
2. **Data model:** `classOrder`, `multi`, helpers `classLevels(c)`, `classView(c, cls)` (the character as seen by one
   class), `normalizeCharacter` keeps them, import/export and session copies carry them. Tests.
3. **Engine, numbers:** derive per class then merge: HP (first-class rule, dice per class), Hit Dice per die size,
   proficiencies (multiclass table; saves only from the first class), features per class level, the special
   cases (Channel Divinity, Extra Attack, Unarmored Defense, Thirsting Blade), ASIs per class level.
4. **Engine, spells:** per-class spellcasting (ability, DC, attack, limits, lists), shared slots from the
   multiclass table, pact slots apart, slots above known spells. Spells tab grouped by class.
5. **Trackers and rolls:** `resources.ts` and `rollSpecs.ts` per class (each class's pools at its own level),
   Hit Dice pips per die size, short/long rest.
6. **Level up:** the window asks "Which class?": the current classes first, then "A new class…" with the classes
   the scores qualify for (the rest greyed with the missing score: this is a choice, so the reason helps), plus a
   one-sentence explanation and a preview of what the new class gives (proficiencies, features, HP). Level down
   removes the last level taken.
7. **Choices of the new class:** its level-1 choices, then subclass and later picks, inside the Level up window and
   as to-dos (`todo.ts`), all skippable for later.
8. **Class tab and hero:** one section per class; identity line "Fighter 4 / Rogue 1"; the crest level ring =
   character level; the library card and session roster show the classes.
9. **Progression tab:** one tree per class (a switch at the top), each to its class level; the level-up story plays
   on the class that went up; the final-level story only when the character level reaches 10.
10. **Session setting:** migration, the toggle in the host's settings, the level-up filter, the join check,
    session copies and versions.
11. **PDF, Sheet, Wiki:** the character sheet PDF lists all classes and Hit Dice; the Wiki gets the multiclassing
    rules page with the three tables.
12. **Checks:** golden tests (fighter 4 / rogue 1, paladin 5 / cleric 5, ranger 4 / wizard 3 from the book's own
    examples, sorcerer / warlock slots, artificer rounding), the existing 2014 tests unchanged, browser round on PC
    and phone (level up into a second class, the session switch off and on).

Notes (2026-12-10; since 2026-12-26 the cap is 20 and all 20 rows are used): the app's cap stays at character level 10, so every class level is ≤ 10 and the shared slot table only
needs the first 10 rows (slots up to 5th level, which the app has). Multiclassing for 2024 / 3.5 / PF2e is out of scope.

## 5. Status (2026-12-10, user: "now let's do multiclassing. Plan and implement it")

- [x] 1. Book tables: `data2014/multiclass.ts` (prerequisites, proficiencies, the Multiclass Spellcaster table read off
  the PHB p165 page image, `casterLevels`). Tests in `multiclass.test.ts` (rows 1-10 equal the full caster table).
- [x] 2. Data model: `classOrder`, `multi` on the character (`character.ts`), helpers in `multiclass.ts` (`classLevels`,
  `asClass` = the character as seen by one class, `classPatch` = a patch on that view written back into the slice,
  `addLevelIn`, `tidy`, `classLine`). `normalizeCharacter` keeps both (2014 only). No migration step: missing = one class.
- [x] 3-4. Engine: `classViews` returns one view per class (`k.c` = its picks, `k.first`); every part takes the added
  classes (`more`) and combines: ASIs per class level (slice), multiclass proficiencies (+ subclass grants), skills and
  expertise, saves from the first class only, hit points by each level's die, hit dice by size, Unarmored Defense from
  the first class that gave it, styles / invocations from any class, one feature list per class (Extra Attack note),
  each class's spellcasting (`spells.parts`, rows tagged `cls`), shared slots by the table when 2+ classes have
  Spellcasting, else the one class's table; `pactSlots` apart. An added class's warnings use its own section ids
  (`classSection`: `rogue-expertise`). `Derived.classes` (per class: level, subclass, `casting`), `classLine`,
  `hitDiceBySize`. Checked: the 793 recorded single-class sheets are unchanged (`derive-snapshot.ts compare
  --new-fields-ok`), 17 multiclass tests (the book's ranger 4 / wizard 3, paladin 5 / cleric 5, …).
- [x] 5. Trackers and rolls: `resources.ts` (each class's group at its class level, Channel Divinity the most of one class,
  pact slots `pact1`…, sorcery points from the sorcerer's level), `rollSpecs.ts` (one Hit Die roll per die size, each
  class's dice at its level, Jack of All Trades / Remarkable Athlete / Aura of Protection from any class).
- [x] 6-7. Level up: `Progression.classChoices` / `promote` / `keepChoices` (contract in `systems/types.ts`, 5e in
  `progression.ts`), the picker `components/ClassChoice.tsx` in `LevelChange.tsx`. The class is picked first and every
  number, gain and choice comes from the promoted character. **Several levels at once go to the one class picked.**
  Gains and choices of a level come from the class that took it, at its class level (`classAt`); an added class's
  choices point at its own cards and are done when its own warnings are gone (`ownWarnings`). A new class asks for its
  multiclass skill / instrument, a new wizard writes 6 spells. Level down takes each level off its class (a class with
  no level left goes, with its choices). Prerequisites: 13 in the new class's abilities and the current classes'.
- [x] 8. Class tab: `components/ClassCards.tsx` (one part per class, `asClass` + `classDerived` + `classPatch`; an added
  class shows what multiclassing gives, no saves), hit points once with each level's die. Abilities tab: each class's
  feat cards at its class levels. Spells tab: `components/SpellsMulti.tsx` (each class's numbers, shared slots, one list
  per class, Learn one class at a time). Hero / library / roster: `identity` = "Human · Fighter 4 / Rogue 1".
- [x] 9. Progression tab: a switch between the classes, each tree to its class level; a level-up opens the class that
  took it. Level up below the tree goes by the character level.
- [x] 10. Session: `sessions.allow_multiclass` (`supabase/migrations/20261210_allow_multiclass.sql`, for the user to run;
  reads fall back without it, `OPTIONAL_SESSION_COLS` in `sessions.ts`). Host checkbox "Multiclassing allowed" beside the
  bonus feats; players see "No multiclassing". Off: level-up offers only the classes the character has (the first
  session that forbids it, `multiclassOffIn`; a version follows only its own session); joining with 2+ classes is
  blocked with a reason (`joinBlocker`, `GameSystem.isMulticlass`). Off later: classes already taken stay.
- [x] 11. PDF: "Fighter 4 / Rogue 1", Hit Dice "4d10 + 1d8", each caster's ability / DC / attack. Wiki: the PHB pages
  (Multiclassing, Multiclassing Proficiencies, Multiclassing Class Features) were already in `ruleBook.json`.
- [x] 12. Checks: `multiclass.test.ts` (22 cases), multiclass sheets in `breakdowns.test.ts`, snapshot 793 single-class
  sheets unchanged, `node scripts/qa-multiclass.mjs [light] [phone]` (test account; 25 checks).

Session switch checked 2026-12-10 after the user ran the migration: `node scripts/qa-multiclass-session.mjs [light] [phone]`
(11 checks: a new session allows it, the host's box saves both ways, the join dialog blocks a two-class character with
the reason and lets a one-class one in; the player side answers the preview with the real one and `is_host` false,
since there is one test account), `sessionMulticlass.test.ts`. Not checked in a browser: the level-up filter on a
player's character (needs a second account; covered by tests). Not done: choosing which size of Hit Die to
spend on a short rest (the In play panel rolls the biggest; all of them count, `tableCard5e`); the final-level story
plays on a class tree only at that class's 10th level.
