"""Fix-ups for the DMG chapters of Wiki task 8 (8.3 Running the Game, 8.1 Adventure Environments, 8.2 Between Adventures and Treasure):
the page reader's slips, tables it can't see, parts on the wrong page. Run by rulebook.py build_all after fix_dmg.
The per-page fixes are in rulebook_dmg2_fixes.py (FIXES: page id -> list of operations):
   ("sub", old, new)            replace text in every paragraph and table cell of the page
   ("bul", start)               the paragraph starting with this is a bullet
   ("drop", start)              remove the paragraph starting with this
   ("join", start)              the paragraph starting with this continues the one above
   ("head", start, title)       the paragraph starting with this is the heading `title` (drop_n: also drop the n parts after)
   ("splithead", start, title)  the paragraph starts with the run-in heading `start`: heading + the rest as a paragraph
   ("table", after, n, rows)    after the part (paragraph start or head title) put this table instead of the next n parts
   ("settable", k, rows)        replace the k-th table of the page
   ("note", start)              the paragraph starting with this is a note box ({"note": ...})"""
import re

from rulebook_dmg2_fixes import FIXES

FOOT = re.compile(r"\s*CHAPTER [\dIl]+ ?[Il|\!] ?(?:[A-Z lI|]{5,}?(?:GAME|WORKSHOP|ADVENTURES|TREASURE|ENVIRONMENTS|MULTIVERSE|CHARACTERS)|A W[A-Z]{3,4}D O[A-Za-z] YOUR [A-Z]WN)")
LOWER = re.compile(r"^(?:• )?[a-z]")
END = re.compile(r"[.:!?)”\"]$")


def each_str(text, fn):
    out = []
    for x in text:
        if isinstance(x, str):
            out.append(fn(x))
        elif isinstance(x, dict) and "table" in x:
            out.append({"table": [[fn(c) for c in r] for r in x["table"]]})
        elif isinstance(x, dict) and ("head" in x or "note" in x):
            out.append({k: fn(v) for k, v in x.items()})
        else:
            out.append(x)
    return out


def flat(x):
    if isinstance(x, str):
        return x
    if "table" in x:
        return " ".join(c for r in x["table"] for c in r)
    return " ".join(str(v) for v in x.values())


def starts(x, s):
    return isinstance(x, str) and x.startswith(s)


def find(text, s, nth=0):
    for i, x in enumerate(text):
        if starts(x, s) or (isinstance(x, dict) and x.get("head") == s):
            if nth == 0:
                return i
            nth -= 1
    raise SystemExit(f"fix not found: {s!r}")


def numlist(blob, n, header):
    """"d8 Complication 1 A pickpocket... 2 A bar brawl..." -> [[ "1", "A pickpocket..."], ...] (None when a number can't be found in order)."""
    t = re.sub(r"\s+", " ", blob).strip()
    for h in header:  # drop the header words at the start
        t = re.sub(r"^(?:d\s?\w{1,3}|%s)\s*" % re.escape(h.split()[0]), "", t, count=1, flags=re.I)
    pos, starts = 0, []
    for k in range(1, n + 1):
        m = re.compile(r"(?:(?<=\s)|^)%d(?=\s)" % k).search(t, pos)
        if not m:
            return None
        starts.append(m.start())
        pos = m.end() + 6
    rows = []
    for k, a in enumerate(starts):
        b = starts[k + 1] if k + 1 < len(starts) else len(t)
        rows.append([str(k + 1), t[a + len(str(k + 1)) : b].strip()])
    return rows


def tidy_cells(x):
    from classtext import stray_stops

    if isinstance(x, dict) and "table" in x:
        return {"table": [[stray_stops(c) if c else c for c in r] for r in x["table"]]}
    return x


def generic(text):
    text = each_str(text, lambda t: re.sub(r"\bOM\b", "DM", re.sub(r"\bOM ?'s", "DM's", FOOT.sub("", t))).strip())  # the scan reads "DM" as "OM"
    text = [tidy_cells(x) for x in text]
    text = [x for x in text if x != ""]
    out = []
    for x in text:  # a paragraph the columns cut in two: the next one starts in lower case
        if out and isinstance(x, str) and isinstance(out[-1], str) and re.match(r"^(?:• )?[a-z]", x) and not END.search(out[-1]):
            out[-1] = out[-1] + " " + re.sub(r"^• ", "", x)
        else:
            out.append(x)
    return out


