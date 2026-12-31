"""Builds audio/sounds.mp3, one file with every sound the site uses, and writes where each one starts into js/sound.js.

  python -X utf8 tools/sounds.py <folder>    Only needed to change the sounds. Needs numpy and ffmpeg.

<folder> holds Kenney's free sound packs, unpacked: Casino Audio and Impact Sounds, plus Interface Sounds (kenney.nl, public domain),
and a folder with the recordings for the signature entrances (see CLIPS).
Cards, chips and knocks are those recordings. The chime, bell, swell, boom and shimmer are made here."""
import json, pathlib, re, subprocess, sys
import numpy as np

SR, ROOT = 44100, pathlib.Path(__file__).resolve().parent.parent
rand = np.random.default_rng(7)
CLIPS = {  # name: file, longest length in seconds, highest frequency kept (recordings this close up are harsh on top)
    **{f"slide{i}": (f"card-slide-{n}", .22, 7500) for i, n in enumerate((1, 2, 6, 8))},
    **{f"flip{i}": (f"card-place-{n}", .3, 8000) for i, n in enumerate((1, 2, 3, 4))},
    "fan": ("card-fan-1", .6, 7000), "shove": ("card-shove-2", .3, 6500),
    **{f"chip{i}": (f"chips-stack-{n}", .16, 7000) for i, n in enumerate((1, 3, 4))}, "chips": ("chips-handle-4", .32, 6500),
    "wood": ("impactWood_light_000", .1, 9000), "knock": ("impactWood_medium_002", .16, 9000), "plank": ("impactPlank_medium_001", .3, 7000),
    "thud": ("impactSoft_heavy_000", .4, 9000), "punch": ("impactPunch_heavy_002", .35, 5000), "crack": ("impactMining_001", .5, 5000), "pop": ("drop_003", .09, 9000),
    # The signature entrances. Copies of CC0 recordings from opengameart.org, renamed. Swords: StarNinjas. The rest: "100 CC0 SFX", "100 CC0 SFX #2", "50 CC0 Sci-Fi SFX" and "40 CC0 water / splash / slime SFX".
    # draw sword.9, cut sword.7, clash sword_clash.9, charge teleport_02, shot shot_01, blast explosion_01, beam teleport_01, ufo loop_ambient_weird, alien weird_04, rain loop_rain, stream loop_water_02, dive splash_07, plunge splash_04,
    # bubble bubble_01, wind air_01, gust air_02, paper0-2 paper_01 02 04, gate door_03, glass0-3 glass_02 04 05 and (from #2) glass_05, gong gong_01, radio terminal_02
    **{k: ("sig-" + k, s, top) for k, s, top in (("draw", 1, 11000), ("cut", .55, 12000), ("clash", .6, 11000), ("charge", 1.3, 9000), ("shot", .5, 9000), ("blast", 1.3, 7000), ("beam", .4, 9000), ("ufo", 2.9, 7500), ("alien", 1.5, 9000),
      ("rain", 3, 8000), ("stream", 3, 6500), ("dive", 1.1, 9000), ("plunge", .8, 7000), ("bubble", .45, 8000), ("wind", 2.2, 6500), ("gust", .9, 8000), ("paper0", .4, 9000), ("paper1", .5, 9000), ("paper2", .5, 9000), ("gate", .5, 7000),
      ("glass0", .35, 11000), ("glass1", .6, 11000), ("glass2", .6, 11000), ("glass3", .5, 10000), ("gong", 1.3, 7000), ("radio", .3, 7500))}}
FIGHT = ("slam", "slam2", "slam3", "thunder", "boom2", "stone", "air")  # fgt-*: slam_03 02 07 from "100 CC0 SFX", thunder_01 stones_02 air_02 from #2, explosion_02 from the sci-fi pack


