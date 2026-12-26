# The Wiki: everything from the books, filterable by book (plan, 2026-12-03)

The user asked (2026-12-03): add **everything from the books** to the Wiki, and let **every section be filtered by
book** ("look something up only from the PHB"). Book text may go in the app (private, legally bought copies; see memory
"book text allowed"). Sources: `reference/books/<PHB|XGE|TCE|MM|DMG>.md` (cleaned OCR, printed pages) and the PDFs for
page images. Rule as always: content from the books only, tables and numbers checked on the page image.

## Where the Wiki stands (2026-12-03)

| Section | Now | Missing |
|---|---|---|
| Spells | SRD file (all levels, SRD wording for 6th–9th) + every PHB/XGE/TCE spell to 5th with book text | Non-SRD spells of 6th–9th (Xanathar's, Tasha's, a few PHB); book text for the SRD's 6th–9th |
| Monsters | 322 SRD monsters with Monster Manual page and art | The rest of the Monster Manual |
| Items | 474 SRD items + Xanathar's/Tasha's items (short write-ups, `bookItems.ts`) | DMG magic items outside the SRD; book text for XGE/TCE items |
| Classes | Features to 5th (6–10 coming with `docs/levels-6-10.md`), subclass summaries | Levels 11–20; full feature text |
| Races, backgrounds, feats | PHB + XGE + TCE, short summaries | Full book text |
| Rules | Conditions, exhaustion, basics, combat, resting (summaries) | The rules chapters themselves (PHB ch. 7–10, DMG, XGE/TCE rules) |
| DM material | — | DMG tables and tools (traps, diseases, poisons, madness, downtime, treasure), XGE DM tools, TCE puzzles / sidekicks |

## Tasks (in order)

1. **Book filter in every section.** A "Book" chip row (All · PHB · XGE · TCE · MM · DMG, only the books that section
   has) next to the existing chips, combined with search and the other filters; remembered per section; counts per book.
   Every entry needs its book: SRD spells → PHB (`spell-pages-2014.json` already places them), SRD monsters → MM
   (`mmPages.json`), SRD items → PHB (equipment) or DMG (magic items, page map to build), app data has `book`.
   Calm-first: one row of chips, the current book shown on each card as it is now.
2. **Spells 6th–9th.** Every non-SRD 6th–9th spell from PHB/XGE/TCE with book text (same pipeline as task 3 of the
   levels plan: `scripts/spelltext.py` + `spelltextclean.py` + hand fixes on the pages), and book text for the SRD ones.
   On characters too since 2026-12-26 (`docs/levels-11-20.md`).