def apply_ops(pid, text, ops):
    for op in ops:
        k = op[0]
        if k == "sub":
            if not any(op[1] in flat(x) for x in text):
                raise SystemExit(f"{pid}: sub not found: {op[1]!r}")
            text = each_str(text, lambda t: t.replace(op[1], op[2]))
        elif k == "resub":  # ("resub", regex, new): a regex replace in every paragraph (the regex must match somewhere)
            if not any(re.search(op[1], flat(x)) for x in text):
                raise SystemExit(f"{pid}: resub not found: {op[1]!r}")
            text = each_str(text, lambda t: re.sub(op[1], op[2], t))
        elif k == "bul":
            i = find(text, op[1])
            text[i] = "• " + re.sub(r"^• ", "", text[i])
        elif k == "drop":
            i = find(text, op[1], op[2] if len(op) > 2 else 0)
            del text[i]
        elif k == "join":
            i = find(text, op[1])
            text[i - 1] = text[i - 1] + " " + re.sub(r"^• ", "", text[i])
            del text[i]
        elif k == "head":
            i = find(text, op[1])
            text[i : i + 1 + (op[3] if len(op) > 3 else 0)] = [{"head": op[2]}]
        elif k == "splithead":
            i = find(text, op[1])
            rest = text[i][len(op[1]) :].strip()
            text[i : i + 1] = [{"head": op[2]}] + ([rest] if rest else [])
        elif k == "table":
            i = find(text, op[1], op[4] if len(op) > 4 else 0)
            text[i + 1 : i + 1 + op[2]] = [{"table": op[3]}]
        elif k == "splitat":  # ("splitat", start, prefix): the paragraph starting with `start` is `prefix` + the rest
            i = find(text, op[1])
            rest = text[i][len(op[2]) :].strip()
            text[i : i + 1] = [op[2]] + ([rest] if rest else [])
        elif k == "settable":
            idx = [n for n, x in enumerate(text) if isinstance(x, dict) and "table" in x]
            text[idx[op[1]]] = {"table": op[2]}
        elif k == "headbeforepart":  # ("headbeforepart", start, title): a heading before the paragraph starting with this
            i = find(text, op[1])
            text.insert(i, {"head": op[2]})
        elif k == "numtable":  # ("numtable", first_part_start, n_parts, header, n [, intro_regex]): parts "d8 Complication 1 text 2 text ..." -> a numbered table
            i = find(text, op[1])
            blob = " ".join(x for x in text[i : i + op[2]] if isinstance(x, str))
            rows = numlist(blob, op[4], op[3])
            if rows is None:
                raise SystemExit(f"{pid}: numtable could not split {op[1]!r} into {op[4]} rows")
            foot = None
            m = re.search(r"\s*(\*Might involve a rival)\s*$", rows[-1][1])
            if m:
                rows[-1][1] = rows[-1][1][: m.start()].strip()
                foot = m.group(1)
            text[i : i + op[2]] = [{"table": [list(op[3])] + rows}] + ([foot] if foot else [])
        elif k == "dropbetween":  # ("dropbetween", after_start, until_start): the parts after the first one, up to (not including) the part starting with until_start, go
            i = find(text, op[1])
            j = find(text, op[2])
            del text[i + 1 : j]
        elif k == "cutbefore":  # ("cutbefore", part_start, marker): the part is cut before the marker (the marker stays in the second half)
            i = find(text, op[1])
            a, m, b = text[i].partition(op[2])
            text[i : i + 1] = [x for x in (a.strip(), (m + b).strip()) if x]
        elif k == "rangetable":  # ("rangetable", first_part_start, n_parts, header): parts that start with "6-10 text" are rows; the part before the first row may hold the header
            i = find(text, op[1])
            rows = []
            for x in text[i : i + op[2]]:
                for m in re.finditer(r"(?:^|\s)(\d{1,2}\+?(?:\s?[-–—]\s?\d{1,2})?)\s+(?=\S)(.*?)(?=\s+\d{1,2}\+?(?:\s?[-–—]\s?\d{1,2})?\s+[A-Z]|$)", x):
                    rows.append([m.group(1).replace(" ", "").replace("-", "–").replace("—", "–"), m.group(2).strip()])
            text[i : i + op[2]] = [{"table": [list(op[3])] + rows}]
        elif k == "elemtable":  # ("elemtable", first_part_start, n_parts, header): "Event ... Action ... Action ..." -> Element | Description rows
            i = find(text, op[1])
            blob = re.sub(r"\s+", " ", " ".join(x for x in text[i : i + op[2]] if isinstance(x, str)))
            blob = re.sub(r"^.*?(?:Element Description\s*)", "", blob)
            rows = [[m.group(1), m.group(2).strip()] for m in re.finditer(r"(?:^|(?<=[.!?\"]) )(Event|Action) (.*?)(?= (?:Event|Action) [A-Z]|$)", blob)]
            text[i : i + op[2]] = [{"table": [list(op[3])] + rows}]
        elif k == "splitmark":  # ("splitmark", part_start, marker, title): the part is cut at the marker; a heading `title` (if any) between the halves
            i = find(text, op[1])
            a, _, b = text[i].partition(op[2])
            new = [a.strip()] + ([{"head": op[3]}] if len(op) > 3 and op[3] else []) + ([op[4]] if len(op) > 4 else []) + [b.strip()]
            text[i : i + 1] = [x for x in new if x]
        elif k == "droptable":  # ("droptable", k): the k-th table of the page goes
            idx = [n for n, x in enumerate(text) if isinstance(x, dict) and "table" in x]
            del text[idx[op[1]]]
        elif k == "droptables":
            text = [x for x in text if not (isinstance(x, dict) and "table" in x)]
        elif k == "mergetables":  # ("mergetables", a, b): table b continues table a (a table printed in two halves)
            idx = [n for n, x in enumerate(text) if isinstance(x, dict) and "table" in x]
            text[idx[op[1]]]["table"] += text[idx[op[2]]]["table"][1:]
            del text[idx[op[2]]]
        elif k == "rebuild":  # ("rebuild", head, [parts]): everything from this heading to the end of the page is typed
            i = find(text, op[1])
            text[i:] = list(op[2])
        elif k == "tableafter":  # ("tableafter", k, rows): a table right after the k-th table of the page
            idx = [n for n, x in enumerate(text) if isinstance(x, dict) and "table" in x]
            text.insert(idx[op[1]] + 1, {"table": op[2]})
        elif k == "note":
            i = find(text, op[1])
            text[i] = {"note": text[i]}
        elif k == "insert_table_after":
            i = find(text, op[1])
            text.insert(i + 1, {"table": op[2]})
        elif k == "repl":  # ("repl", start, [parts]): the paragraph becomes these parts (strings, or {"head"}/{"table"} dicts)
            i = find(text, op[1])
            text[i : i + 1] = list(op[2])
        elif k == "inshead":  # ("inshead", after_start, title): a heading after that part
            i = find(text, op[1])
            text.insert(i + 1, {"head": op[2]})
        elif k == "dtable":  # ("dtable", head, [header cells]): the parts after the heading, up to the next heading, are a d-table: "01-10 text" starts a row
            i = find(text, op[1])
            j = i + 1
            while j < len(text) and not isinstance(text[j], dict) and not (len(op) > 3 and starts(text[j], op[3])):
                j += 1
            rows = [list(op[2])]
            for x in text[i + 1 : j]:
                if x.startswith(op[2][0]) or x.startswith("d100 ") or x.startswith("d20 "):
                    continue  # the header line
                m = re.match(r"^(\d{1,3}(?:\s?[-–]\s?\d{1,3})?)(?:\s+(.*))?$", x)
                if m and (rows[-1] is rows[0] or True) and (len(rows) == 1 or not x[0].isalpha()):
                    rows.append([m.group(1).replace(" ", "").replace("-", "–"), (m.group(2) or "").strip()])
                else:
                    rows[-1][-1] = (rows[-1][-1] + " " + x).strip()
            text[i + 1 : j] = [{"table": rows}]
        elif k == "statsplit":  # an object's stat line run into its text ("Large object Armor Class: 15 Hit Points: 50 Damage Immunities: poison, psychic A ballista...")
            for i, x in enumerate(list(text)):
                m = isinstance(x, str) and re.match(r"^((?:Tiny|Small|Medium|Large|Huge|Gargantuan) object) (Armor Class: \d+) (Hit Points: \d+) (Damage Immunities: [a-z, ]+?) (A .*)$", x)
                if m:
                    idx = text.index(x)
                    text[idx : idx + 1] = list(m.groups())
        elif k == "movehead":  # ("movehead", page, head, before_head_in_target, n_parts): parts from this heading (n of them) go to another page before another heading
            i = find(text, op[2])
            chunk = text[i : i + op[4]]
            del text[i : i + op[4]]
            MOVES.append((op[1], op[3], chunk))
        elif k == "cell":  # ("cell", old, new): a table cell that is exactly `old`
            text = [({"table": [[op[2] if c == op[1] else c for c in r] for r in x["table"]]} if isinstance(x, dict) and "table" in x else x) for x in text]
        elif k == "page":  # ("page", [parts]): the whole page is typed
            text = list(op[1])
        elif k == "headbefore":  # ("headbefore", n, title): a heading before the n-th table of the page
            idx = [m for m, x in enumerate(text) if isinstance(x, dict) and "table" in x]
            text.insert(idx[op[1]], {"head": op[2]})
        elif k == "para":
            i = find(text, op[1])
            text.insert(i + 1, op[2])
        elif k == "splitre":  # ("splitre", start, regex): the paragraph starting with `start` is cut wherever the regex matches (use a lookahead)
            i = find(text, op[1])
            text[i : i + 1] = [t.strip() for t in re.split(op[2], text[i]) if t.strip()]
        elif k == "before":  # ("before", start, part): any part right before the paragraph that starts with `start`
            i = find(text, op[1])
            text.insert(i, op[2])
        elif k == "resubif":  # ("resubif", regex, new): a regex replace in every paragraph and table cell; fine when nothing matches
            text = each_str(text, lambda t: re.sub(op[1], op[2], t))
        elif k == "joinlower":  # a paragraph that starts in lower case continues the one before (a column or page break)
            out = []
            for x in text:
                if isinstance(x, str) and out and isinstance(out[-1], str) and re.match(r"^[a-z]", x):
                    out[-1] = out[-1] + " " + x
                else:
                    out.append(x)
            text = out
        elif k == "func":  # ("func", callable): the page text goes through the function
            text = op[1](text)
        elif k == "append":  # ("append", [parts]): parts at the end of the page
            text = text + list(op[1])
        elif k == "dropif":  # like drop, but fine when the part isn't there
            try:
                del text[find(text, op[1])]
            except SystemExit:
                pass
        elif k == "subif":  # like sub, but fine when the text isn't there
            text = each_str(text, lambda t: t.replace(op[1], op[2]))
        elif k == "after":  # ("after", start, part): any part (a table, a stat block) right after the paragraph / heading that starts with `start`
            i = find(text, op[1])
            text.insert(i + 1, op[2])
        else:
            raise SystemExit(f"unknown op {k}")
    return text


