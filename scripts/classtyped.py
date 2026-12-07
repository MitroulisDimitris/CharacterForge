"""Parts of the class text that the scan can't give as running text: the Wild Magic Surge d100 table, three stat blocks and
the Circle of the Land. They're rebuilt here from the scan's own words (`scripts/out/class-text.json`, after the second
reading settled them), with the slips of the scan corrected ("10 (+O)" = 10 (+0), "Armor Class 1 5" = 15); each was
compared with the page. Called from classtext.py main() on the text after the hand fixes: typed(key, text) -> text."""
import re

MINUS = "−"


def _flat(x):
    return x if isinstance(x, str) else ""


def _index(text, start):
    return next(i for i, x in enumerate(text) if isinstance(x, str) and x.startswith(start))


def _head(text, name, after=0):
    return next(i for i, x in enumerate(text) if i >= after and isinstance(x, dict) and x.get("head") == name)


def wild_table(text):
    """d100 rows "01-02 effect 03-04 effect …" (the scan ran the rows together, and the header again at the page break)."""
    i = _index(text, "d100 Effect")
    joined = " ".join(_flat(x) for x in text[i:])
    joined = joined.replace("d100 Effect", " ").replace("95-96.", "95-96")
    joined = re.sub(r"\s+", " ", joined).strip()
    labels = ["%02d-%02d" % (n, n + 1) for n in range(1, 99, 2)] + ["99-00"]
    rows, pos = [], 0
    for k, lab in enumerate(labels):
        a = joined.index(lab, pos) if k else joined.index(lab)
        if k:
            rows[-1][1] = joined[pos:a].strip()
        rows.append([lab, ""])
        pos = a + len(lab)
    rows[-1][1] = joined[pos:].strip()
    assert len(rows) == 50 and all(r[1] for r in rows), rows
    return text[:i] + [{"table": [["d100", "Effect"]] + rows}]


def block(text, from_head, to_before, lines):
    """Replace the parts from the heading `from_head` up to (not including) index `to_before` with a stat block."""
    i = _head(text, from_head, 0) if isinstance(from_head, str) else from_head
    return text[:i] + [{"block": lines}] + text[to_before:]


def dancing_item(text):
    i = _head(text, "Dancing Item")
    j = _head(text, "Animating Performance")
    return text[:i] + [{"block": [
        "Dancing Item", "Large or smaller construct",
        "Armor Class 16 (natural armor)", "Hit Points 10 + five times your bard level", "Speed 30 ft., fly 30 ft. (hover)",
        f"STR 18 (+4) · DEX 14 (+2) · CON 16 (+3) · INT 4 ({MINUS}3) · WIS 10 (+0) · CHA 6 ({MINUS}2)",
        "Damage Immunities poison, psychic", "Condition Immunities charmed, exhaustion, poisoned, frightened",
        "Senses darkvision 60 ft., passive Perception 10", "Languages understands the languages you speak",
        "Challenge — Proficiency Bonus (PB) equals your bonus",
        "Immutable Form. The item is immune to any spell or effect that would alter its form.",
        "Irrepressible Dance. When any creature starts its turn within 10 feet of the item, the item can increase or decrease (your choice) the walking speed of that creature by 10 feet until the end of the turn, provided the item isn't incapacitated.",
        "Actions",
        "Force-Empowered Slam. Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft., one target you can see. Hit: 1d10 + PB force damage.",
    ]}] + text[j:]


def wildfire_spirit(text):
    i = _head(text, "Wildfire Spirit")
    j = _head(text, "Actions", i) + 2
    return text[:i] + [{"block": [
        "Wildfire Spirit", "Small elemental",
        "Armor Class 13 (natural armor)", "Hit Points 5 + five times your druid level", "Speed 30 ft., fly 30 ft. (hover)",
        "STR 10 (+0) · DEX 14 (+2) · CON 14 (+2) · INT 13 (+1) · WIS 15 (+2) · CHA 11 (+0)",
        "Damage Immunities fire", "Condition Immunities charmed, frightened, grappled, prone, restrained",
        "Senses darkvision 60 ft., passive Perception 12", "Languages understands the languages you speak",
        "Challenge — Proficiency Bonus (PB) equals your bonus",
        "Actions",
        "Flame Seed. Ranged Weapon Attack: your spell attack modifier to hit, range 60 ft., one target you can see. Hit: 1d6 + PB fire damage.",
        "Fiery Teleportation. The spirit and each willing creature of your choice within 5 feet of it teleport up to 15 feet to unoccupied spaces you can see. Then each creature within 5 feet of the space that the spirit left must succeed on a Dexterity saving throw against your spell save DC or take 1d6 + PB fire damage.",
    ]}] + text[j:]


