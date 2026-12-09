"""Proposes what kind of thing each sheet feature is on a turn (Actions tab, docs/actions-tab.md).

    npx vite-node scripts/actionkinds_dump.ts > scripts/out/features.json
    python scripts/actionkinds.py            -> scripts/out/actionkinds.json (every feature with the proposal and the sentence it came from)
    python scripts/actionkinds.py --show kind [--ctx word]   prints the proposals of one kind for checking against the book page

Kinds: action, bonus, reaction, free (no action), rider (adds to an attack or to another action), passive.
The proposal reads the book text under the feature's heading (public/wiki-text-2014.json); if that isn't found, our summary text.
Hand corrections live in scripts/actionkinds-fixes.json ({"<name>": {"kind": ..., "pool": ..., "note": ...}}), checked against the page.
"""
import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

TEXTS = json.load(open("public/wiki-text-2014.json", encoding="utf-8"))


def norm(s):
    s = s.lower().replace("’", "'")
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"^(infusion|metamagic|maneuver|invocation):\s*", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


_idx = {}


def sections(key):
    """heading -> text (the paragraphs under it, up to the next heading), for one book text."""
    if key in _idx:
        return _idx[key]
    out = {}
    t = TEXTS.get(key)
    if t:
        head = None
        for p in t["text"]:
            if isinstance(p, dict) and "head" in p:
                head = norm(p["head"])
                out.setdefault(head, [])
            elif head is not None:
                if isinstance(p, str):
                    out[head].append(p)
                elif isinstance(p, dict) and "note" in p:
                    out[head].append(p["note"])
    _idx[key] = {h: " ".join(v) for h, v in out.items()}
    return _idx[key]


def book_text(f):
    n = norm(f["name"])
    if not n:
        return None
    for key in f["keys"]:
        sec = sections(key)
        if n in sec and sec[n].strip():
            return sec[n]
    for key in f["keys"]:
        sec = sections(key)
        for h, v in sec.items():
            if (h.startswith(n) or n.startswith(h)) and len(h) > 3 and v.strip():
                return v
    return None


PATS = [
    ("bonus", r"\bbonus action\b"),
    ("reaction", r"\b(as|using|use|with|takes?|spend) (a|an|your|its|one) reaction\b|\breaction\b to"),
    ("action", r"\b(as|using|use|with|takes?|spend|spending) (an|your|its|one) action\b|\bmagic action\b"),
    ("free", r"\bno action\b|\bfree action\b|\bwithout (using|spending|taking) an action\b|\bnot an action\b|\bone additional action\b|\bextra action\b"),
    ("rider", r"\bwhen you (take|use) the attack action\b|\bonce (on each of your turns|per turn|on your turn)\b|\bwhen you hit (a creature )?with a (weapon|melee|ranged)\b|\bwhen you (hit|deal)\b|\bimmediately after you hit\b|\bwhen you (make|score) (a|an|your) (weapon attack|critical hit)\b"),
]


SUMMARY = re.compile(r"(^|[.;] )(Bonus Action|Action|Reaction)\s*:", re.I)


def propose(text):
    """(kind, sentence, all kinds found). The kind is the earliest action-economy phrase in the text."""
    found = []
    m0 = SUMMARY.search(text)
    if m0:
        k0 = {"bonus action": "bonus", "action": "action", "reaction": "reaction"}[m0.group(2).lower()]
        return k0, text[m0.start(2):m0.start(2) + 160], [k0]
    for kind, pat in PATS:
        m = re.search(pat, text, re.I)
        if m:
            found.append((m.start(), kind, m))
    if not found:
        return "passive", "", []
    found.sort()
    pos, kind, m = found[0]
    a = max(text.rfind(".", 0, pos) + 1, 0)
    b = text.find(".", pos)
    b = len(text) if b < 0 else b + 1
    return kind, text[a:b].strip(), [k for _, k, _ in found]


def build():
    feats = json.load(open("scripts/out/features.json", encoding="utf-8"))
    rows = []
    for f in feats:
        bt = book_text(f)
        src = "book" if bt else "summary"
        text = bt or f["text"]
        k, sent, allk = propose(text)
        ks, _, _ = propose(f["text"])
        rows.append({**{x: f[x] for x in ("kind", "ctx", "name", "level", "uses")}, "source": f.get("source") or "", "proposal": k, "src": src, "sentence": sent, "all": allk,
                     "summary_kind": ks, "summary": f["text"]})
    return rows


