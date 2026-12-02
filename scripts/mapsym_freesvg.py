"""Public-domain RPG map symbols from FreeSVG (OpenClipart, mostly by nicubunu): crawl the "rpg map symbol" pages from
one start page through their "related" links, keep the CC0 / public-domain ones, save each preview PNG.

python -I scripts/mapsym_freesvg.py   -> reference/map-symbols/_dl/freesvg/<slug>.png + freesvg.json
"""
import json, os, re, sys, time, urllib.request, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "reference/map-symbols/_dl/freesvg")
UA = {"User-Agent": "Mozilla/5.0 (compatible; hobby-project-fetch)"}
START = ["https://freesvg.org/nicubunu-rpg-map-symbols-mountains-2"]
MAX = int(sys.argv[1]) if len(sys.argv) > 1 else 400


def get(url):
    time.sleep(1.0)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
        return r.read()


def main():
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "freesvg.json")
    found = json.load(open(path)) if os.path.exists(path) else {}
    queue, seen = list(START), set()
    while queue and len(seen) < MAX:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            page = get(url).decode("utf8", "replace")
        except Exception as e:
            print("fail", url, e)
            continue
        for link in re.findall(r'href="(https://freesvg\.org/[a-z0-9-]+)"', page):
            if re.search(r"rpg-map|rpg-symbol|map-symbol", link) and link not in seen:
                queue.append(link)
        slug = url.rsplit("/", 1)[1]
        if slug in found:
            continue
        lic = re.search(r'"license"\s*:\s*"([^"]+)"', page) or re.search(r"(Public Domain \(CC0\))", page)
        if not lic or not re.search(r"public ?domain|cc0|publicdomain/zero", lic.group(1), re.I):
            print("skip (licence)", slug)
            continue
        title = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
        png = re.search(r'href="(https://freesvg\.org/img/[^"]+\.png)"', page)
        dl = re.search(r'href="(https://freesvg\.org/download/\d+)"', page)
        if not png:
            continue
        name = html.unescape(re.sub(r"<[^>]+>", "", title.group(1))).strip() if title else slug
        try:
            data = get(png.group(1))
        except Exception as e:
            print("png fail", slug, e)
            continue
        open(os.path.join(OUT, slug + ".png"), "wb").write(data)
        found[slug] = {"title": name, "page": url, "svg": dl.group(1) if dl else None, "license": lic.group(1)}
        json.dump(found, open(path, "w"), indent=1)
        print(len(found), slug, flush=True)
    print("done", len(found), "symbols,", len(seen), "pages")


main()
