"""What each song feels like, for the album slots: hype, somber, romantic, eerie, playful, epic, dreamy, 0 to 100 each, as "md" in data/songs.json.

tools/song_moods.json holds the ratings by hand, one digit per mood, as "show id|song name". Fix a song there, then run: python -X utf8 tools/moods.py
tools/song_sound.json holds what tools/listen.py measured. It moves a rating a little, more for songs few people know.
A song without a rating by hand gets a guess from its show's genres and tags, and its sound."""
import json, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
MOODS = ["hype", "somber", "romantic", "eerie", "playful", "epic", "dreamy"]
load = lambda p: json.loads((ROOT / p).read_text("utf-8")) if (ROOT / p).exists() else {}
key = lambda s: f"{s['id']}|{s['n']}"
sid = lambda s: f"d{s['dz']}" if s.get("dz") else f"a{s['ap']}"

def fit(X, Y, k):
    X = np.c_[X, np.ones(len(X))]
    return np.linalg.solve(X.T @ X + k * np.eye(X.shape[1]), X.T @ Y)

def add(songs, talk=False):
    anime, hand, sound = load("data/anime.json"), load("tools/song_moods.json"), load("tools/song_sound.json")
    rated = [s for s in songs if key(s) in hand]; Y = np.array([[int(c) for c in hand[key(s)]] for s in rated], float)
    # The show: genres and tags. The sound: numbers around 0.
    words = sorted({w for s in songs for w in (anime[str(s["id"])].get("g") or []) + (anime[str(s["id"])].get("tg") or [])}); at = {w: i for i, w in enumerate(words)}
    def show(s):
        v = np.zeros(len(words))
        for w in (anime[str(s["id"])].get("g") or []) + (anime[str(s["id"])].get("tg") or []): v[at[w]] = 1
        return v
    raw = {s_: v for s_, v in sound.items()}; M = np.array(list(raw.values()), float); mu, sd = M.mean(0), M.std(0) + 1e-9
    hear = lambda s: np.clip((np.array(raw[sid(s)], float) - mu) / sd, -2.5, 2.5) if sid(s) in raw else np.zeros(len(mu))
    H = np.array([hear(s) for s in rated]); by_sound = fit(H, Y, 20); by_show = fit(np.array([np.r_[show(s), hear(s)] for s in rated]), Y, 60)
    if talk:
        P = np.c_[H, np.ones(len(H))] @ by_sound; print("sound explains, as correlation:", {m: round(float(np.corrcoef(P[:, i], Y[:, i])[0, 1]), 2) for i, m in enumerate(MOODS)})
        off = np.abs(P[:, 0] - Y[:, 0]).argsort()[::-1][:14]; print("hype, by hand and by sound:", [(rated[i]["n"][:22], int(Y[i, 0]), round(float(P[i, 0]), 1)) for i in off])
    for s in songs:
        heard = np.r_[hear(s), 1] @ by_sound
        if key(s) in hand:
            trust = (.12 if s["ease"] >= 50 else .28) if sid(s) in raw else 0
            v = np.array([int(c) for c in hand[key(s)]], float) * (1 - trust) + heard * trust
        else: v = np.r_[show(s), hear(s), 1] @ by_show
        s["md"] = [int(x) for x in np.clip(v * 100 / 9, 0, 100).round()]
    return songs

if __name__ == "__main__":
    songs = add(load("data/songs.json"), True)
    (ROOT / "data/songs.json").write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in songs) + "\n]\n", "utf-8", newline="\n")
    print(len(songs), "songs,", sum(key(s) in load("tools/song_moods.json") for s in songs), "rated by hand")
