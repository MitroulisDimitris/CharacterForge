"""Check book text from the scan's text layer against a second reading of the page (scripts/ocr2.py, RapidOCR), 2026-12-04
(docs/wiki-complete.md). The scan's text has slips that are real words ("a hat, a frog, or a rat" for "a bat"); two
independent readings rarely make the same slip, so only the places where they disagree need a look at the page image.

  from textcheck import diffs
  diffs("XGE", [138, 139], ["paragraph", ...])   -> ["… summons your choice of a [hat|bat], a frog …", ...]

The second readings are cached in scripts/out/ocr2/<BOOK>-<pdf page>.json.
"""
import json
import re
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "scripts/out/ocr2"


def second_reading(book, pdf_page):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{book}-{pdf_page}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    from ocr2 import read_page

    cols = read_page(book, pdf_page)
    f.write_text(json.dumps(cols, ensure_ascii=False), encoding="utf-8")
    return cols


def letters(s):
    """Lower-case letters and digits only, with a map back to positions in s."""
    out, pos = [], []
    for i, ch in enumerate(s):
        c = ch.lower().translate(SAME)
        if c.isalnum():
            out.append(c)
            pos.append(i)
    return "".join(out), pos


# Letters the two readings swap without meaning anything (ligatures, l/1/I in numbers are NOT here: those matter).
SAME = str.maketrans({"’": "'", "o": "0"})


def diffs(book, pdf_pages, paras, context=28):
    """Places where the text differs from the second reading of those pages, as "…before [ours|theirs] after…"."""
    page_text = "\n".join("\n".join(col) for p in pdf_pages for col in second_reading(book, p))
    page_text = re.sub(r"-\n", "", page_text)  # words broken at line ends
    theirs, _ = letters(page_text)
    text = "\n".join(p if isinstance(p, str) else json.dumps(p, ensure_ascii=False) for p in paras)
    ours, pos = letters(text)
    if not ours:
        return []
    # the passage's place on the page: the best window of the same length
    sm = SequenceMatcher(None, ours, theirs, autojunk=False)
    blocks = [b for b in sm.get_matching_blocks() if b.size >= 12]
    if not blocks:
        return [f"(not found on the page: {text[:60]}…)"]
    out = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            continue
        # stretches before the passage starts or after it ends on the page are other items, not differences
        if i1 == 0 and tag == "insert" or i1 >= len(ours) and tag == "insert":
            continue
        a = pos[i1] if i1 < len(pos) else len(text)
        b = pos[i2 - 1] + 1 if i2 > i1 else a
        mine = text[a:b]
        mine_ctx = text[max(0, a - context):a].replace("\n", " ") + "[" + mine + "|" + theirs[j1:j2] + "]" + text[b:b + context].replace("\n", " ")
        out.append("…" + mine_ctx + "…")
    return out


def missing(book, pdf_pages, paras, at_least=80):
    """Long stretches the page has inside an entry and our text doesn't (a paragraph the scan lost between two others).
    Captions and sidebars show up too: look at each on the page."""
    page_text = "\n".join("\n".join(col) for p in pdf_pages for col in second_reading(book, p))
    theirs, _ = letters(re.sub(r"-\n", "", page_text))
    text = "\n".join(p for p in paras if isinstance(p, str))
    ours, pos = letters(text)
    sm = SequenceMatcher(None, ours, theirs, autojunk=False)
    out = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag in ("insert", "replace") and 0 < i1 < len(ours) and (j2 - j1) - (i2 - i1) >= at_least:
            at = pos[i1]
            out.append(f"…{text[max(0, at - 40):at]}[MISSING? {theirs[j1:j2][:100]}…]")
    return out


def join_hyphens(t):
    """"Cha- risma" → "Charisma" when that's a known word, else "one- handed" → "one-handed" (the scan's line breaks)."""
    from spelltextclean import known

    def fix(m):
        a, b = m.group(1), m.group(2)
        return a + b if known(a + b) else f"{a}-{b}"

    t = re.sub(r"\b([A-Za-z]+)- ([a-z]+)\b", fix, t)
    return re.sub(r"(\w)- (\w)", r"\1-\2", t)  # "3rd- level" → "3rd-level"


