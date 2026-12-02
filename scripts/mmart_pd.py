"""Public-domain pictures (Wikimedia Commons) for the SRD animals that have no art in the Monster Manual.

python -I scripts/mmart_pd.py search   -> pd/_cand/<slug>_<n>.jpg thumbnails + pd/_cand/candidates.json
python -I scripts/mmart_pd.py get      -> downloads the picks in scripts/mmart-data/pd-picks.json to pd/<slug>.jpg + pd/sources.json
Only files Commons marks Public domain / CC0 / "No restrictions" are kept. Old natural-history plates and
paintings are preferred: they suit the book's painted look better than photos.
"""
import json, os, re, sys, time, urllib.error, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "reference/monster-art/pd")
UA = {"User-Agent": "CharacterForgeMonsterArt/0.1 (private hobby project; python urllib)"}
OK = ("public domain", "cc0", "no restrictions", "pd")

# slug -> (search words, Latin name or other hint). Giant and swarm versions use the plain animal.
ANIMALS = {
    "ape": ("chimpanzee", "Pan troglodytes"), "baboon": ("baboon", "Papio"), "badger": ("badger", "Meles meles"),
    "bat": ("bat", "Chiroptera"), "black-bear": ("black bear", "Ursus americanus"), "boar": ("wild boar", "Sus scrofa"),
    "brown-bear": ("brown bear", "Ursus arctos"), "camel": ("camel", "Camelus"), "cat": ("cat", "Felis catus"),
    "constrictor-snake": ("boa constrictor", "Boa constrictor"), "crab": ("crab", "Brachyura"), "crocodile": ("crocodile", "Crocodylus"),
    "deer": ("deer", "Cervus elaphus"), "draft-horse": ("draft horse", "Shire horse"), "eagle": ("eagle", "Aquila chrysaetos"),
    "elephant": ("elephant", "Loxodonta"), "elk": ("elk", "Alces alces"), "frog": ("frog", "Rana temporaria"), "goat": ("goat", "Capra hircus"),
    "jackal": ("jackal", "Canis aureus"), "killer-whale": ("killer whale", "Orcinus orca"), "lion": ("lion", "Panthera leo"),
    "lizard": ("lizard", "Lacerta"), "mammoth": ("mammoth Knight", "Mammuthus"), "mule": ("mule", "mule"),
    "octopus": ("octopus", "Octopus vulgaris"), "owl": ("owl", "Bubo bubo"), "panther": ("leopard", "Panthera pardus"),
    "poisonous-snake": ("viper", "Vipera berus"), "polar-bear": ("polar bear", "Ursus maritimus"), "pony": ("pony", "Shetland pony"),
    "raven": ("raven", "Corvus corax"), "reef-shark": ("reef shark", "Carcharhinus"), "rhinoceros": ("rhinoceros", "Rhinoceros unicornis"),
    "saber-toothed-tiger": ("Smilodon Knight", "Smilodon"), "scorpion": ("scorpion", "Scorpiones"),
    "sea-horse": ("seahorse", "Hippocampus"), "spider": ("spider", "Araneus"), "tiger": ("tiger", "Panthera tigris"),
    "triceratops": ("Triceratops Knight", "Triceratops"), "tyrannosaurus-rex": ("Tyrannosaurus Knight", "Tyrannosaurus"),
    "vulture": ("vulture", "Gyps fulvus"), "warhorse": ("destrier warhorse", "barding horse armour"), "weasel": ("weasel", "Mustela nivalis"),
    "wolf": ("wolf", "Canis lupus"), "dire-wolf": ("dire wolf Knight", "Canis dirus"), "hunter-shark": ("great white shark", "Carcharodon carcharias"),
    "axe-beak": ("Phorusrhacos", "Phorusrhacidae"), "blood-hawk": ("hawk", "Accipiter gentilis"), "flying-snake": ("flying snake", "Chrysopelea"),
    "giant-centipede": ("centipede", "Scolopendra"), "giant-wasp": ("wasp", "Vespa crabro"), "giant-toad": ("toad", "Bufo bufo"),
    "giant-weasel": ("stoat", "Mustela erminea"), "giant-hyena": ("hyena", "Crocuta crocuta"), "giant-octopus": ("giant octopus kraken", "Enteroctopus"),
    "giant-shark": ("megalodon", "Carcharocles megalodon"), "giant-elk": ("Irish elk", "Megaloceros"), "giant-goat": ("ibex", "Capra ibex"),
    "giant-lizard": ("monitor lizard", "Varanus"), "giant-rat": ("rat", "Rattus norvegicus"), "giant-scorpion": ("scorpion", "Pandinus"),
    "giant-wolf-spider": ("wolf spider", "Lycosa"), "giant-badger": ("badger", "Meles meles"), "giant-bat": ("flying fox", "Pteropus"),
    "giant-boar": ("wild boar", "Sus scrofa"), "giant-ape": ("gorilla", "Gorilla gorilla"), "giant-crab": ("crab", "Cancer pagurus"),
    "giant-crocodile": ("crocodile", "Crocodylus niloticus"), "giant-frog": ("bullfrog", "Lithobates catesbeianus"), "giant-owl": ("owl", "Strix aluco"),
    "giant-poisonous-snake": ("cobra", "Naja"), "giant-constrictor-snake": ("python snake", "Python"), "giant-sea-horse": ("seahorse", "Hippocampus"),
    "giant-vulture": ("vulture", "Aegypius"), "giant-rat-diseased": ("rat", "Rattus"), "swarm-of-rats": ("rats", "Rattus rattus"),
    "swarm-of-ravens": ("ravens", "Corvus"), "swarm-of-beetles": ("beetles", "Coleoptera"), "swarm-of-centipedes": ("centipedes", "Chilopoda"),
    "swarm-of-insects": ("insects", "Insecta"), "swarm-of-poisonous-snakes": ("snakes", "Serpentes"), "swarm-of-quippers": ("piranha", "Pygocentrus"),
    "swarm-of-spiders": ("spiders", "Araneae"), "swarm-of-wasps": ("wasps", "Vespula"),
}
STYLE = "(illustration OR lithograph OR plate OR engraving OR painting OR chromolithograph)"


