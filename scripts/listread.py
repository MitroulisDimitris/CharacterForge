"""Reads the d100 lists of Xanathar's (random encounters pp. 93-113, character names pp. 177-196): rows "range  text" in two or four columns, a row's
text wraps onto the next lines, a list runs on into the next column or page. Words come from the PDF's text layer by position.
   read_lists(first, last) -> [{"title": str|None, "rows": [[range, text], ...], "pages": [...]}]   (python scripts/listread.py FIRST LAST)"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402

DASHES = "-" + chr(0x2013) + chr(0x2014) + chr(0x2212) + "~" + chr(0x2012) + chr(0xfffd) + chr(0x2018) + chr(0x2019) + "'"
NUM = r"(?:\d{1,3}|[OoIl]{1,2}|[OoIl]\d|\d[OoIl])"
RANGE = re.compile(rf"^({NUM})(?:\s?[{DASHES}]\s?({NUM}))?$")


def num(t):
    return t.replace("O", "0").replace("o", "0").replace("l", "1").replace("I", "1")


def rng(a, b):
    a = num(a)
    b = num(b) if b else None
    return f"{a}–{b}" if b else a


def lines_of(ws, tol=3):
    ws = sorted(ws, key=lambda w: ((w[1] + w[3]) / 2, w[0]))
    out, cur, cy = [], [], None
    for w in ws:
        yc = (w[1] + w[3]) / 2
        if cy is None or abs(yc - cy) <= tol:
            cur.append(w)
            cy = yc if cy is None else cy
        else:
            out.append(sorted(cur, key=lambda w: w[0]))
            cur, cy = [w], yc
    if cur:
        out.append(sorted(cur, key=lambda w: w[0]))
    return out


def split_range(toks):
    """First tokens of a line as a range: "01", "01-02", "01 - 02", "01–", then the rest."""
    t0 = toks[0]
    m = RANGE.match(t0)
    if m:
        return rng(m.group(1), m.group(2)), toks[1:]
    m = re.match(rf"^({NUM})[{DASHES}]$", t0)  # "01–" "02"
    if m and len(toks) > 1 and re.match(rf"^{NUM}$", toks[1]):
        return rng(m.group(1), toks[1]), toks[2:]
    if len(toks) > 2 and re.match(rf"^{NUM}$", t0) and re.match(rf"^[{DASHES}]$", toks[1]) and re.match(rf"^{NUM}$", toks[2]):
        return rng(t0, toks[2]), toks[3:]
    return None, toks


def page_bands(ws):
    """Column anchors: the x where the range tokens start (peaks of a histogram, a peak suppresses its neighbours within 60 pt)."""
    from collections import Counter

    c = Counter(round(w[0] / 3) * 3 for w in ws if RANGE.match(w[4]) and len(w[4]) <= 6)
    anchors = []
    for x, n in sorted(c.items(), key=lambda kv: -kv[1]):
        if n >= 6 and all(abs(x - a) > 60 for a in anchors):
            anchors.append(x)
    anchors.sort()
    return [(a, [a]) for a in anchors]


def read_lists(first, last, book="XGE", is_title=None):
    """Lists start where the range starts again at 01; a title line seen before it names the list (pending until then)."""
    is_title = is_title or (lambda t: False)
    lists, cur, pending = [], None, None
    for pdf in range(first, last + 1):
        pg = phbpages.doc(book)[pdf - 1]
        H = pg.rect.height
        ws = [w for w in pg.get_text("words") if 45 < (w[1] + w[3]) / 2 < H - 55]
        bands = page_bands(ws)
        if not bands:
            continue
        edges = [0] + [bands[i + 1][0] - 10 for i in range(len(bands) - 1)]
        for i, (anchor, xs) in enumerate(bands):
            x1 = edges[i + 1] if i + 1 < len(bands) else 9999
            col = [w for w in ws if edges[i] <= w[0] < x1]
            for ln in lines_of(col):
                toks = [w[4] for w in ln]
                txt = " ".join(toks)
                if re.fullmatch(r"d\s?\S{2,4}\s+(Encounter|Name)", txt, re.I) or txt.lower() in ("encounter", "name"):
                    continue
                r, rest = split_range(toks) if abs(ln[0][0] - anchor) < 14 else (None, toks)
                if r and rest:
                    if cur is None or (cur["rows"] and (cur["rows"][-1][0].endswith("00") or (r.split("–")[0] == "01" and not cur["rows"][-1][0].startswith("01")))):
                        cur = {"title": pending, "rows": [], "pages": [pdf]}
                        lists.append(cur)
                        pending = None
                    cur["rows"].append([r, " ".join(rest)])
                    cur["pages"] = sorted(set(cur["pages"]) | {pdf})
                elif is_title(txt) and not r:
                    pending = (pending + " " + txt) if pending and cur is not None and (not cur["rows"] or False) is False and pending else txt
                elif cur is not None and cur["rows"] and not r:
                    cur["rows"][-1][1] += " " + txt
    return lists


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ls = read_lists(int(sys.argv[1]), int(sys.argv[2]), is_title=lambda t: bool(re.search(r"ENCOUNTERS|LEVEL", t)) and not re.match(r"^\d", t))
    for l in ls:
        print(l["title"], len(l["rows"]), l["pages"], l["rows"][0], l["rows"][-1])
