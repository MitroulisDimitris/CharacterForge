"""Wiki task 8.6: Xanathar's DM tools from the text copy of the book (reference/books/XGE.full.txt; prose and dice are clean, tables mostly are not).
SECTIONS: (page id, name, printed page, first txt line, last+1 txt line); build_pages() -> {id: page}; rulebook_dmg2.fix_dmg2 adds them and applies the per-page
FIXES (rulebook_dmg2_fixes.py: typed tables from the page images, joins, subs)."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import txtbook  # noqa: E402

TXT = Path(__file__).resolve().parent.parent / "reference/books/XGE.full.txt"
CHAPTER = "DM Tools (Xanathar's)"
SECTIONS = [
    ("xge-encounter-building", "Encounter Building (Xanathar's)", 88, 13836, 14370),
    ("xge-quick-matchups", "Quick Matchups", 91, 14370, 14430),
    ("xge-random-encounters", "Random Encounters: A World of Possibilities", 92, 14430, 14497),
    ("xge-traps-revisited", "Traps Revisited", 113, 19733, 19748),
    ("xge-simple-traps", "Simple Traps", 113, 19748, 19847),
    ("xge-example-simple-traps", "Example Simple Traps", 114, 19847, 20130),
    ("xge-designing-simple-traps", "Designing Simple Traps", 115, 20130, 20486),
    ("xge-complex-traps", "Complex Traps (Xanathar's)", 118, 20486, 20614),
    ("xge-example-complex-traps", "Example Complex Traps", 118, 20614, 20998),
    ("xge-designing-complex-traps", "Designing Complex Traps", 121, 20998, 21274),
    ("xge-defeating-complex-traps", "Defeating Complex Traps", 123, 21274, 21376),
    ("xge-downtime-revisited", "Downtime Revisited", 123, 21376, 21407),
    ("xge-rivals", "Rivals", 123, 21407, 21731),
    ("xge-downtime-activities", "Downtime Activities (Xanathar's)", 125, 21731, 21882),
    ("xge-buying-a-magic-item", "Buying a Magic Item", 126, 21882, 21954),
    ("xge-carousing", "Carousing (Xanathar's)", 126, 21954, 22189),
    ("xge-crafting-an-item", "Crafting an Item", 128, 22189, 22403),
    ("xge-crime", "Crime", 130, 22403, 22494),
    ("xge-gambling", "Gambling", 130, 22494, 22587),
    ("xge-pit-fighting", "Pit Fighting", 131, 22587, 22663),
    ("xge-relaxation", "Relaxation", 131, 22663, 22693),
    ("xge-religious-service", "Religious Service", 131, 22693, 22797),
    ("xge-research", "Research", 132, 22797, 22912),
    ("xge-scribing-a-spell-scroll", "Scribing a Spell Scroll", 133, 22912, 22982),
    ("xge-selling-a-magic-item", "Selling a Magic Item (Xanathar's)", 133, 22982, 23035),
    ("xge-training", "Training (Xanathar's)", 134, 23035, 23062),
    ("xge-work", "Work", 134, 23062, 23167),
    ("xge-awarding-magic-items", "Awarding Magic Items", 135, 23167, 23410),
    ("xge-magic-item-tables", "Magic Item Tables (Xanathar's)", 140, 24091, 25180),
    ("xge-recharging-without-a-dawn", "Recharging without a Dawn", 145, 25180, 25198),
    ("xge-shared-campaigns", "Appendix A: Shared Campaigns", 172, 30022, 30116),
    ("xge-shared-designing", "Shared Campaigns: Designing Adventures", 172, 30116, 30219),
    ("xge-shared-characters", "Shared Campaigns: Character Creation and Advancement", 173, 30219, 30345),
    ("xge-shared-treasure", "Shared Campaigns: Individual Treasure", 174, 30345, 30542),
]


LABELS = r"Trigger|Effect|Countermeasures|Initiative|Active Elements?|Dynamic Elements?|Constant Elements?|Level and Threat|Resources|Resolution|Goals|Assets|Plans|Magic Weapon|Random Properties|Crafting Magic Items|Brewing Potions of Healing|Complications"


def split_runins(parts):
    """A paragraph the text copy ran together ("... Trigger. A creature ... Effect. The trap ...") is cut before each run-in label."""
    out = []
    for x in parts:
        if isinstance(x, str):
            for piece in re.split(r"(?<=[.!?”\"]) (?=(?:%s)\. [A-Z])" % LABELS, x):
                out.append(piece)
        else:
            out.append(x)
    return out


def tidy(parts):
    out = []
    for x in parts:
        if isinstance(x, str):
            out.append(x.replace("’", "'").replace("‘", "'"))
        elif "head" in x:
            h = re.sub(r"^\w*hapter 2 \| Dungeon Master.{0,3}s?\.? ?Tools\s*", "", x["head"].replace("’", "'"), flags=re.I).strip()
            if h:
                out.append({"head": h})
        else:
            out.append(x)
    return out


def build_pages():
    L = TXT.read_text(encoding="utf-8", errors="replace").split("\n")
    res = {}
    for pid, name, page, a, b in SECTIONS:
        parts = txtbook.parts_of(L, a - 1, b - 1)
        if parts and isinstance(parts[0], dict) and "head" in parts[0]:
            parts = parts[1:]  # the first heading is the page's name
        parts = [re.sub(r"(?<=\d)[—-](?=\d)", "–", x) if isinstance(x, str) else x for x in parts]
        parts = [re.sub(r"Macic|MaGcIc", "Magic", x) if isinstance(x, str) else ({"head": re.sub(r"Macic", "Magic", x["head"])} if "head" in x else x) for x in parts]
        parts = tidy(parts)
        parts = split_runins(parts)
        res[pid] = {"left": [], "id": pid, "name": name, "chapter": CHAPTER, "under": None, "book": "XGE", "page": page, "text": parts}
    res.update(names_pages())
    res.update(encounter_pages())
    return res


def encounter_pages():
    """The random encounter tables by terrain (xge86_enc.py reads them from the page scans)."""
    import xge86_enc as EN

    by = {}
    for t in EN.final_tables():
        terrain = t["title"].split(" Encounters")[0]
        by.setdefault(terrain, []).append(t)
    out = {}
    for terrain, ts in by.items():
        pid = "xge-enc-" + terrain.lower()
        text = []
        for t in ts:
            if t["flags"]:
                raise SystemExit(f"encounter table {t['title']!r}: {t['flags']}")
            text += [{"head": t["title"]}, {"table": [["d100", "Encounter"]] + [[r, x] for r, x in t["rows"]]}]
        out[pid] = {"left": [], "id": pid, "name": f"{terrain} Encounters", "chapter": CHAPTER, "under": None, "book": "XGE", "page": ts[0]["pdf"] - 1, "text": text}
    return out


def names_pages():
    """Appendix B: the d100 name lists (xge86_names.py reads them from the page scans; xge86_names_fix.py has the hand fixes)."""
    import xge86_names as N
    import xge86_names_fix as F

    intro = [
        "Some players and DMs have a knack for coming up with character names on the fly, while others find that task more of a challenge. The tables in this appendix are designed to make life easier for both kinds of people, whether you're naming a player character, a nonplayer character, a monster, or even a place.",
        "Each table contains names that are associated with a nonhuman character race in the Player's Handbook or a real-world ethnic or language group, with a focus on groups from antiquity and the Middle Ages. You can select from the possibilities here, or use dice to determine a name.",
        "Even though names are associated with races in this appendix, a character might not have a name from their own race. For instance, a half-orc might have grown up among dwarves and have a dwarven name. Or, as DM, you might decide that dragonborn in your campaign have a culture reminiscent of ancient Rome and therefore use Roman names, rather than the dragonborn names suggested here.",
    ]
    groups = {"xge-names-nonhuman": [], "xge-names-human": []}
    for h, ns, _ in N.names_lists():
        k = N.key(h)
        names = F.fixed(k, ns)
        if len(names) != 50:
            raise SystemExit(f"names list {h!r} has {len(names)} names")
        title = re.sub(r"\s+", " ", h.replace(",", ", ")).strip().title().replace("Half-Orc", "Half-Orc").replace("Niger-Congo", "Niger-Congo")
        title = re.sub(r"(Female|Male|Child|Family|Clan|Virtue)$", lambda m: m.group(1), title)
        title = re.sub(r"(Elf, (?:Female|Male))(Adult)", r" ", title).replace("Femaleadult", "Female Adult").replace("Maleadult", "Male Adult")
        rows = [["d100", "Name"]] + [["%02d–%02d" % (2 * i + 1, (2 * i + 2) % 100), n] for i, n in enumerate(names)]
        groups["xge-names-human" if k.startswith(("ARABIC", "CELTIC", "CHINESE", "EGYPTIAN", "ENGLISH", "FRENCH", "GERMAN", "GREEK", "INDIAN", "JAPANESE", "MESOAMERICAN", "NIGERCONGO", "NORSE", "POLYNESIAN", "ROMAN", "SLAVIC", "SPANISH")) else "xge-names-nonhuman"].append(({"head": title}, {"table": rows}))
    out = {}
    for pid, name, page in (("xge-names-nonhuman", "Appendix B: Nonhuman Names", 175), ("xge-names-human", "Appendix B: Human Names", 183)):
        text = ([*intro] if pid == "xge-names-nonhuman" else [])
        for hd, tb in groups[pid]:
            text += [hd, tb]
        out[pid] = {"left": [], "id": pid, "name": name, "chapter": CHAPTER, "under": None, "book": "XGE", "page": page, "text": text}
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for pid, p in build_pages().items():
        print(pid, len(p["text"]))
