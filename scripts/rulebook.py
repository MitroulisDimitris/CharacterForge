"""PHB rules chapters (7, 8, 9) as Wiki pages (docs/wiki-complete.md task 7), read from the PDF line by line like the class text.
   python scripts/rulebook.py [--show ID]      → scripts/out/rulebook.json (text per page) ; python scripts/rulebook.py --write
--write puts the pages into src/data/ruleBook.json (the list) and public/wiki-text-2014.json (keys "rule:bk-<id>").
Each page: id, name, chapter, start (a heading, or the first words of a paragraph when the book's heading is a picture),
optional "under" (the id of a short Rules page the book text is folded under), and the PDF page range of its chapter."""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402
import classtext  # noqa: E402
from bookextract import PHB_OFFSETS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "scripts/out/rulebook.json"
FIXES = ROOT / "scripts/rulebook-fixes.json"
HEADS = {"h3", "h4"}
SQ = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())


def printed(pdf, book="PHB"):
    if book in ("XGE", "TCE"):
        return pdf - 1  # the PDF has one page before the first printed page
    if book == "DMG":
        return pdf
    off = None
    for first, o in PHB_OFFSETS:
        if pdf >= first:
            off = o
    return pdf + off


# chapter, PDF pages, then its pages: (id, name, start, under)
CHAPTERS = [
    ("Using Ability Scores", range(160, 167), None, [
        ("ability-scores", "Ability Scores and Modifiers", "Ability Scores and", None),
        ("advantage-book", "Advantage and Disadvantage", "Advantage and", "advantage"),
        ("proficiency", "Proficiency Bonus", "Proficiency Bonus", None),
        ("ability-checks", "Ability Checks", "Ability Checks", "checks"),
        ("using-each-ability", "Using Each Ability", "Using Each Ability", None),
        ("strength", "Strength", "Strength measures", None),
        ("dexterity", "Dexterity", "Dexterity measures", None),
        ("constitution", "Constitution", "Constitution measures", None),
        ("intelligence", "Intelligence", "Intelligence measures", None),
        ("wisdom", "Wisdom", "Wisdom reflects", None),
        ("charisma", "Charisma", "Charisma measures", None),
        ("saving-throws", "Saving Throws", "Saving Throws", None),
    ]),
    ("Adventuring", range(167, 173), None, [
        ("time", "Time", "Time", None),
        ("movement", "Movement", "Movement", None),
        ("environment", "The Environment", "The Environment", None),
        ("social-interaction", "Social Interaction", "Social Interaction", None),
        ("resting-book", "Resting", "Resting", "resting"),
        ("between-adventures", "Between Adventures", "Between Adventures", None),
    ]),
    ("Combat", range(173, 178), "Making an Attack", [
        ("order-of-combat", "The Order of Combat", "The Order of Combat", "actions"),
        ("movement-position", "Movement and Position", "Movement and Position", None),
        ("actions-in-combat", "Actions in Combat", "Actions in Combat", None),
    ]),
    ("Combat", range(177, 183), None, [
        ("making-an-attack", "Making an Attack", "Making an Attack", None),
        ("unseen-attackers", "Unseen Attackers and Targets", "Unseen Attackers", None),
        ("ranged-attacks", "Ranged Attacks", "Ranged At", None),
        ("melee-attacks", "Melee Attacks", "Melee Attacks", None),
        ("opportunity-attacks", "Opportunity Attacks", "Opportunity Attacks", "opportunity"),
        ("contests-in-combat", "Contests in Combat", "Contests in Combat", "grapple"),
        ("cover-book", "Cover", "Cover", "cover"),
        ("damage-and-healing", "Damage and Healing", "Damage and Healing", None),
        ("resistance-vulnerability", "Damage Resistance and Vulnerability", "Damage Resistance", None),
        ("healing", "Healing", "Healing", None),
        ("dropping-to-0", "Dropping to 0 Hit Points", "Droppingto", "dying"),
        ("temporary-hp", "Temporary Hit Points", "Temporary Hit Points", None),
        ("mounted-combat", "Mounted Combat", "Mounted Combat", None),
        ("underwater-combat", "Underwater Combat", "Underwater Combat", None),
    ]),
    ("Spellcasting", range(183, 188), None, [
        ("what-is-a-spell", "What Is a Spell?", "What Is a Spell", None),
        ("spell-slots", "Spell Slots", "Spell Slots", None),
        ("cantrips", "Cantrips", "Cantrips", None),
        ("rituals", "Rituals", "Rituals", None),
        ("casting-a-spell", "Casting a Spell", "Casting a Spell", None),
        ("casting-time", "Casting Time", "Casting Time", None),
        ("spell-range", "Range", "Range", None),
        ("components", "Components", "Components", None),
        ("duration", "Duration", "Duration", None),
        ("concentration-book", "Concentration", "Concentration", "concentration"),
        ("schools-of-magic", "The Schools of Magic", "The Schools of Magic", None),
        ("targets", "Targets", "A Clear Path", None),
        ("areas-of-effect", "Areas of Effect", "Areas of Effect", None),
        ("spell-saving-throws", "Spell Saving Throws", "Saving Throws", None),
        ("spell-attack-rolls", "Spell Attack Rolls", "Attack Rolls", None),
        ("combining-effects", "Combining Magical Effects", "Combining Magical Effects", None),
        ("weave-of-magic", "The Weave of Magic", "The Weave of Magic", None),
    ]),
    ("Personality and Background", range(114, 119), "Backgrounds", [
        ("character-details", "Character Details", "Character Details", None),
        ("alignment", "Alignment", "Alignment", None),
        ("languages", "Languages", "Languages", None),
        ("personal-characteristics", "Personal Characteristics", "Personal Characteristics", None),
        ("inspiration-book", "Inspiration", "Inspiration", None),
    ]),
    ("Customization Options", range(152, 155), "Alert", [
        ("multiclassing", "Multiclassing", "Multiclassing", None),
        ("multiclass-proficiencies", "Multiclassing Proficiencies", "Proficiencies", None),
        ("multiclass-features", "Multiclassing Class Features", "Class Features", None),
    ]),
    ("The Planes of Existence", range(277, 280), None, [
        ("material-plane", "The Material Plane", "The Material Plane", None),
        ("beyond-the-material", "Beyond the Material", "Beyond the Material", None),
    ]),
    ("Equipment", range(134, 152), None, [
        ("starting-equipment", "Starting Equipment", "Starting Equipment", None),
        ("wealth", "Wealth", "Wealth", None),
        ("armor-and-shields", "Armor and Shields", "Armor and Shields", None),
        ("weapons", "Weapons", "Weapons", None),
        ("adventuring-gear", "Equipment Packs and Containers", "Adventuring Gear", None),
        ("tools", "Tools", "Tools", None),
        ("mounts-and-vehicles", "Mounts and Vehicles", "Mounts and Vehicles", None),
        ("trade-goods", "Trade Goods", "Trade Goods", None),
        ("lifestyle-expenses", "Lifestyle Expenses", "Expenses", None),
        ("food-drink-lodging", "Food, Drink, and Lodging", "Food Drink and Lodging", None),
        ("services", "Services", "Services", None),
        ("spellcasting-services", "Spellcasting Services", "Spellcasting Services", None),
        ("trinkets", "Trinkets", "Trinkets", None),
    ]),
    ("Xanathar's Rules", range(78, 90), "ENCOUNTER BUILDING", [
        ("simultaneous-effects", "Simultaneous Effects", "SnuULLs", None),
        ("falling", "Falling", "FALLLNG", None),
        ("sleep", "Sleep", "Sleep", None),
        ("going-without-a-long-rest", "Going Without a Long Rest", "GOING WITHOUT", None),
        ("adamantine-weapons", "Adamantine Weapons", "ADAMANTINE", None),
        ("tying-knots", "Tying Knots", "TYING KNOTS", None),
        ("tool-proficiencies", "Tool Proficiencies", "TOOL PROFICIENCIES", None),
        ("xge-alchemists-supplies", "Alchemist's Supplies", "ALCHEMIST", None),
        ("xge-brewers-supplies", "Brewer's Supplies", "BREWER", None),
        ("xge-calligraphers-supplies", "Calligrapher's Supplies", "CALLIGRAPHER", None),
        ("xge-carpenters-tools", "Carpenter's Tools", "CARPENTER", None),
        ("xge-cartographers-tools", "Cartographer's Tools", "CARTOGRAPHER", None),
        ("xge-cobblers-tools", "Cobbler's Tools", "COBBLER", None),
        ("xge-cooks-utensils", "Cook's Utensils", "COOK", None),
        ("xge-disguise-kit", "Disguise Kit", "DISGUISE KIT", None),
        ("xge-forgery-kit", "Forgery Kit", "FORGERY KIT", None),
        ("xge-gaming-set", "Gaming Set", "GAMING SET", None),
        ("xge-glassblowers-tools", "Glassblower's Tools", "GLASSBLOWER", None),
        ("xge-herbalism-kit", "Herbalism Kit", "HERBALISM KIT", None),
        ("xge-jewelers-tools", "Jeweler's Tools", "JEWELER", None),
        ("xge-land-and-water-vehicles", "Land and Water Vehicles", "LAND AND WATER", None),
        ("xge-leatherworkers-tools", "Leatherworker's Tools", "LEATHERWORKER", None),
        ("xge-masons-tools", "Mason's Tools", "MASON", None),
        ("xge-musical-instruments", "Musical Instruments", "MUSICAL INSTRUMENTS", None),
        ("xge-navigators-tools", "Navigator's Tools", "NAVIGATOR", None),
        ("xge-painters-supplies", "Painter's Supplies", "PAINTER", None),
        ("xge-poisoners-kit", "Poisoner's Kit", "POISONER", None),
        ("xge-potters-tools", "Potter's Tools", "POTTER", None),
        ("xge-smiths-tools", "Smith's Tools", "SMITH", None),
        ("xge-thieves-tools", "Thieves' Tools", "THIEVES", None),
        ("xge-tinkers-tools", "Tinker's Tools", "TINKER", None),
        ("xge-weavers-tools", "Weaver's Tools", "WEMER", None),
        ("xge-woodcarvers-tools", "Woodcarver's Tools", "WOODCARVER", None),
        ("perceiving-a-caster", "Perceiving a Caster at Work", "SPELLCASTING", None),
        ("identifying-a-spell", "Identifying a Spell", "IDENTIFYING", None),
        ("invalid-spell-targets", "Invalid Spell Targets", "INVALID", None),
        ("areas-of-effect-grid", "Areas of Effect on a Grid", "AREAS OF EFFECT ON", None),
    ], "XGE"),
    ("Tasha's Rules", range(8, 11), "ARTIFICER", [
        ("customizing-your-origin", "Customizing Your Origin", "CUSTOMIZING YOUR", None),
        ("changing-a-skill", "Changing a Skill", "CHANGING A SKILL", None),
        ("changing-your-subclass", "Changing Your Subclass", "CHANGING YOUR SUBCLASS", None),
    ], "TCE"),
    ("Optional Rules (DMG)", range(263, 274), "CREATING A MONSTER", [
        ("proficiency-dice", "Proficiency Dice", "PROFICIENCY DICE", None),
        ("skill-variants", "Skill Variants", "SKILL VARIANTS", None),
        ("hero-points", "Hero Points", "HERO POINTS", None),
        ("honor-and-sanity", "New Ability Scores: Honor and Sanity", "NEW ABILITY SCORES", None),
        ("fear-and-horror", "Fear and Horror", "FEAR AND HORROR", None),
        ("healing-variants", "Healing", "HEALING", None),
        ("rest-variants", "Rest Variants", "REST VARIANTS", None),
        ("plot-points", "Plot Points", "PLOT POINTS", None),
        ("initiative-variants", "Initiative Variants", "INITIATIVE VARIANTS", None),
        ("action-options", "Action Options", "ACTION OPTIONS", None),
        ("hitting-cover", "Hitting Cover", "HITTING COVER", None),
        ("cleaving", "Cleaving Through Creatures", "CLEAVING THROUGH", None),
        ("massive-damage", "Massive Damage", "MASSIVE DAMAGE", None),
        ("morale", "Morale", "MORALE", None),
    ], "DMG"),
    ("Running the Game (DMG)", range(235, 263), None, [
        ("table-rules", "Table Rules", "TABLE RULES", None),
        ("role-of-dice", "The Role of Dice", "THE ROLE OF DICE", None),
        ("dmg-using-ability-scores", "Using Ability Scores (DMG)", "USING ABILITY SCORES", None),
        ("dmg-ability-checks", "Ability Checks (DMG)", "ABILITY CHECKS", None),
        ("dmg-attack-rolls", "Attack Rolls and Saving Throws (DMG)", "ATTACK ROLLS", None),
        ("difficulty-class", "Difficulty Class", "DIFFICULTY CLASS", None),
        ("dmg-proficiency", "Proficiency (DMG)", "PROFICIENCY", None),
        ("dmg-advantage", "Advantage and Disadvantage (DMG)", "ADVANTAGE AND DISADVANTAGE", None),
        ("awarding-inspiration", "Awarding Inspiration", "AWARDING INSPIRATION", None),
        ("resolution", "Resolution and Consequences", "RESOLUTION AND CONSEQUENCES", None),
        ("dmg-exploration", "Exploration (DMG)", "EXPLORATION", None),
        ("dmg-social", "Social Interaction (DMG)", "SOCIAL INTERACTION", None),
        ("objects", "Objects", "OBJECTS", None),
        ("tracking-combat", "Tracking Combat", "COMBAT", None),
        ("improvising-damage", "Improvising Damage", "IMPROVISING DAMAGE", None),
        ("adjudicating-aoe", "Adjudicating Areas of Effect", "ADJUDICATING AREAS", None),
        ("handling-mobs", "Handling Mobs", "HANDLING MOBS", None),
        ("using-miniatures", "Using Miniatures", "USING MINIATURES", None),
        ("reaction-timing", "Adjudicating Reaction Timing", "ADJUDICATING REACTION", None),
        ("chases", "Chases", "CHASES", None),
        ("chase-complications", "Chase Complications", "CHASE COMPLICATIONS", None),
        ("siege-equipment", "Siege Equipment", "SIEGE EQUIPMENT", None),
        ("diseases", "Diseases", "DISEASES", None),
        ("poisons", "Poisons", "Given their insidious", None),
        ("madness", "Madness", "MADNESS", None),
        ("experience-points", "Experience Points", "EXPERIENCE POINTS", None),
    ], "DMG"),
    ("Adventure Environments (DMG)", range(99, 125), None, [
        ("dungeons", "Dungeons", "DUNGEONS", None),
        ("dungeon-creator", "Dungeon Creator", "DUNGEON CREATOR", None),
        ("dungeon-purpose", "Dungeon Purpose and History", "DUNGEON PURPOSE", None),
        ("dungeon-inhabitants", "Dungeon Inhabitants", "DUNGEON INHABITANTS", None),
        ("mapping-a-dungeon", "Mapping a Dungeon", "MAPPING A DUNGEON", None),
        ("dungeon-hazards", "Dungeon Hazards", "DUNGEON HAZARDS", None),
        ("wilderness", "Wilderness", "WILDERNESS", None),
        ("mapping-a-wilderness", "Mapping a Wilderness", "MAPPING A WILDERNESS", None),
        ("wilderness-survival", "Wilderness Survival", "WILDERNESS SURVIVAL", None),
        ("wilderness-hazards", "Wilderness Hazards", "WILDERNESS HAZARDS", None),
        ("foraging", "Foraging", "FORAGING", None),
        ("becoming-lost", "Becoming Lost", "BECOMING LOST", None),
        ("dmg-settlements", "Settlements (DMG)", "SETTLEMENTS", None),
        ("random-buildings", "Random Buildings", "RANDOM BUILDINGS", None),
        ("mapping-a-settlement", "Mapping a Settlement", "MAPPING A SETTLEMENT", None),
        ("urban-encounters", "Urban Encounters", "URBAN ENCOUNTERS", None),
        ("unusual-environments", "Unusual Environments", "UNUSUAL ENVIRONMENTS", None),
        ("the-sea", "The Sea", "THE SEA", None),
        ("the-sky", "The Sky", "THE SKY", None),
        ("traps", "Traps", "TRAPS", None),
        ("complex-traps", "Complex Traps", "COMPLEX TRAPS", None),
        ("collapsing-roof", "Collapsing Roof", "COLLAPSING ROOF", None),
        ("falling-net", "Falling Net", "FALLING", None),
        ("fire-breathing-statue", "Fire-Breathing Statue", "fiRE - BREATHL", None),
        ("pits", "Pits", "PITS", None),
        ("poison-darts", "Poison Darts", "POISON DARTS", None),
        ("poison-needle", "Poison Needle", "POISON NEEDLE", None),
        ("rolling-sphere", "Rolling Sphere", "ROLLING SPHERE", None),
        ("sphere-of-annihilation", "Sphere of Annihilation", "SPHERE OF ANNIHILATION", None),
    ], "DMG"),
    ("Between Adventures (DMG)", range(125, 133), None, [
        ("linking-adventures", "Linking Adventures", "LINKING ADVENTURES", None),
        ("campaign-tracking", "Campaign Tracking", "CAMPAIGN TRACKING", None),
        ("recurring-expenses", "Recurring Expenses", "RECURRING EXPENSES", None),
        ("downtime-activities", "Downtime Activities", "DOWNTIME ACTIVITIES", None),
        ("building-a-stronghold", "Building a Stronghold", "BUILDING A STRONGHOLD", None),
        ("carousing", "Carousing", "CAROUSING", None),
        ("crafting-a-magic-item", "Crafting a Magic Item", "CRAFTING A MAGIC ITEM", None),
        ("gaining-renown", "Gaining Renown", "-__ .� ING RENOWN", None),
        ("performing-sacred-rites", "Performing Sacred Rites", "PERFORMING SACRED RITES", None),
        ("running-a-business", "Running a Business", "RUNNING A BUSINESS", None),
        ("selling-magic-items", "Selling Magic Items", "SELLING MAGIC ITEMS", None),
        ("sowing-rumors", "Sowing Rumors", "SOWING RUMORS", None),
        ("training-to-gain-levels", "Training to Gain Levels", "RAINING TO GAIN", None),
        ("creating-downtime-activities", "Creating Downtime Activities", "CREATING DOWNTIME", None),
    ], "DMG"),
    ("Treasure (DMG)", range(133, 150), None, [
        ("types-of-treasure", "Types of Treasure", "TYPES OF TREASURE", None),
        ("random-treasure", "Random Treasure", "RANDOM TREASURE", None),
        ("gemstones", "Gemstones", "GEMSTONES", None),
        ("art-objects", "Art Objects", "ART OBJECTS", None),
        ("magic-items-rarity", "Magic Items: Rarity", "MAGIC ITEMS", None),
        ("buying-and-selling", "Buying and Selling Magic Items", "BUYING AND SELLING", None),
        ("identifying-a-magic-item", "Identifying a Magic Item", "IDENTIFYING A MAGIC ITEM", None),
        ("attunement", "Attunement", "ATTUNEMENT", None),
        ("cursed-items", "Cursed Items", "CURSED ITEMS", None),
        ("wearing-and-wielding", "Wearing and Wielding Items", "WEARING AND WIELDING", None),
        ("magic-item-resilience", "Magic Item Resilience", "MAGIC I T EM R ESILIENCE", None),
        ("special-features", "Special Features", "SPECIAL FEATURES", None),
        ("random-magic-items", "Random Magic Items", "RANDOM MAGIC ITEMS", None),
    ], "DMG"),
]


