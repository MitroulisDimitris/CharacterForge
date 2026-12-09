"""Page specs for rulebook_extras.py: id, name, chapter, book, printed page, src=(book, first page, last page), start / end text, ops."""
import re

SMALL = {"of", "the", "and", "a", "an", "to", "in", "for", "or", "on", "with", "at", "by", "vs."}


def title(s):
    words = s.lower().split()
    return " ".join(w if (i and w in SMALL) else w[:1].upper() + w[1:] for i, w in enumerate(words)).replace("'S", "'s")


def caps_heads(*skip):
    """("func", ...): a part that is only capital letters (a printed heading) becomes a heading; `skip` are left alone."""

    def run(text):
        out = []
        for x in text:
            if isinstance(x, str) and re.fullmatch(r"[A-Z][A-Z' ,&:\-]{2,60}", x.strip()) and x.strip() not in skip:
                out.append({"head": title(x.strip())})
            else:
                out.append(x)
        return out

    return ("func", run)


def paragraph(book, p0, p1, start):
    """The full text of the book paragraph that starts with `start` (read from the page files)."""
    import rulebook_extras as X

    for p in re.split(r"\n\s*\n", X.source(book, p0, p1)):
        p = re.sub(r"\s*\n\s*", " ", p.strip())
        if p.startswith(start):
            return p
    raise SystemExit(f"paragraph not found: {start!r}")


BUILDS = [  # name, fighting style, maneuvers, feats, start of the description
    ("Archer", "Archery", "Disarming Strike, Distracting Strike, Precision Attack", "Sharpshooter", "You prefer to deal"),
    ("Bodyguard", "Interception,* Protection", "Bait and Switch,* Disarming Attack, Goading Attack, Grappling Strike*", "Alert, Observant, Sentinel, Tough", "Love, money"),
    ("Brawler", "Blind Fighting,* Two-Weapon Fighting, Unarmed Fighting*", "Ambush,* Disarming Attack, Feinting Attack, Pushing Attack, Trip Attack", "Athlete, Durable, Grappler, Resilient, Shield Master, Tavern Brawler, Tough", "When bottles start"),
    ("Duelist", "Dueling, Two-Weapon Fighting", "Evasive Footwork, Feinting Attack, Lunging Attack, Parry, Precision Attack, Riposte", "Defensive Duelist, Dual Wielder, Observant, Savage Attacker, Weapon Master", "You regard the duel"),
    ("Gladiator", "Defense, Two-Weapon Fighting", "Goading Attack, Menacing Attack, Sweeping Attack, Trip Attack", "Athlete, Charger, Dual Wielder, Durable, Grappler, Savage Attacker, Tough, Weapon Master", "You've fought to entertain"),
    ("Hoplite", "Defense, Thrown Weapon Fighting*", "Brace,* Lunging Attack, Parry, Precision Attack", "Athlete, Grappler, Polearm Master, Sentinel, Shield Master", "With spear and shield"),
    ("Lancer", "Dueling", "Lunging Attack, Menacing Attack, Precision Attack, Pushing Attack", "Heavy Armor Master, Mounted Combatant, Savage Attacker", "When the cavalry"),
    ("Outrider", "Archery", "Ambush,* Distracting Strike, Goading Attack, Precision Attack, Quick Toss*", "Alert, Crossbow Expert, Mounted Combatant, Observant, Sharpshooter", "You find freedom"),
    ("Pugilist", "Unarmed Fighting*", "Disarming Attack, Evasive Footwork, Grappling Strike,* Menacing Attack, Pushing Attack, Riposte, Trip Attack", "Athlete, Durable, Grappler, Savage Attacker, Tavern Brawler", "Where others rely"),
    ("Shock Trooper", "Great Weapon Fighting", "Menacing Attack, Pushing Attack, Sweeping Attack", "Charger, Great Weapon Master, Heavy Armor Master", "Subtlety is not"),
    ("Skirmisher", "Archery, Thrown Weapon Fighting*", "Ambush,* Bait and Switch,* Distracting Strike, Quick Toss*", "Alert, Dual Wielder, Mobile, Skulker", "You thrive amid"),
    ("Strategist", "Defense", "Commander's Strike, Commanding Presence,* Maneuvering Attack, Rally, Tactical Assessment*", "Inspiring Leader, Keen Mind, Linguist", "To you, battles"),
]


def builds_parts():
    parts = []
    for name, style, man, feats, d in BUILDS:
        body = paragraph("TCE", 46, 47, d).replace("athle.ticism", "athleticism")
        if name == "Archer":  # the closing quotation is a paragraph of its own in the text
            body += ' "those who live by the sword die by the bow."'
        parts += [{"head": name}, "Fighting Style. " + style, "Maneuvers. " + man, "Feats. " + feats, body]
    return parts


TCE_FOOT = [("dropif", "CHAPTER 1 I CHARACTER OPTIONS"), ("dropif", "CHAPTER 1 I CHARACTER OPTTONS"), ("dropif", "4 6 CHAPTER 1 I CHARACTER OPTIONS")]

SPECS = [
    dict(id="tce-maneuver-options", name="Maneuver Options", chapter="Tasha's Rules", book="TCE", page=42, src=("TCE", 42, 42), start="MANEUVER OPTIONS", end="MARTIAL ARCHETYPES",
         ops=TCE_FOOT + [("drop", "MANEUVER OPTIONS"), ("sub", "Qu1cK Toss", "QUICK TOSS"), ("sub", "grap pling", "grappling"), caps_heads()]),
    dict(id="tce-battle-master-builds", name="Battle Master Builds", chapter="Tasha's Rules", book="TCE", page=46, src=("TCE", 46, 47), start="BATTLE MASTER BUILDS", end=None,
         ops=[("page", [
             "A Martial Archetype option in the Player's Handbook, the Battle Master showcases just how versatile a fighter can be. The suite of maneuvers you choose, when combined with a fighting style and feats, allows you to create a broad range of fighters, each with its own flavor and play style. Below are recommendations for how you might build a Battle Master to reflect various types of warriors.",
             "Each of these builds contains suggested fighting styles, maneuvers, and feats. Those suggestions are from the Player's Handbook, except for the ones followed by an asterisk, which indicates an option introduced in this book.",
         ] + builds_parts())]),
]


