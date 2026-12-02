"""Download Kenney asset packs (all CC0) the way the site's "Continue without donating" button does, into
reference/map-symbols/_dl/k/<pack>/ (unzipped).

python -I scripts/mapsym_kenney.py medieval-rts fantasy-town-kit nature-kit ...
"""
import http.cookiejar, io, json, os, sys, time, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "reference/map-symbols/_dl/k")
UA = "Mozilla/5.0 (compatible; hobby-project-fetch)"

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def get(url, referer=None):
    h = {"User-Agent": UA}
    if referer:
        h["Referer"] = referer
    with opener.open(urllib.request.Request(url, headers=h), timeout=120) as r:
        return r.read()


for pack in sys.argv[1:]:
    dest = os.path.join(OUT, pack)
    if os.path.isdir(dest):
        print(pack, "already there")
        continue
    page = f"https://kenney.nl/assets/{pack}"
    try:
        html = get(page).decode("utf8", "replace")
        if "CC0" not in html:
            print(pack, "no CC0 on the page, skipped")
            continue
        url = json.loads(get("https://kenney.nl/download-link/" + f"assets/{pack}".encode().hex(), page))["url"]
        data = get(url, page)
        zipfile.ZipFile(io.BytesIO(data)).extractall(dest)
        print(pack, len(data) // 1024, "KB", flush=True)
    except Exception as e:
        print(pack, "failed:", e, flush=True)
    time.sleep(1.5)
