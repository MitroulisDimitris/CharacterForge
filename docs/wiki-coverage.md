# Wiki coverage against the books

Made by `scripts/wikicoverage.py` (task 9 of `docs/wiki-complete.md`). A name "not matched" is a lead to check: the book text has OCR slips, and some entries are covered under another name.
## Reading it (2026-12-09, after tasks 7 and 8; second run of task 9)

Every "not matched" lead was checked by hand against the Wiki's names and the book text.

- **Entries (spells, monsters, items): nothing missing.** Spells: every PHB, Xanathar's and Tasha's spell in the books is in the Wiki. Magic items: the 9 DMG leads
  and the Tasha's one are OCR halves or other names for items that are there (Shield of Missile Attraction, Ring of Djinni Summoning, Cloak of the Manta Ray,
  Gauntlets of Ogre Power, Ring of Regeneration, Belt of Giant Strength, Staff of the Magi, Ring of Water Walking, Barrier Tattoo (3 rarities)). "Apparatus of Kwalish" is only a
  mention in the DMG's rarity text (the item is Apparatus of the Crab). Monsters: the 8 leads are OCR-garbled headings or SRD monsters ("ThOLL" is the Troll block, in the SRD;
  Corellon Larethian is a name in the Orc and Abyss lore, not a stat block; Giants and Golems are group headings). Variants written inside another entry are listed in
  `docs/wiki-missing.md`.
- **Rules are in** for PHB chapters 7-10 (ability scores, adventuring, combat, spellcasting), the equipment text, chapter 4 details, multiclassing, the planes; Xanathar's
  chapters 2 and 3 and the appendices (tools, traps, downtime, encounters by terrain, names, shared campaigns); Tasha's origin, patrons, session zero, sidekicks, DM tools, puzzles;
  the DMG pp. 9-98 (8.5), 99-134 (8.1), 135-226 (treasure, 8.3 and 8.2), 227-262, 263-309 (workshop and appendices 8.4).
  Contents-page titles still "not in the Wiki" are mostly chapter or group headings whose sections are in (PHB Equipment / Adventuring / Spellcasting; DMG chapter openers;
  MM group headings such as Angels, Dragons, Giants, Hags, which the Wiki lists as separate monsters), or the OCR splits the matcher can't join.
- **Gaps filled the same day** (`scripts/rulebook_extras.py`, 41 pages): Tasha's Maneuver Options, Battle Master Builds, Beast Master Companions (pp. 42, 46-47, 61); PHB Introduction pp. 5-8 and chapter 1 pp. 11-15 (the scan lacks pp. 9-10 and 16: art pages); DMG Introduction pp. 4-6; Monster Manual Introduction pp. 4-11.
- **Real gaps that were listed before that** (now done, kept for the record):
  - Tasha's class extras: **Maneuver Options** (the new maneuvers, p. 42), **Battle Master Builds** (p. 46), **Beast Master Companions** (Primal Companion, p. 61). The optional
    class features are in the class pages, the maneuvers of the Battle Master are in `sub:fighter:battleMaster`.
  - The PHB introduction chapter (Worlds of Adventure, How to Play, Step-by-Step Characters, pp. 5-15), the MM introduction, the DMG "How to Use This Book" openers.
  - Pictures (maps, art, handouts, pantheon symbols) and the other items in `docs/wiki-missing.md`.
- **Counts don't drop:** `src/ruleBook.test.ts` (total pages) and, since 2026-12-09, `src/coverage.test.ts` (Rules pages per book, the DMG pp. 9-98 chapters, spell text, SRD and Monster Manual monsters, the wiki text keys per kind). Raise the numbers there when a step adds pages.


## Entries by name

- **PHB spells:** 107 found in the book, 107 in the Wiki, **0 not matched**
- **XGE spells:** 9 found in the book, 9 in the Wiki, **0 not matched**
- **TCE spells:** 1 found in the book, 1 in the Wiki, **0 not matched**
- **DMG magic items:** 43 found in the book, 34 in the Wiki, **9 not matched**: Apparatus Of Kwalish; Attraction; DJINNI SuMMONING; Manta Ray; OGRE PowER; Regeneration; Storm giant; The Magi; Water Walking
- **XGE magic items:** 20 found in the book, 20 in the Wiki, **0 not matched**
- **TCE magic items:** 15 found in the book, 14 in the Wiki, **1 not matched**: Barrier Tattqo
- **MM monster stat blocks with a readable name:** 69 found in the book, 61 in the Wiki, **8 not matched**: CoRELLON LARETHIAN ELF CLERIC. OF; DuNGEON SuRvivAL; Giants; Golems; TRrs.Ai WARRioR; ThEA NT; ThOLL; llGER
- **MM stat blocks counted by their type line:** 184; the Wiki has 322 SRD + 111 Monster Manual monsters