def beast_blocks():
    common = ["Primal Bond. You can add your proficiency bonus to any ability check or saving throw that the beast makes."]
    abil = "STR 14 (+2) · DEX 14 (+2) · CON 15 (+2) · INT 8 (−1) · WIS 14 (+2) · CHA 11 (+0)"
    senses = ["Senses darkvision 60 ft., passive Perception 12", "Languages understands the languages you speak", "Challenge — Proficiency Bonus (PB) equals your bonus"]
    hp8 = "Hit Points 5 + five times your ranger level (the beast has a number of Hit Dice [d8s] equal to your ranger level)"
    return [
        {"block": ["Beast of the Land", "Medium beast", "Armor Class 13 + PB (natural armor)", hp8, "Speed 40 ft., climb 40 ft.", abil] + senses + [
            "Charge. If the beast moves at least 20 feet straight toward a target and then hits it with a maul attack on the same turn, the target takes an extra 1d6 slashing damage. If the target is a creature, it must succeed on a Strength saving throw against your spell save DC or be knocked prone."] + common + [
            "Actions", "Maul. Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft., one target. Hit: 1d8 + 2 + PB slashing damage."]},
        {"block": ["Beast of the Sea", "Medium beast", "Armor Class 13 + PB (natural armor)", hp8, "Speed 5 ft., swim 60 ft.", abil] + senses + [
            "Amphibious. The beast can breathe both air and water."] + common + [
            "Actions", "Binding Strike. Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft., one target. Hit: 1d6 + 2 + PB piercing or bludgeoning damage (your choice), and the target is grappled (escape DC equals your spell save DC). Until this grapple ends, the beast can't use this attack on another target."]},
        {"block": ["Beast of the Sky", "Small beast", "Armor Class 13 + PB (natural armor)", "Hit Points 4 + four times your ranger level (the beast has a number of Hit Dice [d6s] equal to your ranger level)", "Speed 10 ft., fly 60 ft.", "STR 6 (−2) · DEX 16 (+3) · CON 13 (+1) · INT 8 (−1) · WIS 14 (+2) · CHA 11 (+0)"] + senses + [
            "Flyby. The beast doesn't provoke opportunity attacks when it flies out of an enemy's reach."] + common + [
            "Actions", "Shred. Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft., one target. Hit: 1d4 + 3 + PB slashing damage."]},
    ]


SPECS += [
    dict(id="tce-beast-master-companions", name="Beast Master Companions", chapter="Tasha's Rules", book="TCE", page=61, src=("TCE", 61, 61), start="BEAST MASTER COMPANIONS", end=None,
         ops=[("page", [
             paragraph("TCE", 61, 61, "The Beast Master in"),
             {"head": "Primal Companion"},
             "3rd-level Beast Master feature, which replaces the Ranger's Companion feature",
             "You magically summon a primal beast, which draws strength from your bond with nature. The beast is friendly to you and your companions and obeys your commands. Choose its stat block—Beast of the Land, Beast of the Sea, or Beast of the Sky—which uses your proficiency bonus (PB) in several places. You also determine the kind of animal the beast is, choosing a kind appropriate for the stat block. Whatever kind you choose, the beast bears primal markings, indicating its mystical origin.",
             paragraph("TCE", 61, 61, "In combat, the beast acts"),
             paragraph("TCE", 61, 61, "If the beast has died") + " " + paragraph("TCE", 61, 61, "1st level or higher"),
             paragraph("TCE", 61, 61, "When you finish a long rest"),
         ] + beast_blocks())]),
]

from rulebook_dmg2_fixes85 import fixhead, tfix, tsub  # noqa: E402


def soft(*pairs):
    """("func", ...): text slips; a pair that matches nothing is fine."""

    def run(text):
        def fix(s):
            for a, b in pairs:
                s = s.replace(a, b)
            return s

        out = []
        for x in text:
            if isinstance(x, str):
                x = fix(x)
            elif isinstance(x, dict):
                x = {k: (fix(v) if isinstance(v, str) else [[fix(c) for c in r] for r in v] if k == "table" else [fix(l) for l in v] if k == "block" else v) for k, v in x.items()}
            out.append(x)
        return out

    return ("func", run)


def runon(*starts):
    """("func", ...): each paragraph starting with one of these continues the part above (already joined ones are fine)."""

    def run(text):
        for s in starts:
            i = next((n for n, x in enumerate(text) if isinstance(x, str) and x.startswith(s)), None)
            if i:
                text[i - 1] = text[i - 1] + " " + text[i]
                del text[i]
        return text

    return ("func", run)