def stream(pdfs, book="PHB"):
    out = []
    for pg in pdfs:
        rows = phbpages.page_lines(pg, book)
        merged = []
        for k, t, y, ind in rows:
            # a heading printed on two lines ("Moving Around Other" / "Creatures"): one heading
            if merged and k in ("h2", "h3", "h4") and merged[-1][0] == k and merged[-1][3] == pg and 0 < y - merged[-1][2] < 22:
                merged[-1] = (k, merged[-1][1] + " " + t, y, pg, ind)
                continue
            merged.append((k, t, y, pg, ind))
        out += [(k, t, ind, pg) for k, t, y, pg, ind in merged]
    return out


def trinkets(part):
    """The intro paragraphs, then the d100 table: a row starts with its two-digit number, wrapped lines join the row above."""
    intro, rows = [], []
    for k, t, ind, pg in part:
        m = re.match(r"^(\d\d) (.+)$", t)
        if t.startswith("d100") or (k.startswith("h") and not rows and t == "Trinkets"):
            continue
        if k.startswith("h") and t == "100":  # the last row's number is set as a heading
            rows.append(["00", ""])
            continue
        if m:
            rows.append([m.group(1), m.group(2)])
        elif rows:
            rows[-1][1] = (rows[-1][1] + " " + t).strip()
        else:
            intro.append((k, t, ind, pg))
    # row 50's number is printed after its text, at the end of row 49's last line
    for i, (n, t) in enumerate(rows):
        if n == "49" and t.endswith(" 50"):
            a, b = t[:-3].split(" A whistle", 1)
            rows[i] = ["49", a]
            rows.insert(i + 1, ["50", "A whistle" + b])
            break
    return classtext.paragraphs(intro, HEADS) + [{"table": [["d100", "Trinket"]] + rows}]


