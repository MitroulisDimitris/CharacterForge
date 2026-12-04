# Levels 6–10 for every 2014 class (plan, 2026-12-03)

The user asked (2026-12-03): level up to 10 for all classes; read the books, write down every class's progress, and split
the work into tasks. This file is that write-up. Sources: `reference/books/PHB.md`, `XGE.md`, `TCE.md` (cleaned OCR, printed
page numbers). The working extract is `reference/books/levels6-10.md` (made by `python scripts/levels610extract.py`).

**Task 1 done (2026-12-03):** every class table for levels 1–10 and every subclass spell table for 7th / 9th level was
checked on the page images (`reference/books/tables610/*.png`) and is in `src/systems/dnd5e/data2014/tables.ts`
(`TABLES`, `PROFICIENCY`, slot tables, `SUBCLASS_SPELLS_7_9`); `tables2014.test.ts` checks levels 1–5 against the app's
existing numbers (all agree). All numbers below match the pages. Note: the Arcane Trickster table counts Mage Hand among its
cantrips (3 → 4 at 10th); the app stores it as a free extra, so the chosen cantrips go 2 → 3. Features marked
"(read)" were seen only by name or in part; read their full text in the class task.

## 1. What every class shares

| Level | Everyone |
|---|---|
| 6–8 | Proficiency bonus +3 (unchanged) |
| 8 | **Ability Score Improvement** (all 13 classes) |
| 9 | Proficiency bonus **+4** (every class table: "9th +4") |
| 6–10 | Hit points: one Hit Die + CON modifier per level, as now |

Extra Ability Score Improvements: **Fighter at 6** (PHB p72), **Rogue at 10** (PHB p96). Every ASI can be a feat (feats in the
app today: `data2014/feats.ts`). Tasha's versatility options trigger again at each ASI (Bardic Versatility, Cantrip Versatility,
Martial Versatility, Sorcerous Versatility, Eldritch Versatility).

**Spell slots, from the class tables (OCR):**

| Caster | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|
| Full (Bard, Cleric, Druid, Sorcerer, Wizard) | 4 3 3 | 4 3 3 1 | 4 3 3 2 | 4 3 3 3 1 | 4 3 3 3 2 |
| Half (Paladin, Ranger) | 4 2 | 4 3 | 4 3 | 4 3 2 | 4 3 2 |
| Warlock (Pact Magic) | 2 × 3rd | 2 × 4th | 2 × 4th | 2 × 5th | 2 × 5th |
| Artificer (TCE p10) | 4 2 | 4 3 | 4 3 | 4 3 2 | 4 3 2 |
| Eldritch Knight / Arcane Trickster (PHB p75 / p98) | 3 | 4 2 | 4 2 | 4 2 | 4 3 |

So the app needs **4th- and 5th-level spells** for every list (today: cantrips to 3rd). That's the biggest single piece of work:
spell data (`data2014/spells.ts`), full text (`public/spell-text-2014.json` via `scripts/spelltext.py`), the Wiki, and the
spell-list checks (`scripts/listcheck*.py`, `bookcheck.py`). Book lists: PHB chapter 11, XGE chapter 3, TCE "Additional …
Spells" lists per class (TCE p27 bard, p30 cleric, p35 druid, p53 paladin, p57 ranger, p65 sorcerer, p70 warlock, p75 wizard).
Subclass spells at 7th and 9th class level (domain, circle, oath, patron expanded lists, ranger subclass spells) are 4th/5th-level
spells too.

## 2. Class by class

Numbers in **bold** are from the class table (OCR, verify). "Choice" = something the player picks at level-up; these need UI.

### Barbarian (PHB p46–50; Path of the Beast / Wild Magic TCE p24–26; Ancestral Guardian / Storm Herald / Zealot XGE p9–11)
| Lvl | Class | Table |
|---|---|---|
| 6 | Path feature | Rages **4**, Rage damage **+2** |
| 7 | **Feral Instinct** (PHB p49): advantage on initiative; if surprised, act normally on the first turn if you rage first. Tasha's **Instinctive Pounce** (TCE p24): move half speed as part of the rage bonus action | 4, +2 |
| 8 | ASI | 4, +2 |
| 9 | **Brutal Critical** (1 die) (PHB p49): one extra weapon damage die on a melee crit | 4, **+3** |
| 10 | Path feature. Tasha's **Primal Knowledge** again (TCE p24): one more barbarian skill (choice) | 4, +3 |

Paths: Berserker 6 Mindless Rage (can't be charmed/frightened while raging), 10 Intimidating Presence (action, WIS save or
frightened; DC 8 + PB + CHA). Totem Warrior 6 **Aspect of the Beast** (choice: bear / eagle / wolf; elk / tiger from
Xanathar's? read), 10 Spirit Walker (Commune with Nature as a ritual). Ancestral Guardian 6 Spirit Shield (reaction, reduce
damage to an ally by 2d6, 3d6 at 10), 10 Consult the Spirits (Augury or Clairvoyance, no slot; read rest). Storm Herald 6 Storm
Soul, 10 Shielding Storm (read); Storm Aura damage grows at 10 (desert 4, sea 2d6, read tundra). Zealot 6 Fanatical Focus
(reroll a failed save once per rage), 10 Zealous Presence (bonus action, up to 10 creatures get advantage on attacks and saves
until your next turn; 1 / long rest). Beast 6 Bestial Soul (natural weapons magical; choose swim/climb/jump benefit after each
rest), 10 Infectious Fury (WIS save or the target attacks another creature or takes 2d12 psychic; read). Wild Magic 6
Bolstering Magic (touch: d3 to attacks/checks for 10 min, or regain a slot of up to d3 level; PB uses / long rest), 10 Unstable
Backlash (reaction after damage or a failed save while raging: roll on the Wild Magic table).