3. **The whole Monster Manual.** Every stat block from `MM.md`, parsed and checked against the page images (the biggest
   task: OCR'd stat blocks), art and pages with the existing pipeline (`docs/monster-art.md`), plus spells for
   spellcasting monsters (`monsterSpells.ts`). Split by letter range.
4. **Items from the DMG and full text for XGE/TCE items.** Every DMG magic item (rarity, attunement, book text, page),
   Xanathar's common magic items and Tasha's items with book text instead of the write-ups; PHB equipment checked complete.
5. **Classes to 20 in the Wiki.** Full feature text from the books for levels 1–20 and every subclass (Wiki pages only;
   characters stop where the app's levels stop). Reuses the extraction from `docs/levels-6-10.md`.
6. **Races, backgrounds, feats in full.** Book text beside the summaries.
7. **Rules.** PHB chapters 7–10 (ability checks, adventuring, combat, spellcasting), XGE and TCE rule sections, DMG
   optional rules, as Rules pages with search.
8. **DM material.** DMG chapters (traps, diseases, poisons, madness, objects, downtime, treasure tables), XGE DM tools
   (random encounters, traps, downtime, names), TCE (puzzles, sidekicks, supernatural regions) as a "Running the game"
   group in Rules or its own section.
### Task 8 status (2026-12-08)

- **8.3 Running the Game: done** (26 pages, `Running the Game (DMG)`, DMG pp. 235-262): table rules, role of dice, ability checks / attack rolls and saves / DCs /
  proficiency / advantage / inspiration, resolution, exploration, social interaction, objects, combat tools (improvising damage, areas of effect, mobs, miniatures,
  reaction timing), chases, siege equipment, diseases, poisons, madness (short-, long-term and indefinite tables), experience points.
- **8.1 Adventure Environments: done** (29 pages, `Adventure Environments (DMG)`, pp. 99-124): dungeons (location, creator, purpose, history, inhabitants, features,
  hazards), wilderness (travel, mapping, survival, hazards, foraging, becoming lost), settlements and random buildings, urban encounters, unusual environments, the sea,
  the sky, traps and the sample traps.
- **8.2 Between Adventures + Treasure: done** (2026-12-08): `Between Adventures (DMG)` (14 pages, pp. 125-131: linking adventures, campaign tracking, recurring
  expenses, downtime activities, building a stronghold, carousing, crafting a magic item, gaining renown, sacred rites, running a business, selling magic items, sowing
  rumors, training, creating downtime activities) and `Treasure (DMG)` (pp. 133-149 and 214-232: types of treasure, random treasure, individual treasure and treasure hoard
  tables, gemstones, art objects, magic item rarity / buying / identifying / attunement / cursed items / categories / wearing and wielding / resilience, special features
  (creator, history, minor property, quirk tables), the random magic item tables A-I, sentient items, artifacts and their property tables, other rewards, supernatural gifts,
  marks of prestige, titles, epic boons). The text layer of pp. 126-131 loses the first letters of many lines, so the prose and tables there, the treasure tables of
  pp. 136-149, the artifact property tables and the sentient item tables were typed from the page images (`rulebook_dmg2_fixes.py` `page` / `table` operations and
  `rulebook_dmg2_treasure.py`); the d-table row-count test checks every d-table. Not in the Wiki: the DMG's sample sentient items and sample artifacts (Blackrazor, Moonblade,
  Axe of the Dwarvish Lords, Book of Vile Darkness, Eye and Hand of Vecna, Orb of Dragonkind, Wand of Orcus: the first two and Vecna's are in Items already, the rest are not),
  the magic item descriptions (task 4), the chapter 7 intro (drop cap). In the 11-16 hoard table the scan shows "11-12" where the rows need "10-12" (a highlight lies over the
  "10"): typed as 10-12.
- **8.6 Xanathar's DM tools: done** (2026-12-08, 47 pages in the chapter `DM Tools (Xanathar's)`; 283 Rules pages in all). Prose comes from the text copy of the book
  (`reference/books/XGE.full.txt`, cut into pages by `scripts/xge86.py` `SECTIONS`, paragraphs by `scripts/txtbook.py`); fixes are in `scripts/rulebook_dmg2_fixes86.py`
  (typed tables in `scripts/xge86_tables.py`, the magic item tables in `scripts/xge86_items_data.py`, typed from the page images and checked against the text copy's spelling).
  Pages: encounter building (+ the Multiple Monsters tables), quick matchups, random encounters intro, 11 terrain pages with the 42 d100 tables (`scripts/xge86_enc.py`: ranges
  read again from a narrow zoom-4 strip of each range column, text from the page OCR boxes, `verify()` demands 01 to 00 without gaps; 7 rows lost lines or ranges were fixed by hand
  against the images, listed in `ROW_FIXES` / `ROW_INSERT` / `RANGE_FIXES`), traps (simple, example, designing, complex, example, designing, defeating), downtime revisited, rivals, every downtime
  activity with its tables (buying, carousing, crafting, crime, gambling, pit fighting, relaxation, religious service, research, scribing, selling, training, work), awarding magic items,
  the 9 magic item tables (344 rows), recharging without a dawn, Appendix A (4 pages) and Appendix B names (2 pages, 55 lists of 50: `scripts/xge86_names.py` reads the OCR boxes,
  `xge86_names_fix.py` has the hand fixes found by comparing with the images and the text copy). The XGE Common Magic Items descriptions are not repeated (in Items). Browser: `node scripts/qa-xge86.mjs`.
  Checked: the d-table row-sum test, the ranges of every encounter table, name lists alphabetical and 50 long, the magic item tables against the page images; **not** read word by word against
  the scan: the prose of the traps, rivals, downtime and appendix pages (txt copy, OCR slips possible).
- **8.7 Tasha's DM tools: done** (2026-12-08, 50 pages; 333 Rules pages in all). Four chapters: `Group Patrons (Tasha's)` (pp. 83-103: how patrons work, the 8 patrons each with its
  Types / Perks / Contact / Roles / Quests tables, being your own patron), `Session Zero and Sidekicks (Tasha's)` (the chapter intro, session zero, sidekicks, the Expert / Spellcaster /
  Warrior classes with their level tables), `DM Tools (Tasha's)` (parleying with 14 "Monsters' Desires" tables, environmental hazards, supernatural regions: Blessed Radiance, Far Realm,
  Haunted, Infested, Mirror Zone, Psychic Resonance, Unraveling Magic with their d100 tables; magical phenomena: Eldritch Storms, Emotional Echoes, Enchanted Springs, Magic Mushrooms,
  Mimic Colonies with the Juvenile Mimic stat block, Primal Fruit, Unearthly Roads; natural hazards) and `Puzzles (Tasha's)` (the intro, 13 puzzles, the handouts that are text:
  the word search, the Four by Four grid, the Material Components lists). There is no "Magical Contagions" in Tasha's (the contents list "Magical Phenomena"). Text from
  `reference/books/TCE.full.txt`: `scripts/tce87.py` (`SECTIONS` = id, name, chapter, printed page, txt lines; `read_table` reads the numbered d-tables line by line; `d100_table` /
  `region_table` / `numbered_table` build the effects tables: rows from the paragraphs after the heading, ranges from the "01-06" tokens the text copy scatters over the columns, lost tokens
  filled in when the neighbours' step allows, a few ranges and splits read off the page images: `REGIONS` / `NUMBERED`; `SLIPS` = scan slips, `CUTS` / `TAILS` = table cells printed beside the
  prose), fixes in `scripts/rulebook_dmg2_fixes87.py` (typed tables in `scripts/tce87_tables.py`), `python scripts/tce87_show.py [id ...]` builds and prints the pages,
  `python scripts/tce87_vocab.py` lists words that appear once in all the book text (scan slips; most are real rare words). New fix operations in `rulebook_dmg2.py`: `after`, `before`,
  `splitre`, `dropif`, `subif`. Browser: `node scripts/qa-tce87.mjs`. Page numbers checked against the second OCR (`TCE.pages.json`).
  Checked: every d-table has its die's number of rows; the d100 tables run 01 to 00 with a row for every range (rows of Far Realm, Haunted, Infested and Unraveling Magic checked
  on the page images); the sidekick level tables, the Juvenile Mimic and the three typed handouts read off the pages. **Not** read word by word against the scan: the prose
  (txt copy; the slip list was checked). **Not in the Wiki:** the pictures of the handouts (keys, island map, elemental tiles) and the solution diagrams 4.1-4.4 (word-search
  solution, Four by Four, island route, Material Components lines); the Exact Change solution square (diagram 4.5) is typed.