WORD_RE = re.compile(r"[A-Za-z0-9'’]+")


def fix_dice(t):
    """Dice the scan read with letters: "ldlO" → "1d10", "lOdlO" → "10d10", "dlOO" → "d100", "Id4" → "1d4"."""

    def fix(m):
        a, b = m.group(1), m.group(2)
        if not re.search(r"[lIO]", a + b):
            return m.group(0)
        tr = str.maketrans({"l": "1", "I": "1", "O": "0"})
        return a.translate(tr) + "d" + b.translate(tr)

    t = re.sub(r"\b([0-9lIO]*)d([0-9lIO]*[0-9lO][0-9lIO]*)\b", lambda m: fix(m) if re.fullmatch(r"(1|2|3|4|6|8|10|12|20|100)", m.group(2).translate(str.maketrans({"l": "1", "I": "1", "O": "0"}))) else m.group(0), t)
    # digits the scan split with a space: "1 5 feet" → "15 feet", "1 d6" → "1d6"
    t = re.sub(r"\b(\d) (\d) (feet|foot|miles|minutes|hours|days|rounds|gp|hit points|charges)\b", r"\1\2 \3", t)
    t = re.sub(r"\b(\d) d(\d+)\b", r"\1d\2", t)
    return t.replace("lggwilv", "Iggwilv").replace("Jggwilv", "Iggwilv")


_book_words = None


def book_word(t):
    """A word that appears at least 3 times across the five books' text (a far bigger vocabulary than the SRD's)."""
    global _book_words
    if _book_words is None:
        from collections import Counter

        c = Counter()
        for b in ("PHB", "XGE", "TCE", "MM", "DMG"):
            f = ROOT / f"reference/books/{b}.md"
            if f.exists():
                c.update(w.lower() for w in re.findall(r"[A-Za-z]+(?:'[a-z]+)?", f.read_text(encoding="utf-8")))
        _book_words = {w for w, n in c.items() if n >= 3}
    return t.lower().replace("’", "'") in _book_words


TWO_LETTER = {"a", "i", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "on", "or", "so", "to", "up", "us", "we"}


def junk(p):
    """A paragraph that is mostly not words (art captions and noise the scan read as text)."""
    from spelltextclean import known

    toks = WORD_RE.findall(p)
    letters_all = sum(len(t) for t in toks)
    if not letters_all:
        return True

    # weighted by length, so runs of 1-2 letter scraps ("ii l'l il") count for what they are
    def good(t):
        if re.fullmatch(r"\d+(d\d+)?", t) or t.lower() in TWO_LETTER:
            return True
        return len(t) >= 3 and (known(t) or book_word(t) or t[0].isupper() and t[1:].islower())

    return sum(len(t) for t in toks if good(t)) / letters_all < 0.6


