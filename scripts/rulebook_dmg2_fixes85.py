"""Proofread fixes for the 8.5 pages (DMG pp. 9-98: A World of Your Own, Creating a Multiverse, Creating Adventures, Creating NPCs); operations: see rulebook_dmg2.py.
The text is the PDF text layer settled against the uploaded full-book text (dmg85_cache.py writes it as the second reading); the rest was read page by page
(scripts/dmg85_show.py) and typed tables were checked on the page images."""
import re

IDS = ['dmg-villainous-class-options', 'dmg-death-domain', 'dmg-oathbreaker', 'dmg-villains', 'dmg-contacts', 'dmg-hirelings', 'dmg-extras', 'dmg-npc-statistics', 'dmg-npc-party-members', 'dmg-creating-npcs', 'dmg-detailed-npcs', 'dmg-random-encounter-tables', 'dmg-random-encounters', 'dmg-checking-random-encounters', 'dmg-multipart-encounters', 'dmg-encounters-on-a-budget', 'dmg-adventuring-day', 'dmg-modifying-encounters', 'dmg-fun-encounters', 'dmg-moral-quandaries', 'dmg-twists', 'dmg-side-quests', 'dmg-creating-encounters', 'dmg-combat-encounters', 'dmg-mysteries', 'dmg-intrigue', 'dmg-framing-events', 'dmg-location-based', 'dmg-event-based', 'dmg-creating-adventures', 'dmg-elements-of-an-adventure', 'dmg-mechanus', 'dmg-arcadia', 'dmg-other-planes', 'dmg-material-plane', 'dmg-the-abyss', 'dmg-carceri', 'dmg-hades', 'dmg-gehenna', 'dmg-nine-hells', 'dmg-elysium', 'dmg-beastlands', 'dmg-arborea', 'dmg-ysgard', 'dmg-limbo', 'dmg-plane-of-fire', 'dmg-plane-of-water', 'dmg-outer-planes', 'dmg-inner-planes', 'dmg-plane-of-air', 'dmg-plane-of-earth', 'dmg-astral-plane', 'dmg-ethereal-plane', 'dmg-feywild', 'dmg-shadowfell', 'dmg-creating-a-multiverse', 'dmg-planar-travel', 'dmg-big-picture', 'dmg-gods-of-your-world', 'dmg-other-religious-systems', 'dmg-mapping-your-campaign', 'dmg-world-settlements', 'dmg-world-government', 'dmg-commerce', 'dmg-languages', 'dmg-factions', 'dmg-faction-renown', 'dmg-magic-in-your-world', 'dmg-creating-a-campaign', 'dmg-campaign-events', 'dmg-world-shaking-events', 'dmg-tracking-time', 'dmg-ending-a-campaign', 'dmg-calendar-of-harptos', 'dmg-play-style', 'dmg-tiers-of-play', 'dmg-higher-level-start', 'dmg-flavors-of-fantasy', 'dmg-wuxia', 'dmg-creating-a-multiverse', 'dmg-planar-travel', 'dmg-astral-plane', 'dmg-ethereal-plane', 'dmg-feywild', 'dmg-shadowfell', 'dmg-inner-planes', 'dmg-plane-of-air', 'dmg-plane-of-earth', 'dmg-plane-of-fire', 'dmg-plane-of-water', 'dmg-outer-planes', 'dmg-mount-celestia', 'dmg-bytopia', 'dmg-elysium', 'dmg-beastlands', 'dmg-arborea', 'dmg-ysgard', 'dmg-limbo', 'dmg-pandemonium', 'dmg-the-abyss', 'dmg-carceri', 'dmg-hades', 'dmg-gehenna', 'dmg-nine-hells', 'dmg-acheron', 'dmg-mechanus', 'dmg-arcadia', 'dmg-other-planes', 'dmg-material-plane', 'dmg-creating-adventures', 'dmg-elements-of-an-adventure', 'dmg-published-adventures', 'dmg-adventure-structure', 'dmg-adventure-types', 'dmg-location-based', 'dmg-event-based', 'dmg-mysteries', 'dmg-intrigue', 'dmg-framing-events', 'dmg-complications', 'dmg-moral-quandaries', 'dmg-twists', 'dmg-side-quests', 'dmg-creating-encounters', 'dmg-combat-encounters', 'dmg-multipart-encounters', 'dmg-encounters-on-a-budget', 'dmg-adventuring-day', 'dmg-modifying-encounters', 'dmg-fun-encounters', 'dmg-random-encounters', 'dmg-checking-random-encounters', 'dmg-random-encounter-tables', 'dmg-creating-npcs', 'dmg-detailed-npcs', 'dmg-npc-statistics', 'dmg-npc-party-members', 'dmg-contacts', 'dmg-hirelings', 'dmg-extras', 'dmg-villains', 'dmg-villainous-class-options', 'dmg-death-domain', 'dmg-oathbreaker']

OPS = {}
SENT = re.compile(r"[.!?:)”\"]$")


def mv(start, after, n=1):
    """("func", mv(start, after, n)): the part starting with / titled `start` (and the n-1 parts after it) go after the part starting with `after`."""

    def run(text):
        def at(s):
            i = next((i for i, x in enumerate(text) if (isinstance(x, str) and x.startswith(s)) or (isinstance(x, dict) and x.get("head") == s)), None)
            if i is None:
                raise SystemExit(f"mv: not found {s!r}")
            return i

        i = at(start)
        chunk = text[i : i + n]
        del text[i : i + n]
        j = at(after)
        text[j + 1 : j + 1] = chunk
        return text

    return ("func", run)


def runon(*starts):
    """("func", ...): each paragraph starting with one of these continues the part above (a column or page break in the middle of a sentence)."""

    def run(text):
        for s in starts:
            i = next((n for n, x in enumerate(text) if isinstance(x, str) and x.startswith(s)), None)
            if i is None:
                raise SystemExit(f"runon: not found {s!r}")
            text[i - 1] = text[i - 1] + " " + text[i]
            del text[i]
        return text

    return ("func", run)


def colons(text):
    """A paragraph ending in ':' or without a full stop, followed by one in lower case: one sentence."""
    out = []
    for x in text:
        if out and isinstance(x, str) and isinstance(out[-1], str) and re.match(r"^[a-z]", x):
            out[-1] = out[-1] + " " + x
        else:
            out.append(x)
    return out


COLONS = ("func", colons)

def chunk(start, end, after=None):
    """("func", ...): the parts from the one starting with / titled `start` to the one starting with `end` (both included) go after the part `after` (the end of the page when None):
    a box the columns put in the middle of the text."""

    def run(text):
        def at(s, frm=0):
            i = next((i for i, x in enumerate(text) if i >= frm and ((isinstance(x, str) and x.startswith(s)) or (isinstance(x, dict) and x.get("head") == s))), None)
            if i is None:
                raise SystemExit(f"chunk: not found {s!r}")
            return i

        a = at(start)
        b = at(end, a)
        part = text[a : b + 1]
        del text[a : b + 1]
        if after is None:
            text.extend(part)
        else:
            j = at(after)
            text[j + 1 : j + 1] = part
        return text

    return ("func", run)


def fixhead(old, new):
    """("func", ...): a heading the scan garbled."""

    def run(text):
        n = 0
        for x in text:
            if isinstance(x, dict) and x.get("head") == old:
                x["head"] = new
                n += 1
        if not n:
            raise SystemExit(f"fixhead: not found {old!r}")
        return text

    return ("func", run)


def headfix(text):
    """Headings printed 'Optional Rule : X' lose the space before the colon."""
    for x in text:
        if isinstance(x, dict) and "head" in x:
            x["head"] = re.sub(r"\bNpc\b", "NPC", re.sub(r"\s+:", ":", x["head"]))
    return text


HEADFIX = ("func", headfix)


def tfix(k, fn):
    """("func", ...): rows of the k-th table of the page (fn(rows) -> rows)."""

    def run(text):
        n = -1
        for x in text:
            if isinstance(x, dict) and "table" in x:
                n += 1
                if n == k:
                    x["table"] = fn(x["table"])
                    return text
        raise SystemExit(f"tfix: no table {k}")

    return ("func", run)


def tsub(*pairs):
    """("func", ...): text slips inside table cells."""

    def run(text):
        for x in text:
            if isinstance(x, dict) and "table" in x:
                x["table"] = [[reduce_pairs(c, pairs) for c in r] for r in x["table"]]
        return text

    return ("func", run)


def reduce_pairs(c, pairs):
    for a, b in pairs:
        c = c.replace(a, b)
    return c


def lead1(head, first="1"):
    """The first row ran into the header ("d20", "Goal Locate a ..."): split it."""

    def fn(rows):
        h, r = rows[0], rows[1:]
        a, b = h[1].split(" ", 1)
        return [[h[0], a], [first, b]] + r

    return fn


def lost_head(head, joined=2):
    """The header never came through: the first `joined` rows (with a blank number) are the first row of the table."""

    def fn(rows):
        text = " ".join(r[1] for r in rows[:joined])
        return [list(head), [head[0] and "1", text]] + rows[joined:]

    return fn


def prepend(*parts):
    """("func", ...): text that sits at the end of the page before in the scan."""

    def run(text):
        return list(parts) + text

    return ("func", run)


def tsplit(k, tables):
    """("func", ...): the k-th table is really several tables (given in full)."""

    def run(text):
        n = -1
        for i, x in enumerate(text):
            if isinstance(x, dict) and "table" in x:
                n += 1
                if n == k:
                    text[i : i + 1] = [{"table": t} for t in tables]
                    return text
        raise SystemExit(f"tsplit: no table {k}")

    return ("func", run)


DASHES = """distant-perhaps nonexistent-and gods-deities energy-the good-beneficial holy-while live-bustling farmland-help settlement-a adventurers-is from-you time-a
adventure-including extras-can another-if individual-a farmer-can region-who worldwide-except bars-ingots members-not Enclave-a order-might renown-or circles-which
ideas-not players-the Change-especially actions-keeps flood-disasters ruins-buried assault-something leaders-in revolution-was world-or chosen-that discovery-or
rediscovery-can prophecy-or fulfilled-according world-so adventures-or ones-and within-the determination-true combat-disintegrate example-but power-or sun-across
travel-though muted-the altered-for citadel-a openness-the front-a desert-remnants portals-either Planes-if landscapes-bits streams-drift handmaidens-yochlol
tried-and failed-to Spire-a and-most all-the Immortals-former railroaded-set climax-the mystery-including suspects-is suspects-a choice-but rest-whatever
average-great example-and flaw-some character-or lair-an group-adjust phylactery-a soul-that death-either plane-causes Water-form
Greenwood-where Strength-powerful Dexterity-lithe Constitution-hardy Intelligence-studious Wisdom-perceptive Charisma-persuasive Strength-feeble Dexterity-clumsy
Constitution-sickly Intelligence-dim Wisdom-oblivious Charisma-dull""".split()


def dashfix(text):
    """The scan prints a dash as a hyphen between two words: these are the places (the hyphenated words that really are words stay)."""

    def one(t):
        for w in DASHES:
            if w in t:
                t = t.replace(w, w.replace("-", "—", 1))
        return t

    out = []
    for x in text:
        if isinstance(x, str):
            out.append(one(x))
        elif "table" in x:
            out.append({"table": [[one(c) for c in r] for r in x["table"]]})
        elif "head" in x or "note" in x:
            out.append({k: one(v) for k, v in x.items()})
        else:
            out.append(x)
    return out


DASHFIX = ("func", dashfix)


