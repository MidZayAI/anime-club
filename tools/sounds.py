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


def loud(x):  # how loud it sounds: the strongest 50 ms, with deep notes counting less
    w = int(.05 * SR); F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); y = np.fft.irfft(F * f ** 2 / (f ** 2 + 180 ** 2), len(x)); e = np.convolve(y ** 2, np.ones(w) / w, "same" if len(y) > w else "full"); return np.sqrt(e.max())


def main(folder):
    all_ = {k: fade(low(trim(load(folder, n), s), top)) for k, (n, s, top) in CLIPS.items()} | {k: fade(x, .003, .12) for k, x in made().items()}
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