def steel_defender(text):
    i = _head(text, "Steel Defender", _head(text, "Steel Defender") + 1)  # the second heading is the stat block's
    j = _head(text, "Extra Attack")
    return text[:i] + [{"block": [
        "Steel Defender", "Medium construct",
        "Armor Class 15 (natural armor)",
        "Hit Points 2 + your Intelligence modifier + five times your artificer level (the defender has a number of Hit Dice [d8s] equal to your artificer level)",
        "Speed 40 ft.",
        f"STR 14 (+2) · DEX 12 (+1) · CON 14 (+2) · INT 4 ({MINUS}3) · WIS 10 (+0) · CHA 6 ({MINUS}2)",
        "Saving Throws Dex +1 plus PB, Con +2 plus PB", "Skills Athletics +2 plus PB, Perception +0 plus PB × 2",
        "Damage Immunities poison", "Condition Immunities charmed, exhaustion, poisoned",
        "Senses darkvision 60 ft., passive Perception 10 + (PB × 2)", "Languages understands the languages you speak",
        "Challenge — Proficiency Bonus (PB) equals your bonus",
        "Vigilant. The defender can't be surprised.",
        "Actions",
        "Force-Empowered Rend. Melee Weapon Attack: your spell attack modifier to hit, reach 5 ft., one target you can see. Hit: 1d8 + PB force damage.",
        "Repair (3/Day). The magical mechanisms inside the defender restore 2d8 + PB hit points to itself or to one construct or object within 5 feet of it.",
        "Reactions",
        "Deflect Attack. The defender imposes disadvantage on the attack roll of one creature it can see that is within 5 feet of it, provided the attack roll is against a creature other than the defender.",
    ]}] + text[j:]


def circle_of_the_land(text):
    """The scan put the land names among the paragraphs and the tables in a column of their own; the lands, in the book's order."""
    intro = text[0].rstrip() + " " + text[2].lstrip()
    nat = text[8].replace("com m uning", "communing").replace("finish a long rest For example, when you are a 4th-level druid, you can", "finish a long rest.\u0000")
    nat1, nat2 = nat.split("\u0000")
    nat1 = "Starting at 2nd level, you can regain some of your magical energy by sitting in meditation and communing with nature. " + nat1.split("magical energy by sitting in meditation and communing with nature. ")[1]
    nat2 = "For example, when you are a 4th-level druid, you can " + text[10].lstrip()
    circle = _head(text, "Circle Spells")
    spells1 = text[circle + 1].replace("becam e", "became")
    spells2 = text[circle + 2].replace(" Druid Level Circle Spells", "")
    tables = [x for x in text if isinstance(x, dict) and "table" in x]
    arctic = {"table": [["Druid Level", "Circle Spells"], ["3rd", "hold person, spike growth"], ["5th", "sleet storm, slow"],
                        ["7th", "freedom of movement, ice storm"], ["9th", "commune with nature, cone of cold"]]}
    lands = ["Arctic", "Coast", "Desert", "Forest", "Grassland", "Mountain", "Swamp", "Underdark"]
    assert len(tables) == 7, len(tables)
    out = [intro, {"head": "Bonus Cantrip"}, text[4], {"head": "Natural Recovery"}, nat1, nat2,
           {"head": "Circle Spells"}, spells1, spells2]
    for name, t in zip(lands, [arctic] + tables):
        out += [{"head": name}, t]
    return out + text[_head(text, "Land's Stride"):]


def _find(text, start):
    return next(i for i, x in enumerate(text) if isinstance(x, str) and x.startswith(start))


