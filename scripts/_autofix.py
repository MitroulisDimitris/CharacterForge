import re, subprocess, sys
chapter = sys.argv[1]
for _ in range(40):
    r = subprocess.run(["python", "-I", "rulebook.py"] + (["--chapter", chapter] if chapter != "ALL" else ["--write"]), capture_output=True, text=True, encoding="utf-8")
    err = (r.stderr + r.stdout)
    m = re.search(r"(\S+): sub not found: (['\"])(.*?)\2\s*$", err, re.M)
    if not m:
        print(err[-300:]); break
    old = m.group(3)
    s = open("rulebook_dmg2_fixes86.py", encoding="utf8").read()
    pat = re.compile(r'^\s*\("sub", ' + re.escape(repr(old)) + r'[^\n]*\),?\s*$\n?', re.M)
    pat2 = re.compile(r'\("sub", "' + re.escape(old) + r'", "[^"]*"\),\s?')
    s2 = pat.sub("", s, count=1) if pat.search(s) else pat2.sub("", s, count=1)
    if s2 == s:
        print("cannot remove", old); break
    open("rulebook_dmg2_fixes86.py", "w", encoding="utf8").write(s2)
    print("removed obsolete sub:", old)
