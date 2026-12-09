"""Prose of a book from its text file (a clean text copy: Xanathar's, Tasha's) -> parts for the Wiki pages.
   parts_of(lines, a, b, ...) -> [str | {"head": ...} | {"rows": [raw table lines]}]; tables are left as raw lines for the table readers.
Lines wrap at about 55 characters: a paragraph ends at a sentence end on a short line; "-" + line end joins a word broken over two lines."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

FOOT = re.compile(r"^(CHAPTER\s*\d+[:\s|]*\|?\s*[A-Z' ]+\d*|APPENDIX [AB]\s*\|.*|\d{1,3}\s*)$")
SENT = re.compile(r"[.!?:)\u201d\"]$")
HEADCASE = lambda t: re.sub(r"\b([A-Za-z])([A-Za-z']*)", lambda m: m.group(1).upper() + m.group(2).lower(), t.title() if False else t)


def title(t):
    small = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"}
    words = t.lower().split()
    return " ".join(w if (i and w in small) else w[:1].upper() + w[1:] for i, w in enumerate(words))


def is_head(t):
    letters = [c for c in t if c.isalpha()]
    if len(letters) < 4 or len(t) > 75 or t.endswith((".", ",", ";")):
        return False
    up = sum(c.isupper() for c in letters) / len(letters)
    return up >= 0.7 and not re.search(r"\d{2}", t)


def clean_lines(lines):
    out = []
    for l in lines:
        t = l.strip()
        if not t or FOOT.match(t) or sum(c.isalnum() for c in t) < max(2, len(t) // 4):
            continue
        out.append(t)
    return out


def parts_of(lines, a, b, rowtest=None):
    """Parts of lines[a:b] (0-based, b exclusive). rowtest(line) -> True for lines of a table (they are collected as {"rows": [...]})."""
    ls = clean_lines(lines[a:b])
    parts, buf, pend_head = [], [], []
    width = sorted(len(l) for l in ls if len(l) > 40)
    full = width[int(len(width) * 0.6)] if width else 55

    def flush():
        nonlocal buf
        if buf:
            parts.append(" ".join(buf))
            buf = []

    def add(t):
        if buf and re.search(r"[A-Za-z]-$", buf[-1]) and t[:1].islower():
            buf[-1] = buf[-1][:-1] + t  # "leg- endary"
        else:
            buf.append(t)

    rows = None
    for t in ls:
        if rowtest and rowtest(t):
            flush()
            if rows is None:
                rows = {"rows": []}
                parts.append(rows)
            rows["rows"].append(t)
            continue
        if rows is not None and not rowtest(t):
            if rows["rows"] and len(t) > 3 and not is_head(t) and not SENT.search(rows["rows"][-1]) and t[:1].islower():
                rows["rows"][-1] += " " + t  # a wrapped table line
                continue
            rows = None
        if is_head(t):
            flush()
            if parts and isinstance(parts[-1], dict) and "head" in parts[-1] and pend_head:
                parts[-1]["head"] += " " + title(t)
            else:
                parts.append({"head": title(t)})
            pend_head = [t]
            continue
        pend_head = []
        add(t)
        if SENT.search(t) and len(t) < full * 0.86:
            flush()
    flush()
    return parts


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    f, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    L = open(f, encoding="utf-8", errors="replace").read().split("\n")
    for p in parts_of(L, a - 1, b - 1, lambda t: bool(re.match(r"^\d{1,2}(\s?[-—–]\s?\d{1,2})?[.\s_]", t))):
        print(p if isinstance(p, dict) else "  " + p)
