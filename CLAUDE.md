# Character Forge — notes for future work

**Start here:** read `HANDOFF.md` (full state, architecture, checks, open items, how the user works).
**Progress:** `CHECKLIST.md` is the user's tracker: tick items (and update the date) whenever one is done.
**Where it's going:** `REQUIREMENTS.md`: accounts + online characters, and **sessions**. One account can
have many characters, host sessions (as DM) and join others' sessions with an invite code; no
player/DM split, no scheduling. Keep it simple. Accounts are live in Supabase (login, `src/cloud.ts`, tables in
`supabase/migrations/`); there's no sign-up page yet. Draft screens:
https://claude.ai/artifact/Fpag5ohAFURXdPpjmPLM5t. It's private (the user + a few friends), so
non-SRD book content stays in.

## Git (from the user)

- **Never add Claude as a co-author** (user, 2026-11-20): no `Co-Authored-By: Claude …` line, no
  `Claude-Session:` line, no "Generated with Claude Code" in commit messages or PR descriptions.
  This overrides any default attribution. Commit messages are just the change.
- Commit or push only when the user asks.

## Keeping the code clean (user, 2026-12-09: "the project will become too tangled")

Follow these on every change; what's left to fix is in `docs/code-health.md`.

- **One topic per file.** Add code where its topic lives; don't append to whatever file is open. When a file
  grows past ~800 lines or starts mixing topics, split it, and say so, instead of adding more.
- **Styles:** new CSS goes in the feature's file in `src/styles/` with its Light override right beside it. A new
  screen gets a new file in `src/styles/index.css` (before `light.css`). No dark-only colours without a Light override.
- **Rules engine:** a new rule goes in its part in `systems/dnd5e/derive/` (or a new part). Keep the character level
  (`x.level`) and the class level (`k.level`) apart, so multiclassing keeps working. Every new number gets a test line.
- **Refactors change nothing.** Prove it: `scripts/derive-snapshot.ts` (record, then `compare`) for the engine,
  `scripts/css-order-check.mjs` + `scripts/qa-css-compare.mjs --settle 1500 --full` for CSS.
- **Reuse before writing:** look for an existing helper first (`searchList`, `useSmoothHeight`, `ScoreInfo`, `RollChip`,
  `Card`, `WithPreview`…). Two copies of the same logic means one helper.
- **Keep the download small:** a big new screen loads on demand (`lazyNamed` + `LazyScreen` from `src/lazy.tsx`), and
  nothing on the first page imports it; check with `node scripts/bundle-size.mjs`. Big data is fetched from `public/`.
- **Deploys run the tests:** `npm run build` stops on a failing test. Keep tests free of git-ignored files (`reference/`,
  `.env.local`) and of the network, or the deploy fails.
- **Saved data:** a change to the character format (rename, removal, new meaning) gets a numbered step in
  `systems/dnd5e/migrations.ts` (rules at its top) and a test; a new field only needs its default in `normalizeCharacter`.
- **Done means checked:** `npx tsc --noEmit`, `npm test`, and the feature's browser script (test account) pass
  before saying it's done. Say what couldn't be checked.
- **CLAUDE.md holds rules and where things are,** in a line or two each. Dated history and long write-ups go in
  `HANDOFF.md` or `docs/`.
- **Commits:** one feature or fix per commit (only when the user asks).

## Product direction (from the user — keep following this)

This app should **follow the player as the campaign continues and help them learn the rules**.
It's a companion for the whole campaign, not a one-time sheet builder. So, when adding features:

- **Guide, don't just ask.** Show what changed and why, and explain new features in plain words at the moment they matter.
- **Leveling is a promotion** (and lowering a level the reverse): show the gains or losses, prompt for the new choices, and let any choice be skipped for later.
- **Deferred choices come back** as to-dos on the character until they're done.
- **Natural next steps** in the same spirit: session/level history, resource tracking (slots, sorcery points, rests), in-play reminders and tips.

## UI rules (from the user, 2026-11-11 — follow these for every screen)