- **Task 9 follow-up: 41 introduction and class-extra pages** (2026-12-09). `scripts/rulebook_extras.py` builds them from the books' text files (`reference/books/<BOOK>.pages.json`) with the DMG op engine;
  the page specs are in `scripts/rulebook_extras_pages.py` (`paragraph()` pulls a whole paragraph by its first words, `("page", [...])` lists a page's parts, `soft()` fixes OCR slips). `python scripts/rulebook_extras.py [--show <id>] [--write]`;
  `--write` merges into `ruleBook.json` / `wiki-text-2014.json` without touching the other pages (a full `rulebook.py --write` keeps them too). Unknown-word check: `scripts/extras_unknown.py`; page pictures: `scripts/book_img.py <BOOK> <pdf page>`.
  Pages: Tasha's 3 (chip Tasha's Rules), PHB Introduction 5 + Step-by-Step Characters 8 (the Ability Score Summary, modifier, point cost and advancement tables typed), DMG Introduction 4 (Know Your Players lists typed from the page),
  Monster Manual Introduction 19 (Size, Hit Dice by Size, Proficiency Bonus by CR and XP by CR tables typed). Book code `MM` now has a label in `bookLabel`. Prose not read word by word against the scan.
- **8.5 DMG worlds, adventures, NPCs: done** (2026-12-09, 87 pages in four chapters `A World of Your Own (DMG)` pp. 9-40, `Creating a Multiverse (DMG)` pp. 41-68, `Creating Adventures (DMG)` pp. 69-88, `Creating NPCs (DMG)` pp. 89-97; 444 Rules pages in all).
  Built by the same page reader (`rulebook.py` `CHAPTERS`); fixes in `scripts/rulebook_dmg2_fixes85.py` (`OPS` per page, `IDS` list; shared `HEADFIX` / `DASHFIX`), typed tables from the page images
  (Calendar of Harptos, outer-plane alignments, random encounter and adventure tables, XP budgets, NPC traits, villain tables, Larva stat block). Dev helpers: `dmg85_run.py`, `dmg85_show.py`,
  `dmg85_junk.py`, `dmg85_scan.py`, `dmg85_img.py`. Prose not read word by word against the scan. **Not in the Wiki:** maps, art, the god symbols picture.
- **8.4 DMG workshop and appendices: done** (2026-12-08, 24 pages in three chapters `Workshop (DMG)` pp. 273-289, `Random Dungeons (DMG)` pp. 290-301 and `Monster Lists (DMG)`
  pp. 302-309; 357 Rules pages in all). The text layer of these pages is readable but has scan slips; the page reader (`rulebook.py` `CHAPTERS`) builds them like 8.1-8.3, fixes are in
  `scripts/rulebook_dmg2_fixes84.py` (typed tables in `scripts/dmg84_tables.py`, from the page images: the Monster Statistics by Challenge Rating table, hit dice, NPC Features, spell damage,
  power by rarity, spell points, every dungeon purpose table, the general features / furnishings / religious / mage / utensils tables, the forest and grassland lists, the by-CR lists).
  `python scripts/dmg84_show.py [id ...]` builds and prints the pages (`--slips`, `--vocab` list scan slips). New fix operations: `resubif`, `joinlower`, `func`, `append`.
  "Substituting Class Features" is its own page (the reader dropped it from "Modifying a Class" otherwise). The Monster Features table sits on "NPC Stat Blocks and Monster Features",
  where the book prints it (pp. 280-281). Browser: `node scripts/qa-dmg84.mjs`. Checked: the d-table row-count test, the typed tables and the Monster Features, trap, trick, noise and book tables
  against the page images, the word counts of every page against the page reader's text (nothing lost). **Not** read word by word against the scan: the prose (slip lists checked).
  Not done: Appendix C (maps, p. 310) and Appendix D (p. 311+).
- **How 8.3 / 8.1 were made.** `phbpages.page_lines` (DMG pages outside 263-273) takes the shaded tables from `scripts/dmgtables.py` (PyMuPDF `find_tables` for the place,
  the words for the cells, `fix_digits` for "ll" = 11), `rulebook.py` lists the pages (`CHAPTERS`), `rulebook_dmg2.py` + `rulebook_dmg2_fixes.py` correct what the scan
  reader got wrong (operations `sub`, `bul`, `join`, `splithead`, `table`, `dtable`, ... documented at the top of `rulebook_dmg2.py`; `python scripts/_autofix.py "<chapter>"`
  drops fixes the reader no longer needs), `rulebook_review.py <ids>` prints a built page for proofreading against the page image, `rulebook_suspect.py` lists leftover scan
  marks, `ocrwarm.py DMG a b` fills the second-reading cache for a range (a page takes ~1 min the first time). Browser: `node scripts/qa-dmrules.mjs` (PC + phone).
- **Checked by Claude, not by a script:** the typed tables (Ability Checks, Map Travel Pace, Tracking DCs, Conversation Reaction, Mob Attacks, Short-Term Madness,
  Random Encounters at Sea, Airborne and Waterborne Vehicles, Underwater Encounter Distance, Damage Severity, Food and Water Needs, Foraging DCs) and the chase,
  poison and madness tables against the page images; the other tables come from the text layer with digits repaired and are checked by the d-table row-count test only.
  Prose slips were fixed where the second reading or a visible mark showed one; the pages were not read word by word against the scan. Not in the Wiki on purpose:
  the chapter 8 intro (drop cap), pictures, "The Sky" text that exists in the text layer but not on the printed page (random encounters in the air).