def get(url, tries=6):
    """One request, politely: a pause before each, and on 429 wait as long as the server asks."""
    for n in range(tries):
        time.sleep(1.5)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or n == tries - 1:
                raise
            wait = int(e.headers.get("Retry-After") or 30 * (n + 1))
            print(f"  server busy, waiting {wait}s", flush=True)
            time.sleep(wait)


def api(**q):
    q["format"] = "json"
    return json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q)))


def strip(html):
    return re.sub(r"<[^>]+>", "", html or "").strip()


def search():
    os.makedirs(os.path.join(D, "_cand"), exist_ok=True)
    missing = set(json.load(open(os.path.join(ROOT, "reference/monster-art/index.json")))["missing"])
    path_json = os.path.join(D, "_cand", "candidates.json")
    out = json.load(open(path_json)) if os.path.exists(path_json) else {}
    for slug, (words, latin) in ANIMALS.items():
        if slug not in missing or slug in out:
            continue
        seen, cands = set(), []
        for q in (f'filetype:bitmap "{latin}" {STYLE}', f"filetype:bitmap {words} {STYLE}", f'filetype:bitmap "{latin}"'):
            d = api(action="query", generator="search", gsrsearch=q, gsrnamespace=6, gsrlimit=12, prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=400)
            for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p["index"]):
                ii = p["imageinfo"][0]
                m = ii.get("extmetadata", {})
                lic = strip(m.get("LicenseShortName", {}).get("value", "")).lower()
                if p["title"] in seen or not any(lic.startswith(o) for o in OK) or min(ii["width"], ii["height"]) < 500:
                    continue
                seen.add(p["title"])
                cands.append({"title": p["title"], "page": ii["descriptionurl"], "url": ii["url"], "thumb": ii["thumburl"], "w": ii["width"], "h": ii["height"],
                              "license": strip(m.get("LicenseShortName", {}).get("value")), "artist": strip(m.get("Artist", {}).get("value"))[:120],
                              "date": strip(m.get("DateTimeOriginal", {}).get("value"))[:40]})
            if len(cands) >= 6:
                break
        cands = cands[:6]
        for i, c in enumerate(cands):
            path = os.path.join(D, "_cand", f"{slug}_{i}.jpg")
            if not os.path.exists(path):
                try:
                    data = get(c["thumb"])
                    open(path, "wb").write(data)
                except Exception as e:
                    print("thumb failed", slug, i, e)
        out[slug] = cands
        json.dump(out, open(path_json, "w"), indent=1)  # saved after each animal, so a rerun resumes
        print(slug, len(cands), flush=True)


def fetch():
    cands = json.load(open(os.path.join(D, "_cand", "candidates.json")))
    picks = json.load(open(os.path.join(ROOT, "scripts/mmart-data/pd-picks.json")))  # kept in the repo
    sources = {}
    for slug, i in picks.items():
        # A pick is an index into the animal's own candidates, or [other slug, index] to share one.
        c = cands[i[0]][i[1]] if isinstance(i, list) else cands[slug][i]
        path = os.path.join(D, slug + ".jpg")
        if not os.path.exists(path):
            # A standard thumbnail size (1280 px): Commons asks scripts to use only the sizes in its list
            # (https://w.wiki/GHai); other sizes and original files get rate-limited.
            import cv2, numpy as np
            d = api(action="query", titles=c["title"], prop="imageinfo", iiprop="url", iiurlwidth=1280)
            info = next(iter(d["query"]["pages"].values()))["imageinfo"][0]
            data = get(info["thumburl"] if info.get("thumbwidth", 0) <= 1280 and info.get("thumburl") else c["url"])
            img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            sc = 1600 / max(img.shape[:2])
            if sc < 1:
                img = cv2.resize(img, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
            path = os.path.join(D, slug + ".jpg")
            cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, 90])
        sources[slug] = {"file": os.path.basename(path), **{k: c[k] for k in ("title", "page", "license", "artist", "date")}}
    json.dump(sources, open(os.path.join(D, "sources.json"), "w"), indent=1)
    json.dump(sources, open(os.path.join(ROOT, "scripts/mmart-data/pd-sources.json"), "w"), indent=1)
    print(len(sources), "saved")


if __name__ == "__main__":
    {"search": search, "get": fetch}[sys.argv[1]]()