PHB = dict(chapter="Introduction (PHB)", book="PHB14")
SPECS += [
    dict(id="phb-introduction", name="Introduction", page=5, src=("PHB", 5, 5), start="Introduction", end="Worlds of Adventure", **PHB, ops=[
        ("drop", "Introduction"), ("sub", "role playing game", "role-playing game"), ("sub", "the D M and", "the DM and"), ("sub", "D & Dis driven", "D&D is driven"), ("sub", "minim ize", "minimize"),
        runon("Ravenloft stand open", "I want to see how sturdy", "Riva is checking out", "Dragons game-at least"), ("sub", "Dungeons & Dragons game-at least", "Dungeons & Dragons game\u2014at least"),
    ]),
    dict(id="phb-worlds-of-adventure", name="Worlds of Adventure", page=5, src=("PHB", 5, 6), start="Worlds of Adventure", end="Using This Book", **PHB, ops=[
        ("drop", "Worlds of Adventure"), runon("this multiverse are"), ("sub", "multi- verse", "multiverse"), ("sub", "schem ing", "scheming"),
    ]),
    dict(id="phb-using-this-book", name="Using This Book", page=6, src=("PHB", 6, 6), start="Using This Book", end="How to Play", **PHB, ops=[("drop", "Using This Book")]),
    dict(id="phb-how-to-play", name="How to Play", page=6, src=("PHB", 6, 7), start="How to Play", end="Adventures\n\nThe Dungeons", **PHB, ops=[
        ("drop", "How to Play"), ("splithead", "Game Dice", "Game Dice"), ("sub", "d 10, d 12", "d10, d12"), ("sub", "ord 100", "or d100"), ("sub", "\"3d8 + 5 \"", "\"3d8 + 5\""),
        runon("three eight-sided dice"), ("head", "The D 2 0", "The d20"), ("sub", "them odifier", "the modifier"),
        ("head", "Advantage and Disad vantage", "Advantage and Disadvantage"), ("sub", "circum stances", "circumstances"),
        ("head", "Specific Beats General", "Specific Beats General"), ("head", "Round Down", "Round Down"), ("sub", "W e'll", "We'll"), ("sub", "exam ines", "examines"),
    ]),
    dict(id="phb-adventures", name="Adventures", page=7, src=("PHB", 7, 8), start="Adventures\n\nThe Dungeons", end=None, **PHB, ops=[
        ("drop", "Adventures"), runon("their companions. The adventurers must"), ("sub", "crum bling", "crumbling"), ("sub", "series-a string", "series—a string"), ("sub", "destruction-these", "destruction—these"), ("sub", "so on-all in", "so on—all in"), ("sub", "sm allest", "smallest"), ("sub", "succum b", "succumb"),
        ("sub", "slum bers", "slumbers"), ("sub", "m inor-a", "minor\u2014a"), ("sub", "complem ent", "complement"),
        ("head", "The Three Pillars of Adventure", "The Three Pillars of Adventure"), ("head", "The Wonders of Magic", "The Wonders of Magic"),
    ]),
]


def PP(start, book="PHB", p0=11, p1=15):
    return paragraph(book, p0, p1, start)


def ability_summary():
    rows = [["Ability", "Measures", "Important for", "Racial increases"],
            ["Strength", "Natural athleticism, bodily power", "Barbarian, fighter, paladin", "Mountain dwarf (+2), Half-orc (+2), Dragonborn (+2), Human (+1)"],
            ["Dexterity", "Physical agility, reflexes, balance, poise", "Monk, ranger, rogue", "Elf (+2), Forest gnome (+1), Halfling (+2), Human (+1)"],
            ["Constitution", "Health, stamina, vital force", "Everyone", "Dwarf (+2), Half-orc (+1), Stout halfling (+1), Human (+1), Rock gnome (+1)"],
            ["Intelligence", "Mental acuity, information recall, analytical skill", "Wizard", "High elf (+1), Tiefling (+1), Gnome (+2), Human (+1)"],
            ["Wisdom", "Awareness, intuition, insight", "Cleric, druid", "Hill dwarf (+1), Human (+1), Wood elf (+1)"],
            ["Charisma", "Confidence, eloquence, leadership", "Bard, sorcerer, warlock", "Half-elf (+2), Dragonborn (+1), Drow (+1), Human (+1), Lightfoot halfling (+1), Tiefling (+2)"]]
    return {"table": rows}


MODS = [["Score", "Modifier"], ["1", "\u22125"], ["2\u20133", "\u22124"], ["4\u20135", "\u22123"], ["6\u20137", "\u22122"], ["8\u20139", "\u22121"], ["10\u201311", "+0"], ["12\u201313", "+1"], ["14\u201315", "+2"],
        ["16\u201317", "+3"], ["18\u201319", "+4"], ["20\u201321", "+5"], ["22\u201323", "+6"], ["24\u201325", "+7"], ["26\u201327", "+8"], ["28\u201329", "+9"], ["30", "+10"]]
COSTS = [["Score", "Cost"], ["8", "0"], ["9", "1"], ["10", "2"], ["11", "3"], ["12", "4"], ["13", "5"], ["14", "7"], ["15", "9"]]
XPS = [["Experience points", "Level", "Proficiency bonus"]] + [[a, str(i + 1), b] for i, (a, b) in enumerate(
    [("0", "+2"), ("300", "+2"), ("900", "+2"), ("2,700", "+2"), ("6,500", "+3"), ("14,000", "+3"), ("23,000", "+3"), ("34,000", "+3"), ("48,000", "+4"), ("64,000", "+4"), ("85,000", "+4"), ("100,000", "+4"),
     ("120,000", "+5"), ("140,000", "+5"), ("165,000", "+5"), ("195,000", "+5"), ("225,000", "+6"), ("265,000", "+6"), ("305,000", "+6"), ("355,000", "+6")])]
SUBS1 = [("numberof", "number of"), ("races increases", "races increase"), ("nexthighest", "next-highest"), ("destiny-to", "destiny—to"), ("homeland-so", "homeland—so"), ("nature-he", "nature—he"), ("(-1)", "(−1)"), ("(-2)", "(−2)"), ("(-3)", "(−3)"), ("typeof Hit", "type of Hit"), ("HitDice", "Hit Dice"), ("Bob im agines", "Bob imagines"), ("Hit Die-a d 10- and", "Hit Die—a d10—and"), ("features-capabilities", "features—capabilities")]
CH1 = dict(chapter="Step-by-Step Characters (PHB)", book="PHB14", src=("PHB", 11, 15))
SPECS += [
    dict(id="phb-step-by-step", name="Step-by-Step Characters", page=11, **CH1, ops=[("page", [
        "Your first step in playing an adventurer in the " + PP("Dungeons & Dragons game is to imagine") + " " + PP("Dungeons & Dragons world."),
        PP("Before you dive into step 1"), PP("Once you have a character in mind"), PP("Throughout this chapter"),
        {"head": "Building Bruenor"}, PP("Each step of character creation")]), soft(*SUBS1)]),
    dict(id="phb-choose-a-race", name="1. Choose a Race", page=11, **CH1, ops=[("page", [
        PP("Every character belongs to a race"), PP("The race you choose contributes"), PP("Your race also increases"), PP("Record the traits granted by your race"),
        {"head": "Building Bruenor, Step 1"}, PP("Bob is sitting down")]), soft(*SUBS1)]),
    dict(id="phb-choose-a-class", name="2. Choose a Class", page=11, **CH1, ops=[("page", [
        PP("Every adventurer is a member of a class"), PP("Your character receives a number of benefits"), PP("On your character sheet, record all the features"),
        {"head": "Level"}, PP("Typically, a character starts at 1st level"), PP("Starting off at 1st level"), PP("Record your level on your character sheet"),
        {"head": "Quick Build"}, PP("Each class description in chapter 3"),
        {"head": "Hit Points and Hit Dice"}, PP("Your character's hit points define"), PP("At 1st level, your character has 1 Hit Die"), PP("Record your character's hit points"),
        {"head": "Proficiency Bonus"}, PP("The table that appears in your class description"),
        "\u2022 Attack rolls using weapons you're proficient with", "\u2022 Attack rolls with spells you cast", "\u2022 Ability checks using skills you're proficient in",
        "\u2022 Ability checks using tools you're proficient with", "\u2022 Saving throws you're proficient in", "\u2022 Saving throw DCs for spells you cast (explained in each spellcasting class)",
        PP("Your class determines your weapon proficiencies"), PP("Your proficiency bonus can't be added"),
        {"head": "Building Bruenor, Step 2"}, PP("Bob im agines Bruenor"), PP("As a 1st-level fighter, Bruenor")]), soft(*SUBS1)]),
]

