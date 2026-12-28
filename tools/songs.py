"""Collect the openings, endings and best-known insert songs of every show the group has finished, and where to hear each one.

Run after update.py:  python -X utf8 tools/songs.py     then:  python -X utf8 tools/song_facts.py
Everything found is kept in tools/song_data.json, so a second run only looks up songs that are new. It saves as it goes: stop it any time.
  credits        MyAnimeList's show pages (cached in tools/.cache)
  insert songs   picked by hand: "inserts" in tools/song_notes.json, [show, title, Japanese title, artist, Japanese artist],
                 and the clip when the search finds a wrong one: d plus a Deezer id or a plus an Apple id
  where to hear  Deezer, then Apple's Japanese store. Only ids are kept; the site asks for a fresh 30-second preview when it plays.
  how known      guess rates from anisongdb.com, YouTube views and likes, Deezer's rank
"""
import difflib, gzip, html, json, re, threading, time, unicodedata, urllib.error, urllib.parse, urllib.request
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
        page = re.sub(r"<script.*?</script>", " ", page_text(f"https://myanimelist.net/anime/{mal}/x"), flags=re.S)  # newer pages have scripts in the list
        end = page.find("js-theme-songs ending")
        rows = []
        for m in re.finditer(r'<td width="84%">(.*?)</td>', page, re.S):
            text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m[1])).replace("\xa0", " ")).strip()
            if " by " in text:
                rows.append(["ED" if -1 < end < m.start() else "OP", text])
        file.write_text(json.dumps(rows, ensure_ascii=False), "utf-8")
        time.sleep(1.2)
    for kind, text in rows:
        m = re.match(r'(?:#?\w+: ?)?["“](.+)["”] ?by (.+)$', text)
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


def names_of(s):
    voices = re.findall(r"\((?:CV: ?)?([A-Z][\w-]+ [A-Z][\w-]+)\)", s["by"])
    return [n for n in (s["by"], re.split(r" feat\.? | ft\.? | x | & |, | with | a\.k\.a ", s["by"])[0], s["bj"]) if n] + voices


def closest(found, s, title, artist):
    """The search result that has the right title and artist, and isn't a cover, live or remixed version."""
    names, titles, best = names_of(s), [t for t in (s["n"], s["nj"]) if t], None
    for d in found:
        if not same_artist(artist(d), names) or norm(title(d)) in WRONG or (BAD.search(title(d)) and not BAD.search(s["n"])):
            continue
        score = max(like(title(d), t) for t in titles)
        if score >= .8 and (best is None or score > best[0] + .01):
            best = (score, d)
    return best and best[1]


def on_deezer(s):
    for q in dict.fromkeys(f"{t} {n}" for t in (s["n"], s["nj"]) if t for n in names_of(s)[1:3]):
        d = closest([d for d in deezer(q) if d.get("preview")], s, lambda d: d["title"], lambda d: d["artist"]["name"])
        if d:
            return {"dz": d["id"], "rank": d.get("rank"), "as": f'{d["title"]} / {d["artist"]["name"]}'}


def on_apple(s, show):
    """Apple allows about 20 searches a minute."""
    for q in dict.fromkeys((f"{s['nj'] or s['n']} {s['bj'] or names_of(s)[1]}", f"{s['n']} {show.split(':')[0]}")):
        time.sleep(2.8)
        found = fetch("https://itunes.apple.com/search?" + urllib.parse.urlencode({"term": q, "country": "jp", "entity": "song", "limit": 25}))["results"]
        d = closest([d for d in found if d.get("previewUrl")], s, lambda d: d["trackName"], lambda d: d["artistName"])
        if d:
            return {"ap": d["trackId"], "as": f'{d["trackName"]} / {d["artistName"]}'}


def guess_rates(songs, anime):
    """How often players of Anime Music Quiz name each song. Only the numbers are used."""
    ids, rows, by = sorted({s["id"] for s in songs}), [], {}
    for i in range(0, len(ids), 60):
        body = json.dumps({"mal_ids": ids[i:i + 60], "ignore_duplicate": False, "opening_filter": True, "ending_filter": True, "insert_filter": True}).encode()
        with urllib.request.urlopen(urllib.request.Request("https://anisongdb.com/api/mal_ids_request", body, {"User-Agent": "Mozilla/5.0", "Content-Type": "application/json"}), timeout=40) as r:
            rows += json.loads(r.read())
        time.sleep(1.5)
    for d in rows:
        mal = d["linked_ids"]["myanimelist"]
        for k in (("show", mal), ("all", anime.get(str(mal), {}).get("f"))):
            by.setdefault(k, []).append(d)
    for s in songs:
        pick = lambda pool: [d for d in pool if d["songType"].startswith("Insert") == (s["k"] == "IN")]
        for pool in (by.get(("show", s["id"]), []), by.get(("all", anime[str(s["id"])]["f"]), [])):
            pool = pick(pool)
            best = max(pool, key=lambda d: (like(d["songName"], s["n"]), d["songDifficulty"] or 0), default=None)
            alone = best and sum(same_artist(d["songArtist"], [s["by"]]) for d in pool) == 1 and same_artist(best["songArtist"], [s["by"]])
            if best and like(best["songName"], s["n"]) >= (.4 if alone else .75):
                s["rate"] = best["songDifficulty"]
                break


