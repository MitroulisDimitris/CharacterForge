"""Pictures for the monsters with no art in the Monster Manual scan, from the Forgotten Realms Wiki
(forgottenrealms.fandom.com, each creature page's main picture). Saved to reference/monster-art/web/
with sources.json (page and file links). For the user to inspect; nothing goes into the app from here."""
import json, os, re, sys, time, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "reference/monster-art/web")
API = "https://forgottenrealms.fandom.com/api.php"
UA = {"User-Agent": "Mozilla/5.0"}

# Wiki page title per monster where the plain name isn't the right page.
TITLES = {
    "giant-rat-diseased": "Giant rat", "swarm-of-beetles": "Beetle", "swarm-of-centipedes": "Centipede",
    "swarm-of-insects": "Insect swarm", "swarm-of-poisonous-snakes": "Snake", "swarm-of-quippers": "Quipper",
    "swarm-of-rats": "Rat", "swarm-of-ravens": "Raven", "swarm-of-spiders": "Spider", "swarm-of-wasps": "Wasp",
    "warhorse-skeleton": "Skeletal steed", "ogre-zombie": "Ogre zombie", "tyrannosaurus-rex": "Tyrannosaurus",
    "giant-rat": "Giant rat", "giant-octopus": "Giant octopus", "reef-shark": "Shark", "hunter-shark": "Shark",
    "tribal-warrior": "Tribal warrior", "draft-horse": "Horse", "warhorse": "Warhorse", "pony": "Pony",
    "poisonous-snake": "Snake", "constrictor-snake": "Constrictor snake", "flying-snake": "Flying snake",
}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def main():
    idx = json.load(open(os.path.join(ROOT, "reference/monster-art/index.json")))
    names = {m["slug"]: m["name"] for m in json.load(open(os.path.join(ROOT, "public/srd-monsters.json"), encoding="utf8"))}
    want = {s: TITLES.get(s, names[s][0] + names[s][1:].lower()) for s in idx["missing"]}
    found, sources = {}, {}
    titles = sorted(set(want.values()))
    for k in range(0, len(titles), 40):
        q = urllib.parse.urlencode({"action": "query", "titles": "|".join(titles[k:k + 40]), "prop": "pageimages", "piprop": "original|name", "format": "json", "redirects": 1})
        data = json.loads(get(f"{API}?{q}"))["query"]
        redirect = {r["from"]: r["to"] for r in data.get("redirects", []) + data.get("normalized", [])}
        pages = {p["title"]: p for p in data["pages"].values()}
        for t in titles[k:k + 40]:
            tt = redirect.get(redirect.get(t, t), redirect.get(t, t))
            p = pages.get(tt)
            if p and "original" in p:
                found[t] = (tt, p["original"]["source"], p.get("pageimage", ""))
    for slug, t in sorted(want.items()):
        if t not in found:
            continue
        page, src, file = found[t]
        ext = os.path.splitext(urllib.parse.urlparse(src).path.split("/revision")[0])[1].lower() or ".jpg"
        path = os.path.join(OUT, slug + ext)
        sources[slug] = {"page": "https://forgottenrealms.fandom.com/wiki/" + page.replace(" ", "_"),
                         "image": "https://forgottenrealms.fandom.com/wiki/File:" + urllib.parse.quote(file.replace(" ", "_")), "imageName": file, "src": src,
                         "file": os.path.basename(path) if os.path.exists(path) else None}
        # The wiki's image server refuses scripted downloads (403); only links are kept unless --download works.
        if "--download" in sys.argv and not os.path.exists(path):
            try:
                data = get(src)  # read first, so a refused download leaves no empty file
                open(path, "wb").write(data)
                sources[slug]["file"] = os.path.basename(path)
            except Exception as e:
                print("download failed:", slug, e)
    json.dump(sources, open(os.path.join(OUT, "sources.json"), "w"), indent=1)
    print(len(sources), "found of", len(want))
    print("none:", sorted(set(want) - set(sources)))


main()
