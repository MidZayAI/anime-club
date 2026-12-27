"""Build data/songs.json: openings and endings of completed shows, matched to original recordings on Deezer.

Run after update.py:  python tools/songs.py
Credits come from MyAnimeList's show pages (cached in tools/.cache). Only a Deezer track id is stored; the site asks for a fresh preview link when it plays.
"""
import difflib, html, json, re, subprocess, threading, time, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from update import HEADERS, ROOT, fetch

BAD = re.compile(r"\b(live|cover|karaoke|instrumental|remix|piano|acoustic|off vocal|orchestra\w*|tribute|lofi|lo-fi|8.?bit|nightcore|english|music box|originally performed|made famous|style of|from the first take|mix|hikigatari|natural version|ma-chill ver|aqua ver)\b", re.I)
WRONG = {"gotoubunnokatachi"}  # close in spelling, but a different song
gate, last = threading.Lock(), [0.0]


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"\(.*?\)|\[.*?\]|feat\..*| - .*", " ", s).replace("&", " ")
    s = re.sub(r"\bwo\b", "o", s).replace("ou", "o").replace("oo", "o").replace("uu", "u")
    return re.sub(r"[^\w]", "", s)


def like(a, b):
    a, b = norm(a), norm(b)
    return 0 if not a or not b else 1 if a == b else difflib.SequenceMatcher(None, a, b).ratio()


def same_artist(theirs, ours):
    for o in ours:
        flipped = " ".join(reversed(o.split()))
        a, b = norm(theirs), norm(o)
        if max(like(theirs, o), like(theirs, flipped)) >= .85 or (min(len(a), len(b)) >= 4 and (a in b or b in a)):
            return True
    return False


def deezer(q):
    with gate:  # Deezer allows 50 requests per 5 seconds; stay well under
        time.sleep(max(0, last[0] + .17 - time.time()))
        last[0] = time.time()
    return fetch("https://api.deezer.com/search?limit=12&q=" + urllib.parse.quote(q)).get("data", [])


JA = r"[^()]*[\u3040-\u30ff\u4e00-\u9fff][^()]*"
CACHE = ROOT / "tools/.cache"


def credits(mal):
    """Yield (OP or ED, title, Japanese title, artist, Japanese artist) from the show's MyAnimeList page."""
    CACHE.mkdir(exist_ok=True)
    file = CACHE / f"{mal}.json"
    if file.exists():
        rows = json.loads(file.read_text("utf-8"))
    else:
        page = page_text(f"https://myanimelist.net/anime/{mal}/x")
        rows = []
        for kind, cls in (("OP", "opnening"), ("ED", "ending")):
            block = re.search(r"js-theme-songs " + cls + r'"(.*?)(?:<div class="di-tc|js-theme-songs|<h2>|$)', page, re.S)
            for td in re.findall(r'<td width="84%">(.*?)</td>', block[1] if block else "", re.S):
                text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", td))).strip()
                if " by " in text:
                    rows.append([kind, text])
        file.write_text(json.dumps(rows, ensure_ascii=False), "utf-8")
        time.sleep(.6)
    for kind, text in rows:
        m = re.match(r'(?:#?\w+: ?)?"(.+)" ?by (.+)$', text)
        if not m:
            continue
        title, artist = m[1], re.sub(r" ?\((eps?|TV|episodes?)\b.*$", "", m[2], flags=re.I)
        tj, aj = re.search(r"\((" + JA + r")\)", title), re.search(r"\((" + JA + r")\)", artist)
        clean = lambda x: re.sub(r"\s+", " ", re.sub(r" ?\(" + JA + r"\)", "", x)).strip()
        yield kind, clean(title), tj[1] if tj else "", clean(artist), aj[1] if aj else ""


def page_text(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={**HEADERS, "Accept": "text/html"}), timeout=40) as r:
                return r.read().decode("utf-8", "replace")
        except (urllib.error.URLError, TimeoutError):
            if attempt == 3:
                raise
            time.sleep(6 * (attempt + 1))


def match(s):
    names = [n for n in (s["by"], re.split(r" feat\.? | ft\.? | x | & |, | with ", s["by"])[0], s["bj"]) if n]
    titles = [t for t in (s["n"], s["nj"]) if t]
    for q in dict.fromkeys(f"{t} {n}" for t in titles for n in names[1:]):
        best = None
        for d in deezer(q):
            if not d.get("preview") or not same_artist(d["artist"]["name"], names):
                continue
            if norm(d["title"]) in WRONG:
                continue
            if BAD.search(d["title"]) and not BAD.search(s["n"]):
                continue
            score = max(like(d["title"], t) for t in titles)
            if score >= .8 and (best is None or score > best[0] + .01):
                best = (score, d)
        if best:
            return {k: s[k] for k in ("id", "k", "n", "by", "lv")} | {"dz": best[1]["id"], "as": f'{best[1]["title"]} / {best[1]["artist"]["name"]}'}
    return None


