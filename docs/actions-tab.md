# Actions tab (plan and status, 2026-12-08)

From the user's feedback (fbmxa856quul2, Fart enjoyer 32, Sheet tab): "a tab 'Actions' to quickly see what you can do in a fight: everything you can do on
your turn: actions (melee, spells…), bonus actions, whether you can use e.g. Metamagic (sorcerer) to cast a cantrip as a bonus action, or Action Surge to
get one more action. Also list what you can do regardless, e.g. grapple (uses 1 hand)."

Purpose: the screen you open on your turn. It answers "what can I do right now, and what does it cost?" for *this* character, at their level.
Calm-first rules apply (CLAUDE.md): one glance, detail one tap away, nothing the character can't use.

## What the screen shows

Four groups, in the order of a turn (PC: three columns Action | Bonus action | Reaction, with Free below; phone: one column with a sticky jump bar
Action · Bonus · Reaction · Free):

1. **Action**
   - *Attack*: one row per weapon from `derive.attacks` (attack bonus and damage chips that roll, as on the Sheet), with "Attack twice" when the
     character has Extra Attack (number from the class table).
   - *Cast a spell*: the prepared / known spells whose casting time is 1 action (`time: "1A"`), grouped by level, greyed when no slot of that level is left.
   - *Class, race and feat actions*: Second Wind is a bonus action, but Channel Divinity, Wild Shape, Lay on Hands, Breath Weapon, Rage-ending, etc. live here.
   - *Standard actions*: Dash, Disengage, Dodge, Help, Hide, Ready, Search, Use an Object, Grapple, Shove (one line each, linked to the Wiki Rules page).
2. **Bonus action**: 1-bonus-action spells, features (Second Wind, Rage, Cunning Action, Flurry of Blows, Bardic Inspiration…), off-hand attack when two light
   weapons are wielded, and **modifiers that make something a bonus action** (Sorcerer: Quickened Spell, with its point cost and how many points are left).
3. **Reaction**: Opportunity Attack, 1-reaction spells (Shield, Counterspell, Absorb Elements…), features (Uncanny Dodge, Parry…), Ready.
4. **Free / no action**: Action Surge ("one more action", with its use left), interacting with one object, speaking, dropping / drawing, movement (speed).
5. **Boost your attack** (modifiers that add to an action, not a separate action): Sneak Attack, Divine Smite, Metamagic, Battle Master maneuvers (dice left),
   Smite spells, Hex / Hunter's Mark if active.
6. **Always available** (folded, "Anything else"): grapple (needs a free hand), shove, opportunity attacks, improvised weapons, two-weapon fighting rule, cover and
   conditions reminders. Text and numbers from the PHB combat chapter, as typed in the Wiki Rules pages.

Each row: name, one plain sentence, cost (action type + the pool it spends, e.g. "1 of 2 left" with the usual tappable pips from `resources.ts`),
greyed with the reason when it can't be used now ("Used: back after a short rest", "No 3rd-level slot left"). Tap a row → the existing hover card
with the book text.

## Where the data comes from (the real work)

Features carry no action type today (`Feature` in `data/core.ts` = name, source, text, uses). Spells do (`time`: 1A, 1BA, 1R, 1m…).
Do **not** parse our own summary text at run time. Instead:

1. `scripts/actionkinds.py` reads the book text for every class feature (1–20, `class:` keys), subclass (`sub:`), race, feat, background and Tasha's / Xanathar's
   option (`opt:` keys) in `public/wiki-text-2014.json` and proposes a kind from the wording ("as an action", "as a bonus action", "as a reaction",
   "no action", "part of the Attack action", "once per turn", "when you take the Attack action"): `action | bonus | reaction | free | rider | passive`.
2. The proposal is checked by hand against the page (the standing rule: game content comes from the books); hand fixes in `scripts/actionkinds-fixes.json`.
3. Result: `src/systems/dnd5e/data2014/actionKinds.ts` = `{ "<feature name>": { kind, pool?, note? } }`. A test fails when an active-looking feature has no entry
   (a list of "unclassified" names is printed), and when a name no longer exists.
4. Covering levels 1–20 now means "Levels 11–20" later adds no data work for this tab.

Pools: reuse `resources5e` pool ids (`f-action-surge`, `sorcery`, `f-combat-superiority`, slots) so spending on this tab and on the Sheet is the same state
(`character.spent`).

## Engine

`src/systems/dnd5e/actions.ts`: `actionsOf(c, d)` → `{ action: Row[], bonus: Row[], reaction: Row[], free: Row[], boosts: Row[], always: Row[] }`, a pure function
over `Derived` (`attacks`, `spellRows`, `featureGroups`, `slots`, pools) and the action kinds. `Row = { id, name, source, summary, kind, pool?, available, why?, roll? }`.
Tests (`actions.test.ts`): golden characters (fighter 6 with Action Surge used, sorcerer 5 with Quickened Spell, rogue 5 Cunning Action, monk 5, barbarian 3 raging,
cleric 5 with no slots left, paladin smite) so the right rows appear in the right group and the greyed reasons are right.

