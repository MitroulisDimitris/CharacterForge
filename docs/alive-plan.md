# Making the app feel "alive" (picks built 2026-12-22; second round built the same day)

The user compared the app with https://dividethatbill.com/ ("it just feels alive compared to mine, why?").
This note keeps the analysis and the plan so it can be picked up later.

## What that site does (read with a headless browser on 2026-12-09; only the first screen was seen)

- About 25 animations run with no input: eight emoji stickers drift, the headline gradient slides, the "63 features" tag has a
  moving rainbow background, the feature card floats, starburst badges spin (text counter-rotates), the main button pulses and
  shines, a marquee scrolls further down.
- Staggered entrances (headline, subtitle, button fade up one after another; the card zooms in).
- A personality: playful copy, a rating widget, a chunky arcade-style button.
- Everything slightly off-axis (tilted stickers, tags, badges) and layered with strong shadows.
- Bright, saturated colour and big heavy type.

## Why the app feels still

Nearly all motion is a reaction (hover cards, height glides, level-up stories): between clicks nothing moves. The UI rules
(calm first, "glow means act now") and the dark muted palette add to it. That suits a campaign tool, but reads as static.
The site is a marketing page: copy its mechanisms, not its volume. It must stay inside the UI rules in `CLAUDE.md`
(calm first; rule 13: glow means "act on this now"; rule 18: nothing jumps; 17a: iPhone/Android/Windows/Mac).

## Ideas, in the order to try them

1. **Respond to input with physical feedback** (cheapest, fits a calm tool): ability scores count up/tick when they change,
   the level ring fills with a small overshoot, buttons press down, HP pips pop, chosen cards "stamp" in.
2. **One ambient motion per screen, never more**: slow embers/dust rising behind the hero sidebar in the class colour, a faint
   candle flicker or slow shimmer on the crest / level ring. The Progression tree already has WebGL (`dnd5e/tree/fx.ts`); reuse
   it, don't add a second per-class WebGL layer.
3. **Staggered entrances** when a step or tab changes: cards and class/race options fade up in a short cascade.
4. **A voice in empty and success moments**: plain DM-style lines ("No spells yet. The wizard's book is open."). Not text about
   the page itself (rule 7a).
5. **Make main actions feel like objects**: e.g. a wax-seal "Finish character", a dice tray that bounces (the 3D dice exist).
6. **A little imperfection**: slightly tilted wax seals, class stamps and badges instead of a strict grid.
7. **Retheme the screen by class/race** (ties to the lore work in `docs/lore-plan.md`: the heritage ring and mark on `Crest`,
   class colour): reuse one existing class-colour source (Hero ICONS / `CLASS_PROFILES.color` / `tree/looks.ts`), don't add a fourth.

Proposed first step: a small "life pass" of items 1–3. The user was asked whether to build it directly or first mock it up as a
canvas to pick what feels right. **Answer (2026-12-22): mockups for all seven.** Canvas:
https://claude.ai/artifact/KgaQEAU7qCF8Wc2KBFKAnA (one board per idea; each has Today / Quiet / Medium / Strong and Dark / Light).
Next: the user picks a strength per idea, then build. 

**The user's picks (comments on the canvas, 2026-12-22):**
1. Touch: **Medium**, but the spell slots **Quiet** (read from where the comment was pinned).
2. Background: **embers** in the class colour, growing from Quiet at level 1 to Strong at the top level (10 today).
3. Cascade: **Medium**.
4. Voice: To do **dramatic**, the other five **warm / funny**. Several lines per screen that alternate, never only one.
5. Objects (wax seal, dice tray, candle): **dropped, all three** (confirmed 2026-12-22).
6. Crooked: only the **New** tag, and **Level up ready** only for a level the DM awarded in a session (`level_award`). No stamps,
   no tickets, no tilted cards. **New** goes away the first time the character is opened after it was made.
7. Class and race look: **Medium**.

## Built (2026-12-22)

Code: `src/alive.ts` (press, pop, count, `Tick`, cascade, stamp, tags, `emberLook`), `src/voice.tsx` (lines), `components/Embers.tsx`,
`components/RaceMarks.tsx`, `src/styles/alive.css`. Tests `src/alive.test.ts`; browser check `node scripts/qa-alive.mjs [light] [phone] [still] [rec]`.
- The class colour comes from `classColor` in `Hero.tsx`, the race's from `RACE_LOOK` in `lore.ts`.
- Embers and class look are on the character's page only (not creation, library or sessions). No race marks on phones (the crest is too small).
- **New** is remembered per device (localStorage), not on the account.
- **Level up ready** (My characters): joining a session leaves a suggestion in the same `level_award` field, always the session's own level,
  so an award equal to the session's level doesn't get the tag (`dmAwarded`); the To do box still shows it.

## Second round of mockups (2026-12-22, "more on hover animations and more alive elements")

