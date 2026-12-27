"""Build data/scores.json: how good each show is at each draft slot, from 1 to 10.

Run after update.py:  python -X utf8 tools/reviews.py   (about 8 minutes the first time, then cached in tools/.cache)

Five sources are blended (see WEIGHTS):
  critic   tools/critic.json, Claude's own score for each slot. Edit it freely; leave a slot out if you don't know.
  mal      tools/mal_ratings.json, average story, animation, sound and character ratings from MyAnimeList reviews up to
           October 2020 (public-domain dataset kaggle.com/datasets/stoicstatic/mal-top-10k-anime-details).
           To rebuild it: python -X utf8 tools/reviews.py mal path/to/downloaded.zip
  text     praise and complaints counted in AniList reviews
  fans     how many people favorited its characters on AniList (main character and side cast only)
  crowd    its overall AniList score
Only the numbers are published, never the review text.

The auction's genre slots come from tools/genres.txt, Claude's score for each show in the genres it belongs to, blended with
its overall AniList score. A show without a line uses another season's.
"""
import csv, io, json, math, re, statistics, sys, time, zipfile
from update import ROOT, fetch

QUERY = """query($ids:[Int]){Page(perPage:5){media(idMal_in:$ids,type:ANIME){idMal reviews(perPage:25,sort:RATING_DESC){nodes{body(asHtml:false)}}}}}"""
CACHE = ROOT / "tools/.cache/reviews.json"
FANS = """query($ids:[Int]){Page(perPage:10){media(idMal_in:$ids,type:ANIME){idMal characters(perPage:8,sort:FAVOURITES_DESC){edges{role node{favourites}}}}}}"""
WEIGHTS = {"critic": 4, "mal": 3, "text": 1, "fans": .8, "crowd": 1}
# Which review rating speaks for which slot, and how strongly. Reviewers never rated the others.
MAL = {"story": ("story", 1), "lead": ("character", .5), "cast": ("character", 1), "anim": ("animation", 1), "art": ("animation", .7), "music": ("sound", 1), "end": ("story", .3)}
SLOTS = {
    "story": r"story|stories|storyline|storytelling|plots?|narrative|writing|written|pacing|premise",
    "lead": r"protagonists?|main characters?|mc|lead|leads|main cast|hero|heroine|main duo|main couple",
    "rival": r"villains?|antagonists?|rivals?|bad guys?|enemy|enemies|love interests?|rivalry",
    "cast": r"characters?|side characters?|supporting cast|cast|casts",
    "anim": r"animation|animated|animations|sakuga|choreography|choreographed|cgi|cg|fluidity",
    "art": r"art|art ?style|artwork|visuals?|visually|backgrounds?|character designs?|designs?|colou?rs|aesthetics?|scenery",
    "world": r"world|world ?building|setting|settings|lore|power system|magic system|atmosphere|universe",
    "music": r"soundtracks?|music|musical|osts?|openings?|songs?|sound|sound design|score|composer|insert songs?",
    "fight": r"fights?|fight scenes?|battles?|action|climax|moments?|scenes?|hype|emotional|tears|cry|cried|crying",
    "end": r"ending|endings|finale|conclusion|last episodes?|final episodes?|ended|resolution",
}
NOT_SLOT = {"end": r"ending (?:theme|song)s?|\bED\b", "music": r"score of|my score|(?:final|overall) score|score it|\d ?/ ?10"}
GOOD = set("""great amazing beautiful beautifully gorgeous stunning excellent fantastic incredible perfect perfectly best masterpiece masterful brilliant superb good well strong strongest
love loved loves lovely phenomenal top-notch breathtaking outstanding wonderful wonderfully fluid memorable impressive impressed praise praised solid enjoyable enjoyed deep compelling
satisfying spectacular interesting unique fun engaging favorite favourite likable likeable charming exceptional magnificent iconic crisp vibrant smooth awesome epic fitting powerful touching
heartwarming detailed fascinating captivating intriguing hilarious nice wholesome unforgettable flawless intense rich complex believable relatable elevates shines highlight stellar""".split())
BAD = set("""bad weak weaker weakest poor poorly terrible awful boring bored generic mediocre worst rushed flat bland lacking lacks lack dull shallow disappointing disappointed disappointment forgettable
predictable cliche cliché cliches cringe messy problem problems issue issues flaw flaws flawed slow inconsistent mess nonsense nonsensical underdeveloped fail fails failed worse ugly stiff simple
unoriginal confusing annoying unfortunately pointless repetitive wasted waste uninteresting one-dimensional underwhelming horrible unnecessary lazy dumb stupid hate hated ruined ruin
overrated downgrade choppy outdated average unlikable forced convoluted dragged unsatisfying incomplete subpar trash garbage""".split())
FLIP = {"not", "isn't", "wasn't", "don't", "didn't", "never", "nothing", "no", "aren't", "hardly", "without", "doesn't", "isnt", "dont"}


