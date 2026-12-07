"""The Monster Manual's stat blocks as the app's monster data (docs/wiki-complete.md task 3, 2026-12-05).

  python scripts/mmblocks.py        (once: the stat blocks' lines from the scan → scripts/out/mm-blocks.json)
  python scripts/mmparse.py         (parse, check, write public/mm-monsters.json: the monsters the SRD file lacks)
  python scripts/mmparse.py --srd   (also compare the SRD monsters field by field: how well the parser reads the scan)

Names come from the book's Index of Stat Blocks (scripts/mm-index.txt). Hand fixes, checked on the page images, are in
scripts/mmparse-fixes.json: { "<slug>": { "replace": [[old, new]], "set": {field: value}, "ok": [check text] } }.
Every monster is checked: hit dice average and size, ability modifiers, XP for its challenge, passive Perception,
attack and damage averages. What's left is printed; settle each on the page image.
"""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from textcheck import fix_dice, join_hyphens  # noqa: E402
from spelltextclean import clean  # noqa: E402  (joins words split by the scan: "ca n" → "can")

ROOT = Path(__file__).resolve().parent.parent
BLOCKS = ROOT / "scripts/out/mm-blocks.json"
INDEX = ROOT / "scripts/mm-index.txt"
FIXES = ROOT / "scripts/mmparse-fixes.json"
OUT = ROOT / "public/mm-monsters.json"

SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"]
HIT_DIE = {"Tiny": 4, "Small": 6, "Medium": 8, "Large": 10, "Huge": 12, "Gargantuan": 20}
TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"]
XP = {"0": [0, 10], "1/8": [25], "1/4": [50], "1/2": [100], "1": [200], "2": [450], "3": [700], "4": [1100], "5": [1800], "6": [2300], "7": [2900], "8": [3900], "9": [5000], "10": [5900], "11": [7200], "12": [8400], "13": [10000], "14": [11500], "15": [13000], "16": [15000], "17": [18000], "18": [20000], "19": [22000], "20": [25000], "21": [33000], "22": [41000], "23": [50000], "24": [62000], "25": [75000], "26": [90000], "27": [105000], "28": [120000], "29": [135000], "30": [155000]}
ABIL = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]
SHORT = {"str": "strength", "dex": "dexterity", "con": "constitution", "int": "intelligence", "wis": "wisdom", "cha": "charisma"}
SKILLS = ["acrobatics", "animal handling", "arcana", "athletics", "deception", "history", "insight", "intimidation", "investigation", "medicine", "nature", "perception", "performance", "persuasion", "religion", "sleight of hand", "stealth", "survival"]
FIELDS = [("Armor Class", "ac"), ("Hit Points", "hp"), ("Speed", "speed"), ("Saving Throws", "saves"), ("Skills", "skills"), ("Damage Vulnerabilities", "vuln"), ("Damage Resistances", "res"), ("Damage Immunities", "imm"), ("Condition Immunities", "cimm"), ("Senses", "senses"), ("Languages", "languages"), ("Challenge", "challenge")]
SECTIONS = {"ACTIONS": "actions", "REACTIONS": "reactions", "LEGENDARY ACTIONS": "legendary_actions"}


def norm(s):
    return re.sub(r"[^a-z]", "", s.lower())


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "")).strip("-")


# ---------- OCR slips ----------

WORD_FIX = [
    (r"\blnt\b", "Int"), (r"\bIn t\b", "Int"), (r"\bCha\s*\+", "Cha +"), (r"(\d)ft\.", r"\1 ft."), (r"(\d)ft\b", r"\1 ft"),
    (r"\+ (\d+) to hit", r"+\1 to hit"), (r"\b[lI]{2}(?= \(\d)", "11"), (r"\b[lI](\d)(?= \(\d)", r"1\1"), (r"\{", "("), (r"\}", ")"), (r"\( ", "("), (r" \)", ")"), (r"(\d) ,(\d)", r"\1,\2"),
    (r"\b(\d+) ([\d]) \(", r"\1\2 ("), (r"—", "-"), (r"–", "-"), (r"’", "'"), (r"‘", "'"), (r"\bl(\d)", r"1\1"), (r"(\d)l\b", r"\g<1>1"),
    (r"\b[lI](?= \(| ft\.| hour| minute| day| target| creature| slot)", "1"), (r"(\d)O\b", r"\g<1>0"), (r"\bO(\d)", r"0\1"),
    (r"(\d)\s*[/fJj{]\s*day\b", r"\1/day"), (r"(\d)\s*[/fJj{]\s*Day\b", r"\1/Day"), (r"(\d)\s*[fJj{]\s*DAY\b", r"\1/Day"), (r"\b(\d)\{day", r"\1/day"),
    (r"\b(\d+)\s*\{\s*(\d+)\s*ft", r"\1/\2 ft"), (r"(\d)\s*/\s*(\d+) ft", r"\1/\2 ft"), (r"\bft \.", "ft."),
    (r"\b[lI]\s*[fJj/{]\s*day\b", "1/day"), (r"\b[lI]\s*[fJj/{]\s*Day\b", "1/Day"), (r"\b[lI]O(?=th\b)", "10"),
    (r"\b(\d+)\s*[fJ{]\s*(\d+) ft", r"\1/\2 ft"), (r"\bS(?=/\d+ ft)", "5"), (r"\b(\d) (\d+/\d+ ft)", r"\1\2"),
    (r"(?<=Perception )([lI\d]{1,2})\b", lambda m: m.group(1).replace("l", "1").replace("I", "1")),
    (r"(\d)\s*[fJj/{]\s*d\s?ay\b", r"\1/day"), (r"\bS\s*[fJ{/]\s*(\d+) ft", r"5/\1 ft"), (r"\b(\d+)\(\s*(\d+) ft", r"\1/\2 ft"),
    (r"\b[lI]f ?the\b", "If the"), (r"\blf\b", "If"), (r"(?<=\w)·(?=\w)", "-"), (r"\s*·\s*", " "), (r"Recharge\.\s*", "Recharge "),
    (r"\bdr[ae]w's\b", "drow's"), (r"\bDC (\d)\.(\d)\b", r"DC \1\2"), (r"(?<=[a-z]{2})\.(?=[a-z]{3})", " "), (r"\bSiaad\b", "Slaad"), (r"passivePerception", "passive Perception"),
    (r"\s+([.,;:])", r"\1"), (r"\.\.+", "."), (r"\s{2,}", " "),
]