def genie(text):
    """The Genie's three tables (kind, expanded spells, vessel), typed off pages 73-74; the vessel's closing paragraphs split."""
    t = list(text)
    kind = {"table": [["d4", "Kind", "Element"], ["1", "Dao", "Earth"], ["2", "Djinni", "Air"], ["3", "Efreeti", "Fire"], ["4", "Marid", "Water"]]}
    dash = "—"
    spells = {"table": [["Spell Level", "Genie Spells", "Dao Spells", "Djinni Spells", "Efreeti Spells", "Marid Spells"],
                        ["1st", "detect evil and good", "sanctuary", "thunderwave", "burning hands", "fog cloud"],
                        ["2nd", "phantasmal force", "spike growth", "gust of wind", "scorching ray", "blur"],
                        ["3rd", "create food and water", "meld into stone", "wind wall", "fireball", "sleet storm"],
                        ["4th", "phantasmal killer", "stone shape", "greater invisibility", "fire shield", "control water"],
                        ["5th", "creation", "wall of stone", "seeming", "flame strike", "cone of cold"],
                        ["9th", "wish", dash, dash, dash, dash]]}
    vessel = {"table": [["d6", "Vessel"], ["1", "Oil lamp"], ["2", "Urn"], ["3", "Ring with a compartment"], ["4", "Stoppered bottle"], ["5", "Hollow statuette"], ["6", "Ornate lantern"]]}
    i = _find(t, "While you are touching the vessel")
    body = t[i]
    body = body.replace("(djinni),. fire", "(djinni), fire")
    body = body.replace("psyIf the vessel is destroyed", "psychic damage.\u0000If the vessel is destroyed")
    body = body.replace(" Genie's Wrath.", "\u0000Genie's Wrath.").replace(" The vessel's AC equals", "\u0000The vessel's AC equals")
    t[i : i + 1] = body.split("\u0000")
    t[_find(t, "GENIE KIND")] = kind
    del t[_find(t, "Djinni Spells Efreeti"): _find(t, "Djinni Spells Efreeti") + 2]
    j = _find(t, "The Genie lets you choose")
    t.insert(j + 1, spells)
    k = _find(t, "GENIE'S VESSEL")
    t[k] = vessel
    # the table sits above its own heading's text in the book: after "Your patron gifts you a magical vessel…"
    v = t.pop(k)
    t.insert(_find(t, "Your patron gifts you a magical vessel") + 1, v)
    return t


def fathomless(text):
    t = list(text)
    i = _find(t, "(water only;")
    del t[i : i + 2]
    del t[_find(t, "Spell Level Genie Spells"):]
    return t


def fathomless_table(text):
    """Runs after the spell table is built from the app's spells (classtext.py): the book's two notes in its rows."""
    t = list(text)
    tab = next(x for x in t if isinstance(x, dict) and "table" in x)
    tab["table"][4][1] = "control water, summon elemental (water only; a spell in chapter 3)"
    tab["table"][5][1] = "Bigby's hand (appears as a tentacle), cone of cold"
    return t


def artillerist(text):
    t = list(text)
    i = _find(t, "Cannon Activation Flamethrower")
    t[i] = {"table": [["Cannon", "Activation"],
        ["Flamethrower", "The cannon exhales fire in an adjacent 15-foot cone that you designate. Each creature in that area must make a Dexterity saving throw against your spell save DC, taking 2d8 fire damage on a failed save or half as much damage on a successful one. The fire ignites any flammable objects in the area that aren't being worn or carried."],
        ["Force Ballista", "Make a ranged spell attack, originating from the cannon, at one creature or object within 120 feet of it. On a hit, the target takes 2d8 force damage, and if the target is a creature, it is pushed up to 5 feet away from the cannon."],
        ["Protector", "The cannon emits a burst of positive energy that grants itself and each creature of your choice within 10 feet of it a number of temporary hit points equal to 1d8 + your Intelligence modifier (minimum of +1)."]]}
    return t


