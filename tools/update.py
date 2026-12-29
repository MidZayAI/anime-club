"""Refresh data/people.json and data/anime.json from the usernames in friends.json.

Run from anywhere:  python tools/update.py
Lists must be public on MyAnimeList. Only what the site shows is saved: no notes, tags or watch dates.
"""
import json, pathlib, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HEADERS = {"User-Agent": "Mozilla/5.0 (list-stats script)", "Accept": "application/json"}
FAMILY = {"SEQUEL", "PREQUEL", "PARENT", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE", "SUMMARY", "COMPILATION"}
QUERY = """query($ids:[Int]){Page(perPage:25){media(idMal_in:$ids,type:ANIME){
 idMal isAdult title{english romaji} coverImage{extraLarge large color} bannerImage averageScore duration episodes seasonYear genres
 studios(isMain:true){nodes{name}} tags{name rank isAdult isMediaSpoiler isGeneralSpoiler}
 characters(sort:[ROLE,FAVOURITES_DESC],perPage:10){edges{role node{name{full} image{medium} gender favourites}}}
 relations{edges{relationType node{idMal type}}}}}}"""


def fetch(url, body=None):
    headers = dict(HEADERS)
    if body is not None:
        body = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, body, headers), timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 4:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 5 * (attempt + 1)))
        except (urllib.error.URLError, TimeoutError):
            if attempt == 4:
                raise
            time.sleep(5 * (attempt + 1))


def face(c):
    """Name, picture, f or m, how many people like them, and a 1 for main characters. The songs quiz picks similar faces, the draft only offers main characters."""
    main, c = c["role"] == "MAIN", c["node"]
    return [c["name"]["full"], c["image"]["medium"], {"Female": "f", "Male": "m"}.get(c["gender"], ""), c["favourites"] or 0] + [1] * main


def cast_only():
    """python tools/update.py --cast: gender, fame and who is a main character for the characters already in data/cast.json. Lists stay as they are."""
    path = ROOT / "data/cast.json"
    cast, ids, new = json.loads(path.read_text("utf-8")), [], 0
    ids = [int(i) for i in cast]
    for i in range(0, len(ids), 25):
        q = "query($ids:[Int]){Page(perPage:25){media(idMal_in:$ids,type:ANIME){idMal characters(sort:[ROLE,FAVOURITES_DESC],perPage:25){edges{role node{name{full} image{medium} gender favourites}}}}}}"
        for m in fetch("https://graphql.anilist.co", {"query": q, "variables": {"ids": ids[i:i + 25]}})["data"]["Page"]["media"]:
            by = {c["node"]["name"]["full"]: face(c) for c in m["characters"]["edges"]}
            for row in cast[str(m["idMal"])]:
                if row[0] in by:
                    row[2:] = by[row[0]][2:]
                    new += 1
        print(f"AniList {min(i + 25, len(ids))}/{len(ids)}", flush=True)
        time.sleep(2.2)
    path.write_text("{\n" + ",\n".join(f'"{i}":{json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for i, v in cast.items()) + "\n}\n", "utf-8")
    print(f"{new} of {sum(map(len, cast.values()))} characters")


def mal_list(user):
    rows, offset = [], 0
    while True:
        page = fetch(f"https://myanimelist.net/animelist/{urllib.parse.quote(user)}/load.json?status=7&offset={offset}")
        rows += page
        if len(page) < 300:
            return rows
        offset += 300
        time.sleep(1)


def main():
    friends = json.loads((ROOT / "friends.json").read_text("utf-8"))
    people, anime = [], {}
    for f in friends:
        rows = mal_list(f["user"])
        print(f["user"], len(rows), "entries")
        people.append({**f, "list": [[r["anime_id"], r["status"], r["score"], r["num_watched_episodes"]] for r in rows]})
        for r in rows:
            anime[r["anime_id"]] = {
                "t": str(r["anime_title_eng"] or r["anime_title"]), "ty": r["anime_media_type_string"],
                "e": r["anime_num_episodes"], "m": r["anime_score_val"], "p": r["anime_total_members"],
                "g": [g["name"] for g in (r["genres"] or []) + (r["demographics"] or [])]}
        time.sleep(1)

    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    ids, found = sorted(anime), 0
    for i in range(0, len(ids), 25):
        media = fetch("https://graphql.anilist.co", {"query": QUERY, "variables": {"ids": ids[i:i + 25]}})["data"]["Page"]["media"]
        for m in media:
            a = anime.get(m["idMal"])
            if not a:
                continue
            found += 1
            tags = [t["name"] for t in m["tags"] if t["rank"] >= 60 and not (t["isAdult"] or t["isMediaSpoiler"] or t["isGeneralSpoiler"])]
            a.update(c=m["coverImage"]["large"], l=m["coverImage"]["extraLarge"], b=m["bannerImage"], col=m["coverImage"]["color"], a=m["averageScore"], d=m["duration"],
                     y=m["seasonYear"], s=[s["name"] for s in m["studios"]["nodes"]], tg=tags[:14],
                     ch=[face(c) for c in m["characters"]["edges"] if c["node"]["name"]["full"]])
            if m["isAdult"]:
                a["x"] = 1
            for e in m["relations"]["edges"]:
                if e["node"]["type"] == "ANIME" and e["node"]["idMal"] and e["relationType"] in FAMILY:
                    parent[find(e["node"]["idMal"])] = find(m["idMal"])
        print(f"AniList {min(i + 25, len(ids))}/{len(ids)}", flush=True)
        time.sleep(2.2)
    # f = franchise: seasons, films and spin-offs share the lowest id of any of them on the lists
    first = {}
    for i in ids:
        first.setdefault(find(i), i)
    for i in ids:
        anime[i]["f"] = first[find(i)]

    out = ROOT / "data"
    out.mkdir(exist_ok=True)
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    (out / "people.json").write_text(json.dumps({"updated": time.strftime("%Y-%m-%d"), "people": people}, separators=(",", ":")), "utf-8")
    # Characters are most of the data and only the drafts use them, so they load separately
    cast = {i: anime[i].pop("ch") for i in ids if "ch" in anime[i]}
    for name, rows in (("anime", {i: anime[i] for i in ids}), ("cast", cast)):
        (out / f"{name}.json").write_text("{\n" + ",\n".join(f'"{i}":{dump(v)}' for i, v in rows.items()) + "\n}\n", "utf-8")
    print(f"{found} of {len(ids)} shows have AniList details")


if __name__ == "__main__":
    if "--cast" in sys.argv:
        cast_only()
    else:
        main()
        import titles
        titles.main()
