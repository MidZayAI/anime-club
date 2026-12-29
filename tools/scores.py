"""Build data/scores.json: how good each show is in each draft slot from 1 to 10, its badges, and which texture its card has.

Run after update.py:  python -X utf8 tools/scores.py   (instant, nothing is downloaded)

  tools/critic.json     Claude's score for each slot, by the rules below. No user ratings go in. Edit it freely.
  tools/favorites.json  ten favorites per person that keep the better of this score and the one from before the crowd was dropped
  tools/badges.txt      mood, world and heart of each series, which decide which pitches it fits
  tools/moments.txt     how good each show is at what each type of anime lives on: chemistry, fights, the dread and so on
  tools/characters.txt  how good each main character is, the types of anime they suit, and iconic pairs
  tools/looks.json      what each show's card texture shows. It's frozen, so new scores never change a card's look

How each slot is judged, checked against juried awards and professional reviews. Popularity never counts, for or against:
  story   what it says, how well it's told, and whether it trusts the viewer
  lead    how real, specific and changed by the story the main characters are
  cast    whether the others have lives of their own. A two-person story is weak here, however good it is
  anim    purpose, expression, variety and technique in equal parts. Flash alone isn't a 10
  world   how much the place matters and how carefully it's made. A real town can beat a big fantasy map
  music   the score, the songs, and how they're used
  fight   its biggest moments: a fight, a confession, a performance
  end     how well it ends, or stops
"""
import json, re, statistics
from update import ROOT

SLOTS = ["story", "lead", "cast", "anim", "world", "music", "fight", "end"]
# The letters in moments.txt, and the moods each one is graded against, so the best rom-coms and the best harem shows score about the same at what they do
MOMENTS = {"r": ("chem", "romcom slowburn"), "c": ("laughs", "harem"), "w": ("weird", "unhinged"), "b": ("fights", "hype"), "k": ("dread", "dread"), "d": ("tears", "bittersweet"), "v": ("vibe", "cozy")}
USUAL = 7  # what a normal show of those moods gets there
NONE = 3  # what a show gets for a moment it isn't known for
PUSH = 1.1  # makes each show's own strengths stronger and weak spots weaker, so the best-known show isn't always the right pick
STRONG = 7  # a score this good only gets a small push up, and never drops because the show is even better at something else
WEAK = 5  # a protected favorite keeps its weak spots: the old score lifts them to this at most
# For a series nobody sorted yet: the first tag that fits. Better to add a line to badges.txt.
GUESS = [[("Love Triangle", "bittersweet"), ("Female Harem", "harem"), ("Iyashikei", "cozy"), ("Gore", "dread"), ("Slapstick", "romcom"), ("Surreal Comedy", "unhinged"), ("Travel", "adventure"), ("", "hype")],
         [("School Club", "club"), ("Isekai", "otherworld"), ("Medieval", "kingdom"), ("Space", "future"), ("Dystopian", "future"), ("Military", "war"), ("Work", "work"), ("Rural", "town"), ("School", "classroom"), ("Urban Fantasy", "hidden"), ("Family Life", "home"), ("", "city")],
         [("Found Family", "foundfamily"), ("Revenge", "revenge"), ("Demons", "monsters"), ("Vampire", "monsters"), ("Family Life", "family"), ("Band", "makers"), ("Drawing", "makers"), ("Politics", "power"), ("Unrequited Love", "firstlove"), ("Bullying", "outsiders"), ("", "underdogs")]]


def characters(anime, ids, out):
    """Each show's main characters: [place in data/cast.json, score, types they suit]. In the draft, the one you pick is the score of that slot."""
    cast, known, pairs, f = json.loads((ROOT / "data/cast.json").read_text("utf-8")), {}, {}, None
    for x in (ROOT / "tools/characters.txt").read_text("utf-8").splitlines():
        if not x or x[0] == "#": continue
        if x[0] == "+": pairs.setdefault(f, []).append([n.strip() for n in x[1:].split(" + ")])
        elif re.match(r"\d+  #", x): f = int(x.split()[0])
        else: score, suits, name = x.split(" ", 2); known[f, name] = float(score), suits.strip("-")
    chars, duos, new, k = {}, {}, [], SLOTS.index("lead")
    for i in ids:
        rows, fam = cast.get(str(i), []), anime[str(i)]["f"]
        main = [n for n, c in enumerate(rows) if len(c) > 4] or [*range(min(3, len(rows)))]
        main = sorted(sorted(main, key=lambda n: (fam, rows[n][0]) not in known)[:6])
        if not main: continue
        new += [rows[n][0] for n in main if (fam, rows[n][0]) not in known]
        l = [[n, *known.get((fam, rows[n][0]), (round(out[i][k] - .5, 1), ""))] for n in main]
        # A protected favorite keeps its old score here: its characters move up together
        lift = max(0, PROTECTED.get(i, 0) - max(x[1] for x in l))
        best = max(x[1] for x in l); chars[i] = [[n, round(max(1, min(10, best + lift - STAKES * (best - s))), 1), t] for n, s, t in l]; out[i][k] = max(x[1] for x in chars[i])
        at = {rows[n][0]: n for n in main}; d = [[at[a], at[b]] for a, b in pairs.get(fam, []) if a in at and b in at]
        if d: duos[i] = d
    if new: print("Not in characters.txt yet, so a guess:", ", ".join(sorted(set(new))))
    return chars, duos