## Contents pages: titles the Wiki doesn't have

- **PHB:** 78 titles, 61 matched, **17 not in the Wiki**
  - Worlds of Adventure (p. 5)
  - Using This Book (p. 6)
  - How to Play (p. 6)
  - Adventures (p. 7)
  - Step - by - Step Characters (p. 11)
  - Level (p. 15)
  - Choosing a Race (p. 17)
  - Personal it y and Background (p. 121)
  - Equipment (p. 143)
  - Adventuring G ear (p. 148)
  - Expenses (p. 157)
  - Custom i z ation Options (p. 163)
  - F eats (p. 165)
  - Adventur in g (p. 181)
  - Spell casting (p. 201)
  - Spell Lists (p. 207)
  - Spell D escriptions (p. 211)
- **XGE:** 22 titles, 13 matched, **9 not in the Wiki**
  - Character Options (p. 7)
  - Philosophy, or Force (p. 18)
  - Learning Beast Shapes (p. 24)
  - Monastic Traditions (p. 33)
  - Roguish Archetypes (p. 45)
  - Otherworldly Patrons (p. 54)
  - Racial Feats (p. 72)
  - Training Work (p. 100)
  - Niger-Congo Norse Polynesian Roman Slavic Spanish (p. 135)
- **TCE:** 125 titles, 115 matched, **10 not in the Wiki**
  - Using This Book (p. 4)
  - Character Options (p. 7)
  - Class Features (p. 11)
  - Maneuver Options (p. 42)
  - Battle Master Builds (p. 46)
  - Beast Master Companions (p. 61)
  - Optional Class Feature (p. 62)
  - Eldritch Invocation Options (p. 70)
  - How Patrons Work (p. 83)
  - Magical Miscellany (p. 105)
- **DMG:** 88 titles, 71 matched, **17 not in the Wiki**
  - The Dungeon Master (p. 4)
  - How to Use This Book (p. 4)
  - Know Your Players (p. 6)
  - A WORLD OF YOUR OWN (p. 9)
  - TREASURE (p. 133)
  - RUNNING THE GAME (p. 235)
  - Known Worlds of the Material Plane (p. 68)
  - DuNGEON MASTER's WORKSHOP (p. 263)
  - Ability Options (p. 263)
  - Adventuring Options (p. 266)
  - Combat Options (p. 270)
  - Creating a Monster (p. 273)
  - Creating New Character Options (p. 285)
  - Designing NPCs (p. 89)
  - Contacts (p. 93)
  - Starting Area (p. 290)
  - Passages (p. 290)
- **MM:** 147 titles, 116 matched, **31 not in the Wiki**
  - Introduction (p. 4)
  - Colems (p. 167)
  - Angels (p. 15)
  - Hags (p. 176)
  - Half-Dragon (p. 180)
  - Sphinxes (p. 280)
  - Incubus (p. 285)
  - Lycanthropes (p. 206)
  - Dinosaurs (p. 79)
  - Mephits (p. 215)
  - Dracolich (p. 83)
  - Yuan-ti (p. 307)
  - Dragon, Shadow (p. 84)
  - Yugoloths (p. 311)
  - Dragons (p. 86)
  - Appendix A: Miscellaneous Dryad (p. 121)
  - Modrons (p. 224)
  - Creatures (p. 317)
  - Mummies (p. 227)
  - Appendix B: Nonplayer Elementals (p. 123)
  - Myconids (p. 230)
  - Characters (p. 342)
  - Elves: Drow (p. 126)
  - Nagas (p. 233)
  - Index of Stat Blocks (p. 351)
  - Oozes (p. 240)
  - Orcs (p. 244)
  - Fungi (p. 137)
  - Genies (p. 141)
  - Giants (p. 149)
  - Gith (p. 158)