Same canvas, page **Hover and more life**, boards 8–13: cards that notice the pointer (Lift / Tilt / Torchlight / Shine), class icons that move,
buttons and small things on hover, the crest showing the hero's condition, spells waking in their element, the session table reacting to rolls.

**The user's final word (2026-12-22), all built:**
- 8: **Torchlight** on the pick-one grids (class, race, background, subclass), **Lift** on cards that open something (My characters, sessions,
  maps, Wiki sections), no Tilt. Nothing extra on phones.
- 9: moving class icons **only when pointing at the icon** (first "don't add", then "add them on hover").
- 10: all nine small things.
- 11: Raging clearly visible but no trembling, Close to death a **calm double beat**, **no Resting**.
- 12: spells in their element, inked colours on parchment. 13: the table on game night.

Code: `src/hover.ts` (torchlight, tab line), `src/styles/hover.css`, `components/HoverBits.tsx`, `components/ClassIcon.tsx` (icons in moving parts),
`src/mood.ts` + `src/styles/crestLife.css`, `src/spellElement.ts` + `components/ElementFx.tsx` + `src/spellFx.ts` (loaded on the first hover),
`components/Seat.tsx` (rolls, damage and newcomers at the table). Browser check `node scripts/qa-hover.mjs [light] [still] [rec]` (second test account = the DM).
- One mood at a time, the most urgent: close to death (a quarter or less) > poisoned > raging > concentrating > hurt (half or less) > inspired > fine.
- Raging is `play.rage`: starts when a use of Rage is spent; ends with End in the Status dialog, at 0 HP, with a rest, or by taking the use back.
- Players still see only their own rolls; the DM sees everyone's pop up on the Party tab.
- `setRage` is in `mood.ts`, not `play.ts`: play.ts leads back to the rules engine (combat → cloud → registry) and breaks the tests' imports.

## Dark theme refresh (2026-12-22, "it feels empty and plain compared to the light"): all three wanted, as options in Settings

Same canvas, page **Dark theme**, boards 14–16: real screens with charred parchment (recommended), old leather or a dungeon wall. Sources (textures drawn by
`tex.py`, the styles laid over the app, the screenshot script) in `reference/dark-theme/` (git-ignored). After the pick: move the css into the tokens of
`skins.css` and the sidebar rules (`hero.css`, `alive.css`), the picture into `src/`, check contrast, creation, dialogs, phones, Progression.

**Answer (2026-12-22): "i like them all, we'll add them as options in the settings".** There's no settings page yet, so it comes first: mockup on the
same canvas, page **Settings**, boards 17 (PC, clickable), 18 (phone), 19 (what could go in it). Proposed: Look (theme incl. Match device, background
Charred page / Old leather / Dungeon wall / Plain, app size, motion Full / Calm / Off), Dice and play (3D dice or numbers only, average or rolled hit points,
books for new characters, keep the screen on), Account (name, password, a copy of all characters, log out). Later: sounds, feet or metres, delete
account, change email. Textures and the board source are in `reference/dark-theme/`.

**Built (2026-12-22):** everything proposed, not the "later" list. Charred page is the default; Look stays on the device, Dice and play follow the account.
- Page `components/Settings.tsx` (loads when opened), `styles/settings.css`; the button is `SettingsLink` in `MainMenu.tsx`, on the main screens, not on character pages.
- `src/look.ts`: theme (incl. Match device), `data-bg`, `data-motion`, and the only motion checks for JavaScript: `still()` (Off, or the device asks) and `calm()`
  (Calm or Off: nothing by itself). CSS side: `styles/motion.css`; **a new animation that runs by itself goes in its Calm list.**
- `styles/backgrounds.css`: each background is a picture + tokens. Sidebars and panels read `--side-fill`, `--side-glow`, `--panel-fill`; unset = Plain.
- `src/playSettings.ts`: device copy + `profiles.settings` (migration `20261222_profile_settings.sql`). Without the column they stay on the device; changes made
  before it ran are sent up at the next login.
- Roll for hit points: `Unlock.whenRolling` turns the level-up note into a step with a Roll button; Done without rolling keeps the average.
- Keep the screen on: `src/keepAwake.ts`, on touch screens, on a session's page and on a sheet opened from it.
- Save a copy: `backupOf` / `parseImportFile` in `storage.ts`; Import on My characters reads both kinds of file.
- Check: `node scripts/qa-settings.mjs [phone]` (also measures contrast on each background's real pixels).

## Rules for doing it

- Record each animation frame by frame before showing it (web-motion skill; see the "record animations" memory note).
- Respect `prefers-reduced-motion` (no glide, no ambient loops).
- Check Dark and Light, 1370 px and 390 px, no horizontal scroll; phones must not slow down (phone GPU test
  `npm run test:phone` for anything WebGL).
- Ambient loops pause when the tab is hidden and are never on the character sheet's numbers while the player is rolling.
