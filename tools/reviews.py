"""Build data/scores.json: how good each show is at each draft slot, judged from AniList reviews.

Run after update.py:  python -X utf8 tools/reviews.py   (about 6 minutes the first time, then cached in tools/.cache)

Every sentence about a slot counts as praise or a complaint. Shows with few reviews are pulled toward their other seasons,
then toward what their average score predicts. The result is a rank from 1 to 10 among everyone's finished shows.
Only the numbers are published, never the review text.
"""
import bisect, json, math, re, sys, time
from update import ROOT, fetch

QUERY = """query($ids:[Int]){Page(perPage:5){media(idMal_in:$ids,type:ANIME){idMal reviews(perPage:25,sort:RATING_DESC){nodes{body(asHtml:false)}}}}}"""
CACHE = ROOT / "tools/.cache/reviews.json"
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


def main():
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    people = json.loads((ROOT / "data/people.json").read_text("utf-8"))["people"]
    ids = sorted({r[0] for p in people for r in p["list"] if r[1] == 2})
    CACHE.parent.mkdir(exist_ok=True)
    cache = json.loads(CACHE.read_text("utf-8")) if CACHE.exists() else {}
    todo = [i for i in ids if str(i) not in cache]
    for n in range(0, len(todo), 5):
        part = todo[n:n + 5]
        for m in fetch("https://graphql.anilist.co", {"query": QUERY, "variables": {"ids": part}})["data"]["Page"]["media"]:
            cache[str(m["idMal"])] = [r["body"] for r in m["reviews"]["nodes"]]
        for i in part:
            cache.setdefault(str(i), [])
        CACHE.write_text(json.dumps(cache, ensure_ascii=False), "utf-8")
        print(f"reviews {min(n + 5, len(todo))}/{len(todo)}", flush=True)
        time.sleep(1.5)

    counts = {i: tally(cache[str(i)]) for i in ids}
    fam, seen = {}, {}
    for i in ids:
        f = anime[str(i)]["f"]
        seen[f] = seen.get(f, 0) + len(cache[str(i)])
        for k, (p, q) in counts[i].items():
            t = fam.setdefault(f, {s: [0, 0] for s in SLOTS})[k]
            t[0] += p; t[1] += q
    crowd = lambda i: anime[str(i)].get("a") or anime[str(i)]["m"] * 10 or 65
    raw = {i: {} for i in ids}
    for k in SLOTS:
        # What share of praise does an average score usually go with? A weighted straight line answers that.
        pts = [(crowd(i), *counts[i][k]) for i in ids if sum(counts[i][k])]
        w = sum(p + q for _, p, q in pts); mx = sum(x * (p + q) for x, p, q in pts) / w; my = sum(p for _, p, _ in pts) / w
        slope = max(.006, sum((p + q) * (x - mx) * (p / (p + q) - my) for x, p, q in pts) / sum((p + q) * (x - mx) ** 2 for x, p, q in pts))
        for i in ids:
            base = min(.97, max(.03, my + slope * (crowd(i) - mx)))
            P, Q = fam[anime[str(i)]["f"]][k]; p, q = counts[i][k]
            family = (P + 12 * base) / (P + Q + 12)
            share = (p + 4 * family) / (p + q + 4)
            # Being talked about for something is a compliment too, as long as the talk is good.
            talk = sum(counts[i][k]) / (sum(sum(v) for v in counts[i].values()) or 1); usual = w / TOTAL(counts)
            # Niche shows are mostly reviewed by their fans, so overall reputation counts on top.
            raw[i][k] = share + .004 * (crowd(i) - mx) + .07 * max(-1, min(1, math.log((talk + .03) / (usual + .03)))) * (share > my) * min(1, len(cache[str(i)]) / 8)
        if "-v" in sys.argv:
            print(k, "praise", round(my, 2), "slope", round(slope, 4), "mentions", w)
    out = {}
    order = {k: sorted(raw[i][k] for i in ids) for k in SLOTS}
    for i in ids:
        s = {k: round(1 + 9 * (bisect.bisect_left(order[k], raw[i][k]) + bisect.bisect_right(order[k], raw[i][k]) - 1) / 2 / (len(ids) - 1), 1) for k in SLOTS}
        told = [k for k in SLOTS if sum(counts[i][k]) >= 4]
        up = sorted((k for k in told if s[k] >= 7.5), key=lambda k: -s[k])[:2]
        down = sorted((k for k in told if s[k] <= 4), key=lambda k: s[k])[:1]
        out[i] = [seen[anime[str(i)]["f"]], [s[k] for k in SLOTS], up, down]
    (ROOT / "data/scores.json").write_text('{"slots":' + json.dumps(list(SLOTS)) + ',"shows":{\n' + ",\n".join(f'"{i}":{json.dumps(v, separators=(",", ":"))}' for i, v in out.items()) + "\n}}\n", "utf-8")
    print(len(out), "shows scored,", sum(v[0] >= 5 for v in out.values()), "with 5 or more reviews")


def TOTAL(counts):
    if not hasattr(TOTAL, "n"):
        TOTAL.n = sum(sum(v) for c in counts.values() for v in c.values())
    return TOTAL.n


if __name__ == "__main__":
    main()
