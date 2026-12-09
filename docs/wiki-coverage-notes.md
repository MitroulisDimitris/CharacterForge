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
