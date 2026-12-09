"""Proofread fixes for the 8.4 pages (DMG pp. 273-309: Workshop, Random Dungeons, Monster Lists); operations: see rulebook_dmg2.py.
Typed tables (from the page images, where the text layer's table reader garbled them): dmg84_tables.py."""
import re

import dmg84_tables as X

FOOT = ("resubif", r"CHAPTER 9 I DUNGEON MASTER'S WORKSHOP ?", "")
FOOTA = ("resubif", r"(?:^| )APPENDIX [AB] [I|l] [A-Z ]+?(?: \d{3})?(?= [a-z]|$)", "")
DICE_TOKEN = re.compile(r"\b[0-9lISO]*d[0-9lISO]+\b")


def _dice(m):
    t = m.group(0)
    if not re.search(r"\d", t) and not re.fullmatch(r"[lIS]d[0-9lISO]+", t):
        return t
    return t.translate(str.maketrans("lISO", "115" + "0"))


def norm_str(s, first=False):
    s = re.sub(r"(\d)\s*ft\s?\.", r"\1 ft.", s)
    s = re.sub(r"\b(\d+)ft\b", r"\1 ft", s)
    s = re.sub(r"(\d) ?[x×] ?(\d)", r"\1 × \2", s)
    s = re.sub(r"(\d+d\d+) x (\d)", r"\1 × \2", s)
    s = DICE_TOKEN.sub(_dice, s)
    s = re.sub(r"\blOth\b", "10th", s)
    s = re.sub(r"\blst\b", "1st", s)
    s = re.sub(r"\bl(\d)", r"1\1", s)
    s = re.sub(r"\b(\d+)lO\b", r"\g<1>10", s)
    s = re.sub(r"\blO\b", "10", s)
    s = re.sub(r"(\d) ,(\d{3})", r"\1,\2", s)
    s = re.sub(r"(\d) (\d,\d{3})", r"\1\2", s) if re.search(r"\(\d \d,\d{3}", s) else s
    s = re.sub(r"(\d)\s?·\s?XP", r"\1 XP", s)
    s = re.sub(r"(\d)XP", r"\1 XP", s)
    s = re.sub(r"\(SO XP\)", "(50 XP)", s)
    s = re.sub(r"\s+([,.;:])", r"\1", s)
    s = re.sub(r"\b([Oo])re\b", lambda m: m.group(1) + "rc", s) if False else s
    if first:
        s = re.sub(r"^(\d+)\s?[-–]\s?(\d+)$", r"\1–\2", s)
    return s


def norm(text):
    """Units, dice and ranges the scan misread, in every paragraph and table cell of the page."""
    out = []
    for x in text:
        if isinstance(x, str):
            if norm_str(x).strip():
                out.append(norm_str(x))
        elif isinstance(x, dict) and "table" in x:
            rows = [[norm_str(c, first=(j == 0 and i > 0)) for j, c in enumerate(r)] for i, r in enumerate(x["table"])]
            fold = [rows[0]]
            for r in rows[1:]:
                if fold[-1] is not rows[0] and r[0] == "" and re.match(r"^d\d", rows[0][0] or "x"):
                    fold[-1] = [fold[-1][0]] + [(a + " " + b).strip() for a, b in zip(fold[-1][1:], r[1:])]
                else:
                    fold.append(r)
            out.append({"table": fold})
        else:
            out.append(x)
    return out


def orc(text):
    """The scan reads "Orc" as "Ore" in the monster lists."""
    def fix(s):
        s = re.sub(r"\bOre\b", "Orc", s)
        s = re.sub(r"\bore\b", "orc", s)
        s = re.sub(r"\bof ?Gruumsh\b", "of Gruumsh", s)
        s = re.sub(r"\bof ?Yeenoghu\b", "of Yeenoghu", s)
        s = s.replace("Flu mph", "Flumph").replace("Aameskull", "flameskull").replace("Aayer", "flayer").replace("Aying", "flying").replace("wafer elemental", "water elemental")
        s = s.replace("wi ll-o'-wisp", "will-o'-wisp").replace("Tyrannosaurus Rex", "Tyrannosaurus rex")
        return s

    out = []
    for x in text:
        if isinstance(x, str):
            out.append(fix(x))
        elif isinstance(x, dict) and "table" in x:
            out.append({"table": [[fix(c) for c in r] for r in x["table"]]})
        else:
            out.append(x)
    return out


def dashes(text):
    """The Monster Features table: an empty effect cell is the dash the book prints."""
    out = []
    for x in text:
        if isinstance(x, dict) and "table" in x and x["table"][0] and x["table"][0][0] == "Name" and len(x["table"][0]) == 3:
            out.append({"table": [x["table"][0]] + [[r[0], r[1], r[2] or "—"] for r in x["table"][1:]]})
        else:
            out.append(x)
    return out