BOOMING = ["Booming blade*, Green-flame blade*, Lightning lure*, Mind sliver*, Sword burst*"]
LISTS = {  # Tasha's "Additional <Class> Spells", typed off the page images ("*" = a spell in chapter 3)
    "bard": [("1st", "Color spray, Command"), ("2nd", "Aid, Enlarge/reduce, Mirror image"), ("3rd", "Intellect fortress*, Mass healing word, Slow"),
             ("4th", "Phantasmal killer"), ("5th", "Rary's telepathic bond (ritual)"), ("6th", "Heroes' feast"),
             ("7th", "Dream of the blue veil*, Prismatic spray"), ("8th", "Antipathy/sympathy"), ("9th", "Prismatic wall")],
    "cleric": [("3rd", "Aura of vitality, Spirit shroud*"), ("4th", "Aura of life, Aura of purity"), ("5th", "Summon celestial*"),
               ("6th", "Sunbeam"), ("8th", "Sunburst"), ("9th", "Power word heal")],
    "druid": [("1st", "Protection from evil and good"), ("2nd", "Augury (ritual), Continual flame, Enlarge/reduce, Summon beast*"),
              ("3rd", "Aura of vitality, Elemental weapon, Revivify, Summon fey*"), ("4th", "Divination (ritual), Fire shield, Summon elemental*"),
              ("5th", "Cone of cold"), ("6th", "Flesh to stone"), ("7th", "Symbol"), ("8th", "Incendiary cloud")],
    "paladin": [("2nd", "Gentle repose, Prayer of healing, Warding bond"), ("3rd", "Spirit shroud*"), ("5th", "Summon celestial*")],
    "ranger": [("1st", "Entangle, Searing smite"), ("2nd", "Aid, Enhance ability, Gust of wind, Magic weapon, Summon beast*"),
               ("3rd", "Elemental weapon, Meld into stone, Revivify, Summon fey*"), ("4th", "Dominate beast, Summon elemental*"),
               ("5th", "Greater restoration")],
    "sorcerer": [("Cantrip (0 level)", BOOMING[0]), ("1st", "Grease, Tasha's caustic brew*"),
                 ("2nd", "Flame blade, Flaming sphere, Magic weapon, Tasha's mind whip*"), ("3rd", "Intellect fortress*, Vampiric touch"),
                 ("4th", "Fire shield"), ("5th", "Bigby's hand"), ("6th", "Flesh to stone, Otiluke's freezing sphere, Tasha's otherworldly guise*"),
                 ("7th", "Dream of the blue veil*"), ("8th", "Demiplane"), ("9th", "Blade of disaster*")],
    "wizard": [("Cantrip (0 level)", "Booming blade* (evoc.), Green-flame blade* (evoc.), Lightning lure* (evoc.), Mind sliver* (ench.), Sword burst* (conj.)"),
               ("1st", "Tasha's caustic brew* (evoc.)"), ("2nd", "Augury (divin., ritual), Enhance ability (trans.), Tasha's mind whip* (ench.)"),
               ("3rd", "Intellect fortress* (abjur.), Speak with dead (necro.), Spirit shroud* (necro.), Summon fey* (conj.), Summon shadowspawn* (conj.), Summon undead* (conj.)"),
               ("4th", "Divination (divin., ritual), Summon aberration* (conj.), Summon construct* (conj.), Summon elemental* (conj.)"),
               ("6th", "Summon fiend* (conj.), Tasha's otherworldly guise* (trans.)"), ("7th", "Dream of the blue veil* (conj.)"),
               ("9th", "Blade of disaster* (conj.)")],
    "warlock": [("Cantrip (0 level)", BOOMING[0]), ("3rd", "Intellect fortress*, Spirit shroud*, Summon fey*, Summon shadowspawn*, Summon undead*"),
                ("4th", "Summon aberration*"), ("5th", "Mislead, Planar binding, Teleportation circle"),
                ("6th", "Summon fiend*, Tasha's otherworldly guise*"), ("7th", "Dream of the blue veil*"), ("9th", "Blade of disaster*, Gate, Weird")],
}


def tasha_list(cls):
    """The paragraph that introduces the list keeps its words up to "also offers more spells."; the scan's jumble after it
    (up to the next heading) becomes the list as a table."""
    def fix(text):
        t = list(text)
        i = _find(t, "The spells in the following list")
        marker = "also offers more spells."
        if marker in t[i]:
            t[i] = t[i][: t[i].index(marker) + len(marker)]
        j = i + 1
        while j < len(t) and isinstance(t[j], str):
            j += 1
        t[i + 1 : j] = [{"table": [["Spell Level", "Spells"]] + [list(r) for r in LISTS[cls]]}]
        return t
    return fix


def primal_awareness(text):
    """The Primal Awareness Spells table (page 57), one row per scanned line; the paragraph after it ran on from the last row."""
    t = list(text)
    i = _find(t, "PRIMAL AWARENESS SPELLS")
    j = _find(t, "commune with nature You can")
    rest = t[j][len("commune with nature "):]
    rows = [["3rd", "speak with animals"], ["5th", "beast sense"], ["9th", "speak with plants"], ["13th", "locate creature"], ["17th", "commune with nature"]]
    t[i : j + 1] = [{"table": [["Ranger Level", "Spell"]] + rows}, rest]
    return t