SPECS += [
    dict(id="phb-determine-ability-scores", name="3. Determine Ability Scores", page=13, **CH1, ops=[("page", [
        PP("Much of what your character does"), PP("The six abilities and their use") + " " + PP("table provides a quick reference"), {"head": "Ability Score Summary"}, ability_summary(),
        PP("You generate your character's six ability scores"), PP("Now take your six numbers"), PP("After assigning your ability scores"),
        {"head": "Ability Scores and Modifiers"}, {"table": MODS},
        {"head": "Building Bruenor, Step 3"}, PP("Bob decides to use the standard") + " " + PP("13, 12, 10, 8)"), PP("Bob fills in Bruenor's final hit points"),
        {"head": "Variant: Customizing Ability Scores"}, PP("At your Dungeon Master's option"), PP("You have 27 points to spend"),
        {"head": "Ability Score Point Cost"}, {"table": COSTS},
        PP("This method of determining ability scores") + " average and nearly equal (13, 13, 13, 12, 12, 12), or any set of numbers between those extremes."]), soft(*SUBS1, ("Custom i z in g", "Customizing"))]),
    dict(id="phb-describe-your-character", name="4. Describe Your Character", page=13, **CH1, ops=[("page", [
        PP("Once you know the basic game aspects"), PP("Using the information in chapter 4"), PP("Your character's background describes") + " " + PP("in chapter 4, and might be willing"),
        PP("A background gives your character"), {"head": "Your Character's Abilities"}, PP("Take your character's ability scores"), PP("For example, high Strength"), PP("A character with high Dexterity"),
        PP("A character with high Constitution"), PP("A character with high Intelligence"), PP("A character with high Wisdom"), PP("A character with high Charisma"),
        {"head": "Building Bruenor, Step 4"}, PP("B ob fills in"), PP("Bob decides that Bruenor comes"), PP("Bob has a pretty clear picture"), PP("Given his history"), PP("His flaw is tied")]), soft(*SUBS1, ("B ob fills", "Bob fills"))]),
    dict(id="phb-choose-equipment", name="5. Choose Equipment", page=14, **CH1, ops=[("page", [
        PP("Your class and background determine"), PP("Instead of taking the gear"), PP("Your Strength score limits"),
        {"head": "Armor Class"}, PP("Your Armor Class (AC) represents"), PP("Without armor or a shield"), PP("Your character needs to be proficient"), PP("Some spells and class features give you"),
        {"head": "Weapons"}, PP("For each weapon your character wields"), PP("When you make an attack with a weapon"), PP("• For attacks with melee weapons"), PP("• For attacks with ranged weapons"),
        {"head": "Building Bruenor, Step 5"}, PP("Bob writes down the starting equipment"), PP("For Bruenor's weapons")]), soft(*SUBS1)]),
    dict(id="phb-come-together", name="6. Come Together", page=14, **CH1, ops=[("page", [
        PP("Most D & D characters don't work alone") + " " + PP("& Dragons. Talk to")]), soft(*SUBS1, ("D & D", "D&D"), ("Dungeons & Dragons", "Dungeons & Dragons"))]),
    dict(id="phb-beyond-1st-level", name="Beyond 1st Level", page=15, **CH1, ops=[("page", [
        PP("As your character goes on adventures"), PP("When your character gains a level"), PP("Each time you gain a level"), PP("Alternatively, you can use the fixed value"),
        PP("When your Constitution modifier increases"), PP("The Character Advancement table sum"),
        {"head": "Tiers of Play"}, PP("The shading in the Character Advancement table"), PP("In the first tier"), PP("In the second tier"), PP("In the third tier"), PP("At the fourth tier"),
        {"head": "Character Advancement"}, {"table": XPS}]), soft(*SUBS1, ("sum m arizes", "summarizes"), ("overcom es", "overcomes"))]),
]


def DP(start):
    return paragraph("DMG", 4, 6, start)


