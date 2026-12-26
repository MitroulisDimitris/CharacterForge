"""Writes src/systems/dnd5e/data2014/spells69.ts: every 2014 spell of 6th to 9th level (PHB, Xanathar's, Tasha's) for
characters of levels 11-20 and the Wiki (docs/levels-11-20.md, 2026-12-26; first made for the Wiki, 2026-12-04).

  python scripts/spells69.py

- The 31 the SRD leaves out: names scripts/spells69-names.txt, stats from the book's own header lines
  (scripts/out/spelltext-raw.json, parsed by spells45.from_book), slips in HEAD_FIXES. Class lists read off the page
  images: PHB p207-211, XGE p147-149, TCE p105 (Spells table) and p30 (cleric). "@TCE" = only with Tasha's.
- The 82 of the SRD: stats and classes from public/srd-spells.json; the classes were compared with the PHB's list pages
  by script (2026-12-26: only Plane Shift differed, the PHB gives it to druids too).
- One-line summaries, saves, attacks and damage: scripts/spells69desc.py.
- Adds the SRD spells' full text to public/spell-text-2014.json (the characters' Spells tab reads it).
- Trap the Soul is on the PHB wizard list (p211) but the PHB has no description of it: left out.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import spells45  # noqa: E402
from spells45 import RAW, SRD, costly, detect, from_book, from_srd, ts  # noqa: E402
from spells69desc import ATTACK, DAMAGE, DESC, SAVE  # noqa: E402
from spelltextclean import srd_entry  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
NAMES = [l.split("|") for l in (ROOT / "scripts/spells69-names.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
ALIAS = json.loads((ROOT / "scripts/srd-alias.json").read_text(encoding="utf-8"))
TEXT_FILE = ROOT / "public/spell-text-2014.json"

LEVEL = {
    6: "Arcane Gate|Bones of the Earth|Create Homunculus|Druid Grove|Investiture of Flame|Investiture of Ice|Investiture of Stone|Investiture of Wind|Mental Prison|Primordial Ward|Scatter|Soul Cage|Tenser's Transformation|Summon Fiend|Tasha's Otherworldly Guise",
    7: "Crown of Stars|Power Word Pain|Temple of the Gods|Whirlwind|Dream of the Blue Veil",
    8: "Telepathy|Tsunami|Abi-Dalzim's Horrid Wilting|Illusory Dragon|Maddening Darkness|Mighty Fortress",
    9: "Power Word Heal|Invulnerability|Mass Polymorph|Psychic Scream|Blade of Disaster",
}
LISTS = {
    "bard": "Power Word Heal|Mass Polymorph|Psychic Scream|Dream of the Blue Veil",
    "cleric": "Temple of the Gods|Power Word Heal@TCE",
    "druid": "Tsunami|Bones of the Earth|Druid Grove|Investiture of Flame|Investiture of Ice|Investiture of Stone|Investiture of Wind|Primordial Ward|Whirlwind",
    "warlock": "Arcane Gate|Investiture of Flame|Investiture of Ice|Investiture of Stone|Investiture of Wind|Mental Prison|Scatter|Soul Cage|Crown of Stars|Power Word Pain|Maddening Darkness|Psychic Scream|Summon Fiend|Tasha's Otherworldly Guise|Dream of the Blue Veil|Blade of Disaster",
    "wizard": "Arcane Gate|Telepathy|Create Homunculus|Investiture of Flame|Investiture of Ice|Investiture of Stone|Investiture of Wind|Mental Prison|Scatter|Soul Cage|Tenser's Transformation|Crown of Stars|Power Word Pain|Whirlwind|Abi-Dalzim's Horrid Wilting|Illusory Dragon|Maddening Darkness|Mighty Fortress|Invulnerability|Mass Polymorph|Psychic Scream|Summon Fiend|Tasha's Otherworldly Guise|Dream of the Blue Veil|Blade of Disaster",
}
SORCERER = set("Arcane Gate|Investiture of Flame|Investiture of Ice|Investiture of Stone|Investiture of Wind|Mental Prison|Scatter|Crown of Stars|Power Word Pain|Whirlwind|Abi-Dalzim's Horrid Wilting|Mass Polymorph|Psychic Scream|Tasha's Otherworldly Guise|Dream of the Blue Veil|Blade of Disaster".split("|"))
# Tasha's expanded lists add these SRD spells to classes (TCE p27 bard, p30 cleric, p35 druid, p65 sorcerer, p70 warlock;
# read off the page images 2026-12-05).
TCE_SRD = {
    "Heroes' Feast": ["bard"], "Prismatic Spray": ["bard"], "Antipathy/Sympathy": ["bard"], "Prismatic Wall": ["bard"],
    "Sunbeam": ["cleric"], "Sunburst": ["cleric"],
    "Flesh to Stone": ["druid", "sorcerer"], "Symbol": ["druid"], "Incendiary Cloud": ["druid"],
    "Otiluke's Freezing Sphere": ["sorcerer"], "Demiplane": ["sorcerer"],
    "Gate": ["warlock"], "Weird": ["warlock"],
}

# Schools from the list pages (the scan garbles some level lines). None of these spells is a ritual.
SCHOOL = {
    "Arcane Gate": "conjuration", "Telepathy": "evocation", "Tsunami": "conjuration", "Power Word Heal": "evocation",
    "Bones of the Earth": "transmutation", "Create Homunculus": "transmutation", "Druid Grove": "abjuration", "Investiture of Flame": "transmutation",
    "Investiture of Ice": "transmutation", "Investiture of Stone": "transmutation", "Investiture of Wind": "transmutation", "Mental Prison": "illusion",
    "Primordial Ward": "abjuration", "Scatter": "conjuration", "Soul Cage": "necromancy", "Tenser's Transformation": "transmutation",
    "Crown of Stars": "evocation", "Power Word Pain": "enchantment", "Temple of the Gods": "conjuration", "Whirlwind": "evocation",
    "Abi-Dalzim's Horrid Wilting": "necromancy", "Illusory Dragon": "illusion", "Maddening Darkness": "evocation", "Mighty Fortress": "conjuration",
    "Invulnerability": "abjuration", "Mass Polymorph": "transmutation", "Psychic Scream": "enchantment",
    "Summon Fiend": "conjuration", "Tasha's Otherworldly Guise": "transmutation", "Dream of the Blue Veil": "conjuration", "Blade of Disaster": "conjuration",
}
# Header slips in the scan (checked on the pages).
HEAD_FIXES = {"Tasha's Otherworldly Guise": {"components": "V,S,M"}, "Primordial Ward": {"time": "1 action"}, "Crown of Stars": {"range": "Self"}, "Druid Grove": {"material": "mistletoe, which the spell consumes, that was harvested with a golden sickle under the light of a full moon"}}


# Classes the SRD file leaves out (PHB p208, the druid's 7th-level list).
SRD_CLASSES = {"Plane Shift": ["druid"]}
# Where the SRD file differs from the book's header: ranges without their area, durations and materials garbled.
SRD_FIXES = {
    "Sunbeam": {"range": "Self (60-ft. line)"}, "Prismatic Spray": {"range": "Self (60-ft. cone)"}, "Antimagic Field": {"range": "Self (10-ft. sphere)"},
    "Globe of Invulnerability": {"range": "Self (10-ft. radius)"}, "Control Weather": {"range": "Self (5-mile radius)"},
}


def norm_time(t):
    return {"1 action": "1A", "1 bonus action": "1BA", "1 reaction": "1R"}.get(t, t)


def clean_material(m):
    import re
    return re.sub(r"(\d)gp", r"\1 gp", re.sub(r"(tools|soils)-", r"\1: ", m).replace("runes-worth", "runes, worth")) if m else m


def entry(name, level, st, book, sorcerer, sorcerer_book, lists, text):
    e = {"name": name, "level": level, **{k: v for k, v in st.items() if v not in (None, False)}}
    c = costly(st.get("material"))
    if c:
        e["costly"] = c
    save, attack, dmg = detect(name, text)
    if save:
        e["save"] = save
    if attack:
        e["attack"] = attack
    if dmg:
        e["damage"] = dmg
    e["book"] = book
    e["sorcerer"] = sorcerer
    if sorcerer_book:
        e["listBook"] = sorcerer_book
    if lists:
        e["lists"] = lists
    e["desc"] = DESC[name]
    return e


def main():
    # detect() reads these tables: this level range has its own
    spells45.DAMAGE, spells45.SAVE, spells45.ATTACK = DAMAGE, SAVE, ATTACK
    texts = json.loads(TEXT_FILE.read_text(encoding="utf-8"))
    pages = json.loads((ROOT / "public/spell-pages-2014.json").read_text(encoding="utf-8"))
    level = {n: lvl for lvl, names in LEVEL.items() for n in names.split("|")}
    lists = {}
    for cls, names in LISTS.items():
        for x in names.split("|"):
            name, _, book = x.partition("@")
            lists.setdefault(name, []).append(f"{cls}@{book}" if book else cls)
    rows = []
    for name, book in NAMES:
        if name not in level:
            raise SystemExit(f"no level: {name}")
        if name not in lists and name not in SORCERER:
            raise SystemExit(f"on no class list: {name}")
        st = from_book(name, {**RAW[name], "level": f"{level[name]}th-level {SCHOOL[name]}"})
        for k, v in HEAD_FIXES.get(name, {}).items():
            st[k] = norm_time(v) if k == "time" else v
        rows.append(entry(name, level[name], st, book, name in SORCERER, None, lists.get(name), texts[name]["text"]))
    added = 0
    for s in SRD.values():
        if s["level_int"] < 6:
            continue
        name = ALIAS.get(s["name"], s["name"])
        st = {**from_srd(s), **SRD_FIXES.get(name, {})}
        st["material"] = clean_material(st["material"])
        classes = [c.strip().lower() for c in s["dnd_class"].split(",") if "Ritual" not in c] + SRD_CLASSES.get(name, [])
        tce = TCE_SRD.get(name, [])
        ls = sorted(c for c in classes if c != "sorcerer") + [f"{c}@TCE" for c in tce if c != "sorcerer"]
        text, higher = srd_entry(s)
        if name not in texts:
            texts[name] = {"book": "PHB14", **({"page": pages[s["name"]]} if s["name"] in pages else {}), "text": text, "higher": higher}
            added += 1
        rows.append(entry(name, s["level_int"], st, "PHB14", "sorcerer" in classes or "sorcerer" in tce, "TCE" if "sorcerer" in tce else None, ls, text))
    if added:
        TEXT_FILE.write_text(json.dumps(texts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    rows.sort(key=lambda e: (e["level"], e["name"]))
    unused = set(DESC) - {e["name"] for e in rows}
    if unused:
        raise SystemExit(f"descriptions for unknown spells: {unused}")
    lines = [
        "// 6th- to 9th-level spells for the 2014 rules (PHB, Xanathar's, Tasha's), for levels 11-20 and the Wiki.",
        "// Made by scripts/spells69.py (stats from the SRD 5.1 or the book's header lines, lists checked with the book pages);",
        "// edit that script, not this file. Full text: public/spell-text-2014.json.",
        'import type { Spell } from "../data/spells";',
        "",
        "export const SPELLS_69: Spell[] = [",
    ]
    lines += ["  " + ts(e) + "," for e in rows]
    lines += ["];", "", "/** SRD spells of 6th-9th level that Tasha's expanded lists add to these classes (book names). */",
              "export const TCE_LISTS_69: Record<string, string[]> = " + json.dumps(TCE_SRD, ensure_ascii=False) + ";", ""]
    out = ROOT / "src/systems/dnd5e/data2014/spells69.ts"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(len(rows), "spells ->", out, "texts added:", added)
    for e in rows:
        print(f"{e['level']} {e['name']:30} {e['time']:8} {e['range']:22} {e['components']:6} {e.get('duration',''):16} {'C' if e.get('concentration') else ' '}{'R' if e.get('ritual') else ' '} {e.get('save') or '':3} {e.get('attack') or '':6} {e.get('damage') or '':32} {','.join(e.get('lists', []))}{' +sorc' if e['sorcerer'] else ''}{e.get('listBook') or ''} {e.get('costly') and (e['costly']['gp'], e['costly']['consumed']) or ''}")


if __name__ == "__main__":
    main()
