"""Writes src/systems/dnd5e/data2014/spells69.ts: the 2014 spells of 6th to 9th level that the SRD leaves out (PHB,
Xanathar's, Tasha's), for the Wiki (docs/wiki-complete.md task 2, 2026-12-04). Characters don't use them yet (levels
11-20 aren't in the app), so they're not in the characters' spell data.

  python scripts/spells69.py

- Names: scripts/spells69-names.txt. Full text: public/spell-text-2014.json (spelltext.py + spelltextclean.py, hand
  fixes in spelltext-fixes.json, checked on the page images 2026-12-04).
- Stats: the book's own header lines (scripts/out/spelltext-raw.json, parsed by spells45.from_book), slips in HEAD_FIXES.
- Class lists: read off the page images: PHB p207-211, XGE p147-149, TCE p105 (Spells table) and p30 (cleric).
  "@TCE" = on that list only with Tasha's.
- Trap the Soul is on the PHB wizard list (p211) but the PHB has no description of it: left out.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from spells45 import RAW, from_book, ts  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
NAMES = [l.split("|") for l in (ROOT / "scripts/spells69-names.txt").read_text(encoding="utf-8").splitlines() if l.strip()]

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
# read off the page images 2026-12-05). Shown in the Wiki's "Classes" line beside the SRD file's own classes.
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


def norm_time(t):
    return {"1 action": "1A", "1 bonus action": "1BA", "1 reaction": "1R"}.get(t, t)


def main():
    level = {n: lvl for lvl, names in LEVEL.items() for n in names.split("|")}
    lists = {}
    for cls, names in LISTS.items():
        for entry in names.split("|"):
            name, _, book = entry.partition("@")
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
        e = {"name": name, "level": level[name], **{k: v for k, v in st.items() if v not in (None, False)}}
        e["book"] = book
        e["sorcerer"] = name in SORCERER
        if name in lists:
            e["lists"] = lists[name]
        # The Wiki shows the full book text (public/spell-text-2014.json); no summary needed.
        e["desc"] = ""
        rows.append(e)
    rows.sort(key=lambda e: (e["level"], e["name"]))
    lines = [
        "// 6th- to 9th-level spells for the 2014 rules that the SRD leaves out (PHB, Xanathar's, Tasha's), for the Wiki only.",
        "// Made by scripts/spells69.py (stats from the book's header lines, lists read off the book pages); edit that script,",
        "// not this file. Full text: public/spell-text-2014.json.",
        'import type { Spell } from "../data/spells";',
        "",
        "export const SPELLS_69: Spell[] = [",
    ]
    lines += ["  " + ts(e) + "," for e in rows]
    lines += ["];", "", "/** SRD spells of 6th-9th level that Tasha's expanded lists add to these classes (book names). */",
              "export const TCE_LISTS_69: Record<string, string[]> = " + json.dumps(TCE_SRD, ensure_ascii=False) + ";", ""]
    out = ROOT / "src/systems/dnd5e/data2014/spells69.ts"
    out.write_text("\n".join(lines), encoding="utf-8")
    print(len(rows), "spells ->", out)
    for e in rows:
        print(f"{e['level']} {e['name']:30} {e['school'][:5]} {e['time']:8} {e['range']:12} {e['components']:6} {e.get('duration',''):22} {'C' if e.get('concentration') else ' '}{'R' if e.get('ritual') else ' '} {','.join(e.get('lists', []))}{' +sorc' if e['sorcerer'] else ''} | {(e.get('material') or '')[:50]}")


if __name__ == "__main__":
    main()