DMG_INTRO = dict(chapter="Introduction (DMG)", book="DMG", src=("DMG", 4, 6))
SUBS_DMG = [("refereeing-every", "refereeing—every"), ("ready-touse", "ready-to-use"), ("DUNGEONS & DRAGONS is a hobby", "Dungeons & Dragons is a hobby"), ("ore's", "orc's"), ("an ore,", "an orc,"), ("an ore ", "an orc "), ("the ore", "the orc")]
bul = lambda *xs: ["\u2022 " + x for x in xs]
SPECS += [
    dict(id="dmg-introduction", name="Introduction", page=4, **DMG_INTRO, ops=[("page", [
        "It's good to be the Dungeon Master! Not only do you get to tell fantastic stories about heroes, villains, monsters, and magic, but you also get to create the world in which these stories live. Whether you're running a D&D game already or you think it's something you want to try, this book is for you. The Dungeon Master's Guide assumes that you know the basics of how to play the D&D tabletop roleplaying game. If you haven't played before, the Dungeons & Dragons Starter Set is a great starting point for new players and DMs.",
        DP("This book has two important companions")]), soft(*SUBS_DMG)]),
    dict(id="dmg-the-dungeon-master", name="The Dungeon Master", page=4, **DMG_INTRO, ops=[("page", [
        DP("The Dungeon Master (DM) is the creative force"), DP("A Dungeon Master gets to wear many hats"), DP("Inventing, writing, storytelling"), DP("The D&D rules help you")]), soft(*SUBS_DMG, ("Focus.on", "Focus on"))]),
    dict(id="dmg-how-to-use-this-book", name="How to Use This Book", page=4, **DMG_INTRO, ops=[("page", [
        DP("This book is organized in three parts"),
        {"head": "Part 1: Master of Worlds"}, DP("Every DM is the creator"), DP("The world where you set your campaign"), DP("Your world is more than just a backdrop"), DP("Consistency is a key"), DP("Part 1 of this book is all about"),
        {"head": "Part 2: Master of Adventures"}, DP("Whether you write your own adventures"), DP("Part 2 of this book is devoted"),
        {"head": "Part 3: Master of Rules"}, DP("DUNGEONS & DRAGONS isn't a head-to-head"), DP("The rules don't account for every possible"), DP("Sometimes mediating the rules"), DP("To referee the rules"), DP("The Player's Handbook contains the main rules")]),
        soft(*SUBS_DMG, ("DUNGEONS & DRAGONS", "Dungeons & Dragons"), ("welldesigned", "well-designed"), ("adventuresthe stories-that", "adventures\u2014the stories\u2014that"), ("characters.(NPCs)", "characters (NPCs)"), ("· As a referee", "As a referee"), ("sort of · change- one", "sort of change\u2014one"), ("notice- makes", "notice\u2014makes"))]),
    dict(id="dmg-know-your-players", name="Know Your Players", page=6, **DMG_INTRO, ops=[("page", [
        DP("The success of a D&D game hinges"), DP("Knowing what your players enjoy most"),
        {"head": "Acting"}, DP("Players who enjoy acting"), "Engage players who like acting by...",
        *bul("giving them opportunities to develop their characters' personalities and backgrounds.", "allowing them to interact regularly with NPCs.", "adding roleplaying elements to combat encounters.", "incorporating elements from their characters' backgrounds into your adventures."),
        {"head": "Exploring"}, DP("Players who desire exploration"), "Engage players who like exploration by...",
        *bul("dropping clues that hint at things yet to come.", "letting them find things when they take the time to explore.", "providing rich descriptions of exciting environments, and using interesting maps and props.", "giving monsters secrets to uncover or cultural details to learn."),
        {"head": "Instigating"}, "Player's who like to instigate action are eager to make things happen, even if that means taking perilous risks. They would rather rush headlong into danger and face the consequences than face boredom.", "Engage players who like to instigate by...",
        *bul("allowing them to affect their surroundings.", "including things in your adventures to tempt them.", "letting their actions put the characters in a tight spot.", "including encounters with NPCs who are as feisty and unpredictable as they are."),
        {"head": "Fighting"}, DP("Players who enjoy fantasy combat"), "Engage players who like fighting by...",
        *bul("springing unexpected combat encounters on them.", "vividly describing the havoc their characters wreak with their attacks and spells.", "including combat encounters with large numbers of weak monsters.", "interrupting social interaction and exploration with combat."),
        {"head": "Optimizing"}, DP("Players who enjoy optimizing"), "Engage players who like optimization by...",
        *bul("ensuring steady access to new abilities and spells.", "using desired magic items as adventure hooks.", "including encounters that let their characters shine.", "providing quantifiable rewards, like experience points, for noncombat encounters."),
        {"head": "Problem Solving"}, DP("Players who want to solve problems"), "Engage players who like to solve problems by...",
        *bul("including encounters that emphasize problem-solving.", "rewarding planning and tactics with in-game benefits.", "occasionally allowing a smart plan to grant an easy win for the players.", "creating NPCs with complex motives."),
        {"head": "Storytelling"}, DP("Players who love storytelling"), "Engage players who like storytelling by...",
        *bul("using their characters' backgrounds to help shape the stories of the campaign.", "making sure an encounter advances the story in some way.", "making their characters' actions help steer future events.", "giving NPCs ideals, bonds, and flaws that the adventurers can exploit.")]), soft(*SUBS_DMG)]),
]


def MP(start):
    return paragraph("MM", 4, 11, start)


def after(start, strip):
    """The paragraph that starts with `start`, without its run-in heading `strip`."""
    p = MP(start)
    return p[len(strip):].strip()


MM = dict(chapter="Introduction (MM)", book="MM", src=("MM", 4, 11))
SUBS_MM = [("gol:ilins", "goblins"), ("groundbased", "ground-based"), ("Spe~ial traits", "Special traits"), ("actions- called legendary actions- outside", "actions—called legendary actions—outside"), ("elementals- the list", "elementals—the list"), ("to'follow", "to follow"), ("others,are the product-of", "others are the product of"), ("Handbook- with the exception of drow-are", "Handbook—with the exception of drow—are"), ("an ore has the humanoid (ore)", "an orc has the humanoid (orc)"), ("DUNGEONS & DRAGONS", "Dungeons & Dragons"), ("D&D D", "D&D D")]
SIZES = [["Size", "Space", "Examples"], ["Tiny", "2\u00bd by 2\u00bd ft.", "Imp, sprite"], ["Small", "5 by 5 ft.", "Giant rat, goblin"], ["Medium", "5 by 5 ft.", "Orc, werewolf"], ["Large", "10 by 10 ft.", "Hippogriff, ogre"],
         ["Huge", "15 by 15 ft.", "Fire giant, treant"], ["Gargantuan", "20 by 20 ft. or larger", "Kraken, purple worm"]]