### Task 8 plan (2026-12-08): DM material

**Where it goes.** Same pipeline and the same Wiki place as task 7: Rules pages (`src/data/ruleBook.json` + `rule:bk-<id>` in
`wiki-text-2014.json`, built by `scripts/rulebook.py`), in new chapters of the Rules chip row, each with its book chip (DMG / XGE / TCE) and
page line. No new screen. Tables of dice (d100, d20, d12...) are `{"table": ...}` blocks; the Wiki already scrolls wide tables on phones.
Not repeated: the DMG's magic items (done in task 4), the optional rules (7.9), Xanathar's rules chapter (7.8), the planes pages of the PHB.
Open question for the user: should these pages be visible to players too (it is a private table) or only to someone who hosts a session
(traps, puzzles and monster lists spoil things)? Default if not answered: visible to everyone, nothing hidden.

**Method (as 7.8 / 7.9, and as for the three DMG pages typed on 2026-12-08).** (1) list each book's headings with printed pages from the PDF
outline / `<BOOK>.md` and cut them into pages at the book's sub-headings; (2) `rulebook.py` reads the text layer; the second reading settles OCR
(`classtext.settle`); (3) every table and every page whose text layer is jumbled is read from a 300-dpi crop of the page image and typed in
`scripts/rulebook_<book>_typed.py` (or taken from the book's text file when that reads cleanly); (4) Claude re-reads each typed table against
the crop, the user spot-checks; (5) `--write`, `ruleBook.test.ts` (counts only go up), `scripts/qa-rules.mjs` on PC and phone.

| Sub-task | Pages (printed) | Content | Size | Pages in the Wiki (est.) |
|---|---|---|---|---|
| 8.1 DMG adventure environments | 99-124 | Dungeons (doors, hazards, ...), Wilderness and Wilderness Survival (foraging, navigation, getting lost, weather), Settlements, Urban Encounters, Unusual Environments, Traps (sample traps with their tables) | mostly text, 4-5 tables | ~25 |
| 8.2 DMG between adventures + treasure | 125-134, 227-232 | Linking adventures, Campaign tracking, Recurring Expenses, Downtime Activities, Types of Treasure, Random Treasure tables (individual / hoards by CR, d100), Other Rewards (supernatural gifts, epic boons, strongholds, charms) | big d100 tables: typed and re-read | ~20 |
| 8.3 DMG running the game | 235-262 | Table Rules, Role of Dice, Using Ability Scores, Exploration, Social Interaction, Objects (AC / HP tables), Combat extras, Chases (tables), Siege Equipment, Diseases, Poisons, Madness (3 tables), Experience Points | text + about 12 tables (chases, objects, poisons, madness) | ~25 |
| 8.4 DMG workshop + appendices | 273-289, 290-309 | Creating a Monster (the CR / HP / damage tables), Creating a Spell, a Magic Item, New Character Options; Appendix A Random Dungeons (d20 tables), Appendix B Monster Lists (by environment, by CR) | the table-heaviest part | ~25 |
| 8.5 DMG worlds, adventures, NPCs | 9-98 | Gods of your world, Settlements, Factions, Magic in your world, Campaign events, Adventure types, Random encounters, NPC design (traits and tables), Villains, Villainous class options | text, 20+ tables of random bits | ~35 |
| 8.6 Xanathar's DM tools | 85-... (ch. 2 second half), App. A and B | Encounter Building (Quick Matchups), Random Encounters by terrain (8 tables), Traps Revisited, Downtime Revisited, Awarding Magic Items, Shared Campaigns, Random Names (App. B: per race, d20 / d12 tables) | tables everywhere | ~25 |
| 8.7 Tasha's DM tools | 84-103, 140-193 | Group Patrons (7 patrons + own patron), Session Zero, Sidekicks (3 types, level tables), Parleying with Monsters, Environmental Hazards (supernatural regions, magical contagions), Puzzles (+ 12 handouts: images, left as a note) | text + tables | ~30 |

Total about 185 pages on top of the 132 rules pages, so the Rules chip row grows by 6-8 chapters: Adventure Environments, Between Adventures, Treasure,
Running the Game, Creating Things, Worlds and Adventures, Random Tables (Xanathar's, Names), Group Patrons and Sidekicks. If the row gets too long
(it is already 14 chips), regroup: a second row "DM" under the "Player" chapters. Decide with the user when 8.1 is shown.

**Order and why.** 8.3 first (Diseases, Poisons, Madness, Chases are looked up mid-game, so they are the most useful), then 8.1 (traps, survival),
8.2 (downtime and treasure), 8.6 and 8.7 (Xanathar's and Tasha's tools), 8.4, 8.5 last (large and used while preparing, not at the table).
Each sub-task ends with: counts test raised, `qa-rules.mjs` browser round, CHECKLIST tick, a list of typed pages for the user to spot-check.

**Risks.** (1) The DMG scan's text layer is unreadable on some pages (as pp. 267-268): budget a pass of page-image typing for the d100 and
monster-list tables. (2) Appendix B monster lists could link to the Monsters section instead of copying names; only names the app has link,
the rest stay plain text. (3) Puzzle handouts and maps are pictures: not copied (note "see the book"). (4) Page numbers: DMG = PDF page,
XGE/TCE = PDF page - 1.

9. **Coverage check.** A script per book that lists every heading of the kinds above in `<BOOK>.md` and reports what the
   Wiki lacks; run after each task; a test that the Wiki's counts per book don't drop.

Order: 1 first (small, useful at once), then 2, 4, 6, 7 (text work), 3 and 8 (large), 5 with or after the levels plan.
Each task ends with the checks, a browser round, and a tick in `CHECKLIST.md`.

## Done

### Task 1 (2026-12-04): book filter

- `src/wikiBooks.ts`: `WikiBook` (PHB, XGE, TCE, MM, DMG), `bookCode` (data codes and reference lines → book), `bookCounts`,
  the remembered pick per section (`cf.wiki.book.<section>`, localStorage in try/catch). `components/BookChips.tsx`: `useBook` +
  `BookChips` (hidden when a section has one book; the picked book stays shown at 0 when a search finds nothing in it).
- Where the book comes from: local entries (`WikiEntry.book`) from the data's `book`, else their reference (`refBookOf` in
  `wikiRefs.ts`: rules and conditions → PHB); spells from `Spell.book` ("Player's Handbook, page 157"); monsters all MM for now
  (so no chip row yet); items from `Item.source`. Counts follow the search and the other filters.
- Items: the old multi-pick book filter under "More filters" is gone; the chip row replaces it.
- Tests `src/wikiBooks.test.ts` (every entry and spell has a book; spell counts per book only grow). Browser
  `node scripts/qa-wikibooks.mjs` (every section's chips, pick, remembered, search inside a book, phone).

### Task 2 (2026-12-04): spells of 6th to 9th level

- The SRD file already had 82 spells of 6th–9th level, with the PHB page and the book's own words. Missing were 31: PHB 4 (Arcane
  Gate, Telepathy, Tsunami, Power Word Heal), Xanathar's 23, Tasha's 4 (Summon Fiend, Tasha's Otherworldly Guise, Dream of the Blue
  Veil, Blade of Disaster). **Trap the Soul** is on the PHB wizard list (p211) but the PHB has no description of it: left out.
- Names `scripts/spells69-names.txt`; text by `spelltext.py` (names-all + spells45 + spells69) and `spelltextclean.py`; 18 hand fixes
  in `spelltext-fixes.json` read off the page images (art junk in the Investitures, Soul Cage, Mighty Fortress, Tenser's, Temple of
  the Gods; Druid Grove's bullets; dice the scan misread: 1d10, 2d10, 7d6; the Fiendish Spirit stat block; the Tasha's sidebars
  pulled into Otherworldly Guise and Dream of the Blue Veil). Older spells' text unchanged (compared before/after).
- `scripts/spells69.py` → `data2014/spells69.ts` (`SPELLS_69`): headers from the book (schools and a few slips fixed by hand),
  class lists read off the pages (PHB p207–211, XGE p147–149, TCE p105 and p30 for Power Word Heal on the cleric list with Tasha's).
  Joined to the Wiki list in `lookup.ts` only, not to the characters' spells (`getSpell` doesn't know them, so no "Add to a
  character").
- Tasha's expanded class lists for the SRD's 6th–9th-level spells (2026-12-05; TCE p27, 30, 35, 65, 70 read off the pages):
  `TCE_LISTS_69` in `spells69.ts`, added to the Wiki's "Classes" line in `withBookSpells`.
- Tests `spells69.test.ts`; browser `node scripts/qa-spells69.mjs`.

### How the book text is checked (tasks 4 and 6, 2026-12-04/05)

- The scans' text layer has slips that are real words ("a hat, a frog" for "a bat"). A second OCR reads every page again
  (`scripts/ocr2.py`, RapidOCR, `pip install rapidocr-onnxruntime`; cached in `scripts/out/ocr2/`) and `scripts/textcheck.py`
  compares: `reconcile` fixes what the second reading settles (a non-word of ours vs a word of theirs, letters lost at a column
  edge, 1 read as l), drops scan junk (listed, never silently), and reports the rest (both readings real words, punctuation
  slips, apostrophes moved) for a look at the page image; `missing` reports paragraphs the page has and our text doesn't.
  `fix_dice` fixes "ldlO" → 1d10 and split digits. Hand fixes live in `scripts/itemtext-fixes.json` / `entrytext-fixes.json`
  ("replace" pairs, or the whole "text" typed from the page).
- Typed from the page images: the long DMG artifacts, the tables (Teeth of Dahlver-Nar, Luba's Tarokka, Instrument of the
  Bards…), the XGE racial feats, every race's traits and every background (the PHB scan splits words, mixes in sidebars and
  runs one background into the next).

### Task 3 (2026-12-05): the whole Monster Manual

- **What's in:** the 111 stat blocks the SRD file lacks, so the Wiki has 433 monsters. `public/mm-monsters.json` has the same shape as
  `srd-monsters.json` plus `book: "MM"` (the page leaves out the SRD credit for them) and `challenge_note` (the Faerie Dragon's second
  challenge); `monstersFile` in `src/lookup.ts` loads both, sorted by name. Pages go into `src/data/mmPages.json`, icons into
  `public/monster-icons.json` (`python scripts/monster-icons.py --mm`: the same rules, the type's icon when no rule matches).
- **Left out:** variants written as changes inside another entry: Acererak (demilich), Mind Flayer Arcanist, Poltergeist (specter),
  Psychic Gray Ooze, Quaggoth Thonot, Rogue Modron, Diseased Giant Rat (the SRD's giant rat has it). Names come from the book's Index of
  Stat Blocks (p351–352, typed into `scripts/mm-index.txt`).
- **Pipeline:**
  1. `python scripts/mmblocks.py` → `scripts/out/mm-blocks.json`. Lines rebuilt from the scan's text layer by word position, per
     column (the `.md` text jumbles the stat block's columns). A block starts at its type line ("Large aberration, lawful evil"), or at
     Armor Class / Hit Points / STR when the text layer lacks the lines above (the name and type are then read off the image). It ends at
     the gold bar under its box (found on the page image: a thin strong gold line; yellow artwork behind a box is broad and weak); a box
     across both columns takes both, a box with no bar at the column's foot goes on in the next column.
  2. `python scripts/mmocr.py prefetch 0 4` (… 1 4, 2 4, 3 4 side by side): a second reading (RapidOCR) of every box, with positions,
     cached in `scripts/out/mmocr/`. Whole pages take ~30 s each; the boxes alone took ~15 minutes for all 540.
  3. `python scripts/mmparse.py` → `public/mm-monsters.json`. Fields, ability scores with their modifiers, traits/actions/reactions/
     legendary actions (paragraphs from gaps and indents: hanging indents are breath-weapon options and legendary actions), attack
     numbers like the SRD file's. Lines the text layer lost are added from the second reading at their place (17 for the new monsters:
     mostly missing ACTIONS headings, a few last lines of a column); words where the readings differ are settled by
     `textcheck.reconcile`. Then the checks: hit dice average and size, CON bonus, ability modifier = score, XP for the challenge,
     passive Perception, every "N (XdY + Z)" average. `--srd` compares the SRD monsters field by field (most differences left are the
     book's own printing: Kraken saves, Lich Arcana +18, Young Brass Dragon's skills).
  4. Hand fixes in `scripts/mmparse-fixes.json` (`replace`, `set`, and `ok` for what the book prints as is: Demilich 80 (20d4), Empyrean
     23 (32,500 XP), Quaggoth passive Perception 10 with Wis 12), each checked on the page image.
- **Tests and checks:** `src/mmMonsters.test.ts` (none twice or in the SRD, every stat block adds up, spellcasters' spells are real
  spells); `node scripts/qa-mmmonsters.mjs` (Wiki pages on PC and phone). `monsterSpells` now also reads "Cantrip (at will):".
- **Pictures** (same pipeline, `docs/monster-art.md`): 107 of the 111 have one. Every crop was picked by hand on a gridded page sheet
  (the automatic "largest picture on the page" was right for only about two thirds): neighbouring pages where the art sits there
  (blights p. 31, dracolich p. 83, drow p. 127, gas spore none, slaadi p. 275, yugoloths p. 312, beholder zombie p. 315); variants share
  their base's picture (bugbear chief, goblin boss, gnolls, hobgoblins, lizardfolk, orc war chief, grick alpha, young remorhaz,
  drow ×3, githyanki/githzerai pairs, orog, sahuagin baron/priestess, yeti/abominable yeti). Crops in `scripts/mmart-data/map.txt`,
  ~45 hand fixes in `fix.txt`. No picture: Ankylosaurus and Slaad Tadpole (not drawn), Gas Spore and Pteranodon (not clearly
  drawn). `mmart_app.py` now names a shared file after the shortest slug, so the SRD files kept their names.

### Task 5 (2026-12-07, all 126 sections in): classes to 20

- **Class tables, levels 1–20** (`src/data/classTables.json` by `scripts/classtables.py`): the 13 class tables and the Eldritch
  Knight / Arcane Trickster spellcasting tables, typed off the page images (`reference/books/tables610/*.png`). Every PHB row
  matched the scan's text layer (the words at the height of its level label); `src/classTables.test.ts` checks levels 1–10
  against `data2014/tables.ts`, the proficiency bonus, and where the Ability Score Improvements fall. Shown folded on the class
  page ("The Barbarian, levels 1–20"); on phones the table scrolls sideways inside its box (`.wiki-classtable`).
- **Book text** (`scripts/classtext.py` → `public/wiki-text-2014.json`, keys `class:<id>`, `sub:<class>:<sub>`, `opt:<class>`):
  the class's "Class Features" section (hit points to 20th-level feature), every subclass, Tasha's optional class features.
  - Read from the PDFs line by line (`scripts/phbpages.py`): the PHB's text file mixes up its columns on these pages. The
    column gap is found from body-font lines only (tables hid it). Headings by font in the PHB (Georgia = feature,
    CenturySchoolbook-Bold = section, small capitals = subclass feature); by font and shape in Tasha's (one font serves two
    roles; footers, handwritten notes, captions dropped; "3rd-level … feature" lines become `{note}` parts, shown small and
    italic); by size and capitals in Xanathar's (an OCR layer in one font).
  - Sections run heading to heading (exact name first, then the closest, then one with a mark run into it; a caption ending
    in the same words doesn't count: a heading needs text under it). A PHB subclass also ends where the next chapter begins
    (the chapter title is part of the picture). Lines of art and handwriting ("Ou. Coh'l'. it!") are dropped by a word count;
    class-table rows, Xanathar's "… Features" summary tables and sidebars (moved to the section's end) are handled too.
  - Checked against the second reading of every page (`scripts/out/ocr2/`, ~200 pages read for this): the whole section is
    aligned once (aligning each paragraph alone let "At 1" match anywhere); a slip of the second reading itself (our word a
    word, theirs not) is skipped; stray stops are decided by the second reading's own words (comma or nothing); split words
    and line-break hyphens joined when the whole is a word; "l d l 2" → 1d12 and other l-for-1 slips; junk runs, stray letters
    and text past the page's last match reported. Hand fixes in `scripts/classtext-fixes.json` (`cut_from`, `end_at`,
    `drop_heads`, `drop`, `replace`, `ok`), each checked on the page or against the second reading (~150).
  - Subclass spell tables are built from the app's checked spells (`scripts/classSpellTables.ts`), plus the 13th/17th-level
    rows of the paladin, ranger and artificer tables (26 rows, read off the page images). Small d-tables (Origin of the Beast,
    Wild Magic, Mask of Mercy, Feywild Gifts, Manifestations of Order, Experimental Elixir, Shadow Sorcerer Quirks, Star Map,
    Draconic Ancestry, Divine Soul affinity, Beast Shapes, Destroy Undead) are tables now, their rows the scanned text.
  - Only sections with nothing left to settle reach the app; the class page shows its summaries for the rest.
