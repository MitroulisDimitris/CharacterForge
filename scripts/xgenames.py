"""Xanathar's Appendix B (character names, PDF pp. 177-196): d100 lists in four columns, a list runs on into the next column or page.
Rows and headings are read from the PDF's words by position (the text layer jumbles the headings): names_lists() -> [(heading, [(range, name), ...])]."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import phbpages  # noqa: E402

ROW = re.compile(r"^(\d{1,3}|[Oo0lI]{1,2}|l\d|\d[lIO])(?:\s?[-\u2013\u2014\u2212~]\s?(\d{1,3}|[Oo0lI]{1,2}))?$")


def fixnum(t):
    t = t.replace("O", "0").replace("o", "0").replace("l", "1").replace("I", "1")
    return t


def page_columns(pdf):
    pg = phbpages.doc("XGE")[pdf - 1]
    ws = [w for w in pg.get_text("words") if 60 < (w[1] + w[3]) / 2 < pg.rect.height - 60]
    return pg, ws


def columns_of(ws, width):
    """Column bands from where the 'd100' headers and range tokens start."""
    xs = sorted({round(w[0]) for w in ws if ROW.match(w[4]) and len(w[4]) <= 7})
    bands = []
    for x in xs:
        if not bands or x - bands[-1][-1] > 40:
            bands.append([x])
        else:
            bands[-1].append(x)
    return [(min(b) - 6, max(b) + 130) for b in bands]


def lines(ws):
    ws = sorted(ws, key=lambda w: ((w[1] + w[3]) / 2, w[0]))
    out, cur, cy = [], [], None
    for w in ws:
        yc = (w[1] + w[3]) / 2
        if cy is None or abs(yc - cy) <= 3:
            cur.append(w)
            cy = yc if cy is None else cy
        else:
            out.append(cur)
            cur, cy = [w], yc
    if cur:
        out.append(cur)
    return out


def names_lists(first=177, last=196):
    res, cur = [], None
    for pdf in range(first, last + 1):
        pg, ws = page_columns(pdf)
        bands = columns_of(ws, pg.rect.width)
        # a heading sits above the first row of a column; rows start with a range token
        for x0, x1 in bands:
            col = [w for w in ws if x0 <= w[0] < x1]
            for ln in lines(col):
                ln.sort(key=lambda w: w[0])
                toks = [w[4] for w in ln]
                txt = " ".join(toks)
                if txt.lower().startswith(("d100", "d1oo", "dloo", "(1100")) or re.fullmatch(r"d\s?\d+\s+Name", txt):
                    continue
                m = ROW.match(toks[0]) if len(toks) > 1 else None
                if m and len(toks) >= 2 and not toks[1][0].isdigit():
                    rng = fixnum(toks[0]).replace("~", "–").replace("-", "–").replace("\u2014", "–").replace("\u2212", "–")
                    cur[1].append((rng, " ".join(toks[1:])))
                elif m and len(toks) >= 3 and re.match(r"^[-\u2013]\s?\d+$", toks[1]):
                    cur[1].append((fixnum(toks[0]) + "–" + fixnum(toks[1].lstrip("-–")), " ".join(toks[2:])))
                elif len(toks) >= 1 and len(txt) < 40 and txt.upper() == txt or (len(toks) and toks[0][:1].isupper() and txt.upper() == txt):
                    if cur is None or cur[1]:
                        cur = [txt, []]
                        res.append(cur)
                    else:
                        cur[0] += " " + txt
    return res


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for h, rows in names_lists():
        print(h, len(rows), rows[:2], rows[-1:])