# 8.2 is not finished: the text layer of DMG pp. 125-131 loses the first letters of many lines and the treasure tables need typing from the page
# images (docs/wiki-complete.md "Task 8 status"); these chapters only build with --chapter, they are not written to the Wiki yet.
PENDING = [c for c in CHAPTERS if c[0] in ("Between Adventures (DMG)", "Treasure (DMG)")]
CHAPTERS = [c for c in CHAPTERS if c not in PENDING]

BOOK_CODE = {"PHB": "PHB14", "XGE": "XGE", "TCE": "TCE", "DMG": "DMG"}


def build_chapter(chapter, pdfs, stop, pages, book="PHB"):
    lines = stream(pdfs, book)
    if stop:
        i = next((n for n, (k, t, ind, pg) in enumerate(lines) if k.startswith("h") and SQ(t) == SQ(stop)), None)
        if i is not None:
            lines = lines[:i]
    # where each page starts
    starts, pos = [], 0
    for pid, name, start, under in pages:
        # a heading by preference (a paragraph that happens to begin with the same words isn't the start)
        i = next((n for n in range(pos, len(lines)) if lines[n][0].startswith("h") and SQ(lines[n][1]).startswith(SQ(start))), None)
        if i is None:
            i = next((n for n in range(pos, len(lines)) if SQ(lines[n][1]).startswith(SQ(start))), None)
        if i is None:
            raise SystemExit(f"{chapter}: start not found: {start}")
        starts.append(i)
        pos = i + 1
    res = {}
    for n, (pid, name, start, under) in enumerate(pages):
        a = starts[n]
        b = starts[n + 1] if n + 1 < len(starts) else len(lines)
        body = lines[a:b]
        if body and body[0][0].startswith("h"):  # the heading is the page's name
            body = body[1:]
            while body and body[0][0] == "h2":
                body = body[1:]
        part = [(k, t, ind, pg) for k, t, ind, pg in body if not (book == "DMG" and k == "h2")]  # a DMG section title is not text
        if pid == "trinkets":
            parts = trinkets(part)
        else:
            parts = classtext.paragraphs(part, HEADS)
        left = []
        if book != "PHB":  # an OCR text layer: the second reading settles what it can (scripts/textcheck.py), the rest is listed
            pdfs_of_page = sorted({pg for k, t, ind, pg in part})
            parts, left, _ = classtext.settle(BOOK_CODE[book], pdfs_of_page, parts)
        res[pid] = {"left": left, "id": pid, "name": name, "chapter": chapter, "under": under, "book": BOOK_CODE[book], "page": printed(lines[a][3], book), "text": parts}
    return res