MOVES = []


def fix_dmg2(res):
    MOVES.clear()
    import xge86

    res.update(xge86.build_pages())  # 8.6: Xanathar's DM tools from the text copy of the book
    import tce87

    mine = tce87.build_pages()  # 8.7: Tasha's group patrons and DM tools from the text copy of the book
    res.update(mine)
    for pid, p in res.items():
        if pid in mine:
            p["text"] = apply_ops(pid, generic(p["text"]), FIXES.get(pid, []))
            continue
        if (p["book"] == "XGE" and p["chapter"] != xge86.CHAPTER) or p["book"] not in ("DMG", "XGE") or p["book"] == "DMG" and pid not in FIXES and not (p["page"] < 263 or p["page"] > 273):
            continue
        if 263 <= p["page"] <= 273:
            continue
        p["text"] = apply_ops(pid, generic(p["text"]), FIXES.get(pid, []))
    for after, pid, name, page, parts in FIXES.get("_new", []):  # pages that are typed whole: (after this page id, id, name, printed page, parts)
        out = {}
        for k, v in res.items():
            out[k] = v
            if k == after:
                out[pid] = {"left": [], "id": pid, "name": name, "chapter": v["chapter"], "under": None, "book": "DMG", "page": page, "text": parts}
        res = out
    for page, before, chunk in MOVES:
        t = res[page]["text"]
        i = find(t, before)
        t[i:i] = chunk
        res[page]["text"] = generic(t)
    for pid in {m[0] for m in MOVES}:
        pass
    return res
