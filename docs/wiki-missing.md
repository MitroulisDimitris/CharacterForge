# What is still missing from the Wiki, by book (2026-12-09)

Sources: `docs/wiki-complete.md` ("Task 8 status", the 8.x write-ups), `CHECKLIST.md` (§ "The Wiki: everything from the books"), `docs/wiki-coverage-notes.md`.
Rules pages in the Wiki now: 485.

## Dungeon Master's Guide (DMG)

| What | Pages | Why / state |
|---|---|---|
| 8.5 Worlds, adventures and NPCs | pp. 9-98 | **Done 2026-12-09** (87 pages, 4 chapters). Prose built from the text layer, not read word by word against the scan; tables and garbled starts checked on the page images. Pictures (maps, art, the pantheon symbols) are not in the Wiki |
| Appendix C: Maps | p. 310 onward | Not done (8.4 stopped at p. 309). Mostly pictures of maps |
| Appendix D: Dungeon Master Inspiration | after Appendix C | Not done (a reading list) |
| Sample sentient items and sample artifacts | ch. 7, "Sample Artifacts" | Blackrazor, Moonblade and Vecna's artifacts are already under Items; Axe of the Dwarvish Lords, Book of Vile Darkness, Orb of Dragonkind and Wand of Orcus are not |
| Chapter 7 intro, chapter 8 intro | ch. 7, ch. 8 openers | Left out on purpose (drop-cap pages) |
| "The Sky" random encounters | ch. 5 | In the text layer only, not on the printed page, so left out |
| 7.11 your proofreading | pp. 267-268 | Firearms, Explosives, Alien Technology (typed from the images, re-read by Claude): waiting for you to check them in the Wiki |
| Prose of 8.1, 8.2, 8.3, 8.4 | pp. 99-134, 227-262, 273-309 | Built from the text layer; slip lists checked, not read word by word against the scan. Tables were checked on the page images |

## Xanathar's Guide to Everything (XGE)

| What | Pages | Why / state |
|---|---|---|
| Common Magic Items descriptions | pp. 136-139 | Not repeated in the Rules (already under Items) |
| Prose of traps, rivals, downtime and Appendix A | pp. 113-135, 172-174 | From the text copy, not read word by word against the scan |

## Tasha's Cauldron of Everything (TCE)

| What | Pages | Why / state |
|---|---|---|
| Handout pictures: keys (2), island map (4), elemental tiles (6) | pp. 190-192 | Pictures only; the word search (1), the Four by Four grid (3) and the Material Components lists (5) are typed |
| Puzzle solution diagrams 4.1-4.4 | pp. 173, 179, 180, 181 | Pictures (the Exact Change square, 4.5, is typed) |
| Prose of chapters 2 and 4 | pp. 83-103, 139-171 | From the text copy, not read word by word against the scan |

There is no "Magical Contagions" section in Tasha's (an earlier note was wrong).

## Monster Manual (MM)

Variants that are written as changes inside another entry are left out: Acererak, Mind Flayer Arcanist, Poltergeist, Psychic Gray Ooze, Quaggoth Thonot, Rogue Modron, Diseased Giant Rat.

## Player's Handbook (PHB)

| What | State |
|---|---|
| Race lore pages | Races have traits and subraces; the lore text of the 11 races is not in |
| 22 art pages | The scan lacks them (PHB page numbers are unknown there) |

## Not a book, but open

- Task 9 is done (2026-12-09): the check was rerun and its leads checked; `src/coverage.test.ts` keeps the per-book counts from dropping. The gaps it found (Tasha's Maneuver Options, Battle Master Builds, Beast Master Companions; the PHB, DMG and MM introductions) were built the same day: 41 pages, 485 Rules pages in all (`scripts/rulebook_extras.py`).
- Rules chips: 7 chapter chips from 8.4 and 8.7 fill the first phone screen; merging them into one or two is proposed.
- Light theme leftovers (CHECKLIST).

## 8.5 source check (2026-12-09; 8.5 was then built from the PDF text layer, the upload used as the second reading): the uploaded DMG text (`reference/books/DMG.upload.txt`)

A full-book text of the DMG the user uploaded (55,690 lines, no page numbers, tables flattened to one cell per line).
For pp. 9-98 it holds every section of the plan (gods, settlements, factions, magic, campaign events, adventure types,
random encounters, NPCs, villains) at the same size as the PDF's own text layer (62k words each). Its errors are
about as many as the PDF layer's but different ones (it has spaced words like "hex tor"; the PDF layer drops some
drop-caps), so it is useful as a **second reading to cross-check names**, not as a replacement: it can't give page
numbers or table rows, so 8.5 still starts from `pdftotext` of pp. 9-98 plus the page images, as 8.1-8.4 did.
