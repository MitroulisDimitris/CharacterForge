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
   Not on characters yet (levels 11–20), Wiki only.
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
9. **Coverage check.** A script per book that lists every heading of the kinds above in `<BOOK>.md` and reports what the
   Wiki lacks; run after each task; a test that the Wiki's counts per book don't drop.

Order: 1 first (small, useful at once), then 2, 4, 6, 7 (text work), 3 and 8 (large), 5 with or after the levels plan.
Each task ends with the checks, a browser round, and a tick in `CHECKLIST.md`.
