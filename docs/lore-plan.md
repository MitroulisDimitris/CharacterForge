# Lore: let players feel what they play

User request (2026-12-09): the player should "feel" the class or race before choosing it. No recapture of the books:
the text is already in `reference/books/<BOOK>.pages.json`; the work is building clean entries from it.

## Steps

1. **Player lore from the PHB — done (2026-12-09).** `python scripts/lore_phb.py --write` → `public/lore-2014.json`
   (9 races pp.18–43, 12 classes pp.46–112; `--raw`, `--unknown` for checks; test `src/lore.test.ts`).
   Entry shape: races = `quote` + `by` (epigraph), `intro`, `sections[{head, parts}]`, `names{intro, lists[{label, names}]}`
   (`sections` also hold sidebars such as "Haughty but Gracious" and the human ethnicities);
   classes = `scenes` (the three opening scenes), `intro`, `sections` (ends with "Creating a X" and "Quick Build").
   Text cleaning: kerning splits joined by vocabulary counts, hyphen/dash fixes from the PDF, `SOFT` hand fixes, slips
   (`SLIPS`: "Liriel"), `LOST_HEADS` (a heading the text layer dropped: Warlock "Delvers into Secrets"),
   page-break continuations re-attached. Subraces (dwarf 2, elf 3, halfling 2, gnome 2): `subraces{intro, list[{name, parts}]}` on the race entry, the lore paragraphs only,
   taken from the Wiki race text (`WIKI_RACE`/`subraces()` in `lore_phb.py`); later books' subraces come with their books. Quotes were checked against the page images; remaining rare words listed by `--unknown` are real words.
2. **Wiki.** Class and race pages show lore first (scenes/quote, intro, sections), rules after.
3. **Creation.** Hovering a race/class card shows its opening scene; picking opens a folded "Meet the X" panel
   (the sections, "Creating a X" questions).
4. **Details step.** The "Creating a ___" questions sit beside the backstory box; "Suggest a name" draws from the race's name lists
   (`names.lists`; human = the ethnicity lists, half-elf = elf or human lists, half-orc = human or orc lists).
5. **Level-up / Progression.** Reuse the class scene and "Creating" text in the header.
6. **Pictures.** Classes done 2026-12-09 (user: classes only for now): `scripts/classart.py` cuts a head-and-torso portrait from each PHB class opener (artificer: Tasha's p. 9, turned grey) into `public/class-art/<id>.jpg` (boxes picked on a gridded render); `LoreSpark`'s `image` shows it beside the one-line summary (Light skin multiplies it onto the parchment). Races: not wanted yet. **Decision 2026-12-09:** the book crops looked wrong to the user in creation, so the class step uses tinted line icons (`public/class-icons/<id>.svg`, game-icons.net by Delapouite and Lorc, CC BY 3.0, credit line under the class list; `LoreSpark`'s `icon` prop) and the Wiki class list and page header show the same icon in place of the generic shield (user, 2026-12-09: small icons, not the big image; the book crops in `public/class-art/` are no longer shown anywhere). Mockup with the four options: https://claude.ai/artifact/3Vg9VvSDdL4VgfMdaH8H4B.
   Ask the user before doing this.
7. **Monster Manual lore (added 2026-12-09).** The 433 stat blocks carry rules only. From `MM.pages.json`:
   - the descriptive text per monster (the paragraphs under each stat block: habits, society, lore);
   - group introductions (dragons, giants, demons, devils, lycanthropes … ) shown on the group's Wiki page and at the top of each member;
   - **lair actions and regional effects** (30 and 16 pages mention them; they follow the stat block and are not in the parsed blocks),
     shown as folded sections on the monster page for the DM.
   Same method as step 1: build entries from the existing text, check against page images, one JSON (`public/lore-mm.json`) keyed by monster slug,
   a test for floors (every monster with a lair in the book has `lair`), Wiki display first.

## Order

1 (done) → 2 → 3 → 4 → 5; step 7 can run in parallel with 2 (different data); 6 waits for the user's answer.

## Mockup (2026-12-09)

Canvas "Lore in CharacterForge": https://claude.ai/artifact/CBTQqnXpu3zNAFgphwFNjB — the idea (Spark / Scene / Story), the Class, Race and
Details steps and the Wiki class page with the lore added (clickable), the feel of each class (12) and race (9), and the sheet + level-up.
Screenshots of the real pages it copies: `node scripts/qa-lore-shots.mjs` → `test-results/lore-shots/`.
Class look = `tree/looks.ts` (colour, node shape, glow, tagline); the race tints and marks are new design choices, not from the book.