## UI

`src/systems/dnd5e/components/ActionsTab.tsx`, styles beside the Sheet's; registered in `tabs()` in `systems/dnd5e/index.ts` for the 2014 rules (the sheet builder only
has 2014 content; 2024 / 3.5 keep their tabs). Position: right after **Sheet** (proposal: Sheet · Actions · Progression · Spells…). Dark and Light by tokens; a
`scripts/qa-actions.mjs` (PC + phone, both looks, contrast list, no sideways scroll). Touch targets ≥ 44 px; hover cards also open on tap and keyboard.

## Steps

1. Decisions below (user).
2. Data: `actionkinds.py`, hand check against the book pages, `actionKinds.ts`, the completeness test.
3. Engine + tests (golden characters above).
4. Tab UI, spend / refresh through the existing pools, hover cards with book text, Wiki links for the standard actions.
5. QA PC + phone, Light + Dark; docs and checklist; mark feedback fbmxa856quul2 fixed with a note.

Rough size: data and its hand check about half the work; engine and UI the other half.

## Open decisions for the user

1. **Tab position**: after Sheet (recommended) or after Spells?
2. **Turn tracker** (v2): "Action / Bonus / Reaction used" ticks that reset on "My turn", so you can see what is left this turn. Stored state; recommended as a
   second step once the reference is in use.
3. **Conditions** (v2): when Incapacitated / Paralyzed / Stunned the tab says you can't take actions or reactions; Prone shows "standing up costs half your
   movement"; Grappled / Restrained show their effect on movement. Uses the status already in `play`.
4. **DM view**: show it only on the player's own sheet (recommended), or also on the DM's party card.
5. **Spell grouping**: all 1-action spells (can be dozens for a wizard) vs only "my favourites / just cast"; recommend grouped by level, folded after 5 rows,
   cantrips first.

## Decisions (user, 2026-12-08)

1. Position: right after Sheet (Sheet · Actions · Progression · Spells…): `afterSheet` on the tab entry (`systems/types.ts`, `Editor.tsx`).
2. No turn tracker (nothing is stored; the tab is a reference with live resource counts).
3. Conditions change the options (done in v1, `turnEffects` / `actionsOf` in `actions.ts`): Incapacitated, Paralyzed, Petrified, Stunned and Unconscious grey out
   every action, bonus action and reaction; Restrained, Grappled, those four and exhaustion 5 stop Dash and Move (speed 0); Blinded, Frightened, Poisoned, Prone,
   Restrained and exhaustion 3 mark attacks with Disadvantage; Prone and exhaustion 2 add a note on Move; a spell that needs concentration says what it would end.
4. Player's own sheet only (the tab is part of the character sheet; the DM's party card is unchanged).
5. Spells: grouped by casting time, cantrips first then by level, five rows and "Show all N".

## Built (2026-12-08)

- Data: `scripts/actionkinds_dump.ts` (every feature the sheet can show, 886) → `scripts/actionkinds.py` (proposes a kind from the book text under each heading or,
  where the book has no heading for it, our summary) + `scripts/actionkinds-fixes.json` (hand corrections, 100+ entries; the memory-free ones were checked against
  the feat and class text of the Wiki) → `src/systems/dnd5e/data2014/actionKinds.ts` (`--emit`, 308 features: 90 bonus, 81 action, 56 reaction, 76 boost, 4 free,
  Ki with its three options). `--emit-standard` writes `standardActions.ts`: Dash, Disengage, Dodge, Help, Hide, Ready, Search, Use an Object, Grapple, Shove,
  Improvise, Two-weapon fighting, Opportunity attack, interacting with an object, moving, and the casting-time rule for bonus action spells, all in the book's words.
- Rules pages repaired on the way: Opportunity Attacks lost the end of its sentence to the Contests page and Two-Weapon Fighting was on the wrong page
  (`rulebook-fixes.json` `_moves` with the new `join`, `rulebook.py`).
- Engine `src/systems/dnd5e/actions.ts` (`actionsOf`), tests `actions.test.ts` (golden fighter, rogue, monk, sorcerer, cleric, conditions, concentration, and a check
  that every table entry still names a feature the sheet can show). UI `components/ActionsTab.tsx`, styles in `src/styles/actions.css`.
- Browser: `node scripts/qa-actions.mjs` (PC + phone, Dark + Light, contrast list, sideways scroll; five characters incl. poisoned + prone + exhaustion and stunned).

## Known limits

- Features that only grant a spell (Armor of Shadows, Misty Visions…) appear through the spell list, not as feature rows.
- Features of levels 11-20 are not in the sheet yet (levels 11-20 task); the table is built to extend by name.
- A name used by two features with different kinds is keyed `Name|Source` (only Psychic Blades so far).
- The sheet's PHB ranger feature is called "Primal Awareness" (the book's name is Primeval Awareness; Primal Awareness is Tasha's replacement): left as is, noted.
- The feedback item (fbmxa856quul2) is left open until the tab is live; then `npm run feedback:fix -- fbmxa856quul2 "<note>"`.
