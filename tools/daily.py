"""Today's lists for the Stats and Compare pages, in data/live.json:  python -X utf8 tools/daily.py

GitHub runs this every day (.github/workflows/lists.yml). The games never read this file: their cards and prices come from
people.json and anime.json, so a list that changes can't change a game that's being played.
If anything looks wrong, nothing is written and the job fails, so the site keeps what it had.
"""
import datetime, json, sys
from update import FAMILY, QUERY, ROOT, fetch, mal_list

OUT, DAY = ROOT / "data/live.json", datetime.date.today()
read = lambda p: json.loads(p.read_text("utf-8")) if p.exists() else {}


def check(old, new):
    """Reasons not to trust the new lists."""
    bad = []
    for p in old:
        q = next((x for x in new if x["user"] == p["user"]), None)
        if not q: bad.append(f"{p['user']} is missing")
        elif len(q["list"]) < .9 * len(p["list"]): bad.append(f"{p['user']} went from {len(p['list'])} to {len(q['list'])} shows")
        elif sum(r[2] > 0 for r in q["list"]) < .9 * sum(r[2] > 0 for r in p["list"]): bad.append(f"{p['user']} lost many scores")
    for q in new:
        if not q["list"] or any(len(r) != 4 or not all(isinstance(x, int) for x in r) or not 0 <= r[2] <= 10 for r in q["list"]): bad.append(f"{q['user']}'s list doesn't look like a list")
    return bad


def details(rows, known):
    """Name, picture, genres and so on for shows the games don't have yet."""
    out = {}
    for r in rows:
        out[r["anime_id"]] = {"t": str(r["anime_title_eng"] or r["anime_title"]), "ty": r["anime_media_type_string"], "e": r["anime_num_episodes"], "m": r["anime_score_val"],
                              "p": r["anime_total_members"], "g": [g["name"] for g in (r["genres"] or []) + (r["demographics"] or [])], "f": r["anime_id"]}
    ids = sorted(out)
    for i in range(0, len(ids), 25):
        for m in fetch("https://graphql.anilist.co", {"query": QUERY, "variables": {"ids": ids[i:i + 25]}})["data"]["Page"]["media"]:
            a = out.get(m["idMal"])
            if not a: continue
            a.update(c=m["coverImage"]["large"], l=m["coverImage"]["extraLarge"], b=m["bannerImage"], col=m["coverImage"]["color"], a=m["averageScore"], d=m["duration"], y=m["seasonYear"],
                     s=[s["name"] for s in m["studios"]["nodes"]], tg=[t["name"] for t in m["tags"] if t["rank"] >= 60 and not (t["isAdult"] or t["isMediaSpoiler"] or t["isGeneralSpoiler"])][:14])
            if m["isAdult"]: a["x"] = 1
            kin = [e["node"]["idMal"] for e in m["relations"]["edges"] if e["node"]["type"] == "ANIME" and e["relationType"] in FAMILY]
            a["f"] = next((known[str(k)]["f"] for k in kin if str(k) in known), min([k for k in kin if k in out] + [m["idMal"]]))
    return {str(i): out[i] for i in ids}


def main():
    friends, known, old = read(ROOT / "friends.json"), read(ROOT / "data/anime.json"), read(OUT)
    people, new = [], {}
    for f in friends:
        rows = mal_list(f["user"])
        print(f["user"], len(rows), "entries")
        people.append({**f, "list": [[r["anime_id"], r["status"], r["score"], r["num_watched_episodes"]] for r in rows]})
        new.update({r["anime_id"]: r for r in rows if str(r["anime_id"]) not in known})
    bad = check((old or read(ROOT / "data/people.json"))["people"], people)
    if bad: sys.exit("Nothing changed. " + "; ".join(bad))
    same = old.get("people") == people and set(old.get("anime", {})) == set(map(str, new))
    # A week without changes still gets a new date, which also keeps GitHub from switching the job off
    if same and (DAY - datetime.date.fromisoformat(old["updated"])).days < 7: return print("No changes")
    data = {"updated": DAY.isoformat(), "people": people, "anime": details(new.values(), known)}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    print("Updated,", len(new), "shows the games don't have yet")


if __name__ == "__main__": main()