def slash_l(s):
    """"Devi/'s", "Spel/casting", "c/oudki/1": the scan read l as "/" (or "/1" for "ll"). Only where that makes a known
    word and the pieces aren't words ("enlarge/reduce" stays)."""
    from spelltextclean import known

    def one(m):
        w = m.group(0)
        parts = [p for p in re.split(r"/", w) if p]
        if len(parts) > 1 and all(known(p) for p in parts):
            return w
        cand = re.sub(r"/1\b", "ll", w).replace("/", "l")
        return cand if known(cand.rstrip("'s").strip("'")) or known(cand.strip("'")) else w

    return re.sub(r"[A-Za-z'/]*[A-Za-z]/[A-Za-z'/1]*|\b/[a-z][A-Za-z']*", one, s)


def fix(s):
    s = fix_dice(s)
    for a, b in WORD_FIX:
        s = re.sub(a, b, s)
    return slash_l(s).strip()


def fix_num(s):
    """A number the scan read with letters ("l6" → 16, "S" → 5, "O" → 0)."""
    return s.translate(str.maketrans({"l": "1", "I": "1", "i": "1", "O": "0", "o": "0", "S": "5", "s": "5", "B": "8", "Z": "2", "z": "2", "G": "6", "!": "1", "?": "7"}))


# ---------- the block's parts ----------


def header(line):
    """'Large aberration, lawful evil' → size, type, subtype, alignment."""
    t = fix(line).replace("  ", " ")
    t = re.sub(r"^\W+", "", t)
    size = max(SIZES, key=lambda s: SequenceMatcher(None, s.lower(), t[: len(s)].lower()).ratio())
    rest = t.split(" ", 1)[1] if " " in t else ""
    m = re.match(r"^(.*?)\s*(?:\(([^)]*)\))?\s*,\s*(.*)$", rest)
    typ, sub, al = (m.group(1), m.group(2) or "", m.group(3)) if m else (rest, "", "")
    typ = typ.replace(" ", "").lower()
    if not m:  # "Lorgedragon,lawful good": no spaces in the scan
        tail = re.sub(r"[^a-z(),%0-9 ]", "", t.lower())
        found = next((x for x in TYPES if x in tail.replace(" ", "")), None)
        if found:
            typ = found
            al = tail.split(",", 1)[1] if "," in tail else ""
    swarm = re.match(r"^swarmof(\w+?)(beasts?|monstrosities?)$", typ)
    if typ.startswith("swarmof"):
        typ = "beast"
    typ = max(TYPES, key=lambda x: SequenceMatcher(None, x, typ).ratio())
    al = re.sub(r"[^a-z() %0-9]", "", al.lower()).strip()
    al = re.sub(r"\bawful\b", "lawful", al)
    # alignment words the scan garbled ("ohaotic", "chaotig", "heutral", "neutra"): the closest real one
    from difflib import get_close_matches

    words = ["lawful", "neutral", "chaotic", "good", "evil", "unaligned", "any", "alignment", "or", "non-good", "non-lawful"]
    al = re.sub(r"[a-z-]+", lambda w: (get_close_matches(w.group(0), words, 1, 0.7) or [w.group(0)])[0], al)
    # subtype words the scan garbled ("shapechonger"): the closest known one
    from difflib import get_close_matches

    known_sub = ["shapechanger", "demon", "devil", "goblinoid", "gnome", "elf", "dwarf", "gnoll", "grimlock", "human", "kobold", "titan",
                 "lizardfolk", "merfolk", "orc", "sahuagin", "gith", "kuo-toa", "bullywug", "aarakocra", "kenku", "quaggoth", "thri-kreen",
                 "troglodyte", "yuan-ti", "yugoloth", "any race", "grell", "kraken"]
    sub = re.sub(r"\bore\b", "orc", sub)  # the scan reads "orc" as "ore"
    sub = ", ".join((get_close_matches(w.strip().lower(), known_sub, 1, 0.75) or [w.strip()])[0] for w in sub.split(",") if w.strip())
    return size, typ.capitalize(), sub, al, swarm