def merge_xp(text):
    return text


XP = [["CR", "XP"]] + [[a, b] for a, b in (
    ("0", "0 or 10"), ("1/8", "25"), ("1/4", "50"), ("1/2", "100"), ("1", "200"), ("2", "450"), ("3", "700"), ("4", "1,100"), ("5", "1,800"), ("6", "2,300"),
    ("7", "2,900"), ("8", "3,900"), ("9", "5,000"), ("10", "5,900"), ("11", "7,200"), ("12", "8,400"), ("13", "10,000"), ("14", "11,500"), ("15", "13,000"),
    ("16", "15,000"), ("17", "18,000"), ("18", "20,000"), ("19", "22,000"), ("20", "25,000"), ("21", "33,000"), ("22", "41,000"), ("23", "50,000"), ("24", "62,000"),
    ("25", "75,000"), ("26", "90,000"), ("27", "105,000"), ("28", "120,000"), ("29", "135,000"), ("30", "155,000"))]


def cr_parts():
    out = ["This index organizes the monsters in the Monster Manual by challenge rating."]
    for head, names in X.BY_CR:
        out += [{"head": head}, names]
    return out


FIXES84 = {
    "modifying-a-monster": [("joinlower",), ("func", norm)],
    "quick-monster-stats": [
        FOOT,
        ("repl", "If all you need are simple stats", ["If all you need are simple stats for a monster of a particular challenge rating, follow the steps here. If you want to create something more akin to the monster stat blocks in the Monster Manual, skip ahead to the \"Creating a Monster Stat Block\" section."]),
        ("dropif", "want to create something more akin"),
        ("settable", 0, X.QUICK["table"]), ("settable", 1, XP),
        ("subif", "e\\·very", "every"), ("subif", "uggesred", "suggested"),
        ("head", "Experience Points by Challenge Rat I Ng", "Experience Points by Challenge Rating"),
        ("func", norm),
    ],
    "monster-stat-block": [
        FOOT,
        ("head", "Step 1. N a Me", "Step 1. Name"), ("subif", "Mak6 your", "Make your"),
        ("sub", "you car:", "you can"), ("join", "determine an appropriate AC based on the type of armor"),
        ("subif", "natur2 armor", "natural armor"), ("subif", "10 +its Dexterity modifier+ its", "10 + its Dexterity modifier + its"), ("subif", "mons£", "monster"),
        ("joinlower",),
        ("subif", "bonus of+9", "bonus of +9"), ("subif", "aren t matching", "aren't matching"),
        ("repl", "A monster can have as many Hit Dice as you want.", ["A monster can have as many Hit Dice as you want, but the size of the die used to calculate its hit points depends on the monster's size, as shown in the Hit Dice by Size table. For example, a Medium monster uses d8s for hit points, so a Medium monster with 5 Hit Dice and a Constitution of 13 (+1 modifier) has 5d8 + 5 hit points."]),
        ("dropif", "but the size of the die used"), ("dropif", "for hit points, so a Medium monster"),
        ("subif", "based on ·-~ its Hit Dice", "based on its Hit Dice"),
        ("repl", "HIT DICE BY SIZE", [{"head": "Hit Dice by Size"}]),
        ("settable", 0, X.HIT_DICE["table"]), ("settable", 1, X.EFFECTIVE_HP["table"]),
        ("repl", "STEP 9. DAMAGE VuL", [{"head": "Step 9. Damage Vulnerabilities, Resistances, and Immunities"}, "Decide whether your monster has vulnerability, resistance, or immunity to one or more types of damage (see the Player's Handbook for descriptions of the various damage types). Assign a vulnerability, resistance, or immunity to a monster only when it's intuitive. For example, it makes sense for a monster made of molten lava to have immunity to fire damage."]),
        ("resubif", r"gi\\·ing", "giving"), ("subif", "Wpen a monster", "When a monster"), ("subif", "normalldl2", "normal 1d12"),
        ("subif", "(90 + 37 + 37) + 3", "(90 + 37 + 37) ÷ 3"),
        ("subif", "legendary actions, or lair", "legendary actions, or lair actions. For example, a balor's Fire Aura deals 10 fire damage to any creature that hits the balor with a melee attack. The aura also deals 10 fire damage to all creatures within 5 feet of the balor at the start of each of the balor's turns. If you assume that one character in the party is within 5 feet of the balor at all times, hitting it with a melee weapon every round, then the balor's damage output per round increases by 20."),
        ("repl", "• Imposing a condition on the target", ["• Imposing a condition on the target if the attack hits and the target fails a saving throw"]),
        ("repl", "STEP 12. SAVE DCs", [{"head": "Step 12. Save DCs"}, "A monster might have an attack or some other trait that requires a target to make a saving throw. The save DCs to resist such effects have a direct bearing on the monster's challenge rating, and vice versa. You can determine save DCs in one of two ways."]),
        ("resubif", r"tar e· to make", "target to make"), ("resubif", r"sa - ?v?e? DCs", "save DCs"),
        ("repl", "Some special traits (such as Magic Resistance), specia", ["Some special traits (such as Magic Resistance), special actions (such as Superior Invisibility), and special reactions (such as Parry) can improve a monster's combat effectiveness and potentially increase its challenge rating."]),
        ("dropif", "actions (such as"),
        ("resubif", r"table list \\·arious", "table lists various"), ("subif", "Monster manual.", "Monster Manual."), ("subif", "statistics-)", "statistics.)"),
        ("subif", "(-)- When", "(—). When"), ("subif", "cast Spells that deal", "cast. Spells that deal"),
        ("head", "Step 13. Special Traits , Actions, and Reactions", "Step 13. Special Traits, Actions, and Reactions"),
        ("func", norm),
    ],
    "npc-stat-blocks": [
        FOOT,
        ("repl", "MONSTER FEATURES", [{"head": "Monster Features"}]),
        ("mergetables", 0, 1),
        ("splithead", "CREATING NPCs FROM SCRATCH ", "Creating NPCs from Scratch"),
        ("bul", "You can build the NPC as you would"),
        ("dropif", "(,., See the Player's Handbook"),
        ("settable", 1, X.NPC_FEATURES["table"]), ("headbefore", 1, "NPC Features"),
        ("append", [
            "* See the Player's Handbook for descriptions of this race's features, none of which alter the NPC's challenge rating.",
            "The NPC Features table summarizes the ability modifiers and features of various nonhuman races, as well as various creatures from the Monster Manual with a challenge rating lower than 1. Apply these modifiers and add these features to the NPC's stat block, then determine the NPC's challenge rating just as you would for a monster. Features that can affect a monster's challenge rating are listed in the Monster Features table. The NPC's proficiency bonus is determined by its level, just like a character, rather than by its challenge rating.",
            "If the monster you want to use isn't listed on the table, use the process described below under \"Monsters with Classes.\"",
        ]),
        ("func", dashes), ("func", orc), ("func", norm),
        ("cell", "Doppelgange-r", "Doppelganger"), ("cell", "Were boar", "Wereboar"), ("cell", "Gia spider", "Giant spider"), ("cell", "Q aggo h", "Quaggoth"),
        ("cell", "Anti magic Susceptibility", "Antimagic Susceptibility"), ("subif", "1Oth level", "10th level"),
        ("subif", "11 - 16,21 hp", "11–16, 21 hp"), ("subif", "1-4, 7 hp; 5-10, 14 hp; 11-16, 21 hp; 17 or higher, 28 hp", "1–4, 7 hp; 5–10, 14 hp; 11–16, 21 hp; 17 or higher, 28 hp"),
        ("subif", "1-4, 10 hp; 5-10, 20 hp; 11 or higher, 30 hp", "1–4, 10 hp; 5–10, 20 hp; 11 or higher, 30 hp"),
    ],
    "monsters-with-classes": [("func", norm)],
    "creating-a-spell": [("settable", 0, X.SPELL_DAMAGE["table"]), ("subif", "don\"t", "don't"), ("func", norm)],
    "creating-a-magic-item": [("settable", 0, X.POWER["table"]), ("subif", "rna nage", "manage"), ("func", norm)],
    "creating-a-race": [
        FOOT,
        *[("bul", s) for s in ("Why does my campaign need", "What does the race look like?", "How would I describe the race", "Where do the members of this race live?", "Are there interesting conflicts built", "What are the race's signature traits?")],
        ("splithead", "CosMETIC ALTERATIONS ", "Cosmetic Alterations"), ("splithead", "ExAMPLE SuBRACE: ELADRIN ", "Example Subrace: Eladrin"),
        ("joinlower",), ("join", "Intelligence and Charisma."), ("subif", "counterpoin·", "counterpoint"),
        ("subif", "arne rate", "same rate"), ("subif", "You know the light can trip.", "You know the light cantrip."), ("subif", "leveLs", "levels"), ("subif", "ancestrY", "ancestry"),
        ("func", norm),
    ],
    "modifying-a-class": [("func", norm)],
    "substituting-class-features": [*[("bul", s) for s in ("What impact does replacing", "Does replacing the feature affect", "Does the feature consume resources", "Does the feature work all the time")], ("func", norm)],
    "new-class-options": [
        *[("bul", s) for s in ("How does the class feature reinforce", "Is there an existing feature", "How does the new class feature compare")],
        ("subif", "see w - class features", "see what class features"), ("subif", "how _ it uses", "how it uses"), ("subif", "a character \\ who has", "a character who has"),
        ("subif", "based on - its level", "based on its level"), ("subif", "the cosr - spell points of slots", "the cost in spell points of slots"),
        ("subif", "don·· require", "don't require"), ("subif", "taxingcast", "taxing to cast"), ("subif", "paladin o~ ranger", "paladin or ranger"), ("subif", "or ro (Arcane Trickster)", "or rogue (Arcane Trickster)"),
        ("settable", 0, X.SPELL_COST["table"]), ("settable", 1, X.SPELL_POINTS["table"]),
        ("func", norm),
    ],
    "creating-a-background": [
        ("splithead", "STEP 1. ROOT iT IN YOUR WORLD ", "Step 1. Root It in Your World"),
        ("head", "Step 2. Suggest P Erso Nal Characteristics", "Step 2. Suggest Personal Characteristics"),
        ("head", "Step 3. Assign Proficiencies of Languages", "Step 3. Assign Proficiencies or Languages"), ("head", "Step 4'. Include Starting Equipment", "Step 4. Include Starting Equipment"),
        ("func", norm),
    ],
    "random-dungeons": [
        FOOTA,
        ("subif", "a dungeon. The tables work in an iterative", "This appendix helps you quickly generate a dungeon. The tables work in an iterative"),
        ("settable", 2, X.PASSAGE_WIDTH["table"]), ("func", norm),
    ],
    "dungeon-doors": [
        FOOTA,
        ("subif", "tos ee", "to see"), ("subif", "can a! o be", "can also be"),
        ("subif", "See chapter -. -Ad,·emure Environments,\"", "See chapter 5, \"Adventure Environments,\""), ("joinlower",),
        ("repl", "DooR TYPE", [{"head": "Door Type"}]), ("repl", "BEYOND A DooR", [{"head": "Beyond a Door"}]), ("func", norm),
    ],
    "dungeon-chambers": [FOOTA, ("settable", 0, X.CHAMBER["table"]), ("settable", 1, X.CHAMBER_EXITS["table"]), ("func", norm)],
    "dungeon-stairs": [FOOTA, ("func", norm), ("subif", "cha.mber", "chamber")],
    "dungeon-connecting-areas": [FOOTA, ("func", norm)],
    "stocking-a-dungeon": [
        FOOTA, ("resubif", r"APPENDIX A I RANDOM DUNGEONS ", ""), ("joinlower",),
        ("dropif", "APPENDIX A I RANDOM DUNGEONS"),
        ("rebuild", "Dungeon: Death Trap", X.STOCKING),
        ("func", norm),
    ],
    "dungeon-chamber-state": [FOOTA, ("settable", 0, X.CHAMBER_STATE["table"]), ("func", norm)],
    "dungeon-chamber-contents": [
        FOOTA, ("settable", 1, X.MOTIVATION["table"]),
        ("rebuild", "Random Obstacles", [
            {"head": "Random Obstacles"},
            "Obstacles block progress through the dungeon. In some cases, what adventurers consider an obstacle is an easy path for the dungeon's inhabitants. For example, a flooded chamber is a barrier to many characters but easily navigated by water-breathing creatures.",
            "Obstacles can affect more than one room. A chasm might run through several passages and chambers, or send cracks through the stonework in a wider area around it. An area of battering winds that emanates from a magic altar could stir the air less dangerously for hundreds of feet in all directions.",
            {"head": "Obstacles"}, X.OBSTACLES]),
        ("func", norm),
    ],
    "dungeon-traps-and-tricks": [
        FOOTA, ("dropbetween", "Trap Damage Severity", "Random Tricks"),
        ("repl", "Trap Damage Severity", [{"head": "Trap Damage Severity"}, X.TRAP_SEVERITY, {"head": "Trap Effects"}, X.TRAP_EFFECTS]),
        ("func", norm),
    ],
    "dungeon-treasure-and-dressing": [
        FOOTA, ("dropbetween", "AIR", "Container Contents"),
        ("repl", "AIR", [
            {"head": "Air"}, X.AIR, {"head": "Odors"}, X.ODORS, {"head": "General Features"}, X.GENERAL_FEATURES,
            {"head": "General Furnishings and Appointments"}, X.FURNISHINGS, {"head": "Religious Articles and Furnishings"}, X.RELIGIOUS,
            {"head": "Mage Furnishings"}, X.MAGE, {"head": "Utensils and Personal Items"}, X.UTENSILS]),
        ("cell", "Spell book", "Spellbook"), ("func", norm),
    ],
    "monsters-by-environment": [
        FOOTA, ("settable", 3, X.FOREST["table"]), ("settable", 4, X.GRASSLAND["table"]), ("headbefore", 4, "Grassland Monsters"),
        ("func", orc), ("func", norm),
    ],
    "monsters-by-cr": [("page", cr_parts()), ("func", orc)],
}
