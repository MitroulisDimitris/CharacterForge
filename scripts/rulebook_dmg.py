"""Tables and sidebars of the DMG (and one Tasha's) pages that the PDF's text layer jumbled (rulebook.py build_all). Table text is taken from
the book's text file (reference/books/DMG.md reads these in order) or typed from the page image (Speed Factor Initiative Modifiers)."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MINUS = "−"


def md_blob(start, stop):
    md = (ROOT / "reference/books/DMG.md").read_text(encoding="utf-8").split("\n")
    i = next(n for n, l in enumerate(md) if l.startswith(start))
    j = next(n for n, l in enumerate(md) if n > i and l.startswith(stop))
    return re.sub(r"\s+", " ", " ".join(l for l in md[i:j] if l.strip() and not l.startswith("## Page")))


def by_labels(blob, labels):
    """Rows "label text" in a run-on string (the first row has no label): each label is searched after the previous one."""
    starts, pos = [0], 0
    for lab in labels[1:]:
        m = re.compile(r" %s (?=[A-Z])" % re.escape(lab)).search(blob, pos)
        starts.append(m.start())
        pos = m.end()
    rows = []
    for k, lab in enumerate(labels):
        a = starts[k] + (0 if k == 0 else len(lab) + 2)
        b = starts[k + 1] if k + 1 < len(labels) else len(blob)
        rows.append([lab, blob[a:b].strip()])
    return rows


def fix_dmg(res):
    # --- Proficiency dice (the 13th-16th row is lost in the text layer, its numbers read +5 and 1d10 in the second reading)
    p = res["proficiency-dice"]["text"]
    i = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("Level Proficiency Bonus Proficiency Die"))
    p[i] = {"table": [["Level", "Proficiency Bonus", "Proficiency Die"], ["1st–4th", "+2", "1d4"], ["5th–8th", "+3", "1d6"], ["9th–12th", "+4", "1d8"], ["13th–16th", "+5", "1d10"], ["17th–20th", "+6", "1d12"]]}
    # --- Ability check proficiencies by class
    p = res["skill-variants"]["text"]
    i = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("Class Ability Check Barbarian"))
    classes = ["Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard"]
    blob, rows = p[i][len("Class Ability Check "):], []
    for k, c in enumerate(classes):
        a = blob.index(c) + len(c)
        b = blob.index(classes[k + 1]) if k + 1 < len(classes) else len(blob)
        rows.append([c, blob[a:b].strip()])
    p[i] = {"table": [["Class", "Ability Check"]] + rows}
    # --- Tasha's proficiency swaps
    p = res["customizing-your-origin"]["text"]
    i = next(n for n, x in enumerate(p) if isinstance(x, str) and "PROFICIENCY SWAPS" in x)
    p[i : i + 1] = [{"head": "Proficiency Swaps"}, {"table": [["Proficiency", "Replacement Proficiency"], ["Skill", "Skill"], ["Armor", "Simple/martial weapon or tool"], ["Simple weapon", "Simple weapon or tool"], ["Martial weapon", "Simple/martial weapon or tool"], ["Tool", "Tool or simple weapon"]]}]
    # --- Speed factor (page 271, typed from the image)
    p = res["initiative-variants"]["text"]
    k = next(n for n, x in enumerate(p) if isinstance(x, str) and "INITIATIVE ScoRE" in x)
    p[k] = {"head": "Initiative Score"}
    a = next(n for n, x in enumerate(p) if isinstance(x, dict) and x.get("head") == "Speed Factor Initiative Modifiers")
    b = next(n for n, x in enumerate(p) if isinstance(x, str) and "Don't apply the same modifier" in x)
    tail = p[b][p[b].index("Don't apply the same modifier"):]
    factor = {"table": [["Factor", "Initiative Modifier"], ["Spellcasting", "Subtract the spell's level"], ["Melee, heavy weapon", MINUS + "2"], ["Melee, light or finesse weapon", "+2"], ["Melee, two-handed weapon", MINUS + "2"], ["Ranged, loading weapon", MINUS + "5"]]}
    size = {"table": [["Creature Size", "Initiative Modifier"], ["Tiny", "+5"], ["Small", "+2"], ["Medium", "+0"], ["Large", MINUS + "2"], ["Huge", MINUS + "5"], ["Gargantuan", MINUS + "8"]]}
    p[a : b + 1] = [{"head": "Speed Factor Initiative Modifiers"}, factor, size, tail]
    # --- Lingering injuries (the sidebar of "Cleaving through creatures"), rows from the text file
    p = res["cleaving"]["text"]
    k = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("INJURIES"))
    p[k] = {"head": "Lingering Injuries"}
    p.insert(k + 1, "Damage normally leaves no lingering effects. This option introduces the potential for long-term injuries.")
    k = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("When it takes a critical hit"))
    p[k : k + 1] = ["• When it takes a critical hit", "• When it drops to 0 hit points but isn't killed outright", "• When it fails a death saving throw by 5 or more",
                    "To determine the nature of the injury, roll on the Lingering Injuries table. This table assumes a typical humanoid physiology, but you can adapt the results for creatures with different body types."]
    a = next(n for n, x in enumerate(p) if isinstance(x, dict) and x.get("head") == "Lingering Injuries" and n > k)
    b = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("Instead of using the effect described in the table"))
    blob = md_blob("LINGERING INJURIES d20 Injury", "## Page 273") if False else None
    md = (ROOT / "reference/books/DMG.md").read_text(encoding="utf-8").split("\n")
    s = next(n for n, l in enumerate(md) if l.startswith("LINGERING INJURIES d20 Injury"))
    e = next(n for n, l in enumerate(md) if n > s and l.startswith("## Page 273"))
    blob = re.sub(r"\s+", " ", " ".join(l for l in md[s + 1 : e] if l.strip()))
    rows = by_labels(blob, ["1", "2", "3", "4", "5-7", "8-10", "11-13", "14-16", "17-20"])
    rows[0][1] = rows[0][1]
    p[a : b] = [{"table": [["d20", "Injury"]] + [[r[0].replace("-", "–"), r[1]] for r in rows]}]
    # --- System shock
    p = res["massive-damage"]["text"]
    a = next(n for n, x in enumerate(p) if isinstance(x, str) and x.startswith("SYSTEM SHOCK"))
    b = len(p)
    texts = [p[a][len("SYSTEM SHOCK d10 Effect "):]] + [x for x in p[a + 1 : b] if isinstance(x, str) and not re.fullmatch(r"[\d-]+", x)]
    labels = ["1", "2–3", "4–5", "6–7", "8–10"]
    p[a:b] = [{"head": "System Shock"}, {"table": [["d10", "Effect"]] + [[labels[i], t] for i, t in enumerate(texts)]}]
    return res
