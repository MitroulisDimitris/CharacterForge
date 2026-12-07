## Reading it (2026-12-07, after task 7)

What is really missing, after checking the leads by hand:

- **Entries (spells, monsters, items): almost nothing.** Every PHB, Xanathar's and Tasha's spell found in the books is in the Wiki. Item leads that hold
  up: Apparatus of Kwalish and Belt of Storm Giant Strength (DMG; the Wiki may name them differently) and the Barrier Tattoo (Tasha's). The other "not
  matched" magic items are OCR halves of names that are there. Monsters: the misses are group headings, not stat blocks.
- **Rules (task 7) are in** for PHB chapters 7-10 (ability scores, adventuring, combat, spellcasting), the equipment text and the tables that aren't items,
  chapter 4 details (alignment, languages, inspiration), multiclassing, the planes; Xanathar's ch. 2 rules and tools; Tasha's origin, skill and subclass
  changes; the DMG optional rules (not Firearms, Explosives, Alien Technology: unreadable text layer, read them from the page images).
  The "not matched" PHB titles left are chapter titles whose sections are in (Using Ability Scores, Adventuring, Equipment, Spellcasting) or the book's
  introduction (Worlds of Adventure, How to Play, Step-by-Step Characters, Level, Choosing a Race).
- **Still missing from the books:**
  - DM material (task 8): nearly all of the DMG apart from its magic items and optional rules (world building, the planes, creating adventures, NPCs,
    dungeons, wilderness, treasure tables, diseases, poisons, madness, objects, chases, creating monsters / spells / items), Xanathar's random encounters
    (Desert Encounters etc.), Training Work and the other downtime, the name tables; Tasha's Group Patrons, Magical Miscellany, Session Zero, Sidekicks.
  - Tasha's Maneuver Options, Battle Master Builds, Beast Master Companions (class extras), and the PHB's introduction chapter.
- Counts don't drop: `src/ruleBook.test.ts` fails if the number of rules pages with book text goes down.

Below: the raw output of the script.
