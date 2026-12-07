"""The class tables, levels 1-20, for the Wiki's class pages (docs/wiki-complete.md task 5, 2026-12-05).
Typed off the page images (reference/books/tables610/*.png: PHB p47 Barbarian … p113 Wizard, p75 Eldritch Knight,
p98 Arcane Trickster; TCE p10 Artificer). Writes src/data/classTables.json.

  python scripts/classtables.py          (write, and compare levels 11-20 with the scan's text layer)

Levels 1-10 are also checked against data2014/tables.ts by src/classTables.test.ts.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

ROOT = Path(__file__).resolve().parent.parent
ASI = "Ability Score Improvement"
ORD = ["", "1st", "2nd", "3rd"] + [f"{n}th" for n in range(4, 21)]
PB = [0, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6]
D = "—"

FULL = ["2", "3", "4 2", "4 3", "4 3 2", "4 3 3", "4 3 3 1", "4 3 3 2", "4 3 3 3 1", "4 3 3 3 2", "4 3 3 3 2 1", "4 3 3 3 2 1",
        "4 3 3 3 2 1 1", "4 3 3 3 2 1 1", "4 3 3 3 2 1 1 1", "4 3 3 3 2 1 1 1", "4 3 3 3 2 1 1 1 1", "4 3 3 3 3 1 1 1 1",
        "4 3 3 3 3 2 1 1 1", "4 3 3 3 3 2 2 1 1"]
HALF = ["", "2", "3", "3", "4 2", "4 2", "4 3", "4 3", "4 3 2", "4 3 2", "4 3 3", "4 3 3", "4 3 3 1", "4 3 3 1", "4 3 3 2", "4 3 3 2",
        "4 3 3 3 1", "4 3 3 3 1", "4 3 3 3 2", "4 3 3 3 2"]
ARTI = ["2", "2", "3", "3", "4 2", "4 2", "4 3", "4 3", "4 3 2", "4 3 2", "4 3 3", "4 3 3", "4 3 3 1", "4 3 3 1", "4 3 3 2", "4 3 3 2",
        "4 3 3 3 1", "4 3 3 3 1", "4 3 3 3 2", "4 3 3 3 2"]
THIRD = ["2", "3", "3", "3", "4 2", "4 2", "4 2", "4 3", "4 3", "4 3", "4 3 2", "4 3 2", "4 3 2", "4 3 3", "4 3 3", "4 3 3", "4 3 3 1", "4 3 3 1"]


def slots(s, n):
    v = s.split()
    return v + [D] * (n - len(v))


def nums(s):
    return [x for x in s.split(",")]


TABLES = {
    "barbarian": dict(book="PHB14", page=47, title="The Barbarian", extra=["Rages", "Rage Damage"], features=[
        "Rage, Unarmored Defense", "Reckless Attack, Danger Sense", "Primal Path", ASI, "Extra Attack, Fast Movement", "Path feature",
        "Feral Instinct", ASI, "Brutal Critical (1 die)", "Path feature", "Relentless Rage", ASI, "Brutal Critical (2 dice)",
        "Path feature", "Persistent Rage", ASI, "Brutal Critical (3 dice)", "Indomitable Might", ASI, "Primal Champion"],
        cols=[nums("2,2,3,3,3,4,4,4,4,4,4,5,5,5,5,5,6,6,6,Unlimited"), nums("+2,+2,+2,+2,+2,+2,+2,+2,+3,+3,+3,+3,+3,+3,+3,+4,+4,+4,+4,+4")]),
    "bard": dict(book="PHB14", page=53, title="The Bard", extra=["Cantrips Known", "Spells Known"], slots=(FULL, 9), features=[
        "Spellcasting, Bardic Inspiration (d6)", "Jack of All Trades, Song of Rest (d6)", "Bard College, Expertise", ASI,
        "Bardic Inspiration (d8), Font of Inspiration", "Countercharm, Bard College feature", D, ASI, "Song of Rest (d8)",
        "Bardic Inspiration (d10), Expertise, Magical Secrets", D, ASI, "Song of Rest (d10)", "Magical Secrets, Bard College feature",
        "Bardic Inspiration (d12)", ASI, "Song of Rest (d12)", "Magical Secrets", ASI, "Superior Inspiration"],
        cols=[nums("2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4"), nums("4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22")]),
    "cleric": dict(book="PHB14", page=57, title="The Cleric", extra=["Cantrips Known"], slots=(FULL, 9), features=[
        "Spellcasting, Divine Domain", "Channel Divinity (1/rest), Divine Domain feature", D, ASI, "Destroy Undead (CR 1/2)",
        "Channel Divinity (2/rest), Divine Domain feature", D, "Ability Score Improvement, Destroy Undead (CR 1), Divine Domain feature",
        D, "Divine Intervention", "Destroy Undead (CR 2)", ASI, D, "Destroy Undead (CR 3)", D, ASI,
        "Destroy Undead (CR 4), Divine Domain feature", "Channel Divinity (3/rest)", ASI, "Divine Intervention improvement"],
        cols=[nums("3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5")]),
    "druid": dict(book="PHB14", page=65, title="The Druid", extra=["Cantrips Known"], slots=(FULL, 9), features=[
        "Druidic, Spellcasting", "Wild Shape, Druid Circle", D, "Wild Shape improvement, Ability Score Improvement", D,
        "Druid Circle feature", D, "Wild Shape improvement, Ability Score Improvement", D, "Druid Circle feature", D, ASI, D,
        "Druid Circle feature", D, ASI, D, "Timeless Body, Beast Spells", ASI, "Archdruid"],
        cols=[nums("2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4")]),
    "fighter": dict(book="PHB14", page=71, title="The Fighter", extra=[], features=[
        "Fighting Style, Second Wind", "Action Surge (one use)", "Martial Archetype", ASI, "Extra Attack", ASI,
        "Martial Archetype feature", ASI, "Indomitable (one use)", "Martial Archetype feature", "Extra Attack (2)", ASI,
        "Indomitable (two uses)", ASI, "Martial Archetype feature", ASI, "Action Surge (two uses), Indomitable (three uses)",
        "Martial Archetype feature", ASI, "Extra Attack (3)"], cols=[]),
    "monk": dict(book="PHB14", page=77, title="The Monk", before=["Martial Arts", "Ki Points", "Unarmored Movement"], extra=[], features=[
        "Unarmored Defense, Martial Arts", "Ki, Unarmored Movement", "Monastic Tradition, Deflect Missiles",
        "Ability Score Improvement, Slow Fall", "Extra Attack, Stunning Strike", "Ki-Empowered Strikes, Monastic Tradition feature",
        "Evasion, Stillness of Mind", ASI, "Unarmored Movement improvement", "Purity of Body", "Monastic Tradition feature", ASI,
        "Tongue of the Sun and Moon", "Diamond Soul", "Timeless Body", ASI, "Monastic Tradition feature", "Empty Body", ASI,
        "Perfect Self"],
        cols=[["1d4"] * 4 + ["1d6"] * 6 + ["1d8"] * 6 + ["1d10"] * 4, [D] + [str(n) for n in range(2, 21)],
              [D] + ["+10 ft."] * 4 + ["+15 ft."] * 4 + ["+20 ft."] * 4 + ["+25 ft."] * 4 + ["+30 ft."] * 3]),
    "paladin": dict(book="PHB14", page=83, title="The Paladin", extra=[], slots=(HALF, 5), features=[
        "Divine Sense, Lay on Hands", "Fighting Style, Spellcasting, Divine Smite", "Divine Health, Sacred Oath", ASI,
        "Extra Attack", "Aura of Protection", "Sacred Oath feature", ASI, D, "Aura of Courage", "Improved Divine Smite", ASI, D,
        "Cleansing Touch", "Sacred Oath feature", ASI, D, "Aura improvements", ASI, "Sacred Oath feature"], cols=[]),
    "ranger": dict(book="PHB14", page=90, title="The Ranger", extra=["Spells Known"], slots=(HALF, 5), features=[
        "Favored Enemy, Natural Explorer", "Fighting Style, Spellcasting", "Ranger Archetype, Primeval Awareness", ASI,
        "Extra Attack", "Favored Enemy and Natural Explorer improvements", "Ranger Archetype feature",
        "Ability Score Improvement, Land's Stride", D, "Natural Explorer improvement, Hide in Plain Sight",
        "Ranger Archetype feature", ASI, D, "Favored Enemy improvement, Vanish", "Ranger Archetype feature", ASI, D,
        "Feral Senses", ASI, "Foe Slayer"],
        cols=[nums("—,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11")]),
    "rogue": dict(book="PHB14", page=95, title="The Rogue", before=["Sneak Attack"], extra=[], features=[
        "Expertise, Sneak Attack, Thieves' Cant", "Cunning Action", "Roguish Archetype", ASI, "Uncanny Dodge", "Expertise",
        "Evasion", ASI, "Roguish Archetype feature", ASI, "Reliable Talent", ASI, "Roguish Archetype feature", "Blindsense",
        "Slippery Mind", ASI, "Roguish Archetype feature", "Elusive", ASI, "Stroke of Luck"],
        cols=[[f"{(n + 1) // 2}d6" for n in range(1, 21)]]),
    "sorcerer": dict(book="PHB14", page=100, title="The Sorcerer", before=["Sorcery Points"], extra=["Cantrips Known", "Spells Known"],
        slots=(FULL, 9), features=[
        "Spellcasting, Sorcerous Origin", "Font of Magic", "Metamagic", ASI, D, "Sorcerous Origin feature", D, ASI, D, "Metamagic",
        D, ASI, D, "Sorcerous Origin feature", D, ASI, "Metamagic", "Sorcerous Origin feature", ASI, "Sorcerous Restoration"],
        cols=[[D] + [str(n) for n in range(2, 21)], nums("4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6"),
              nums("2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15")]),
    "warlock": dict(book="PHB14", page=106, title="The Warlock", extra=["Cantrips Known", "Spells Known", "Spell Slots", "Slot Level", "Invocations Known"],
        features=[
        "Otherworldly Patron, Pact Magic", "Eldritch Invocations", "Pact Boon", ASI, D, "Otherworldly Patron feature", D, ASI, D,
        "Otherworldly Patron feature", "Mystic Arcanum (6th level)", ASI, "Mystic Arcanum (7th level)", "Otherworldly Patron feature",
        "Mystic Arcanum (8th level)", ASI, "Mystic Arcanum (9th level)", D, ASI, "Eldritch Master"],
        cols=[nums("2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4"), nums("2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15"),
              nums("1,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4"), ["1st", "1st", "2nd", "2nd", "3rd", "3rd", "4th", "4th"] + ["5th"] * 12,
              nums("—,2,2,2,3,3,4,4,5,5,5,6,6,6,7,7,7,8,8,8")]),
    "wizard": dict(book="PHB14", page=113, title="The Wizard", extra=["Cantrips Known"], slots=(FULL, 9), features=[
        "Spellcasting, Arcane Recovery", "Arcane Tradition", D, ASI, D, "Arcane Tradition feature", D, ASI, D,
        "Arcane Tradition feature", D, ASI, D, "Arcane Tradition feature", D, ASI, D, "Spell Mastery", ASI, "Signature Spell"],
        cols=[nums("3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5")]),
    "artificer": dict(book="TCE", page=10, title="The Artificer", extra=["Infusions Known", "Infused Items", "Cantrips Known"], slots=(ARTI, 5),
        features=[
        "Magical Tinkering, Spellcasting", "Infuse Item", "Artificer Specialist, The Right Tool for the Job", ASI,
        "Artificer Specialist feature", "Tool Expertise", "Flash of Genius", ASI, "Artificer Specialist feature", "Magic Item Adept",
        "Spell-Storing Item", ASI, D, "Magic Item Savant", "Artificer Specialist feature", ASI, D, "Magic Item Master", ASI, "Soul of Artifice"],
        cols=[nums("—,4,4,4,4,6,6,6,6,8,8,8,8,10,10,10,10,12,12,12"), nums("—,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,6,6,6"),
              nums("2,2,2,2,2,2,2,2,2,3,3,3,3,4,4,4,4,4,4,4")]),
}
# Subclass spellcasting tables (levels 3-20 of the class)
SUBTABLES = {
    "sub:fighter:eldritchKnight": dict(book="PHB14", page=75, title="Eldritch Knight Spellcasting", level="Fighter Level",
        cols=[nums("2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3"), nums("3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13")]),
    "sub:rogue:arcaneTrickster": dict(book="PHB14", page=98, title="Arcane Trickster Spellcasting", level="Rogue Level",
        cols=[nums("3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4"), nums("3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13")]),
}
GROUP = "—Spell Slots per Spell Level—"


def build():
    out = {}
    for cid, t in TABLES.items():
        before = t.get("before", [])
        head = ["Level", "Proficiency Bonus"] + before + ["Features"] + t["extra"]
        n_slots = t["slots"][1] if "slots" in t else 0
        head += ORD[1 : n_slots + 1]
        rows = []
        for lv in range(1, 21):
            vals = [c[lv - 1] for c in t["cols"]]
            row = [ORD[lv], f"+{PB[lv]}"] + vals[: len(before)] + [t["features"][lv - 1]] + vals[len(before) :]
            if n_slots:
                row += slots(t["slots"][0][lv - 1], n_slots)
            rows.append(row)
        assert all(len(r) == len(head) for r in rows), cid
        out[f"class:{cid}"] = {"book": t["book"], "page": t["page"], "title": t["title"], "group": GROUP if n_slots else None,
                               "groupFrom": len(head) - n_slots if n_slots else None, "head": head, "rows": rows}
    for key, t in SUBTABLES.items():
        head = [t["level"], "Cantrips Known", "Spells Known", "1st", "2nd", "3rd", "4th"]
        rows = [[ORD[lv], t["cols"][0][lv - 3], t["cols"][1][lv - 3]] + slots(THIRD[lv - 3], 4) for lv in range(3, 21)]
        out[key] = {"book": t["book"], "page": t["page"], "title": t["title"], "group": GROUP, "groupFrom": 3, "head": head, "rows": rows}
    return out


def check_text_layer(tables):
    """Every row against the scan's text layer: the numbers printed at the height of that row's level label ("11th"),
    within the table's half of the page when the table takes one column. Levels 1-10 are checked against
    data2014/tables.ts as well (src/classTables.test.ts)."""
    import pymupdf as fitz

    docs = {"PHB14": (fitz.open(str(ROOT / "reference/books/PHB2014.pdf")), -6), "TCE": (fitz.open(str(ROOT / "reference/books/TCE.pdf")), 1)}
    bad = 0
    for key, t in tables.items():
        d, off = docs[t["book"]]
        pg = d[t["page"] + off - 1]
        words = pg.get_text("words")
        mid = pg.rect.width / 2
        full = len(t["head"]) > 7
        for row in t["rows"]:
            lv = row[0]
            labels = [w for w in words if w[4] == lv]
            if not labels:
                print(f"{key} {lv}: label not in the text layer")
                bad += 1
                continue
            lab = min(labels, key=lambda w: w[0])  # the level column is the table's leftmost
            yc = (lab[1] + lab[3]) / 2
            left_half = lab[0] < mid
            band = [w for w in words if abs((w[1] + w[3]) / 2 - yc) < 3.5 and w is not lab
                    and (full or (w[2] < mid + 20 if left_half else w[0] > mid - 20)) and w[0] >= lab[0] - 2]
            theirs = sorted(re.findall(r"\d+", " ".join(w[4] for w in band)))
            feat_i = t["head"].index("Features") if "Features" in t["head"] else -1
            ours_cells = [c for i, c in enumerate(row) if i and i != feat_i]
            ours = sorted(re.findall(r"\d+", " ".join(ours_cells)))
            # numbers inside the feature text ("Brutal Critical (2 dice)") are on the row too, maybe on its second line
            for n in re.findall(r"\d+", row[feat_i]) if feat_i >= 0 else []:
                if n in theirs:
                    theirs.remove(n)
            if ours != theirs:
                print(f"{key} {lv}: ours {ours} | scan {theirs}")
                bad += 1
    print("rows that differ from the text layer:", bad)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    t = build()
    (ROOT / "src/data/classTables.json").write_text(json.dumps(t, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(t), "tables -> src/data/classTables.json")
    check_text_layer(t)