def load(folder, name):
    f = next(folder.rglob(name + ".ogg"))
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
def low(x, top):  # gentle low-pass, done in one go on the whole sound
    F = np.fft.rfft(x, len(x) + SR // 4); f = np.fft.rfftfreq(len(x) + SR // 4, 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (f / top) ** 6))[:len(x)]
def fade(x, a=.002, b=.03):
    x = x.copy(); n, m = int(a * SR), min(int(b * SR), len(x)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def trim(x, longest):  # cut the silence before the sound, but keep a touch of its start
    on = np.nonzero(np.abs(x) > np.abs(x).max() * .04)[0]; return x[max(0, on[0] - 60):][:int(longest * SR)]
T = lambda s: np.arange(int(s * SR)) / SR
def struck(f, s, parts, soft=.004):  # something struck: each part is (times the note, loudness, how long it rings)
    t = T(s); x = sum(v * np.sin(2 * np.pi * f * m * t + rand.uniform(0, .4)) * np.exp(-t / d) for m, v, d in parts); return x * np.minimum(1, t / soft)
def room(x, s=1.4, wet=.5, top=5200):
    t = T(s); ir = low(rand.normal(size=len(t)), top) * np.exp(-t * 4.6 / s); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum())
    n = len(x) + len(ir); y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n); y[:len(x)] += x * (1 - wet) / max(wet, .01) * .9; return y
CHIME = ((1, 1, .42), (2, .16, .2), (3.93, .2, .1), (9.6, .05, .03))  # a warm wooden mallet with a little bell in it
BELL = ((1, 1, .9), (2.01, .5, .6), (2.76, .3, .45), (5.4, .16, .22), (8.93, .05, .1))