def finals():
    """Proposals with the hand fixes applied: {name: {kind, note?, cost?, options?}} for everything that isn't passive."""
    fixes = json.load(open("scripts/actionkinds-fixes.json", encoding="utf-8"))
    rows = build()
    out, seen = {}, {}
    for r in rows:
        name = r["name"]
        kind = {"rider": "boost"}.get(r["proposal"], r["proposal"])
        entry = {"kind": kind}
        # costs written in the feature text: "spend 1 ki point", "2 ki:"
        m = re.search(r"(\d+) ki", r["summary"])
        if r["kind"] in ("subpick", "suboption") and m and "ki" in r["ctx"].lower() + r["summary"].lower():
            entry["cost"] = {"pool": "ki", "n": int(m.group(1))}
        if name in fixes:
            entry = {**entry, **fixes[name]}
        if entry["kind"] == "passive" and not entry.get("options"):
            seen.setdefault(name, set()).add("passive")
            continue
        entry.setdefault("sample", r["sentence"][:160])
        src = re.sub(r"\s+\d+$", "", r["source"])
        if name in out and out[name]["kind"] != entry["kind"]:
            # the same name with another kind elsewhere (Psychic Blades): the second goes under "Name|source" (the feature's source on the sheet)
            print("CONFLICT", name, out[name]["kind"], entry["kind"], "|", r["ctx"], "->", f"{name}|{src}")
            out[f"{name}|{src}"] = entry
            continue
        if name not in out:
            entry["_src"] = src
            out[name] = entry
    missing = [n for n in fixes if n != "_comment" and n not in {r["name"] for r in rows}]
    return out, missing


def emit_ts():
    out, missing = finals()
    if missing:
        print("fixes with no such feature:", missing)
    keep = {}
    for n, e in sorted(out.items()):
        e = {k: v for k, v in e.items() if k not in ("sample", "_src")}
        if e.get("kind") == "passive":
            del e["kind"]  # the feature itself is always on; only its options are rows
        keep[n] = e
    lines = [
        "// What each feature is on a turn: action, bonus action, reaction, free (no action) or a boost that adds to another action. Made by scripts/actionkinds.py",
        "// from the book text under each feature's heading, with hand fixes (scripts/actionkinds-fixes.json) checked against the pages. Features that are not",
        "// listed are always on (passive). Do not edit by hand: change the fixes file and run `python scripts/actionkinds.py --emit`.",
        "export type ActionKind = \"action\" | \"bonus\" | \"reaction\" | \"free\" | \"boost\";",
        "export interface ActionCost {",
        "  /** ki, sorcery (points), superiority (dice), psi (Psionic Energy dice), channel (Channel Divinity uses). */",
        "  pool: string;",
        "  /** How many; \"level\" = the level of the spell (Twinned Spell). */",
        "  n: number | \"level\";",
        "}",
        "export interface ActionOption {",
        "  name: string;",
        "  kind: ActionKind;",
        "  cost?: ActionCost;",
        "  note?: string;",
        "}",
        "export interface ActionInfo {",
        "  /** Missing when the feature itself is always on and only its options are rows (Ki). */",
        "  kind?: ActionKind;",
        "  note?: string;",
        "  cost?: ActionCost;",
        "  /** Extra rows this feature opens (Ki: Flurry of Blows…). */",
        "  options?: ActionOption[];",
        "}",
        "",
        "export const ACTION_KINDS: Record<string, ActionInfo> = " + json.dumps(keep, ensure_ascii=False, indent=1) + ";",
        "",
    ]
    open("src/systems/dnd5e/data2014/actionKinds.ts", "w", encoding="utf-8").write("\n".join(lines))
    from collections import Counter
    print("actionKinds.ts:", len(keep), Counter(e.get("kind", "options only") for e in keep.values()))


def paras(key, head, n):
    """The first n paragraphs under a heading of a Rules page, a sentence the page break cut joined to the next paragraph."""
    t = TEXTS[key]["text"]
    out, on = [], False
    for p in t:
        if isinstance(p, dict) and "head" in p:
            if on:
                break
            on = norm(p["head"]).startswith(norm(head))
        elif on and isinstance(p, str):
            if out and not re.search(r"[.!?\"')]$", out[-1]):
                out[-1] += " " + p
            else:
                out.append(p)
    return out[:n]