NOT_IT = re.compile(r"cover|reaction|nightcore|1 hour|10 hours|piano|guitar|tutorial|remix|弾いてみた|歌ってみた|ピアノ|slowed", re.I)


def youtube(s):
    """Views and likes of the most watched video that names the song."""
    def get(url):
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en", "Accept-Encoding": "gzip"}), timeout=25) as r:
            raw = r.read()
            return (gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw).decode("utf-8", "replace")
    number, found = lambda t: int(re.sub(r"\D", "", t) or 0), []

    def walk(o):
        v = o.get("videoRenderer") if isinstance(o, dict) else None
        if v and "viewCountText" in v:
            found.append((number(v["viewCountText"].get("simpleText", "")), v["videoId"], "".join(t["text"] for t in v["title"]["runs"])))
        for x in o.values() if isinstance(o, dict) else o if isinstance(o, list) else ():
            walk(x)
    page = get("https://www.youtube.com/results?search_query=" + urllib.parse.quote(f"{s['nj'] or s['n']} {s['bj'] or s['by'][:50]}"))
    data = re.search(r"var ytInitialData = (\{.*?\});</script>", page, re.S)
    walk(json.loads(data[1]) if data else {})
    keys = [k for t in (s["n"], s["nj"]) if len(k := norm(t)) > 1]
    good = [v for v in found[:14] if any(k in norm(re.sub(r"[()\[\]]| - ", "", v[2])) for k in keys) and not NOT_IT.search(v[2])]
    if not good:
        return {"views": 0}
    views, video, _ = max(good)
    likes = re.search(r"like this video along with ([\d,]+)", get("https://www.youtube.com/watch?v=" + video)) if views >= 3e5 else None
    return {"views": views} | ({"likes": number(likes[1])} if likes else {})


def tidy(by):
    """Shorten long cast credits: 'Aqua (Sora Amamiya), Megumin (...), ...' becomes 'Aqua, Megumin and 1 more'."""
    by = re.sub(r" ?\([^()]*[\u3040-\u30ff\u4e00-\u9fff].*$", "", by)
    if len(by) > 45:
        by = re.sub(r" ?\([^()]*\)| ?\[[^\]]*,[^\]]*\]", "", by)
        names = [n for n in re.split(r", (?:and )?", by) if n]
        if len(names) > 2:
            by = f"{names[0]}, {names[1]} and {len(names) - 2} more"
    return by.strip()


def main():
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    people = json.loads((ROOT / "data/people.json").read_text("utf-8"))["people"]
    file = ROOT / "tools/song_data.json"
    songs = json.loads(file.read_text("utf-8")) if file.exists() else []
    save = lambda: file.write_text("[\n" + ",\n".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) for s in songs) + "\n]\n", "utf-8")
    key = lambda mal, title: (anime[str(mal)]["f"], norm(title) or title)
    have = {key(s["id"], s["n"]) for s in songs}
    for mal in sorted({r[0] for p in people for r in p["list"] if r[1] == 2 and "x" not in anime[str(r[0])]}):
        for kind, title, title_ja, artist, artist_ja in credits(mal):
            if key(mal, title) not in have:
                have.add(key(mal, title))
                songs.append({"id": mal, "k": kind, "n": title, "nj": title_ja, "by": artist, "bj": artist_ja})
    done = {r[0] for p in people for r in p["list"] if r[1] == 2}
    for mal, title, title_ja, artist, artist_ja, *clip in json.loads((ROOT / "tools/song_notes.json").read_text("utf-8"))["inserts"]:
        if mal in done and key(mal, title) not in have:
            have.add(key(mal, title))
            songs.append({"id": mal, "k": "IN", "n": title, "nj": title_ja, "by": artist, "bj": artist_ja, **({{"d": "dz", "a": "ap"}[clip[0][0]]: int(clip[0][1:])} if clip else {})})
    save()
    print(len(songs), "songs credited", flush=True)

    def each(name, todo, look, workers):
        """Look something up for every song that doesn't have it yet. A song that failed is tried again next time."""
        failed = []

        def one(s):
            try:
                s.update(look(s) or {})
                s.setdefault("tried", []).append(name)
            except Exception as e:
                failed.append(repr(e)[:80])
        for i in range(0, len(todo), 60):
            with ThreadPoolExecutor(workers) as pool:
                list(pool.map(one, todo[i:i + 60]))
            save()
        print(f"{name}: {len(todo)} looked up, {len(failed)} failed {failed[:2]}", flush=True)
    new = lambda name: [s for s in songs if name not in s.get("tried", [])]
    each("deezer", [s for s in new("deezer") if not s.get("dz")], on_deezer, 6)
    each("apple", [s for s in new("apple") if not s.get("dz") and not s.get("ap")], lambda s: on_apple(s, anime[str(s["id"])]["t"]), 1)
    each("youtube", new("youtube"), youtube, 3)
    if any("rate" not in s and "rates" not in s.get("tried", []) for s in songs):
        guess_rates(songs, anime)
        for s in songs:
            s["tried"] = sorted({*s.get("tried", []), "rates"})
    save()
    print(sum(1 for s in songs if s.get("dz") or s.get("ap")), "can be played")


if __name__ == "__main__":
    main()
