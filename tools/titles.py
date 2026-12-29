"""Other names for each show, for typing the answer in Bid on seconds: data/titles.json, {id: [romaji, short names...]}.

Run from anywhere:  python tools/titles.py
Only asks AniList about shows that aren't in the file yet. tools/update.py runs it too.
"""
import json, re, time

from update import ROOT, fetch

QUERY = "query($ids:[Int]){Page(perPage:50){media(idMal_in:$ids,type:ANIME){idMal title{romaji english} synonyms}}}"
LATIN = re.compile(r"^[\x20-\x7e\u00c0-\u024f\u2010-\u2026\u2605-\u266f]+$")


def main():
    path = ROOT / "data/titles.json"
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    old = json.loads(path.read_text("utf-8")) if path.exists() else {}
    left = [int(i) for i in anime if i not in old]
    for i in range(0, len(left), 50):
        for m in fetch("https://graphql.anilist.co", {"query": QUERY, "variables": {"ids": left[i:i + 50]}})["data"]["Page"]["media"]:
            seen, out = {anime[str(m["idMal"])]["t"].lower()}, []
            for t in [m["title"]["romaji"], m["title"]["english"], *m["synonyms"]]:
                t = (t or "").strip()
                if t and len(t) < 90 and LATIN.match(t) and t.lower() not in seen:
                    seen.add(t.lower())
                    out.append(t)
            old[str(m["idMal"])] = out[:8]
        print(f"AniList {min(i + 50, len(left))}/{len(left)}", flush=True)
        time.sleep(2.2)
    path.write_text("{\n" + ",\n".join(f'"{i}":{json.dumps(old[i], ensure_ascii=False, separators=(",", ":"))}' for i in anime if i in old) + "\n}\n", "utf-8", newline="\n")
    print(f"{len(old)} of {len(anime)} shows have their other names")


if __name__ == "__main__":
    main()