def apply_fixes(res):
    fx = json.loads(FIXES.read_text(encoding="utf-8")) if FIXES.exists() else {}
    moves = fx.pop("_moves", [])
    for pid, f in fx.items():
        if pid not in res:
            continue
        text = res[pid]["text"]
        if "keep" in f:  # only these index ranges of the extracted parts (the rest is item tables or item descriptions Items already has)
            text = [x for a, b in f["keep"] for x in text[a : b + 1]]
        for old, new in f.get("replace", []):
            joined = "\n".join(x if isinstance(x, str) else json.dumps(x, ensure_ascii=False) for x in text)
            if old not in joined:
                raise SystemExit(f"{pid}: fix not found: {old!r}")
            text = [json.loads(x) if x.startswith("{") else x for x in joined.replace(old, new).split("\n")]
        if "cut_from" in f:  # the section really ends at the paragraph starting with this text
            i = next(n for n, x in enumerate(text) if isinstance(x, str) and x.startswith(f["cut_from"]))
            text = text[:i]
        for d in f.get("drop", []):
            text = [x for x in text if not (isinstance(x, str) and x.startswith(d))]
        for d in f.get("drop_heads", []):
            text = [x for x in text if not (isinstance(x, dict) and x.get("head") == d)]
        for t in f.get("tables", []):  # {"after": paragraph start or head, "replace": n parts, "table": [[...]]}
            i = next(n for n, x in enumerate(text) if (isinstance(x, str) and x.startswith(t["after"])) or (isinstance(x, dict) and x.get("head") == t["after"]))
            text[i + 1 : i + 1 + t.get("drop", 0)] = [{"table": t["table"]}]
        res[pid]["text"] = text
        if "page" in f:
            res[pid]["page"] = f["page"]
    # parts the two-column reading put on the wrong page: {"from", "start", "end" (paragraph starts), "to", "at": "start" | "end"}
    for m in moves:
        if m["from"] not in res or m["to"] not in res:
            continue
        src = res[m["from"]]["text"]
        a = next(n for n, x in enumerate(src) if isinstance(x, str) and x.startswith(m["start"]))
        b = next(n for n, x in enumerate(src) if n >= a and isinstance(x, str) and x.startswith(m["end"]))
        chunk, res[m["from"]]["text"] = src[a : b + 1], src[:a] + src[b + 1 :]
        dst = res[m["to"]]["text"]
        res[m["to"]]["text"] = chunk + dst if m.get("at") == "start" else dst + chunk
    return res