ARTIFICER_LIST = [  # page 12 ("*" = a spell in chapter 3, "**" = a spell in Xanathar's Guide to Everything)
    ("Cantrip (0 level)", "Acid splash, Booming blade*, Create bonfire**, Dancing lights, Fire bolt, Frostbite**, Green-flame blade*, Guidance, Light, Lightning lure*, Mage hand, Magic stone**, Mending, Message, Poison spray, Prestidigitation, Ray of frost, Resistance, Shocking grasp, Spare the dying, Sword burst*, Thorn whip, Thunderclap**"),
    ("1st", "Absorb elements**, Alarm (ritual), Catapult**, Cure wounds, Detect magic (ritual), Disguise self, Expeditious retreat, Faerie fire, False life, Feather fall, Grease, Identify (ritual), Jump, Longstrider, Purify food and drink, Sanctuary, Snare**, Tasha's caustic brew*"),
    ("2nd", "Aid, Alter self, Arcane lock, Blur, Continual flame, Darkvision, Enhance ability, Enlarge/reduce, Heat metal, Invisibility, Lesser restoration, Levitate, Magic mouth (ritual), Magic weapon, Protection from poison, Pyrotechnics**, Rope trick, See invisibility, Skywrite** (ritual), Spider climb, Web"),
    ("3rd", "Blink, Catnap**, Create food and water, Dispel magic, Elemental weapon, Flame arrows**, Fly, Glyph of warding, Haste, Intellect fortress*, Protection from energy, Revivify, Tiny servant**, Water breathing (ritual), Water walk (ritual)"),
    ("4th", "Arcane eye, Elemental bane**, Fabricate, Freedom of movement, Leomund's secret chest, Mordenkainen's faithful hound, Mordenkainen's private sanctum, Otiluke's resilient sphere, Stone shape, Stoneskin, Summon construct*"),
    ("5th", "Animate objects, Bigby's hand, Creation, Greater restoration, Skill empowerment**, Transmute rock**, Wall of stone"),
]


def artificer(text):
    """The Artificer class, page 11-12: the Magical Tinkering paragraph the scan cut, the sidebar that sat inside Tools
    Required, the DC formulas, a heading, and the spell list (typed)."""
    t = list(text)
    i = _find(t, "The chosen property lasts indefinitely")
    a, b = t[i].split("end the propYou can bestow", 1)
    t[i : i + 1] = [a + "end the property early.", "You can bestow" + b.replace("the new prop-", "the new property applies.")]
    i = _find(t, "You produce your artificer spell effects")
    side = t[i + 1]
    t[i : i + 4] = [t[i] + " " + t[i + 2],
                    "After you gain the Infuse Item feature at 2nd level, you can also use any item bearing one of your infusions as a spellcasting focus.",
                    side]
    i = _find(t, "Spell save DC = 8")
    t[i : i + 1] = ["Spell save DC = 8 + your proficiency bonus + your Intelligence modifier",
                    "Spell attack modifier = your proficiency bonus + your Intelligence modifier"]
    i = _find(t, "Catapult**")
    j = _head(t, "Infuse Item")
    t[i:j] = [{"table": [["Spell Level", "Spells"]] + [list(r) for r in ARTIFICER_LIST]}]
    k = next(n for n, x in enumerate(t) if isinstance(x, dict) and x.get("head", "").startswith("The Right Tool"))
    t[k] = {"head": "The Right Tool for the Job"}
    return t


def appended(which):
    """The warlock's Eldritch Invocations / the artificer's infusions (scripts/optlists.py → scripts/out/optlists.json),
    which the books print after the class's features."""
    def add(text):
        import json
        from pathlib import Path

        parts = json.loads((Path(__file__).parent / "out/optlists.json").read_text(encoding="utf-8"))[which]
        return list(text) + parts
    return add


TYPED = {
    "sub:sorcerer:wild": [wild_table],
    "sub:bard:creation": [dancing_item],
    "sub:druid:wildfire": [wildfire_spirit],
    "sub:artificer:battleSmith": [steel_defender],
    "sub:druid:land": [circle_of_the_land],
    "opt:bard": [tasha_list("bard")],
    "opt:cleric": [tasha_list("cleric")],
    "opt:druid": [tasha_list("druid")],
    "opt:paladin": [tasha_list("paladin")],
    "opt:ranger": [tasha_list("ranger"), primal_awareness],
    "opt:sorcerer": [tasha_list("sorcerer")],
    "opt:warlock": [tasha_list("warlock")],
    "class:artificer": [artificer],
    "opt:wizard": [tasha_list("wizard")],
    "sub:warlock:genie": [genie],
    "sub:warlock:fathomless": [fathomless],
    "sub:artificer:artillerist": [artillerist],
}


FINAL = {"class:artificer": [appended("artificer")], "class:warlock": [appended("warlock")]}  # not part of the page check


def typed_final(key, text):
    for f in FINAL.get(key, []):
        text = f(text)
    return text


LATE = {"sub:warlock:fathomless": [fathomless_table]}


def typed_late(key, text):
    for f in LATE.get(key, []):
        text = f(text)
    return text


def typed(key, text):
    for f in TYPED.get(key, []):
        text = f(text)
    return text