def tally(texts):
    """Praise and complaint counts for each slot. One review can add at most 4 of each, so a long rant isn't a landslide."""
    out = {k: [0, 0] for k in SLOTS}
    for text in texts:
        one = {k: [0, 0] for k in SLOTS}
        text = re.sub(r"https?://\S+|img\d*%?\(.*?\)|[*_~#>|]+", " ", text.replace("’", "'"))
        for line in re.split(r"[.!?;\n]+|, but | but | however | although | though ", text.lower()):
            words = re.findall(r"[a-zé'-]+", line)
            if not 2 < len(words) < 70:
                continue
            good = bad = 0
            for i, w in enumerate(words):
                if w in GOOD or w in BAD:
                    nice = (w in GOOD) != any(x in FLIP for x in words[max(0, i - 3):i])
                    good += nice; bad += not nice
            if good == bad:
                continue
            for k, rx in RX.items():
                if rx.search(re.sub(NOT_SLOT[k], " ", line, flags=re.I) if k in NOT_SLOT else line):
                    one[k][good < bad] += 1
        for k in SLOTS:
            out[k][0] += min(4, one[k][0]); out[k][1] += min(4, one[k][1])
    return out


RX = {k: re.compile(r"\b(?:" + v + r")\b") for k, v in SLOTS.items()}


def read_mal(path):
    """Average each category's ratings per show. A 0 means the reviewer skipped it."""
    csv.field_size_limit(10 ** 8)
    keep = set(json.loads((ROOT / "data/scores.json").read_text("utf-8"))["shows"]) | set(json.loads((ROOT / "tools/critic.json").read_text("utf-8")))
    cats, sums = ["story", "animation", "sound", "character"], {}
    with zipfile.ZipFile(path) as z, z.open("MAL Anime Reviews 85k.csv") as f:
        for r in csv.DictReader(io.TextIOWrapper(f, "utf-8", errors="replace", newline="")):
            m = re.search(r"/anime/(\d+)", r["Anime URL"] or "")
            if m and m[1] in keep:
                for c in cats:
                    v = (r[c.title() + " Rating"] or "").strip()
                    if v.isdigit() and 1 <= int(v) <= 10:
                        t = sums.setdefault(m[1], {k: [0, 0] for k in cats})[c]
                        t[0] += int(v); t[1] += 1
    out = {i: {c: [t[1], round(t[0] / t[1], 2)] for c, t in v.items() if t[1]} for i, v in sorted(sums.items(), key=lambda x: int(x[0]))}
    (ROOT / "tools/mal_ratings.json").write_text("{\n" + ",\n".join(f'"{i}":{json.dumps(v)}' for i, v in out.items()) + "\n}\n", "utf-8")
    print(len(out), "shows with MyAnimeList ratings,", sum(v["story"][0] for v in out.values() if "story" in v), "reviews")


def collect(file, query, ids, size, pick):
    """Fetch what's missing from AniList and remember it."""
    cache = json.loads(file.read_text("utf-8")) if file.exists() else {}
    todo = [i for i in ids if str(i) not in cache]
    for n in range(0, len(todo), size):
        part = todo[n:n + size]
        for m in fetch("https://graphql.anilist.co", {"query": query, "variables": {"ids": part}})["data"]["Page"]["media"]:
            cache[str(m["idMal"])] = pick(m)
        for i in part:
            cache.setdefault(str(i), [])
        file.write_text(json.dumps(cache, ensure_ascii=False), "utf-8")
        print(f"{file.stem} {min(n + size, len(todo))}/{len(todo)}", flush=True)
        time.sleep(1.5)
    return cache


GENRES = {"r": "romance", "b": "battle", "m": "mystery", "c": "comedy", "v": "comfy", "w": "weird", "f": "fantasy", "i": "scifi", "d": "drama", "s": "school", "k": "dark", "p": "stage"}


def genre_scores(ids, rows, crowd):
    """{show: {genre: score}} for the genres each show belongs to, spread like the slot scores."""
    lines = [x.split() for x in (ROOT / "tools/genres.txt").read_text("utf-8").splitlines() if x and x[0] != "#"]
    mine = {int(i): {GENRES[c[0]]: int(c[1], 16) for c in codes} for i, *codes in lines}
    m, s = statistics.mean(crowd.values()), statistics.pstdev(crowd.values())
    raw = {i: {g: .85 * v + .15 * (6 + 1.6 * (crowd[i] - m) / s) for g, v in (mine.get(i) or next((mine[j] for j in rows[i] if j in mine), {})).items()} for i in ids}
    flat = [v for d in raw.values() for v in d.values()]; m, s = statistics.mean(flat), statistics.pstdev(flat)
    return {i: {g: round(max(1, min(10, 6 + 1.9 * (v - m) / s)), 1) for g, v in d.items()} for i, d in raw.items()}


