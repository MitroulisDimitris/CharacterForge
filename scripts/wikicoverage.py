"""Coverage check (docs/wiki-complete.md task 9): what the books print that the Wiki lacks.
   npx vite-node scripts/wikinames.ts && python scripts/wikicoverage.py
Reads reference/books/<BOOK>.md (cleaned OCR) and scripts/out/wiki-names.json + public/*.json; writes docs/wiki-coverage.md.
Three kinds of checks:
 - entries with a recognisable shape (a spell = name line + "3rd-level evocation"; a magic item = name line + "Wondrous item, rare";
   a monster = size/type/alignment line), compared by name;
 - the tables of contents (title ..... page), each title looked up among the Wiki's names or in HANDLED below;
 - counts (monster stat blocks per book against the Wiki's monsters).
The OCR drops some names, so a "missing" is a lead to check, not proof."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / "reference/books"
sys.stdout.reconfigure(encoding="utf-8")


def squash(t):
    return re.sub(r"[^a-z0-9]", "", t.lower().replace("’", "'"))


def lines(book):
    return [l.strip() for l in (BOOKS / f"{book}.md").read_text(encoding="utf-8").split("\n")]


def load(name):
    return json.loads((ROOT / "public" / name).read_text(encoding="utf-8"))


names = json.loads((ROOT / "scripts/out/wiki-names.json").read_text(encoding="utf-8"))
wiki = {
    "spells": {squash(x) for x in names["spells"]} | {squash(x["name"]) for x in load("srd-spells.json")} | {squash(k) for k in load("spell-text-2014.json")},
    "items": {squash(x) for x in names["bookItems"]} | {squash(x["name"]) for x in load("srd-items.json")},
    "monsters": {squash(x["name"]) for x in load("srd-monsters.json") + load("mm-monsters.json")},
}
allnames = set()
for k, v in names.items():
    allnames |= {squash(x) for x in v}
for v in wiki.values():
    allnames |= v

SPELL_LINE = re.compile(r"^(\d(st|nd|rd|th)-level (abjuration|conjuration|divination|enchantment|evocation|illusion|necromancy|transmutation)|(abjuration|conjuration|divination|enchantment|evocation|illusion|necromancy|transmutation) cantrip)\b", re.I)
ITEM_LINE = re.compile(r"^(Wondrous item|Weapon \(|Armor \(|Potion|Ring|Rod|Staff|Wand|Scroll)[^.]*\b(common|uncommon|rare|very rare|legendary|artifact|rarity varies)\b", re.I)
MON_LINE = re.compile(r"^(Tiny|Small|Medium|Large|Huge|Gargantuan|(Tiny|Small|Medium|Large|Huge|Gargantuan) or (smaller|larger)) [A-Za-z() ,/-]+, (lawful|neutral|chaotic|unaligned|any|typically)", re.I)


def shaped(book, rx):
    """Names of entries: the nearest earlier non-empty line before each line matching rx (its first 4 words)."""
    L = lines(book)
    out = []
    for i, l in enumerate(L):
        if rx.match(l):
            j = i - 1
            while j >= 0 and (not L[j] or L[j].startswith("## ")):
                j -= 1
            name = re.sub(r"\s+", " ", L[j]).strip()
            if 2 < len(name) < 45:
                out.append(name.title() if name.isupper() else name)
    return out


def toc(book):
    """(title, page) from the contents pages; the OCR runs the two columns together."""
    text = "\n".join(lines(book)[:260])
    return [(re.sub(r"\s+", " ", t).strip(" -"), int(p)) for t, p in re.findall(r"([A-Z][A-Za-z'’,:&\- ]{2,60}?)\s*\.{4,}\s*(\d{1,3})", text)]


# TOC titles the Wiki covers under another name or as a whole section
HANDLED = {
    "spells": "Spells", "classes": "Classes", "races": "Races", "backgrounds": "Backgrounds", "feats": "Feats", "monsters": "Monsters",
    "conditions": "Rules: conditions", "resting": "Rules: resting", "combat": "Rules: combat", "weapons": "Items", "armor": "Items",
    "magic items": "Items", "adventuring gear": "Items", "tools": "Items", "mounts and vehicles": "Items",
    "artificer infusions": "Classes", "eldritch invocations": "Classes", "optional class features": "Classes",
    "subclasses": "Classes", "sacred oaths": "Classes", "martial archetypes": "Classes",
}
report = []
total = {}


def section(title):
    report.append(f"\n## {title}\n")


def readable(n):
    letters = sum(c.isalpha() for c in n)
    return letters >= 4 and letters / len(n) > 0.8 and not re.search(r"\d", n)


def near(s, wiki_set):
    """OCR slips ("Wand Of 0Rcus", "BEAD or NOURISHMENT"): a name within a few letters of a Wiki name counts as matched."""
    import difflib

    return s in wiki_set or bool(difflib.get_close_matches(s, wiki_set, n=1, cutoff=0.88))


def listing(label, found, wiki_set, book):
    seen, miss = set(), []
    for n in found:
        s = squash(n)
        if s in seen or not readable(n):
            continue
        seen.add(s)
        if not near(s, wiki_set):
            miss.append(n)
    report.append(f"- **{book} {label}:** {len(seen)} found in the book, {len(seen) - len(miss)} in the Wiki, **{len(miss)} not matched**" + (": " + "; ".join(sorted(miss)[:80]) + (" …" if len(miss) > 80 else "") if miss else ""))
    total[f"{book} {label}"] = (len(seen), len(miss))


section("Entries by name")
for b in ("PHB", "XGE", "TCE"):
    listing("spells", shaped(b, SPELL_LINE), wiki["spells"], b)
for b in ("DMG", "XGE", "TCE"):
    listing("magic items", shaped(b, ITEM_LINE), wiki["items"] | wiki["spells"], b)
mm = shaped("MM", MON_LINE)
listing("monster stat blocks with a readable name", mm, wiki["monsters"], "MM")
n_blocks = sum(1 for l in lines("MM") if MON_LINE.match(l))
report.append(f"- **MM stat blocks counted by their type line:** {n_blocks}; the Wiki has {len(load('srd-monsters.json'))} SRD + {len(load('mm-monsters.json'))} Monster Manual monsters")

section("Contents pages: titles the Wiki doesn't have")
for b in ("PHB", "XGE", "TCE", "DMG", "MM"):
    entries = toc(b)
    miss = [(t, p) for t, p in entries if not near(squash(t), allnames) and t.lower() not in HANDLED]
    report.append(f"- **{b}:** {len(entries)} titles, {len(entries) - len(miss)} matched, **{len(miss)} not in the Wiki**")
    for t, p in miss:
        report.append(f"  - {t} (p. {p})")
    total[f"{b} contents"] = (len(entries), len(miss))

out = ROOT / "docs/wiki-coverage.md"
NOTES = (ROOT / "docs/wiki-coverage-notes.md").read_text(encoding="utf-8") + "\n" if (ROOT / "docs/wiki-coverage-notes.md").exists() else ""
out.write_text("# Wiki coverage against the books\n\nMade by `scripts/wikicoverage.py` (task 9 of `docs/wiki-complete.md`). A name \"not matched\" is a lead to check: the book text has OCR slips, and some entries are covered under another name.\n" + NOTES + "\n".join(report) + "\n", encoding="utf-8")
print("\n".join(report)[:6000])