SCORE = re.compile(r"([0-9lIOSB!W]{1,3})\s*\(\s*([+\-—–])?\s*([0-9lIO]{1,2})\s*\)")
ABIL_ONLY = re.compile(r"^\W*(?:STR|DEX|CON|INT|WIS|CHA)?\s*(?:[0-9lIOSB!W]{1,3}\s*\(\s*[+\-—–]?\s*[0-9lIO]{1,2}\s*\)\s*)+$")


def scores_in(l):
    """[(score, modifier)] of a row of ability scores ("21 (+5)  9 (- 1)"); a score the scan garbled is None."""
    out = []
    for a, sign, b in SCORE.findall(l.replace("{", "(").replace("}", ")")):
        try:
            sc = int(fix_num(a))
        except ValueError:
            sc = None
        if sc is not None and sc > 30:
            sc = int(str(sc)[-2:])
        md = int(fix_num(b)) * (1 if sign == "+" else -1 if sign else (1 if fix_num(b) == "0" else -1))
        out.append((sc, md))
    return out


def split_fields(lines):
    """The lines between the type line and the first trait: {key: text}, the ability scores [(score, modifier)], and the
    lines after "Challenge" (a score row the scan put further down, "CHA 7 (-2)", is taken out of them)."""
    out, last, scores = {}, None, []
    for idx, l in enumerate(lines):
        t = fix(l)
        if re.match(r"^\W*STR\b", t) and not SCORE.search(t):
            last = None
            continue
        if len(scores) < 6 and ABIL_ONLY.match(l.replace("{", "(").replace("}", ")").replace("  ", " ")):
            scores += scores_in(l)
            last = None
            continue
        hit = None
        for label, key in FIELDS:
            m = re.match(r"^[^A-Za-z]{0,3}[lI]?\s?" + label.replace(" ", r"\s*") + r"(?![a-z])\s*(.*)$", t, re.I)
            if m:
                hit = (key, m.group(1))
                break
        if hit:
            out[hit[0]] = hit[1]
            last = hit[0]
            if hit[0] == "challenge":
                after = lines[idx + 1 :]
                if after and re.match(r"^\s*\d+ \([\d,]+ XP\)", fix(after[0])):  # "2 (450 XP) for a green… faerie dragon"
                    out["challenge"] += " " + after[0].strip()
                    after = after[1:]
                if len(scores) < 6:
                    for k, a in enumerate(after[:12]):
                        if ABIL_ONLY.match(a.replace("{", "(").replace("}", ")").replace("  ", " ")):
                            scores += scores_in(a)
                            after = after[:k] + after[k + 1 :]
                            break
                return {k: fix(clean(v)) for k, v in out.items()}, scores, after
            continue
        if last:
            out[last] += " " + t
    return out, scores, []


def mod(score):
    return (score - 10) // 2


def parse_ac(t):
    m = re.match(r"^(\d+|[lIO]\d|\d[lIO])\s*(?:\((.*)\))?(.*)$", t.strip())
    if not m:
        return None, t
    desc = (m.group(2) or "") + (m.group(3) or "")
    return int(fix_num(m.group(1))), desc.strip(" ,") or None


def parse_hp(t):
    t = re.sub(r"(?<=[0-9lIO]) (?=[0-9lIO])", "", t)  # "1 2d10", "16d1 2"
    t = re.sub(r"(?<=[0-9lIO])[Sa](?=[0-9lIO])", "d", re.sub(r"(?<=[(0-9lI])S(?=d)", "5", t))  # "Sd6", "lSdlO", "5a6"
    t = re.sub(r"(?<=[+-] )i ?(?=[0-9])", "2", t) if re.search(r"[+-] i ?[0-9]", t) else t
    m = re.match(r"^([\dlIOS]+)\s*\(\s*([\dlIO]+)\s*d\s*([\dlIO]+)\s*(?:([+\-])\s*([\dlIOS]+))?\s*\)", t)
    if not m:
        return None, t
    hp = int(fix_num(m.group(1)))
    dice = f"{int(fix_num(m.group(2)))}d{int(fix_num(m.group(3)))}"
    if m.group(4):
        dice += f"{m.group(4)}{int(fix_num(m.group(5)))}"
    return hp, dice


def parse_speed(t):
    out = {}
    t = re.sub(r"\b[S5]O\b", "50", re.sub(r"\bSO\b", "50", t))
    for part in [p.strip() for p in t.split(",")]:
        m = re.match(r"^(?:(walk|swim|fly|burrow|climb)\s+)?(\d+)\s*ft\.?\s*(\(hover\))?\s*(.*)$", part)
        if not m:
            out["notes"] = (out.get("notes", "") + " " + part).strip()
            continue
        out[m.group(1) or "walk"] = int(m.group(2))
        if m.group(3):
            out["hover"] = True
        if m.group(4):
            out["notes"] = (out.get("notes", "") + " " + m.group(4)).strip()
    return out


