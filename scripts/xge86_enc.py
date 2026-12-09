"""XGE random encounter tables (pdf pp.93-113, printed 92-112): d100 tables read from the OCR boxes (ocrboxes.py).
A row = a range box (x ~ 180-245) and the text box(es) to its right (x >= 245); a text line with no range box beside it continues the row above.
Ranges are rebuilt from the 1..100 sequence (a row starts the number after the one before it). tables() -> [{"title", "rows": [(range, text)], "flags": [...]}]"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import ocrboxes  # noqa: E402

HEAD = re.compile(r"^(.*?)\s*ENCOUNTERS?\s*\(\s*LEVELS?\s*([\dOo]+)\s*[-\u2013\u2014]\s*([\dOo]+)\s*\)", re.I)
RNG = re.compile(r"^\s*([\dOolIS]{1,3})\s*(?:[-\u2013\u2014~=_]\s*([\dOolIS]{1,3}))?\s*$")


def num(t):
    t = t.replace("O", "0").replace("o", "0").replace("l", "1").replace("I", "1").replace("S", "5")
    return int(t) if t.isdigit() else None


def clean(t):
    t = re.sub(r"\b[Il](?=d(?:3|4|6|8|10|12|20|100)\b)", "1", t)
    t = re.sub(r"\b(\d)d(\d+)\b", r"\1d\2", t)
    t = re.sub(r"(\d)\s*\+\s*(\d)", r"\1 + \2", t)
    t = re.sub(r"(\d+d\d+)(?=[A-Za-z])", r"\1 ", t)
    t = re.sub(r"(?<=[a-z])(\d+d\d+)", r" \1", t)
    t = re.sub(r"(\d)(?=[a-z]{3})", r"\1 ", t)
    t = re.sub(r"\bor(\d)", r"or \1", t)
    t = re.sub(r"\band(\d)", r"and \1", t)
    return re.sub(r"\s+", " ", t).strip()


_VOCAB = None


def vocab():
    global _VOCAB
    if _VOCAB is None:
        txt = open(Path(__file__).resolve().parent.parent / "reference/books/XGE.full.txt", encoding="utf-8", errors="replace").read()
        _VOCAB = set(re.findall(r"[a-z][a-z'’\-]+", txt.lower())) | set(re.findall(r"[A-Za-z][A-Za-z'’\-]+", txt))
    return _VOCAB


def segment(core, v):
    """The fewest vocabulary words that spell `core` (None when there is no way)."""
    n = len(core)
    best = [None] * (n + 1)
    best[0] = []
    low = core.lower()
    for i in range(1, n + 1):
        for j in range(max(0, i - 24), i):
            if best[j] is None:
                continue
            w = core[j:i]
            ok = (len(w) >= 2 or w in ("a", "A", "I")) and (w.lower() in v or w in v)
            if ok and (best[i] is None or len(best[j]) + 1 < len(best[i])):
                best[i] = best[j] + [w]
    return best[n]


def unglue(t):
    """"thefinal" -> "the final": a long word that isn't in the book's text but splits into words that are; punctuation not followed by a space."""
    v = vocab()
    t = re.sub(r"([,;:)])(?=[A-Za-z])", r" ", t)
    out = []
    for w in t.split(" "):
        for part in re.split(r"(?<=[a-z])-(?=[a-z])", w):
            pass
        core = re.sub(r"^[^A-Za-z]+|[^A-Za-z]+$", "", w)
        if len(core) >= 6 and core.lower() not in v and core not in v and "-" not in core:
            seg = segment(core, v)
            if seg and len(seg) <= 6:
                w = w.replace(core, " ".join(seg))
        elif "-" in core and core.lower() not in v:
            parts = core.split("-")
            fixed = []
            for pt in parts:
                if len(pt) >= 6 and pt.lower() not in v:
                    sg = segment(pt, v)
                    fixed.append(" ".join(sg) if sg and len(sg) <= 6 else pt)
                else:
                    fixed.append(pt)
            w = w.replace(core, "-".join(fixed))
        out.append(w)
    return " ".join(out)


def join(lines):
    out = ""
    for l in lines:
        l = l.strip()
        if out.endswith("-") and l[:1].islower():
            out = out[:-1] + l
        else:
            out = (out + " " + l).strip()
    return unglue(clean(out))


def page_items(pdf):
    """[(kind, y, text...)] in reading order: the left column top to bottom, then the right column."""
    bx = [b for b in ocrboxes.boxes("XGE", pdf) if 50 < b[1] < 1480]
    rb = sorted([b for b in bx if RNG.match(b[4].strip()) and len(b[4].strip()) <= 8 and (b[0] + b[2]) / 2 > 120], key=lambda b: (b[0] + b[2]) / 2)
    cl = []
    for b in rb:
        xc = (b[0] + b[2]) / 2
        if cl and xc - (cl[-1][-1][0] + cl[-1][-1][2]) / 2 < 45:
            cl[-1].append(b)
        else:
            cl.append([b])
    cl = [c for c in cl if len(c) >= 6]
    cols = [(sorted((b[0] + b[2]) / 2 for b in c)[len(c) // 2], sorted(b[2] for b in c)[int(len(c) * 0.9) - 1]) for c in cl]
    out = []
    for i, (xc, xe) in enumerate(cols):
        x0 = xc - 140 if i == 0 else (cols[i - 1][0] + xc) / 2 - 40
        x1 = ((xc + cols[i + 1][0]) / 2 - 40) if i + 1 < len(cols) else 99999
        col = [b for b in bx if x0 <= b[0] < x1]
        items = []
        for b in col:
            t = b[4].strip()
            yc = (b[1] + b[3]) / 2
            if HEAD.match(t):
                items.append(("head", yc, t))
            elif abs((b[0] + b[2]) / 2 - xc) < 45 and b[2] <= xe + 25 and RNG.match(t) and len(t) <= 8:
                items.append(("range", yc, t))
            elif b[0] >= xe + 4 and not re.match(r"^(d100|0OLP|Encounter|CHAPTER)", t, re.I):
                items.append(("text", yc, t, b[0]))
        items.sort(key=lambda it: it[1])
        out.extend(items)
    return out


def tables(first=93, last=113):
    out = []
    cur = None
    for pdf in range(first, last + 1):
        items = page_items(pdf)
        ranges = [it for it in items if it[0] == "range"]
        for it in items:
            if it[0] == "head":
                m = HEAD.match(it[2])
                cur = {"title": f"{m.group(1).strip().title()} Encounters (Levels {m.group(2).replace('O', '0')}–{m.group(3).replace('O', '0')})", "rows": [], "pdf": pdf}
                out.append(cur)
            elif it[0] == "text" and cur is not None:
                near = [r for r in ranges if abs(r[1] - it[1]) < 13 and abs(r[1] - it[1]) == min(abs(q[1] - it[1]) for q in ranges)]
                if near:
                    cur["rows"].append([near[0][2], [it[2]]])
                elif cur["rows"]:
                    cur["rows"][-1][1].append(it[2])
    for t in out:
        rows, prev_end, flags = [], 0, []
        toks = []
        for r, lines in t["rows"]:
            m = RNG.match(r)
            toks.append((num(m.group(1)) if m else None, num(m.group(2)) if m and m.group(2) else None))
        for i, (r, lines) in enumerate(t["rows"]):
            a, b = toks[i]
            start = prev_end + 1
            nxt = toks[i + 1][0] if i + 1 < len(toks) else None
            if a != start:
                flags.append(f"row {i + 1}: start {a} read, {start} expected")
            end = start
            if b is not None and start < b <= start + 12:
                end = b
            if nxt is not None and nxt > start and nxt - 1 != end and nxt <= start + 12:
                end = nxt - 1
            rows.append(("%02d" % start if start < 100 else "00", end, join(lines)))
            prev_end = end
        t["rows"] = [((("%02d" % a) if a != 100 else "00") if a == e else ("%02d" % a if a != 100 else "00") + "\u2013" + ("%02d" % e if e != 100 else "00"), txt) for a, e, txt in [(int(x[0]) if x[0] != "00" else 100, x[1], x[2]) for x in rows]]
        t["flags"] = flags + ([] if prev_end == 100 else [f"ends at {prev_end}"])
    return out





STRIPS = Path(__file__).resolve().parent / "out/ocrbox"


def columns(pdf):
    """[(center x, right edge x, x0, x1)] of the page's range columns (zoom-2 pixels)."""
    bx = [b for b in ocrboxes.boxes("XGE", pdf) if 50 < b[1] < 1480]
    rb = sorted([b for b in bx if RNG.match(b[4].strip()) and len(b[4].strip()) <= 8 and (b[0] + b[2]) / 2 > 120], key=lambda b: (b[0] + b[2]) / 2)
    cl = []
    for b in rb:
        xc = (b[0] + b[2]) / 2
        if cl and xc - (cl[-1][-1][0] + cl[-1][-1][2]) / 2 < 45:
            cl[-1].append(b)
        else:
            cl.append([b])
    cl = [c for c in cl if len(c) >= 6]
    cols = [((sorted((b[0] + b[2]) / 2 for b in c)[len(c) // 2]), sorted(b[2] for b in c)[int(len(c) * 0.9) - 1]) for c in cl]
    out = []
    for i, (xc, xe) in enumerate(cols):
        x0 = xc - 140 if i == 0 else (cols[i - 1][0] + xc) / 2 - 40
        x1 = ((xc + cols[i + 1][0]) / 2 - 40) if i + 1 < len(cols) else 99999
        out.append((xc, xe, x0, x1))
    return out


def strip_boxes(pdf, i, xc, xe):
    """The range column of one column of a page read again at zoom 4 on its own (the full-page reading drops many ranges): [(y in zoom-2 px, text)]."""
    import json
    f = STRIPS / f"XGE-{pdf}-r{i}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    import numpy as np
    import pymupdf as fitz
    from ocr2 import doc, engine

    pg = doc("XGE")[pdf - 1]
    r = fitz.Rect(max(0, xc / 2 - 36), 40, xe / 2 + 8, pg.rect.height - 40)
    pix = pg.get_pixmap(matrix=fitz.Matrix(4, 4), clip=r)
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3]
    res, _ = engine()(img)
    out = [[(box[0][1] + box[2][1]) / 2 / 4 * 2 + 40 * 2, text] for box, text, conf in (res or [])]
    f.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def parse_tok(t):
    m = RNG.match(t.strip())
    if not m:
        return None
    a = num(m.group(1))
    b = num(m.group(2)) if m.group(2) else None
    if a is None:
        return None
    return (a or 100), (b or (100 if b == 0 else None))


def tables2(first=93, last=113):
    """Tables from the full-page boxes (text, headings) and the range columns read again on their own."""
    out = []
    cur = None
    allcols = [(pdf, ci, c) for pdf in range(first, last + 1) for ci, c in enumerate(columns(pdf))]
    coltoks = []
    for pdf, ci, (xc, xe, x0, x1) in allcols:
        tk = []
        for y, t in strip_boxes(pdf, ci, xc, xe):
            pt = parse_tok(t)
            if pt:
                tk.append((y, pt))
        coltoks.append(sorted(tk))
    for k, (pdf, ci, (xc, xe, x0, x1)) in enumerate(allcols):
        bx = [b for b in ocrboxes.boxes("XGE", pdf) if 50 < b[1] < 1480]
        col = [b for b in bx if x0 <= b[0] < x1]
        heads = [(((b[1] + b[3]) / 2), b[4].strip()) for b in col if HEAD.match(b[4].strip())]
        toks = coltoks[k]
        texts = sorted([(((b[1] + b[3]) / 2), b[4].strip()) for b in col if b[0] >= xe + 4 and not HEAD.match(b[4].strip()) and not re.match(r"^(d100|0OLP|Encounter|CHAPTER|DLP|oOLP)", b[4].strip(), re.I)])
        last = toks[-1][0] if toks else 0
        texts = [(y, t) for y, t in texts if y <= last + 52]  # below the last row: a handwritten note
        events = [(y, "head", t) for y, t in heads] + [(y, "text", t) for y, t in texts]
        events.sort(key=lambda e: e[0])
        for y, kind, t in events:
            if kind == "head":
                m = HEAD.match(t)
                cur = {"title": f"{m.group(1).strip().title()} Encounters (Levels {m.group(2).replace('O', '0')}–{m.group(3).replace('O', '0')})", "rows": [], "pdf": pdf, "flags": []}
                out.append(cur)
                continue
            if cur is None:
                continue
            near = [(abs(ty - y), ty, tk) for ty, tk in toks if abs(ty - y) < 13]
            if near:
                near.sort()
                cur["rows"].append({"tok": near[0][2], "lines": [t], "y": y, "pdf": pdf, "col": ci})
                cur["pe"] = near[0][2][1] or near[0][2][0]
                continue
            prev = cur["rows"][-1] if cur["rows"] else None
            nxt = next((tk for ty, tk in toks if ty > y), None)
            j = k + 1
            while nxt is None and j < len(allcols):
                nxt = coltoks[j][0][1] if coltoks[j] else None
                j += 1
            pe = cur.get("pe", 0)
            if nxt is not None and nxt[0] <= pe:
                nxt = None  # the first range of the next table
            newrow = False
            if prev is None:
                newrow = True
            elif nxt is not None and nxt[0] > pe + 1 and nxt[0] != 1 and not t[:1].islower() and not prev["lines"][-1].endswith("-"):
                newrow = True
            elif nxt is None and pe < 100 and re.match(r"^\d", t) and not prev["lines"][-1].endswith(("or", "and", "with", "of", "the")):
                newrow = True
            if newrow:
                cur["rows"].append({"tok": None, "lines": [t], "y": y, "pdf": pdf, "col": ci})
                cur["pe"] = pe + 1
            else:
                prev["lines"].append(t)
    for t in out:
        rows, flags, pe = [], [], 0
        for ri, r in enumerate(t["rows"]):
            if r["tok"] is None:
                nx = t["rows"][ri + 1] if ri + 1 < len(t["rows"]) else None
                a, b = pe + 1, pe + 1
                if nx is None:
                    b = 100
                elif nx["tok"] is not None and nx["tok"][0] > pe + 1:
                    b = nx["tok"][0] - 1
            else:
                a, b = r["tok"][0], r["tok"][1]
            start = pe + 1
            if a != start:
                flags.append(f"{start}: read {a}")
            end = b if (b is not None and b >= start and b <= start + 40) else start
            rows.append((start, end, join(r["lines"])))
            r["calc"] = (start, end)
            pe = end
        t["raw"] = [(r.get("tok"), r["lines"], r.get("calc")) for r in t["rows"]]
        t["rows"] = [(("%02d" % a if a < 100 else "00") if a == e else ("%02d" % a if a < 100 else "00") + "–" + ("%02d" % e if e < 100 else "00"), txt) for a, e, txt in rows]
        t["flags"] = flags + ([] if pe == 100 else [f"ends at {pe}"])
    return out


if __name__ == "__main__" and "--strips" in sys.argv:
    for pdf in range(93, 114):
        for i, (xc, xe, x0, x1) in enumerate(columns(pdf)):
            strip_boxes(pdf, i, xc, xe)
        print(pdf, flush=True)


if __name__ == "__main__" and "--strips" not in sys.argv:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    T = tables2() if "--v2" in sys.argv else tables()
    print(len(T))
    for t in T:
        print(t["pdf"], t["title"], len(t["rows"]), t["flags"][:4])


TEXT_FIXES = [  # (regex, replacement): what the scan reader gets wrong in the rows
    (r"\x01", ","), (r"\(guards, with", "(guards) with"), (r"tea ring", "tearing"), (r"for1 mile", "for 1 mile"), (r"\bofthe\b", "of the"),
    (r"\b[A-Za-z](?=d(?:3|4|6|8|10|12|20|100)\b)", "1"),
    (r"\bidio\b", "1d10"),
    (r"(\d) dio\b", r"\1d10"),
    (r"doppel\. ?ganger", "doppelganger"),
    (r"will-o?0'?-wisp", "will-o'-wisp"), (r" half buried in the sand$", ""),
    (r"\bAnest\b", "A nest"), (r"\bAplundered\b", "A plundered"), (r"\bAfoul\b", "A foul"), (r"\bAruined\b", "A ruined"),
    (r"\bEyeof\b", "Eye of"), (r"\bfery\b", "fiery"), (r"\bgrafti\b", "graffiti"), (r"\bflling\b", "filling"), (r"\bwebflled\b", "web-filled"),
    (r"miners'camp", "miners' camp"), (r"pota toes", "potatoes"), (r"\bAdistant.*community", "A distant boom followed by a plume of smoke rising from the other side of the community"),
    (r"^As un ken galleon.*Guide\)", "A sunken galleon with a 50% chance of a random treasure hoard inside (roll on the Treasure Hoard: Challenge 5\u201310 table in chapter 7 of the Dungeon Master's Guide)"),
    (r"weeds Looting", "weeds. Looting"),
    (r"^Awitch \(mage,? dwelling in a crude hut\.She", "A witch (mage) dwelling in a crude hut. She"), (r"\+ 2\)\.They", "+ 2). They"), (r"^1I ghost", "1 ghost"),
]
ROW_FIXES = {  # (table title start, range): text
    ("Underdark Encounters (Levels 5", "67"): "1 orc Eye of Gruumsh with 1d4 orogs and 2d10 + 3 orcs",
    ("Urban Encounters (Levels 1", "46–47"): "1d3 + 2 nobles on riding horses with an escort of 1d10 guards",
    ("Coastal Encounters (Levels 5", "36\u201340"): "A stoppered bottle containing an illegible note and half buried in the sand",
    ("Mountain Encounters (Levels 1", "01\u201302"): "1 eagle",
    ("Mountain Encounters (Levels 1", "57"): "1 druid",
    ("Coastal Encounters (Levels 1", "76\u201380"): "A lone hermit (acolyte) sitting on the beach, contemplating the meaning of the multiverse",
}
ROW_INSERT = {("Coastal Encounters (Levels 5", "33–35"): ("36–40", "A stoppered bottle containing an illegible note and half buried in the sand")}
RANGE_FIXES = {("Coastal Encounters (Levels 11", "85–88"): "87–88", ("Coastal Encounters (Levels 5", "36–43"): "41–43", ("Coastal Encounters (Levels 11", "83\u201384"): "83\u201386"}


def final_tables():
    """tables2() with the hand fixes applied: [{"title", "rows": [(range, text)]}]."""
    T = tables2()
    for t in T:
        rows = []
        for r, x in t["rows"]:
            x = next((v for (tp, rg), v in ROW_FIXES.items() if rg == r and t["title"].startswith(tp)), x)
            for pat, rep in TEXT_FIXES:
                x = re.sub(pat, rep, x)
            r = next((v for (tp, rg), v in RANGE_FIXES.items() if rg == r and t["title"].startswith(tp)), r)
            rows.append((r, x))
            ins = next((v for (tp, rg), v in ROW_INSERT.items() if rg == r and t["title"].startswith(tp)), None)
            if ins:
                rows.append(ins)
        t["rows"] = rows
        t["flags"] = verify(rows)
    return T


def verify(rows):
    """Problems with the ranges: they must run 01 ... 00 (100) without gap or overlap."""
    pe, bad = 0, []
    for r, _ in rows:
        a, _, b = r.partition("–")
        a = 100 if a == "00" else int(a)
        b = (100 if b == "00" else int(b)) if b else a
        if a != pe + 1 or b < a:
            bad.append(f"{r} after {pe}")
        pe = b
    return bad + ([] if pe == 100 else [f"ends at {pe}"])