def reconcile(book, pdf_pages, paras):
    """Fix what the second reading settles on its own: a word of ours that isn't a word where theirs is ("ersata" →
    "ersatz", "antjmagic" → "antimagic"), and 1 read as l or I next to numbers ("l-foot" → "1-foot"). Returns the
    fixed paragraphs and the differences left for a look at the page (both readings real words: "hat"/"bat")."""
    from spelltextclean import known

    page_text = "\n".join("\n".join(col) for p in pdf_pages for col in second_reading(book, p))
    theirs, _ = letters(re.sub(r"-\n", "", page_text))
    out = []
    left = []
    for para in paras:
        if not isinstance(para, str):
            out.append(para)
            continue
        if junk(para):  # dropped (and listed, so a real paragraph can't vanish unseen)
            left.append(f"[DROPPED as scan junk: {para[:90]}]")
            continue
        ours, pos = letters(para)
        sm = SequenceMatcher(None, ours, theirs, autojunk=False)
        fixes = []
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == "equal" or i1 == 0 or i2 >= len(ours):
                continue
            if j2 - j1 > 4 or i2 - i1 > 4:
                # a longer stretch only one reading has: text we lost (or junk we kept), for a look at the page
                at = pos[i1] if i1 < len(pos) else len(para)
                left.append(f"…{para[max(0, at - 30):at]}[{'' if tag == 'insert' else para[at:at + 40]}|{theirs[j1:j2][:80]}]…")
                continue
            a = pos[i1] if i1 < len(pos) else len(para)
            b = pos[i2 - 1] + 1 if i2 > i1 else a
            if tag == "insert" and (a == 0 or not para[a - 1].isalnum()):
                seg = theirs[j1:j2].replace("0", "o")
                # letters the scan lost at a column edge, often with a mark in their place ("tentac ~ makes", "end_ in"):
                # glued to the word before or after when that makes a word, or a word of their own ("creature [and] devours")
                m_prev = re.search(r"([A-Za-z']+)[\s~_:;.\-–—·=]*$", para[:a])
                m_next = re.match(r"[\s~_:;.\-–—·=]*([A-Za-z']+)", para[a:])
                if m_prev and known(m_prev.group(1) + seg):
                    fixes.append((m_prev.start(1), a, m_prev.group(1) + seg + " "))
                elif m_next and known(seg + m_next.group(1)):
                    fixes.append((a, a + m_next.end(1), seg + m_next.group(1)))
                elif known(seg) and len(seg) > 1:
                    fixes.append((a, a, seg + " "))
                else:
                    left.append(f"…{para[max(0, a - 30):a]}[+{theirs[j1:j2]}]{para[a:a + 30]}…")
                continue
            ws = a
            while ws > 0 and (para[ws - 1].isalnum() or para[ws - 1] in "'’"):
                ws -= 1
            we = b
            while we < len(para) and (para[we].isalnum() or para[we] in "'’"):
                we += 1
            word = para[ws:we]
            new = para[ws:a] + theirs[j1:j2] + para[b:we]
            if word and word[0].isupper():
                new = new[:1].upper() + new[1:]
            numeric = re.fullmatch(r"[lIO\d]+", word) and re.search(r"\d", new) and not re.search(r"[a-z]", new.lower().replace("l", "").replace("o", ""))
            # ours is a real word (or dice) and theirs isn't: the second reading's own slip ("feld", "ld3"): keep ours
            if (known(word) or re.fullmatch(r"\d*d\d+", word)) and not known(new):
                continue
            # a number of ours is never swapped for letters ("1 pound" read as "i pound" by the second reading)
            if re.search(r"\d", word) and not re.search(r"\d", new):
                continue
            if numeric or (not known(word) and known(new)):
                fixes.append((ws, we, new.replace("0", "o") if not numeric else new))
            else:
                left.append(f"…{para[max(0, ws - 30):ws]}[{word}|{new}]{para[we:we + 30]}…")
        for ws, we, new in sorted(fixes, reverse=True):
            para = para[:ws] + new + para[we:]
        para = re.sub(r" {2,}", " ", para)
        # apostrophes the scan moved ("an owl' shoot" for "an owl's hoot"): same letters, so only a pattern finds them
        for m in re.finditer(r"\b\w*[a-rt-z]' [a-z]+", para):
            left.append(f"…{para[max(0, m.start() - 30):m.start()]}[{m.group(0)}|apostrophe?]{para[m.end():m.end() + 20]}…")
        # punctuation slips the letters can't show: "attack roll. saving", "undead.. -. creature", "hit points If", "tentac ~"
        for m in re.finditer(r"[a-z]\. [a-z]|[.,;:]\s*[-~_.:;·=]{1,3}\s|\s[~_^=·]\s|[a-z]{3,} If\b", para):
            if not re.search(r"\b(e\.g|i\.e|ft|lb|gp|sp|cp|vs)\. [a-z]", para[max(0, m.start() - 4):m.end()]):
                left.append(f"…{para[max(0, m.start() - 30):m.start()]}[{m.group(0)}|punctuation?]{para[m.end():m.end() + 20]}…")
        out.append(para)
    return out, left