# slips of the PDF's text layer (a stray space beside an "m"): checked against the book's text file and the page
GLOBAL = [("Arm or", "Armor"), ("arm or", "armor"), ("anim al", "animal"), ("anim provised", "an improvised"), ("com bat", "combat"),
          ("jum p", "jump"), ("form s-m ore", "forms-more"), ("w arlocks", "warlocks"), ("w eakness", "weakness"), ("w eapon", "weapon"),
          ("w heel", "wheel"), ("sm art", "smart"), ("m alfeasance", "malfeasance"), ("am assed", "amassed"), ("atypical meal", "a typical meal"), ("Repaira suit oiarmor", "Repair a suit of armor"), ("Findaweak pointinastonewall", "Find a weak point in a stone wall"), ("ofalcohol", "of alcohol"), ("puffofthick", "puff of thick"), ("piece ofcloth", "piece of cloth"), ("halfthe", "half the"), ("identify source", "Identify source"), ("Opponent's", "opponent's"), ("ceramic Object", "ceramic object"), ("Aichemicai", "Alchemical"), ("no effect on a \"is.", "no effect on a"), ("follow-3 ing", "following"), ("i Most effects", "Most effects"), ("'effects", "effects"), (", _ _ ARM US'NG TOHENS Dmennm 21:: Somme ", ""), ("Dmoanm 2.5: Cones Uswo Texans ", ""), ("next _ turn", "next turn"), ("one 1l", "one 11"), ("invalid target' appears", "invalid target appears"), ("‘", "'"), ("’", "'")]