HITDICE = [["Monster size", "Hit die", "Average HP per die"], ["Tiny", "d4", "2\u00bd"], ["Small", "d6", "3\u00bd"], ["Medium", "d8", "4\u00bd"], ["Large", "d10", "5\u00bd"], ["Huge", "d12", "6\u00bd"], ["Gargantuan", "d20", "10\u00bd"]]
_cr = ["0", "1/8", "1/4", "1/2"] + [str(i) for i in range(1, 31)]
_pb = ["+2"] * 8 + ["+3"] * 4 + ["+4"] * 4 + ["+5"] * 4 + ["+6"] * 4 + ["+7"] * 4 + ["+8"] * 4 + ["+9"] * 2
assert len(_cr) == len(_pb) == 34
_xp = ["0 or 10", "25", "50", "100", "200", "450", "700", "1,100", "1,800", "2,300", "2,900", "3,900", "5,000", "5,900", "7,200", "8,400", "10,000", "11,500", "13,000", "15,000", "18,000", "20,000", "22,000",
       "25,000", "33,000", "41,000", "50,000", "62,000", "75,000", "90,000", "105,000", "120,000", "135,000", "155,000"]
_xp = _xp[:23] + ["25,000", "33,000", "41,000", "50,000", "62,000", "75,000", "90,000", "105,000", "120,000", "135,000", "155,000"]
_xp = ["0 or 10", "25", "50", "100", "200", "450", "700", "1,100", "1,800", "2,300", "2,900", "3,900", "5,000", "5,900", "7,200", "8,400", "10,000", "11,500", "13,000", "15,000", "18,000", "20,000", "22,000", "25,000", "33,000",
       "41,000", "50,000", "62,000", "75,000", "90,000", "105,000", "120,000", "135,000", "155,000"]
assert len(_xp) == 34


def pairs(head, vals):
    half = 17
    return {"table": [[head[0], head[1], head[0], head[1]]] + [[_cr[i], vals[i], _cr[i + half], vals[i + half]] for i in range(half)]}


def bullets(*xs):
    return ["\u2022 " + x for x in xs]


def M(book_start):
    return MP(book_start)


SPECS += [
    dict(id="mm-introduction", name="Introduction", page=4, **MM, ops=[("page", [
        "This bestiary is for storytellers and worldbuilders. If you have ever thought about running a Dungeons & Dragons game for your friends, either a single night's adventure or a long-running campaign, this tome contains page after page of inspiration. It's your one-stop shop for creatures both malevolent and benign.",
        MP("Some of the creatures that inhabit") + " " + MP(".mons~ers").replace(".mons~ers", "monsters"),
        MP("If you're an experienced Dungeon Master")]), soft(*SUBS_MM, ("th<'; monster", "the monster"), (">It's your world", "It's your world"))]),
    dict(id="mm-how-to-use-this-book", name="How to Use This Book", page=4, **MM, ops=[("page", [
        after("How TO UsE THIS BooK", "How TO UsE THIS BooK"), MP("The Monster Manual is one of three"), MP("Guidelines for creating encounters"), MP("If you've never run a D&D adventure")]), soft(*SUBS_MM, ("·need", "need"))]),
    dict(id="mm-what-is-a-monster", name="What Is a Monster?", page=4, **MM, ops=[("page", [MP("A monster is defined as"), MP("This book contains ready-to-play")]), soft(*SUBS_MM)]),
    dict(id="mm-where-do-monsters-dwell", name="Where Do Monsters Dwell?", page=4, **MM, ops=[("page", [
        MP("If you are new to the D&D game"),
        {"head": "Dungeons"}, after("DuNGEONS When most", "DuNGEONS"),
        *bullets("A ruined wizard's tower atop a lonely hill riddled with goblin-infested tunnels", "A pharaoh's pyramid filled with haunted crypts and secret treasure vaults", "A lost city in the jungle, overgrown with vines and overrun with demons and demon-worshiping cultists", "The icy tomb of a frost giant king", "A filthy, labyrinthine sewer system controlled by a gang of wererats"),
        {"head": "The Underdark"}, after("THE UNDERDARK There is", "THE UNDERDARK"),
        *bullets("A mind flayer prison or asylum, filled with mindless thralls and raving lunatics", "A lost dwarven necropolis containing row after row of dusty tombs waiting to be plundered", "A fortified outpost bristling with armaments, guarding the way to a magnificent drow city", "A subterranean rift filled with giant fungi and ruled by a megalomaniacal beholder or mad fomorian king", "A chain of rocky islands on a vast, sunless sea that's home to aboleths and insane kuo-toa"),
        {"head": "The Wilderness"}, after("ThE WILDERNESS Not all", "ThE WILDERNESS"),
        *bullets("A roc's nest made of shattered ship hulls, built atop a lonely mountain or rocky hill", "A vast arctic tundra that serves as a hunting ground for berserkers and yeti", "A primeval forest protected by treants or corrupted by demon-worshiping gnolls", "A fog-shrouded swamp haunted by lizardfolk that worship a vile black dragon", "A jungle island inhabited by dinosaurs and human tribal warriors"),
        {"head": "Towns and Cities"}, after("TOWNS AND CITIES Some", "TOWNS AND CITIES"),
        *bullets("A clock tower that serves as a base for a guild of kenku rogues and assassins", "A slavers' den hidden in an orphanage run by a rakshasa disguised as the headmaster", "A wizard's academy rife with corruption and practitioners of the necromantic arts", "A noble's manor where rich, devil-worshiping cultists gather to perform sacrifices", "A temple, vault, or museum watched day and night by animated constructs"),
        {"head": "Underwater"}, after("UNDERWATER Not all", "UNDERWATER"),
        *bullets("A graveyard of sunken ships haunted by sharks, aquatic ghouls, and angry ghosts", "A storm giant's coral castle, beautiful yet foreboding", "A lost city on the sea floor, encased in a magic bubble of air and ruled by a medusa queen", "A kraken's cave or bronze dragon's cavernous lair, filled with ancient treasures", "A sunken temple of Sekolah, evil god of the sahuagin"),
        {"head": "The Planes of Existence"}, after("THE PLANES OF EXISTENCE The Abyss", "THE PLANES OF EXISTENCE") + " " + MP("planes of existence, from orderly modrons"),
        *bullets("A pit fiend's stronghold on Avernus, the first layer of the Nine Hells", "A haunted castle in the Shadowfell that serves as a shadow dragon's lair", "An elf queen's tomb in the Feywild", "A djinni's palace on the Elemental Plane of Air, filled with marvelous stolen treasures", "A lich's secret demiplane, where the undead archmage hides its phylactery and spellbook"),
        MP("See the Dungeon Master's Guide for more information on the planes")]), soft(*SUBS_MM)]),
    dict(id="mm-what-monsters-to-use", name="What Monsters to Use?", page=6, **MM, ops=[("page", [MP("Many monsters inhabit dungeons")]), soft(*SUBS_MM)]),
]


