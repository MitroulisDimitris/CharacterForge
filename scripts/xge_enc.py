"""Xanathar's random encounter tables (pp. 93-113) from the text copy of the book (txt): 42 d100 tables. In some the range column comes as a block before the text
column, in others a row is "range text"; a table's text lines wrap (a wrapped line starts in lower case). Ranges are repaired from the 1..100 sequence.
   python scripts/xge_enc.py TXT   -> the tables, and the ones whose rows don't add up to 100"""
import re
import sys

TITLE = re.compile(r"^(?:(\w+)\s+)?ENCOUNTERS?\s*\(LEVELS?\s*(\d+)\s*[-\u2014\u2013]\s*(\d+)\)", re.I)
TITLE2 = re.compile(r"(\w+)\s+ENCOUNTERS\s*\(LEVELS?\s*(\d+)\s*[-\u2014\u2013]\s*(\d+)\)", re.I)
RANGE_ONLY = re.compile(r"^(\d{1,2}|[Oo]\d|\d[Oo]|[lI]\d?)\s*(?:[-\u2014\u2013=~]\s*(\d{1,2}|[Oo]\d|\d[Oo]))?\.?$")
INLINE = re.compile(r"^(\d{1,2}|[Oo]\d|\d[Oo])\s*(?:[-\u2014\u2013=~]\s*(\d{1,2}|[Oo]\d|\d[Oo]))?[.\s_]+(\S.*)$")
FOOT = re.compile(r"^(CHAPTER\W+\d+.*|d100\W*.*Encounter.*|Encounter|d100\W*|\W+)$", re.I)


def n(x):
    return int(x.replace("O", "0").replace("o", "0").replace("l", "1").replace("I", "1"))


def fixspaces(t, bookword=None):
    t = re.sub(r"(\d)([a-z])", r"\1 \2", t)  # "1d6+3kobolds"
    t = re.sub(r"(\d)\s*\+\s*(\d)", r"\1 + \2", t)
    t = re.sub(r"(?<![a-z])(\d?d\d+)\s*\+(?=\s*\d)", r"\1 +", t)
    t = t.replace("anda ", "and a ").replace(" ona ", " on a ").replace("Amomentary", "A momentary").replace("Alone ", "A lone ")
    t = re.sub(r"(\w)- (\w)", lambda m: m.group(1) + m.group(2) if m.group(2).islower() else m.group(0), t)  # "wreck- age"
    return re.sub(r"\s+", " ", t).strip()


def read(lines):
    """-> list of {"title", "terrain", "levels", "rows": [[start, end, text]], "flags": [..]}"""
    heads = []
    for i, l in enumerate(lines):
        t = l.strip()
        m = TITLE2.search(t) if not t.startswith("d100") or True else None
        if m and len(t) < 110 and "ENCOUNTER" in t.upper() and re.search(r"LEVEL", t, re.I):
            heads.append((i, m.group(1), int(m.group(2)), int(m.group(3))))
        elif re.match(r"^ENCOUNTERS\s*\(LEVELS?", t, re.I):
            heads.append((i, None, *map(int, re.findall(r"\d+", t)[:2])))
    out = []
    last_terr = None
    for k, (i, terr, lo, hi) in enumerate(heads):
        j = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        block = lines[i + 1 : j]
        # a following table's title may sit in the same line as the last rows (Hill 11-16 / 17-20)
        block = [re.sub(r"\s+\w+\s+ENCOUNTERS\s*\(LEVELS.*$", "", b) if "ENCOUNTERS (LEVELS" in b.upper() and not TITLE.match(b.strip()) else b for b in block]
        terr = (terr or last_terr or "").strip()
        last_terr = terr or last_terr
        rows, pend, flags = [], [], []
        cur = None
        for raw in block:
            t = raw.strip()
            if not t or FOOT.match(t) or sum(c.isalnum() for c in t) < 2:
                continue
            if RANGE_ONLY.match(t):
                m = RANGE_ONLY.match(t)
                pend.append((n(m.group(1)), n(m.group(2)) if m.group(2) else None))
                continue
            m = INLINE.match(t)
            if m and not pend:
                cur = [n(m.group(1)), n(m.group(2)) if m.group(2) else None, m.group(3)]
                rows.append(cur)
                continue
            # text line: continues the current entry (lower case start) or starts the next one
            if cur is not None and (t[:1].islower() or t[:1] in "-,(") and not (m and pend):
                cur[2] += " " + t
            elif pend:
                a, b = pend.pop(0)
                cur = [a, b, t]
                rows.append(cur)
            elif cur is not None:
                cur[2] += " " + t
                flags.append("text after the ranges ran out: " + t[:40])
            else:
                flags.append("orphan: " + t[:40])
        if pend:
            flags.append(f"{len(pend)} ranges without text")
        # repair starts from the 1..100 sequence
        prev = 0
        for r in rows:
            r[0] = prev + 1 if (r[0] != prev + 1 and r[0] <= 100) else r[0]
            if r[1] is None:
                r[1] = r[0]
            if r[1] < r[0] and r[1] != 0:
                r[1] = r[0]
            prev = r[1] or 100
        cov = sum(((r[1] or 100) - (r[0] or 100) + 1) for r in rows)
        out.append({"title": f"{terr.title()} Encounters (Levels {lo}–{hi})", "terrain": terr.lower(), "levels": (lo, hi), "rows": rows, "flags": flags, "cover": cov, "line": i + 1})
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    L = open(sys.argv[1], encoding="utf-8", errors="replace").read().split("\n")[14496:19732]
    ts = read(L)
    bad = 0
    for t in ts:
        ok = t["cover"] == 100 and not t["flags"]
        bad += not ok
        print(t["title"].ljust(36), len(t["rows"]), t["cover"], "" if ok else "<-- " + "; ".join(t["flags"][:2]))
    print(len(ts), "tables,", bad, "to check")
