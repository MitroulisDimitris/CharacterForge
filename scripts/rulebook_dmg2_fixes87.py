"""Proofread fixes for the 8.7 pages (Tasha's group patrons and DM tools, built from the text copy by tce87.py); operations: see rulebook_dmg2.py."""
import tce87_tables as X

D = "—"


def epi(start, text):
    """The epigraph of a page (Tasha's remark in its box): one note part."""
    return ("repl", start, [{"note": text + " — Tasha"}])


def roles(rows):
    return [["Role", "Backgrounds"]] + [list(r) for r in rows]


def tab(header, rows):
    return [list(header)] + [list(r) for r in rows]


STEAL_ROLES = roles([
    ("Burglar", "Criminal, Folk Hero, Noble, Outlander, Urchin"),
    ("Muscle", "Criminal, Entertainer, Outlander, Sailor, Soldier"),
    ("Con Artist", "Acolyte, Charlatan, Criminal, Entertainer, Noble, Urchin"),
    ("Cleaner", "Acolyte, Charlatan, Guild Artisan, Noble, Soldier"),
    ("Mastermind", "Acolyte, Criminal, Folk Hero, Noble, Sage"),
    ("Mole", "Any"),
])
RELIGIOUS_ROLES = roles([
    ("Councilor", "Acolyte, Folk Hero, Hermit, Sage, Urchin"),
    ("Defender", "Acolyte, Criminal, Folk Hero, Outlander, Soldier"),
    ("Ascetic", "Acolyte, Entertainer, Hermit, Sage, Soldier"),
    ("Inquisitor", "Acolyte, Criminal, Noble, Sailor, Soldier"),
    ("Emissary", "Acolyte, Charlatan, Entertainer, Noble, Sailor"),
    ("Chosen One", "Any"),
])
MILITARY_ROLES = roles([
    ("Combatant", "Criminal, Folk Hero, Outlander, Sailor, Soldier"),
    ("Tactician", "Acolyte, Folk Hero, Noble, Outlander, Sage, Soldier"),
    ("Medic", "Acolyte, Folk Hero, Hermit, Sage, Soldier"),
    ("Scout", "Hermit, Outlander, Sailor, Soldier, Urchin"),
    ("Provocateur", "Acolyte, Charlatan, Criminal, Entertainer, Noble"),
    ("Spy", "Any"),
])
RELIGIOUS_CONTACT = tab(("d6", "Contact"), [
    ("1", "Shadow Tongue. A mysterious speaker for your order advises your next steps but fears being discovered by a powerful rival faith."),
    ("2", "Inspired Creator. A gifted artisan conveys the will of the divine through prophetic song or artwork."),
    ("3", "Mysterious Text. The gradual translation of a secret holy text points you toward the next step of a divine destiny."),
    ("4", "Fierce Inquisitor. A severe hierarch directs you to cleanse wickedness from a region, from the order, or from within yourself."),
    ("5", "Beloved Healer. A famed healer guides you to where you'll be needed most, even if their reasons are unclear until you arrive."),
    ("6", "Divinity's Voice. Otherworldly messages direct you to undertake divine quests."),
])
SOVEREIGN_QUESTS = tab(("d6", "Quest"), [
    ("1", "International Espionage. You attempt to steal intelligence, national symbols, or super weapons from an enemy power."),
    ("2", "Undermine Rival. You seek to weaken or remove a rival to the regent's rule—perhaps a general, an archdruid, or a noble with a claim to the throne."),
    ("3", "Expel Corruption. You help the sovereign reform their government, rooting out institutional vices."),
    ("4", "Subvert Blame. The sovereign is caught in an embarrassing affair. Make it disappear."),
    ("5", "Test Heir. You prepare the sovereign's heir for the challenge of taking the throne."),
    ("6", "Desperate Diplomacy. You seek to make peace with a force or entity that could wipe out your nation."),
])
PARTY_ORIGIN = tab(("d6", "Origin Story"), [
    ("1", "The characters grew up in the same place and have known each other for years."),
    ("2", "The characters have united to overcome a foe."),
    ("3", "The characters were brought together by a common benefactor who wishes to sponsor their adventures."),
    ("4", "A funeral brings the characters together."),
    ("5", "A festival brings the characters together."),
    ("6", "The characters find themselves trapped together."),
])
MONSTER_RESEARCH = tab(("Type", "Suggested Skills"), [
    ("Aberration", "Arcana"), ("Beast", "Animal Handling, Nature, or Survival"), ("Celestial", "Arcana or Religion"), ("Construct", "Arcana"),
    ("Dragon", "Arcana, History, or Nature"), ("Elemental", "Arcana or Nature"), ("Fey", "Arcana or Nature"), ("Fiend", "Arcana or Religion"),
    ("Giant", "History"), ("Humanoid", "History"), ("Monstrosity", "Nature or Survival"), ("Ooze", "Arcana or Survival"),
    ("Plant", "Nature or Survival"), ("Undead", "Arcana or Religion"),
])
GIANTS = tab(("d4", "Desired Offering"), [
    ("1", "A dwarf admitting giant-craft to be superior to dwarf-craft"), ("2", "A strong working animal"), ("3", "Multiple barrels of ale"), ("4", "Treasure stolen from a rival giant"),
])
HUMANOIDS = tab(("d4", "Desired Offering"), [
    ("1", "Promising to find a lost item of great importance to their culture"),
    ("2", "Challenging them to a type of friendly contest, such as dancing, singing, or drinking"),
    ("3", "Recovering something they've lost"),
    ("4", "Information on a foe's secrets or weaknesses"),
])
ROAD_KEYS = tab(("d6", "Key"), [
    ("1", "Throwing a silver orb through an ancient arch"), ("2", "Spilling a pint of humanoid blood"), ("3", "Calling the name of a specific archfey three times"),
    ("4", "Wearing the regalia of a lost royal dynasty"), ("5", "Permanently sacrificing a memory of joy"), ("6", "Being the descendant of a legendary hero"),
])
HAZARD_SPELLS = tab(("Natural Hazard", "Approximate Spell"), [
    ("Ball lightning", "Chromatic orb"), ("Blizzard", "Cone of cold, ice storm, sleet storm"), ("Earthquake", "Earthquake"), ("Falling debris", "Conjure barrage, conjure volley"),
    ("Flood", "Control water, tsunami"), ("Fog", "Fog cloud"), ("Lava bomb", "Fireball, produce flame"), ("Lightning", "Call lightning, lightning bolt"),
    ("Meteor", "Fireball, meteor swarm"), ("Mirage", "Hallucinatory terrain"), ("Pyroclastic flow", "Incendiary cloud"), ("Radiation", "Blight, circle of death"),
    ("Smoke", "Fog cloud"), ("St. Elmo's fire", "Faerie fire"), ("Swamp gas", "Dancing lights"), ("Tidal wave", "Tsunami"), ("Toxic eruption", "Acid splash"),
    ("Toxic gas", "Cloudkill, stinking cloud"), ("Thunder", "Thunderwave"), ("Volcanic lightning", "Storm of vengeance"), ("Whirlpool", "Control water"),
    ("Wildfire", "Fire storm, wall of fire"), ("Windstorm", "Gust of wind"),
])
JUVENILE_MIMIC = {"block": [
    "Juvenile Mimic", "Tiny monstrosity (shapechanger)", "Armor Class 11", "Hit Points 7 (2d4 + 2)", "Speed 10 ft., climb 10 ft.",
    "STR 1 (−5) · DEX 12 (+1) · CON 13 (+1) · INT 10 (+0) · WIS 13 (+1) · CHA 10 (+0)",
    "Skills Stealth +3", "Damage Immunities acid", "Condition Immunities prone", "Senses darkvision 60 ft., passive Perception 11",
    "Languages Common, Undercommon, telepathy 120 ft.", "Challenge 0 (10 XP) · Proficiency Bonus +2",
    "False Appearance (Object Form Only). While the mimic remains motionless, it is indistinguishable from an ordinary object.",
    "Spider Climb. The mimic can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.",
    "Actions",
    "Bite. Melee Weapon Attack: +3 to hit, reach 5 ft., one target. Hit: 1 piercing damage plus 2 (1d4) acid damage.",
    "Shape-Shift. The mimic polymorphs into an object or back into its true, amorphous form. Its statistics are the same in each form. Any equipment it is wearing or carrying isn't transformed. It reverts to its true form if it dies.",
]}