PROTECTED = {}
STAKES = 2.2  # how much further than their own score the others fall behind the best character of the show, so it matters who you pick


def main():
    read = lambda f: json.loads((ROOT / f).read_text("utf-8"))
    anime, people = read("data/anime.json"), read("data/people.json")["people"]
    critic, keep, looks = read("tools/critic.json"), read("tools/favorites.json"), read("tools/looks.json")
    ids = sorted({r[0] for p in people for r in p["list"] if r[1] == 2}); fam = lambda i: anime[str(i)]["f"]
    crowd = {i: anime[str(i)].get("a") or anime[str(i)]["m"] * 10 or 65 for i in ids}
    mean, spread = statistics.mean(crowd.values()), statistics.pstdev(crowd.values())
    raw, new = {}, []
    for i in ids:
        mine = critic.get(str(i))
        if not mine:
            new.append(anime[str(i)]["t"]); mine = next((critic[str(j)] for j in ids if fam(j) == fam(i) and str(j) in critic), None) or dict.fromkeys(SLOTS, round(6 + (crowd[i] - mean) / spread, 1))
        raw[i] = [mine[k] for k in SLOTS]
    n = range(len(SLOTS)); avg, dev = [statistics.mean(v[x] for v in raw.values()) for x in n], [statistics.pstdev([v[x] for v in raw.values()]) for x in n]
    out = {}
    for i in ids:
        z = [(raw[i][x] - avg[x]) / dev[x] for x in n]; whole = statistics.mean(z)
        push = [PUSH * (y - whole) for y in z]
        v = [max(1, min(10, a + (max(0, b) * .4 if a >= STRONG else b))) for a, b in zip(raw[i], push)]
        old = dict(zip(keep["slots"], keep["shows"].get(str(i), [])))
        out[i] = [round(max(a, min(old.get(k, 0), WEAK) if a < WEAK else old.get(k, 0)), 1) for k, a in zip(SLOTS, v)]
        if "lead" in old: PROTECTED[i] = old["lead"]
    chars, duos = characters(anime, ids, out)
    rows = [re.split(r"\s+", x)[:4] for x in (ROOT / "tools/badges.txt").read_text("utf-8").splitlines() if x and x[0] != "#"]
    sorted_ = {}
    for i, *b in rows:
        if i in anime: sorted_.setdefault(anime[i]["f"], b)
    lost = [anime[str(i)]["t"] for i in ids if fam(i) not in sorted_]
    badges = {i: sorted_.get(fam(i)) or [next(b for t, b in l if not t or t in (anime[str(i)].get("tg") or [])) for l in GUESS] for i in ids}
    special = {i: dict((x[0], x[1:]) for x in g.split("#")[0].split()) for i, _, g in (x.partition(" ") for x in (ROOT / "tools/moments.txt").read_text("utf-8").splitlines() if x and x[0] != "#")}
    first = {}
    for i in special:
        if i in anime: first.setdefault(anime[i]["f"], special[i])
    unknown = [anime[str(i)]["t"] for i in ids if str(i) not in special and fam(i) not in first]
    known = lambda i, k: (lambda v: v and (10 if v == "a" else int(v)))((special.get(str(i)) or first.get(fam(i)) or {}).get(k))
    for k, (_, moods) in MOMENTS.items():
        lift = USUAL - statistics.mean(known(i, k) or NONE for i in ids if badges[i][0] in moods.split())
        for i in ids: v = known(i, k); out[i].append(round(max(1, min(10, v + lift * (10 - v) / 5 if lift > 0 and v > 5 else v + lift)), 1) if v else NONE)
    line = lambda d: ",\n".join(f'"{i}":{json.dumps(v, separators=(",", ":"))}' for i, v in d.items())
    (ROOT / "data/scores.json").write_text('{"slots":' + json.dumps(SLOTS + [m[0] for m in MOMENTS.values()]) + ',"shows":{\n' + line(out) + '\n},"badges":{\n' + line(badges) + '\n},"chars":{\n' + line(chars) + '\n},"duos":{\n' + line(duos) + '\n},"looks":' + json.dumps({i: k for k, l in looks.items() for i in l}, separators=(",", ":")) + "}\n", "utf-8")
    print(len(out), "shows scored")
    if new: print("No score yet, so a guess:", ", ".join(new))
    if lost: print("No badges yet, so a guess:", ", ".join(sorted(set(lost))))
    if unknown: print("Not in moments.txt yet:", ", ".join(unknown))
    one = {fam(i): badges[i] for i in ids}
    for k, name in enumerate(("mood", "world", "heart")):
        n = {}
        for b in one.values(): n[b[k]] = n.get(b[k], 0) + 1
        top = max(n, key=n.get); print(f"{name}: {len(n)} badges, the most common is {top} at {100 * n[top] / len(one):.0f}%")


if __name__ == "__main__":
    main()