# ---- chapter 1: A World of Your Own (pp. 9-41)
OPS["dmg-big-picture"] = [
    ("splithead", "CoRE AssuMPTIONS ______ _", "Core Assumptions"),
    ("splithead", "IT's YouR WoRLD _______ _", "It's Your World"),
    ("sub", "Ia ndscape", "landscape"), ("sub", "religion sled by", "religions led by"), ("sub", "Uncommo\"n.", "Uncommon."),
    runon("What if the gods regularly walk the earth"),
]
OPS["dmg-gods-of-your-world"] = [
    ("sub", "Gons OF YouR WoRLD ", ""),
    ("sub", "crea~e", "create"), ("sub", "Erath is,", "Erathis,"), ("sub", "loun,", "Ioun,"), ("sub", "Eight· pointed", "Eight-pointed"), ("sub", "Pel or,", "Pelor,"),
    mv("Dawn War Deities", "The pantheon of the Dawn War", 2),
    runon("calls clerics and paladins"),
    ("sub", "Norse pantheon's He!", "Norse pantheon's Hel"),
    runon("and Greyhawk's Weejas"),
    ("sub", "Ioun, Melora, and Torog:", "Ioun, Melora, and Torog."),
]
OPS["dmg-other-religious-systems"] = [
    ("sub", "anjmistic", "animistic"), ("sub", "rna ter", "matter"), ("sub", "ore will worship", "orc will worship"),
    COLONS,
    mv("The cult's ritual of initiation", "The foundation myth of a mystery cult"),
    ("sub", "deitiesgods", "deities—gods"), ("sub", "magical ·, power", "magical power"), ("sub", "' impersonal", "impersonal"),
    ("sub", "some philosophies..", "some philosophies."), ("sub", "An animistic religion very tolerant", "An animistic religion is very tolerant"),
    ("drop", "!3"),
]
OPS["dmg-mapping-your-campaign"] = [
    ("sub", "MAPPING YouR CAMPAIGN ", ""),
    runon("later in this chapter)"),
    ("splitre", "For the most detailed areas", r" • (?=The ground cover)"),
]
OPS["dmg-world-settlements"] = [
    ("sub", "a-nd sound", "and sound"),
    ("bul", "What purpose does it serve"), ("bul", "How big is it"), ("bul", "What does it look"), ("bul", "Who governs it"), ("bul", "What are its defenses"),
    ("bul", "Why should the characters care"),
    ("join", "Otherwise, the village relies"), ("splitre", "Population: Up to about 1,000", r" (?=Government:)"),
    ("sub", "an· inn", "an inn"),
    ("sub", "_ lost settlements", "Most settlements"), ("sub", "upply trade", "supply trade"), ("sub", "\·illage", "village"),
    ("splithead", "TowN Population", "Town"),
    ("sub", "harde·r", "harder"),
    ("join", "!.he import of raw"), ("sub", "commerce: !.he import", "commerce: the import"), ("sub", "·illages", "villages"),
    ("splitre", "Population: Up to about 25,000", r" (?=Government:)"),
    ("join", "The overpowering stench"),
]
OPS["dmg-world-government"] = [
    ("sub", "ore marauders", "orc marauders"), ("drop", "Forms of Government", 1),
    runon("the common good of all member states"), ("join", "In other respects this resembles"),
    ("sub", "sorcererkings", "sorcerer-kings"), ("sub", "Draw cities", "Drow cities"), ("sub", "olamnia", "Solamnia"),
    ("sub", "_.\group", "A group"), ("sub", "representati\"on", "representation"), ("sub", "a,·vicious", "a vicious"), ("sub", "welldeveloped", "well-developed"),
    ("head", "SAMPLE HIERARCHY", "Sample Hierarchy of Noble Titles"),
    ("settable", 1, [["Rank", "Title"], ["1st", "Emperor/Empress"], ["2nd", "King/Queen"], ["3rd", "Duke/Duchess"], ["4th", "Prince/Princess"], ["5th", "Marquess/Marquise"],
                     ["6th", "Earl or Count/Countess"], ["7th", "Viscount/Viscountess"], ["8th", "Baron/Baroness"], ["9th", "Baronet"], ["10th", "Knight"]]),
]
OPS["dmg-commerce"] = [
    ("splithead", "ExAMPLE: THE FoRGOTTEN REALMS", "Example: The Forgotten Realms"),
    ("sub", "Faerfin", "Faerûn"), ("sub", "InS embia", "In Sembia"),
    ("sub", "particularly famous:", "particularly famous: thalvers (coppers), bedoars (silvers), thammarchs (electrum), shilmaers (golds), and ruendils (platinum)."),
    ("bul", "A 5-pound silver bar"), ("bul", "A 5-pound gold bar"),
    ("splithead", "CREATING YouR OwN", "Creating Your Own"),
    ("sub", "bed oars", "bedoars"), ("sub", "crescentshaped", "crescent-shaped"), ("sub", "spindleshaped", "spindle-shaped"),
    ("sub", "combined a darker", "combined with a darker"),
]
OPS["dmg-languages"] = []
OPS["dmg-factions"] = [
    ("sub", "for.ces", "forces"), ("sub", "the Lives of", "the lives of"), ("sub", "connected m your world", "connected to your world"), ("sub", "Yillainous", "Villainous"),
    ("sub", "FaerCln", "Faerûn"), ("sub", "political figur~", "political figure"),
    ("splithead", "SAMPLE FACTION: THE HARPERS", "Sample Faction: The Harpers"),
    chunk("Sample Faction: The Harpers", "Typical Quests."),
    runon("give you a good sense"),
    ("bul", "One can never have too much"), ("bul", "No one should be powerless"),
]
OPS["dmg-faction-renown"] = [
    ("sub", "\Vith a few", "With a few"), ("sub", "pecific divine", "specific divine"), ("sub", "as pel! accompanied", "a spell accompanied"), ("sub", "building;elationships", "building relationships"),
    ("sub", "Creating _ -onplayer", "Creating Nonplayer"), ("sub", "lOth level", "10th level"),
    ("settable", 0, [["Renown", "Harpers", "Order of the Gauntlet", "Emerald Enclave", "Lords' Alliance", "Zhentarim"], ["1", "Watcher", "Chevall", "Springwarden", "Cloak", "Fang"],
                     ["3", "Harpshadow", "Marcheon", "Summerstrider", "Redknife", "Wolf"], ["10", "Brightcandle", "Whitehawk", "Autumnreaver", "Stingblade", "Viper"],
                     ["25", "Wise Owl", "Vindicator", "Winterstalker", "Warduke", "Ardragon"], ["50", "High Harper", "Righteous Hand", "Master of the Wild", "Lioncrown", "Dread Lord"]]),
]
OPS["dmg-magic-in-your-world"] = [
    ("sub", "MAGIC IN YouR WoRLD ", ""), ("sub", "th.ey live", "they live"), ("sub", "highlevel", "high-level"), ("sub", "Motto. \"join us", "Motto. \"Join us"), ("sub", "Faerun", "Faerûn"),
    ("sub", "worldbardic colleges and druid circles-which", "world\u2014bardic colleges and druid circles\u2014which"),
    ("head", "SAMPLE FACTION: THE ZHENTARIM", "Sample Faction: The Zhentarim"),
    chunk("Sample Faction: The Zhentarim", "Typical Quests."),
    runon("anyone who can afford them"), runon("might be so rare that a player character"),
    ("bul", "Everything and everyone has a price"),
    ("sub", "questions -when", "questions when"),
    ("bul", "Is some magic common"), ("bul", "How unusual are members"), ("bul", "How rare are magic items"), ("bul", "How do authorities regulate"),
]
OPS["dmg-creating-a-campaign"] = [
    ("splithead", "START SMALL", "Start Small"),
    ("sub", "\\\"hen you first start building your campaign, starts mall.", "When you first start building your campaign, start small."), ("sub", "giants piders", "giant spiders"),
    ("sub", "ee the \"Settlements\" section earlier in this chapter;\"for guidance", "See the \"Settlements\" section earlier in this chapter for guidance"),
    ("sub", "small ·town", "small town"), ("sub", "rban adventuring", "urban adventuring"),
    ("sub", "- ee \"Mapping the Campaign\" earlier in this chapter:or guidance.", "See \"Mapping the Campaign\" earlier in this chapter for guidance."),
    ("sub", "(1 hex= mile)", "(1 hex = 1 mile)"), ("sub", "Fill nthe area", "Fill in the area"), ("sub", "travel-about 25 to 30:niles-of", "travel\u2014about 25 to 30 miles\u2014of"),
    ("sub", "two to:our dungeons", "two to four dungeons"),
    ("sub", ". -ill area that size", "An area that size"),
    ("sub", "ingle dungeon makes a good first adventure 'or most campaigns. See chapter 3, \"Creating _ dventures,\"", "A single dungeon makes a good first adventure for most campaigns. See chapter 3, \"Creating Adventures,\""),
    ("sub", "starting.ocation", "starting location"), ("sub", "a ci _-that attracted", "a city that attracted"),
    ("splithead", "SET THE STAGE", "Set the Stage"),
    ("bul", "Any restrictions or new options"), ("bul", "Any information in the backstory"),
    ("bul", "Are you a native"), ("bul", "Why did you come"), ("bul", "Are you tied to any"),
]
OPS["dmg-campaign-events"] = [
    ("splithead", "PuTTING EvENTS IN MoTION --------", "Putting Events in Motion"),
    ("splithead", "WHEN NoT To SHAKE IT UP -----", "When Not to Shake It Up"),
    runon("or action for its own sake"),
]
DEV10 = ["d10", "Event"]
OPS["dmg-world-shaking-events"] = [
    ("settable", 0, [["d10", "Event"], ["1", "Rise of a leader or an era"], ["2", "Fall of a leader or an era"], ["3", "Cataclysmic disaster"], ["4", "Assault or invasion"],
                     ["5", "Rebellion, revolution, overthrow"], ["6", "Extinction or depletion"], ["7", "New organization"], ["8", "Discovery, expansion, invention"],
                     ["9", "Prediction, omen, prophecy"], ["10", "Myth and legend"]]),
    ("sub", "1-2. Rise of Fall of a Leader of an Era", "1\u20132. Rise or Fall of a Leader or an Era"),
    ("settable", 1, [["d6", "Leader Type"], ["1", "Political"], ["2", "Religious"], ["3", "Military"], ["4", "Crime/underworld"], ["5", "Art/culture"], ["6", "Philosophy/learning/magic"]]),
    ("sub", "?..7 might", "might"), runon("might be a local sage"),
    ("sub", "FaJJ of a Leader", "Fall of a Leader"),
    runon("This might be a military defeat"), runon("Conversely, what is this leader's greatest virtue"),
    ("bul", "State the general mood"), ("bul", "Name one person or group that tries"), ("bul", "Name one person or group that plotted"), ("bul", "Name three things for which"),
    ("settable", 2, [["d10", "Cataclysmic Disaster"], ["1", "Earthquake"], ["2", "Famine/drought"], ["3", "Fire"], ["4", "Flood"], ["5", "Plague/disease"],
                     ["6", "Rain of fire (meteoric impact)"], ["7", "Storm (hurricane, tornado, tsunami)"], ["8", "Volcanic eruption"], ["9", "Magic gone awry or a planar warp"], ["10", "Divine judgment"]]),
    ("sub", "ho were the lucky (or unlucky) ones", "Who were the lucky (or unlucky) ones"), runon("Who were the lucky"),
    ("repl", "~. ASSAULT OR INVASION", [{"head": "4. Assault or Invasion"},
        "One of the most common world-shaking events, an invasion occurs when one group forcibly takes over another, usually by military strength, but also by infiltration and occupation."]),
    ("sub", "the acking force", "the attacking force"), ("sub", "occupation r taking", "occupation or taking"), ("sub", "change e characters'", "change the characters'"), ("sub", "in vasion", "invasion"),
    ("sub", "the.nitial attack", "the initial attack"), ("sub", "attacked r invaded", "attacked or invaded"), ("sub", "your ampaign", "your campaign"), ("sub", "a..known enemy", "a known enemy"),
    ("sub", "-elect a threat that already poses a danger to the area _·you've", "Select a threat that already poses a danger to the area you've"),
    ("repl", "INVADING FoRCEs", [{"head": "Invading Forces"}, {"table": [["d8", "Invading Force"], ["1", "A criminal enterprise"], ["2", "Monsters or a unique monster"], ["3", "A planar threat"],
        ["4", "A past adversary reawakened, reborn, or resurgent"], ["5", "A splinter faction"], ["6", "A savage tribe"], ["7", "A secret society"], ["8", "A traitorous ally"]]}]),
    ("bul", "Name one element of the invasion"), ("bul", "Something happened to the first defenders"), runon("What was it?"), runon("Why did they do it?"),
    ("bul", "Name three things the rebels"), ("bul", "State the cost exacted"),
    ("sub", "Extinction of Depletion", "Extinction or Depletion"),
    ("table", "Extinction or Depletion", 7, [["d8", "Lost Resource"], ["1", "A kind of animal (insect, bird, fish, livestock)"], ["2", "Habitable land"],
        ["3", "Magic or magic-users (all magic, or specific kinds or schools of magic)"], ["4", "A mineral resource (gems, metals, ores)"], ["5", "A type of monster (unicorn, manticore, dragon)"],
        ["6", "A people (family line, clan, culture, race)"], ["7", "A kind of plant (crop, tree, herb, forest)"], ["8", "A waterway (river, lake, ocean)"]]),
    ("bul", "Name a territory, race"), ("bul", "How do they attempt"), ("bul", "Who or what is to blame"), ("bul", "Describe an immediate consequence"), ("bul", "Forecast one way"),
    ("table", "New Organizations", 2, [["d10", "New Organization"], ["1", "Crime syndicate/bandit confederacy"], ["2", "Guild (masons, apothecaries, goldsmiths)"], ["3", "Magical circle/society"],
        ["4", "Military/knightly order"], ["5", "New family dynasty/tribe/clan"], ["6", "Philosophy/discipline dedicated to a principle or ideal"], ["7", "Realm (village, town, duchy, kingdom)"],
        ["8", "Religion/sect/denomination"], ["9", "School/university"], ["10", "Secret society/cult/cabal"]]),
    ("bul", "The new order supplants"), ("bul", "The new order appeals"), ("bul", "The leader of this new order"), ("bul", "A rival group opposes"),
    ("table", "Discoveries", 6, [["d10", "Discovery"], ["1", "Ancient ruin/lost city of a legendary race"], ["2", "Animal/monster/magical mutation"], ["3", "Invention/technology/magic (helpful, destructive)"],
        ["4", "New (or forgotten) god or planar entity"], ["5", "New (or rediscovered) artifact or religious relic"], ["6", "New land (island, continent, lost world, demiplane)"],
        ["7", "Otherworldly object (planar portal, alien spacecraft)"], ["8", "People (race, tribe, lost civilization, colony)"], ["9", "Plant (miracle herb, fungal parasite, sentient plant)"],
        ["10", "Resource or wealth (gold, gems, mithral)"]]),
    ("bul", "This discovery benefits"), ("bul", "This discovery directly harms"), ("bul", "Name two or three individuals"),
    ("sub", "9. Prediction' Omen' Prophecy", "9. Prediction, Omen, Prophecy"), ("sub", "fl~sh", "flesh"),
    ("bul", "Create a prophecy"), ("bul", "Write a list of three"), ("bul", "Describe the person or creature"), runon("What is the first step each takes"), ("bul", "One part of the prophecy is wrong"),
]
OPS["dmg-tracking-time"] = [
    runon("sidebar for an example"), ("sub", "common folk -elebrate", "common folk celebrate"), ("sub", "observed by he faithful", "observed by the faithful"),
    ("sub", "all;>rovide", "all provide"), ("sub", "C Ivic Observances", "Civic Observances"),
    ("splithead", "fANTASTIC EVENTS", "Fantastic Events"), ("sub", "-ince your setting", "Since your setting"), ("sub", "mundane::nedieval", "mundane medieval"),
    ("sub", "every _·ear", "every year"), ("sub", "a ong-forgotten", "a long-forgotten"), ("sub", "and:ou can drop", "and you can drop"),
    ("join", "Your calendar can tell you"),
]
OPS["dmg-ending-a-campaign"] = [
    ("sub", ".\\'rap up the campaign whenever", "Wrap up the campaign whenever"), ("join", "Wrap up the campaign whenever"),
    ("sub", ":Make sure", "Make sure"), ("sub", "in as atisfying way", "in a satisfying way"),
    ("sub", "deally, some", "Ideally, some"), ("sub", "be:ulfilled", "be fulfilled"), ("sub", "Give haracters", "Give characters"),
    ("sub", "f you intend to run", "If you intend to run"), ("sub", "how me world", "how the world"),
    ("sub", "nthe end, though", "In the end, though"), ("sub", "story ·ith new", "story with new"), ("sub", "the -potlight", "the spotlight"),
]
OPS["dmg-calendar-of-harptos"] = [
    ("settable", 0, [["Month", "Name", "Common Name"], ["1", "Hammer", "Deepwinter"], ["", "Annual holiday: Midwinter", ""], ["", "Quadrennial holiday: Shieldmeet", ""],
        ["2", "Alturiak", "The Claw of Winter"], ["3", "Ches", "The Claw of the Sunsets"], ["4", "Tarsakh", "The Claw of the Storms"], ["", "Annual holiday: Greengrass", ""],
        ["5", "Mirtul", "The Melting"], ["6", "Kythorn", "The Time of Flowers"], ["7", "Flamerule", "Summertide"], ["", "Annual holiday: Midsummer", ""], ["8", "Eleasias", "Highsun"],
        ["9", "Eleint", "The Fading"], ["", "Annual holiday: Highharvesttide", ""], ["10", "Marpenoth", "Leaffall"], ["11", "Uktar", "The Rotting"], ["", "Annual holiday: The Feast of the Moon", ""],
        ["12", "Nightal", "The Drawing Down"]]),
]
OPS["dmg-play-style"] = [
    runon("and creating the key events"),
    ("join", "corridors for secret doors."), ("sub", "searching dungeon,.", "searching dungeon"),
    ("splithead", "lMMERSIVE STORYTELLING", "Immersive Storytelling"),
    ("splitmark", "Waterdeep is threatened", "Much of a campaign involves", "A World to Explore"),
    chunk("A World to Explore", "Other times exploration is the focus", "Since combat isn't the focus"),
    ("sub", "the adventurers traveling from place to place", "Much of a campaign involves the adventurers traveling from place to place"),
    runon("only after both the characters"),
    ("bul", "Do you want to maintain a serious tone"), ("bul", "Do you like to plan thoroughly"), ("bul", "Are you comfortable with moral ambiguity"),
    ("sub", "Continuing of Episodic", "Continuing or Episodic"),
    ("bul", "A campaign about confronting"), ("bul", "A campaign revolving"), ("bul", "A campaign featuring"), ("bul", "A campaign exploring"),
    runon("you can craft a broad range"),
    ("sub", "dungeon crawlespecially", "dungeon crawl\u2014especially"),
]
OPS["dmg-tiers-of-play"] = [
    ("splithead", "LEVELS 1-4: LOCAL HEROES", "Levels 1\u20134: Local Heroes"), ("splithead", "LEVELS 5-10: HEROES OF THE REALM", "Levels 5\u201310: Heroes of the Realm"),
    ("head", "LEVELS 11-16: MASTERS OF THE", "Levels 11\u201316: Masters of the Realm", 1),
    ("sub", "Levels 17-20", "Levels 17\u201320"), ("sub", "1stand 2nd-level", "1st- and 2nd-level"), ("sub", "behind-thescenes", "behind-the-scenes"),
]
OPS["dmg-higher-level-start"] = [
    ("settable", 0, [["Character Level", "Low Magic Campaign", "Standard Campaign", "High Magic Campaign"],
        ["1st\u20134th", "Normal starting equipment", "Normal starting equipment", "Normal starting equipment"],
        ["5th\u201310th", "500 gp plus 1d10 \u00d7 25 gp, normal starting equipment", "500 gp plus 1d10 \u00d7 25 gp, normal starting equipment", "500 gp plus 1d10 \u00d7 25 gp, one uncommon magic item, normal starting equipment"],
        ["11th\u201316th", "5,000 gp plus 1d10 \u00d7 250 gp, one uncommon magic item, normal starting equipment", "5,000 gp plus 1d10 \u00d7 250 gp, two uncommon magic items, normal starting equipment", "5,000 gp plus 1d10 \u00d7 250 gp, three uncommon magic items, one rare item, normal starting equipment"],
        ["17th\u201320th", "20,000 gp plus 1d10 \u00d7 250 gp, two uncommon magic items, normal starting equipment", "20,000 gp plus 1d10 \u00d7 250 gp, two uncommon magic items, one rare item, normal starting equipment", "20,000 gp plus 1d10 \u00d7 250 gp, three uncommon magic items, two rare items, one very rare item, normal starting equipment"]]),
    ("headbefore", 0, "Starting Equipment"), ("drop", "Chapter 1 I a World of Your Own"),
]
OPS["dmg-flavors-of-fantasy"] = [
    runon("a multitude of humanoid races"), runon("are mysteries set in the Forgotten Realms"), ("sub", "have a impact", "have an impact"),
    ("splithead", "SwoRD AND SoRCERY", "Sword and Sorcery"),
    ("repl", "A sword-and-sorcery campaign emulates", ["A sword-and-sorcery campaign emulates some of the classic works of fantasy fiction, a tradition that goes back to the roots of the game. Here you'll find a dark, gritty world of evil sorcerers and decadent cities, where the protagonists are motivated more by greed and self-interest than by altruistic virtue. Fighter, rogue, and barbarian characters tend to be far more common than wizards, clerics, or paladins. In such a pulp fantasy setting, those who wield magic often symbolize the decadence and corruption of civilization, and wizards are the classic villains of these settings. Magic items are therefore rare and often dangerous."]),
    ("repl", "Certain DUNGEONS & DRAGONS novels follow", ["Certain DUNGEONS & DRAGONS novels follow in the footsteps of classic sword-and-sorcery novels. The world of Athas (as featured in numerous Dark Sun novels and game products), with its heroic gladiators and tyrannical sorcerer-kings, belongs squarely in this genre."]),
    ("sub", "Ipic Fantasy", "Epic Fantasy"),
    ("repl", "-.devout paladin", ["A devout paladin in gleaming plate armor braces her lance as she charges a dragon. Bidding farewell to his dear love, a noble wizard sets forth on a quest to close the gate to the Nine Hells that has opened in the remote wilderness. A close-knit band of loyal friends strives to overcome the forces of a tyrannical overlord."]),
    ("repl", "An epic-fantasy campaign emphasizes", ["An epic-fantasy campaign emphasizes the conflict between good and evil as a prominent element of the game, with the adventurers more or less squarely on the side of good. These characters are heroes in the best sense, driven by a higher purpose than selfish gain or ambition, and facing incredible dangers without blinking. Characters might struggle with moral quandaries, fighting the evil tendencies within themselves as well as the evil that threatens the world. And the stories of these campaigns often include an element of romance: tragic affairs between star-crossed lovers, passion that transcends even death, and chaste adoration between devout knights and the monarchs and nobles they serve."]),
    ("drop", ";agic affairs between"),
    ("repl", "The novels of the Dragon lance saga", ["The novels of the Dragonlance saga exemplify the tradition of epic fantasy in D&D."]),
    ("repl", "_ fYTHIC FANTASY", [{"head": "Mythic Fantasy"}, "While an angry god tries time and again to destroy him, a clever rogue makes the long journey home from war."]),
    ("repl", "3.-aving the terrifying", ["Braving the terrifying guardians of the underworld, a noble warrior ventures into the darkness to retrieve the soul of her lost love. Calling on their divine parentage, a group of demigods undertake twelve labors to win the gods' blessings for other mortals."]),
    ("repl", "A mythic-fantasy campaign draws", ["A mythic-fantasy campaign draws on the themes and stories of ancient myth and legend, from Gilgamesh to C\u00fa Chulainn. Adventurers attempt mighty feats of legend, aided or hindered by the gods or their agents\u2014and they might have divine blood themselves. The monsters and villains they face probably have a similar origin. The minotaur in the dungeon isn't just another bull-headed humanoid, but the Minotaur\u2014misbegotten offspring of a philandering god. Adventures might lead the heroes through a series of trials to the realms of the gods in search of a gift or favor."]),
    ("repl", "uch a campaign can draw", ["Such a campaign can draw on the myths and legends of any culture, not just the familiar Greek tales."]),
    ("splithead", "DARK FANTASY", "Dark Fantasy"), ("splithead", "INTRIGUE", "Intrigue"), ("sub", "s_uccession", "succession"),
    ("splithead", "MYSTERY", "Mystery"), ("splithead", "SWASHBUCKLING", "Swashbuckling"), ("splithead", "WAR", "War"),
    ("repl", "\u00b7arfare in a fantasy world", ["Warfare in a fantasy world is rife with opportunities for adventure. A war campaign isn't generally concerned with the specifics of troop movements, but instead focuses on the heroes whose actions turn the tide of battle. The characters carry out specific missions: capture a magical standard that empowers undead armies, gather reinforcements to break a siege, or cut through the enemy's flank to reach a demonic commander. In other situations, the party supports a larger army by holding a strategic location until reinforcements arrive, killing enemy scouts before they can report, or cutting off supply lines. Information gathering and diplomatic missions can supplement the combat-oriented adventures."]),
    ("drop", "_ \u00b7ure a magical standard"),
    ("repl", "- e War of the Lance", ["The War of the Lance in the Dragonlance Chronicles novels and the War of the Spider Queen in the novel series of the same name are prominent examples of wars in D&D novels."]),
]
OPS["dmg-wuxia"] = [
    ("repl", "-~n a sensei", ["When a sensei disappears mysteriously, her young students must take her place and hunt down the oni terrorizing their village. Accomplished heroes, masters of their respective martial arts, return home to free their village from an evil hobgoblin warlord. The rakshasa master of a nearby monastery performs rituals to raise troubled ghosts from their rest."]),
    ("repl", "-.campaign that draws", ["A campaign that draws on elements of Asian martial-arts movies is a perfect match for D&D. Players can define the appearance of their characters and gear however they like for the campaign, and spells need only minor flavor changes so that they better reflect such a setting. For example, when the characters use spells or special abilities that teleport them short distances, they actually make high-flying acrobatic leaps. Ability checks to climb don't involve careful searching for holds but let characters bounce up walls or from tree to tree."]),
    ("repl", "-\u00b7 \u00b7ors stun", ["Warriors stun their opponents by striking pressure points. Flavorful descriptions of actions in the game don't change the nuts and bolts of the rules, but they make all the difference in the feel of a campaign."]),
    ("repl", ".=..:ni!arly", ["Similarly, a class doesn't need new rules to reflect cultural influence; a new name can do the trick. A traditional Chinese wuxia hero might be a paladin who has a sword called the Oath of Vengeance, while a Japanese samurai might be a paladin with a particular Oath of Devotion (bushido) that includes fealty to a lord (daimyo) among its tenets. A ninja is a monk who pursues the Way of Shadow. Whether called a wujen, a tsukai, or a swami, a wizard, sorcerer, or warlock character works just fine in a game inspired by medieval Asian cultures."]),
    ("repl", ":-xiA WEAPON NAME", [{"head": "Wuxia Weapon Names"}, "Having players refer to a tetsubo or a katana rather than a greatclub or a longsword can enhance the flavor of a wuxia campaign. The Wuxia Weapon Names table lists alternative names for common weapons from the Player's Handbook and identifies their real-world cultural origins. An alternative name changes none of the weapon's properties as they are described in the Player's Handbook."]),
    ("drop", "Wuxia Weapon Names", 1), ("drop", "4-I"), ("sub", "an,d Krynn", "and Krynn"),
]
OPS["dmg-creating-a-multiverse"] = [
    ("sub", "their path extends", "When adventurers reach higher levels, their path extends"),
    ("sub", "- he friendly giants ofYsgard or face the chaos of -bo to", "with the friendly giants of Ysgard or face the chaos of Limbo to"),
    ("repl", "::>Janes of existence", ["Planes of existence define the extremes of strange, often dangerous environments. The most bizarre locations present settings undreamed of in the natural world. Planar adventures offer unprecedented dangers and wonders. Adventurers walk on streets made of solid fire, or test their mettle on a battlefield where the fallen are resurrected with each dawn."]),
    ("repl", "::arious planes", [{"head": "The Planes"}, "The various planes of existence are realms of myth and mystery. They're not simply other worlds, but dimensions formed and governed by spiritual and elemental principles."]),
    ("repl", "- e Outer Planes are realms", ["The Outer Planes are realms of spirituality and thought. They are the spheres where celestials, fiends, and deities exist. The plane of Elysium, for example, isn't merely a place where good creatures dwell, and not even simply the place where spirits of good creatures go when they die. It is the plane of goodness, a spiritual realm where evil can't flourish. It is as much a state of being and of mind as it is a physical location."]),
    ("repl", "e Inner Planes exemplify", ["The Inner Planes exemplify the physical essence and elemental nature of air, earth, fire, and water."]),
    ("repl", "-- Elemental Plane of Fire", ["The Elemental Plane of Fire, for example, embodies the essence of fire. The plane's entire substance is suffused with the fundamental nature of fire: energy, passion, transformation, and destruction. Even objects of solid brass or basalt seem to dance with flame, in a visible and palpable manifestation of the vibrancy of fire's dominion."]),
    ("repl", "- lhis context", ["In this context, the Material Plane is the nexus where all these philosophical and elemental forces collide in the jumbled existence of mortal life and matter. The worlds of D&D exist within the Material Plane, making it the starting point for most campaigns and adventures. The rest of the multiverse is defined in relation to the Material Plane."]),
    ("drop", "- -e rest of the multiverse"),
    ("repl", "l:..... A.NAR CATEGORIES", [{"head": "Planar Categories"}, "The planes of the default D&D cosmology are grouped into the following categories:"]),
    ("repl", "e Material Plane and Its Echoes", ["The Material Plane and Its Echoes. The Feywild and the Shadowfell are reflections of the Material Plane."]),
    ("repl", "e Transitive Planes", ["The Transitive Planes. The Ethereal Plane and the Astral Plane are mostly featureless planes that serve primarily as pathways to travel from one plane to another."]),
    ("drop", "\u2022o another."),
    ("repl", "\u2022 A plane of origin for fiends", ["\u2022 A plane of origin for fiends", "\u2022 A plane of origin for celestials", "\u2022 A plane of origin for elementals"]),
    ("repl", "\u2022 A place for deities", ["\u2022 A place for deities, which might include any or all of the previous three", "\u2022 The place where mortal spirits go after death, which might include any or all of the first three", "\u2022 A way of getting from one plane to another", "\u2022 A way for spells and monsters that use the Astral Plane and the Ethereal Plane to function",
        "Once you've decided on the planes you want to use in your campaign, putting them into a coherent cosmology is an optional step. Since the primary way of traveling from plane to plane, even using the Transitive Planes, is through magical portals that link planes together, the exact relationship of different planes to one another is largely a theoretical concern. No being in the multiverse can look down and see the planes in their arrangement the same way as we look at a diagram in a book. No mortal can verify whether Mount Celestia is sandwiched between Bytopia and Arcadia, but it's a convenient theoretical construct based on the philosophical shading among the three planes and the relative importance they give to law and good."]),
    ("repl", "Sages have constructed", ["Sages have constructed a few such theoretical models to make sense of the jumble of planes, particularly the Outer Planes. The three most common are the Great Wheel, the World Tree, and the World Axis, but you can create or adapt whatever model works best for the planes you want to use in your game."]),
    ("drop", "Wheel, the World Tree, and the World Axis, but"),
    ("repl", "INVENTING YOUR OWN PLANES", [{"head": "Inventing Your Own Planes"}, "Each of the planes described in this chapter has at least one significant effect on travelers who venture there. When you design your own planes, it's a good idea to stick to that model. Create one simple trait that players notice, that doesn't create too much complication at the gaming table, and that's easy to remember. Try to reflect the philosophy and mood of the place, not merely its physical characteristics."]),
    chunk("Inventing Your Own Planes", "Each of the planes described"),
    ("splithead", "THE WORLD AxiS", "The World Axis"),
    runon("Much like the Feywild"),
    ("sub", "wodd", "world"), ("sub", "Tfr na n6g", "T\u00edr na n\u00d3g"),
]
OPS["dmg-planar-travel"] = [
    ("repl", "\"PLANAR PORTALS", [{"head": "Planar Portals"}, {"note": "[Raistlin's] eyes studied the Portal, studied every detail intently\u2014although it was not really necessary. He had seen it myriad times in dreams both sleeping and waking. The spells to open it were simple, nothing elaborate or complex. Each of the five dragon heads surrounding and guarding the Portal must be propitiated with the correct phrase. Each must be spoken to in the proper order. But, once that was done and the White-Robed Cleric had exhorted Paladine to intercede and hold the Portal open, they would enter. It would close behind them. And he would face his greatest challenge. \u2014Margaret Weis & Tracy Hickman, War of the Twins"}]),
    ("drop", "~-ch ofthefive"), ("drop", "ould close behind them."), ("drop", "_-md he would face"),
    ("repl", "-Margaret Weis", ["\"Portal\" is a general term for a stationary interplanar connection that links a specific location on one plane to a specific location on another. Some portals function like doorways, appearing as a clear window or a fog-shrouded passage, and interplanar travel is as simple as stepping through the doorway. Other portals are locations\u2014circles of standing stones, soaring towers, sailing ships, or even whole towns\u2014that exist in multiple planes at once or flicker from one plane to another. Some are vortices, joining an Elemental Plane with a very similar location on the Material Plane, such as the heart of a volcano (leading to the Plane of Fire) or the depths of the ocean (to the Plane of Water)."]),
    ("repl", "? ing through a planar portal", ["Passing through a planar portal can be the simplest way to travel from the Material Plane to a desired location on another plane. Most of the time, though, a portal presents an adventure in itself."]),
    ("repl", ":=- t, the adventurers", ["First, the adventurers must find a portal that leads where they want to go. Most portals exist in distant locations, and a portal's location often has thematic similarities to the plane it leads to. For example, a portal to the heavenly mountain of Celestia might be located on a mountain peak."]),
    ("repl", "- cond, portals often", ["Second, portals often have guardians charged with ensuring that undesirable people don't pass through."]),
    ("repl", ":;>ending on the portal", ["Depending on the portal's destination, \"undesirable people\" might include evil characters, good characters, cowards, thieves, anyone wearing a robe, or any mortal creature. A portal's guardian is typically a powerful magical creature, such as a genie, sphinx, titan, or native of the portal's destination plane."]),
    ("repl", "-=-mally, most portals", ["Finally, most portals don't stand open all the time, but open only in particular situations or when a certain requirement is met. A portal can have any conceivable requirement, but the following are the most common:"]),
    ("repl", "e. The portal functions only at particular times:", ["Time. The portal functions only at particular times: during a full moon on the Material Plane, or every ten years, or when the stars are in a particular position. Once it opens, such a portal remains open for a limited time, such as for three days following the full moon, or for an hour, or for 1d4 + 1 rounds."]),
    ("drop", "ilfing a full moon"), ("drop", "nee it opens, such a portal"),
    ("repl", "-- ation. The portal functions", ["Situation. The portal functions only if a particular condition is met. A situation-keyed portal opens on a clear night, or when it rains, or when a certain spell is cast in its vicinity."]),
    ("sub", "like a key toll. door", "like a key to a door"),
    ("repl", "Sa~ya raised her hands", [{"note": "Sarya raised her hands and began to declaim the words of a very powerful spell, one of the most dangerous she knew, a spell designed to breach the barriers between the planes and create a magical bridge into another realm of existence. The mythal thrummed in response, the intangible pulse of the old device taking on a new and different note. Sarya ignored the mythal stone's change and pressed on, finishing her gate spell with skill and confidence. \"The gate is open!\" she cried. \"Malkizid, come forth!\" Before Sarya a great ring or hoop of golden magic coalesced from the air. Through it she glimpsed the realm of Malkizid, an infernal wasteland of parched desert, windswept rifts, and black, angry skies torn by crimson lightning. Then, through the gate, the archdevil Malkizid appeared. With one smooth step he crossed from his infernal plane into the mythal chamber. \u2014Richard Baker, Farthest Reach"}]),
    ("drop", "The myth a/ thrummed"), ("drop", "\"The gate is open!\""), ("drop", "Before Sarya a great ring"),
    ("repl", "-Richard Baker, Farthest Reach", ["A number of spells allow direct or indirect access to other planes of existence. Plane shift and gate can directly transport adventurers to any other plane, with different degrees of precision. Etherealness allows adventurers to enter the Ethereal Plane. And the astral projection spell lets adventurers project themselves into the Astral Plane and from there travel to the Outer Planes."]),
    ("sub", "unless he or she ha pecialized information", "unless he or she has specialized information"),
    ("sub", "allows the ca rer ro travel", "allows the caster to travel"), ("sub", "teleponation", "teleportation"),
]
OPS["dmg-astral-plane"] = [
    ("repl", "Halisstra opened her eyes", [{"note": "Halisstra opened her eyes and found herself drifting in an endless silver sea. Soft gray clouds moved slowly in the distance, while strange dark streaks twisted violently through the sky, anchored in ends so distant she couldn't perceive them, their middle parts revolving angrily like pieces of string rolled between a child's fingertips. She glanced down, wondering what supported her, and saw nothing but more of the strange pearly sky beneath her feet and all around her. She drew in a sudden breath, surprised by the sight, and felt her lungs fill with something sweeter and perhaps a little more solid than air, but instead of gagging or drowning on the stuff she seemed perfectly acclimated to it. An electric thrill raced through her limbs as she found herself mesmerized by the simple act of respiration. \u2014Richard Baker, Condemnation"}]),
    ("drop", "She drew in a sudden breath"),
    ("sub", "-Richard Baker, Condemnatio nThe Astral Plane", "The Astral Plane"), ("sub", "color poolsmagical pools", "color pools\u2014magical pools"),
    ("sub", "walking.speed", "walking speed"), ("sub", "eek out a portal", "seek out a portal"), ("sub", "the.-rare portals", "the rare portals"),
    ("sub", "can be:dentified", "can be identified"), ("sub", ".ocating the correct one", "Locating the correct one"), runon("Locating the correct one"),
    ("repl", "AsTRAL CoLoR PooLs", [{"head": "Astral Color Pools"}]), ("sub", "jet black", "Jet black"),
    ("sub", "1d6 x 10", "1d6 \u00d7 10"), ("sub", "1d4 x 10", "1d4 \u00d7 10"), ("sub", "3 x its", "3 \u00d7 its"),
    ("drop", "4\u00b77"),
    ("settable", 1, [["d20", "Mental Effect"], ["1\u20138", "Stunned for 1 minute; you can repeat the saving throw at the end of each of your turns to end the effect on yourself"], ["9\u201310", "Short-term madness (see chapter 8)"], ["11\u201312", "11 (2d10) psychic damage"], ["13\u201316", "22 (4d10) psychic damage"], ["17\u201318", "Long-term madness (see chapter 8)"], ["19\u201320", "Unconscious for 5 (1d10) minutes; the effect on you ends if you take damage or if another creature uses an action to shake you awake"]]),
    ("repl", "d20 Location Effect", [{"table": [["d20", "Location Effect"], ["1\u20138", "Diverted; add 1d6 hours to travel time"], ["9\u201312", "Blown off course; add 3d10 hours to travel time"], ["13\u201316", "Lost; at the end of the travel time, characters arrive at a location other than the intended destination"], ["17\u201320", "Sent through color pool to a random plane (roll on the Astral Color Pools table)"]]}]),
    ("drop", "1-8"), ("drop", "Diverted; add 1d6 hours"), ("drop", "d20 Mental Effect"),
    ("sub", "touched by the AstraL Their", "touched by the Astral. Their"),
]
OPS["dmg-ethereal-plane"] = [
    ("repl", "Tamlinfelt a hand", [{"note": "Tamlin felt a hand on him, felt his body shimmer into mist. The screams and shouts sounded far off. The walls around him appeared to be only gray shadows. Rivalen and Brennus stood beside him. \"The ethereal plane,\" Rivalen said. \"The dragon's breath cannot affect us here.\" \u2014Paul S. Kemp, Shadowstorm"}]),
    ("drop", "\"The ethereal plane,\" Rivalen said"),
    ("sub", "- PaulS. Kemp, Shadowstorm The Ethereal Plane is a misty", "The Ethereal Plane is a misty"), runon("Its \"shores,\""),
    ("sub", "to 60 feet The plane's", "to 60 feet. The plane's"), ("sub", "Deep EthereaL where", "Deep Ethereal, where"), ("sub", "to 30 feet Characters", "to 30 feet. Characters"),
    ("sub", "Border EthereaL The plane shift", "Border Ethereal. The plane shift"),
    ("sub", "-Normally, creatures", "Normally, creatures"), ("sub", "Border EthereaL The exceptions", "Border Ethereal. The exceptions"),
    ("sub", "magical portaL Visitors", "magical portal. Visitors"), ("sub", "roiling mist Scattered", "roiling mist. Scattered"),
    ("sub", "the Feywild.", "the Feywild,"), runon("or the ShadowfelL"), ("sub", "or the ShadowfelL The color", "or the Shadowfell. The color"),
    ("sub", "1d10 x 10", "1d10 \u00d7 10"), ("sub", "rears a hole", "tears a hole"),
    ("sub", "_lost encounters in the Border Ethereal are with features on the Material Plane whose senses or abilities extend into the Ethereal Plane (phase spiders,:or example). Ghosts also move freely between the:=:ethereal and Material Planes.", "Most encounters in the Border Ethereal are with creatures on the Material Plane whose senses or abilities extend into the Ethereal Plane (phase spiders, for example). Ghosts also move freely between the Ethereal and Material Planes."),
    ("sub", "other ~travelers", "other travelers"), ("sub", "(such...: elementals", "(such as elementals"), ("sub", "as the - casional celestial", "as the occasional celestial"),
]
OPS["dmg-feywild"] = [
    ("sub", "didn't jade from", "didn't fade from"), ("sub", "skyscrapersized", "skyscraper-sized"), ("sub", "syrupy fens-perfect", "syrupy fens\u2014perfect"),
    ("repl", "Stepping into the portal", [{"note": "Stepping into the portal was like settling into a warm bath, though the chill didn't fade from the air. At first everything muted\u2014the roar of the river around the rocks below, the chirping of frogs and crickets on shore, the evening bustle of the town behind him. . . . A moment later, the world erupted into vibrant life. Frogs and night birds sang a chorus; the air was awash with autumn scents; the moonlight painted the flowers in iridescent blue, silver, and violet; and the rushing of the river became a complex symphony. \u2014James Wyatt, Oath of Vigilance"}]),
    ("sub", "-James Wyatt, Oath of Vigilance The Feywild, also", "The Feywild, also"),
    ("repl", "SEELIE AND UNSEELIE FEY", [{"head": "Seelie and Unseelie Fey"}]),
    ("drop", "so"),
    chunk("Seelie and Unseelie Fey", "The courts have warred"),
]
OPS["dmg-shadowfell"] = [
    ("repl", "\u2022 iven stood", [{"note": "Riven stood in the uppermost room of the central tower of his citadel\u2014a fortress of shadows and dark stone carved in relief into the sheer face of a jagged peak. . . . The starless black vault of the plane's sky hung over a landscape of gray and black, where lived the dark simulacra of actual things. Shadows and wraiths and specters and ghosts and other undead hung in the air around the citadel, or prowled the foothills and plains near it, so numerous their glowing eyes looked like swarms of fireflies. He felt the darkness in everything he could see. He felt it as an extension of himself, and the feeling made him too big by half. \u2014Paul S. Kemp, The Godborn"}]),
    ("drop", "hadows and wraiths and specters"),
    ("sub", "-PaulS. Kemp, The Godborn the Shadowfell, also", "The Shadowfell, also"), ("sub", "black ault", "black vault"),
    ("sub", "in much he same way", "in much the same way"), ("sub", "warpeddistorted", "warped\u2014distorted"),
]
OPS["dmg-inner-planes"] = [
    ("repl", "He was lying on his back", [{"note": "He was lying on his back upon baked and smoldering stone, staring up at a smoky gray sky lit from distant and unseen fires. Around him, a sea of lava burped gouts of gas and jets of flame. The Elemental Plane of Fire. Thank the fell ones, Vhok thought. I never thought I'd be so happy to be here. \u2014Thomas M. Reid, The Gossamer Plain"}]),
    ("drop", "staring up at a smoky gray sky"), ("drop", "Thank the fell ones, Vhok thought"),
    ("sub", "-Thomas M. Reid, The Gossamer Plain The Inner Planes", "The Inner Planes"), ("sub", "Planes-Air,", "Planes—Air,"),
    ("sub", "As. they extend", "As they extend"), ("sub", "foreig-n", "foreign"), ("sub", "Elemental Chaos----", "Elemental Chaos"),
    ("repl", "At the farthest extents", ["At the farthest extents of the Elemental Planes, the pure elements dissolve and bleed together into an unending tumult of clashing energies and colliding substance called the Elemental Chaos. Elementals can be found here as well, but they usually don't stay long, preferring the comfort of their native planes. Reports indicate the existence of weird hybrid elementals native to the Elemental Chaos, but such creatures are seldom seen on other planes."]),
    ("drop", "~A entia! nature of air"),
]
OPS["dmg-plane-of-air"] = [
    ("repl", "-- Plane of Air is an open expanse", ["The essential nature of air is movement, animation, and inspiration. Air is the breath of life, the winds of change, the fresh breeze that clears away the fog of ignorance and the stuffiness of old ideas.",
        "The Plane of Air is an open expanse with constant winds of varying strength. Here and there, chunks of earth drift in the openness\u2014the remnants of failed invasions by denizens of the Plane of Earth. These earth motes serve as homes for the creatures of elemental air, and many motes are covered with lush vegetation. Other creatures live on cloud banks infused with enough magic to become solid surfaces, strong enough to support towns and castles."]),
    ("repl", "\u00b7ng cloud banks", ["Drifting cloud banks can obscure visibility in any direction in the plane. Storms are frequent, mostly on par with a strong thunderstorm but occasionally more like fierce tornadoes or mighty hurricanes. The air is mild, except near the Plane of Water (where it is biting cold) and the Plane of Fire (where it is searing hot). Rain and snow fall only in the part of the plane nearest to the Plane of Water."]),
    ("drop", "~and snow fall"),
    ("repl", "r of the Plane of Air is a complex", ["Most of the Plane of Air is a complex web of air streams, currents, and winds called the Labyrinth Winds. These range from stiff breezes to howling gales that can rip a creature apart. Even the most skilled flying creatures must navigate these currents carefully, flying with the winds, not against them."]),
    ("repl", "-::re and there among", ["Here and there among the Labyrinth Winds are hidden realms reachable only by following a particular sequence of flowing winds, and thus largely protected against attackers. One such realm is fabled Aaqa, a shining domain of silver spires and verdant gardens atop a fertile earth mote. The Wind Dukes of Aaqa are dedicated to law and good, and they maintain a vigilant watch against the depredations of elemental evil and the encroachment of the Elemental Chaos. They are served by aarakocra and a little-known race called the vaati."]),
    ("repl", "- -e region of the Plane of Air", ["The region of the Plane of Air nearest the Great Conflagration is called the Sirocco Straits. Hot, dry winds scour the earth motes in this area to dry and barren chunks of rock. Gargoyles and their allies from the Plane of Earth gather here to launch raids into the realm of Aaqa.",
        "Between the Sea of Fire (on the Plane of Fire) and the Sirocco Straits is a towering firestorm called the Great Conflagration, sometimes called the Plane of Ash. Howling winds from the Plane of Air mix with the cinder storms and lava of the Plane of Fire to create an endless storm front\u2014a wall of flames, smoke, and ash. The thick ash obscures sight beyond a few dozen feet, and the battering winds make travel difficult. Here and there, ash clusters into floating realms where outlaws and fugitives take shelter."]),
    ("drop", "-= thick ash obscures"),
    ("sub", "away from it,.toward", "away from it, toward"),
]
OPS["dmg-plane-of-earth"] = [
    ("sub", "I Earth symbolizes", "Earth symbolizes"), runon("It has no sun of its own"), ("sub", "City of jewels", "City of Jewels"), runon("The promise of powerful magic"),
]
OPS["dmg-plane-of-fire"] = [
    ("repl", "A blazing sun hangs", ["A blazing sun hangs at the zenith of a golden sky above the Plane of Fire, waxing and waning on a 24-hour cycle. It ranges from white hot at noon to deep red at midnight, so the darkest hours of the plane display a deep red twilight. At noon, the light is nearly blinding. Most business in the City of Brass (see below) takes place during the darker hours."]),
    ("drop", "takes place during the darker hours."),
    ("repl", "The weather on the plane", ["The weather on the plane is marked by fierce winds and thick ash. Although the air is breathable, creatures not native to the plane must cover their mouths and eyes to avoid stinging cinders. The efreet use magic to keep the cinder storms away from the City of Brass, but elsewhere in the plane, the wind is always at least blustery and rises to hurricane force during the worst storms."]),
    ("sub", "and poses as imilar threat to travelers (see \"Extreme Heat\" in hapter 5", "and poses a similar threat to travelers (see \"Extreme Heat\" in chapter 5"),
    ("repl", "3eyond a point", ["Beyond a point, the plane holds no sources of water, so travelers must carry their own supplies or produce water by magic."]), runon("Beyond a point"),
    ("repl", "The Plane of Fire is dominated", ["The Plane of Fire is dominated by the vast Cinder Wastes, a great expanse of black cinders and embers tossed by rivers of lava. Roving bands of salamanders battle each other, raid azer outposts, and avoid the efreet. Ancient ruins dot the desert\u2014remnants of forgotten civilizations."]),
    ("repl", "A great range of volcanic", ["A great range of volcanic mountains called the Fountains of Creation is home to azers. These rocky peaks curl from the edge of the Plane of Earth around the Cinder Wastes toward the fiery heart of the plane. At the edge of the plane, the mountains are also called the Plane of Magma. Fire giants and red dragons make their homes here, as well as creatures from the neighboring planes."]),
    ("drop", "the edge of the plane, the mountains"),
    ("repl", "Lava flows through", ["Lava flows through the volcanoes toward the Plane of Air and pools into a great lava sea, called the Sea of Fire, sailed by efreet and azers in great brass ships. Islands of obsidian and basalt jut up from the sea, dotted with ancient ruins and the lairs of powerful red dragons. On the shore of the Sea of Fire stands the City of Brass."]),
    ("drop", "-lands of obsidian"),
    ("sub", "This i the fabled city", "This is the fabled city"), ("sub", "everything in, the city", "everything in the city"), ("sub", "reflecting the.;brant energy", "reflecting the vibrant energy"),
    runon("True to the nature of the Plane of Fire"),
    ("sub", "quests for.egendary magic. If it's possible to buy magic items at all. the City", "quests for legendary magic. If it's possible to buy magic items at all, the City"), ("sub", "might well! be more", "might well be more"),
]
OPS["dmg-plane-of-water"] = [
    runon("If the sea isn't calm"), ("sub", "oc.casions", "occasions"), ("sub", "Citadel ofTen Thousand", "Citadel of Ten Thousand"),
    ("repl", "THE ~rave lers", ["Travelers who know the strange tides and currents of the plane can travel between worlds freely, but the storms also wreck ships from the Material Plane on the island's shore."]), runon("Travelers who know the strange tides"),
    ("sub", "turns.into muddy", "turns into muddy"), ("sub", "Sea oflce", "Sea of Ice"), ("sub", "choked with cebergs", "choked with icebergs"), ("sub", "Plane of 'water", "Plane of Water"),
    ("sub", "planar \u00b7:oyagers", "planar voyagers"), ("drop", "\u00b7cinder Wastes"),
]
OPS["dmg-outer-planes"] = [
    ("repl", "Streamers of noxious gas", [{"note": "Streamers of noxious gas streaked that crimson dome like dirty clouds. They whirled to form what looked like giant eyes staring down, eyes that were swept away before they could focus, only to form anew, again and again. Beneath the ruby glow lay a dark nightmare land of bare rock and plumes of sparks and gouting flame, where things slithered and scrambled half-seen in the shadows. Mountains clawed the ruby sky. The Land of Teeth, Azuth had once aptly called it, surveying the endless jagged rocks. This was the Greeting Ground, the realm of horror that had claimed the lives of countless mortals. He was whirling along above Avernus, uppermost of the Nine Hells. \u2014Ed Greenwood, Elminster in Hell"}]),
    ("sub", "-Ed Greenwood, Elminster in Hell If the Inner", "If the Inner"),
    ("settable", 0, [["Outer Plane", "Alignment"], ["Mount Celestia, the Seven Heavens of", "LG"], ["Bytopia, the Twin Paradises of", "NG, LG"], ["Elysium, the Blessed Fields of", "NG"], ["The Beastlands, the Wilderness of", "NG, CG"], ["Arborea, the Olympian Glades of", "CG"], ["Ysgard, the Heroic Domains of", "CN, CG"], ["Limbo, the Ever-Changing Chaos of", "CN"], ["Pandemonium, the Windswept Depths of", "CN, CE"], ["The Abyss, the Infinite Layers of", "CE"], ["Carceri, the Tarterian Depths of", "NE, CE"], ["Hades, the Gray Waste of", "NE"], ["Gehenna, the Bleak Eternity of", "NE, LE"], ["The Nine Hells of Baator", "LE"], ["Acheron, the Infinite Battlefield of", "LN, LE"], ["Mechanus, the Clockwork Nirvana of", "LN"], ["Arcadia, the Peaceable Kingdoms of", "LN, LG"]]),
    ("sub", "City of Door.", "City of Doors,"), runon("which holds portals to all the planes."),
    ("sub", "reach to the Upper Planes.", "reach to the Upper Planes,"), runon("or it might be possible to walk"), runon("Some of them are fiends"),
    ("sub", "water \u00b7is affected", "water is affected"),
    ("repl", "The Infinite Staircase is an extradimensional", ["The Infinite Staircase is an extradimensional spiral staircase that connects the planes. An entrance to the Infinite Staircase usually appears as a nondescript door. Beyond the portal lies a small landing with an equally nondescript stairway leading up and down. The Infinite Staircase changes appearance as it climbs and descends, going from simple stairs of wood or stone to a chaotic jumble of stairs hanging in radiant space, where no two steps share the same gravitational orientation. It is said that one can find one's heart's desire on the Infinite Staircase through diligent searching of each landing."]),
    ("drop", "that one can find one's heart's desire"),
    ("repl", ", to the Infinite Staircase are often", ["Doors to the Infinite Staircase are often tucked away in dusty, half-forgotten places that no one frequents or pays any attention to. On any given plane, there can be multiple doors to the Infinite Staircase, though entrances aren't common knowledge and are occasionally guarded by devas, sphinxes, yugoloths, and other powerful monsters."]),
    ("repl", "-\u2022 the Outer Planes has peculiar", [{"head": "Optional Rules"}, "Each of the Outer Planes has peculiar characteristics that make traveling through it a unique experience. A plane's influence can affect visitors in various ways, such as causing them to take on personality traits or flaws that reflect the disposition of the plane, or even shift their alignment to more closely match the native inhabitants of the plane. Each plane's description includes one or more optional rules that you can use to help make the adventurers' experiences on that plane memorable."]),
    ("repl", "\u2022 0. \"AL RULE: PSYCHIC DISSONANCE", [{"head": "Optional Rule: Psychic Dissonance"}, "Each of the Outer Planes emanates a psychic resonance that affects visitors of an incompatible alignment\u2014good creatures on the Lower Planes, evil ones on the Upper Planes\u2014if they spend too much time on the plane. You can reflect this dissonance with this optional rule. At the end of a long rest spent on an incompatible plane, a visitor must make a DC 10 Constitution saving throw. On a failed save, the creature gains one level of exhaustion. Incompatibility between lawful and chaotic alignments doesn't have the same effect, so Mechanus and Limbo lack this quality."]),
    ("drop", "-ent-good creatures on the Lower Planes"),
]
OPS["dmg-elysium"] = [("splithead", "OPTIONAL RuLE: OvERWHELMING joY", "Optional Rule: Overwhelming Joy")]
OPS["dmg-beastlands"] = [
    ("sub", "grains 6o and wildflowers", "grains and wildflowers"), ("sub", "vibrant life. to The plane", "vibrant life. The plane"),
    ("sub", "three failed saving throws.", "three failed saving throws,"), runon("the transformation can be undone"),
]
OPS["dmg-arborea"] = [
    ("sub", "ARBOREA Larger than life", "Larger than life"), ("sub", "Elve born on", "Elves born on"), fixhead("Optional Rule: Intense Yearn Ing", "Optional Rule: Intense Yearning"),
    ("repl", "-eep track of how many days", ["Keep track of how many days a visitor spends on Arborea. When the visitor leaves, it must make a Charisma saving throw against a DC of 5, plus 1 for each day spent on the plane. On a failed save, the creature becomes afflicted with a yearning to return to Arborea. As long as the effect persists, the creature has disadvantage on ability checks. At the end of each long rest the creature can repeat the saving throw, ending the effect on a success. A dispel evil and good spell removes this effect from the creature."]),
]
OPS["dmg-ysgard"] = [
    ("repl", "GARD:gard is a rugged", [{"head": "Ysgard"}, "Ysgard is a rugged realm of soaring mountains, deep fjords, and windswept battlefields, with summers that are long and hot, and winters that are wickedly cold and unforgiving. Its continents float above oceans of volcanic rock, below which are icy caverns so enormous as to hold entire kingdoms of giants, humans, dwarves, gnomes, and other beings. Heroes come to Ysgard to test their mettle not only against the plane itself, but also against giants, dragons, and other terrible creatures that thunder across Ysgard's vast terrain."]),
    fixhead("?tional Rule : Immortal Wrath", "Optional Rule: Immortal Wrath"),
    ("repl", "~,ard is the home of slain heroes", ["Ysgard is the home of slain heroes who wage eternal battle on fields of glory. Any creature, other than a construct or undead, that is killed by an attack or a spell while on Ysgard is restored to life at dawn the next day. The creature has all its hit points restored, and all conditions and afflictions it suffered before its death are removed."]),
]
OPS["dmg-limbo"] = [
    ("repl", "Limbo has no gravity", ["Limbo is a plane of pure chaos, a roiling soup of impermanent matter and energy. Stone melts into water that freezes into metal, then turns into diamond that burns up into smoke that becomes snow, and on and on in an endless, unpredictable process of change. Fragments of more ordinary landscapes\u2014bits of forest, meadow, ruined castles, and even burbling streams\u2014drift through the disorder. The whole plane is a nightmarish riot.", "Limbo has no gravity, so creatures visiting the plane float in place. A creature can move up to its walking speed in any direction by merely thinking of the desired direction of travel."]),
    ("sub", "non magical object", "nonmagical object"), ("sub", "l0-foot-radius", "10-foot-radius"),
]
OPS["dmg-the-abyss"] = [
    ("repl", "ABYSSAL CoRRUPTION", [{"head": "Abyssal Corruption"}]),
    ("sub", "brine fiats", "brine flats"), ("sub", "Each tower i stopped with", "Each tower is topped with"),
    runon("Tombs, mausoleums, gravestones"),
    ("sub", "across me multiverse", "across the multiverse"), ("sub", "holds a such danger as", "holds as much danger as"), ("sub", "planar i itors", "planar visitors"),
    ("repl", "Death DeJJs.", ["Death Dells. Yeenoghu rules a layer of ravines known as Death Dells. Here, creatures must hunt to survive. Even the plants, which must bathe their roots in blood, snare the unwary. Yeenoghu's servants, helping to sate their master's hunger as he prowls his kingdom seeking prey, capture creatures from the Material Plane for release in the Gnoll Lord's realm."]),
    ("drop", ".=:ven the plants"),
]
OPS["dmg-carceri"] = [
    ("repl", "-:-he model for all other prisons", ["The model for all other prisons in existence, Carceri is a plane of desolation and despair. Its six layers hold vast bogs, fetid jungles, windswept deserts, jagged mountains, frigid oceans, and black ice. All form a miserable home for the traitors and backstabbers that are trapped on this prison plane."]),
    ("repl", "OPTIONAL RULE: PRISON PLANE", [{"head": "Optional Rule: Prison Plane"}, "No one can leave Carceri easily. Magical efforts to leave the plane by any spell other than a wish simply fail. Portals and gates that open onto the plane become one-way only. Secret ways out of the plane exist, but they are hidden and well guarded by traps and deadly monsters."]),
    ("drop", ":>onals and gates"),
]
OPS["dmg-hades"] = [
    ("repl", ":-lADES", ["The layers of Hades are called the Three Glooms\u2014places without joy, hope, or passion. A gray land with an ashen sky, Hades is the destination of many souls that are unclaimed by the gods of the Upper Planes or the fiendish rulers of the Lower Planes. These souls become larvae and spend eternity in this place that lacks a sun, a moon, stars, or seasons. Leaching away color and emotion, this gloom is more than most visitors can stand. The \"Shadowfell Despair\" rule earlier in the chapter can be used to represent a visitor's despair."]),
    ("splithead", "OPTIONAL RULE: VILE TRANSFORMATION", "Optional Rule: Vile Transformation"),
    ("repl", "Medium fiend, neutral evil", [{"block": ["Larva", "Medium fiend, neutral evil", "Armor Class 9", "Hit Points 9 (2d8)", "Speed 20 ft.", "STR 9 (\u22121) \u00b7 DEX 9 (\u22121) \u00b7 CON 10 (+0) \u00b7 INT 6 (\u22122) \u00b7 WIS 10 (+0) \u00b7 CHA 2 (\u22124)", "Senses passive Perception 10", "Languages understands the languages it knew in life but can't speak", "Challenge 0 (10 XP)", "Actions", "Bite. Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 1 (1d4 \u2212 1) piercing damage."]}]),
    ("droptable", 0), ("drop", "Senses passive Perception 10"), ("drop", "ACTIONS Bite."), ("drop", "Hit: 1 (1d4-1)"),
]
OPS["dmg-gehenna"] = [("splithead", "OPTIONAL RULE: CRUEL HINDRANCE", "Optional Rule: Cruel Hindrance")]
OPS["dmg-nine-hells"] = [
    ("sub", "Nine Hells of Baa tor", "Nine Hells of Baator"), ("sub", "in then ine Hells", "in the Nine Hells"), ("sub", "ruincovered", "ruin-covered"), ("sub", "Ness us", "Nessus"),
    runon("As such, the first layer of Avernus"), ("sub", "inhabitants of.Malbolge", "inhabitants of Malbolge"),
    runon("Mephistopheles knows he can't depose"),
    ("repl", "Mephistopheles is a tall, striking devil", ["Mephistopheles is a tall, striking devil with impressive horns and a cool demeanor. He trades in souls, as do other archdevils, but he rarely gives his time to any creatures not worthy of his personal attention. His instincts are as razor sharp as Cania's frigid winds, and it is said that only Asmodeus has ever deceived or thwarted him.",
        "Nessus. The lowest layer of the Nine Hells, Nessus is a realm of dark pits whose walls are set with fortresses. There, pit fiend generals loyal to Asmodeus garrison their diabolical legions and plot the conquest of the multiverse. At the center of the layer stands a vast rift of unknown depth, out of which rises the great citadel-spire of Malsheem, home to Asmodeus and his infernal court."]),
    ("drop", "There, pit fiend generals loyal"), runon("He can also assume other forms"),
]
OPS["dmg-mechanus"] = [("sub", "On Meehan us,", "On Mechanus,")]
OPS["dmg-arcadia"] = [("sub", "ARCADI~A~---------------------- Arcadia thrives", "Arcadia thrives"), ("sub", "Vhile on this plane", "While on this plane"), runon("Each one lives in a castle")]
OPS["dmg-other-planes"] = [
    ("sub", "Ir is the plane of neutrality", "It is the plane of neutrality"), runon("It is the plane of neutrality"),
    ("repl", "The Outlands is circular", ["The Outlands is circular, like a great disk. In fact, those who envision the Outer Planes as a wheel point to the Outlands as proof, calling it a microcosm of the planes. That argument might be circular, since the arrangement of the Outlands inspired the idea of the Great Wheel in the first place."]),
    ("repl", "Aroun'd the outside edge", ["Around the outside edge of the circle, evenly spaced, are the gate-towns: sixteen settlements, each built around a portal leading to one of the Outer Planes. Each town shares many of the characteristics of the plane where its gate leads. Planar emissaries often meet in these towns, so it isn't unusual to see strange pairings, such as a celestial and a fiend arguing in a tavern while sharing a fine bottle of wine."]),
    ("sub", "Heroic Domains ofYsgard", "Heroic Domains of Ysgard"), ("sub", "Anyone I who has", "Anyone who has"), ("sub", "well-know;n portals", "well-known portals"),
    ("sub", "within mountain called Firestorm Peak, but their civilizatioi imploded in blood terror and the portal's location-eve 1 its home world-is long forgotten.", "within a mountain called Firestorm Peak, but their civilization imploded in bloody terror and the portal's location\u2014even its home world\u2014is long forgotten."),
    ("sub", " KNOWN WORLDS dF THE I", ""), runon("Titanic creatures swim through nothingness"),
]
OPS["dmg-material-plane"] = [
    ("repl", "Worlds of the Material Plane are infinitely diverse", [{"head": "Known Worlds of the Material Plane"}, "Worlds of the Material Plane are infinitely diverse. The most widely known worlds are the ones that have been published as official campaign settings for the D&D game over the years. If your campaign takes place on one of these worlds, that world belongs to you in your campaign. Your version of the world can diverge wildly from what's in print."]),
    ("sub", "Tori! includes", "Toril includes"), ("sub", "Dragonlance setting),. the return", "Dragonlance setting), the return"), runon("The world is further shaped by the meddling"),
]
OPS["dmg-creating-adventures"] = [
    ("sub", "rewards of being a Dungeon Master.", "Creating adventures is one of the greatest rewards of being a Dungeon Master."), ("sub", "You o things exactly", "You do things exactly"),
    ("sub", "an:ssue of a comic", "an issue of a comic"), ("sub", "using;JUblished adventures", "using published adventures"),
    ("sub", "~o help you create a fun and memorable experience for:.\u00b7our players", "to help you create a fun and memorable experience for your players"),
    ("sub", "this;Jrocess, so your players experience the adventure as a - story", "this process, so your players experience the adventure as a story"),
]
OPS["dmg-elements-of-an-adventure"] = [
    ("sub", "-=-he best adventures", "The best adventures"),
    ("repl", "_-\_ C REDIBLE THREAT", [{"head": "A Credible Threat"}, "An adventure needs a threat worthy of the heroes' attention. The threat might be a single villain or monster, a villain with lackeys, an assortment of monsters, or an evil organization. Whatever their nature, the antagonists should have goals that the heroes can uncover and thwart."]),
    ("repl", "?.-\MILlAR TROPES", [{"head": "Familiar Tropes with Clever Twists"}, "It might seem stereotypical to build an adventure around dragons, orcs, and insane wizards in towers, but these are staples of fantasy storytelling. It might also seem trite to begin an adventure in a tavern, but that's an idea that remains true to D&D. Familiar story elements are fine, as long as you and the players occasionally put a spin on them. For example, the mysterious figure who presents adventurers with a quest on behalf of the king might be the king in disguise. The crazy wizard in the tower might be a projected illusion created by a band of greedy gnome thieves to guard their loot."]),
    ("repl", "_\ CLEAR Focus oN THE PRESENT", [{"head": "A Clear Focus on the Present"}, "An adventure is about the here and now. A little bit of history might be needed to set the story in motion, and the adventurers might discover interesting lore of the past in the course of the adventure. In general, let the world's history be evident in the present situation."]),
    ("repl", "SoMETHING FOR ALL PLAYER TYPES", [{"head": "Something for All Player Types"}, "As outlined in the book's introduction, players come to the gaming table with different expectations. An adventure needs to account for the different players and characters in your group, drawing them into the story as effectively as possible."]),
    runon("exploration, social interaction, and combat."), ("sub", "abstract player typeonly", "abstract player type\u2014only"),
    ("sub", "an ore guard", "an orc guard"), ("sub", "willo'-wisps", "will-o'-wisps"),
]
OPS["dmg-location-based"] = [
    ("sub", "The \u00b7:,derness Goals table provides similar inspiration for - adventure focused on outdoor exploration. The Other ~stable suggests location-based adventures that:~ a r fit neatly into the first two categories.", "The Wilderness Goals table provides similar inspiration for an adventure focused on outdoor exploration. The Other Goals table suggests location-based adventures that don't fit neatly into the first two categories."),
    fixhead(":ju Ngeon Goals", "Dungeon Goals"),
    tfix(1, lead1(("d20", "Goal"))), ("headbefore", 2, "Other Goals"), tfix(2, lost_head(("d12", "Goal"), 2)),
    ("splithead", "2. IDENTIFY IMPORTANT NPCs", "2. Identify Important NPCs"),
    ("drop", "d20 Villain"), tfix(3, lost_head(("d20", "Villain"), 1)), ("headbefore", 5, "Adventure Patrons"),
    ("splithead", "3. FLESH OuT THE LocATION DETAILS", "3. Flesh Out the Location Details"),
    ("drop", "d12 Introduction"), tfix(6, lost_head(("d12", "Introduction"), 2)),
    fixhead(":. Consider the Ideal Climax", "5. Consider the Ideal Climax"),
    ("repl", "-:-::e climactic ending", ["The climactic ending of an adventure fulfills the promise of all that came before. Although the climax must hinge on the successes and failures of the characters up to that moment, the Adventure Climax table can provide suggestions to help you shape the end of your adventure."]),
    ("sub", "The a\"dventurers confront", "The adventurers confront"),
    fixhead("6. Plane Nc Ounters", "6. Plan Encounters"),
    ("repl", ".:..fter you've created", ["After you've created the location and the overall story of the adventure, it's time to plan out the encounters that make up that adventure. In a location-based adventure, most encounters are keyed to specific locations on a map. For each room or wilderness area on the adventure map, your key describes what's in that area: its physical features, as well as any encounter that plays out there. The adventure key turns a simple sketch of numbered areas on graph paper into encounters designed to entertain and intrigue your players."]),
    ("drop", "its physical features, as well as"),
    tsub(("N PC", "NPC"), ("vi llain", "villain"), ("Fi nd", "Find"), ("farms .", "farms."), ("town .", "town."), ("wild s.", "wild."), ("amount oftime", "amount of time")),
]
OPS["dmg-event-based"] = [
    ("repl", "EVENT-BASED VILLAIN ACTIONS", [{"head": "Event-Based Villain Actions"}]),
    ("repl", "-= IDENTIFY IMPORTANT NPCs", [{"head": "4. Identify Important NPCs"}, "Many event-based adventures require a well-detailed cast of NPCs. Some of these NPCs fall neatly into the categories of allies and patrons, but most are likely to be characters or creatures whose attitudes toward the adventurers remain undecided until the adventurers interact with them. (See chapter 4 for more information on creating NPCs.)"]),
    ("repl", "The elements of the adventure you've determined", ["The elements of the adventure you've determined thus far should provide a clear idea of what supporting characters you need to create, as well as how much detail you need to generate for each one. NPCs unlikely to become involved in combat don't need full combat statistics, for example, just as characters heavily involved in negotiation could have ideals, bonds, and flaws. If it's helpful, roll on the Adventure Allies or Adventure Patrons tables (in the \"Location-Based Adventures\" section, earlier in this chapter)."]),
    fixhead("-. Anticipate the Villain's Reactions", "5. Anticipate the Villain's Reactions"),
    ("repl", "'-.s the adventurers pursue", ["As the adventurers pursue their goals and foil the villain's plans, how does the villain respond? Does it lash out in violence or send dire warnings? Does it look for simple solutions to its problems or create more complicated schemes to route around interference?"]),
    ("repl", "Look over the villain's actions that you outlined", ["Look over the villain's actions that you outlined in step 2. For each event arising from those actions, think about how the adventurers are likely to react. If they can prevent an action or hamper its success, what effect does that have on the villain's overall plan? What can the villain do to compensate?"]),
    ("repl", "One way to track a villain's reactions", ["One way to track a villain's reactions is by using a flowchart. This might grow out of the timeline that describes the villain's plans, outlining how the villain gets back on track after the adventurers thwart its plans."]),
    ("repl", "Or the flowchart could be separate", ["Or the flowchart could be separate from the timeline, showing the various actions the adventurers might take and the villain's response to those actions."]),
    ("repl", "ince locations aren't the focus", ["Since locations aren't the focus of the adventure, they can be simpler and smaller than a dungeon complex or an expanse of wilderness. They might be specific locations in a city, or even individual rooms in locations where combat is likely to break out or significant exploration is needed, such as a throne room, a guild headquarters, a vampire's crumbling manor, or a knights' chapter house."]),
    ("sub", "\"LocationBased Adventures\" section offers fun possibilities:or hooking", "\"Location-Based Adventures\" section offers fun possibilities for hooking"), ("sub", "in that same -section", "in that same section"),
    tsub(("N PC", "NPC")),
]
OPS["dmg-mysteries"] = [("sub", "MYSTERIES A mystery is", "A mystery is"), ("sub", "those connection sled to the crime", "those connections led to the crime")]
OPS["dmg-intrigue"] = [("drop", ":;RAMING EVENTS")]
OPS["dmg-framing-events"] = [
    prepend("You can base an entire adventure on a framing event or use such an event to grab the players' interest. The Framing Events table presents several ideas, or you can use it to inspire your own framing event.", {"head": "Framing Events"}),
    tfix(0, lambda rows: [[{"1\u201302": "01\u201302", "3\u201304": "03\u201304", "7\u201308": "07\u201308", "9\u201320": "19\u201320"}.get(r[0], r[0]), r[1].replace("N PC", "NPC").replace("Ferti I ity festiva I", "Fertility festival")] for r in rows[:-1]] + [["99\u201300", "Concurrence of two events (roll twice, ignoring results of 99 or 100)"]]),
    ("drop", "results of99 or 100)"),
]
OPS["dmg-moral-quandaries"] = [
    ("sub", "one or more of the characters to cares about makes an impossible demand 8o on the characters", "one or more of the characters cares about makes an impossible demand on the characters"),
    ("sub", "A Loyal cleric", "A loyal cleric"),
]
OPS["dmg-twists"] = [
    ("sub", "TWISTS A twist can", "A twist can"), ("repl", "TWISTS", [{"head": "Twists"}]),
    ("drop", "-_-:--can a:so ace"), ("drop", "\u00b7v rhe character"), ("drop", ":ompleting a side que-t"),
]
OPS["dmg-side-quests"] = [
    ("repl", "SiDE QUESTS", ["You can also add one or more side quests to your adventure, taking the characters off the main story path defined by location or events. Side quests are peripheral to the characters' primary goal, but successfully completing a side quest might provide a benefit toward completing the primary goal."]),
    ("headbefore", 0, "Side Quests"), tsub(("vil lain's possession .", "villain's possession.")),
]
OPS["dmg-creating-encounters"] = [
    ("sub", ":::ncounters are", "Encounters are"), ("sub", "for ~he players", "for the players"), ("sub", "for you to:run", "for you to run"), ("sub", "some connection the overarching", "some connection to the overarching"),
    ("sub", "!he characters succeed, the characters partly succeed, or the characters faiL", "The characters succeed, the characters partly succeed, or the characters fail."), runon("The characters succeed, the characters partly"),
    ("repl", "~e io owing objectives", [{"head": "Sample Objectives"}, "The following objectives can be used as foundations for encounters. Although these objectives focus on a single encounter during an adventure, using the same objective in multiple encounters allows you to combine those encounters into a larger obstacle or problem the adventurers must overcome."]),
    ("repl", "Stop a Ritual.", ["Stop a Ritual. The plots of evil cult leaders, malevolent warlocks, and powerful fiends often involve rituals that must be foiled. Characters engaged in stopping a ritual must typically fight their way through evil minions before attempting to disrupt the ritual's powerful magic. As a complication, the ritual might be close to completion when the characters arrive, imposing a time limit. Depending on the ritual, its completion might have immediate consequences as well.",
        "Take Out a Single Target. The villain is surrounded by minions powerful enough to kill the adventurers."]),
    runon("The characters can flee and hope to confront"), ("sub", "under the villain's controL Killing", "under the villain's control. Killing"),
]
OPS["dmg-combat-encounters"] = [
    ("repl", "XP THRESHOLDS BY CHARACTER LEVEL", [{"head": "XP Thresholds by Character Level"}]),
    tfix(0, lambda rows: [["Character Level", "Easy", "Medium", "Hard", "Deadly"]] + [[{"lst": "1st", "lOth": "10th", "llth": "11th"}.get(r[0], r[0])] + [r[1]] + r[2].split(" ") + [r[3]] for r in rows[3:]]),
    ("repl", "CHALLENGE RATING When putting together", [{"head": "Challenge Rating"}, "When putting together an encounter or adventure, especially at lower levels, exercise caution when using monsters whose challenge rating is higher than the party's average level. Such a creature might deal enough damage with a single action to take out adventurers of a lower level. For example, an ogre has a challenge rating of 2, but it can kill a 1st-level wizard with a single blow."]),
    ("sub", "+ 00)", "+ 100)"), ("sub", "Deadly: l,400 XP", "Deadly: 1,400 XP"),
    ("sub", "Modify TotalXP for", "Modify Total XP for"), ("sub", "monsters' totalXP.", "monsters' total XP."), ("sub", "multiply the totalXP of all", "multiply the total XP of all"), ("sub", "multiply the totalXP of the monsters", "multiply the total XP of the monsters"),
    ("sub", "monsters' adjustedXP value", "monsters' adjusted XP value"), ("sub", "than the adjustedXP value", "than the adjusted XP value"),
    ("settable", 1, [["Number of Monsters", "Multiplier"], ["1", "\u00d7 1"], ["2", "\u00d7 1.5"], ["3\u20136", "\u00d7 2"], ["7\u201310", "\u00d7 2.5"], ["11\u201314", "\u00d7 3"], ["15 or more", "\u00d7 4"]]),
    ("repl", "?or example, an encounter with one bugbear", ["For example, an encounter with one bugbear and three hobgoblins has an adjusted XP value of 1,000, making it a hard encounter for a party of three 3rd-level characters and one 2nd-level character (which has a hard encounter threshold of 825 XP and a deadly encounter threshold of 1,400 XP)."]),
    ("repl", "-.::e preceding guidelines", [{"head": "Party Size"}, "The preceding guidelines assume that you have a party consisting of three to five adventurers."]),
    ("repl", ":; the party contains fewer than three", ["If the party contains fewer than three characters, apply the next highest multiplier on the Encounter Multipliers table. For example, apply a multiplier of 1.5 when the characters fight a single monster, and a multiplier of 5 for groups of fifteen or more monsters."]),
    ("repl", "J the party contains six or more", ["If the party contains six or more characters, use the next lowest multiplier on the table. Use a multiplier of 0.5 for a single monster."]),
]
OPS["dmg-multipart-encounters"] = [
    ("repl", ".! -LTIPART ENCOUNTERS", ["Sometimes an encounter features multiple enemies that the party doesn't face all at once. For example, monsters might come at the party in waves. For such encounters, treat each discrete part or wave as a separate encounter for the purpose of determining its difficulty."]),
    ("sub", "adjustedXP value", "adjusted XP value"), ("sub", "tougher than the..", "tougher than the"), runon("below), the encounter"), runon("sum of its parts."),
]
OPS["dmg-encounters-on-a-budget"] = [("sub", "build easy!.", "build easy,"), runon("medium, hard, and deadly encounters."), ("sub", "adjustedXP value", "adjusted XP value")]
OPS["dmg-adventuring-day"] = [
    ("sub", "adjustedXP value", "adjusted XP value"), fixhead("Adventuring Day Xp", "Adventuring Day XP"),
    tfix(0, lambda rows: [["Level", "Adjusted XP per Day per Character"]] + [[{"lOth": "10th"}.get(r[0], r[0]), r[1]] for r in rows[2:] if r[0] != "Level"]),
    ("sub", "onethird and two-thirds", "one-third and two-thirds"),
]
OPS["dmg-modifying-encounters"] = [
    ("repl", ":ncrease the difficulty", ["Increase the difficulty of the encounter by one step (from easy to medium, for example) if the characters have a drawback that their enemies don't. Reduce the difficulty by one step if the characters have a benefit that their enemies don't. Any additional benefit or drawback moves the encounter one step in the appropriate direction. If the characters have both a benefit and a drawback, the two cancel each other out."]),
    ("repl", "- ituational drawbacks", ["Situational drawbacks include the following:"]),
    ("repl", "~he whole party is surprised", ["\u2022 The whole party is surprised, and the enemy isn't."]), ("repl", "~he enemy has cover", ["\u2022 The enemy has cover, and the party doesn't."]),
    ("repl", "~he characters are unable to see", ["\u2022 The characters are unable to see the enemy."]),
    ("repl", "-he characters are taking damage", ["\u2022 The characters are taking damage every round from some environmental effect or magical source, and the enemy isn't."]),
    ("repl", "The characters are hanging from a rope", ["\u2022 The characters are hanging from a rope, in the midst of scaling a sheer wall or cliff, stuck to the floor, or otherwise in a situation that greatly hinders their mobility or makes them sitting ducks."]),
    ("repl", "ituational benefits are similar", ["Situational benefits are similar to drawbacks except that they benefit the characters instead of the enemy."]),
]
OPS["dmg-fun-encounters"] = [
    ("repl", ".:uN COMBAT ENCOUNTERS", ["The following features can add more fun and suspense to a combat encounter:"]),
    ("repl", "Terrain features that pose inherent risks", ["\u2022 Terrain features that pose inherent risks to both the characters and their enemies, such as a frayed rope bridge and pools of green slime", "\u2022 Terrain features that provide a change of elevation, such as pits, stacks of empty crates, ledges, and balconies", "\u2022 Features that either inspire or force characters and their enemies to move around, such as chandeliers, kegs of gunpowder or oil, and whirling blade traps", "\u2022 Enemies in hard-to-reach locations or defensive positions, so that characters who normally attack at range are forced to move around the battlefield", "\u2022 Different types of monsters working together"]),
]
OPS["dmg-random-encounters"] = [
    ("repl", ".~s characters explore", ["As characters explore a wilderness area or dungeon complex, they are bound to encounter the unexpected. Random encounters are a way to deliver the unexpected. They are usually presented in the form of a table. When a random encounter occurs, you roll a die and consult the table to determine what the party encounters."]),
    ("drop", "i<.andom encounters are a way"), ("drop", ":hey are usually presented"),
    ("bul", "Create urgency."), ("bul", "Establish atmosphere."), ("bul", "Drain character resources."), runon("This creates tension"), ("bul", "Provide assistance."), ("bul", "Add interest."),
    ("bul", "The players are getting off track"), ("bul", "The characters stop for a short"), ("bul", "The characters draw attention"),
]
OPS["dmg-checking-random-encounters"] = []
OPS["dmg-random-encounter-tables"] = [
    ("drop", "d12 + d8 Encounter 1 displacer beast"), ("drop", "A grove of burned trees."), ("drop", "6 1 giant owl"), ("drop", "1 dryad (50%) or 1d4 satyrs"), ("drop", "10 2d4 scouts (elves)."),
    ("drop", "If the result indicates a monster encounter"), ("drop", "2d4 pixies (50%) or 2d4 sprites (50%)"),
    ("drop", "Sylvan Forest Encounters"),
    tfix(0, lambda rows: [rows[0], ["2", "1 displacer beast"], ["3", "1 gnoll pack lord and 2d4 gnolls"], ["4", "1d4 gnolls and 2d4 hyenas"],
        ["5", "A grove of burned trees. Characters searching the area and succeeding on a DC 10 Wisdom (Survival) check find gnoll tracks. Following the tracks for 1d4 hours leads to an encounter with gnolls, or the discovery of dead gnolls with elven arrows sticking out of their flea-ridden corpses."],
        ["6", "1 giant owl"], ["7", "An ivy-covered statue of an elven deity or hero."], ["8", "1 dryad (50%) or 1d4 satyrs (50%)"], ["9", "1d4 centaurs"],
        ["10", "2d4 scouts (elves). One scout carries a horn and can use its action to blow it. If the horn is blown within the forest, roll on this table again. If the result indicates a monster encounter, the indicated monster or monsters arrive in 1d4 minutes. New arrivals other than gnolls, hyenas, owlbears, and displacer beasts are friendly toward the scouts."],
        ["11", "2d4 pixies (50%) or 2d4 sprites (50%)"]] + rows[1:]),
    ("headbefore", 0, "Sylvan Forest Encounters"), tsub(("doesn 't", "doesn't")),
    ("bul", "A group of monsters whose adjustedXP"), ("sub", "adjustedXP value", "adjusted XP value"),
]
OPS["dmg-creating-npcs"] = [
    ("repl", "controlled by the Dungeon Master.", ["A nonplayer character is any character controlled by the Dungeon Master. NPCs can be enemies or allies, regular folk or named monsters. They include the local innkeeper, the old wizard who lives in the tower on the outskirts of town, the death knight out to destroy the kingdom, and the dragon counting gold in its cavernous lair."]),
    ("sub", "chapter 9, -Dungeon Master's Workshop.\"", "chapter 9, \"Dungeon Master's Workshop.\""), ("sub", "flesh out non player characters", "flesh out nonplayer characters"),
    ("repl", "DESIGNING NPCs", [{"head": "Designing NPCs"}, "Nothing brings your adventures and campaigns to life better than a cast of well-developed NPCs. That said, NPCs in your game rarely need as much complexity as a well-crafted character in a novel or movie. Most NPCs are bit players in the campaign, whereas the adventurers are the stars."]),
    ("repl", "QuicK NPCs", [{"head": "Quick NPCs"}, "An NPC doesn't need combat statistics unless it poses a threat. Moreover, most NPCs need only one or two qualities to make them memorable. For example, your players will have no trouble remembering the no-nonsense blacksmith with the tattoo of the black rose on his right shoulder or the badly dressed bard with the broken nose."]),
]
OPS["dmg-detailed-npcs"] = [
    ("sub", "DETAILED NPCs For NPCs who play", "For NPCs who play"), ("sub", "one sentence \u00b7for each", "one sentence for each"),
    ("repl", "Occupation and history Appearance Abilities", ["\u2022 Occupation and history", "\u2022 Appearance", "\u2022 Abilities", "\u2022 Talent", "\u2022 Mannerism", "\u2022 Interactions with others", "\u2022 Useful knowledge", "\u2022 Ideal", "\u2022 Bond", "\u2022 Flaw or secret", "Although the material here focuses on humanoid types, you can adjust details to create monstrous NPCs as well."]),
    ("sub", "might haves erved", "might have served"),
    ("repl", "NPC APPEARANCE", [{"head": "NPC Appearance"}]), tsub(("\u00b7g", "8")),
    ("repl", "NPC ABILITIES", [{"head": "NPC Abilities"}]),
    tsplit(1, [[["d6", "High Ability"], ["1", "Strength\u2014powerful, brawny, strong as an ox"], ["2", "Dexterity\u2014lithe, agile, graceful"], ["3", "Constitution\u2014hardy, hale, healthy"], ["4", "Intelligence\u2014studious, learned, inquisitive"], ["5", "Wisdom\u2014perceptive, spiritual, insightful"], ["6", "Charisma\u2014persuasive, forceful, born leader"]],
        [["d6", "Low Ability"], ["1", "Strength\u2014feeble, scrawny"], ["2", "Dexterity\u2014clumsy, fumbling"], ["3", "Constitution\u2014sickly, pale"], ["4", "Intelligence\u2014dim-witted, slow"], ["5", "Wisdom\u2014oblivious, absentminded"], ["6", "Charisma\u2014dull, boring"]]]),
    fixhead("T a Lent", "Talent"),
    ("splithead", "MANNERISM", "Mannerism"), ("drop", "d20 Mannerism"), tfix(4, lost_head(("d20", "Mannerism"), 1)),
    tfix(4, lambda rows: [[{"ll": "11", "l3": "13"}.get(r[0], r[0]), r[1]] for r in rows]),
    ("drop", "go"), fixhead("Interaction S with Others", "Interactions with Others"),
    ("splithead", "I DEAL", "Ideal"), ("sub", "\"Running the Game'} Ideals", "\"Running the Game\"). Ideals"),
    tsplit(6, [[["d6", "Good Ideal", "Evil Ideal"], ["1", "Beauty", "Domination"], ["2", "Charity", "Greed"], ["3", "Greater good", "Might"], ["4", "Life", "Pain"], ["5", "Respect", "Retribution"], ["6", "Self-sacrifice", "Slaughter"]],
        [["d6", "Lawful Ideal", "Chaotic Ideal"], ["1", "Community", "Change"], ["2", "Fairness", "Creativity"], ["3", "Honor", "Freedom"], ["4", "Logic", "Independence"], ["5", "Responsibility", "No limits"], ["6", "Tradition", "Whimsy"]],
        [["d6", "Neutral Ideal", "Other Ideals"], ["1", "Balance", "Aspiration"], ["2", "Knowledge", "Discovery"], ["3", "Live and let live", "Glory"], ["4", "Moderation", "Nation"], ["5", "Neutrality", "Redemption"], ["6", "People", "Self-knowledge"]]]),
    tsub(("ignoring results of10", "ignoring results of 10"), ("Possession offorbidden", "Possession of forbidden")),
    ("splithead", "FLAW OR SECRET", "Flaw or Secret"), ("splithead", "MoNsTERS As NPCs _", "Monsters as NPCs"),
    ("sub", "rely olely on", "rely solely on"), ("sub", "Its eyes talks are", "Its eyestalks are"), ("sub", "sewers ofWaterdeep", "sewers of Waterdeep"), runon("The Xanathar uses the sewers"),
]
OPS["dmg-npc-statistics"] = [
    fixhead("Using a Monster S-Tat Block", "Using a Monster Stat Block"),
    ("repl", "Appendix B of the l}f-<:fnster Manual", ["Appendix B of the Monster Manual contains statistics for many generic NPCs that you can customize as you see fit, and chapter 9 of this book offers guidelines on adjusting their statistics and creating a new stat block."]),
    runon("You can even use a character sheet"), ("sub", "the Dea._ domain", "the Death domain"), runon("Both options are detailed"), ("sub", "exhaustive lis of equipment", "exhaustive list of equipment"),
]
OPS["dmg-npc-party-members"] = [
    ("sub", "the NPC i portrayed", "the NPC is portrayed"), ("sub", "not jus\u00b7 as a servant", "not just as a servant"),
    ("splithead", "Low-LEVEL FoLLOWERS", "Low-Level Followers"),
    ("splithead", "ADVENTURER NPCs", "Adventurer NPCs"), ("sub", "full party,;\u00b7ou can use", "full party, you can use"), ("sub", "These NPCs -hould be", "These NPCs should be"), runon("using the character creation and advancement"),
    ("sub", "come across automatons", "come across as automatons"), ("sub", "give i to another player", "give it to another player"), ("sub", "leave ~the party", "leave the party"),
    ("repl", "J PC supporting characters are easier", ["NPC supporting characters are easier to play if you limit their class options. Good candidates for supporting characters include a cleric with the Life domain, a fighter with the Champion archetype, a rogue with the Thief archetype, and a wizard specializing in Evocation."]),
    ("repl", "_oyalty is an optional rule", ["Loyalty is an optional rule you can use to determine how far an NPC party member will go to protect or assist the other members of the party (even those he or she doesn't particularly like). An NPC party member who is abused or ignored is likely to abandon or betray the party, whereas an NPC who owes a life debt to the characters or shares their goals might fight to the death for them. Loyalty can be roleplayed or represented by this rule."]),
    ("repl", ":..oYALTY ScoRE", [{"head": "Loyalty Score"}, "An NPC's loyalty is measured on a numerical scale from 0 to 20. The NPC's maximum loyalty score is equal to the highest Charisma score among all adventurers in the party, and its starting loyalty score is half that number. If the highest Charisma score changes\u2014perhaps a character dies or leaves the group\u2014adjust the NPC's loyalty score accordingly."]),
    ("repl", "TRACKING LOYALTY", [{"head": "Tracking Loyalty"}, "Keep track of an NPC's loyalty score in secret so that the players won't know for sure whether an NPC party member is loyal or disloyal (even if the NPC is currently under a player's control)."]),
    ("repl", "An NPC's loyalty score increases by 1d4 if other party", ["An NPC's loyalty score increases by 1d4 if other party members help the NPC achieve a goal tied to its bond."]),
    ("repl", ":... - \u00b7ewise", ["Likewise, an NPC's loyalty score increases by 1d4 if the NPC is treated particularly well (for example, given a magic weapon as a gift) or rescued by another party member. An NPC's loyalty score can never be raised above its maximum."]),
    ("repl", "When other party members act in a manner", ["When other party members act in a manner that runs counter to the NPC's alignment or bond, reduce the NPC's loyalty score by 1d4. Reduce the NPC's loyalty score by 2d4 if the character is abused, misled, or endangered by other party members for purely selfish reasons."]),
]
OPS["dmg-contacts"] = [("splithead", "PATRONS", "Patrons")]
OPS["dmg-hirelings"] = [runon("for more information.")]
OPS["dmg-extras"] = [("sub", "ExTRAS Extras are", "Extras are")]
OPS["dmg-villains"] = [
    runon("Chapter 3 helps you determine"), ("sub", "suitable villains for you:", "suitable villains for your"), runon("adventures, while this section helps you flesh out"),
    ("settable", 0, [["d8", "Objective", "Scheme"],
        ["1", "Immortality (d4)", "1 Acquire a legendary item to prolong life; 2 Ascend to godhood; 3 Become undead or obtain a younger body; 4 Steal a planar creature's essence"],
        ["2", "Influence (d4)", "1 Seize a position of power or title; 2 Win a contest or tournament; 3 Win favor with a powerful individual; 4 Place a pawn in a position of power"],
        ["3", "Magic (d6)", "1 Obtain an ancient artifact; 2 Build a construct or magical device; 3 Carry out a deity's wishes; 4 Offer sacrifices to a deity; 5 Contact a lost deity or power; 6 Open a gate to another world"],
        ["4", "Mayhem (d6)", "1 Fulfill an apocalyptic prophecy; 2 Enact the vengeful will of a god or patron; 3 Spread a vile contagion; 4 Overthrow a government; 5 Trigger a natural disaster; 6 Utterly destroy a bloodline or clan"],
        ["5", "Passion (d4)", "1 Prolong the life of a loved one; 2 Prove worthy of another person's love; 3 Raise or restore a dead loved one; 4 Destroy rivals for another person's affection"],
        ["6", "Power (d4)", "1 Conquer a region or incite a rebellion; 2 Seize control of an army; 3 Become the power behind the throne; 4 Gain the favor of a ruler"],
        ["7", "Revenge (d4)", "1 Avenge a past humiliation or insult; 2 Avenge a past imprisonment or injury; 3 Avenge the death of a loved one; 4 Retrieve stolen property and punish the thief"],
        ["8", "Wealth (d4)", "1 Control natural resources or trade; 2 Marry into wealth; 3 Plunder ancient ruins; 4 Steal land, goods, or money"]]),
    ("settable", 1, [["d20", "Method", "Specific methods"],
        ["1", "Agricultural devastation (d4)", "1 Blight; 2 Crop failure; 3 Drought; 4 Famine"], ["2", "Assault or beatings", ""], ["3", "Bounty hunting or assassination", ""],
        ["4", "Captivity or coercion (d10)", "1 Bribery; 2 Enticement; 3 Eviction; 4 Imprisonment; 5 Kidnapping; 6 Legal intimidation; 7 Press gangs; 8 Shackling; 9 Slavery; 10 Threats or harassment"],
        ["5", "Confidence scams (d6)", "1 Breach of contract; 2 Cheating; 3 Fast talking; 4 Fine print; 5 Fraud or swindling; 6 Quackery or tricks"],
        ["6", "Defamation (d4)", "1 Framing; 2 Gossiping or slander; 3 Humiliation; 4 Libel or insults"], ["7", "Dueling", ""],
        ["8", "Execution (d8)", "1 Beheading; 2 Burning at the stake; 3 Burying alive; 4 Crucifixion; 5 Drawing and quartering; 6 Hanging; 7 Impalement; 8 Sacrifice (living)"],
        ["9", "Impersonation or disguise", ""], ["10", "Lying or perjury", ""],
        ["11", "Magical mayhem (d8)", "1 Hauntings; 2 Illusions; 3 Infernal bargains; 4 Mind control; 5 Petrification; 6 Raising or animating the dead; 7 Summoning monsters; 8 Weather control"],
        ["12", "Murder (d10)", "1 Assassination; 2 Cannibalism; 3 Dismemberment; 4 Drowning; 5 Electrocution; 6 Euthanasia (involuntary); 7 Disease; 8 Poisoning; 9 Stabbing; 10 Strangulation or suffocation"],
        ["13", "Neglect", ""],
        ["14", "Politics (d6)", "1 Betrayal or treason; 2 Conspiracy; 3 Espionage or spying; 4 Genocide; 5 Oppression; 6 Raising taxes"],
        ["15", "Religion (d4)", "1 Curses; 2 Desecration; 3 False gods; 4 Heresy or cults"], ["16", "Stalking", ""],
        ["17", "Theft or property crime (d10)", "1 Arson; 2 Blackmail or extortion; 3 Burglary; 4 Counterfeiting; 5 Highway robbery; 6 Looting; 7 Mugging; 8 Poaching; 9 Seizing property; 10 Smuggling"],
        ["18", "Torture (d6)", "1 Acid; 2 Blinding; 3 Branding; 4 Racking; 5 Thumbscrews; 6 Whipping"],
        ["19", "Vice (d4)", "1 Adultery; 2 Drugs or alcohol; 3 Gambling; 4 Seduction"],
        ["20", "Warfare (d6)", "1 Ambush; 2 Invasion; 3 Massacre; 4 Mercenaries; 5 Rebellion; 6 Terrorism"]]),
    ("headbefore", 1, "Villain's Methods"),
    ("repl", "VILLAIN's SECRET WEAKNESS", [{"head": "Villain's Secret Weakness"}, "Finding and exploiting a villain's weakness can be very gratifying for players, although a smart villain tries to conceal its weakness. A lich, for example, has a phylactery\u2014a magical receptacle for its soul\u2014that it keeps well hidden. Only by destroying the phylactery can the characters ensure the lich's destruction."]),
    ("drop", "Weakness A hidden object"), ("drop", "The villain's power is broken if the"), ("drop", "3 The villain is weakened in the presence"),
    ("settable", 2, [["d8", "Weakness"], ["1", "A hidden object holds the villain's soul."], ["2", "The villain's power is broken if the death of its true love is avenged."], ["3", "The villain is weakened in the presence of a particular artifact."],
        ["4", "A special weapon deals extra damage when used against the villain."], ["5", "The villain is destroyed if it speaks its true name."], ["6", "An ancient prophecy or riddle reveals how the villain can be overthrown."],
        ["7", "The villain falls when an ancient enemy forgives its past actions."], ["8", "The villain loses its power if a mystic bargain it struck long ago is completed."]]),
    ("headbefore", 2, "Villain's Weakness"),
]
OPS["dmg-villainous-class-options"] = [("sub", "evil knight or anti paladin", "evil knight or antipaladin"), ("sub", "with the your approval", "with your approval")]
OPS["dmg-death-domain"] = [
    ("sub", "and WeeJas are", "and Wee Jas are"),
    ("repl", "Gods of the Death domain also embody", ["Gods of the Death domain also embody murder (Anubis, Bhaal, and Pyremius), pain (Iuz or Loviatar), disease or poison (Incabulos, Talona, or Morgion), and the underworld (Hades and Hel)."]),
    ("drop", "Bhaal, and Pyremius), pain"),
    ("repl", "DEATH DOMAIN SPELLS", [{"head": "Death Domain Spells"}]),
    ("settable", 0, [["Cleric Level", "Spells"], ["1st", "false life, ray of sickness"], ["3rd", "blindness/deafness, ray of enfeeblement"], ["5th", "animate dead, vampiric touch"], ["7th", "blight, death ward"], ["9th", "antilife shell, cloudkill"]]),
    fixhead("H Annel Divinity: Touch of Death", "Channel Divinity: Touch of Death"),
    ("repl", ":illrting at 2nd level", ["Starting at 2nd level, the cleric can use Channel Divinity to destroy another creature's life force by touch."]),
    ("repl", ".\\\"hen the cleric hits a creature", ["When the cleric hits a creature with a melee attack, the cleric can use Channel Divinity to deal extra necrotic damage to the target. The damage equals 5 + twice his or her cleric level."]),
    ("repl", "~_; ESC APABLE DESTRUCTION", [{"head": "Inescapable Destruction"}, "Starting at 6th level, the cleric's ability to channel negative energy becomes more potent. Necrotic damage dealt by the character's cleric spells and Channel Divinity options ignores resistance to necrotic damage."]),
    ("repl", "..... rviNE STRIKEs", [{"head": "Divine Strike"}, "At 8th level, the cleric gains the ability to infuse his or her weapon strikes with necrotic energy. Once on each of the cleric's turns when he or she hits a creature with a weapon attack, the cleric can cause the attack to deal an extra 1d8 necrotic damage to the target. When the cleric reaches 14th level, the extra damage increases to 2d8."]),
    ("repl", "= PROVED REAPER", [{"head": "Improved Reaper"}, "Starting at 17th level, when the cleric casts a necromancy spell of 1st through 5th level that targets only one creature, the spell can instead target two creatures within range and within 5 feet of each other. If the spell consumes its material components, the cleric must provide them for each target."]),
]
OPS["dmg-oathbreaker"] = [
    ("repl", "? _-\.LADIN: 0ATHBREAKER", ["An Oathbreaker is a paladin who breaks his or her sacred oaths to pursue some dark ambition or serve an evil power. Whatever light burned in the paladin's heart has been extinguished. Only darkness remains."]),
    ("repl", "A paladin must be evil and at least 3rd level", ["A paladin must be evil and at least 3rd level to become an Oathbreaker. The paladin replaces the features specific to his or her Sacred Oath with Oathbreaker features."]),
    fixhead("0 Athbreaker Spells", "Oathbreaker Spells"),
    ("repl", "_-..n Oathbreaker paladin loses", ["An Oathbreaker paladin loses previously gained oath spells and instead gains the following Oathbreaker spells at the paladin levels listed."]),
    ("settable", 0, [["Paladin Level", "Spells"], ["3rd", "hellish rebuke, inflict wounds"], ["5th", "crown of madness, darkness"], ["9th", "animate dead, bestow curse"], ["13th", "blight, confusion"], ["17th", "contagion, dominate person"]]),
    ("repl", "or her. The target must make a Wisdom saving throw.", [{"head": "Channel Divinity"}, "An Oathbreaker paladin of 3rd level or higher gains the following two Channel Divinity options.",
        "Control Undead. As an action, the paladin targets one undead creature he or she can see within 30 feet of him or her. The target must make a Wisdom saving throw. On a failed save, the target must obey the paladin's commands for the next 24 hours, or until the paladin uses this Channel Divinity option again. An undead whose challenge rating is equal to or greater than the paladin's level is immune to this effect."]),
    ("drop", "On a failed save, the target must obey"),
    ("repl", "f\\t 18th level", ["At 18th level, the range of this aura increases to 30 feet."]),
    ("sub", "piercing, sand slashing", "piercing, and slashing"), ("sub", "3d10 +.the paladin's", "3d10 + the paladin's"),
    ("repl", "A paladin who breaks his or her sacred oath a second time", [{"head": "Oathbreaker Atonement"}, "If you allow a player to choose the Oathbreaker option, you can later allow the paladin to atone and become a true paladin once more.",
        "The paladin who wishes to atone must first shed his or her evil alignment and demonstrate this alignment change through words and deeds. Having done so, the paladin loses all Oathbreaker features and must choose a deity and a sacred oath. (With your permission, the player can select a different deity or sacred oath than the character had previously.) However, the paladin doesn't gain the class features specific to that sacred oath until he or she completes some kind of dangerous quest or trial, as determined by the DM.",
        "A paladin who breaks his or her sacred oath a second time can become an oathbreaker once more, but can't atone."]),
]
for _k, _subs in {
    "dmg-world-government": [("wizar.ds", "wizards")],
    "dmg-faction-renown": [("becoming -friendly", "becoming friendly")],
    "dmg-magic-in-your-world": [("an.argument", "an argument")],
    "dmg-creating-a-campaign": [("after \u00b7eek", "after week")],
    "dmg-tracking-time": [("national:estivals", "national festivals"), ("a:nonarch", "a monarch")],
    "dmg-ending-a-campaign": [("as r.he basis", "as the basis")],
    "dmg-tiers-of-play": [("Events.need", "Events need")],
    "dmg-campaign-events": [("\u00b7world, after all", "world, after all")],
}.items():
    OPS[_k] = OPS.get(_k, []) + [("sub", a, b) for a, b in _subs]