FIXES87 = {
    "tce-group-patrons": [
        ("sub", "together by the quests it embarks on", "Each adventuring group is bound together by the quests it embarks on"),
        ("repl", "Academy Guild", ["• Academy", "• Ancient Being", "• Aristocrat", "• Criminal Syndicate", "• Guild", "• Military Force", "• Religious Order", "• Sovereign"]),
    ],
    "tce-patron-academy": [
        epi("For all you novice wizards", "For all you novice wizards thinking about magic training, seriously consider apprenticing. I know liches who are still paying off their academy loans."),
    ],
    "tce-patron-ancient-being": [
        epi("Any time an unfathomably", "Any time an unfathomably powerful entity sweeps in and offers godlike rewards in return for just a few teensy favors, it's a scam. Unless it's me. I'd never lie to you, reader dearest."),
        ("dropif", "Unless it's me."), ("dropif", "AZALIN, THE LICH,"), ("dropif", "Spies on Castle"), ("dropif", "RAVENLOFT."),
    ],
    "tce-patron-aristocrat": [
        epi("There's a Bandit Kingdoms saying", "There's a Bandit Kingdoms saying that I'm forgetting—something like “those who rub against money are closest when the collectors come.” I don't remember the specifics, but it seems applicable here."),
        ("dropif", "A Wooo ELF"), ("dropif", "| don't remember the specifics"), ("head", "Aristocrat Aristocrat Perks", "Aristocrat Perks"),
    ],
    "tce-patron-criminal-syndicate": [
        epi("Crime—what's the point?", "Crime—what's the point? Why steal from someone when you can simply outwit them or turn them into a toad?"),
        ("sub", "Syndicate-Ow ned", "Syndicate-Owned"), ("dropif", "9I"), ("settable", 2, STEAL_ROLES),
    ],
    "tce-patron-guild": [
        epi("There's power in groups.", "There's power in groups. One bee's a pest, but nobody messes with the swarm."),
        ("dropif", "mm ' ah"), ("dropif", "VILLAINOUS MASTER OF THE BAKERS' GUILD."), ("sub", "il 4 ie, can locate", "You can locate"), ("join", "You can locate or sell"),
        ("head", "Guil_d Quests", "Guild Quests"),
        ("splitre", "Equipment. You can requisition", r"(?<=[.!?”\"]) (?=Resources\. )"),
    ],
    "tce-patron-military-force": [
        epi("The shele machine of war", "The whole machine of war is barbaric. In a sane world, conflicts would be resolved by contests of apocalyptic magics or by continent-reshaping brawls between titanic, soul-fueled reptiles. You know, reasonable options."),
        ("drop", "In a sane world, conflicts"),
        ("sub", "Y our rank", "Your rank"),
        ("headbeforepart", "You might join a military force", "Military Force Envoys"),
        ("cutbefore", "The Military Force Envoy Roles table", "MILITARY Force ENvoy ROLES"),
        ("repl", "MILITARY Force ENvoy ROLES", [{"head": "Military Force Envoy Roles"}, {"table": MILITARY_ROLES}]),
    ],
    "tce-patron-religious-order": [
        epi("Sure, serve that religious order", "Sure, serve that religious order, and soon you'll be doing a thousand loads of your high priest's laundry, because—conveniently—it's divine will."),
        ("dropif", "ACOLYTES PREPARE FOR A COQUATL FESTIVAL."), ("sub", "_ Divine Service.", "Divine Service."),
        ("repl", "d6 Contact Shadow Tongue", [{"table": RELIGIOUS_CONTACT}]),
        ("drop", "Inspired Creator."), ("drop", "Fierce Inquisitor."), ("drop", "Beloved Healer."), ("drop", "Divinity's Voice."),
        ("settable", 2, RELIGIOUS_ROLES),
    ],
    "tce-patron-sovereign": [
        epi("I never had much interest in ruling", "I never had much interest in ruling, partly because the titles all sound so stuffy. But “witch queen” has a lovely ring to it, don't you think?"),
        ("dropif", "CHALLENGES OF BEING A PATRON."), ("settable", 3, SOVEREIGN_QUESTS),
    ],
    "tce-dm-tools": [
        ("sub", "tools when preparing and running", "The Dungeon Master employs many tools when preparing and running"),
    ],
    "tce-session-zero": [
        epi("Establish boundaries.", "Establish boundaries. And if anyone crosses them, speak up. If they don't listen, there's always cloudkill ..."),
        ("dropif", "I Tasha |"), ("dropif", "139)"), ("dropif", "140"), ("dropif", "Julian Kok"),
        ("headbeforepart", "A DM running a game for one player", "Running a Game for One Player"),
        ("splithead", "House RULES ", "House Rules"),
    ],
    "tce-sidekicks": [
        ("subif", "group Starts out", "group starts out"),
        epi("My soon-to-be sidekick", "My soon-to-be sidekick could learn a thing or two from all this—more material for Project Humblekainen."),
    ],
    "tce-parleying": [
        epi("Why fight if a lively chat", "Why fight if a lively chat is possible? If things get out of hand, just show yourself out with a dimension door."),
        ("repl", "Type Suggested Skills", [{"table": MONSTER_RESEARCH}]),
    ],
    "tce-puzzles": [
        epi("Why create a solvable puzzle?", "Why create a solvable puzzle? Just pose an enigmatic question without an answer and watch your trespassers squirm!"),
        ("head", "Way Use Puzzles?", "Why Use Puzzles?"),
        ("splitre", "To encourage a party", r" (?=To provide an opportunity)"), ("bul", "To encourage a party"), ("bul", "To provide an opportunity"),
        ("splitre", "• To reveal a secret", r" (?=Some puzzles can take considerable time)"),
        ("subif", "4 J Additionally", "Additionally"),
    ],
}


