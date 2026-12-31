"""Work out how hard each song is and how it's seen, and write data/songs.json.

Run after songs.py:  python -X utf8 tools/song_facts.py
Reads tools/song_data.json (what songs.py collected) and tools/song_notes.json (lists and judgments, edit freely). No internet needed.
  ease  0 to 100, how likely people are to know the song. Mostly its guess rate in Anime Music Quiz (from anisongdb.com),
        then YouTube views, Deezer rank and how popular the show is.
  lv    1 easy, 2 medium, 3 hard, 4 brutal
  lb    labels, and why: the reason shown with the first one. The song is judged apart from its show.
"""
import json, math, re, statistics
from songs import ROOT, norm, tidy

LABELS = ("iconic", "critics", "better", "overhated", "overrated", "under", "deep", "hated")


def percentile(values):
    order = sorted(values)
    return lambda v: sum(x <= v for x in order) / len(order)


def build():
    anime = json.loads((ROOT / "data/anime.json").read_text("utf-8"))
    notes = json.loads((ROOT / "tools/song_notes.json").read_text("utf-8"))
    songs = [s for s in json.loads((ROOT / "tools/song_data.json").read_text("utf-8")) if s.get("dz") or s.get("ap")]
    views, rank, fame = (percentile([v for s in songs if (v := f(s))] or [1]) for f in (lambda s: s.get("views"), lambda s: s.get("rank"), lambda s: anime[str(s["id"])]["p"]))
    known = percentile([s["rate"] for s in songs if s.get("rate")])
    # Big videos always have fewer likes per view, so compare each song with others of its size
    pts = [(math.log(s["views"]), math.log(s["likes"] / s["views"])) for s in songs if s.get("likes") and s["views"] > 3e5]
    slope, base = statistics.linear_regression(*zip(*pts))
    liked = lambda s: math.log(s["likes"] / s["views"]) - base - slope * math.log(s["views"]) if s.get("likes") and s["views"] > 3e5 else None
    liking = percentile([liked(s) for s in songs if liked(s) is not None])
    lists = {k: {src: {norm(n) or n for n in l} for src, l in notes[k].items()} for k in ("best", "under", "better", "worst")}
    won, nominated = ({norm(n) or n for n in notes[k]} for k in ("won", "nominated"))
    calls = {(norm(n), show): (label, why) for n, show, label, why in notes["calls"]}
    out = []
    for s in songs:
        a, me = anime[str(s["id"])], norm(s["n"]) or s["n"]
        if any(norm(n) == me and show in a["t"] for n, show in notes["namesakes"]): me = "?"  # same title as a listed song, but a different one
        on = {k: [src for src, l in lists[k].items() if me in l] for k in lists}
        call = next((v for (n, show), v in calls.items() if n == me and show in a["t"]), None)
        parts = [(.7, known(s["rate"]) if s.get("rate") else None), (.12, views(s["views"]) if s.get("views") else None), (.06, rank(s["rank"]) if s.get("rank") else None), (.12, fame(a["p"]))]
        parts = [(w, v) for w, v in parts if v is not None]
        ease = round(100 * sum(w * v for w, v in parts) / sum(w for w, v in parts))
        like = liking(liked(s)) if liked(s) is not None else None
        million = f"{s['views'] / 1e6:,.0f} million views on YouTube" if s.get("views") and s["views"] >= 2e6 else None
        guess = f"named by {s['rate']:.0f}% of players in Anime Music Quiz" if s.get("rate") else None
        prize = "Won a Crunchyroll Anime Award" if me in won else "Nominated for a Crunchyroll Anime Award" if me in nominated else None
        names = on["best"]
        best = f"On {len(names)} published best-of lists" if len(names) > 1 else f"On {names[0]}'s list of the best" if names else None
        love = 50 + 9 * min(4, len(names)) + (18 if me in won else 9 if me in nominated else 0) + (24 * (like - .5) if like is not None else 0) + 8 * bool(on["under"] or on["better"])
        why = {}
        if call and call[0] != "better": why[call[0]] = call[1]
        if (s.get("rate") or 0) >= 70 and ((s.get("views") or 0) >= 2e7 or len(names) > 1) and love >= 46: why["iconic"] = ", ".join(x for x in (million, guess) if x)
        if prize or len(names) > 1: why["critics"] = prize or best
        if a["m"] and a["m"] <= 7.35 and ((call and call[0] == "better") or on["better"] or (love >= 58 and (s.get("views") or 0) > 1e6)):
            why["better"] = f"{million or 'Liked more than most songs its size'}, but the show scores {a['m']:.1f}"
        if "iconic" not in why and "critics" not in why:
            if on["under"] or (30 <= ease < 68 and like is not None and like >= .82): why["under"] = f"On {on['under'][0]}'s list of underrated openings" if on["under"] else "Gets far more likes than other songs its size"
            elif ease < 30 and like is not None and like >= .55: why["deep"] = f"Only {s['rate']:.0f}% of quiz players know it, but listeners like it" if s.get("rate") else "Few people know it, but listeners like it"
        if on["worst"] and "overhated" not in why: why["hated"] = f"On {on['worst'][0]}'s list of the worst openings"
        if "overrated" in why: why.pop("better", None)
        order = ["overhated", "overrated", "hated", "better", "iconic", "critics", "under", "deep"]
        lb = sorted(why, key=order.index)[:2]
        row = {"id": s["id"], "n": s["n"], "by": tidy(s["by"]), "ease": ease, "love": round(max(0, min(100, love)))}
        row |= {"dz": s["dz"]} if s.get("dz") else {"ap": s["ap"]}
        if lb: row |= {"lb": lb, "why": why[lb[0]][:1].upper() + why[lb[0]][1:]}
        out.append(row)
    # One recording can belong to several shows. The best known show keeps it, and the others are never offered as wrong answers.
    first = {}
    for r in sorted(out, key=lambda r: -anime[str(r["id"])]["p"]):
        k = r.get("dz") or -r["ap"]
        if k not in first: first[k] = r
        elif anime[str(r["id"])]["f"] != anime[str(first[k]["id"])]["f"]: first[k].setdefault("also", []).append(r["id"])
    out = [r for r in out if first[r.get("dz") or -r["ap"]] is r]
    # Tiers by rank: the best known 27% are easy, the least known 18% brutal
    order = sorted((r["ease"] for r in out), reverse=True)
    cut = [order[int(len(order) * x)] for x in (.27, .57, .82)]
    for r in out: r["lv"] = 1 + sum(r["ease"] < c for c in cut)
    import moods; moods.add(out)
    (ROOT / "data/songs.json").write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]\n", "utf-8")
    return out


if __name__ == "__main__":
    import collections
    out = build()
    print(len(out), "songs, tiers", sorted(collections.Counter(r["lv"] for r in out).items()), "labels", collections.Counter(l for r in out for l in r.get("lb", [])))