def MC(contains, frm=None):
    """The paragraph that contains `contains` (from `frm` on, when given): for ones whose first characters are scan junk."""
    import rulebook_extras as X

    for p in re.split(r"\n\s*\n", X.source("MM", 4, 11)):
        p = re.sub(r"\s*\n\s*", " ", p.strip())
        if contains in p:
            return p[p.index(frm or contains):]
    raise SystemExit(f"paragraph not found: {contains!r}")


SPECS += [
    dict(id="mm-statistics", name="Statistics", page=6, **MM, ops=[("page", [
        MP("A monster's statistics, sometimes referred"),
        {"head": "Size"}, MP("A monster can be Tiny, Small"),
        {"head": "Size Categories"}, {"table": SIZES},
        {"head": "Modifying Creatures"}, after("MODIFYING CREATURES Despite", "MODIFYING CREATURES"), MP("For advice on how to customize creatures")]), soft(*SUBS_MM, ("su~h as", "such as"))]),
    dict(id="mm-type", name="Type", page=6, **MM, ops=[("page", [
        MC("monster's type speaks", "A monster's type speaks"), MP("The game includes the following monster types"),
        MP("Aberrations are utterly alien"), MP("Beasts are nonhumanoid"), MP("Celestials are creatures native"), MP("Constructs are made, not born"), MP("Dragons are large reptilian"), MP("Elementals are creatures native"),
        MP("Fey are magical creatures"), MP("Fiends are creatures of wickedness") + " " + MP("summon fiends to tne' material world"), MP("Giants tower over humans"), MP("Humanoids are the main peoples"),
        MP("A variety of humanoids appear"), MC("Monstrosities are monsters in the strictest sense", "Monstrosities are monsters"), MP("Oozes are gelatinous"), MP("Plants in this context"), MP("Undead are once-living"),
        {"head": "Tags"}, after("TAGS A monster might have", "TAGS")]), soft(*SUBS_MM, ("tne'", "the"), ("hum~noid", "humanoid"), ("aga~nst", "against"), ("sensefrightening", "sense\u2014frightening"), ("fiayers", "flayers"), ("you\u00b7can use", "you can use"), ("'but other parts", "but other parts"))]),
]

SPECS += [
    dict(id="mm-alignment", name="Alignment", page=7, **MM, ops=[("page", [
        "A monster's alignment provides a clue to its disposition and how it behaves in a roleplaying or combat situation. For example, a chaotic evil monster might be difficult to reason with and might attack characters on sight, whereas a neutral monster might be willing to negotiate. See the Player's Handbook for descriptions of the different alignments.",
        "The alignment specified in a monster's stat block is the default. Feel free to depart from it and change a monster's alignment to suit the needs of your campaign. If you want a good-aligned green dragon or an evil storm giant, there's nothing stopping you.",
        "Some creatures can have any alignment. In other words, you choose the monster's alignment. Some monster's alignment entry indicates a tendency or aversion toward law, chaos, good, or evil. For example, a berserker can be any chaotic alignment (chaotic good, chaotic neutral, or chaotic evil), as befits its wild nature.",
        MP("Many creatures of low intelligence")]), soft(*SUBS_MM)]),
    dict(id="mm-armor-class-and-hit-points", name="Armor Class and Hit Points", page=7, **MM, ops=[("page", [
        {"head": "Armor Class"}, MP("A monster that wears armor or carries a shield"),
        {"head": "Hit Points"}, MP("A monster usually dies or is destroyed"), MP("A monster's hit points are presented"), MP("A monster's size determines the die"),
        {"head": "Hit Dice by Size"}, {"table": HITDICE},
        "A monster's Constitution modifier also affects the number of hit points it has. Its Constitution modifier is multiplied by the number of Hit Dice it possesses, and the result is added to its hit points. For example, if a monster has a Constitution of 12 (+1 modifier) and 2d8 Hit Dice, it has 2d8 + 2 hit points (average 11)."]), soft(*SUBS_MM, ("the' Player's", "the Player's"), ("(2 x 4Y2)", "(2 × 4½)"))]),
    dict(id="mm-speed", name="Speed", page=8, **MM, ops=[("page", [
        MP("A monster's speed tells you how far"), MP("All creatures have a walking speed"), MP("Some creatures have one or more of the following"),
        {"head": "Burrow"}, after("BURROW A monster", "BURROW"), {"head": "Climb"}, after("CLIMB A monster", "CLIMB"), {"head": "Fly"}, after("FLY A monster", "FLY"), {"head": "Swim"}, after("SWIM A monster", "SWIM")]), soft(*SUBS_MM)]),
    dict(id="mm-ability-scores-and-skills", name="Ability Scores, Saving Throws, and Skills", page=8, **MM, ops=[("page", [
        {"head": "Ability Scores"}, MP("Every monster has six ability scores"),
        {"head": "Saving Throws"}, MP("The Saving Throws entry is reserved"), MP("A saving throw bonus is the sum"),
        {"head": "Proficiency Bonus by Challenge Rating"}, pairs(("Challenge", "Proficiency bonus"), _pb),
        {"head": "Skills"}, MP("The Skills entry is reserved"), MP("A skill bonus is the sum"),
        {"head": "Vulnerabilities, Resistances, and Immunities"}, MP("Some creatures have vulnerability, resistance")]), soft(*SUBS_MM)]),
    dict(id="mm-senses", name="Senses", page=8, **MM, ops=[("page", [
        MP("The Senses entry notes"),
        {"head": "Blindsight"}, after("BLINDSIGHT A monster with blindsight", "BLINDSIGHT") + " " + MP("Creatures without eyes, such as grim") if False else after("BLINDSIGHT A monster with blindsight", "BLINDSIGHT"), MP("Creatures without eyes, such as grim"), MP("If a monster is naturally blind"),
        {"head": "Darkvision"}, after("DARKVISION A monster with darkvision", "DARKVISION"),
        {"head": "Tremorsense"}, after("T'REMORSENSE A monster", "T'REMORSENSE"),
        {"head": "Truesight"}, after("T'RUESIGHT A monster", "T'RUESIGHT")]), soft(*SUBS_MM, ("grim locks", "grimlocks"), ("iilusions", "illusions"))]),
    dict(id="mm-armor-weapon-and-tool-proficiencies", name="Armor, Weapon, and Tool Proficiencies", page=9, **MM, ops=[("page", [
        after("ARMOR, WEAPON, AND TOOL PROFICIENCIES Assume", "ARMOR, WEAPON, AND TOOL PROFICIENCIES"), MP("For example, a hill giant typically"), MP("See the Player's Handbook for rules on using armor")]), soft(*SUBS_MM)]),
    dict(id="mm-languages", name="Languages", page=9, **MM, ops=[("page", [
        MP("The languages that a monster can speak"), {"head": "Telepathy"}, after("TELEPATHY Telepathy is a magical", "TELEPATHY"), MP("A telepathic monster doesn't need to see"),
        MP("A creature within the area of an antimagic") + " send or receive telepathic messages."]), soft(*SUBS_MM, ("A\"- \"", "A \"\u2014\""))]),
    dict(id="mm-challenge", name="Challenge and Experience Points", page=9, **MM, ops=[("page", [
        {"head": "Challenge"}, after("I CHALLENGE A monster's challenge rating", "I CHALLENGE"), MP("Monsters that are significantly weaker"), MP("Some monsters present a greater challenge"),
        {"head": "Experience Points"}, after("EXPERIENCE POINTS The number of experience points", "EXPERIENCE POINTS"), MP("Unless something tells you otherwise"), MP("The Dungeon Master's Guide explains how to create encounters"),
        {"head": "Experience Points by Challenge Rating"}, pairs(("Challenge", "XP"), _xp)]), soft(*SUBS_MM)]),
]