- **On the class page** (`Wiki.tsx`): summary and tiles as before; the class table folded; each subclass opens to its book
  text and page; "Class features" (1–20) folded, else the old per-level list; "Optional class features" (Tasha's) folded.
  `src/classText.test.ts`; browser check `node scripts/qa-classtext.mjs` (PC + phone, no sideways scroll, no errors).
- **Typed parts** (2026-12-07, `scripts/classtyped.py`, called from `classtext.py` after the hand fixes): the Wild Magic Surge d100
  table (50 rows split off the scan's run-on text, labels in order), the Dancing Item, Wildfire Spirit and Steel Defender stat
  blocks (the scan's words, slips like "10 (+O)" and "Armor Class 1 5" corrected) and the Circle of the Land (the scan had put
  the land names among the paragraphs; Arctic typed from the scan's list, the other seven tables as scanned).
- **Typed from the page images** (2026-12-07, also in `classtyped.py`): Tasha's "Additional <Class> Spells" lists for the bard,
  cleric, druid, paladin, ranger, sorcerer and warlock (`LISTS`; "*" = a spell in chapter 3), the Genie's three tables, the
  Fathomless table's two notes (`LATE`, runs after the spell table is built), the Artillerist's cannon table, the ranger's
  Primal Awareness table. `src/wikiText.test.ts` counts a d100 table by the values its rows cover (50 rows of "01-02").
- **Last two** (2026-12-07): the wizard's Tasha's list (typed, with its school tags) and the artificer class (cut paragraph in
  Magical Tinkering joined, the "Magic of Artifice" sidebar placed after Tools Required instead of at the end, the DC formulas
  on two lines, the 6-level spell list typed off page 12).
- **Invocations and infusions** (2026-12-07, `scripts/optlists.py` → `scripts/out/optlists.json`; run it before `classtext.py`): the
  warlock's Eldritch Invocations (32 PHB, 14 Xanathar's, 8 Tasha's) and the artificer's 16 infusions with the Homunculus Servant stat
  block and the four Replicable Items tables, read from the PDFs by `phbpages.py` and appended to `class:warlock` / `class:artificer`
  by `classtyped.typed_final` (after the page check, which only covers the class's own pages). Compared word by word with the
  books' text files (`scripts/optdiff.py`); slips fixed in `FIXES`; the tables typed from page 23 (10th-level rows from one reading).

### Task 9 (2026-12-07, first run): coverage check

`npx vite-node scripts/wikinames.ts && python scripts/wikicoverage.py` → `docs/wiki-coverage.md`: entries by shape (spells, magic items, monster
type lines) compared by name with near-match for OCR slips, the contents pages of the five books against the Wiki's names, with a hand-written
summary of what is really missing (rules chapters and the DM material). Still to do: the "counts don't drop" test.

### Task 7 split (2026-12-07): Rules chapters, small steps (each: extract from the PDF like `scripts/optlists.py`, compare with the book's text file, add to the Wiki Rules section, run tests, tick here)

- [x] 7.0 Groundwork (2026-12-07): a Rules page can hold the book's text. How a step adds a page: (1) an entry in `src/data/ruleBook.json`
      `{id, name, chapter, book: "PHB14", page, words?}` (the chapter becomes a chip and the line under the name; `words` = extra search terms);
      (2) the text under the key `rule:bk-<id>` in `public/wiki-text-2014.json` (`{book, page, text: [paragraph | {head} | {note} | {table} | {block}]}`,
      the same parts as the class text; `classtext.py` and `entrytext.py` leave that key alone); (3) `src/ruleBook.test.ts` checks every listed page
      has its text and page number. Code: `RULE_BOOK`, `bookRuleEntries`, `ruleChapters` in `src/wiki.ts`; the page body in `Wiki.tsx` (`bk-` ids).
- [x] 7.1 (2026-12-07) PHB "Using Ability Scores" (pp. 173-179): ability checks, advantage and disadvantage, proficiency bonus, each ability's skills, saving throws.
- [x] 7.2 (2026-12-07, the whole chapter incl. Resting and Between Adventures) PHB "Adventuring" (pp. 181-187): time, movement, the environment (falling, suffocating, vision and light, food and water), social interaction.
- [x] 7.3 (2026-12-07) PHB "Combat" part 1 (pp. 189-193): the order of combat, movement and position, actions in combat.
      Steps 7.1-7.3 are made by `scripts/rulebook.py` (the PDF lines of PHB pdf pages 160-177, split into pages at the book's headings; the
      ability pages start at "Strength measures" etc. because those headings are pictures), hand fixes and typed tables in
      `scripts/rulebook-fixes.json`, a word-by-word comparison with the book's text file in `scripts/rulebook_check.py`; `--write` fills
      `src/data/ruleBook.json` and `rule:bk-*` in `wiki-text-2014.json`. 21 pages; four are folded under the short pages already in the Wiki
      (`under`: Advantage and disadvantage, Ability checks, Short and long rests, Your turn in combat), 17 are rows of their own.
- [x] 7.4 (2026-12-07; split into 14 pages at the book's sub-headings) PHB "Combat" part 2 (pp. 193-198): making an attack, cover, damage and healing, mounted and underwater combat.
- [x] 7.5 (2026-12-07; 17 pages) PHB "Spellcasting" (pp. 201-205): what a spell is, casting a spell (slots, rituals, components, targets, areas of effect, concentration, saving throws).
- [x] 7.6 (2026-12-07; 13 pages; item tables left to Items, d100 Trinkets and the price tables that aren't items typed) PHB "Equipment" text (pp. 143-159): starting equipment, wealth, armour and shields, weapon properties, gear, trade goods, expenses, trinkets
      (the item tables are already in Items).
- [x] 7.7 (2026-12-07; Character Details, Alignment, Languages, Personal Characteristics, Inspiration, 3 multiclassing pages, 2 planes pages) PHB customization and details: multiclassing rules (p. 163, text only; the app feature is `docs/multiclassing.md`), personality and background details,
      inspiration, the planes (pp. 300-301).
      7.4-7.7 notes: `rulebook.py` also has `keep` (index ranges to keep), `page` (override), `cut_from`, `_moves` (parts the two-column reading put on
      the wrong page) and `GLOBAL` (the PDF text layer's stray spaces: "Arm or", "com bat"); `pdftable.py` reads a table's cells from the PDF's words.
      Equipment: weapon, armour, gear, tool and mount price tables are in Items, so those pages keep the book's text only (Adventuring Gear = Equipment Packs and
      Container Capacity). Check against the book: "Inspiration" shows page 126 (the scan's numbering); the contents page says 125.
      Browser check (2026-12-07, `node scripts/qa-rules.mjs`, PC + phone): chips, rows, pages with tables, the folded "Full rules" under short pages, no
      sideways page scroll, no errors. Fixed from it: tables of 6+ short cells (spell slots by level) keep their columns and scroll in their own box
      (`spell-table-scroll`), two-column tables (Trinkets) no longer stack into cards on phones, the fold is labelled "Full rules".
- [x] 7.8 (2026-12-07; 44 pages) Xanathar's ch. 2 rules (Simultaneous Effects, Falling, Sleep, Going Without a Long Rest, Adamantine Weapons, Tying Knots,
      Tool Proficiencies + 26 tool pages with their Activity/DC tables, Perceiving a Caster, Identifying a Spell, Invalid Spell Targets, Areas of Effect on a
      Grid) and Tasha's Customizing Your Origin (with Proficiency Swaps), Changing a Skill, Changing Your Subclass.
- [x] 7.9 (2026-12-07; 14 pages, pp. 263-273) DMG optional rules: Proficiency Dice, Skill Variants, Hero Points, Honor and Sanity, Fear and Horror, Healing,
      Rest Variants, Plot Points, Initiative Variants, Action Options, Hitting Cover, Cleaving (+ Lingering Injuries), Massive Damage (System Shock), Morale.
      Firearms, Explosives and Alien Technology (pp. 267-268, 2026-12-08) were typed from the page images (`scripts/rulebook_dmg_typed.py`, added by `rulebook.py build_all` after Rest Variants): the user proofreads them against the scan, NOT checked by a script.
      How 7.8/7.9 were made: `rulebook.py` for XGE/TCE/DMG (`phbpages.dmg_kind`), the second reading settles the OCR layer (`classtext.settle`), `rulebook_xge.py`
      (tool tables and five scrambled pages rebuilt from `XGE.md`), `rulebook_dmg.py` (tables from `DMG.md` or typed from page 271).
- [x] 7.10 (2026-12-07) Close: `wikicoverage.py` rerun (notes in `docs/wiki-coverage-notes.md`), browser round PC + phone (`scripts/qa-rules.mjs`, `qa-classtext.mjs`),
      "counts don't drop" test (`ruleBook.test.ts`, 129 pages), CHECKLIST ticked. Not checked: the Dark / Parchment skins and real iPhone Safari.

### Task 4 (2026-12-04): items

- The DMG's magic items were all in the Wiki already (SRD file + the write-ups in `bookItems.ts`). Now every one of the 159
  write-up items (Xanathar's 48, Tasha's 61, DMG 50) shows the book's own text: `public/item-text-2014.json` (item id →
  { book, page, text }), loaded by `src/itemText.ts`, rendered by `SpellParts` with the item's dice chips. The write-up stays as
  the search text and the fallback.
- `SpellParts` tables: cells get their dice chips; wide tables (4+ columns or long cells) stack row by row on phones.

### Task 6 (2026-12-05): feats, races, backgrounds

- `public/wiki-text-2014.json` (key like wikiRefs: "feat:alert", "race:dwarf14", "bg:acolyte14"), `src/wikiText.ts`, shown on the
  Wiki pages instead of the summaries (tiles stay on top). Feats: all 72 book feats (Ability Score Improvement isn't one).
  Races: the "<Race> Traits" section with the subraces as headings (`{ head }` part); the lore before it is not in yet.
  Backgrounds: everything, the d-tables folded under "Suggested characteristics"; the variants (Spy, Gladiator, Guild
  Merchant, Knight, Pirate) show their own paragraphs and variant features.
- Only sections in `CHECKED` (`scripts/entrytext.py`) reach the app; others wait in `scripts/out/wiki-text-unchecked.json`.