### Bard (PHB p51–55; Glamour / Swords / Whispers XGE p14–16; Creation / Eloquence TCE p28–29)
| Lvl | Class | Table: cantrips · spells known · slots |
|---|---|---|
| 6 | College feature, **Countercharm** (PHB p54: action, you and friends within 30 ft get advantage vs charmed/frightened until the end of your next turn) | **3 · 9** · 4 3 3 |
| 7 | — | 3 · 10 · 4 3 3 1 |
| 8 | ASI | 3 · 11 · 4 3 3 2 |
| 9 | **Song of Rest (d8)** | 3 · 12 · 4 3 3 3 1 |
| 10 | **Bardic Inspiration (d10)**, **Expertise** (two more skills, choice), **Magical Secrets** (two spells from any class, choice) | **4 · 14** · 4 3 3 3 2 |

Colleges: Lore 6 **Additional Magical Secrets** (two spells from any class; don't count against known). Valor 6 Extra Attack.
Glamour 6 Mantle of Majesty (Command each turn as a bonus action for 1 min, concentration; read). Swords 6 Extra Attack.
Whispers 6 Mantle of Whispers (capture a dying humanoid's shadow, wear its look for 1 hour; read). Creation 6 Animating
Performance (animate a Large-or-smaller item, Dancing Item stat block; 1 / long rest or a 3rd-level slot). Eloquence 6
Unfailing Inspiration (a failed roll keeps the inspiration die) and Universal Speech (CHA-mod creatures understand you for 1 hour;
1 / long rest or a spell slot; read). Scaling at 10: Glamour Mantle of Inspiration 11 temp HP; Whispers Psychic Blades 5d6.

### Cleric (PHB p56–63; Forge / Grave XGE p18–20; Order / Peace / Twilight TCE p31–35)
| Lvl | Class | Table: cantrips · slots |
|---|---|---|
| 6 | **Channel Divinity 2 / rest**, Domain feature. Tasha's Harness Divine Power **twice** / long rest (TCE p30) | 4 · 4 3 3 |
| 7 | — (domain spells, 4th level) | 4 · 4 3 3 1 |
| 8 | ASI, **Destroy Undead (CR 1)**, Domain feature (Divine Strike or Potent Spellcasting; Tasha's **Blessed Strikes** may replace either, TCE p31) | 4 · 4 3 3 2 |
| 9 | — (domain spells, 5th level) | 4 · 4 3 3 3 1 |
| 10 | **Divine Intervention** (PHB p59: action, roll d100 ≤ cleric level; 7 days if it works, else after a long rest) | **5** · 4 3 3 3 2 |

Domains at 6 / 8: Knowledge 6 Channel Divinity: Read Thoughts, 8 Potent Spellcasting (+WIS to cantrip damage). Life 6 Blessed
Healer (heal others → you regain 2 + spell level), 8 Divine Strike 1d8 radiant. Light 6 Improved Flare, 8 Potent Spellcasting.
Nature 6 Dampen Elements (reaction: resistance to acid/cold/fire/lightning/thunder), 8 Divine Strike 1d8 cold/fire/lightning.
Tempest 6 Thunderbolt Strike (lightning damage pushes Large-or-smaller 10 ft), 8 Divine Strike 1d8 thunder. Trickery 6 Channel
Divinity: Cloak of Shadows (invisible until the end of your next turn), 8 Divine Strike 1d8 poison. War 6 Channel Divinity: War
God's Blessing (reaction +10 to an attack within 30 ft), 8 Divine Strike (weapon's type). Forge 6 Soul of the Forge (read), 8
Divine Strike 1d8 fire (read). Grave 6 Sentinel at Death's Door (read), 8 Potent Spellcasting. Order 6 Embodiment of the Law
(enchantment spells as a bonus action, WIS-mod uses), 8 Divine Strike 1d8 psychic. Peace 6 Protective Bond (a bonded ally
teleports to take the damage), 8 Potent Spellcasting. Twilight 6 Steps of Night (fly in dim light/darkness, PB uses), 8 Divine
Strike 1d8 radiant. Domain spells at 7 and 9 for all 12 (read each table).

### Druid (PHB p64–69; Dreams / Shepherd XGE p22–23; Spores / Stars / Wildfire TCE p36–40)
| Lvl | Class | Table: cantrips · slots |
|---|---|---|
| 6 | Circle feature | 3 · 4 3 3 |
| 7 | — | 3 · 4 3 3 1 |
| 8 | ASI, **Wild Shape improvement**: max CR **1**, flying allowed (PHB p66 Beast Shapes) | 3 · 4 3 3 2 |
| 9 | — | 3 · 4 3 3 3 1 |
| 10 | Circle feature | **4** · 4 3 3 3 2 |

Natural Recovery (Land) grows with level (half druid level, round up). Circles: Land 6 Land's Stride, 10 Nature's Ward (no
charm/fright from elementals or fey; immune to poison and disease); circle spells at 7 and 9 (8 lands, read tables). Moon 6
Circle Forms max CR = druid level ÷ 3 (CR 2 at 6–8, CR 3 at 9–10) and Primal Strike (beast attacks magical), 10 Elemental Wild
Shape (two uses → an elemental). Dreams 6 Hearth of Moonlight and Shadow, 10 Hidden Paths (read); Balm dice = druid level.
Shepherd 6 Mighty Summoner, 10 Guardian Spirit (read). Spores 6 Fungal Infestation (reaction: a Small/Medium beast or humanoid
corpse rises as a zombie, WIS-mod uses), 10 Spreading Spores; Halo of Spores d6 at 6, d8 at 10; circle spells 7/9. Stars 6 Cosmic
Omen (weal/woe reaction after each long rest, PB uses; read), 10 Twinkling Constellations (2d8, Dragon flies 20 ft, switch
constellations each turn). Wildfire 6 Enhanced Bond (+d8 to fire damage or healing; spells can start from the spirit), 10
Cauterizing Flames (read); circle spells 7/9.

### Fighter (PHB p70–75; Arcane Archer / Cavalier / Samurai XGE p28–31; Psi Warrior / Rune Knight TCE p42–46)
| Lvl | Class |
|---|---|
| 6 | **ASI** (fighter's extra) |
| 7 | Archetype feature |
| 8 | ASI |
| 9 | **Indomitable** (one use / long rest: reroll a failed save) |
| 10 | Archetype feature |

Champion 7 Remarkable Athlete (half PB, round up, to STR/DEX/CON checks without proficiency; running long jump +STR mod), 10
**Additional Fighting Style** (choice). Battle Master 7 Know Your Enemy; **2 more maneuvers at 7 and at 10** (choice, and swap
one); superiority dice **5** at 7, **d10** at 10. Eldritch Knight 7 War Magic (cantrip action → weapon attack as a bonus action),
10 Eldritch Strike; one more wizard cantrip at 10; spells known 4 / 5 / 6 / 6 / 7 at 6–10 (PHB p75). Arcane Archer 7
Magic Arrow and Curving Shot (read), one more Arcane Shot option at 7 and 10 (choice). Cavalier 7 Warding Maneuver, 10 Hold the
Line (read). Samurai 7 Elegant Courtier (+WIS to Persuasion; WIS save proficiency, else INT or CHA), 10 Tireless Spirit (read),
Fighting Spirit 10 temp HP at 10. Psi Warrior 7 Telekinetic Adept (Psi-Powered Leap, Telekinetic Thrust), 10 Guarded Mind;
Psionic Energy dice = twice PB, d8 from 5th (TCE p43). Rune Knight 7 Runic Shield (reaction: the attacker rerolls), one more rune at 7 and at 10 (choice;
Runes Known table, TCE p44), 10 Great Stature (Giant's Might +1d8).

### Monk (PHB p76–81; Drunken Master / Kensei / Sun Soul XGE p33–35; Mercy / Astral Self TCE p49–50)
| Lvl | Class | Table: martial arts · ki · speed |
|---|---|---|
| 6 | **Ki-Empowered Strikes** (unarmed strikes count as magical), Tradition feature | **1d6 · 6 · +15 ft** |
| 7 | **Evasion**, **Stillness of Mind** (action: end charmed or frightened on yourself) | 1d6 · 7 · +15 |
| 8 | ASI | 1d6 · 8 · +15 |
| 9 | **Unarmored Movement improvement** (move on walls and water during your move) | 1d6 · 9 · +15 |
| 10 | **Purity of Body** (immune to disease and poison) | 1d6 · 10 · **+20 ft** |

Open Hand 6 Wholeness of Body (action: heal 3 × monk level, 1 / long rest; read). Shadow 6 Shadow Step (bonus action teleport 60
ft between dim/dark spaces, advantage on the next melee attack). Four Elements one more discipline at 6 (choice; 6th-level
ones such as Clench of the North Wind open). Drunken Master 6 Tipsy Sway (Leap to Your Feet, Redirect Attack). Kensei 6 One
with the Blade (read) and a third kensei weapon (choice). Sun Soul 6 Searing Arc Strike (2 ki: Burning Hands as a bonus action
after attacking). Mercy 6 Physician's Touch (Hand of Healing ends a disease or condition; Hand of Harm poisons). Astral Self 6
Visage of the Astral Self.

### Paladin (PHB p82–88; Conquest / Redemption XGE p37–39; Glory / Watchers TCE p53–55)
| Lvl | Class | Table: slots |
|---|---|---|
| 6 | **Aura of Protection** (you and friends within 10 ft add your CHA mod, min +1, to saves) | 4 2 |
| 7 | Oath feature. Tasha's Harness Divine Power **twice** (TCE p53) | 4 3 |
| 8 | ASI | 4 3 |
| 9 | — (oath spells, 3rd level) | 4 3 **2** |
| 10 | **Aura of Courage** (can't be frightened within 10 ft) | 4 3 2 |

Oaths at 7: Devotion Aura of Devotion (can't be charmed), Ancients Aura of Warding (resistance to spell damage), Vengeance
Relentless Avenger, Conquest Aura of Conquest (frightened creatures: speed 0, psychic damage = half paladin level), Redemption Aura
of the Guardian (reaction: take an ally's damage), Glory Aura of Alacrity (+10 ft walking speed; allies starting within 5 ft too),
Watchers Aura of the Sentinel (+PB initiative within 10 ft). Oath spells at 9 (read each oath).

### Ranger (PHB p89–93; Gloom Stalker / Horizon Walker / Monster Slayer XGE p41–43; Fey Wanderer / Swarmkeeper TCE p58–60)
| Lvl | Class | Table: spells known · slots |
|---|---|---|
| 6 | **Favored Enemy** + **Natural Explorer** improvements (one more enemy + language, one more terrain: choices). Tasha's: **Deft Explorer: Roving** (+5 ft walk, climb and swim speed), **Favored Foe d6** | **4** · 4 2 |
| 7 | Archetype feature | 5 · 4 3 |
| 8 | ASI, **Land's Stride** | 5 · 4 3 |
| 9 | — (3rd-level spells) | 6 · 4 3 2 |
| 10 | **Natural Explorer** improvement (third terrain), **Hide in Plain Sight**. Tasha's: **Deft Explorer: Tireless** (temp HP 1d8 + WIS, PB uses; short rest lowers exhaustion), **Nature's Veil** replaces Hide in Plain Sight (bonus action: invisible until your next turn, PB uses) | 6 · 4 3 2 |

Hunter 7 **Defensive Tactics** (choice: Escape the Horde / Multiattack Defense / Steel Will). Beast Master 7 Exceptional Training
(Tasha's Primal Companion too; read). Gloom Stalker 7 Iron Mind (WIS save proficiency, else INT or CHA); spell at 9 (Fear).
Horizon Walker 7 Ethereal Step; spell at 9 (Haste). Monster Slayer 7 Supernatural Defense (read); spell at 9 (Magic Circle). Fey
Wanderer 7 Beguiling Twist; spell at 9 (read). Swarmkeeper 7 Writhing Tide (fly 10 ft and hover, PB uses); spell at 9 (read).

### Rogue (PHB p94–98; Inquisitive / Mastermind / Scout / Swashbuckler XGE p45–47; Phantom / Soulknife TCE p62–65)
| Lvl | Class | Table: sneak attack |
|---|---|---|
| 6 | **Expertise** (two more, skills or thieves' tools: choice) | 3d6 |
| 7 | **Evasion** | **4d6** |
| 8 | ASI | 4d6 |
| 9 | Archetype feature | **5d6** |
| 10 | **ASI** (rogue's extra) | 5d6 |

At 9: Thief Supreme Sneak, Assassin Infiltration Expertise, Arcane Trickster Magical Ambush (AT also gets a wizard cantrip at
10 and spells known 4 / 5 / 6 / 6 / 7 at 6–10, PHB p98), Inquisitive Steady Eye, Mastermind Insightful Manipulator, Scout Superior
Mobility (+10 ft walking), Swashbuckler Panache, Phantom Tokens of the Departed, Soulknife Soul Blades.

### Sorcerer (PHB p99–104; Divine Soul / Shadow / Storm XGE p50–52; Aberrant Mind / Clockwork Soul TCE p66–69)
| Lvl | Class | Table: sorcery points · cantrips · known · slots |
|---|---|---|
| 6 | Origin feature | **6** · **5** · 7 · 4 3 3 |
| 7 | — | 7 · 5 · 8 · 4 3 3 1 |
| 8 | ASI | 8 · 5 · 9 · 4 3 3 2 |
| 9 | — | 9 · 5 · 10 · 4 3 3 3 1 |
| 10 | **Metamagic** (a third option: choice) | 10 · **6** · 11 · 4 3 3 3 2 |

Origins at 6: Draconic Elemental Affinity, Wild Magic Bend Luck, Divine Soul Empowered Healing, Shadow Hound of Ill Omen (read),
Storm Heart of the Storm + Storm Guide, Aberrant Mind Psionic Sorcery + Psychic Defenses, Clockwork Soul Bastion of Law.
Aberrant Mind and Clockwork Soul add spells at 7 and 9 (read their tables).

### Warlock (PHB p105–111; Celestial / Hexblade XGE p54–56; Fathomless / Genie TCE p72–75)
| Lvl | Class | Table: cantrips · known · slots · slot level · invocations |
|---|---|---|
| 6 | Patron feature | 3 · **7** · 2 · 3rd · 3 |
| 7 | — | 3 · 8 · 2 · **4th** · **4** |
| 8 | ASI | 3 · 9 · 2 · 4th · 4 |
| 9 | — | 3 · 10 · 2 · **5th** · **5** |
| 10 | Patron feature | **4** · 10 · 2 · 5th · 5 |

Patrons at 6 / 10: Archfey Misty Escape / Beguiling Defenses. Fiend Dark One's Own Luck / Fiendish Resilience. Great Old One
Entropic Ward / Thought Shield. Celestial Radiant Soul / Celestial Resilience (read). Hexblade Accursed Specter / Armor of Hexes.
Fathomless Oceanic Soul + Guardian Coil / Grasping Tentacles (Tentacle 2d8 at 10). Genie Elemental Gift / Sanctuary Vessel.
Expanded spell lists reach 4th and 5th level. **Invocations with level prerequisites** open: 7th Bewitching Whispers, Dreadful
Word, Sculptor of Flesh, Ghostly Gaze, Trickster's Escape, Talisman's 7th-level one (TCE); 9th Ascendant Step, Minions of Chaos,
Otherworldly Leap, Whispers of the Grave (read the full lists: PHB p110–111, XGE p56–57, TCE p70–71).

### Wizard (PHB p112–119; War Magic XGE p59; Bladesinging / Order of Scribes TCE p76–78)
| Lvl | Class | Table: cantrips · slots |
|---|---|---|
| 6 | Tradition feature | 4 · 4 3 3 |
| 7 | — | 4 · 4 3 3 1 |
| 8 | ASI | 4 · 4 3 3 2 |
| 9 | — | 4 · 4 3 3 3 1 |
| 10 | Tradition feature | **5** · 4 3 3 3 2 |

Two spellbook spells per level, as now. Arcane Recovery grows (half wizard level, round up). Schools at 6 / 10: Abjuration
Projected Ward / Improved Abjuration. Conjuration Benign Transposition / Focused Conjuration. Divination Expert Divination / The
Third Eye. Enchantment Instinctive Charm / Split Enchantment. Evocation Potent Cantrip / Empowered Evocation. Illusion Malleable
Illusions / Illusory Self. Necromancy Undead Thralls (Animate Dead added) / Inured to Undeath. Transmutation Transmuter's Stone /
Shapechanger (Polymorph added). War Magic Power Surge / Durable Magic (read). Bladesinging Extra Attack (a cantrip can replace
one attack) / Song of Defense. Scribes Manifest Mind / Master Scrivener.

### Artificer (TCE p9–23)
| Lvl | Class |
|---|---|
| 6 | **Tool Expertise** (double PB on tool checks) |
| 7 | **Flash of Genius** (reaction: +INT to a check or save within 30 ft; INT-mod uses / long rest) |
| 8 | ASI |
| 9 | Specialist feature |
| 10 | **Magic Item Adept** (attune to 4 items; common/uncommon items cost half and take a quarter of the time) |

Table (TCE p10): infusions known 6 at 6th, 8 at 10th; infused items 3 at 6th, 4 at 10th; cantrips 3 at 10th. New infusions open at
6th (Boots of the Winding Path, Radiant Weapon, Repulsion Shield, Resistant Armor, Spell-Refueling Ring, …) and 10th (Helm of
Awareness, …); Enhanced Arcane Focus / Defense / Weapon become +2 at 10. Specialists at 9: Alchemist Restorative Reagents (elixirs
also give 2d6 + INT temp HP; Lesser Restoration INT-mod times), Armorer Armor Modifications (armor = 4 items for infusions, +2
infused items), Artillerist Explosive Cannon (+1d8 damage, detonate for 3d8 force), Battle Smith Arcane Jolt (2d6 force or
healing, INT-mod uses). Alchemist two elixirs per long rest at 6. Specialist spells at 9 (read).

## 3. New choices at level-up (need picker UI)

- **ASI or feat** at 8 for all, 6 Fighter, 10 Rogue (exists for level 4: reuse).
- **Expertise**: Bard 10 (two skills), Rogue 6 (two, skills or thieves' tools). The level-3/1 pickers exist: reuse.
- **Magical Secrets** (Bard 10) and **Additional Magical Secrets** (Lore 6): spells from **any** class list, up to the level the
  bard can cast. New: a picker across all lists.
- **Metamagic** third option (Sorcerer 10). **Invocations** 4th and 5th (Warlock 7, 9) with level prerequisites; swap one
  invocation on level-up. **Spells known** grow for Bard, Ranger, Sorcerer, Warlock, EK, AT (exists, more rows).
- **Fighter**: Additional Fighting Style (Champion 10), maneuvers +2 at 7 and 10 (Battle Master), Arcane Shot options (Arcane
  Archer 7, 10), runes (Rune Knight 7).
- **Ranger**: favored enemy + language and favored terrain at 6 / 10 (PHB), or Tasha's Deft Explorer benefits (no choice);
  Defensive Tactics (Hunter 7).
- **Barbarian**: Aspect of the Beast animal (Totem 6), Primal Knowledge skill (Tasha's, 10).
- **Monk**: elemental discipline (Four Elements 6), kensei weapon (Kensei 6).
- **Druid / Moon**: higher Wild Shape CR (no choice, but the beast list in the app grows).
- **Cleric**: Blessed Strikes instead of Divine Strike / Potent Spellcasting (Tasha's option, 8).
- **Artificer**: more infusions known at 6 and 10 (read the table), new infusions with level prerequisites.
- **Tasha's versatility** swaps at each ASI.

## 4. Things in the app that assume level 5

- `maxLevel: 5` (`data2014/classes.ts` line ~703), `MAX_LEVEL = 5` (`data/sorcerer.ts`), `FULL_CASTER_SLOTS` (`data/classes.ts`)
  and each class's `cantrips` / `table` / `spellbook` arrays stop at 5.
- `data2014/levels.ts` (features 2–5, `dyn` texts with `l >= 5` steps), `subclasses.ts` (features up to 5), `warlock.ts`
  (invocations up to 5th-level prerequisites), `sorcerer.ts`.
- Resources (`resources.ts`): Channel Divinity 2 / rest, Indomitable, Bardic Inspiration on a short rest already, new uses
  (Flash of Genius, Steps of Night, …).
- Roll specs (`rollSpecs.ts`): rage damage, sneak attack, martial arts, divine strike, Brutal Critical.
- The **Progression** tab: rows 1–5 (`tree/build.ts`), the level-up stories and the **final-level story at 5** for Sorcerer,
  Fighter and Wizard (`ProgressionTab.tsx`, `tree/fx.ts`).
- Golden tests: `classes2014.test.ts`, `levels2014.test.ts`, `tree/tree.test.ts`; the checks `scripts/featurelevels.py`,
  `subclasscheck.py`, `listcheck*.py`, `bookcoverage.ts`.
- Session level picker and "Award a level" (should allow up to 10).
- `ClassTab.tsx` note "Levels above … are coming".

**Task 2 done (2026-12-03):** 2014 classes go to level 10 (`maxLevel` from `TABLE_MAX_LEVEL`; the 2024 Sorcerer stays at 5).
Class spell arrays, warlock invocations, artificer infusions and the third casters read `data2014/tables.ts`. Scaling texts
and trackers follow the tables: rages and rage damage, Bardic Inspiration die, Channel Divinity (2 / rest at 6), Harness
Divine Power (twice from cleric 6 / paladin 7), Destroy Undead CR, Wild Shape CR, monk martial arts and speed, infusions.
Ability Score Improvements at 8 (Fighter 6, Rogue 10): `Character.laterAsi` by level (`asiPick` / `asiPatch` in
`character.ts`; level 4 keeps its old fields), one "Level N feat" card each on the Abilities tab, a to-do at each level,
a warning for a feat taken twice. An unpicked later ASI counts as +2 to the class's main ability, like level 4's default.
Level-up shows "Proficiency bonus +4" at 9. The Wiki lists features to 10. The Progression tree still draws rows 1–5
(task 19) but its Level up button and the final-level story follow the class's top level (`Tree.topLevel`).
Tests: `levels610.test.ts`; browser check: `node scripts/qa-levels.mjs` (imports a level-5 Life cleric with the test
account, levels it to 10 through the Level up window, deletes it).

**Task 3 done (2026-12-03):** 107 spells of 4th and 5th level (PHB 77, Xanathar's 26, Tasha's 4) plus three 3rd-level
spells rangers and paladins reach at 9th that were missing (Lightning Arrow, Conjure Barrage, Blinding Smite).
- Data: `data2014/spells45.ts`, made by `python scripts/spells45.py` (stats from the SRD file or the book's header lines;
  one-line summaries; class lists read off the pages: PHB p207-211, XGE p147-149, TCE class sections). Names:
  `scripts/spells45-names.txt`. Edit the script, not the generated file.
- Full text: `public/spell-text-2014.json` (364 spells) via `python scripts/spelltext.py <names-all + spells45-names>` then
  `python scripts/spelltextclean.py`. New in the cleaner: SRD alias names for the 7 new wizard-named spells, hand entries for
  headings the scan garbles (`scripts/spelltext-manual.json`: Charm Monster, Shadow of Moil, the two Mordenkainen's
  spells), the SRD file's Markdown made into tables / plain leads (also fixes `**` in 6 older spells), book text instead of
  the SRD for Fire Shield, Hold Monster and Creation (the SRD file rewords them), fixes for SRD spells too. Hand fixes
  checked on the pages: 40 OCR slips, stat blocks for the four Summon spells, tables for Creation, Reincarnate, Scrying.
- The Wiki shows SRD spells under the book's name (Evard's Black Tentacles, not a second Black Tentacles) and with the
  book's text. Level labels go to 9th.
- Checks: `listcheck.py` (PHB, now to 5th), `listcheck_xge.py`, `listcheck_tce.py`: no differences (two PHB scan quirks
  noted in the script: the paladin list prints "Destructive Smite", the scan garbles Cloudkill). Tests:
  `spells45.test.ts` (list sizes per class, text and page for each, every 7th/9th-level subclass spell exists, a wizard can
  learn them at 9). Browser: `node scripts/qa-spells45.mjs`.
- Not done: the Artificer's 4th/5th-level list (artificers reach 4th-level slots at 13th).

**Tasks 4–6 done (2026-12-03):**
- Shared choices: Expertise grows by level (`ClassDef.expertise.more`, `expertiseLimit`: Rogue 4 at 6th, Bard 4 at 10th);
  Magical Secrets (`Character.secrets`, `secretsAt` in derive.ts: Bard 10th two of the Spells Known, Lore 6th two more;
  any class's list, a level the bard can cast; picked on the Class tab with a search, `SecretsCard`); Tasha's versatility
  swaps as optional to-dos at each improvement level. Subclass pick counts carry past their last level (`picksAt`), and
  subclass features can have level text (`dyn`), shown on the sheet and in the Level up window.
- Barbarian: Feral Instinct, Instinctive Pounce (TCE), Brutal Critical, Primal Knowledge at 10 (TCE); all 7 paths at 6
  and 10 (Aspect of the Beast is a pick: bear / eagle / wolf, the PHB's three); Storm Aura, Spirit Shield grow by level.
- Bard: Countercharm, Song of Rest d8, Expertise and Magical Secrets at 10; all 7 colleges at 6 (Lore: Additional Magical
  Secrets; Valor / Swords: Extra Attack); Mantle of Inspiration, Psychic Blades, Performance of Creation grow by level.
- Tests in `levels610.test.ts`; browser `node scripts/qa-classes610.mjs` (Lore bard and Totem barbarian 5 → 10).
- Roll chips for Brutal Critical and the like come with task 18; tree rows with task 19.

## 5. Tasks (in order)

Each task ends with: tests passing, the book checks run, and a short browser check. Ticked in `CHECKLIST.md`.

1. **Tables from the page images.** Transcribe and confirm every class table for levels 6–10 (the numbers above plus the
   Artificer, Eldritch Knight, Arcane Trickster, Rune Knight runes, Psi Warrior dice, Battle Master, Warlock, Sorcerer, Monk
   columns) and the per-subclass spell tables for 7th and 9th level. Output: a checked data file the code reads.
2. **Engine to 10.** `maxLevel` 10 for all 13 classes; slots, cantrips, spells known, spellbook, PB, HP, ASI levels from task 1;
   level up / down 6–10 working with "skip for later"; session level picker and Award a level to 10; remove the "coming" note.
   No new features yet: tests for numbers only.
3. **4th- and 5th-level spells.** All PHB / XGE / TCE spells of 4th and 5th level: data, class lists, full text with book
   pages, Wiki, and the list checks extended. (Largest task; can run beside 4–15.)
4. **Shared choices.** ASI/feat at 6/8/10, Expertise at 6/10, versatility swaps, more spells known, Magical Secrets picker
   (any class list).
5. **Barbarian 6–10** (class + 7 paths).
6. **Bard 6–10** (class + 7 colleges).
7. **Cleric 6–10** (class + 12 domains, domain spells 7/9, Channel Divinity 2/rest, Blessed Strikes option).
8. **Druid 6–10** (class + 7 circles, circle spells, Wild Shape CR 1 with flying, Moon CR by level).
9. **Fighter 6–10** (class + 8 archetypes, maneuvers, arcane shots, runes, second fighting style, EK spells).
10. **Monk 6–10** (class + 8 traditions, disciplines, kensei weapon).
11. **Paladin 6–10** (class + 7 oaths, auras, oath spells at 9).
12. **Ranger 6–10** (class + 7 archetypes, favored enemy/terrain or Deft Explorer, subclass spells).
13. **Rogue 6–10** (class + 9 archetypes, AT spells).
14. **Sorcerer 6–10** (class + 7 origins, third metamagic, origin spells).
15. **Warlock 6–10** (class + 7 patrons, 4th/5th-level slots, invocations 4 and 5 with level prerequisites, expanded lists).
16. **Wizard 6–10** (class + 11 traditions).
17. **Artificer 6–10** (class + 4 specialists, infusions 6th/10th, specialist spells).
18. **In play.** Resources and roll chips for everything new (uses per rest, damage dice, auras on the Sheet).
19. **Progression tab to 10.** Rows 6–10 for every class's tree, level-up stories for the new levels, the final-level story
    moves to the highest level in the app (user, 2026-12-03; the code ties it to `maxLevel`, so it follows).
20. **Checks and browser QA.** Book checks for 6–10 (feature levels, subclass spells, list check for 4th/5th), golden tests for
    a few characters at 10, a browser round on PC and phone.

Order: 1 → 2 → 3 (start early) → 4 → classes 5–17 (one at a time, each shippable) → 18 → 19 → 20.

### Tasks 7–17 done (2026-12-03)

- **Where:** class and subclass features 6–10 for the 11 remaining classes in `data2014/features610.ts` (`CLASS_610`,
  `SUB_610`, `SAVES_610`), merged by `with610()` in `data2014/classes.ts` (also for the sorcerer branch). Subclass spells of
  7th/9th level from `SUBCLASS_SPELLS_7_9` (tables.ts) attached there too (`withSubclassSpells`): always-prepared lists,
  Circle of the Land terrains, warlock expanded lists and the Genie kinds. An unknown spell name throws at load.
- **Picks that grow** (subclasses.ts): Battle Master maneuvers 5 at 7, superiority dice 5 / d10 at 10 (dyn); Arcane Shots 3
  at 7; Runes 3 at 7 + Hill and Storm runes (`level: 7`); Four Elements 2 disciplines at 6 + Clench of the North Wind and
  Gong of the Summit (`level: 6`); Kensei 3 weapons at 6; Hunter's Defensive Tactics at 7 (a `picks` list). A pick option
  with `level` is disabled below it and warned about in derive.
- **New choices:** Champion's Additional Fighting Style (`fightingStyle2`, card + to-do `fighting-style-2`); PHB ranger's
  second favored enemy and terrain at 6 and third terrain at 10 (`favoredEnemy2`, `favoredTerrain2/3`, to-do section
  `ranger`); Tasha's ranger gets Roving / Tireless / Nature's Veil instead, Favored Foe d4 → d6 at 6.
- **Numbers on the sheet:** Aura of Protection on the paladin's own saves; Remarkable Athlete (half PB, round up) on STR/DEX/CON
  checks and initiative; WIS save proficiency at 7 for Samurai and Gloom Stalker (`saveAt`); champion's second style counts
  for Defense / Archery.
- **Invocations** with level 7 / 9 prerequisites (12 from PHB, XGE, TCE) and **infusions** needing artificer 6 / 10 (Boots of the
  Winding Path, Radiant Weapon, Repulsion Shield, Resistant Armor, Spell-Refueling Ring, Helm of Awareness, the Replicate
  Magic Item 6th / 10th tables).
- Level-up "X improves" lines only list features on the character's sheet (no Tasha's option the player didn't take).
- **Checked:** `levels610.test.ts` (25 tests: every subclass has a 6–10 feature, subclass spells, aura, athlete, saves,
  second style, ranger picks, growing picks, prerequisites, uses); the To do section test now runs every class 1–10.
  Browser (`node scripts/qa-classes610.mjs <base> b|d`): Life Cleric, Champion, Fiend Warlock, Hunter Ranger, Open Hand Monk,
  Moon Druid, Devotion Paladin, Arcane Trickster, Draconic Sorcerer, Evoker, Battle Smith leveled 5 → 10 through the
  Level up window; no page errors; test characters deleted.
- **Not modelled as numbers (text only):** Divine Strike / Potent Spellcasting damage, Elemental Affinity, Empowered
  Evocation, Aura of Conquest damage, Arcane Jolt, Power Surge. Task 18 adds trackers and roll chips.

### Tasks 18–20 done (2026-12-03)

- **18 In play.** Trackers: every feature `uses` text up to 10th level parses (test); Superiority dice grow (5 at 7, d10 at
  10), Psionic Energy dice d8 from 5th (TCE p43/p63, both confirmed), once-a-rest invocations, and the three that never had
  one (Balm of the Summer Court, Healing Light, Eldritch Cannon). Roll chips (`classRolls` in `rollSpecs.ts`): Divine
  Strike by domain, Blessed Strikes, Favored Foe d4/d6, Dread Ambusher, Psionic Energy die, Deft Strike, Enhanced Bond,
  Cauterizing Flames, Cosmic Omen, Dark One's Own Luck, Armor of Hexes, Tentacle of the Deeps / Guardian Coil (2d8 at 10),
  Bend Luck, Warding Maneuver, Arcane Jolt, Explosive Cannon, Restorative Reagents. Roll breakdowns now name Aura of
  Protection (saves) and Remarkable Athlete (checks, initiative) instead of "Other bonuses".
- **19 Progression tree to 10.** `tree/build.ts` draws rows 1–10: the subclass's later powers (the picked subclass's
  feature names, or "<Subclass> power" waiting until one is picked: `waitsFor`), 4th/5th-level spells and +1 cantrip at
  7/9/10 (paladin, ranger, artificer 3rd at 9), Proficiency +4 at 9, +1 Metamagic / +1 Eldritch Invocation where the
  count grows. `ProgressionTab.tsx`: the card grows one row step per level above 5; a level-up centres the new row; on
  opening, the character's row is brought into sight once if it's below the fold; the side panel is sticky. The final-level
  story plays at 10 (it follows `topLevel`).
- **20 Checks.** `python scripts/subclasscheck.py` (window widened for 5-row tables): 268 confirmed, the rest are OCR
  spellings, each looked at in the book text. `python scripts/featurelevels.py`: every flagged 6–10 level read in the book
  text and matches (the script picks up the next row of XGE/TCE feature tables). `listcheck.py`: no differences. Golden
  tests at 10 (`levels10golden.test.ts`: HP and PB for every class, slots, cantrips, spells known, spellbook, sorcery
  points, invocations, pact slots, Lay on Hands, ki, speed, Sneak Attack, rages, dice pools). Browser
  (`node scripts/qa-tree610.mjs`): tree PC and phone, the final story at 10, roll chips on the Sheet, Level up window at
  phone width; no sideways scroll, no page errors.
- Found along the way, fixed 2026-12-04: an imported character file without `subclass` (or with another class's) used to
  keep the sample character's "draconic"; now `dnd2014.normalize` gives the class's first subclass (none below the
  subclass level; the user: "add the first subclass available, we don't care which one"). An explicit `""` stays.

### After the tasks (2026-12-04)

- Spell damage chips add the feature bonuses (`spellDamageAdds` in `rollSpecs.ts`, used by the Spells tab and the session
  roll page): Potent Spellcasting (WIS, cleric cantrips), Elemental Affinity (CHA, damage of the dragon ancestry's type),
  Empowered Evocation (INT, wizard evocation spells). Only on the first damage roll with a named type, never on
  "increases by 1d10" text. Aura of Conquest and Power Surge are flat numbers (half the paladin / wizard level), already
  shown in their text; Power Surge has no tracker (its count resets to one on a long rest, which pools can't do).