def clean_all(x):
    if isinstance(x, str):
        for a, b in GLOBAL:
            x = x.replace(a, b)
        return x
    if isinstance(x, dict):
        return {k: clean_all(v) if isinstance(v, str) else [[clean_all(c) for c in r] for r in v] if k == "table" else [clean_all(l) for l in v] if k == "block" else v for k, v in x.items()}
    return x


def join_broken(parts):
    """A paragraph the two-column reading cut (the next part starts in lower case and the one before has no full stop at its end)."""
    out = []
    for x in parts:
        if isinstance(x, str) and out and isinstance(out[-1], str) and x[:1].islower() and not re.search(r"[.:!?)\"”]$", out[-1]):
            out[-1] += " " + x
        else:
            out.append(x)
    return out


def build_all(only=None):
    res = {}
    for entry in CHAPTERS + (PENDING if only else []):
        chapter, pdfs, stop, pages = entry[:4]
        if only and chapter != only:  # a quick look at one chapter (--chapter "Name"); the fix-ups below still run
            continue
        res.update(build_chapter(chapter, pdfs, stop, pages, entry[4] if len(entry) > 4 else "PHB"))
    if not only:
        res = __import__("rulebook_xge").xge_tool_tables(res)
        res = __import__("rulebook_xge").rebuild_from_md(res)
        res = __import__("rulebook_dmg").fix_dmg(res)
        res = __import__("rulebook_dmg_typed").add_typed(res)
    res = __import__("rulebook_dmg2").fix_dmg2(res)  # DMG pp. 267-268, typed from the page images
    res = apply_fixes(res)
    for p in res.values():
        p["text"] = join_broken([clean_all(x) for x in p["text"]]) if p["book"] != "PHB14" else [clean_all(x) for x in p["text"]]
    return res