def parse_bonuses(t, names):
    out = {}
    for part in t.split(","):
        m = re.match(r"^\s*([A-Za-z ]+?)\s*([+\-])\s*(\d+)\s*$", fix(part))
        if not m:
            continue
        k = m.group(1).strip().lower()
        k = max(names, key=lambda n: SequenceMatcher(None, n, k).ratio())
        out[k] = int(m.group(3)) * (1 if m.group(2) == "+" else -1)
    return out


def parse_challenge(t):
    t = re.sub(r"(?<=[0-9]) (?=[,0-9])|(?<=,) (?=[0-9])", "", t)
    t = re.sub(r"^([1lI])\s*[fJj{]\s*([248])\b", r"1/\2", t)  # "1f8"
    m = re.match(r"^([\dlIO/]+)\s*\(\s*([\d,lIOS.]+)\s*XP\s*\)", t.replace(" /", "/").replace("/ ", "/"))
    if not m:
        return None, None
    cr = fix_num(m.group(1))
    xp = int(fix_num(m.group(2)).replace(",", "").replace(".", ""))
    return cr, xp


# ---------- traits and actions ----------

ENTRY = re.compile(r"^((?:[A-Z0-9][\w'’\-]*|of|the|and|or|in|to|a|with|from)(?:\s+(?:[A-Z0-9][\w'’\-]*|of|the|and|or|in|to|a|with|from|[a-z]+-[a-z]+)){0,6}(?:\s*\([^)]{1,60}\))?)\.\s+(.*)$")
SPELL_LINE = re.compile(r"^(?:[A-Z][a-z]+, )?(?:At will|\d+/day(?: each)?|Cantrips? \(at will\)|\d(?:st|nd|rd|th) level \(\d+ slots?\))\s*:", re.I)


HEADING = re.compile(r"^\W{0,2}((?:L ?E ?G ?E ?N ?D ?A ?R ?Y ?)?(?:R ?E ?)?A ?C ?T ?I ?O ?N ?S)(?![a-z])\s*(.*)$", re.I)
SENTENCE_END = re.compile(r"[.:!?)\x22']$")


def heading_of(t):
    h = HEADING.match(t)
    if not h:
        return None
    word = re.sub(r"\s", "", h.group(1)).upper()
    rest = h.group(2)
    if word not in ("ACTIONS", "REACTIONS", "LEGENDARYACTIONS") or (rest and not ENTRY.match(fix(rest))):
        return None
    return ("LEGENDARY ACTIONS" if word.startswith("LEGENDARY") else word), rest


def paragraphs(lines, geo):
    """Join the rows into paragraphs. A new one starts after a gap, at a section heading, at a spell line, at a first-line
    indent after a finished sentence, or back at the margin after a hanging indent (breath weapons, legendary actions:
    the option's name at the margin, its next lines indented). Legendary actions also sit with no gap between them."""
    paras, prev, legendary = [], None, False

    def add(t, **kw):
        paras.append({"text": t, "heading": False, "spell": False, "indent": False, "hanging": False, **kw})

    for l, g in zip(lines, geo):
        t = l.replace("  ", " ").strip()
        if not t or re.fullmatch(r"[\W\d]{0,4}|\d{1,3}", t):
            continue
        h = heading_of(t)
        if h:
            paras.append({"text": h[0], "heading": True, "spell": False, "indent": False, "hanging": False})
            legendary = h[0].startswith("LEGENDARY")
            if g:
                prev = g
            if not h[1]:
                continue
            t = h[1]
        t = re.sub(r"^([a-z])(?=[a-z]+\. [A-Z])", lambda m: m.group(1).upper(), t) if not paras or paras[-1]["heading"] or (prev and g and g[2] - prev[3] > 3.6) else t
        ft = fix(t)
        last = paras[-1] if paras else None
        new, indent, hanging = last is None or last["heading"], False, False
        if g and prev and prev[:2] == g[:2] and last and not last["heading"]:
            gap, dx = g[2] - prev[3], g[4] - prev[4]
            if gap > 3.6:
                new = True
                indent = dx > 4 and not last.get("hanging")
            elif dx > 4:  # indented under the line above
                one_line = last.get("lines", 1) == 1 and ENTRY.match(fix(last["text"]))
                if SENTENCE_END.search(last["text"]) and not last.get("hanging") and not legendary and not one_line:
                    new, indent = True, True
                else:
                    hanging = True
            elif dx < -4 and last.get("hanging"):
                new = True  # back at the margin: the next option
            elif legendary and ENTRY.match(ft) and SENTENCE_END.search(last["text"]):
                new = True
        elif g and prev and last and not last["heading"]:
            new = bool(SENTENCE_END.search(last["text"])) and bool(ENTRY.match(ft))
        spell = bool(SPELL_LINE.match(ft))
        if last and last["spell"] and not spell and ENTRY.match(ft):
            new = True  # a trait right under the last spell line
        if spell or new:
            add(t, spell=spell, indent=indent)
        else:
            last["text"] = (last["text"][:-1] + t) if re.search(r"[a-z]-$", last["text"]) else last["text"] + " " + t
            last["hanging"] = last["hanging"] or hanging
            last["lines"] = last.get("lines", 1) + 1
        if g:
            prev = g
    return paras