SPECS += [
    dict(id="mm-special-traits", name="Special Traits", page=10, **MM, ops=[("page", [
        MP("Spe~ial traits"),
        {"head": "Innate Spellcasting"}, after("INNATE SPELLCASTING A monster with the innate", "INNATE SPELLCASTING"), MP("An innate spell can have special rules"), MP("A monster's innate spells can't be swapped"),
        {"head": "Spellcasting"}, after("SPELLCASTING A monster with the Spellcasting class feature", "SPELLCASTING"), MP("The monster has a list of spells known"), MP("A monster can cast a spell from its list at a higher level"),
        {"head": "Psionics"}, after("PSIONICS A monster that casts spells", "PSIONICS")]), soft(*SUBS_MM, ("b'ut other", "but other"))]),
    dict(id="mm-actions", name="Actions", page=10, **MM, ops=[("page", [
        MP("When a monster takes its action"),
        {"head": "Melee and Ranged Attacks"}, after("MELEE AND RANGED ATTACKS The most common", "MELEE AND RANGED ATTACKS") + " " + MP("might be a manufactured item"),
        MP("Creature vs. Target."), MP("Hit. Any damage dealt"), MP("Miss. If an attack has an effect"),
        {"head": "Multiattack"}, after("MULTIATTACK A creature that can make", "MULTIATTACK"),
        {"head": "Ammunition"}, after("AMMUNITION A monster carries", "AMMUNITION"),
        {"head": "Reactions"}, MP("If a monster can do something special with its reaction")]), soft(*SUBS_MM)]),
    dict(id="mm-limited-usage", name="Limited Usage", page=11, **MM, ops=[("page", [
        MP("Some special abilities have restrictions"), MP("XjDay."), MP("Recharge X-Y."), MP("For example, \"Recharge 5- 6\""), MP("Recharge after a Short or Long Rest.")]), soft(*SUBS_MM, ("XjDay.", "X/Day."), ("Recharge X-Y.", "Recharge X\u2013Y."), ("\"Recharge X- Y\"", "\"Recharge X\u2013Y\""), ("Recharge 5- 6", "Recharge 5\u20136"), ("\"X/Day\"", "\"X/Day\""))]),
    dict(id="mm-grapple-rules-for-monsters", name="Grapple Rules for Monsters", page=11, **MM, ops=[("page", [
        MP("Many monsters have special attacks that allow them to quickly grapple"), MP("A creature grappled by the monster can use its action")]), soft(*SUBS_MM, ("the monster's Strength (Athletics) modifier", "the monster's Strength (Athletics) modifier"), ("DC is 10 +the", "DC is 10 + the"))]),
    dict(id="mm-equipment", name="Equipment", page=11, **MM, ops=[("page", [MP("A stat block rarely refers to equipment"), MP("You can equip monsters with additional gear"), MP("If a spellcasting monster needs material components")]), soft(*SUBS_MM, ("gear·and", "gear and"), ("chapter· of", "chapter of"), ("components. to cast", "components to cast"))]),
    dict(id="mm-legendary-creatures", name="Legendary Creatures", page=11, **MM, ops=[("page", [
        MP("A legendary creature can do things"),
        {"head": "Legendary Actions"}, MP("A legendary creature can take a certain number of special actions"),
        {"head": "A Legendary Creature's Lair"}, MP("A legendary creature might have a section describing its lair"),
        {"head": "Lair Actions"}, after("LAIR AcTIONS If a legendary creature", "LAIR AcTIONS"),
        {"head": "Regional Effects"}, after("REGIONAL EFFECTS The mere presence", "REGIONAL EFFECTS")]), soft(*SUBS_MM, ("creature.dies. ·", "creature dies."))]),
]