def made():
    c5 = 523.25; chord = [c5 / 2, c5 * .75, c5, c5 * 1.25, c5 * 1.5]
    ring = np.pad(sum(struck(f, 1.6, BELL, .01) for f in chord), (0, SR // 2))
    swell = room(ring, 1.5, .8)[:int(1.75 * SR)][::-1] * np.linspace(0, 1, int(1.75 * SR)) ** 1.6
    t = T(1.5); boom = np.sin(2 * np.pi * (46 * t + 34 * .09 * (1 - np.exp(-t / .09)))) * np.exp(-t / .38) + .5 * np.sin(2 * np.pi * (92 * t + 60 * .06 * (1 - np.exp(-t / .06)))) * np.exp(-t / .22) + .25 * low(rand.normal(size=len(t)), 900) * np.exp(-t / .07)
    spark = np.zeros(int(2.4 * SR)); scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]
    for i in range(34):
        at = int((i / 34) ** 1.25 * 1.5 * SR); n = struck(c5 * 4 * scale[rand.integers(5)] * rand.choice([1, 2], p=[.75, .25]) / 2, .6, BELL[:3], .003) * rand.uniform(.3, 1) * (1 - i / 44); spark[at:at + len(n)] += n[:len(spark) - at]
    return {"chime": struck(c5, .95, CHIME), "bell": room(struck(c5, 1.5, BELL, .006), 1.2, .35)[:int(1.9 * SR)], "swell": swell, "boom": boom, "shimmer": room(spark, 1.2, .45)[:int(2.6 * SR)]}


def fight(folder):
    """The sounds of the song fight. Each one is several recordings on top of each other: a sharp crack, a body, a deep drop under it and a little room after it, pushed until they stick together."""
    raw = {k: trim(load(folder, "fgt-" + k), 3) for k in FIGHT} | {k: trim(load(folder, "sig-" + k), 2) for k in ("cut", "clash", "draw", "blast", "charge", "beam", "glass1", "glass2", "glass3", "gust")}
    raw |= {f"p{i}": trim(load(folder, f"impactPunch_heavy_00{i}"), 1) for i in range(5)} | {f"m{i}": trim(load(folder, f"impactPunch_medium_00{i}"), 1) for i in range(4)} | {f"s{i}": trim(load(folder, f"impactSoft_heavy_00{i}"), 1) for i in range(3)} | {"mine": trim(load(folder, "impactMining_003"), 1), "plate": trim(load(folder, "impactPlate_heavy_002"), 1)}
    raw = {k: x / np.abs(x).max() for k, x in raw.items()}
    def mix(secs, *parts):  # part: (sound or name, loudness, starts at, speed)
        y = np.zeros(int(secs * SR))
        for x, v, at, rate in parts:
            x = raw[x] if isinstance(x, str) else x
            if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
            a = int(at * SR); n = min(len(x), len(y) - a); y[a:a + n] += v * x[:n]
        return y
    def drop(hi, lo, s, fall=.05): t = T(s); return np.sin(2 * np.pi * (lo * t + (hi - lo) * fall * (1 - np.exp(-t / fall)))) * np.exp(-t / (s / 4.5)) * np.minimum(1, t / .002)
    def crack(s, top=9000): t = T(s); return low(rand.normal(size=len(t)), top) * np.exp(-t / (s / 6)) * .4
    def air(s, peak, lo, hi, sharp=2.2):  # something fast going past: noise whose pitch rises to the peak and falls again
        t = T(s); n = rand.normal(size=len(t)); env = np.where(t < peak, (t / peak) ** sharp, np.exp(-(t - peak) / (s - peak) * 4.5)); f = lo + (hi - lo) * env; y = np.zeros(len(t)); a = b = 0.
        for i, w in enumerate(2 * np.pi * f / SR):  # a moving band-pass
            h = n[i] - a - .55 * b; b += w * h; a += w * b; y[i] = b
        return y / np.abs(y).max() * env ** .6
    push = lambda x, k: np.tanh(x * k) / np.tanh(k); tail = lambda x, s, wet, top=3500: room(x, s, wet, top)[:len(x)]
    def heavy(x, k, s, wet): return tail(push(x / np.abs(x).max(), k), s, wet)
    out = {}
    for i, (p, m, r) in enumerate((("p0", "m0", .86), ("p1", "m2", .8), ("p3", "m1", .92), ("p4", "m3", .75))):
        out[f"hit{i}"] = heavy(mix(.42, (p, 1, 0, r), (m, .8, 0, r * 1.05), ("slam", .4, 0, 1.25), (crack(.05), .8, 0, 1), (drop(170, 52, .3), .75, 0, 1)), 2.6, .5, .16)
    for i, (p, sl, r) in enumerate((("p2", "slam2", .7), ("p1", "slam", .62))):
        out[f"smash{i}"] = heavy(mix(.95, (p, 1, 0, r), ("slam3", .6, 0, .8), (sl, .8, .005, .75), ("mine", .7, 0, .8), ("stone", .22, .09, .8), (crack(.08), 1, 0, 1), (drop(190, 38, .8, .07), 1.1, 0, 1)), 3.2, .9, .24)
    out["ko"] = heavy(mix(1.7, ("p2", 1, 0, .6), ("slam3", .7, 0, .65), ("blast", .9, .01, .8), ("boom2", .45, 0, .6), ("glass1", .3, .06, .9), ("glass3", .28, .11, 1), ("glass2", .22, .22, 1.15), (crack(.12), 1, 0, 1), (drop(210, 33, 1.4, .09), 1.2, 0, 1)), 3, 1.3, .3)
    out["final"] = heavy(mix(3.1, ("p2", 1, 0, .5), ("slam", .8, 0, .5), ("blast", 1, 0, .55), ("thunder", .8, .05, 1.1), ("boom2", .5, .02, .45), ("glass1", .3, .16, .75), ("glass3", .3, .22, .8), ("glass2", .25, .4, .9), ("stone", .25, .3, .6), (crack(.2), 1, 0, 1), (drop(230, 28, 2.6, .13), 1.3, 0, 1)), 3, 2.2, .34)
    for i, (s, pk, lo, hi) in enumerate(((.34, .2, 240, 1900), (.3, .17, 300, 2500), (.42, .27, 180, 1500))): out[f"whoosh{i}"] = air(s, pk, lo, hi)
    out["leap"] = air(.6, .42, 130, 2300, 3)
    for i, r in enumerate((1.12, .94)): out[f"slash{i}"] = tail(mix(.6, ("cut", 1, 0, r), (air(.2, .04, 1500, 6000, 1), .7, 0, 1), ("p3", .55, .035, .9), (drop(150, 55, .25), .5, .035, 1), ("clash", .16, .03, r)), .7, .2, 7000)
    t = T(.5); out["power"] = push(mix(.62, ("charge", .8, 0, 1.6), (low(rand.normal(size=len(t)), 700) * (t / .5) ** 2, .5, 0, 1), (np.sin(2 * np.pi * (60 * t + 130 * t ** 2)) * (t / .5) ** 1.5, .5, 0, 1)), 1.4)
    t = T(.8); hum = np.sign(np.sin(2 * np.pi * 58 * t)) * .3 + np.sin(2 * np.pi * (420 * t - 230 * t ** 2)) * .35; out["ray"] = heavy(mix(1, (low(hum * np.exp(-t / .2), 2600), 1, 0, 1), (low(rand.normal(size=len(t)), 3800) * np.exp(-t / .16), .5, 0, 1), ("blast", .8, 0, 1.15), (drop(200, 42, .7), 1, 0, 1)), 2.4, .8, .22)
    out["claw"] = tail(mix(.62, ("cut", .7, 0, 1.4), ("cut", .8, .03, 1.2), ("cut", .8, .065, 1.02), ("p4", .8, .03, .65), ("s1", .7, .03, .8), (drop(130, 40, .45), .8, .03, 1)), .9, .28, 5000)
    out["breath"] = room(np.pad(mix(.9, ("thunder", .5, 0, 1.6), (air(.8, .55, 90, 900, 2.5)[::-1], .8, 0, 1)), (0, 9000)), 1.2, .5, 2500)[:int(1.05 * SR)]
    t = T(1.1); out["mend"] = room(sum(np.sin(2 * np.pi * 261.63 * m * t * (1 + .002 * i)) * np.clip((t - i * .07) / .12, 0, 1) * np.exp(-np.maximum(0, t - i * .07) / .32) for i, m in enumerate((1, 1.5, 2, 2.5))) / 4, 1, .4)[:int(1.2 * SR)]
    return {"f-" + k: x for k, x in out.items()}


def pen():  # a name being written: short scratches with tiny pauses
    y, at = np.zeros(int(1.1 * SR)), 0.
    while at < 1.02:
        s = rand.uniform(.05, .13); n = min(int(s * SR), len(y) - int(at * SR)); t = np.arange(n) / n; x = rand.normal(size=n) * (.35 + .65 * np.sin(np.pi * t) ** .7) * rand.uniform(.5, 1); a = int(at * SR); y[a:a + n] += x; at += s + rand.uniform(.01, .045)
    F = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); return {"pen": np.fft.irfft(F * (f / 1600) ** 2 / (1 + (f / 1600) ** 2) / np.sqrt(1 + (f / 5200) ** 6), len(y))}


