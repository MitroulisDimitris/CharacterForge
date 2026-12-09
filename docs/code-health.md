# Code health: what's worth fixing

Written 2026-12-09 after a review of the whole repo (the worry: "the project will become too tangled
and unoptimized as we add more code"). In short, the structure is sound. Rules are data, each rule set is a
plugin, and tests guard the engine. A few files and habits were growing in ways that get harder to undo the
longer they wait. They are listed here in order, with what was done and what is left.

## 1. The rules engine: `deriveCharacter` split into parts (done 2026-12-09)

**Was:** `src/systems/dnd5e/derive.ts`, one ~1,500-line function that computed everything on the sheet
(abilities, saves, skills, HP, AC, spells, attacks, features, carrying, warnings). Every new rule went
into it, and multiclassing would have meant touching almost every line, because "the class" and "the
character's level" were the same thing everywhere.

**Now:** `derive.ts` (~200 lines) builds a context and calls one part per topic, in the original order
(warnings keep their order):

| Part | File in `src/systems/dnd5e/derive/` |
| --- | --- |
| shared context, `ClassView`, `classViews`, `classPicks` | `context.ts` |
| constants and small types (point buy, `SpellRow`, `Attack`, `FeatEntry`…) | `types.ts` |
| feats and ASIs | `feats.ts` |
| worn and attuned items | `items.ts` |
| ability scores | `abilities.ts` |
| armour and weapon proficiencies | `proficiencies.ts` |
| skills and saving throws | `skills.ts` |
| languages | `languages.ts` |
| hit points | `hitPoints.ts` |
| AC, speed, initiative | `defense.ts` |
| spellcasting | `spellcasting.ts` |
| attacks | `attacks.ts` |
| features and traits | `features.ts` |
| carrying | `carrying.ts` |
| passive checks | `checks.ts` |

**Ready for multiclassing.** The parts never read "the class" directly; they get `ClassView`s
(`{ def, level, subclass, active, option }`, built by `classViews(c, R)`). Today that is always one view
with `level` = the character's level. Two levels are kept apart everywhere:

- **character level** (`x.level` in the context): proficiency bonus, cantrip damage, species traits and race
  spells, feats' level checks;
- **class level** (`k.level` on a view): class features, ASI levels (`asiLevels(k.def.id)` by class level),
  subclass HP bonus, hit dice.

To add multiclassing: store the classes on the character (`docs/multiclassing.md`), return one view per
class from `classViews`, and in `derive.ts` (the `// multiclass:` comment) call the class parts once per
view and combine what adds up per class (hit dice and HP, the multiclass spell slot table, proficiencies
a second class grants).

**How to check an engine change gives the same numbers:** `npx vite-node scripts/derive-snapshot.ts`
records the full derived sheet of 793 characters (every 2014 class and subclass at several levels, rotating
races, backgrounds, feats, items, HP rolls, exhaustion, choices; PHB-only variants; a 2024 sorcerer) into
`scripts/out/derive-snapshot.json`. Make the change, then `npx vite-node scripts/derive-snapshot.ts compare`
lists every character whose sheet changed. Run it before refactoring the engine (record) and after (compare).
The split was checked this way: 793 characters, 0 differences.

## 2. Styles: `styles.css` split into one file per feature (done 2026-12-09)

**Was:** `src/styles.css`, ~12,500 lines in one file, with Light overrides at the end and later "fix"
blocks for the same screen spread through it, so changing a screen meant searching the whole file.

**Now:** `src/styles/`, imported in order by `src/styles/index.css` (Vite joins them into one file at build).
One file per screen or feature (`sheet.css`, `creation.css`, `wiki.css`, `sessions.css`, `dice.css`,
`lore.css`…), plus `theme.css` (colour tokens), `base.css` (buttons, inputs, cards), `layout.css`, `skins.css`
(Dark skin overrides, skin switch), `light.css` (Light overrides). Each file starts with a line on what it holds.

**Rule from now on:** new CSS goes into its feature's file, with its Light override (`:root[data-theme="light"] …`)
right beside the rule. A new screen gets its own file, added to `index.css` before `light.css`.

**Order matters.** In CSS, when two rules of equal weight set the same property on one element, the later
one wins. Moving rules between files can flip which one wins. The split was checked two ways:

- `node scripts/css-order-check.mjs <old.css> src/styles/index.css --strict` lists rules that changed order
  and style the same element in two places (0 left). Against the old `styles.css` (`git show c43246c:src/styles.css`, the last version)
  it reports "missing 1": the Light tokens, whose `url("./paper.jpg")` became `url("../paper.jpg")` in the folder.
- `node scripts/qa-css-compare.mjs <old.css> <new.css>` opens the app (test account) and compares every
  element's computed style with the old and the new CSS, Dark and Light, PC and phone: My characters,
  the menu, feedback, Sessions and a session's tabs, every Wiki section and an entry, Workshop, two characters
  on every tab, level up, and each creation step. Build both CSS files with `npx vite build`. Pass
  `--pairs <file>` (from `css-order-check.mjs … --json <file>`) to also list which flagged rule pairs really
  meet on one element. Use `--settle 1500 --full`: without the wait, height glides and fonts still loading
  show up as differences; `--full` lists every element and property; `--only <regex>` limits it to some screens.

Result 2026-12-09 (227 screens, `--settle 1500 --full`): the only elements that differ are the "Just changed"
note, which removes itself during the wait; no other element differs in any property. None of the 532 flagged
rule pairs meet on an element. Moves needed for that: the phone menu drawer rules went to `hero.css` (after
`.hero-side`), the Sheet tab's dice bar to `sheet.css`, and the order of the files in `index.css`.

## 3. Download size (done 2026-12-09)

**Was:** one script of 1,940 KB (573 KB compressed) before the first page could show, with every screen in it.
**Now:** 1,222 KB (360 KB compressed), 37% less. Measure with `node scripts/bundle-size.mjs` (what the first page
loads, what loads later, the biggest parts).

- **Screens load when opened** (`src/lazy.tsx`: `lazyNamed`, `LazyScreen`): the Wiki (with Lookup, monster pages,
  items), the session page (encounters, combat, notes, party, table dice), the Workshop and map editor, the
  Progression tab (tree, WebGL, GSAP), and the damage animations (GSAP, shaders; the plain total shows until they
  load). The note editor and the PDF export already did.
- To keep a screen out of the first download, nothing on the first page may import it. So the library's pieces of
  the session code moved to `components/SessionDialogs.tsx` (Sessions section, Host and Join dialogs, `FeatStepper`),
  and the damage type list to `dice/fxTypes.ts`.
- **D&D 3.5 and Pathfinder 2e** load only when an older character or session uses one (`loadSystems` in
  `systems/registry.ts`, called by App after loading the library). The pickers use the name list `SYSTEM_LIST`.
- **After a deploy** the old script files are gone: a page left open that then opens a screen gets an error.
  `reloadOnStaleChunk` (main.tsx) reloads once; if it still fails, `LazyScreen` shows a Reload box, not a blank page.
- **Browser check:** `node scripts/qa-lazy.mjs` on a production build (`npm run build`, then `npx vite preview --port 4173`):
  the library loads none of the on-demand files; the Wiki, a monster page, the Workshop, a hosted test session, the
  Progression tab and a fire damage roll each load theirs, on PC and phone, with no page errors; a file gone after a
  deploy reloads once, then shows the Reload box. 18 of 18 passed on 2026-12-09.
- Left as they are: React, Supabase (login needs it) and the 5e rules data (every character card uses it).
- **Rule:** a big new screen is loaded with `lazyNamed` and wrapped in `LazyScreen`; check with `bundle-size.mjs`
  that it left the first load. Vite's dev server doesn't split code: check lazy loading on a build (`vite preview`).

## 4. Saved data: versioned migrations (done 2026-12-09)

Every saved character carries `schema` (its format version; 2 since the first save). `src/systems/dnd5e/migrations.ts`
holds numbered steps (`STEPS`, now 2 → 3: `hpMethod` dropped); `normalizeCharacter` runs the steps from the save's
version up to `SCHEMA_VERSION` (3), then fills in defaults for missing fields. Steps are pure and idempotent; a save
from a newer copy of the app is left as it is. Session seats and per-session versions go through the same `normalize`.
Rules for new steps are at the top of `migrations.ts` (only shape changes get a step; never rename `name` or
`level`, the database reads them). Tests: `migrations.test.ts`.

## 5. Housekeeping (small, any time)

- ~~Deploys don't run the tests~~ (done 2026-12-09): `npm run build` = type check, `npm run test:deploy` (every test
  but the phone-GPU one, which needs Chrome and a GPU), then the build. A failing test stops the deploy (checked
  with a planted failing test on a clean copy of the repo, Node 22 like Cloudflare). `npm run build:only` skips tests.
- **CLAUDE.md is turning into a changelog** (~330 lines of dated notes). Move the dated "Dev notes" to
  `HANDOFF.md` or `docs/`, and keep CLAUDE.md to rules and where things are.
- ~~`package.json` description~~ (said "Character builder for a 2024-rules Sorcerer, levels 1-5"; fixed 2026-12-09).
- **Smaller commits.** Several commits bundle unrelated features; one feature or fix per commit makes
  `git log` / `git bisect` useful when something breaks.