FIXES87.update({
    "tce-sidekick-expert": [
        ("after", "To gain the Expert class", {"head": "The Expert"}),
        ("after", "The Expert", {"table": X.EXPERT["table"]}),
    ],
    "tce-sidekick-spellcaster": [
        ("after", "A sidekick gains the following class features", {"head": "The Spellcaster"}),
        ("after", "The Spellcaster", {"table": X.SPELLCASTER["table"]}),
        ("sub", "Role Spell List Ability Mage Wizard Intelligence Healer Cleric and Druid Wisdom Prodigy Bard and Warlock Charisma ", ""),
        ("before", "Spell Slots. The Spellcaster table shows", {"table": X.SPELLCASTING_ROLES["table"]}),
        ("splitre", "Spell Slots. The Spellcaster table", r"(?<=[.!?]) (?:\. )?(?=Spells Known\. )"),
        ("subif", ". Spells Known.", "Spells Known."),
        ("splitat", "Mage: mage hand", "Mage: mage hand, ray of frost, thunderwave"),
        ("splitat", "Healer: cure wounds", "Healer: cure wounds, guidance, sacred flame"),
        ("splitat", "Prodigy: eldritch blast", "Prodigy: eldritch blast, healing word, light"),
        ("splitat", "Spell save DC = 8", "Spell save DC = 8 + sidekick's proficiency bonus + spellcasting ability modifier"),
        ("splitat", "Spell attack modifier =", "Spell attack modifier = sidekick's proficiency bonus + spellcasting ability modifier"),
    ],
    "tce-sidekick-warrior": [
        ("after", "A sidekick gains the following class features", {"head": "The Warrior"}),
        ("after", "The Warrior", {"table": X.WARRIOR["table"]}),
    ],
})