ATTACK_START = re.compile(r"^(?:Melee|Ranged|Melee or Ranged) (?:Weapon|Spell) Attack:")


def attack_numbers(desc):
    """attack_bonus, damage_dice ("2d10+1d8": every damage roll of the hit), damage_bonus, as in the SRD file; other
    entries get damage_dice when they roll damage."""
    out = {}
    m = re.search(r"Attack:\s*\+(\d+) to hit", desc)
    if m:
        out["attack_bonus"] = int(m.group(1))
    hit = desc[desc.index("Hit:") :] if "Hit:" in desc else desc
    first = re.split(r"(?<=[a-z]\.)\s", hit.split("\n")[0])[0]  # the hit's own sentence, not what follows it
    rolls = re.findall(r"\d+ \((\d+d\d+)(?:\s*([+\-])\s*(\d+))?\)", first)
    if rolls:
        out["damage_dice"] = "+".join(r[0] for r in rolls)
        if rolls[0][1]:
            out["damage_bonus"] = int(rolls[0][2]) * (1 if rolls[0][1] == "+" else -1)
    return out


def entries(paras):
    """{special_abilities, actions, reactions, legendary_actions, legendary_desc}."""
    out = {"special_abilities": [], "actions": [], "reactions": [], "legendary_actions": [], "legendary_desc": ""}
    sec, kind = "special_abilities", None
    for p in paras:
        t = fix(clean(join_hyphens(p["text"])))
        if p["heading"]:
            sec = SECTIONS[p["text"].strip(" .").upper()]
            continue
        typ = re.match(r"^ACTIONS FOR TYPE (\d)\s*(.*)$", t, re.I)
        if typ:  # the yuan-ti malison: one set of actions per type ("Type 1: Multiattack …")
            sec, kind, t = "actions", typ.group(1), typ.group(2)
        lst = out[sec]
        if p["spell"] and lst:
            lst[-1]["desc"] += ("\n\n" if "\n" not in lst[-1]["desc"] else "\n") + t
            continue
        if sec != "legendary_actions" and re.match(r"^The [\w -]+ can take \d legendary actions", t):
            sec, lst = "legendary_actions", out["legendary_actions"]  # the heading is missing from the scan's text
        m = ENTRY.match(t)
        if m and p["hanging"] and sec in ("actions", "special_abilities") and lst and re.search(r"(following|these) [\w ]*(breath weapons|options|ways)[\w ,]*[.:]$|:$", lst[-1]["desc"].split(chr(10))[0]):
            lst[-1]["desc"] += chr(10) + t  # an option of the entry above ("Fire Breath." under "Breath Weapons")
            continue
        if m and sec == "special_abilities" and (m.group(1).strip() == "Multiattack" or ATTACK_START.match(m.group(2))):
            sec, lst = "actions", out["actions"]  # the ACTIONS heading is missing from the scan's text
        if m and not p["indent"] and not (sec == "legendary_actions" and not lst and not out["legendary_desc"] and re.match(r"^The\b", t)):
            lst.append({"name": (f"Type {kind}: " if kind and sec == "actions" else "") + m.group(1).strip(), "desc": m.group(2).strip()})
        elif sec == "legendary_actions" and not lst:
            out["legendary_desc"] = (out["legendary_desc"] + " " + t).strip()
        elif lst:
            lst[-1]["desc"] += "\n" + t
        else:
            lst.append({"name": "", "desc": t})
    for sec in ("actions", "reactions", "legendary_actions"):
        for a in out[sec]:
            a.update(attack_numbers(a["desc"]))
    return out


def to_monster(b, name):
    lines = b["lines"]
    size, typ, sub, al, swarm = header(lines[0])
    f, scores, after = split_fields(lines[1:])
    geo = b["geo"][len(lines) - len(after) :]
    ac, ac_desc = parse_ac(f.get("ac", ""))
    hp, dice = parse_hp(f.get("hp", ""))
    cr, xp = parse_challenge(f.get("challenge", ""))
    saves = parse_bonuses(f.get("saves", ""), list(SHORT))
    skills = parse_bonuses(f.get("skills", ""), SKILLS)
    e = entries(paragraphs(after, geo))
    m = {
        "slug": slugify(name),
        "name": name,
        "size": size,
        "type": typ,
        "subtype": sub,
        "alignment": al,
        "armor_class": ac,
        "armor_desc": ac_desc,
        "hit_points": hp,
        "hit_dice": dice,
        "speed": parse_speed(f.get("speed", "")),
    }
    for i, a in enumerate(ABIL):
        m[a] = scores[i][0] if i < len(scores) else None
    for k, a in SHORT.items():
        m[a + "_save"] = saves.get(k)
    m.update({
        "skills": skills,
        "damage_vulnerabilities": f.get("vuln", ""),
        "damage_resistances": f.get("res", ""),
        "damage_immunities": f.get("imm", ""),
        "condition_immunities": f.get("cimm", ""),
        "senses": f.get("senses", ""),
        "languages": f.get("languages", "").replace("-", "—") if f.get("languages", "").strip() in ("-", "—", "") else f.get("languages", ""),
        "challenge_rating": cr,
        "challenge_note": re.sub(r"^[^)]*\)\s*", "", f.get("challenge", "")).strip(" ;") or None,
        "cr": eval(cr) if cr and re.fullmatch(r"\d+(/\d+)?", cr) else None,  # noqa: S307 (digits and one slash)
        "actions": e["actions"] or None,
        "bonus_actions": None,
        "reactions": e["reactions"] or None,
        "legendary_desc": e["legendary_desc"],
        "legendary_actions": e["legendary_actions"] or None,
        "special_abilities": e["special_abilities"] or None,
        "environments": [],
        "book": "MM",
        "_xp": xp,
        "_mods": [md for _, md in scores],
        "_swarm": bool(swarm),
    })
    return m


