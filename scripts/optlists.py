"""The warlock's Eldritch Invocations (PHB, Xanathar's, Tasha's) and the artificer's infusions (Tasha's), read from the PDFs
line by line like the class text (scripts/phbpages.py) and written to scripts/out/optlists.json as parts:
{"warlock": [...], "artificer": [...]}. classtyped.py appends them to class:warlock and class:artificer.
Run: python scripts/optlists.py [--show]"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402
import classtext  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "scripts/out/optlists.json"
HEADS = {"h2", "h3", "h4"}


def read(book, pages, start, stop=None):
    """Lines of the pages from the heading `start` to the heading `stop` (or the last page's end), as parts."""
    part, on = [], False
    for pg in pages:
        for k, t, y, ind in phbpages.page_lines(pg, book):
            if not on:
                if k in HEADS and re.sub(r"\W", "", t).lower() == re.sub(r"\W", "", start).lower():
                    on = True
                    part.append(("h2", t, False, pg))
                continue
            if stop and k in HEADS and re.sub(r"\W", "", t).lower() == re.sub(r"\W", "", stop).lower():
                return part
            if k in ("feat",) and book == "TCE" and not re.match(r"^\d", t):
                k = "text"
            if re.match(r"^(Prerequisites?|Item):", t):
                k = "feat"
            part.append((k, t, ind, pg))
    return part


def build(part, drop_first_head=True):
    parts = classtext.paragraphs([(k, t, ind, pdf) for k, t, ind, pdf in part], HEADS)
    out = []
    for x in parts:
        if isinstance(x, dict) and "head" in x:
            out.append(x)
        elif isinstance(x, str) and x.startswith("Prerequisite"):
            out.append({"note": x})
        else:
            out.append(x)
    return out


FIXES = [  # slips of the scan, each checked against the books' other text or the page image
    ("Bookof", "Book of"), ("ofthe", "of the"), ("ofmovement", "of movement"), ("eldritcli", "eldritch"), ("w ill-", "will-"),
    ("Ghostly Gaza", "Ghostly Gaze"), ("ha·s", "has"), ("vanisheμ.", "vanishes,"), ("without expending a", "without expending a spell slot."),
    ("lnvocations", "Invocations"), ("invo~ cation", "invocation"), ("waru lock", "warlock"), ("teler port", "teleport"), ("ofjumping", "of jumping"),
    ("winter/ands", "winterlands"), ("a + bonus", "a +1 bonus"),
]


def fix_text(x):
    if isinstance(x, str):
        for a, b in FIXES:
            x = x.replace(a, b)
        x = re.sub(r"\+ (\d)", r"+\1", x)
        return x
    if isinstance(x, dict):
        return {k: fix_text(v) if isinstance(v, (str, dict)) else [fix_text(r) if isinstance(r, str) else [fix_text(c) for c in r] for r in v] if k == "table" else [fix_text(l) for l in v] if k == "block" else v for k, v in x.items()}
    return x


def suspects(parts):
    from textcheck import book_word

    seen = set()
    for x in parts:
        t = x if isinstance(x, str) else " ".join(v for v in x.values() if isinstance(v, str))
        for w in re.findall(r"[A-Za-z][A-Za-z'’-]*", t):
            lw = w.lower().strip("'’-")
            if lw and not book_word(lw) and lw not in seen:
                seen.add(lw)
                print("   ?", w, "|", t[max(0, t.find(w) - 25): t.find(w) + 30])


TABLES = {  # Replicable Items, TCE page 23 (images checked; the 10th-level rows from the scan, one reading)
    "2nd": [("Alchemy jug", "No"), ("Bag of holding", "No"), ("Cap of water breathing", "No"), ("Goggles of night", "No"), ("Rope of climbing", "No"), ("Sending stones", "No"), ("Wand of magic detection", "No"), ("Wand of secrets", "No")],
    "6th": [("Boots of elvenkind", "No"), ("Cloak of elvenkind", "Yes"), ("Cloak of the manta ray", "No"), ("Eyes of charming", "Yes"), ("Gloves of thievery", "No"), ("Lantern of revealing", "No"), ("Pipes of haunting", "No"), ("Ring of water walking", "No")],
    "10th": [(n, "Yes") for n in ["Boots of striding and springing", "Boots of the winterlands", "Bracers of archery", "Brooch of shielding", "Cloak of protection", "Eyes of the eagle", "Gauntlets of ogre power", "Gloves of missile snaring", "Gloves of swimming and climbing", "Hat of disguise", "Headband of intellect", "Helm of telepathy", "Medallion of thoughts", "Necklace of adaptation", "Periapt of wound closure", "Pipes of the sewers"]] + [("Quiver of Ehlonna", "No")] + [(n, "Yes") for n in ["Ring of jumping", "Ring of mind shielding", "Slippers of spider climbing", "Winged boots"]],
    "14th": [("Amulet of health", "Yes"), ("Belt of hill giant strength", "Yes"), ("Boots of levitation", "Yes"), ("Boots of speed", "Yes"), ("Bracers of defense", "Yes"), ("Cloak of the bat", "Yes"), ("Dimensional shackles", "No"), ("Gem of seeing", "Yes"), ("Horn of blasting", "No"), ("Ring of free action", "Yes"), ("Ring of protection", "Yes"), ("Ring of the ram", "Yes")],
}
MINUS = "−"
HOMUNCULUS = [
    "Homunculus Servant", "Tiny construct", "Armor Class 13 (natural armor)",
    "Hit Points 1 + your Intelligence modifier + your artificer level (the homunculus has a number of Hit Dice [d4s] equal to your artificer level)",
    "Speed 20 ft., fly 30 ft.", f"STR 4 ({MINUS}3) · DEX 15 (+2) · CON 12 (+1) · INT 10 (+0) · WIS 10 (+0) · CHA 7 ({MINUS}2)",
    "Saving Throws Dex +2 plus PB", "Skills Perception +0 plus PB × 2, Stealth +2 plus PB",
    "Damage Immunities poison", "Condition Immunities exhaustion, poisoned",
    "Senses darkvision 60 ft., passive Perception 10 + (PB × 2)", "Languages understands the languages you speak",
    "Challenge — Proficiency Bonus (PB) equals your bonus",
    "Evasion. If the homunculus is subjected to an effect that allows it to make a Dexterity saving throw to take only half damage, it instead takes no damage if it succeeds on the saving throw, and only half damage if it fails. It can't use this trait if it's incapacitated.",
    "Actions", "Force Strike. Ranged Weapon Attack: your spell attack modifier to hit, range 30 ft., one target you can see. Hit: 1d4 + PB force damage.",
    "Reactions", "Channel Magic. The homunculus delivers a spell you cast that has a range of touch. The homunculus must be within 120 feet of you.",
]


def merge_wrapped(parts):
    """A note (Prerequisite / Item) that wrapped onto a second line: the lowercase start of the next paragraph belongs to it."""
    out = []
    for x in parts:
        if isinstance(x, str) and x[:1].islower() and out and isinstance(out[-1], dict) and "note" in out[-1]:
            m = re.match(r"^(.*?(?:feature|curses|property)|.*?attunement\))(?:\s+(?=[A-Z])|$)(.*)$", x)
            left, rest = (m.group(1), m.group(2)) if m else (x, "")
            n = out[-1]["note"]
            out[-1] = {"note": (n[:-1] + left) if n.endswith("-") else n + " " + left}
            if rest:
                out.append(rest)
        else:
            out.append(x)
    return out


def infusions(inf):
    inf = merge_wrapped(inf)
    # the Homunculus Servant stat block (page 22): from its second heading to the paragraph "The homunculus is friendly"
    i = [k for k, x in enumerate(inf) if x == {"head": "Homunculus Servant"}][1]
    j = next(k for k, x in enumerate(inf) if isinstance(x, str) and x.startswith("The homunculus is friendly"))
    inf[i:j] = [{"block": HOMUNCULUS}]
    # the four Replicable Items tables
    k = next(n for n, x in enumerate(inf) if isinstance(x, str) and x.startswith("In the tables, an item's entry"))
    n = 0
    while isinstance(inf[k + 1], str) and (inf[k + 1].startswith("Magic Item Attunement") or inf[k + 1].startswith("REPLICABLE")):
        del inf[k + 1]
        n += 1
    assert n == 5, n
    new = []
    for lvl, rows in TABLES.items():
        new += [{"head": f"Replicable Items ({lvl}-Level Artificer)"}, {"table": [["Magic Item", "Attunement"]] + [list(r) for r in rows]}]
    inf[k + 1 : k + 1] = new
    return inf


def assemble(phb, xge, tce, inf):
    phb, xge, tce = merge_wrapped(phb), merge_wrapped(xge), merge_wrapped(tce)
    warlock = phb + [{"head": "More Eldritch Invocations (Xanathar's Guide to Everything)"}] + xge[1:]
    warlock += [{"head": "More Eldritch Invocations (Tasha's Cauldron of Everything)"}] + tce[2:]
    return warlock, infusions(inf)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    phb = build(read("PHB", [104, 105], "Eldritch Invocations", "Wizard"))
    xge = build(read("XGE", [57, 58], "ELDRITCH INVOCATIONS"))
    tce = build(read("TCE", [71, 72], "ELDRITCH INVOCATION OPTIONS" if False else "ELDRITCH INVOCATION"))
    inf = build(read("TCE", [21, 22, 23, 24], "ARTIFICER INFUSIONS"))
    phb, xge, tce, inf = [[fix_text(x) for x in v] for v in (phb, xge, tce, inf)]
    for v in (phb, xge, tce, inf):
        suspects(v)
    warlock, artificer = assemble(phb, xge, tce, inf)
    OUT.write_text(json.dumps({"phb": phb, "xge": xge, "tce": tce, "infusions": inf, "warlock": warlock, "artificer": artificer}, ensure_ascii=False, indent=1), encoding="utf-8")
    for name, v in (("warlock", warlock), ("artificer", artificer)):
        print(f"== {name}: {len(v)} parts")
        if "--show" in sys.argv:
            for x in v:
                print("  ", json.dumps(x, ensure_ascii=False)[:150])