def tidy(by):
    """Shorten long cast credits: 'Aqua (Sora Amamiya), Megumin (...), ...' becomes 'Aqua, Megumin and 1 more'."""
    by = re.sub(r" ?\([^()]*[\u3040-\u30ff\u4e00-\u9fff].*$", "", by)
    if len(by) > 45:
        by = re.sub(r" ?\([^()]*\)| ?\[[^\]]*,[^\]]*\]", "", by)
        names = [n for n in re.split(r", (?:and )?", by) if n]
        if len(names) > 2:
            by = f"{names[0]}, {names[1]} and {len(names) - 2} more"
    return by.strip()


def wiki_agrees(title, show):
    """True when an English Wikipedia page that mentions the show also mentions the song."""
    q = urllib.parse.urlencode({"action": "query", "list": "search", "srsearch": f'"{title}" "{show}"', "srlimit": 3, "format": "json"})
    # curl, because some Windows Python installs hold an expired certificate for Wikipedia
    for wait in (5, 40):
        time.sleep(wait)
        out = subprocess.run(["curl", "-sS", "-m", "20", "-A", "anime-club-song-check", "https://en.wikipedia.org/w/api.php?" + q], capture_output=True).stdout
        if out.startswith(b"{"):
            return bool(json.loads(out)["query"]["search"])
    raise ConnectionError("Wikipedia isn't answering. What was found so far is saved; run this again later.")


def extra():
    """Add tools/extra_songs.json to the songs already saved, without reading any show pages. Each needs Wikipedia and Deezer to agree."""
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    songs = json.loads((ROOT / "data/songs.json").read_text("utf-8"))
    have = {(anime[str(s["id"])]["f"], norm(s["n"])) for s in songs}
    try:
        for mal, kind, title, artist in json.loads((ROOT / "tools/extra_songs.json").read_text("utf-8")):
            a = anime.get(str(mal))
            if not a or (a["f"], norm(title)) in have:
                continue
            name = re.split(r":| Season| the Movie", a["t"])[0]
            level = min(3, (1 if a["p"] > 900_000 else 2 if a["p"] > 300_000 else 3) + (kind == "ED"))
            hit = wiki_agrees(title, name) and match({"id": mal, "k": kind, "n": title, "nj": "", "by": artist, "bj": "", "lv": level})
            print("added " if hit else "SKIP  ", name, "|", title, "|", hit and hit["as"], flush=True)
            if hit:
                songs.append(hit)
    except ConnectionError as e:
        print(e)
    songs.sort(key=lambda s: s["id"])
    (ROOT / "data/songs.json").write_text("[\n" + ",\n".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) for s in songs) + "\n]\n", "utf-8")
    print(len(songs), "songs")


def main():
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    people = json.loads((ROOT / "data/people.json").read_text("utf-8"))["people"]
    ids = sorted({str(r[0]) for p in people for r in p["list"] if r[1] == 2 and "x" not in anime[str(r[0])]}, key=int)
    songs, seen = [], set()
    for n, mal in enumerate(ids):
        count = {"OP": 0, "ED": 0}
        for kind, title, title_ja, artist, artist_ja in credits(mal):
            key = (anime[mal]["f"], norm(title) or title)
            if key in seen or count[kind] >= (4 if kind == "OP" else 2):
                continue
            seen.add(key); count[kind] += 1
            fame = anime[mal]["p"]
            level = (1 if fame > 900_000 else 2 if fame > 300_000 else 3) + (kind == "ED")
            songs.append({"id": int(mal), "k": kind, "n": title, "nj": title_ja, "by": artist, "bj": artist_ja, "lv": min(level, 3)})
        if n % 50 == 49:
            print(f"credits {n + 1}/{len(ids)}", flush=True)
    print(len(songs), "songs from", len({s["id"] for s in songs}), "shows", flush=True)
    with ThreadPoolExecutor(6) as pool:
        done = [{**s, "by": tidy(s["by"])} for s in pool.map(match, songs) if s]
    (ROOT / "data/songs.json").write_text("[\n" + ",\n".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) for s in done) + "\n]\n", "utf-8")
    print(len(done), "matched on Deezer,", len({anime[str(s['id'])]['f'] for s in done}), "franchises, levels", [sum(s["lv"] == n for s in done) for n in (1, 2, 3)])


if __name__ == "__main__":
    import sys
    extra() if sys.argv[1:] == ["extra"] else main()