# ---------- checks ----------


def avg(dice):
    """Average of "2d6 + 5" / "17d12+85" / "2d10+1d8", rounded down."""
    total = 0.0
    for sign, term in re.findall(r"([+\-]?)\s*(\d+d\d+|\d+)", dice):
        if "d" in term:
            n, d = term.split("d")
            v = int(n) * (int(d) + 1) / 2
        else:
            v = int(term)
        total += -v if sign == "-" else v
    return int(total)


def checks(m):
    out = []
    if None in (m["armor_class"], m["hit_points"], m["challenge_rating"]) or any(m[a] is None for a in ABIL):
        out.append("missing: " + ", ".join(k for k in ["armor_class", "hit_points", "challenge_rating", *ABIL] if m[k] is None))
        return out
    for i, a in enumerate(ABIL):
        if i < len(m["_mods"]) and mod(m[a]) != m["_mods"][i]:
            out.append(f"{a} {m[a]} with modifier {m['_mods'][i]:+d}")
    md = re.match(r"^(\d+)d(\d+)([+\-]\d+)?$", m["hit_dice"] or "")
    if not md:
        out.append(f"hit dice {m['hit_dice']!r}")
    else:
        n, d = int(md.group(1)), int(md.group(2))
        if d != HIT_DIE[m["size"]] and not m["_swarm"]:
            out.append(f"hit die d{d} for {m['size']}")
        bonus = int(md.group(3) or 0)
        if bonus != n * mod(m["constitution"]):
            out.append(f"hit dice bonus {bonus} vs {n} x CON mod {mod(m['constitution'])}")
        if avg(m["hit_dice"]) != m["hit_points"]:
            out.append(f"hit points {m['hit_points']} vs average {avg(m['hit_dice'])}")
    if m["_xp"] not in XP.get(m["challenge_rating"], []):
        out.append(f"challenge {m['challenge_rating']} with {m['_xp']} XP")
    pp = re.search(r"passive Perception (\d+)", m["senses"])
    if not pp:
        out.append(f"senses {m['senses']!r}")
    else:
        want = 10 + m["skills"].get("perception", mod(m["wisdom"]))
        if int(pp.group(1)) != want:
            out.append(f"passive Perception {pp.group(1)} vs {want}")
    for sec in ("actions", "reactions", "legendary_actions", "special_abilities"):
        for a in m[sec] or []:
            if not a["name"]:
                out.append(f"{sec}: text with no name: {a['desc'][:60]!r}")
            for full in re.finditer(r"(\d+) \((\d+d\d+(?: [+\-] \d+)?)\)", a["desc"]):
                if avg(full.group(2).replace(" ", "")) != int(full.group(1)):
                    out.append(f"{a['name']}: {full.group(0)} (average {avg(full.group(2).replace(' ', ''))})")
            if re.search(r"[^\x20-\x7e\n—’•]", a["desc"] + a["name"]):
                out.append(f"{a['name']}: odd characters {re.findall(r'[^\x20-\x7e\n—’•]', a['desc'] + a['name'])}")
    return out


# ---------- main ----------


def index():
    out = []
    for l in INDEX.read_text(encoding="utf-8").splitlines()[1:]:
        n, p = l.split(" | ")
        out.append((n, int(p)))
    return out


def match(blocks, idx):
    """Each block's index name (by name and page), or None."""
    for b in blocks:
        best = (0.0, None)
        for n, p in idx:
            if abs(p - b["page"]) > 2:
                continue
            r = SequenceMatcher(None, norm(b["name"]), norm(n)).ratio()
            if norm(n) and norm(n) in norm(b["name"]):
                r = max(r, 0.9)
            if r > best[0]:
                best = (r, n)
        b["match"] = best[1] if best[0] >= 0.5 else None
    best = {}
    for b in blocks:  # the same name twice (a template's lines read as a block): the fuller one
        if b["match"] and (b["match"] not in best or len(b["lines"]) > len(best[b["match"]]["lines"])):
            best[b["match"]] = b
    return [b for b in blocks if b["match"] and best[b["match"]] is b]


def apply_fixes(slug, b, fx):
    for old, new in fx.get("lines", []):
        joined = "\n".join(b["lines"])
        if old not in joined:
            raise SystemExit(f"{slug}: line fix not found: {old!r}")
        b["lines"] = joined.replace(old, new).split("\n")
        b["geo"] = b["geo"][: len(b["lines"])] + [None] * (len(b["lines"]) - len(b["geo"]))