FIXES87.update({
    "tce-parleying": [
        epi("Why fight if a lively chat", "Why fight if a lively chat is possible? If things get out of hand, just show yourself out with a dimension door."),
        ("repl", "Type Suggested Skills", [{"table": MONSTER_RESEARCH}]),
        ("head", "Monsters' Desires Aberrations", "Monsters' Desires"),
        ("inshead", "Monsters' Desires", "Aberrations"),
        ("dropif", "Fey"), ("headbefore", 7, "Fey"), ("head", "Fi Ends", "Fiends"),
        ("settable", 9, GIANTS), ("tableafter", 9, HUMANOIDS), ("headbefore", 10, "Humanoids"),
    ],
    "tce-environmental-hazards": [("page", [
        {"note": "When your earliest memories are of growing up in the Feywild, things like time-warping mushrooms, mind-bending fruit, and giant tabby cats seem far less whimsical and way more, \u201cCould we please just move to the Material Plane so I can have some scrap of a normal childhood?!\u201d \u2014 Tasha"},
        "This section explores how to add fantastical challenges to any locale and ways to further bring an adventure's setting to life.",
        "When a creature's name appears in bold in a table herein, that indicates that you can find the creature's stat block in the Monster Manual.",
    ])],
    "tce-supernatural-regions": [("page", [
        "Not all lands thrive as nature intended. Magical forces, strange interlopers, or tragic events can alter an area's destiny, fundamentally changing the land. While the flora, fauna, structures, and inhabitants might remain unaffected, the land's innate character takes on new qualities.",
        "A supernatural region is permeated by a preternatural force in an area as large or small as you wish. In the affected area, certain effects and brief encounters reinforce an underlying theme. These effects occur as characters traverse an influenced region or add interest to a specific affected location.",
        "The descriptions of the following supernatural regions summarize the region, present a table of potential effects within the affected area, and note triggers for a random effect. Feel free to customize the effects of each region to suit any adventure.",
        "The effects of a region occur whenever you please, at the time each description suggests, or under one or more of the following circumstances:",
        "\u2022 Soon after the party first enters the region",
        "\u2022 When a creature loses more than half its hit points",
        "\u2022 When a creature casts a spell of 1st level or higher",
        "\u2022 When a creature activates a magic item",
        "\u2022 When a creature makes an exceptionally loud noise or otherwise attracts attention",
        "\u2022 When the party spends at least 30 minutes in the same region",
    ])],
    "tce-region-blessed-radiance": [("dropif", "A Blessed Ki-rin Shrine")],
    "tce-region-psychic-resonance": [("subif", "PsYCHIC RESONANCE d100 ", ""), ("subif", "mind blank spel! for", "mind blank spell for"), ("subif", "emotional ve experience", "emotional experience"), ("dropif", "a isa oa")],
    "tce-phenomenon-eldritch-storms": [("dropif", "Eloritch Storm")],
    "tce-phenomenon-emotional-echoes": [("dropif", "Titus Lunter (L), Robin Ola")],
    "tce-phenomenon-primal-fruit": [("dropif", "April Prime")],
    "tce-phenomenon-mimic-colonies": [("dropif", "Mimic Colony")],
})


