"""Puts every takeover on the beat of the song that comes after it, and writes js/tempo.js:  python -X utf8 tools/tempo.py

js/takeover.js (the picture) and tools/filmscore.py (the sound) both read that file, so run this first when a time in HITS or a song changes, and then filmscore.py for the takeovers.
HITS: when each hit comes in the code of the takeover. The last one counts: it stays where it is, the others move onto the beat, and the drop is a few whole beats after it. black: when it's dark. BEAT: seconds between two quick beats of a song."""
import json, pathlib, re, subprocess
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
HITS = {  # film: (black, hits)
    "titan": (4.45, (.85, 1.6, 2.25, 2.8, 3.25)), "death": (4.95, (3.85,)), "fri": (5.6, (.3, .8, 1.4, 1.9, 2.4, 2.7, 3.3, 4.3)), "april": (5.7, (5.4,)), "ini": (5.15, (.825, 2.025, 3.25, 4)), "dan": (5.4, (1.65, 2.45, 2.95, 5.02)),
    "voice": (6, (3.7, 4.75)), "jujutsu": (4.75, (3.85,)), "naruto": (5.15, (1.6, 2.35, 3, 3.5, 3.9, 4.75)), "slayer": (4.95, (4.15, 4.75)), "sao": (4.75, (.55, 1.2, 1.75, 2.2, 2.6, 3.05)), "bebop": (5.02, (.5, 1.15, 1.37, 2.02, 2.24, 2.89, 4.12)),
    "chain": (4.62, (.95, 1.75, 2.4, 2.9, 3.85)), "ghoul": (4.85, (1.05, 1.65, 2.1, 2.4, 3.35, 3.95)), "mob": (5.75, (2.5, 3.95, 4.5)), "spy": (4.8, (.45, .6, .75, .9, 1.05, 1.32, 1.47, 1.62, 1.77, 1.92, 2.33, 3.85)),
    "kagu": (4.85, (.55, 1.25, 1.85, 2.35, 2.75, 3.07, 3.32, 3.52, 3.68, 3.82, 4.05)), "bocchi": (4.95, (1.5, 1.95, 2.5, 3.05, 4.05)), "mai": (5.95, (3.65, 3.85, 4.05, 4.4, 5.6)), "girl": (5.15, (.95, 2.05, 2.67, 3.16, 4.5)),
    "doll": (4.7, (.7, 1.45, 2.05, 2.55, 2.95, 3.25, 3.48, 3.66, 3.8, 3.92, 4.05)), "hori": (5.45, (.6, 1.1, 1.6, 2.2, 2.5, 2.8, 3.2, 4.2)), "smoke": (5.35, (.55, .95, 1.3, 1.62, 1.92, 2.2, 2.46, 2.95, 3.75))}
SONGS = {"titan": "the-rumbling", "death": "the-world", "fri": "yuusha", "april": "hikaru-nara", "ini": "running-in-the-90s", "dan": "otonoke", "voice": "my-generation", "jujutsu": "kaikaikitan", "naruto": "blue-bird", "slayer": "gurenge", "sao": "crossing-field", "bebop": "tank",
    "chain": "kick-back", "ghoul": "unravel", "mob": "ninety-nine", "spy": "mixed-nuts", "kagu": "love-dramatic", "bocchi": "seishun-complex", "mai": "fukashigi", "girl": "kawaki", "doll": "kawaii-kaiwai", "hori": "iro-kousui", "smoke": "night-dancer-big",
    "naruto-silhouette": "silhouette", "naruto-haruka-kanata": "haruka-kanata", "bebop-ask-dna": "ask-dna", "doll-koi-no-yukue": "koi-no-yukue", "doll-ao-to-kirameki": "ao-to-kirameki", "kagu-daddy": "daddy", "bocchi-karakara": "karakara", "mob-mob-99": "mob-99",
    "titan-guren-no-yumiya": "guren-no-yumiya", "titan-boku-no-sensou": "boku-no-sensou", "mai-kimi-no-sei": "kimi-no-sei", "chain-iris-out": "iris-out"}