The user picked style **"D · Hero Sidebar"** for the whole app (mockups: the "Sorcerer Progression
Tree" canvas artifact, artboards StyleD / AppLibrary / AppSheet / AppCreate).

**Skins** (`src/skins.ts`): Dark and Light, picked with the Dark / Light switch (`SkinPicker`); more may be added.
**Dark is the default** and is the hero look (user, 2026-12-07: the old "Hero" skin was renamed Dark and the original classic Dark removed; a saved
"hero" or removed skin falls back to Dark via `skinOf`). A skin = CSS tokens under `:root[data-theme="<id>"]` + a layout (`data-layout`): "classic"
(top bar) or "hero" (left sidebar: `Editor.tsx` / `Library.tsx` hero branches, `components/Hero.tsx`); **both skins use the hero layout**.
**Light = Dark on parchment** (user, 2026-12-07 "in white"; done 2026-12-08; recoloured 2026-12-08 to beige parchment, option B of `scripts/qa-light-parchment.mjs`, because white burned their eyes; paper picture `src/paper.jpg` from their book page): same layout, menus, screens and phone views, only colours differ, so the
switch only swaps colours and the whole page cross-fades (`SkinPicker` in `components/Brand.tsx`). Light was called Parchment (a saved
"parchment" maps to Light in `skinOf`). Colours come from the tokens under `:root[data-theme="light"]`; places that hard-code Dark colours
(sidebar gradient, gold-on-dark, crest) have `:root[data-theme="light"]` overrides in `src/styles/light.css` or beside the rule. New CSS must not hard-code
dark-only colours without a Light override. Check both looks with `scripts/qa-light-tour.mjs` and `scripts/qa-light-sheet.mjs`
(screenshots + a contrast list for Light). The Progression stage and the map builder follow Light too (the map builder reads `?theme=light`, set in `Workshop.tsx`; edit `scripts/mapicons/builder.html`, then `node scripts/mapicons/sprites.mjs --app`). Only the level-up celebration cards and the damage animations stay dark. Light QA scripts: `qa-light-*.mjs`.
Creation in the hero layout uses `CreationStepper`'s `hero` prop (the character taking shape on the left).
In-play tracking: systems declare `resources(c, d)` pools (5e: spell slots, pact slots refill on a
short rest, sorcery points; `systems/dnd5e/resources.ts`); used amounts live in `character.spent`;
`components/ResourcePips.tsx` shows tappable pips + Short/Long rest (Hero sidebar and 5e Spells tab).
Warnings on the sheet start folded to one line (`startOpen={false}`).
Keep Dark and Light working when changing screens. New screens follow the rules below in
every skin; the Dark skin is the reference look.

**Calm first: don't overwhelm the user when we don't need to.**
1. One main action per screen (the crimson button). Everything else is quieter.
2. Show what matters now; detail is one step away (hover card, expand, "Show all"), at most 2–3
   layers deep, with an obvious "more" link.
3. Show only what the character can use at their current level (at creation: level 1). No greyed-out
   "unlocks at level N" sections and no "coming later" lines (the user asked to remove them).
   One exception (user, 2026-11-16): rule-set pickers show the switched-off rule sets greyed
   with "Coming soon" (only D&D 5e 2014 is available for now; see `REQUIREMENTS.md`).
   Future levels belong only in the progression tree or the folded "What you get at each level".
   Every decision gets help for new players: one plain sentence on what the choice is, a
   "Beginner-friendly" pick, and hover explanations (SubclassPicker, skill hints, ability lines).
4. Choices: suggest 2–3 good picks (tag "Popular" / "Beginner-friendly"), the rest behind "Show all".
   Exception (user, 2026-11-17): no "Beginner-friendly" tags on the class cards (5 of 13 classes is
   clutter); difficulty shows in the class details only. Possible later addition: see CHECKLIST "Later".
   Show progress as counters ("1 of 2 chosen", "0/2").
5. Secondary actions (export, duplicate, PDF, delete) live in a "⋯" menu, not as visible buttons.
6. Squint test: in 3 seconds you can tell the main information and the main action. If not, cut.
7. Explain at the moment it matters: a short tooltip when a feature unlocks or is offered;
   no walls of text, no forced tutorials. Plain words, short sentences, "Tip ·" for advice.
   **Preview before you commit:** when choosing from a list, a sticky panel beside it shows what the
   hovered option changes (dnd5e: `components/Preview.tsx` + `preview.ts` diffDerived; class chart
   from `data2014/profiles.ts`; hexagon `components/Radar.tsx`). After any pick a short "Just changed"
   note lists what it did (`components/JustChanged.tsx`, `GameSystem.describeChange`). Options that
   suit the class get a "Good for <Class>" tag.
7a. **The page never talks about itself** (user, 2026-11-19: "it's like my page is talking to me").
   Never write text about where content came from or who wrote it: no "Its entry in your book",
   "from your books", "in our own words", "in plain words", "summarized", "from Open5e", "saved in
   the app", "this app's list", "the app picks…", "check your book". Just show the content.
   Only exception: the bare licence credit lines (e.g. "Includes material from the System Reference
   Document 5.1 (CC-BY-4.0)."), with nothing added to them. Code comments may say anything.
   Book references are wanted (the user likes them as real proof): "Monster Manual, page 317",
   with no sentence explaining them.

**Layout**
8. Character screens have a left **hero sidebar**: portrait crest with a level ring, name,
   race · class, a "To do" box for pending choices, and the main action (Level up) at the bottom.
   The numbers, resource pips and full summary live in the first tab, **Sheet**
   (`components/SheetTab.tsx`; user request 2026-11-16: it's what a player uses most).
   The library and creation use the same sidebar idea (brand + New character / the hero taking shape + steps).
9. The main area has tabs across the top (active = crimson underline; a gold dot marks a tab with a to-do).
10. No horizontal page scroll. At phone width the sidebar becomes a compact top bar, with a ☰ button
    at its left that slides in the main menu (My characters, Sessions, Wiki; user 2026-11-19).
    Not on character pages (sheet, creation, level up): those keep their own bar with the way back.

**Look**
11. Dark warm base (#110e0c–#1c1815) with texture, never flat: the picked background (Charred page by default); Plain is a faint diagonal pattern
    (repeating 45° lines, ~1.5% white) plus a soft crimson radial glow. Panels #1c1815 / #251f1a,
    borders #3b3027 / #5a4636, radius 10–16 px, soft deep shadows.
12. Colour has meaning: **gold = you can act / progress**, **crimson = current / main action**,
    green = gained/new, plus fixed category colours: core #e8d3a6, origin/subclass #e0485e,
    growth #6fbf73, spells #8fb6e3, class options/metamagic #d4a64a, cantrips/concentration #b9a3e8.
13. **Glow means "act on this now"** and nothing else glows. Filled = you have it; dim outline =
    later ("Lv 6"); faded = not chosen.
14. Type: Cinzel for headings and names, Inter for text. Section labels are small uppercase with
    letter-spacing (11–12 px, #a3927f). Numbers big and bold.
15. Icons: simple line icons (stroke 1.6–2), drawn inline; no emoji.

**Hover cards** (every game term and feature has one)
16. Card: category-coloured top border, title, status line ("You have this" / "Unlocks at level 6" /
    "Choose now"), 1–2 plain sentences, optional "Tip". They must also open on keyboard focus and tap.

**Accessibility**
17. Text contrast ≥ 4.5:1; real buttons and links; colours that must be told apart also differ in lightness or shape.
    **Phones: keep it compact** (user, 2026-12-10: "for my preferences they are even too big"). Only the main action
    (crimson button) is big; secondary buttons, bars, chips and links stay small and tight (about 32–40 px tall is
    fine, small icons and links smaller). Don't grow things to 44 px for the sake of a tap-target rule.

**Platforms**
17a. Everything works on **iPhone (iOS Safari), Android, Windows and Mac** (user, 2026-11-19): plan
    every feature, animation and graphic for all of them. Check WebKit/Safari and touch behaviour
    before relying on a web feature; test with real taps at phone width; say so when something
    couldn't be tested on a platform.

**Motion**
18. **Nothing jumps** (user, 2026-11-19, the race picker): when a pick or hover changes how tall a box
    is, it glides to its new height (~250 ms) and the content below follows smoothly. A panel that
    changes on every hover (previews) only grows, so what's below doesn't bounce up and down.
    Use `useSmoothHeight` (`components/smooth.ts`; `Card`, `WithPreview` and the To do box already
    do). Respect reduced motion (no glide, just the new size).

## Plan in progress (approved by the user 2026-11-10)

- Done: **Books** button on every character (edit allowed books later).
- Done (phase 2): D&D 2014 guided creation from scratch (`systems/dnd5e/creation.tsx`,
  `components/CreationStepper.tsx`), no templates for 2014; all 12 classes + Artificer at level 1
  (`data2014/classes.ts`), PHB + Xanathar's + Tasha's content. Parry is only a saved character.
- Done (phase 3, 2026-11-10): every 2014 class levels 1-5 (`data2014/levels.ts`), ~80 subclasses
  (`data2014/subclasses.ts`), invocations/pact boons/infusions (`data2014/warlock.ts`), 2nd/3rd-level
  spell lists for all classes, Eldritch Knight/Arcane Trickster spellcasting via `Subclass.spell`.
  Tests: `classes2014.test.ts`, `levels2014.test.ts`.
- Later (phase 4): SCAG, Elemental Evil, Volo's, Tome of Foes, Monsters of the Multiverse (replaces
  Volo's/Tome of Foes races), Fizban's, DMG player options. Phase 5: setting books, and moving the
  other rule sets to guided creation.

## Feedback from the user ("fix the feedback")

The app has a Feedback button on every page, also logged out (`src/components/Feedback.tsx`). Notes
are saved online (Supabase table `feedback`, screenshots in the private `feedback` bucket). When
asked to fix the feedback: run `npm run feedback:pull` (writes `feedback/feedback.json`, newest
first, + `feedback/images/`; open images with Read), work through every `status: "open"` item, then
for each run `npm run feedback:fix -- <id> "short note of what changed"` (the sender sees it).
Items marked `local: true` are from before feedback went online: set their status/fixNote in the
JSON by hand. Each item has `note`, `context`, optional `target`, `sender`, `details` (page,
window size, browser, skin). The folder is git-ignored. The scripts log in as the admin with
`CF_ADMIN_EMAIL` / `CF_ADMIN_PASSWORD` from `.env.local`.

**Activity log:** `npm run audit` (last 50), `npm run audit -- <character id>` (one row's history),
`npm run audit -- restore <id>` (prints a deleted character's full row). Written by database
triggers on characters, sessions, session_members, profiles (`audit_log`, admin-only).
**One active login per account:** a fresh login signs out other devices (`claimIfFresh` in
`cloud.ts`, `profiles.active_session`). Don't log into the user's own account in browser tests:
it would log them out. Use the test account (`CF_TEST_EMAIL` / `CF_TEST_PASSWORD` in `.env.local`).

## Dev notes

- Session notes (2026-11-20, REQUIREMENTS 4.8): tabs in `components/NotesTabs.tsx`, the TipTap editor +
  toolbar in `components/NoteEditor.tsx` (lazy-loaded), helpers `src/notes.ts`, table `session_notes`
  (`ensure_session_notes` turns the old `sessions.notes` into "Notes 1"; the old column is a backup, never written).
- Player tracker (2026-11-22): rules in `src/play.ts` (tests `play.test.ts`), UI `components/InPlay.tsx`
  (`PlayHp` in the hero sidebar, `InPlayPanel` on the Sheet), stored as `play` in the character and stripped
  from session copies (`sessionData` in `sessions.ts`). Feature trackers: `systems/dnd5e/resources.ts`
  (`parseUses` reads the data's "uses" text). Session seats follow the character unless the seat is a per-session version (below).
- Greek (2026-11-21): `src/text.ts` (`fold` = case/accent-free, length-keeping; Greek keyboard → Latin for
  invite codes); fonts via `scripts/fetchFonts.py` (Inter Greek subsets, EB Garamond Greek as the fallback
  for Cinzel/Crimson Pro); PDFs switch to Noto TTFs in `public/fonts/pdf` + `@pdf-lib/fontkit` when
  `needsUnicode` (embedded whole: pdf-lib's subsetting garbles these fonts).
- Monster pictures (2026-11-29): `artUrl(slug)` in `monsters.ts` → `public/monster-art/<file>.jpg` (map `src/data/monsterArt.json`),
  shown as `.mon-art` in the `mon-hero has-art` header (`MonsterPage.tsx`, styles beside `.mon-hero`). Pipeline: `scripts/mmart.py`
  (crops from the MM scan) → `mmclean.py` (text out; public-domain plates from `mmart_pd.py` copied unaltered) → `mmart_app.py`.
  Gallery to inspect: `reference/monster-art/index.html` (`mmart_index.py`; git-ignored folder). Crop boxes, hand
  fixes and public-domain picks are kept in `scripts/mmart-data/`. Full write-up: `docs/monster-art.md`.
- **Map builder = Workshop (beta) in the app since 2026-12-02; layers, painted mountains and 84 pieces since 2026-12-09.** Read `docs/map-builder.md` first
  (§0 = how it's wired: `components/Workshop.tsx`, `src/maps.ts`, table/bucket `maps`, the builder in an iframe from
  `public/map-builder/`; edit `scripts/mapicons/builder.html`, then `node scripts/mapicons/sprites.mjs --app`).
  Shortcuts in the demo use `keyOf(e)` (key position, `e.code`): the user types with a Greek layout. Painted style chosen; sprites
  from `scripts/mapicons/` (gen.js builders, sprites.mjs: from above, 8 turns, 1 unit = 10 ft, 70 px a square);
  demo page source `scripts/mapicons/builder.html`, run from `reference/map-symbols/builder/index.html`.
  A quick look at new pieces: `node scripts/mapicons/preview.mjs <ids> --scale=1`. Browser check `node scripts/qa-maplayers.mjs`
  (old maps must look the same; layers; all ready maps build). **Off on phones** (user, 2026-12-10): `usePhone` in `Workshop.tsx`: no New map and no ⋯ menu; a map opens in the view-only `MapViewer.tsx` (drawn by `drawForSession`, 2048 px). Check `node scripts/qa-map-viewer.mjs [light]`.
- Phone tour (2026-12-10): `node scripts/qa-phone-tour.mjs [dark|light]` walks a new player and a DM through the app on an iPhone-sized touch screen (second test account) and lists small tap targets, tiny text and covered buttons; pictures in `test-results/phone-tour/`. On phones the feedback button steps aside while scrolling down, in dialogs and while typing (`useTucked` in `Feedback.tsx`).
- **Maps in sessions (2026-12-10):** plan and status `docs/maps-in-sessions.md`. Grid rules `src/grid.ts`, data + Realtime `src/board.ts` (tables
  `session_maps` / `session_boards` / `session_tokens` / `session_areas`; players never receive hidden rows, move only via `move_my_token`),
  UI `components/SessionMap.tsx` (DM Map tab), `PlayerBoard.tsx`, `useBoard.ts`, `Board.tsx` + its layers (`BoardAreas`, `BoardFog`, `BoardSight`, `BoardNotes`, `BoardDrawings`) and panels (`AreaPanel`, `FogPanel`, `SightPanel`, `PenPanel`, `BoardMonsters`); sight rules `src/vision.ts`, drawings `src/boardDrawings.ts`; DM notes come from the Workshop map (`loadNotes`, builder tool K, `scripts/qa-map-notes.mjs`). Browser check `node scripts/qa-session-map.mjs [light] [phone]`
  (needs `CF_TEST2_EMAIL` / `CF_TEST2_PASSWORD`, the second test account, as the player).
  **Thin walls** (2026-12-10): walls on the lines between squares, `src/edges.ts` (`stepOpen`, `fitsBetween`, `sightCrosses`), used by `grid.ts` and `vision.ts`;
  taken from the Workshop map's wall pieces by `src/workshopWalls.ts`, saved as `session_maps.walls` (migration `20261211_board_walls.sql`; old maps fill in on first open). The DM's painted walls (`blocked`) stay separate.
  Tool panels go in Board's `panel` slot (between toolbar and map, `useSmoothHeight`). Escape: `components/useEscape.ts` (return false = nothing to close, let the next one have it).
- **Levels 6–10 (done 2026-12-03, user's request):** plan, book notes and per-task write-ups in `docs/levels-6-10.md`.
  Class tables `data2014/tables.ts` (`TABLE_MAX_LEVEL`); features 6–10 `data2014/features610.ts` (merged by `with610` in
  `data2014/classes.ts`, also 7th/9th subclass spells); 4th/5th spells `data2014/spells45.ts`. Tests `levels610.test.ts`,
  `levels10golden.test.ts`, `tables2014.test.ts`, `spells45.test.ts`; browser `scripts/qa-classes610.mjs`, `qa-tree610.mjs`.
  Book extract: `python scripts/levels610extract.py` → `reference/books/levels6-10.md` (OCR: confirm on the page image).
- **Levels 11–20 (2026-12-26):** `docs/levels-11-20.md`. Features `data2014/features1120.ts`; words and uses that change with the level
  `data2014/grow.ts` (show a feature with `textAt` / `usesAt`, never `f.text` alone); 6th–9th spells `data2014/spells69.ts` from
  `scripts/spells69.py` + `spells69desc.py`; cards `components/HighLevelCards.tsx`. Tests `features1120.test.ts`, browser `scripts/qa-levels20.mjs [base] [phone] [light]`.
  `derive-snapshot.ts compare --each` lists every changed value.
- Inspiration + bonus feats (2026-12-04, user): `Character.inspiration` / `bonusFeats` (`BonusFeat`, `bonusFeatCount` in
  `dnd5e/character.ts`; on the character, not in `play`, so session copies and the DM see them). Bonus feats join the feat list in
  derive (`FeatEntry.bonus`, section `bonus-feats`); UI `BonusFeats` in `AbilitiesTab.tsx`, `Inspiration` in `Summary.tsx`.
  Sessions: `sessions.bonus_feats` (migration `20261204_bonus_feats.sql`; reads fall back without it), `featGap` in `sessions.ts`,
  `GameSystem.bonusFeats`; DM stepper / `FeatWarn` in `Party.tsx`, join note in `JoinDialog`, the to-do from `bonusFeatRules`
  (App → Editor). Browser check: `node scripts/qa-bonusfeats.mjs`.
- Classes to 20 in the Wiki (2026-12-07, Wiki task 5, all 126 sections; typed parts in `scripts/classtyped.py`): class tables `src/data/classTables.json`
  (`scripts/classtables.py`), book text `class:` / `sub:` / `opt:` keys in `public/wiki-text-2014.json` by `scripts/classtext.py`
  (PDF line reader `scripts/phbpages.py` for PHB, TCE and XGE; fixes `classtext-fixes.json`; spell tables `classSpellTables.ts`).
  What's left: `docs/wiki-complete.md` task 5. Write regex code with the Edit tool, not heredocs.
- Monster Manual beyond the SRD (2026-12-05, Wiki task 3): `public/mm-monsters.json` (111 stat blocks, `book: "MM"`) loaded beside
  `srd-monsters.json` by `monstersFile` in `lookup.ts`. Made by `scripts/mmblocks.py` → `mmocr.py` (second reading of each box) →
  `mmparse.py` (+ hand fixes `mmparse-fixes.json`); write-up in `docs/wiki-complete.md` task 3. Pictures for 107 of them (crops in `scripts/mmart-data/map.txt`).
- Typo-tolerant search (2026-11-29): use `searchList` / `searchFilter` / `findRanges` from `src/search.ts` for any
  new search box (exact matches first, else the closest typo matches; first field = the name ranks first).
- Monster spells (2026-11-21, REQUIREMENTS 4.9): parsing + builds + the book check in `src/monsterSpells.ts`,
  UI `components/MonsterSpells.tsx` (SpellSections / SpellsBox), build picker `components/MonsterBuilds.tsx`,
  table `monster_builds`; encounter lines carry `build`/`spells`, fighters carry `spells`/`used`.
- Spell rolls (2026-11-22): character Spells tab chips from `spellDiceBits` / `spellAttackRoll`
  (`dnd5e/rollSpecs.ts`; one d20 chip per spell, on its row); Wiki/Lookup spell text from
  `spellTextRolls` (`src/dice/rollText.ts`). The Wiki spell list = SRD file + the 2014 book spells it
  lacks (`withBookSpells`, `bookSpell` in `src/lookup.ts`).
- Per-session versions (2026-11-24): `session_members.version` (migration `20261124_session_versions.sql`;
  `selectMembers` in `sessions.ts` falls back when the column is missing). A version seat's `data`/`pending`/
  `books` are its own sheet; the player's trackers for it live in `character.versionPlay[seatId]` (stripped by
  `sessionData`). App.tsx builds the shown record and routes saves; UI `components/Versions.tsx`
  (`VersionPicker` in the hero sidebar / classic bar, `VersionStrip` above the tabs). Join asks copy/version only
  when the character already plays elsewhere (`JoinDialog`, `setSeatVersion`).
- Dice at the table (2026-11-24): table `session_rolls` (migration `20261124_session_rolls.sql`; a new roll deletes
  that session's rolls older than 12 h), helpers `src/rolls.ts`. `DiceProvider.share()` (Dice.tsx) hands every
  finished roll to the player's session page while it's open; UI `components/TableDice.tsx` (`PlayerTable`,
  `HostRolls`, `useTableRolls` polls every 5 s); per system `GameSystem.TableRolls` (dnd5e `components/TableRolls.tsx`).
- Damage animations (2026-11-25, replaced the CSS/SVG version): GSAP stories + one shared WebGL context.
  `src/dice/fxEngine.ts` (`runFx`: waits for the host's full size, plays or shows the held picture; one WebGL
  context draws every effect and copies it onto each host's 2D canvas), `fxShaders.ts` (GLSL; never reversed
  `smoothstep`, use `sstep`; never `distance * step(…)`; no `fract(sin(…) * 43758…)` hash: phone GPUs compute
  `sin` of big numbers coarsely and the noise turns into stripes, use the sine-free `hash`/`hash2` already there), `fxStories.ts` (one per type, `"fire:melee"`-style
  keys for how it was dealt), component `components/DamageFx.tsx` (`fxTypeOf`), styles `src/damageFx.css`
  (type colours `.lf-<type>`). Copied from the mockup canvas (page "Damage animations", boards "Every damage
  type" / "How it was dealt"; their files `project/DamageAll.dc.html`, `DamageDeliv.dc.html` hold the same code).
  How damage was dealt: `RollSpec.via` (`Via` in `dice/roll.ts`; `viaOfText` in `rollText.ts`, `Attack.via`
  in derive, `spellVia`), sent as `session_rolls.via` (migration `20261125_session_rolls_via.sql`;
  `rolls.ts` falls back without it). Used by `RollLine` (TableDice.tsx, `FX_ROWS`) and the result card (Dice.tsx).
  Check animations by recording them (web-motion skill) before showing the user.
- Progression tree (2026-11-25): the **Progression** tab right after Sheet (`GameSystem.Progress`, dnd5e
  `components/ProgressionTab.tsx`). Content per character from the class data in `dnd5e/tree/build.ts` (rows 1–5, at
  most 4 steps a row, choices picked in the panel via `pickPatch`; tests `tree/tree.test.ts`), each class's look in
  `tree/looks.ts`, motion in `tree/fx.ts` (one WebGL canvas behind the tree + GSAP level-up stories, the "Level up!"
  card, the final-level story for Sorcerer/Fighter/Wizard at the class's top level), GLSL in `tree/shaders.ts`, styles
  `src/tree.css`. Layout: one trunk up the middle, steps branch left/right, a second step on a side hangs off the first.
  A level-up (Editor `closeDialog`) switches to the tab and passes `celebrate`; LevelChange's `celebrated` skips its
  "Welcome to level N" page. Copied from the mockup canvas https://claude.ai/artifact/EELKVpJ2uGxC75wo1evU4Z
  (boards "Class trees, all 13 classes" and "Final level up story"). WebGL contexts are released only once their
  canvas has left the page (StrictMode mounts twice; a lost context can't be reused).
- **Phone GPU check** (2026-11-25, after the tree's fire striped on the user's Android phone): desktop GPUs do
  shader maths exactly, phones don't. `src/shaders.phone.test.ts` (in `npm test`, or `npm run test:phone`) draws every
  WebGL effect in Chrome twice, SwiftShader (exact) vs ANGLE on Vulkan (`--use-angle=vulkan`: the RTX 3060 then does
  phone-like looser maths, half-precision mediump), and fails when they differ; a control scene (the old sine hash)
  proves the phone mode still works. Pictures of failures in `test-results/phone-gpu/` (`PHONE_GPU_SAVE=1`: all).
  `PHONE_GPU_OLD=1` adds older phones without highp: most effects fail that today (would need a noise texture).
  Needs Chrome + a Vulkan GPU (puppeteer-core), else skipped. For screenshots/recordings of the real app, also run
  Chrome with `--use-angle=vulkan`: it reproduced the user's phone bug on the live site. Not a model of iPhones.
- Score breakdowns (2026-12-08/09, user feedback): `Derived.breakdowns` and the `info` on each save, skill, attack and resource pool (`Breakdown` in `systems/types.ts`, built in `derive.ts` / `resources.ts` next to each calculation; `breakdowns.test.ts` checks every card adds up to the number beside it). The (i) card is `components/ScoreInfo.tsx`: `Stat`, ability tiles, saves, skills, attacks, passives, spell DC / attack, `Counter` (spell limits), weight carried and capacity, pool names; hero HP through `TableCard.hpInfo`. **Rollable numbers get one too** (user, 2026-12-09: "not obsessing over them to be non-rollable"): the (i) is always a sibling of the roll button, never inside it (a button can't sit in a button; `.stat-wrap`, `.ability > .score-info`, `.score-info.inline`). A new number on the sheet gets a card built from its parts, and a test line in `checkAll`. Browser check `node scripts/qa-scoreinfo.mjs` (taps on a phone: the (i) opens a card without rolling, the chip next to it still rolls).
- **Skill granted twice** (2026-12-25): a clash with a class pick is repicked in `ClassSkillsAgain`; one between fixed sources (race + background) gets any other skill, `Character.skillSwaps` (`derive/skills.ts` → `Derived.skillClashes`, card `SkillSwap` in `SkillsTab.tsx`, tests `skillSwap.test.ts`). `Derived.noClass` = creation before a class: `cls` is a placeholder, show "—". Check `node scripts/qa-creation-fixes.mjs [light] [phone]`.
- **Easter eggs in Settings** (2026-12-25): `docs/easter-eggs.md`; `src/eggs/` (`find.ts` = where they hide, the rest loads on demand), the admin's song `components/SongRow.tsx`, bucket `egg-song`. Check `node scripts/qa-eggs.mjs [phone] [light]`; browser tests fake pointer lock, the real one takes the user's cursor.
- **Wiki, DM section** (2026-12-26, visible to everyone): the DM's pages of `src/data/ruleBook.json` by topic, `src/dmTopics.ts` (a new page needs a topic there or it lands in Rules), `components/WikiDm.tsx`. Random tables roll: `src/rollTable.ts`, `components/RollTable.tsx` (`SpellParts` with `rolls`). Check `node scripts/qa-wiki-dm.mjs [phone] [light]`.
- **Over a limit** (2026-12-22): a check that asks to remove something carries `info: overLimit(…)` (`derive/overLimit.ts`), shown as the (i) on its to-do. A new limit needs one and a line in `overLimit.test.ts`. Check `node scripts/qa-todo-why.mjs [light] [phone]`.
- Help me choose, class step (2026-12-09, `docs/choose-helper-plan.md`): Aldric the innkeeper. Questions + scoring `data2014/helper.ts`
  (tests `helper.test.ts`), the talk `components/Innkeeper.tsx` (on demand from `ClassPicker`) with `src/innkeeper.css` and the layers in
  `public/innkeeper/` (bg, counter, him, lids as webp + a 112 px face; cut from the painting by `reference/innkeeper/layers/layers.py`,
  git-ignored, then converted to webp by hand). No talking mouth (user's choice). Browser check `node scripts/qa-helper.mjs`.
  Subclasses: questions + profiles `data2014/subclassHelper.ts` (tests `subclassHelper.test.ts`; a new subclass needs a profile),
  the strip `components/AldricStrip.tsx` in `SubclassPicker` (creation and level-up). Answers saved in `Character.helper`.
  Races: `data2014/raceHelper.ts` (tests `raceHelper.test.ts`; a new race needs a profile), the same strip in `SpeciesTab`.
- **Alive** (2026-12-22, `docs/alive-plan.md`): small motions `src/alive.ts` (`play`, `pop`, `Tick`, `useCascade`…; all off with reduced motion), empty-screen lines `src/voice.tsx`, `Embers.tsx`, `RaceMarks.tsx`, styles `src/styles/alive.css` (`.class-look`). Browser check `node scripts/qa-alive.mjs [light] [phone] [still] [rec]`. Hover, class icons, crest moods (`src/mood.ts`), spell effects and table seats: `src/hover.ts`, `hover.css`, `crestLife.css`; check `node scripts/qa-hover.mjs [light] [still] [rec]`.
- **Settings** (2026-12-22, `docs/alive-plan.md`): `components/Settings.tsx`. Look is per device (`src/look.ts`: theme, Dark background, motion), Dice and play follow the account (`src/playSettings.ts`, `profiles.settings`). Motion in JS asks `still()` / `calm()` from `look.ts`, never `matchMedia`; a CSS animation that runs by itself goes in the Calm list of `styles/motion.css`. Dark's sidebars and panels use `--side-fill` / `--panel-fill` (`styles/backgrounds.css`). Check `node scripts/qa-settings.mjs [phone]`.
- Hit points (2026-12-09, user): every level from 2nd adds the **average** by default; `Character.hpRolls[l-2]` (0/missing = average) holds a roll the player chose to make for that level (class tab, "I rolled instead"; `Derived.hpRolled`). Each level-up carries an optional `N:hp` note. Old saves: `normalizeCharacter` drops `hpMethod` ("average" → no rolls). Tests `hitpoints.test.ts`, browser `node scripts/qa-hp.mjs`.
- **Open Ability Score Improvements** (2026-12-10, Chrome QA): a level-up marks each ASI it reaches as open (`Character.asiOpen`, keys `asiKey("fighter", 4)`, set by `promote` in `progression.ts`); an open ASI adds nothing (`feats.ts`) until a pick on the Abilities tab, "keep this one", or Done on its level-up step (`Unlock.onDone`) clears it. Old saves have none open. Tests `asiOpen.test.ts`, browser `node scripts/qa-asi-later.mjs [light] [phone]` (also the multiclass spell DC banner and Hit Dice by size, `hitDiceLeft` in `play.ts`).
- Actions tab (2026-12-08, user feedback; plan and status `docs/actions-tab.md`): `systems/dnd5e/actions.ts` (`actionsOf`) builds the rows, UI `components/ActionsTab.tsx`, right after Sheet (`afterSheet` on the tab). What each feature is on a turn comes from `data2014/actionKinds.ts`, generated by `python scripts/actionkinds.py --emit` from the book text plus `scripts/actionkinds-fixes.json` (a new feature or a rename: run `npx vite-node scripts/actionkinds_dump.ts > scripts/out/features.json` first; `actions.test.ts` fails when an entry names a feature that is gone). Standard actions in `standardActions.ts` (`--emit-standard`). Browser check `node scripts/qa-actions.mjs`.
- Sessions (2026-11-22): `sessions.level` (host picks it; join/swap set `level_award` when it differs);
  name and level edit in place in the session side panel (`SessionName`, `SessionLevel` in `Sessions.tsx`).
- Sheet tab layout (2026-11-23): `GameSystem.SheetNumbers` (dnd5e: `SheetNumbers` in `Summary.tsx`) shows the key
  numbers at the top; `Summary` with `inSheet` leaves them out and merges saving throws into the ability tiles.
  Conditions / exhaustion / concentration live in `StatusDialog` (`InPlay.tsx`), opened from the Status line.
  Phones: `.char-side` (hero sidebar) scrolls away, `.char-main > .tabs` is sticky.
- **Book text, page by page** (2026-11-24): `reference/books/<PHB|XGE|TCE|MM|DMG>.md` (and `.pages.json`) hold
  every page's cleaned OCR text under its printed page number (`python scripts/bookextract.py`). Look things up
  there first, not in the PDFs. Not hand-checked: confirm tables and numbers on the page image before using them.
  Pages: XGE/TCE/MM = PDF page − 1, DMG = PDF page; the PHB scan lacks 22 art pages, offsets in `PHB_OFFSETS`.
- 4th/5th-level spells (2026-12-03): `data2014/spells45.ts` is generated by `python scripts/spells45.py` (names in
  `scripts/spells45-names.txt`); see `docs/levels-6-10.md` task 3 for the text pipeline changes.
- Full spell text (2026-11-23): `src/spellText.ts` loads `public/spell-text-2014.json` (364 spells since 2026-12-03; SRD
  spells = SRD text, the 90 others = the books, OCR cleaned + hand fixes checked on the page images;
  PHB pages unknown: the scan lacks ~28 pages and prints no numbers). Rendered by
  `components/SpellParts.tsx` (paragraphs, bullets, tables, stat blocks) in the Spells tab (2014) and Wiki.
- Spells with no effect on a monster (2026-11-23): `src/spellImmunity.ts` (rules from each spell's text,
  plus the condition-immunity rule), shown folded on the monster page (`NoEffectSpells`).
- **Security headers** (2026-12-10): `scripts/headers.mjs` writes `dist/_headers` after `vite build` (Cloudflare Pages: a strict Content-Security-Policy, only this site + Supabase; the map builder's inline scripts allowed by their hash, worked out at build). A new outside address (fonts, images, an API) must be added there or it's blocked. Check: `node scripts/serve-headers.mjs 4174`, then `node scripts/qa-headers.mjs` and `node scripts/qa-session-map.mjs http://localhost:4174`.
- **App size** (2026-12-10, user): − / + in Settings → Look (`src/uiSize.ts`): CSS `zoom` on the page, 80–120%, saved in localStorage. Two rules follow: **write `vh` / `vw` as `calc(100vh / var(--z, 1))`** (zoom scales screen units too), and **pointer maths divides screen pixels by the zoom** (`zoomOf` / `local` in `Board.tsx`). The map builder always runs at 100%. Check: `node scripts/qa-session-map.mjs size=1.2` (and `phone size=0.85`). Not tested on a real iPhone.
- **Hover → Tap:** help text that says "Hover…" uses `hoverOr(hoverText, tapText)` from `src/pointer.ts`; on touch screens a tap usually picks too, so the tap text says so.
- **No regex lookbehind** (`(?<=…)`, `(?<!…)`) in app code: Safari before 16.4 fails to parse the
  whole module. Use `\b` or capture groups.
- Portraits (2026-11-20): `portrait` on every character = a 256 px JPEG data URL (`src/portrait.ts`, crop dialog
  `components/Portrait.tsx`), shown by `Crest`'s `portrait` prop; session summaries carry it (`session_roster`).
- Dice (2026-11-19): `src/dice/` (roll maths `roll.ts`, the canvas 3D table `engine.ts`, stat-block
  text → rolls `rollText.ts`); `components/Dice.tsx` (provider in `main.tsx`, `RollChip` only rolls
  inside a `RollScope`: character tabs, monster pages, the Wiki). Sheet roll specs: `dnd5e/rollSpecs.ts`.
- Wiki (`components/Wiki.tsx`, `src/wiki.ts`) reuses `Lookup` (`only="spell" | "monster"`). Items:
  `src/items.ts` reads `public/srd-items.json` (rebuild: `npx vite-node scripts/fetchItems.ts`) plus
  Xanathar's / Tasha's items written in our own words (`src/bookItems.ts`).
- Nothing loads from outside but Supabase (user, 2026-11-19: "download everything that we use"):
  SRD monsters and spells `public/srd-monsters.json` / `srd-spells.json` (`npx vite-node
  scripts/fetchSrd.ts`), fonts `public/fonts` + `src/fonts.css` (`python scripts/fetchFonts.py`).
  New Open5e queries can take minutes, so never fetch from it at runtime. Magic item effects from item
  names: `dnd5e/magicItems.ts` (inventory `equipped` missing = worn, `attuned`).

- **Styles (2026-12-09): one file per feature in `src/styles/`**, imported in cascade order by `src/styles/index.css`
  (`src/styles.css` is gone). New CSS goes in its feature's file with its Light override beside it; a new screen gets a
  new file in `index.css` (before `light.css`). Moving rules between files can change which rule wins: check with
  `node scripts/css-order-check.mjs <old.css> src/styles/index.css --strict` and `scripts/qa-css-compare.mjs` (see `docs/code-health.md`).
- **The 5e rules engine is split into parts** (2026-12-09): `derive.ts` builds a context and calls one part per topic in
  `systems/dnd5e/derive/` (abilities, skills, hitPoints, spellcasting, attacks…). Parts take the class as a `ClassView`
  (`derive/context.ts`) and keep the character level (`x.level`) apart from the class level (`k.level`), ready for
  multiclassing. Before an engine refactor run `npx vite-node scripts/derive-snapshot.ts` (records 793 sheets), after it
  `… derive-snapshot.ts compare` (must report 0 differ). What else is worth fixing: `docs/code-health.md`.
- **Multiclassing (2014, 2026-12-10):** status and design in `docs/multiclassing.md` §5. Saved as `classOrder` (class of each
  level) + `multi[classId]` (an added class's picks, same field names); helpers `systems/dnd5e/multiclass.ts` (`asClass`,
  `classPatch`, `classDerived`, `mergeSlots`), tables `data2014/multiclass.ts`. Engine parts take `more` (added classes);
  `Derived.classes` per class. An added class's section ids start with its id (`rogue-expertise`). UI: `ClassCards.tsx`,
  `SpellsMulti.tsx`, `ClassChoice.tsx`. Session switch `sessions.allow_multiclass`. Tests `multiclass.test.ts`, browser
  `node scripts/qa-multiclass.mjs [light] [phone]`. New engine code: compare single-class sheets with
  `derive-snapshot.ts compare --new-fields-ok` (a new output field isn't a change).
- D&D 5e classes share one shape (`data/classes.ts` → `ClassDef`); the engine (`derive.ts`,
  `progression.ts`) works from it, so a new class is data plus its level-1 choices.
- Each rule set is a plugin under `src/systems/<id>/` implementing `GameSystem` (`src/systems/types.ts`), registered in `src/systems/registry.ts`.
- Level-up/down flows use each system's `progression` (snapshot, featuresAt, unlocksAt, demote).
- `npm test` runs golden tests for every system; keep them passing and add cases when rules change.
- **Game content comes from the user's books or the user** (user, 2026-11-19): use `reference/books/`
  (PHB, XGE, TCE, Monster Manual, Dungeon Master's Guide + `DMG.raw.txt`); if something isn't
  there, ask the user for it. Never fill gaps from memory or other sources.
- Rules data provenance:
  - Pathfinder 2e: checked against Archives of Nethys.
  - D&D 3.5: written from memory of the SRD (unverified; SRD sites blocked automated reads).
  - D&D 5e: short summaries (`desc`) plus, for 2014 spells, the full book text. 2014 data checked against the SRD 5.1 (CC-BY-4.0) on
    2026-11-10: `npx vite-node scripts/dump2014.ts > app.json`, then
    `python scripts/srdcheck.py srd_raw.txt app.json` (srd_raw.txt = `pdftotext SRD_CC_v5.1.pdf`).
    Spells, spell lists, classes (levels 1-5), races, weapons and armor matched after fixes.
    Shillelagh / Plant Growth flags are known false positives. Xanathar's/Tasha's content is unverified.
    Watch out: 2014 spells built with `from()` inherit 2024 values; override where 2014 differs.
  - The user's own copies of PHB 2014, Xanathar's and Tasha's are in `reference/books/` (PDF + text,
    git-ignored). **Book text may go into the app** (user, 2026-11-23: legally bought copies, a private
    app that makes no money): e.g. full spell text in `public/spell-text-2014.json`
    (`scripts/spelltext.py` + `spelltextclean.py` + hand fixes `spelltext-fixes.json`). They're scans: the text has OCR typos
    ("ld6" = 1d6, "ll" = 1d10, split words), so check mismatches against the PDF page.
    `npx vite-node scripts/bookcoverage.ts` confirms every app item exists in its book (663/663).
    `python scripts/bookcheck.py app.json` compares spell stat lines with the books. 2026-11-10: all
    254 spells verified (229 by script, 25 by reading the page images); only Revivify was wrong.
    Class spell lists (levels 0-3) verified the same day: `scripts/listcheck.py` (PHB, by script),
    `scripts/listcheck_xge.py` and `scripts/listcheck_tce.py` (lists typed from the book pages).
    Fixed: Melf's Minute Meteors (wizard), Tasha's additions for druid/ranger/wizard, artificer 3rd level.
    Subclass spells (`scripts/subclasscheck.py`, 45 subclasses), subclass feature levels
    (`scripts/featurelevels.py`) and scaling class numbers verified too. Added from that check:
    College of Swords scimitar, Bladesinging weapon pick, Kensei weapons (proficient + monk weapons,
    one melee + one ranged), Phantom's Whispers of the Dead skill, Lay on Hands pool size.
    Not modelled (no effect on numbers): subclass tool choices (Battle Master artisan's tool, Kensei
    calligrapher's/painter's supplies, Mastermind gaming set).
    Feats (`scripts/featcheck.py`: ability increases, prerequisites), invocations, infusions,
    fighting styles and backgrounds verified 2026-11-10. Added: 6 invocations (Cloak of Flies, Gift of
    the Ever-Living Ones, Maddening Hex, Tomb of Levistus, Far Scribe, Undying Servitude; `hex`
    prerequisite) and the Armor of Magical Strength infusion. The 2014 data is now fully cross-checked
    against PHB/XGE/TCE for levels 1-5.
