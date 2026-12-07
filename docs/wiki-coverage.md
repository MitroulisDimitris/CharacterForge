# Wiki coverage against the books

Made by `scripts/wikicoverage.py` (task 9 of `docs/wiki-complete.md`). A name "not matched" is a lead to check: the book text has OCR slips, and some entries are covered under another name.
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

- **PHB:** 78 titles, 60 matched, **18 not in the Wiki**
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
  - Using Ability Scores (p. 173)
  - Adventur in g (p. 181)
  - Spell casting (p. 201)
  - Spell Lists (p. 207)
  - Spell D escriptions (p. 211)
- **XGE:** 22 titles, 12 matched, **10 not in the Wiki**
  - Character Options (p. 7)
  - Philosophy, or Force (p. 18)
  - Learning Beast Shapes (p. 24)
  - Monastic Traditions (p. 33)
  - Roguish Archetypes (p. 45)
  - Otherworldly Patrons (p. 54)
  - Racial Feats (p. 72)
  - Desert Encounters (p. 93)
  - Training Work (p. 100)
  - Niger-Congo Norse Polynesian Roman Slavic Spanish (p. 135)
- **TCE:** 125 titles, 102 matched, **23 not in the Wiki**
  - Using This Book (p. 4)
  - Character Options (p. 7)
  - Class Features (p. 11)
  - Maneuver Options (p. 42)
  - Battle Master Builds (p. 46)
  - Beast Master Companions (p. 61)
  - Optional Class Feature (p. 62)
  - Eldritch Invocation Options (p. 70)
  - Group Patrons (p. 83)
  - How Patrons Work (p. 83)
  - Academy (p. 84)
  - Ancient Being (p. 86)
  - Aristocrat (p. 89)
  - Criminal Syndicate (p. 91)
  - Guild (p. 93)
  - Military Force (p. 96)
  - Religious Order (p. 98)
  - Sovereign (p. 100)
  - Being Your Own Patron (p. 103)
  - Magical Miscellany (p. 105)
  - Dungeon Master's Tools (p. 139)
  - Session Zero (p. 139)
  - Sidekicks (p. 142)
- **DMG:** 88 titles, 5 matched, **83 not in the Wiki**
  - Unusual Environments (p. 116)
  - The Dungeon Master (p. 4)
  - How to Use This Book (p. 4)
  - Traps (p. 120)
  - Know Your Players (p. 6)
  - Linking Adventures (p. 125)
  - Campaign Tracking (p. 126)
  - Recurring Expenses (p. 126)
  - Downtime Activities (p. 127)
  - A WORLD OF YOUR OWN (p. 9)
  - The Big Picture (p. 9)
  - Gods of Your World (p. 10)
  - Mapping Your Campaign (p. 14)
  - Settlements (p. 15)
  - Languages and Dialects (p. 20)
  - Factions and Organizations (p. 21)
  - Magic in Your World (p. 23)
  - TREASURE (p. 133)
  - Types of Treasure (p. 133)
  - Random Treasure (p. 133)
  - Sentient Magic Items (p. 214)
  - Artifacts (p. 219)
  - Other Rewards (p. 227)
  - Creating a Campaign (p. 25)
  - Campaign Events (p. 26)
  - Play Style (p. 34)
  - RUNNING THE GAME (p. 235)
  - Tiers of Play (p. 36)
  - Table Rules (p. 235)
  - The Role of Dice (p. 236)
  - CREATING A MULTIVERSE (p. 43)
  - Using Ability Scores (p. 237)
  - The Planes (p. 43)
  - Exploration (p. 242)
  - Planar Travel (p. 44)
  - Objects (p. 246)
  - Ethereal Plane (p. 48)
  - Chases (p. 252)
  - Inner Planes (p. 52)
  - Diseases (p. 256)
  - Outer Planes (p. 57)
  - Poisons (p. 257)
  - Other Planes (p. 67)
  - Madness (p. 258)
  - Known Worlds of the Material Plane (p. 68)
  - Experience Points (p. 260)
  - DuNGEON MASTER's WORKSHOP (p. 263)
  - CREATING ADVENTURES (p. 71)
  - Elements of a Great Adventure (p. 71)
  - Published Adventures (p. 72)
  - Adventure Structure (p. 72)
  - Adventure Types (p. 72)
  - Complications (p. 79)
  - Creating Encounters (p. 81)
  - Ability Options (p. 263)
  - Adventuring Options (p. 266)
  - Combat Options (p. 270)
  - Creating a Monster (p. 273)
  - Creating a Magic Item (p. 284)
  - Creating New Character Options (p. 285)
  - Random Encounters (p. 85)
  - CREATING NONPLAYER CHARACTERS (p. 89)
  - Designing NPCs (p. 89)
  - NPC Party Members (p. 92)
  - Contacts (p. 93)
  - Hirelings (p. 94)
  - Extras (p. 94)
  - Villains (p. 94)
  - Starting Area (p. 290)
  - Passages (p. 290)
  - Doors (p. 291)
  - Chambers (p. 291)
  - Stairs (p. 291)
  - Connecting Areas (p. 292)
  - Stocking a Dungeon (p. 292)
  - Villainous Class Options (p. 96)
  - Dungeons (p. 99)
  - Mapping a Dungeon (p. 102)
  - Wilderness (p. 106)
  - Mapping a Wilderness (p. 108)
  - Wilderness Survival (p. 109)
  - Settlements (p. 112)
  - Mapping a Settlement (p. 114)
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