def ocr_rows(seg):
    """The second reading of one box region as rows: [(y0, y1, x0, text)], boxes on one line joined (cells by two spaces)."""
    from mmocr import read_clip

    pdf, col, lo, hi = seg
    boxes = sorted((r for r in read_clip(pdf, col, lo - 2, hi + 2) if r[5] >= 0.6), key=lambda r: (r[1] + r[3]) / 2)
    rows = []
    for x0, y0, x1, y1, t, _ in boxes:
        yc = (y0 + y1) / 2
        if rows and abs(rows[-1]["yc"] - yc) < 3.5:
            rows[-1]["b"].append((x0, x1, t))
            rows[-1]["y0"], rows[-1]["y1"] = min(rows[-1]["y0"], y0), max(rows[-1]["y1"], y1)
        else:
            rows.append({"yc": yc, "y0": y0, "y1": y1, "b": [(x0, x1, t)]})
    out = []
    for r in rows:
        bs = sorted(r["b"])
        text, prev = "", None
        for x0, x1, t in bs:
            text += ("" if prev is None else "  " if x0 - prev > 10 else " ") + t
            prev = x1
        out.append((r["y0"], r["y1"], bs[0][0], text))
    return out


def fill_missing(b, report, name):
    """Lines of the box that the scan's text layer lacks, taken from the second reading at their place."""
    geo_rows = [(i, g) for i, g in enumerate(b["geo"]) if g]
    if not geo_rows:
        return
    first = geo_rows[0][1]
    for seg in b.get("segs", []):
        pdf, col = seg[0], seg[1]
        have = [(g[2] + g[3]) / 2 for _, g in geo_rows if g[0] == pdf and g[1] == col]
        for y0, y1, x0, t in ocr_rows(seg):
            yc = (y0 + y1) / 2
            if (pdf, col) == (first[0], first[1]) and yc < first[2]:
                continue  # the name and type line above the first line read
            if any(abs(yc - h) < 4 for h in have) or len(re.sub(r"\W", "", t)) < 3 or re.fullmatch(r"\d{1,3}", t.strip()):
                continue
            # insert before the first line of this column that lies below it (or after the column's last line)
            at = next((i for i, g in enumerate(b["geo"]) if g and (g[0], g[1]) == (pdf, col) and (g[2] + g[3]) / 2 > yc), None)
            if at is None:
                later = [i for i, g in enumerate(b["geo"]) if g and (g[0], g[1]) > (pdf, col)]
                at = later[0] if later else len(b["lines"])
            b["lines"].insert(at, t)
            b["geo"].insert(at, [pdf, col, round(y0, 1), round(y1, 1), round(x0, 1)])
            have.append(yc)
            report.append(f"{name} p{b['page']}: line added from the second reading: {t[:70]!r}")


def check_words(m, b, report):
    """Words where the two readings disagree: fixed when the second reading settles it, else listed (textcheck.reconcile)."""
    from textcheck import CACHE as OCR2, reconcile

    key = f"{b['pdf']}-{b['col']}-{b['y']}"
    f = OCR2 / f"MMSTAT-{key}.json"
    f.parent.mkdir(parents=True, exist_ok=True)
    # only this block's own lines (a box region can hold a neighbour or a sidebar too)
    span = {}
    for g in b["geo"]:
        if g:
            lo, hi = span.get((g[0], g[1]), (9999, 0))
            span[(g[0], g[1])] = (min(lo, g[2]), max(hi, g[3]))
    rows = [r[3].replace("  ", " ") for seg in b.get("segs", []) for r in ocr_rows(seg) if (seg[0], seg[1]) in span and span[(seg[0], seg[1])][0] - 3 <= r[0] <= span[(seg[0], seg[1])][1] + 3]
    f.write_text(json.dumps([rows], ensure_ascii=False), encoding="utf-8")
    for sec in ("special_abilities", "actions", "reactions", "legendary_actions"):
        for a in m[sec] or []:
            joined = f"{a['name']}. {a['desc']}" if a["name"] else a["desc"]
            parts = joined.split("\n")
            fixed, left = reconcile("MMSTAT", [key], [p for p in parts if p.strip()])
            if len(fixed) == len([p for p in parts if p.strip()]):
                it = iter(fixed)
                t = "\n".join(next(it) if p.strip() else p for p in parts)
                if a["name"]:
                    nm = ENTRY.match(t)
                    if nm:
                        a["name"], a["desc"] = nm.group(1).strip(), t[nm.end(1) + 1 :].strip()
                else:
                    a["desc"] = t
            for l in left:
                if re.search(r"\[\|[a-z0-9]{30,}\]", l):
                    continue  # the second reading has more there: a neighbour's or a sidebar's lines (lost lines are filled above)
                report.append(f"{m['name']} p{m['page']}: {a['name']}: {l}")