SCHOOLS = r"(?<=[.]) (?=(?:Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation)\. )"
WORDSEARCH = [list(r) for r in (
    "NUWBEMUEFNHB", "EINHATGCEMIT", "TCDGMRMONALI", "AGIAMAANCGLO", "OCVGENGJHIUI", "CMIMASIUACSM", "ITNGAMCRNGIE",
    "GOABJURATION", "AITEGTMTMMNG", "MGIAMAGIEAAM", "EVOCATIONGGA", "AINOBITNTIMG", "GNECROMANCYI", "CIGAMNIGAMNC")]
FOUR_BY_FOUR = tab(("III", "I", "II", "III", ""), [("✦", "", "", "✦", "III"), ("", "", "", "", "II"), ("✦", "✦", "", "", "III"), ("", "✦", "✦", "", "I")])
COMPONENTS = tab(("Spell", "Material Component"), [
    ("Mage armor", "Iron"), ("Shatter", "Gold dust"), ("Arcane eye", "Copper piece"), ("Arcane lock", "Magnifying glass"),
    ("Sunbeam", "Cured leather"), ("Hold person", "Mica"), ("Detect thoughts", "Water"), ("Tidal wave", "Bat fur"),
])
SPIRITS = [
    "\u2022 Quartz. Antonio",
    "\u2022 Garnet. Ella, Ethan, Ember, Edwina, Ernest",
    "\u2022 Citrine. Hobert, Holden, Hilda, Haddon, Hugo, Hera, Hessy, Hemma",
    "\u2022 Amber. Ivy, Iris, Ian, Idris, Iggy, Imelda, Ice, Innis, Isabella",
    "\u2022 Ruby. Lou, Leela, Lowan, Lannis, Lake, Luke, Leila, Leean, Luna, Luvia, Lee, Leira",
    "\u2022 Sapphire. Mona, Maethius, Merry, Moon, Medea, Martha, Marni, Moen, Mava, Moloth, Mo, Mia, Miranda",
    "\u2022 Amethyst. Nox, Neville, Norman, Ned, Nadia, Nian, Nero, Nick, Narice, Nava, Nia, Nicol, Nestor, Nera",
    "\u2022 Onyx. Paul, Pam, Pluck, Petra, Pax, Pia, Paden, Po, Pacey, Pima, Peck, Pablo, Piers, Pom, Peleg, Peet",
]