def write(res):
    lst = [{k: v for k, v in {"id": p["id"], "name": p["name"], "chapter": p["chapter"], "book": p["book"], "page": p["page"], "under": p["under"]}.items() if v is not None} for p in res.values()]
    existing = json.loads((ROOT / "src/data/ruleBook.json").read_text(encoding="utf-8"))
    keep = [x for x in existing if x["id"] not in res]
    (ROOT / "src/data/ruleBook.json").write_text(json.dumps(keep + lst, ensure_ascii=False, indent=1), encoding="utf-8")
    dst = ROOT / "public/wiki-text-2014.json"
    texts = json.loads(dst.read_text(encoding="utf-8"))
    for p in res.values():
        texts[f"rule:bk-{p['id']}"] = {"book": p["book"], "page": p["page"], "text": p["text"]}
    dst.write_text(json.dumps(texts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(res), "pages written")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    res = build_all(sys.argv[sys.argv.index("--chapter") + 1] if "--chapter" in sys.argv else None)
    if "--chapter" in sys.argv:
        OUT = ROOT / "scripts/out/rulebook_part.json"
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    if "--write" in sys.argv:
        write(res)
    elif "--show" in sys.argv:
        pid = sys.argv[sys.argv.index("--show") + 1]
        for x in res[pid]["text"]:
            print(json.dumps(x, ensure_ascii=False)[:230])
    else:
        for p in res.values():
            print(f"{p['id']:20} p{p['page']} {len(p['text']):3} parts")