# (id, name, kind, Rules page, heading, paragraphs): what anyone can do on a turn, in the book's words (PHB pages 189-195)
STANDARD = [
    ("dash", "Dash", "action", "actions-in-combat", "Dash", 1),
    ("disengage", "Disengage", "action", "actions-in-combat", "Disengage", 1),
    ("dodge", "Dodge", "action", "actions-in-combat", "Dodge", 1),
    ("help", "Help", "action", "actions-in-combat", "Help", 2),
    ("hide", "Hide", "action", "actions-in-combat", "Hide", 1),
    ("ready", "Ready", "action", "actions-in-combat", "Ready", 3),
    ("search", "Search", "action", "actions-in-combat", "Search", 1),
    ("use-object", "Use an Object", "action", "actions-in-combat", "Use an Object", 1),
    ("grapple", "Grapple", "action", "contests-in-combat", "Grappling", 5),
    ("shove", "Shove", "action", "contests-in-combat", "Shoving", 3),
    ("improvise", "Improvise an action", "action", "actions-in-combat", "Improvising", 2),
    ("two-weapon", "Two-weapon fighting", "bonus", "opportunity-attacks", "Two-Weapon Fighting", 2),
    ("opportunity", "Opportunity attack", "reaction", "opportunity-attacks", None, 1),
    ("bonus-spell", "Casting a spell as a bonus action", "bonus", "casting-time", "Bonus Action", 1),
    ("interact", "Interact with an object", "free", "order-of-combat", "Other Activity", 3),
    ("move", "Move", "free", "order-of-combat", "Your Turn", 1),
]


def emit_standard():
    out = []
    for sid, name, kind, page, head, n in STANDARD:
        key = "rule:bk-" + page
        if head is None:
            ps = [x for x in TEXTS[key]["text"] if isinstance(x, str)][1:2]  # the paragraph about making one
        else:
            ps = paras(key, head, n)
        if sid == "interact":
            ps = ps[2:3]  # "You can also interact with one object ... for free"
        if sid == "move":
            ps = [re.match(r"(.*?\bfirst\.)", ps[0]).group(1)]  # the two clean sentences; the rest of the paragraph has scan slips
        if sid == "grapple":
            ps = [x for x in ps if not x.startswith("Escaping") and not x.startswith("Moving")][:4]
        out.append({"id": sid, "name": name, "kind": kind, "page": TEXTS[key]["page"], "text": ps})
    lines = [
        "// What anyone can do on a turn, in the book's words (Player's Handbook, pages 189-195; the Rules pages of the Wiki). Made by scripts/actionkinds.py --emit-standard.",
        "import type { ActionKind } from \"./actionKinds\";",
        "export interface StandardAction {",
        "  id: string;",
        "  name: string;",
        "  kind: ActionKind;",
        "  /** Printed page in the Player's Handbook. */",
        "  page: number;",
        "  text: string[];",
        "}",
        "export const STANDARD_ACTIONS: StandardAction[] = " + json.dumps(out, ensure_ascii=False, indent=1) + ";",
        "",
    ]
    open("src/systems/dnd5e/data2014/standardActions.ts", "w", encoding="utf-8").write("\n".join(lines))
    for o in out:
        print(f"{o['id']:12} p{o['page']} {len(o['text'])} para: {o['text'][0][:90] if o['text'] else 'EMPTY'}")


if __name__ == "__main__":
    if "--emit" in sys.argv:
        emit_ts()
        sys.exit(0)
    if "--emit-standard" in sys.argv:
        emit_standard()
        sys.exit(0)
    rows = build()
    json.dump(rows, open("scripts/out/actionkinds.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    from collections import Counter
    print(len(rows), Counter(r["proposal"] for r in rows), Counter(r["src"] for r in rows))
    print("agree summary/book:", sum(1 for r in rows if r["src"] == "book" and r["proposal"] == r["summary_kind"]), "of", sum(1 for r in rows if r["src"] == "book"))
    if "--show" in sys.argv:
        kind = sys.argv[sys.argv.index("--show") + 1]
        word = sys.argv[sys.argv.index("--ctx") + 1].lower() if "--ctx" in sys.argv else ""
        for r in rows:
            if r["proposal"] == kind and word in (r["ctx"] + r["kind"]).lower():
                print(f"{r['kind']:10} {r['ctx'][:34]:34} {r['name'][:34]:34} [{r['src'][0]}] {r['sentence'][:200]}")