FIXES87.update({
    "tce-puzzle-creature-paintings": [
        ("repl", "Painting Number Letter", [{"table": X.CREATURE_PAINTINGS["table"]}]), ("dropif", "Werewolf 1 W Kobolds"), ("subif", " | ", " "),
    ],
    "tce-puzzle-reckless-steps": [
        ("dropif", "NN"), ("subif", "Diacram 4.1: Reckvess Steps Puzzle SOLUTION on the tiles", "on the tiles"),
        ("splitre", "Abjuration.", SCHOOLS), ("splitre", "Divination.", SCHOOLS),
    ],
    "tce-puzzle-skeleton-keys": [("repl", "Lock Key Bat Three teeth", [{"table": X.SKELETON_KEYS["table"]}])],
    "tce-puzzle-all-that-glitters": [
        ("dropif", "4 b"), ("dropif", "A Spirit Escapes"), ("dropif", "A GEMSTONE."), ("dropif", "Claudio Pozas"),
        ("repl", "Quartz. Antonio", SPIRITS + ["\u2022 Jade. Ren, Ryannis, Rue, Romag, Redd, Remy, Ria, River, Rhonda, Resta, Rhys, Ron, Ricker, Rey, Ro, Rowan, Regan, Rhiannon"]),
        ("splitre", "Gem Amount Letter", r"(?<=Sapphire 13 M) "), ("repl", "Gem Amount Letter", [{"table": X.GEM_INVENTORY["table"]}]),
    ],
    "tce-puzzle-eye-of-the-beholder": [("subif", "| You don't want", "You don't want"), ("subif", "Suddenly, l your", "Suddenly, your"), ("subif", " | ", " "), ("join", "You don't want to make a wrong turn"), ("dropif", "10 POZAS"), ("subif", "ultimately exits the maze. exits the maze.", "ultimately exits the maze.")],
    "tce-puzzle-four-by-four": [("dropif", "Diacram 4.2:"), ("head", "Solution _", "Solution"), ("subif", " _ inscription", " inscription"), ("subif", "IHI", "III")],
    "tce-puzzle-illusive-island": [("dropif", "Diacram 4.3:"), 
        ("subif", " Diacram 4.3: IL.usive Istano PuzzLE SOLUTION", ""), ("splithead", "MAP ", "Map"),
    ],
    "tce-puzzle-material-components": [("headbeforepart", "Any character has the option of making these ability checks", "Hint Checks")],
    "tce-puzzle-members-only": [
        ("splitre", "If the characters continue watching", r"(?<=[.\u201d\"]) (?=(?:First|Second|Third|Fourth|Fifth) Visitor\. )"),
        ("repl", "Number Provided Response Required", [{"table": X.PASSWORDS["table"]}]),
    ],
    "tce-puzzle-exact-change": [
        ("head", "Solution a", "Solution"), ("subif", "alarm ora trap", "alarm or a trap"), ("subif", " | ", " "),
        ("resub", "Diacram 4\\.5: .*? The verse explains", "The verse explains"),
        ("after", "Diagram 4.5 shows how", {"table": X.EXACT_CHANGE["table"]}),
    ],
    "tce-puzzle-four-elements": [
        ("dropif", "Avy Vvaavaavvvaa"), ("splithead", "MOSAICS ,", "Mosaics"), ("subif", "_ Even patterns", "Even patterns"),
        ("subif", "interweaving multiple patterns", "Interweaving multiple patterns"),
    ],
    "tce-puzzle-haunted-hallway": [
        ("subif", "one | need", "one I need"), ("join", "(This refers to Dolora's teacher"),
        ("splitre", "Verse 6.", r"(?<=Alexia\.\)) "),
        ("splitre", "Alcove Name Letter", r"(?<=N 6 Alexia A) "), ("repl", "Alcove Name Letter", [{"table": X.REMEMBERED_NAMES["table"]}]),
    ],
    "tce-puzzle-whats-on-the-menu": [
        ("repl", "Item Price Corn and lentil soup", [{"table": X.MENU_ITEMS["table"]}]), ("dropif", "3 saver i gh"),
        ("repl", "Item (Price) Letter C (7th letter)", [{"table": X.MENU_SOLUTION["table"]}]),
        *[("dropif", t) for t in ("H (9th letter)", "| (12th letter)", "M (11th letter)", "E (6th letter)", "R (1st letter)", "A (3rd letter)",
                                  "Ale and cheese pastry (7 cp)", "Brandied ham and carrots (9 cp)", "Corn and lentil soup (12 cp)", "Dragonfire mead (11 cp)",
                                  "Grilled fish and carrots (6 cp)", "Rabbit stew (1 cp)", "Seared boar and potatoes (3 cp)")],
        ("subif", "_ A too-helpful", "A too-helpful"),
    ],
    "tce-puzzle-handouts": [("page", [
        {"head": "Puzzle Handout 1: Reckless Steps"},
        {"table": [[""] * 12] + WORDSEARCH},
        {"head": "Puzzle Handout 3: Four by Four"},
        {"table": FOUR_BY_FOUR},
        {"head": "Puzzle Handout 5: Material Components"},
        "Read untouched to gain new spells.",
        {"table": COMPONENTS},
    ])],
    "tce-phenomenon-enchanted-springs": [("head", "Enchanted Spring Enchanted Spring Effects", "Enchanted Spring Effects")],
    "tce-phenomenon-magic-mushrooms": [("head", "Macic Mushroom Effects", "Magic Mushroom Effects"), ("cell", "Effect", "Effects")],
    "tce-phenomenon-unearthly-roads": [("repl", "d6 Key Throwing", [{"table": ROAD_KEYS}])],
    "tce-natural-hazards": [
        ("head", "Falling Into Water", "Falling into Water"), ("head", "Falling Onto a Creature", "Falling onto a Creature"),
        ("repl", "Natural Hazard Ball lightning", [{"head": "Spells as Natural Hazards"}, {"table": HAZARD_SPELLS}]),
    ],
})
FIXES87["tce-phenomenon-mimic-colonies"] += [("splitre", "Mimics imitate terrain", r"(?<=[.!?]) (?=(?:Mimic Communication|Confronting a Colony)\. )"), ("after", "Confronting a Colony.", JUVENILE_MIMIC), ("dropif", "TRESSYM FLY AROUND A PRIMAL TREE.")]