BEAT = {"kaikaikitan": 0.32432, "the-world": 0.31579, "hikaru-nara": 0.375, "tank": 0.4275, "the-rumbling": 0.4138, "gurenge": 0.4444, "blue-bird": 0.3947, "kawaki": 0.4651, "kawaii-kaiwai": 0.4615, "ninety-nine": 0.3571, "mixed-nuts": 0.4, "iro-kousui": 0.4054, "love-dramatic": 0.4651, "unravel": 0.4444, "crossing-field": 0.3352, "seishun-complex": 0.3158, "kick-back": 0.2941, "fukashigi": 0.3125, "my-generation": 0.3109, "night-dancer-big": 0.2564, "otonoke": 0.3529, "yuusha": 0.2885, "running-in-the-90s": 0.3788, "silhouette": 0.3277, "haruka-kanata": 0.3425, "ask-dna": 0.3226, "koi-no-yukue": 0.4286, "ao-to-kirameki": 0.3469, "daddy": 0.4348, "karakara": 0.3158, "mob-99": 0.3158, "guren-no-yumiya": 0.3322, "boku-no-sensou": 0.4167, "kimi-no-sei": 0.3448, "iris-out": 0.4444}


def snap(hits, b):  # every hit on a beat, or on a half or a quarter of one where they come fast. Never two in the same place
    end, u, n, out = hits[-1], b / 4, 0, [hits[-1]]
    for i in range(len(hits) - 2, -1, -1):
        far = (end - hits[i]) / u; gap = hits[i + 1] - hits[i]; step = 4 if gap > 1.3 * b else 2 if gap > .6 * b else 1; k = round(far / step) * step; n = k if k > n else n + 1; out.append(end - n * u)
    out = out[::-1]; return [(h, round(x, 4)) for h, x in zip(hits, out) if x > .04]


def rise(song, secs):  # how the song comes up in the black: from very quiet and deep to nearly there. A song that's quiet right before its drop gets more
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(10 - secs), "-t", str(secs), "-i", str(ROOT / f"audio/{song}.mp3"), "-f", "f32le", "-ac", "1", "-ar", "44100", "-"], capture_output=True).stdout, np.float32)
    db = lambda x, hz: 20 * np.log10(np.sqrt((np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (np.fft.rfftfreq(len(x), 1 / 44100) / hz) ** 4), len(x)) ** 2).mean()) + 1e-5)
    third = len(a) // 3; hz0 = 170 if db(a[:third], 170) > -22 else 450; hz1 = 2000 if db(a[-third:], 2000) > -14 else 6000
    g = lambda have, want, lo, hi: round(float(np.clip(10 ** ((want - have) / 20), lo, hi)), 3)
    return [round(secs, 4), g(db(a[:third], hz0), -36, .02, .2), g(db(a[-third:], hz1), -15, .4, 1), hz0, hz1]


def build():
    out = {}
    for key, song in SONGS.items():
        black, hits = HITS[key.split("-")[0]]; b = BEAT[song]; end = hits[-1]
        steps = next(n for n in (4, 6, 8, 10, 12) if end + n * b >= black + .7 and (n % 4 == 0 or end + (n + 2) * b > black + 2)); drop = end + steps * b
        secs = min(4 * b, drop - end - .2); out[key] = {"drop": round(drop, 4), "beat": round(2 * b, 4), "rise": rise(song, secs), "at": snap(hits, b)}
        print(f"{key:24} {60 / b:6.1f}/min  drop {drop:.2f} = {steps} after the last hit, dark for {drop - black:.2f}  moved by up to {max(abs(x - h) for h, x in out[key]['at']):.2f}  rise {out[key]['rise']}")
    rows = ",\n  ".join(f'"{k}": {json.dumps(v)}' for k, v in out.items())
    (ROOT / "js/tempo.js").write_text("// Made by tools/tempo.py. For every film, and for its other songs: when the song hits (seconds since the takeover began), one beat, how it rises before that (for how long, from and to how loud, from and to how clear in Hz),\n// and at: where each hit of the takeover is in the code, and where it goes to be on the beat\nexport const TEMPO={\n  " + rows + "\n};\n", "utf-8", newline="\n")


def load():
    return json.loads(re.search(r"TEMPO=(\{.*\});", (ROOT / "js/tempo.js").read_text("utf-8"), re.S).group(1))


if __name__ == "__main__": build()