def table(folder):
    """The sounds of the bidding: the tug of war, going once and twice, all in, and the sales. Built like the fight's, but shorter and drier, because the song keeps playing under them."""
    names = {k: "fgt-" + k for k in ("slam", "slam2", "slam3", "thunder", "boom2", "stone", "air")} | {k: "sig-" + k for k in ("glass0", "glass1", "glass2", "glass3", "gust", "gate", "cut", "gong", "draw")}
    names |= {"wood": "impactWood_heavy_000", "wood1": "impactWood_heavy_002", "plank": "impactPlank_medium_003", "tin": "impactTin_medium_001", "plate": "impactPlate_heavy_001", "metal": "impactMetal_heavy_002", "chips": "chips-handle-1", "chips2": "chips-handle-5", "lay": "chip-lay-1", "rip": "card-slide-5", "soft": "impactSoft_heavy_003", "punch": "impactPunch_heavy_001"}
    raw = {k: trim(load(folder, n), 2) for k, n in names.items()}; raw = {k: x / np.abs(x).max() for k, x in raw.items()}
    def mix(secs, *parts):  # part: (sound or name, loudness, starts at, speed)
        y = np.zeros(int(secs * SR))
        for x, v, at, rate in parts:
            x = raw[x] if isinstance(x, str) else x
            if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
            a = int(at * SR); n = min(len(x), len(y) - a); y[a:a + n] += v * x[:n]
        return y
    def drop(hi, lo, s, fall=.05): t = T(s); return np.sin(2 * np.pi * (lo * t + (hi - lo) * fall * (1 - np.exp(-t / fall)))) * np.exp(-t / (s / 4.5)) * np.minimum(1, t / .002)
    def hiss(s, top, up): t = T(s); return low(rand.normal(size=len(t)), top) * ((t / s) ** up if up > 0 else np.exp(t / s * up)) * .5
    push = lambda x, k: np.tanh(x / np.abs(x).max() * k) / np.tanh(k); wet = lambda x, s, w, top=4000: room(x, s, w, top)[:len(x)]
    big = {  # the build-up of a big song and two of its stages (js/bigstage.js): a hit, the snap on top of it, a sticker that pops in, and the shadow that stands somewhere else
        "hit": wet(push(mix(.7, ("soft", .9, 0, .6), ("slam", .5, 0, .7), ("gate", .35, 0, .9), (hiss(.05, 5000, -5), .6, 0, 1), (drop(150, 50, .6), 1.1, 0, 1)), 2.2), .8, .22),
        "snap": wet(mix(.3, ("wood", .8, 0, 1.5), ("wood1", .6, .004, 1.8), ("tin", .25, 0, 1.6), (hiss(.09, 9000, -5), .9, 0, 1)), .5, .2, 8000),
        "down": wet(mix(1.15, (low(rand.normal(size=len(T(1.1))), 420) * np.sin(np.pi * T(1.1) / 1.1) ** 2, 1.3, 0, 1), (np.sin(2 * np.pi * (96 * T(1.1) - 27 * T(1.1) ** 2)) * np.sin(np.pi * T(1.1) / 1.1), .5, 0, 1), ("gate", .3, 0, .5)), 1.2, .4, 900),
        "pop": wet(mix(.16, (np.sin(2 * np.pi * (380 * T(.09) + 5200 * T(.09) ** 2)) * np.exp(-T(.09) / .022), 1, 0, 1), ("rip", .3, 0, 2), ("soft", .3, 0, 2.2)), .25, .1, 9000),
        "cut": wet(push(mix(1.1, (drop(74, 31, 1, .1), 1.2, .05, 1), ("plank", .35, .05, .42), ("gate", .5, .05, .42), (hiss(.05, 3000, 3), .5, 0, 1), ("stone", .2, .12, .5)), 1.8), 1.3, .45, 1800)}
    swell = lambda s: np.sin(np.pi * np.clip(T(s) / s, 0, 1) ** .5) ** 1.4
    ours = {  # the stages that come from your ratings (js/ourstage.js): a 10 that comes on, the one that breaks, all the lights that become one, and everybody arriving
        "ten": wet(push(mix(.8, ("gate", .8, 0, 1.05), ("plate", .5, 0, 1.2), ("slam", .6, 0, .95), (hiss(.07, 8000, -5), .7, 0, 1), (drop(180, 60, .6), 1.1, 0, 1)), 2.4), .9, .24, 7000),
        "crack": wet(push(mix(1.9, ("glass0", .9, 0, .8), ("glass2", .8, .015, 1.05), ("glass3", .6, .09, 1.3), ("stone", .5, .01, .7), ("slam3", .9, 0, .75), ("thunder", .4, 0, 1.3), (drop(160, 30, 1.3), 1.1, 0, 1)), 2.1), 1.2, .24, 8000),
        "fuse": wet(push(mix(2.2, ("boom2", .9, 0, .75), ("slam", .8, 0, .7), ("gong", .5, 0, .9), ("gust", .5, .05, .8), (low(rand.normal(size=len(T(1.8))), 5200) * np.exp(-T(1.8) * 2.6), .32, 0, 1), (drop(200, 32, 1.8), 1.2, 0, 1)), 2.2), 1.6, .32, 6500),
        "fill": wet(push(mix(2.6, ("boom2", .9, 0, .7), ("slam2", .7, 0, .7), (drop(130, 32, 1.6), 1.1, 0, 1), (low(rand.normal(size=len(T(2.5))), 2600) * swell(2.5), .55, .02, 1), ((low(rand.normal(size=len(T(2.5))), 1250) - low(rand.normal(size=len(T(2.5))), 500)) * swell(2.5) * (1 + .25 * np.sin(2 * np.pi * 7 * T(2.5))), .5, .05, 1)), 1.9), 1.8, .34, 5000),
        "lift": wet(mix(1.5, (hiss(.3, 3000, 2), .35, 0, 1), ("rip", .3, .02, .8), *[(np.sin(2 * np.pi * f * T(1.3)) * np.exp(-T(1.3) * 3.4) * np.minimum(1, T(1.3) / .012) + .3 * np.sin(4 * np.pi * f * T(1.3)) * np.exp(-T(1.3) * 6) * np.minimum(1, T(1.3) / .006), .3, .16 + i * .11, 1) for i, f in enumerate((293.66, 440, 587.33))]), 1.3, .34, 4500)}
    return {"b-" + k: x for k, x in big.items()} | {"n-" + k: x for k, x in ours.items()} | {"t-" + k: x for k, x in {
        "split": wet(push(mix(1, ("gate", .8, 0, .7), ("thunder", .55, 0, 1.5), ("slam2", .8, 0, .8), ("stone", .3, .05, .9), (drop(150, 40, .8), 1, 0, 1)), 2.4), .9, .2),
        "shove": wet(push(mix(.5, ("soft", .9, 0, .75), ("air", .5, 0, 1.5), ("stone", .3, .02, 1.3), (hiss(.3, 1400, -5), .8, 0, 1), (drop(120, 48, .36), .9, 0, 1)), 2), .5, .14),
        "once": wet(push(mix(.55, ("wood", 1, 0, .8), ("soft", .5, 0, .9), (drop(140, 60, .3), .6, 0, 1)), 1.8), .7, .24),
        "twice": wet(push(mix(.8, ("wood", 1, 0, .66), ("wood1", .8, .008, .7), ("slam", .5, 0, 1), (drop(160, 46, .55), .9, 0, 1)), 2.3), .9, .28),
        "smash": wet(mix(.75, ("glass2", .9, 0, 1.1), ("glass3", .7, .02, 1.25), ("glass0", .5, .09, 1.2), ("punch", .7, 0, 1.1), (drop(150, 70, .2), .4, 0, 1)), .6, .18, 8000),
        "break": wet(push(mix(1.2, ("gate", .7, 0, .55), ("slam3", .8, 0, .75), ("glass3", .35, .02, .8), ("thunder", .6, 0, 1.2), ("stone", .5, .06, .8), (hiss(.12, 6000, -5), .8, 0, 1), (drop(190, 36, 1, .07), 1.1, 0, 1)), 2.6), 1, .24),
        "heart": wet(mix(.5, (drop(92, 50, .24, .03), 1, 0, 1), (drop(80, 44, .26, .03), .8, .15, 1), ("soft", .16, 0, .5), ("soft", .12, .15, .46)), .5, .15, 900),
        "all": wet(push(mix(2.6, *[(("chips", "chips2", "lay")[n % 3], .16 + .05 * n, .018 + .036 * n, .8 + .09 * (n * 7 % 5)) for n in range(13)], (hiss(.52, 2600, 2.6), .9, 0, 1), (np.sin(2 * np.pi * (34 * T(.52) + 40 * T(.52) ** 2)) * (T(.52) / .52) ** 2, .8, 0, 1),
            ("wood", 1.2, .52, .42), ("wood1", 1, .525, .5), ("slam3", 1.4, .52, .55), ("slam2", 1, .52, .6), ("plate", .7, .52, .42), ("boom2", .9, .52, .5), ("thunder", .8, .53, .9), ("stone", .7, .58, .7), ("glass1", .4, .56, .6), (hiss(.22, 8000, -5), 1.9, .52, 1), (drop(230, 29, 1.9, .1), 2.2, .52, 1),
            *[(("lay", "chips", "chips2")[n % 3], .3 - .03 * n, .85 + .13 * n + .02 * (n % 2), 1 + .07 * (n % 4)) for n in range(8)]), 2.6), 1.6, .26),
        "hammer": wet(push(mix(.6, ("wood1", 1, 0, .78), ("plank", .8, 0, .75), ("soft", .5, 0, .8), (drop(170, 62, .28), .6, 0, 1)), 1.9), .8, .22),
        "hold": wet(mix(.62, ("gust", .5, 0, .8), (hiss(.5, 700, 2.4), 1, 0, 1), (np.sin(2 * np.pi * 52 * T(.5)) * (T(.5) / .5) ** 2, .7, 0, 1)), .5, .2)[:int(.5 * SR)],
        "slam": wet(push(mix(1.7, ("wood", 1, 0, .5), ("wood1", .8, .006, .55), ("slam3", .8, 0, .7), ("plate", .4, 0, .5), ("boom2", .5, 0, .6), ("stone", .25, .1, .8), (hiss(.16, 7000, -5), 1, 0, 1), (drop(200, 34, 1.4, .08), 1.2, 0, 1)), 2.8), 1.4, .28),
        "crack": wet(mix(1.15, ("glass1", .5, 0, .7), ("plank", 1, 0, 1.25), ("tin", .5, .03, .8), ("plank", .7, .17, .95), ("stone", .8, .19, 1.1), ("tin", .55, .5, .62), ("wood", .6, .56, .7), ("stone", .4, .6, 1.4)), .6, .16, 7000),
        "snatch": wet(mix(.5, (hiss(.1, 6000, 3), .9, 0, 1), ("rip", 1, .05, 1.35), ("cut", .5, .07, 1.5), ("gust", .8, .06, 1.9), ("punch", .55, .15, 1.2)), .5, .14, 9000),
        "flood": wet(push(mix(1.1, ("air", .9, 0, .75), (hiss(.4, 1500, 1.4), .8, 0, 1), ("slam", .7, .36, .75), ("gong", .22, .36, 1.2), (drop(130, 42, .7), 1, .36, 1)), 1.7), 1, .26)}.items()}


