"""XGE Magic Item Tables (printed pp.140-145): rows (item, type, attunement).
Structure (rows, type, attunement) from the page's word positions; the item names come from the clean text copy, picked as the
closest match to what the page's text layer says (it drops spaces and confuses letters: "ofvvater")."""
import difflib
import json
import os
import re
import sys

import pymupdf

PDF = "reference/books/XGE.pdf"
TXT = "reference/books/XGE.full.txt"
TYPES = ["Armor", "Weapon", "Wondrous item", "Potion", "Ring", "Rod", "Staff", "Wand", "Scroll"]
TYPE_RE = r"(?:%s)" % "|".join(TYPES)
ATT_RE = r"(?:Yes|No)(?:\s*\([^)]*\))?"
SIDES = ((55, 150, 214, 280), (305, 400, 464, 540))  # item, type, attune column starts and the end of the attune column per side


def fold(s):
    return re.sub(r"[^a-z]", "", s.lower().replace("vv", "w").replace("ﬂ", "fl").replace("ﬁ", "fi"))


def txt_names():
    L = [x.strip() for x in open(TXT, encoding="utf-8", errors="replace").read().split("\n")[24090:25671]]
    merged = []
    for t in L:
        if not t:
            continue
        if merged and re.match(r"^[a-z]", t):
            merged[-1] += " " + t
        else:
            merged.append(t)
    out = set()
    for t in merged:
        for chunk in re.split(r"\b%s\b(?:\s+%s)?" % (TYPE_RE, ATT_RE), t):
            c = chunk.strip(" ,")
            if 3 <= len(c) <= 60 and not re.match(r"^(Item|Type|Attune|Minor|Major|CHAPTER|\d)", c, re.I) and c.count(" ") < 9:
                out.add(c)
    return sorted(out)


def classify_head(words, i):
    w = words[i]
    if w[4].strip(",") != "ITEMS":
        return None
    line = [x for x in words if abs(x[1] - w[1]) < 3.5]
    left = [x for x in line if x[2] <= w[0] + 1 and w[0] - x[2] < 12]
    right = sorted([x for x in line if x[0] >= w[2] - 1 and x[0] - w[2] < 12], key=lambda x: x[0])
    if not left or not right:
        return None
    first = left[-1]
    if not (first[4].isupper() or first[4] in ("MAioa",)):
        return None
    r = right[0][4].upper().strip(",")
    rar = {"COMMON": "Common", "UNCOMMON": "Uncommon", "RARE": "Rare", "LEGENDARY": "Legendary", "VERY": "Very rare"}.get(r)
    if not rar:
        return None
    return ("Minor" if first[4].upper().startswith("MIN") else "Major") + " Items, " + rar, first[0], first[1]


def read_page(page, state, rows_by_table):
    words = [w for w in page.get_text("words")]
    words.sort(key=lambda w: (w[1], w[0]))
    heads = []
    for i, w in enumerate(words):
        h = classify_head(words, i)
        if h:
            heads.append(h)
    for side, (x_item, x_type, x_att, x_end) in enumerate(SIDES):
        sw = [w for w in words if (x_item - 12 <= w[0] < x_end) and not (side == 0 and w[0] >= 300)]
        if side == 1:
            sw = [w for w in words if w[0] >= 295 and w[0] < x_end]
        # tables start at the headings of this side
        hs = sorted([h for h in heads if (h[1] < 300) == (side == 0)], key=lambda h: h[2])
        zones = []  # (table name or None for the continuation, y0, y1)
        ys = [h[2] for h in hs]
        bounds = [0] + ys + [800]
        names = [None] + [h[0] for h in hs]
        for k in range(len(names)):
            zones.append((names[k], bounds[k] - 2 if k else 0, bounds[k + 1] - 2))
        for name, y0, y1 in zones:
            if name is None:
                name = state["cur"]
            else:
                state["cur"] = name
            if name is None:
                continue
            zw = [w for w in sw if y0 <= w[1] < y1]
            anchors = sorted({round(w[1]) for w in zw if (x_type - 4 <= w[0] < x_att - 4 or x_att - 4 <= w[0] < x_end) and not re.match(r"^(Type|Attune|Mme)", w[4])})
            # merge anchors within 3pt
            rows = []
            for y in anchors:
                if rows and y - rows[-1] < 4:
                    continue
                rows.append(y)
            header_y = min([w[1] for w in zw if w[4] in ("Item", "Type")] or [-1])
            rows = [y for y in rows if y > header_y + 2]
            for r_i, y in enumerate(rows):
                nxt = rows[r_i + 1] if r_i + 1 < len(rows) else y + 30
                def text_of(ws):
                    ws = sorted(ws, key=lambda w: (round(w[1] / 5), w[0]))
                    return " ".join(w[4] for w in ws)

                item = [w for w in zw if w[0] < x_type - 4 and y - 3 <= w[1] < min(nxt - 3, y + 14)]
                typ = [w for w in zw if x_type - 4 <= w[0] < x_att - 4 and y - 3 <= w[1] < y + 4]
                att = [w for w in zw if x_att - 4 <= w[0] < x_end and y - 3 <= w[1] < min(nxt - 3, y + 14)]
                a_txt = text_of(att)
                if "(" in a_txt and ")" not in a_txt:
                    pass
                rows_by_table.setdefault(name, []).append((text_of(item), text_of(typ), a_txt))


def read_tables(first=140, last=146):
    d = pymupdf.open(PDF)
    state = {"cur": None}
    out = {}
    for pg in range(first, last + 1):
        read_page(d[pg], state, out)
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    T = read_tables()
    for k, v in T.items():
        print(k, len(v))
        if "-v" in sys.argv:
            for r in v:
                print("   ", r)


def resolve(tables):
    """Rows with clean names: [(name, type, attune, matched?)] per table."""
    cands = txt_names()
    keys = {fold(c): c for c in cands}
    out = {}
    for tname, rows in tables.items():
        res = []
        for item, typ, att in rows:
            k = fold(item)
            best = difflib.get_close_matches(k, list(keys), n=1, cutoff=0.82)
            name = keys[best[0]] if best else item
            t = (difflib.get_close_matches(typ.strip(), TYPES, n=1, cutoff=0.5) or [typ])[0]
            if typ.lower().startswith("wondrous"):
                t = "Wondrous item"
            a = att.strip()
            a = ("Yes" if a[:1].upper() in "YV" else "No" if a[:1].upper() in "NM" else a) + (" " + re.search(r"\(.*\)?", a).group(0) if "(" in a else "")
            res.append((name, t, a, bool(best)))
        out[tname] = res
    return out