def main():
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    people = json.loads((ROOT / "data/people.json").read_text("utf-8"))["people"]
    ids = sorted({r[0] for p in people for r in p["list"] if r[1] == 2})
    CACHE.parent.mkdir(exist_ok=True)
    reviews = collect(CACHE, QUERY, ids, 5, lambda m: [r["body"] for r in m["reviews"]["nodes"]])
    fans = collect(ROOT / "tools/.cache/fans.json", FANS, ids, 10, lambda m: [[e["role"], e["node"]["favourites"]] for e in m["characters"]["edges"]])
    critic = json.loads((ROOT / "tools/critic.json").read_text("utf-8"))
    mal = json.loads((ROOT / "tools/mal_ratings.json").read_text("utf-8"))

    counts = {i: tally(reviews[str(i)]) for i in ids}
    family = {}
    for i in ids:
        family.setdefault(anime[str(i)]["f"], []).append(i)
    rows = {i: family[anime[str(i)]["f"]] for i in ids}
    crowd = {i: anime[str(i)].get("a") or anime[str(i)]["m"] * 10 or 65 for i in ids}
    out = {i: [] for i in ids}
    for k in SLOTS:
        mine = {i: critic[str(i)][k] for i in ids if k in critic.get(str(i), {})}
        mean, spread = statistics.mean(mine.values()), statistics.pstdev(mine.values())

        def scale(d):  # put a source on the same 1 to 10 footing as the critic scores
            m, s = statistics.mean(d.values()), statistics.pstdev(d.values()) or 1
            return {i: max(1, min(10, mean + spread * (v - m) / s)) for i, v in d.items()}

        src = {"critic": (mine, lambda i: 1), "crowd": (scale(crowd), lambda i: 1)}
        # Reviews of this entry count in full, reviews of its other seasons a quarter.
        n, avg = {}, {}
        if k in MAL:
            cat, trust = MAL[k]
            for i in ids:
                got = [((1 if j == i else .25) * mal[str(j)][cat][0], mal[str(j)][cat][1]) for j in rows[i] if cat in mal.get(str(j), {})]
                if got:
                    n[i] = sum(w for w, _ in got); avg[i] = sum(w * v for w, v in got) / n[i]
            src["mal"] = (scale(avg), lambda i, t=trust: t * n[i] / (n[i] + 12))
        said, share = {}, {}
        for i in ids:
            p, q = (sum((1 if j == i else .25) * counts[j][k][x] for j in rows[i]) for x in (0, 1))
            if p + q >= 3:
                said[i] = p + q; share[i] = (p + 3) / (p + q + 5)
        src["text"] = (scale(share), lambda i: said[i] / (said[i] + 25))
        if k in ("lead", "cast"):
            want = "MAIN" if k == "lead" else "SUPPORTING"
            top = {i: math.log10(10 + max((f for r, f in fans[str(i)] if r == want), default=0)) for i in ids if fans[str(i)]}
            src["fans"] = (scale(top), lambda i: 1)
        for i in ids:
            parts = [(WEIGHTS[s] * trust(i), d[i]) for s, (d, trust) in src.items() if i in d]
            out[i].append(sum(w * v for w, v in parts) / sum(w for w, _ in parts))
    # Averaging sources squeezes scores toward the middle, so stretch each slot back out.
    for x in range(len(SLOTS)):
        col = [out[i][x] for i in ids]; m, s = statistics.mean(col), statistics.pstdev(col)
        for i in ids:
            out[i][x] = round(max(1, min(10, 5.5 + 2 * (out[i][x] - m) / s)), 1)
    genres = genre_scores(ids, rows, crowd)
    (ROOT / "data/scores.json").write_text('{"slots":' + json.dumps(list(SLOTS)) + ',"shows":{\n' + ",\n".join(f'"{i}":{json.dumps(v, separators=(",", ":"))}' for i, v in out.items()) + '\n},"genres":{\n' + ",\n".join(f'"{i}":{json.dumps(v, separators=(",", ":"))}' for i, v in genres.items()) + "\n}}\n", "utf-8")
    print(len(out), "shows scored;", len([i for i in ids if len(critic.get(str(i), {})) < 2]), "without a critic score")


if __name__ == "__main__":
    read_mal(sys.argv[2]) if sys.argv[1:2] == ["mal"] else main()