def replace_fixes(m, fx):
    """Apply the hand fixes' [old, new] pairs to the monster; returns it and the olds found."""
    used = set()
    for old, new_text in fx.get("replace", []):
        dumped = json.dumps(m, ensure_ascii=False)
        old_j, new_j = json.dumps(old, ensure_ascii=False)[1:-1], json.dumps(new_text, ensure_ascii=False)[1:-1]
        if old_j not in dumped and old in dumped:  # a fix of the structure itself ('{"name": "", …')
            old_j, new_j = old, new_text
        if old_j in dumped:
            m = json.loads(dumped.replace(old_j, new_j))
            used.add(old)
    return m, used


def main(compare):
    blocks = json.loads(BLOCKS.read_text(encoding="utf-8"))
    idx = index()
    fixes = json.loads(FIXES.read_text(encoding="utf-8")) if FIXES.exists() else {}
    srd = {m["name"].lower(): m for m in json.loads((ROOT / "public/srd-monsters.json").read_text(encoding="utf-8"))}
    alias = {"diseased giant rat": "giant rat (diseased)", "succubus/incubus": "succubus/incubus"}
    new, report = [], []
    for b in match(blocks, idx):
        name = b["match"]
        if name in ("Incubus", "Succubus"):
            name = "Succubus/Incubus"
        slug = slugify(name)
        fx = fixes.get(slug, {})
        apply_fixes(slug, b, fx)
        is_srd = alias.get(name.lower(), name.lower()) in srd
        if not is_srd or "--srd-ocr" in sys.argv:
            fill_missing(b, report, name)
        try:
            m = to_monster(b, name)
        except Exception as ex:  # noqa: BLE001
            report.append(f"{name} p{b['page']}: FAILED {ex!r}")
            continue
        for k, v in fx.get("set", {}).items():
            m[k] = v
        s = srd.get(alias.get(name.lower(), name.lower()))
        if s:
            if compare and (slug in sys.argv or not [a for a in sys.argv[1:] if not a.startswith("--")]):
                for d in compare_srd(m, s):
                    report.append(f"SRD {name} p{b['page']}: {d}")
            continue
        m["page"] = b["page"]
        # hand fixes, checked on the page image: before the word check (so it sees them) and after it (in case it put a
        # slip back from the neighbouring column)
        m, used = replace_fixes(m, fx)
        words_left = []
        check_words(m, b, words_left)
        m, used2 = replace_fixes(m, fx)
        for old, _ in fx.get("replace", []):
            if old not in used | used2:
                report.append(f"{name}: hand fix not found: {old!r}")
        report += [w for w in words_left if not any(o in w for o in fx.get("ok", []))]
        left = [c for c in checks(m) if not any(o in c for o in fx.get("ok", []))]
        for c in left:
            report.append(f"{name} p{b['page']}: {c}")
        new.append(m)
    print("\n".join(report))
    print(len(new), "new monsters,", len(report), "lines to settle")
    clean = [{k: v for k, v in m.items() if not k.startswith("_") and k != "page" and not (k == "challenge_note" and v is None)} for m in sorted(new, key=lambda m: m["name"])]
    OUT.write_text(json.dumps(clean, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # their Monster Manual pages beside the SRD monsters' (src/monsters.ts mmPage)
    pages_file = ROOT / "src/data/mmPages.json"
    raw = pages_file.read_bytes().decode("utf-8")
    pages = json.loads(raw)
    pages.update({m["slug"]: m["page"] for m in new})
    eol = "\r\n" if "\r\n" in raw else "\n"
    pages_file.write_bytes((json.dumps(dict(sorted(pages.items())), indent=1).replace("\n", eol) + eol).encode("utf-8"))


def compare_srd(m, s):
    out = []
    for k in ["size", "type", "armor_class", "hit_points", "hit_dice", *ABIL, *[a + "_save" for a in ABIL], "challenge_rating"]:
        a, b = m.get(k), s.get(k)
        if k == "hit_dice":
            b = (b or "").replace(" ", "")
        if a != b:
            out.append(f"{k}: {a!r} vs {b!r}")
    if m["skills"] != s["skills"]:
        out.append(f"skills: {m['skills']} vs {s['skills']}")
    if {k: v for k, v in m["speed"].items() if k != "notes"} != {k: v for k, v in s["speed"].items() if k != "notes"}:
        out.append(f"speed: {m['speed']} vs {s['speed']}")
    for sec in ("special_abilities", "actions", "reactions", "legendary_actions"):
        an = [a["name"] for a in m[sec] or []]
        bn = [a["name"] for a in s[sec] or [] if not a["name"].startswith("Variant")]
        if [norm(x) for x in an] != [norm(x) for x in bn]:
            out.append(f"{sec} names: {an} vs {bn}")
            continue
        for a, b in zip(m[sec] or [], s[sec] or []):
            r = SequenceMatcher(None, norm(a["desc"]), norm(b["desc"])).ratio()
            if r < 0.97:
                out.append(f"{sec} {a['name']}: text {r:.2f}")
            for k in ("attack_bonus", "damage_dice", "damage_bonus"):
                if k in b and b.get(k) and a.get(k) != b.get(k):
                    out.append(f"{a['name']} {k}: {a.get(k)!r} vs {b.get(k)!r}")
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main("--srd" in sys.argv)
