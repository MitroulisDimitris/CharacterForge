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

FOOT = re.compile(r"\s*CHAPTER \d+ ?[Il|\\] ?[A-Z lI|]{5,}?(?:GAME|WORKSHOP|ADVENTURES|TREASURE|ENVIRONMENTS)\b")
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


def tidy_cells(x):
    from classtext import stray_stops

    if isinstance(x, dict) and "table" in x:
        return {"table": [[stray_stops(c) if c else c for c in r] for r in x["table"]]}
    return x


def generic(text):
    text = each_str(text, lambda t: FOOT.sub("", t).strip())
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
        else:
            raise SystemExit(f"unknown op {k}")
    return text


MOVES = []


def fix_dmg2(res):
    MOVES.clear()
    for pid, p in res.items():
        if p["book"] != "DMG" or pid not in FIXES and not (p["page"] < 263 or p["page"] > 273):
            continue
        if 263 <= p["page"] <= 273:
            continue
        p["text"] = apply_ops(pid, generic(p["text"]), FIXES.get(pid, []))
    for page, before, chunk in MOVES:
        t = res[page]["text"]
        i = find(t, before)
        t[i:i] = chunk
        res[page]["text"] = generic(t)
    for pid in {m[0] for m in MOVES}:
        pass
    return res