def loud(x):  # how loud it sounds: the strongest 50 ms, with deep notes counting less
    w = int(.05 * SR); F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); y = np.fft.irfft(F * f ** 2 / (f ** 2 + 180 ** 2), len(x)); e = np.convolve(y ** 2, np.ones(w) / w, "same" if len(y) > w else "full"); return np.sqrt(e.max())


def main(folder):
    all_ = {k: fade(low(trim(load(folder, n), s), top)) for k, (n, s, top) in CLIPS.items()} | {k: fade(x, .003, .12) for k, x in made().items()} | {k: fade(x, .001, min(.25, len(x) / SR * .3)) for k, x in fight(folder).items()} | {k: fade(x, .001, .03) for k, x in pen().items()} | {k: fade(x, .001, min(.2, len(x) / SR * .3)) for k, x in table(folder).items()}
    gap, out, at, t = np.zeros(int(.09 * SR)), [], {}, .09; out.append(gap)
    for k, x in all_.items():
        x = x * .16 / loud(x); x *= min(1, .85 / np.abs(x).max()); out += [x, gap]; at[k] = [round(t, 3), round(len(x) / SR, 3)]; t += (len(x) + len(gap)) / SR
    dest = ROOT / "audio/sounds.mp3"; dest.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", str(dest)], input=np.concatenate(out).astype(np.float32).tobytes(), check=True)
    js = ROOT / "js/sound.js"; s = js.read_text("utf-8"); js.write_text(re.sub(r"const AT=\{.*?\};", lambda _: "const AT=" + json.dumps(at, separators=(",", ":")) + ";", s, count=1), "utf-8", newline="\n")
    print(f"{len(at)} sounds, {t:.1f} seconds, {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(pathlib.Path(sys.argv[1]))
