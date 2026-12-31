"""Builds the soundtracks of the reveal entrances (js/reveals.js), one file per film, in audio/reveal-*.mp3:  python -X utf8 tools/filmscore.py <folder>

<folder> is the one for tools/sounds.py. Its folder "real" has recordings from BigSoundBank.com, and "inst" has instruments from the Versilian libraries VCSL and VSCO 2 CE (all public domain, CC0). Every sound sits on what happens on screen, so when a time changes there, change it here too.
Nothing here has a melody after the drop: that's where the song plays."""
import pathlib, subprocess, sys
import numpy as np
import sounds as S
import tempo
SR, LONG = S.SR, 18.4
rand = np.random.default_rng(3); T = S.T


class Film:
    def __init__(f, folder, long=LONG):
        global FROM; FROM = folder; f.y = np.zeros((int(long * SR), 2)); f.wet = np.zeros_like(f.y); f.folder = folder; f.raw = {}
    def get(f, n):
        if n not in f.raw: x = S.trim(whole("gong_fff") if n == "sig-gong" else S.load(f.folder, n), 4); f.raw[n] = x / np.abs(x).max()
        return f.raw[n]
    def put(f, x, at, v=1, rate=1, pan=0, wet=0, top=None):  # x: a recording's name or a sound. pan: -1 to 1, or one for every sample
        x = f.get(x) if isinstance(x, str) else x
        if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        at = when(at, len(x) / SR)
        if top: x = S.low(x, top)
        x = S.fade(x, .001, min(.05, len(x) / SR * .3)) * v; a = int(at * SR); n = min(len(x), len(f.y) - a); p = ((pan[:n] if len(pan) >= n else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(pan)), pan)) if np.ndim(pan) else pan); l, r = np.sqrt((1 - p) / 2), np.sqrt((1 + p) / 2); z = np.stack([x[:n] * l, x[:n] * r], 1) * 1.414; f.y[a:a + n] += z; f.wet[a:a + n] += z * wet
    def hush(f, a, b):  # nothing at all, not even the room
        f.cuts = getattr(f, "cuts", []) + [(a, b)]
    def done(f, name, secs, top, before, after, hit=8):
        out = f.y.copy()
        for c in (0, 1): t = T(secs); ir = S.low(np.random.default_rng(5 + c).normal(size=len(t)), top) * np.exp(-t * 5 / secs); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); n = len(f.y) + len(ir); out[:, c] += np.fft.irfft(np.fft.rfft(f.wet[:, c], n) * np.fft.rfft(ir, n), n)[:len(f.y)]
        for a, b in getattr(f, "cuts", []): i, j, k = int(a * SR), int(b * SR), int(.03 * SR); out[i:i + k] *= np.linspace(1, 0, k)[:, None]; out[i + k:j] = 0
        h = int(hit * SR)
        for part, peak in ((out[:h], before), (out[h:], after)) if h else ((out, before),): m = np.abs(part).max(); part[:] = np.tanh(part / m * 1.5) / np.tanh(1.5) * peak
        k = int(.8 * SR); out[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; dest = S.ROOT / f"audio/reveal-{name}{'-' + tune[0] if tune else ''}.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "112k", "-map_metadata", "-1", str(dest)], input=out.astype(np.float32).tobytes(), check=True); print(dest.name, dest.stat().st_size // 1024, "KB")


# A show's other loved songs: the same soundtrack, on their beat (TUNES in js/reveals.js)
TUNES = {"naruto": {"silhouette": .3276, "haruka-kanata": .342}, "bebop": {"ask-dna": .3225}, "doll": {"koi-no-yukue": .428, "ao-to-kirameki": .3464}, "kagu": {"daddy": .4344}, "bocchi": {"karakara": .3154}, "mob": {"mob-99": .3152}, "titan": {"guren-no-yumiya": .3316, "boku-no-sensou": .4168}, "mai": {"kimi-no-sei": .6896}, "chain": {"iris-out": .444}}
tune = None
moves = []  # for a takeover: where its hits are in the code, and where they are on the beat of the song after it (tempo.py)
def beat(b): return tune[1] if tune else b
def when(t, long=9):  # when something in a takeover really comes. What hits, or ends in a hit, stays with it
    for h, x in moves:
        if abs(t - h) < .04 or abs(t + long - h) < .04: return max(0, t + x - h)
    return float(np.interp(t, *zip((0, 0), *moves))) if moves and 0 < t < moves[-1][0] else t


FROM = None; REAL = {}
def whole(n):
    if n not in REAL: REAL[n] = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(next(q for d in ("real", "inst") for q in (FROM / d).glob(n + ".*"))), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
    return REAL[n]
def real(n, a=0, s=2., rate=1, out=.06):  # a piece of a recording: from a, s seconds of it once it's played, as loud as it gets
    x = whole(n)[int(a * SR):][:int(s * rate * SR) + 2]; x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)[:int(s * SR)]; x = x - x.mean(); return S.fade(x / np.abs(x).max(), .002, min(out, len(x) / SR * .5))
def warp(n, a, b, s, rate):  # goes round and round between a and b, as fast as rate says for every moment. For motors
    x = whole(n)[int(a * SR):int(b * SR)].copy(); k = int(.12 * SR); q = np.linspace(0, np.pi / 2, k); x[-k:] = x[-k:] * np.cos(q) + whole(n)[int(a * SR) - k:int(a * SR)] * np.sin(q); y = np.interp(np.cumsum(rate(T(s)) * np.ones(len(T(s)))) % (len(x) - 1), np.arange(len(x)), x); return y / np.abs(y).max()
def bed(n, a, s, rate=1):  # rain, wind, voices: evenly loud
    x = real(n, a, s, rate); return np.tanh(x / np.sqrt((x ** 2).mean()) * .55)


# Real instruments: for each, its recordings and how many octaves the names are too low
KEYS = {"bass": ("BKCtbss_SusVib_%s_v3_rr1", 1, "F#0 G0 A#0 C1 D1 E1 F#1 G#1 A1 C#2 E2 G#2 B2"), "cello": ("susvib_%s_v3_1", 1, "C1 E1 G1 B1 D2 F2 A2 C3 E3 G3 B3 D4 F4"), "violins": ("VlnEns_susVib_%s_v2", 1, "G2 B2 D3 F#3 A3 C4 E4 G4 B4 D5"), "violin": ("LLVln_ArcoVib_%s_f", 0, "G3 A3 C4 E4 G4 A4 C5 E5 G5 A5 C6 E6"),
        "trombone": ("Trombone_Sustain_%s_v5_1", 1, "F1 A1 C2 D2 F2 A2 C3 D3 F3"), "tuba": ("Tuba3_sus_%s_v3_rr1_Mid", 1, "A#0 D#1 F1 A#1 D2 F2 A#2"), "piano": ("JHPiano_Sus_Close_%s_vl3_rr1", 0, "C2 F#2 C3 F#3 C4 F#4 C5 F#5 C6 F#6"), "pizz": ("BKCtbss_Pizz_%s_v1_rr1", 1, "D1 E1 A1"),
        "glock": ("glock_medium_%s_01", 1, "G4 C5 G5 C6 G6 C7"), "chime": ("sus_%s_r01_main", 1, "C3 D3 E3 F#3 G#3 A#3 C4 D4 E4 F#4 G#4 A4 C5 D5 E5 F#5 G#5 A#5 C6")}
def hz(n): return 440 * 2 ** ((dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[n[0]] + ("#" in n) + 12 * (int(n[-1]) + 1) - 69) / 12)
CUT = {}
def start(n):  # a recording from right before it can be heard
    if n not in CUT: x = whole(n)[:15 * SR]; k = np.abs(x); CUT[n] = x[max(0, int(np.argmax(k > k.max() * .1)) - 60):]
    return CUT[n]
def note(kind, f0, s, skip=0, wobble=0):  # the nearest recording, moved to exactly this note. As long as it lasts, then silence
    name, up, all_ = KEYS[kind]; k = min(all_.split(), key=lambda n: abs(np.log2(hz(n) * 2 ** up / f0))); x = start(name % k)[int(skip * SR):]; t = T(s); y = np.interp(np.cumsum(f0 / (hz(k) * 2 ** up) * (1 + wobble * np.sin(2 * np.pi * 5.6 * t))), np.arange(len(x)), x, right=0); return y - y.mean()
def hit(names, s, rate=1): hit.n += 1; n = names[hit.n % len(names)]; x = start(n); y = np.interp(np.arange(int(s * SR)) * rate, np.arange(len(x)), x, right=0); return S.fade(y / np.abs(y).max(), .0005, min(.3, s / 3))
hit.n = 0
HUGE, BIG, SMALL = ("bdrum_fff_1", "bassdrum_hit_ff", "bdrum_fff_2", "bdrum3_fff_1"), ("EthnicLargeMallet_hit_ff_1", "EthnicLargeMallet_hit_ff_2", "bassdrum_hit_f"), ("EthnicLargeSticks_hit_f_1", "EthnicLargeSticks_hit_fff_1", "EthnicLargeSticks_hit_f_2")
PEAK = {"piano": 3, "pluck": 1.2, "glock": 2.4, "chime": 1.4, "cymbal": 4.4, "taiko": 1.4}
def loud(x, rms): return x / np.sqrt((x ** 2).mean()) * rms


def drop(hi, lo, s, fall=.08):  # an impact: the floor drops away, and on top of it a real drum, bigger when it's longer
    t = T(s); x = np.sin(2 * np.pi * (lo * t + (hi - lo) * fall * (1 - np.exp(-t / fall)))) * np.exp(-t / (s / 4)) * np.minimum(1, t / .002); return x if hi < 100 else x * .85 + hit(HUGE if s >= 1.2 else BIG if s >= .6 else SMALL, s) * .62
def noise(s, top): return S.low(rand.normal(size=int(s * SR)), top)
def sweep(s, lo, hi, env):  # noise through a band that moves from lo to hi
    n = rand.normal(size=int(s * SR)); t = np.linspace(0, 1, len(n)); f = 2 * np.pi * lo * (hi / lo) ** t / SR; y = np.zeros(len(n)); a = b = 0.
    for i in range(len(n)): h = n[i] - a - .5 * b; b += f[i] * h; a += f[i] * b; y[i] = b
    y = y / np.abs(y).max() * env(t); e = env(np.array([0., 1.]))
    if e[0] < .01 and e[1] > .99: n, top = ("susCymb1_cresc_2s", 1.53) if s < 1.5 else ("susCymb1_cresc_4s", 3.73); x = whole(n)[:int(top * SR)][-len(y):]; y[-len(x):] += x / np.abs(x).max() * np.minimum(1, T(len(x) / SR + .01)[:len(x)] / (s * .4)) * .5  # it only gets louder: a cymbal swells with it
    return y
def brass(f0, s, bright=1400):  # the big low horns of a trailer: two trombones and a tuba that open up and close again
    t = T(s); x = loud(sum(loud(note(k, f, s), 1) * v for k, f, v in (("trombone", f0 * 2 if f0 < 60 else f0, 1), ("trombone", (f0 * 2 if f0 < 60 else f0) * 1.007, .7), ("tuba", f0, 1), ("bass", f0 if f0 > 40 else f0 * 2, .6))), 1); k = np.minimum(1, t / .12) * np.exp(-t / (s / 4)); return np.tanh((S.low(x, 420) * (1 - k) + S.low(x, bright * 2.2) * k) * .9 + np.sin(2 * np.pi * f0 * t) * .5) * np.minimum(1, t / .03) * np.exp(-t / (s / 3)) * .65
def string(f0, s, vib=.006, top=3200, solo=False):  # a bowed note: a whole section, or one violin
    t = T(s); x = note("violin" if solo else "bass" if f0 < 90 else "cello" if f0 < 260 else "violins", f0, s, .2, max(0, vib - .006) * .6); return S.low(loud(x, .8), top * 1.4) * np.minimum(1, t / (s * .45)) * np.minimum(1, (s - t) / (s * .25))
def piano(f0, s): x = note("piano", f0, s); return S.fade(x / np.abs(x).max() * PEAK["piano"], .0005, min(.4, s / 3))
def crowd(s, rise=.35):  # an arena: real people shouting and clapping, many times over, each a little higher or lower
    y = np.zeros(int(s * SR)); t = T(s)
    for n, a, rate, at, v in (("teens1", 0, .8, 0, 1), ("teens2", 0, .74, .04, 1), ("teens1", .3, .9, .1, .8), ("teens2", 1.1, .84, .2, .8), ("teens2", .5, .68, .3, .7), ("applause", 6, .92, 0, .55), ("applause", 13, .8, .1, .5)):
        x = bed(n, a, min(s - at, 3.4 / rate if n != "applause" else 9), rate) * v; k = int(at * SR); x = S.fade(x, .03 + rise * .5, .9); y[k:k + len(x)] += x[:len(y) - k]
    y *= np.clip(t / rise, 0, 1) ** .7 * np.exp(-np.maximum(0, t - s * .3) / (s * .4)); return y / np.abs(y).max()


def jujutsu(d):
    f = Film(d); B = beat(.6486)
    f.put(sweep(.7, 4000, 90, lambda t: t ** 2.2)[::1], 0, .5, wet=.3)  # the sound gets sucked away
    t = T(7.5); p = t * 1.5 + t * t * .13; near = .35 + .65 * (t / 7.5) ** 2; env = np.minimum(1, t / 1.2) * near
    for f0, k, c in ((98, 0, 1), (103.8, np.pi, 1.006)): f.put(S.low(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f0 * c * (1 + .5 * (t / 7.5) ** 3)) / SR)), 420) * env * (.7 + .3 * np.sin(p + k)), 0, .3, pan=np.cos(p + k) * .9, wet=.3)
    f.put(np.sin(2 * np.pi * 41 * t) * env, 0, .45)
    for i in range(9): f.put("sig-radio", .6 + i * .31, .07, 1.5 + rand.random(), rand.choice([-.8, .8]), .4)
    f.put(brass(49, 1.6, 700), 3, .7, wet=.4); f.put("fgt-air", 3, .3, .6, wet=.5)
    f.put(drop(120, 34, 1.2), 4.35, .8, wet=.2); f.put(sweep(.9, 200, 900, lambda t: np.sin(np.pi * t) ** 2), 4.5, .5, wet=.6); f.put(brass(46.2, 1.5, 500), 4.6, .75, wet=.5); f.put("fgt-thunder", 4.6, .35, .7, wet=.4)
    f.put("fgt-slam3", 5.38, .3, .6, wet=.4)
    f.put(brass(36.7, 1.7, 1500), 5.9, 1.1, wet=.5); f.put(drop(150, 30, 1.6), 5.9, .9); f.put("sig-gust", 5.9, .3, .6, wet=.4); f.put(sweep(1.6, 150, 6500, lambda t: t ** 3), 5.9, .75, wet=.2)
    tt = T(1.6); f.put(S.low(sum(((v * 65 * tt * (1 + .7 * tt ** 2)) % 1 - .5) for v in (1, 1.01, 1.5, 2.02)), 2600) * (tt / 1.6) ** 2.4, 5.9, .35); f.hush(7.5, 8)
    f.put(np.tanh(drop(260, 27, 3.4, .16) * 2.2), 8, 1.1); f.put("sig-blast", 8, 1, .55, wet=.6); f.put("fgt-boom2", 8.01, .7, .5, -.3, .5); f.put("fgt-thunder", 8.06, .7, .8, .3, .6); f.put("fgt-slam", 8, .8, .5, wet=.4); f.put("sig-beam", 8.02, .4, .5, wet=.4)
    for i in range(7): f.put("fgt-stone", 8.25 + i * .23, .12, .7 + rand.random() * .6, rand.uniform(-.9, .9), .5)
    f.put(crowd(4.6), 8.12, .42, wet=.5); f.put("sig-gust", 8 + B * 4 - .1, .35, .8, wet=.4); f.put(drop(140, 36, .9), 8 + B * 4, .5)
    f.put(sweep(.45, 300, 4000, lambda t: t ** 3), 8 + B * 8 - .45, .4); f.put("fgt-slam", 8 + B * 8, .8, .62, wet=.5); f.put("impactPlate_heavy_002", 8 + B * 8, .35, .5, wet=.6); f.put(np.tanh(2 * drop(210, 31, 1.8)), 8 + B * 8, .8); f.put(crowd(2.6, .2), 8 + B * 8 + .05, .25, wet=.5)
    f.put("fgt-air", 13.9, .3, 1.1, -.4, .3); f.put("fgt-slam2", 14.12, .32, .9, wet=.3); f.done("jujutsu", 2.2, 3800, .8, .62)


def death(d):
    f = Film(d); B = beat(.6316); t = T(7.5); f.put(noise(7.5, 160) * np.minimum(1, t / 2), 0, .25)
    for i, a in enumerate([*np.arange(.4, 6.7, .5), *(6.9 + .6 * (1 - (1 - np.linspace(0, .97, 7)) ** .8))]): f.put(real("clock", .98 if i % 2 else .17, .34), a, .8 + (.3 if a > 5 else 0), 1.1, .25 if i % 2 else -.25, .35)  # a clock
    tt = T(4.6)
    for n, a in ((110, 0), (130.8, .4), (164.8, .9), (155.6, 2.6)): f.put(string(n, 6.9 - a, .004, 900), .5 + a, .06, pan=rand.uniform(-.6, .6), wet=.9)  # far away, a choir of strings that doesn't resolve
    f.put(sweep(.8, 1800, 200, lambda t: np.sin(np.pi * t) ** 1.5), 4.95, .3, wet=.3); f.put("impactSoft_heavy_000", 5.75, .9, .7, wet=.4); f.put(drop(110, 40, .7), 5.75, .8); f.put(string(466.2, 1, .012, 4000), 5.75, .14, pan=.4, wet=.6); f.put(string(440, 1, .012, 4000), 5.75, .14, pan=-.4, wet=.6)
    f.put("sig-gong", 6.85, .7, .5, wet=.7); f.put(brass(55, .8, 600), 6.85, .5, wet=.4); f.put(sweep(.8, 250, 3800, lambda t: t ** 2.5), 6.7, .4, wet=.2); f.hush(7.5, 8)
    f.put(np.tanh(2 * drop(200, 32, 2)), 8, .8); f.put("fgt-slam3", 8, .7, .7, wet=.4)  # the page tears, across the room
    n = int(.8 * SR); tear = noise(.8, 9000) * (np.repeat(rand.random(80), n // 80 + 1)[:n] ** 1.6) * np.exp(-np.arange(n) / SR / .32); f.put(tear / np.abs(tear).max(), 8, 1, pan=np.linspace(-.7, .7, n), wet=.25)
    for i in range(6): f.put(f"sig-paper{i % 3}", 8.02 + i * .1, .4, .6 + i * .08, -.7 + i * .28, .25)
    f.put(brass(36.7, 3, 900), 8.35, .55, wet=.5); f.put("sig-gong", 8.35, .4, .4, wet=.7)
    for i in range(4): a = 8 + B * (4 + i); f.put("fgt-slam", a, .55, 1.15 - i * .07, -.4 + i * .27, .3); f.put(drop(180, 45, .4), a, .6); f.put("sig-cut", a, .22, .8 + i * .1, .4 - i * .27, .3)
    f.put(sweep(.4, 300, 4500, lambda t: t ** 3), 8 + B * 8 - .4, .4); f.put("fgt-slam2", 8 + B * 8, .8, .55, wet=.5); f.put("sig-gate", 8 + B * 8, .5, .6, wet=.6); f.put(np.tanh(2 * drop(190, 29, 2)), 8 + B * 8, .8)
    f.put("fgt-air", 13.9, .3, 1.1, -.4, .3); f.put("fgt-slam", 14.05, .4, .8, wet=.3); f.done("death", 2.6, 3000, .75, .6)


def april(d):
    f = Film(d); t = T(3.6); f.put(noise(3.6, 420) * np.minimum(1, t / 1.5) * np.minimum(1, (3.6 - t) / .6), 0, .12)
    for i in range(4): a = .35 + .75 * i; f.put(real("metronome", (.53, 1.03, 1.53, 2)[i], .3), a, 1, wet=.35); f.put(bell(1046 if i % 2 else 1318, 1.2), a + .05, .06, pan=.5 if i % 2 else -.5, wet=1.2)  # a metronome, over water
    f.put(piano(440, 3), 3.6, .8, wet=.75); f.put(piano(220, 3), 3.6, .18, wet=.6)  # one key
    for n, a, v, p in ((440, 4.6, .2, .1), (659.3, 4.95, .13, .4), (293.7, 4.7, .13, -.5), (369.9, 5.1, .12, -.2)): f.put(string(n, 7.1 - a, .006, 3400, n > 400), a, v, pan=p, wet=.8)
    b = sweep(1.15, 700, 2600, lambda t: np.sin(np.pi * t ** .8) ** 1.4); f.put(b, 6.32, .3, wet=.12)  # she breathes in
    f.hush(7.5, 8); s = T(3.2); f.put(sweep(1.8, 300, 5200, lambda t: np.exp(-((t - .22) / .22) ** 2)), 8, .5, wet=.5); f.put(np.sin(2 * np.pi * 55 * s) * np.exp(-s / .9) * np.minimum(1, s / .05), 8, .45)
    for i in range(46): f.put(bell(1500 * 2 ** (rand.random() * 1.7), .9), 8.02 + 2.3 * (i / 46) ** 1.3, .09 * (1 - i / 60), pan=rand.uniform(-.9, .9), wet=.7)  # light on water
    f.put(sweep(1.1, 400, 2800, lambda t: np.sin(np.pi * t) ** 2), 10.9, .3, wet=.5); f.put(sweep(1.2, 300, 2600, lambda t: np.sin(np.pi * t) ** 2), 12.3, .35, wet=.5)
    for i in range(18): f.put(bell(1800 * 2 ** (rand.random() * 1.3), .9), 12.6 + i * .055, .07, pan=rand.uniform(-.8, .8), wet=.7)
    f.put(sweep(.8, 300, 2200, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("april", 3, 5200, .6, .34)



def pluck(f0, s=.6):  # a double bass. Higher than one can go: a string that snaps
    if f0 < 170: x = note("pizz", f0, s); return S.fade(x / np.abs(x).max() * PEAK["pluck"], .0005, s / 4)
    t = T(s); return sum(np.sin(2 * np.pi * f0 * k * t) * np.exp(-t * (3 + 2.4 * k)) / k for k in range(1, 7)) * np.minimum(1, t / .004) + noise(s, 700) * np.exp(-t / .01) * .5
def bell(f0, s): k = "glock" if f0 > 1500 else "chime"; x = note(k, f0, s); return S.fade(x / np.abs(x).max() * PEAK[k], .0005, s / 3) * np.exp(-T(s) / .8)
def cymbal(s, dark=9000): return S.low(hit(("susCymb1_hit_f1",) if s < .8 else ("cymbal_crash1_ff2", "cymbal_crash1_ff3"), s), dark * 1.6) * np.exp(-T(s) / (s / 2.5)) * PEAK["cymbal"]
def taiko(v=1.): return hit(BIG[:2], 1.1, .62 + .38 * v) * PEAK["taiko"] + drop(95 * v, 58 * v, 1.1, .05) * .5
def burning(s, env): n = noise(s, 1500) - noise(s, 90); t = T(s); return (n / np.abs(n).max() * (.5 + .2 * np.sin(t * 23) * np.sin(t * 9.1)) + bed("fire", .2, s) * .5) * env(np.linspace(0, 1, len(n)))
def roar(s): t = T(s); f = 58 + 24 * np.sin(np.pi * np.minimum(1, t / s * 1.2)); ph = 2 * np.pi * np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 31 * t))) / SR; x = np.tanh(3.2 * sum(np.sin(ph * k + k) / k ** .7 for k in range(1, 14)) * (1 + .6 * np.sin(2 * np.pi * 27 * t))); return S.low(x + noise(s, 2600) * .9, 1900) * np.sin(np.pi * np.minimum(1, t / s)) ** .6


def bebop(d):
    f = Film(d); B = beat(.428)
    for a, b in ((.55, .05), (1.15, .05), (1.72, 6.64)): f.put(real("lighter", b, .3), a, 1.3, pan=.3, wet=.25)  # a lighter that doesn't want to
    f.put(burning(1.35, lambda t: np.minimum(1, t * 9) * (1 - t) ** .3), 1.76, .35, pan=.25, wet=.2); f.put(sweep(1.5, 170, 2300, lambda t: np.sin(np.pi * t ** .8) ** 2), 2.9, .8, pan=np.linspace(-.9, .9, int(1.5 * SR)), wet=.4); f.put(brass(58.3, 1.1, 500), 3.1, .35, wet=.4)
    for i, n in enumerate((55, 65.4, 73.4, 77.8, 82.4, 98, 82.4, 73.4, 77.8)): a = 4.3 + i * .35; f.put(pluck(n), a, .7, wet=.12); f.put(cymbal(.5), a, .09, pan=.45, wet=.15); (i % 2) and f.put(noise(.06, 7000) * np.exp(-T(.06) / .012), a, .8, pan=-.4, wet=.45)  # bass, cymbal and fingers
    for i, a in enumerate((5.55, 6.15, 6.75)): f.put("fgt-slam3", a, .4, 1.1 + i * .12, (-.4, .4, 0)[i], .25); f.put(drop(210, 60, .4), a, .6)
    f.put("impactPlate_heavy_002", 7.2, .5, 2.1, wet=.3); f.put("impactPlate_heavy_002", 7.32, .6, 1.6, wet=.3); f.hush(7.5, 8)
    f.put(real("magnum", .03, 1.6), 8, .9, wet=.4); f.put(np.tanh(2.4 * drop(240, 40, 1.4)), 8, 1); f.put(cymbal(2.6), 8, .5, wet=.3); f.put(crowd(3, .25), 8.1, .2, wet=.4)
    for i in range(1, 4): a = 8 + B * 2 * i; f.put("sig-cut", a - .02, .3, .9 + i * .1, (-.5, .5, 0)[i - 1], .2); f.put("fgt-slam3", a, .5, 1.1, (.5, -.5, 0)[i - 1], .25); f.put(drop(190, 48, .4), a, .5)
    f.put("fgt-slam", 8 + B * 8, .8, .7, wet=.4); f.put(cymbal(2), 8 + B * 8, .4, wet=.3); f.put(np.tanh(2 * drop(200, 34, 1.6)), 8 + B * 8, .8); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .35, .9, wet=.3); f.done("bebop", 1.5, 5200, .72, .5)


def titan(d):
    f = Film(d); t = T(7.5); f.put(noise(7.5, 70) * (.15 + .85 * (t / 7.5) ** 2), 0, .9, wet=.2); f.put(np.sin(2 * np.pi * 33 * t) * (t / 7.5) ** 1.5, 0, .4)
    for i, a in enumerate((.5, 1.45, 2.3, 3.05, 3.75, 4.35)):  # every step is closer than the last
        v = .3 + i * .16; f.put(np.tanh(2 * drop(95, 27, 1.6, .06)), a, v, wet=.5); f.put("fgt-boom2", a, v * .3, .42, wet=.6); f.put(real("boom", .03, 1.6, .55), a, v * .7, wet=.5); f.put(real("tom", .03, 1.4, .6), a, v * .5, wet=.4)
        for j in range(5): f.put("fgt-stone", a + .12 + j * .07, .05 + i * .012, 1.5 + rand.random(), rand.uniform(-.9, .9), .4)
    for n in (73.4, 77.8, 110): f.put(string(n, 4.2, .005, 700), 1.2, .13, pan=rand.uniform(-.6, .6), wet=.8)
    f.put(brass(36.7, 1.4, 800), 4.72, .9, wet=.5); f.put(string(622, 1, .02, 3500), 4.75, .1, wet=.7); f.put("sig-blast", 5.75, .7, .6, wet=.5); f.put(real("thunder", 1.3, 3, .9), 5.75, 1, wet=.4); f.put(noise(.3, 9000) * np.exp(-T(.3) / .05), 5.75, .7, wet=.4)
    f.put(roar(1.75), 5.78, .5, wet=.45); f.put(brass(32.7, 1.75, 1700), 5.8, 1, wet=.4); f.put(sweep(1.7, 110, 5200, lambda t: t ** 3), 5.8, .7, wet=.2); f.hush(7.5, 8)
    f.put(np.tanh(2.4 * drop(230, 25, 3.4, .16)), 8, 1.1); f.put("sig-blast", 8, 1, .45, wet=.5); f.put("fgt-boom2", 8.02, .8, .5, wet=.5); f.put("fgt-slam", 8, .8, .45, wet=.4); f.put(roar(2.6), 8.1, .28, wet=.6)
    for i in range(16): f.put("fgt-stone", 8.1 + i * .12, .16 * (1 - i / 22), .5 + rand.random() * .7, rand.uniform(-.9, .9), .4)
    f.put(real("steam1", 0, 4, 1, 1.5), 8.2, .35, wet=.3); [f.put(real("stones", b, 1.2, .7), 8.1 + i * .3, .45 - .06 * i, pan=(-.6, .6)[i % 2], wet=.4) for i, b in enumerate((1.68, 3.08, 6.18, 8.2, 10.08))]; a = 8 + beat(.414) * 8; f.put("fgt-slam3", a, .5, .7, wet=.4); f.put(string(440, 2.6, .01, 2600), a, .06, pan=.4, wet=.8); f.put(string(466, 2.6, .01, 2600), a, .06, pan=-.4, wet=.8)
    f.hush(14.14, 14.4); f.put(np.tanh(2.6 * drop(230, 26, 2.8, .14)), 14.4, 1.1); f.put("fgt-slam", 14.4, .9, .5); f.put("sig-blast", 14.4, .8, .5); f.put(crowd(3.4, .2), 14.5, .35, wet=.4); f.done("titan", 2.6, 3000, .85, .62)


def slayer(d):
    f = Film(d); w = lambda t: np.sin(np.pi * t) ** 1.2; f.put(bed("grass", 4, 4.4) * w(np.linspace(0, 1, int(4.4 * SR))), 0, .2, wet=.4); f.put(sweep(1.5, 900, 420, lambda t: np.sin(np.pi * t ** .6) ** 1.5), 1.1, .5, wet=.15)  # wind, and one breath
    for a, n in ((.3, 1174.7), (1.7, 1568), (3.0, 1174.7), (3.7, 880)): f.put(real("chime5" if n < 1200 else "chimeb", .08, 1.4, .9), a, .24, pan=rand.uniform(-.6, .6), wet=.9)  # a wind bell
    f.put(sweep(1.6, 300, 700, w), 3, .35, wet=.5); f.put(taiko(.8), 4.55, 1, wet=.5); f.put(taiko(.8), 4.75, .7, wet=.5); f.put(string(554, 1.1, .02, 3800), 4.6, .13, pan=-.3, wet=.7); f.put(string(587, 1.1, .02, 3800), 4.6, .13, pan=.3, wet=.7); f.put("fgt-slam3", 5.25, .25, .6, wet=.4)
    f.put(real("sword", .12, .75, .8), 5.66, .85, wet=.4)  # steel, leaving its sheath
    for k, n in enumerate((2093, 3322, 4699, 5920)): t = T(1.6); f.put(np.sin(2 * np.pi * n * t) * np.exp(-t * (1.6 + k)) * np.minimum(1, t / .05), 5.95, .07, pan=(-.4, .4)[k % 2], wet=.8)
    f.put(burning(1.15, lambda t: t ** 1.4), 6.4, 1.1, wet=.25); f.put(sweep(1.1, 200, 5200, lambda t: t ** 3), 6.4, .6)
    for i, a in enumerate((5.9, 6.3, 6.6, 6.85, 7.05, 7.2, 7.32, 7.42)): f.put(taiko(.9 + i * .03), a, .5 + i * .07, pan=(-.4, .4)[i % 2], wet=.3)
    f.hush(7.5, 8); f.put("sig-cut", 7.99, .7, .8, wet=.4); f.put(real("sword", .22, .6), 8, .6, wet=.4); f.put(sweep(.5, 7000, 1200, lambda t: (1 - t) ** 2), 8, .8, pan=np.linspace(-.8, .8, int(.5 * SR)), wet=.3); f.put(np.tanh(2.2 * drop(230, 30, 2.4, .13)), 8, 1); f.put(taiko(.7), 8.02, 1, wet=.5); f.put("sig-blast", 8.02, .7, .7, wet=.4)
    f.put(burning(6.4, lambda t: np.exp(-t * 2.2) + .12), 8.05, .9, wet=.2); f.put(crowd(4, .3), 8.15, .28, wet=.5); a, b = 8 + .444 * 6, 8 + .444 * 9
    f.put("fgt-slam", a, .7, .8, wet=.4); f.put(roar(1.2), a, .3, 1.6, wet=.4); f.put(taiko(.8), a, .9, wet=.4); f.put("fgt-slam2", b, .7, .55, wet=.4); f.put("sig-gong", b, .4, .7, wet=.5); f.put(np.tanh(2 * drop(200, 32, 1.8)), b, .8); f.put(burning(.9, w), 13.8, .5, wet=.3); f.put(taiko(.9), 14, .5, wet=.3); f.done("slayer", 2, 4200, .78, .56)


def naruto(d):
    f = Film(d); w = lambda t: np.sin(np.pi * t) ** 1.3; f.put(sweep(3.2, 260, 620, w), 0, .28, pan=np.linspace(.6, -.6, int(3.2 * SR)), wet=.6)
    for i in range(3): f.put(bell((784, 1174.7, 1568)[i], 2.4), 2.6 + i * .16, .14 - i * .03, pan=(0, -.5, .5)[i], wet=1.2)  # the feather touches the water
    f.put(taiko(.8), 3.2, 1, pan=.4, wet=.45); f.put(taiko(.66), 3.36, 1, pan=-.4, wet=.45); f.put(sweep(.5, 400, 3000, w), 3.15, .5, wet=.3); f.put(brass(49, 1.7, 500), 3.3, .5, wet=.5)
    for i in range(4): f.put(taiko(.7), 4 + i * .25, .25 + i * .06, wet=.4)
    for a, p, r in ((5, .4, 1), (5.5, -.4, .8)): f.put(taiko(r), a, 1, pan=p, wet=.4); f.put("fgt-slam3", a, .35, 1.1 * r, p, .4); f.put("sig-cut", a, .16, 1.2 * r, p, .4)
    for i in range(13): a = 6.3 + 1.12 * (1 - (1 - i / 13) ** 1.5); f.put(step(i), a, .5 + .04 * i, 1.1, (.7 if i % 2 else -.7) * (1 - i / 14), .2)  # two people, running
    n = int(1.2 * SR); t = T(1.2); c = noise(1.2, 9000) * (np.repeat(rand.random(90), n // 90 + 1)[:n] > .55); f.put(c / np.abs(c).max() * t, 6.3, .45, pan=np.linspace(-.8, 0, n), wet=.2); ph = 2 * np.pi * np.cumsum(150 + 260 * (t / 1.2) ** 2) / SR; f.put(S.low(np.sin(ph) * (1 + .7 * np.sin(2 * np.pi * 17 * t)) + noise(1.2, 1400) * .5, 2400) * t / 1.2, 6.3, .4, pan=np.linspace(.8, 0, n), wet=.2)
    f.put(sweep(1.2, 200, 6400, lambda t: t ** 3), 6.3, .7); f.put(brass(41.2, 1.2, 1300), 6.3, .7, wet=.4); f.hush(7.5, 8)
    f.put(sweep(2, 5200, 420, lambda t: np.exp(-t * 4)), 8, .9, wet=.4); f.put(np.tanh(2 * drop(210, 34, 2, .12)), 8, .9); f.put("sig-blast", 8, .45, .9, wet=.5); f.put(crowd(4.2, .3), 8.1, .34, wet=.5); f.put(cymbal(2.4), 8, .25, wet=.4)
    for i in range(4): f.put(real("pigeon", .05, 1.9, (1, .85, 1.1, .9)[i], .8), 8.15 + i * .55, .5 - .08 * i, pan=(-.6, .6, -.2, .4)[i], wet=.3)  # wings
    B = beat(.395); a, b = 8 + B * 8, 8 + B * 12; f.put("sig-cut", a, .4, .8, wet=.4); f.put(taiko(.7), a, .9, wet=.4); f.put(sweep(.4, 300, 4500, lambda t: t ** 3), b - .4, .4); f.put("fgt-slam", b, .8, .75, wet=.4); f.put(np.tanh(2 * drop(200, 34, 1.6)), b, .8); f.put(crowd(2.4, .2), b + .05, .22, wet=.5)
    f.put(sweep(1, 250, 1500, w), 13.8, .4, wet=.3); f.put(taiko(1), 14.02, .4, wet=.3); f.done("naruto", 2.4, 5000, .75, .52)



def glass(s, v=1.): return real(*((("glass", .04), ("mirror", .04), ("glass", .3))[rand.integers(3)]), min(s, .85), rand.uniform(.85, 1.5), out=.4) * v
def tick(v=1., top=6000): return noise(.05, top) * np.exp(-T(.05) / .007) * v
def slam(f, at, v=1.): f.put("fgt-slam", at, .75 * v, .75, wet=.4); f.put(np.tanh(2 * drop(200, 34, 1.6)), at, .8 * v); f.put(cymbal(2.2, 5000), at, .12 * v, wet=.4)  # the show's name


def girl(d):
    f = Film(d); B = beat(.4651); t = T(7.5); [f.put(bed("rain", b, 7.5) * np.minimum(1, t / 1.5) * (.6 + .4 * t / 7.5), 0, .2, pan=p) for b, p in ((8, -.7), (31, .7))]  # rain
    for i in range(26): f.put(bell(rand.uniform(900, 2100), .3), .3 + i * .27 + rand.random() * .12, .04 + .04 * rand.random(), pan=rand.uniform(-.9, .9), wet=.6)
    for a, n in ((.7, 293.7), (1.9, 233.1), (3.2, 220), (4.6, 174.6), (5.85, 329.6)): f.put(piano(n, 3), a, .45, wet=.8)
    f.put(string(146.8, 3.2, .004, 900), 3.1, .16, pan=-.4, wet=.8); f.put(string(155.6, 2.4, .004, 900), 4.8, .16, pan=.4, wet=.8)
    for a, v in ((6.1, .5), (6.6, .65), (7, .8), (7.25, 1)): f.put(glass(.9, v), a, .5, pan=rand.uniform(-.4, .4), wet=.35); f.put(drop(130, 45, .5), a, .7 * v, wet=.2)  # the window cracks
    f.put(sweep(1.4, 200, 5200, lambda t: t ** 3), 6.1, .55); f.put(brass(36.7, 1.4, 1000), 6.1, .6, wet=.4); f.hush(7.5, 8)
    f.put(np.tanh(2 * drop(220, 32, 2.4, .12)), 8, .9); f.put("sig-blast", 8, .4, .8, wet=.4)
    for i in range(16): f.put(glass(1.1, 1 - i / 20), 8 + (i / 16) ** 1.6 * 1.5, .6, pan=rand.uniform(-.95, .95), wet=.4)
    f.put(sweep(1, 6000, 900, lambda t: (1 - t) ** 1.5), 8, .5, wet=.3); f.put(string(220, 2, .008, 2600), 8 + B * 8 - .2, .1, wet=.8); f.put(sweep(.9, 300, 2000, lambda t: np.sin(np.pi * t) ** 2), 8 + B * 8 - .4, .35, wet=.4); slam(f, 8 + B * 12, .85); f.put(glass(1), 8 + B * 12, .35, wet=.4)
    f.put(sweep(.8, 300, 2200, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("girl", 2.8, 4200, .72, .5)


def doll(d):
    f = Film(d); B = beat(.4615)
    for i in range(9):  # a sewing machine: down, through, up
        a = .4 + i * .3; f.put(tick(1, 8000), a + .12, .8, pan=.1, wet=.15); f.put("impactWood_light_000", a + .15, .3, 1.7, wet=.15)
    f.put(real("sewing", 2, 2.95, .9, .1), .35, .55, pan=.1, wet=.15)
    f.put(S.low(np.sin(2 * np.pi * 88 * T(2.9)) * (1 + .5 * np.sin(2 * np.pi * 6.67 * T(2.9))), 500) * np.minimum(1, T(2.9) / .3), .4, .12)
    for i, p in enumerate((-.7, .7, -.3)): f.put(sweep(.9, 500, 3600, lambda t: np.sin(np.pi * t) ** 2), 3.25 + i * .22, .4, pan=np.linspace(-p, p, int(.9 * SR)), wet=.3)
    for i in range(14): f.put(bell(1568 * 2 ** (i / 7), .9), 3.4 + i * .075, .06, pan=np.sin(i) * .7, wet=.6)
    for i in range(6): f.put(real("switch", .03, .3, 1.5 + i * .06), 4.75 + i * .117, .45, pan=-.6 if i % 2 else .6, wet=.3); f.put(bell(880 * 2 ** (i / 6), .7), 4.75 + i * .117, .07, wet=.5)  # the bulbs around the mirror
    for i in range(44): q = i / 44; i % 11 == 0 and f.put(taiko(1.9), 6 + 1.46 * q, .16 + .5 * q ** 2, wet=.25)
    f.put(real("drumroll", 2.1, 1.5) * np.linspace(.25, 1, int(1.5 * SR)) ** 1.5, 6, .7, wet=.25)  # a drum roll
    f.put(sweep(1.4, 300, 6500, lambda t: t ** 3), 6.05, .45); f.hush(7.5, 8)
    f.put(sweep(1, 700, 3800, lambda t: np.sin(np.pi * t ** .6) ** 1.5), 7.99, .7, wet=.3); f.put(cymbal(2.4), 8, .5, wet=.4); f.put(np.tanh(1.8 * drop(230, 42, 1.4)), 8, .85); [f.put(shutter(i), 8 + i * .13, .6 - .06 * i, pan=(-.6, .5, 0, -.3, .7)[i], wet=.35) for i in range(5)]; f.put(crowd(4, .22), 8.08, .34, wet=.4)
    for i in range(34): f.put(bell(1300 * 2 ** (rand.random() * 1.8), .8), 8.05 + 2.4 * (i / 34) ** 1.3, .08 * (1 - i / 48), pan=rand.uniform(-.9, .9), wet=.6)
    for a in (8 + B * 8, 8 + B * 10): f.put("sig-cut", a - .02, .25, 1.4, wet=.3); f.put(shutter(int(a * 10)), a, .7, wet=.3); f.put(drop(210, 60, .35), a, .5)
    slam(f, 8 + B * 12, .75); f.put(cymbal(1.8), 8 + B * 12, .3, wet=.3); f.put(sweep(.7, 500, 3200, lambda t: np.sin(np.pi * t) ** 2), 13.78, .3, wet=.4); f.done("doll", 1.7, 6000, .7, .48)


def mob(d):
    f = Film(d); B = beat(.3571); levels = (.5, 1.1, 1.7, 2.4, 3, 4.3, 5.6, 6, 6.35, 6.65, 6.9, 7.1, 7.25, 7.38, 7.46); vals = (3, 11, 19, 28, 34, 52, 67, 74, 81, 87, 92, 95, 97, 98, 99)
    t = T(7.5); f.put(np.sin(2 * np.pi * np.cumsum(38 + 22 * (t / 7.5) ** 3) / SR) * (.25 + .75 * (t / 7.5) ** 2), 0, .6); w = S.low(np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(55 * (1 + 1.6 * (t / 7.5) ** 4)) / SR) * (1 + .8 * np.sin(2 * np.pi * np.cumsum(3 + 15 * (t / 7.5) ** 2) / SR))), 900) * (t / 7.5) ** 1.6; f.put(w, 0, .4, pan=np.sin(t * 2.1) * .6, wet=.3)
    for a, v in zip(levels, vals):  # every step up is a higher click, with the machine complaining
        n = 220 * 2 ** (v / 33); q = T(.16); f.put(np.sign(np.sin(2 * np.pi * n * q)) * np.exp(-q / .045) * .5, a, .22 + v / 400, wet=.35); f.put(drop(160, 50, .4), a, .25 + v / 160); f.put(tick(1, 9000), a, .5, pan=rand.uniform(-.7, .7), wet=.2)
    f.put("sig-beam", 4.62, .3, .6, wet=.5); f.put("fgt-thunder", 4.65, .4, 1.1, wet=.5); f.put(brass(41.2, 1.2, 800), 3.02, .5, wet=.5)
    for i in range(9): f.put("sig-radio", 5.6 + i * .2, .1 + i * .012, 1.4 + rand.random(), rand.choice([-.8, .8]), .3); f.put("fgt-stone", 3 + i * .45, .07, 1.2 + rand.random(), rand.uniform(-.9, .9), .4)
    f.put(sweep(1.9, 160, 7500, lambda t: t ** 3.2), 5.6, .8); f.put(roar(1.8), 5.7, .22, wet=.3); f.hush(7.5, 8)
    f.put(np.tanh(2.6 * drop(260, 26, 3.2, .16)), 8, 1.1); f.put("sig-blast", 8, 1, .5, wet=.5); f.put("sig-beam", 8.02, .5, .8, wet=.4); f.put("fgt-boom2", 8.02, .7, .6, wet=.5); f.put(crowd(4.2), 8.15, .34, wet=.5)
    for i in range(10): f.put("fgt-stone", 8.2 + i * .2, .12, .7 + rand.random() * .6, rand.uniform(-.9, .9), .5)
    for a in (8 + B * 8, 8 + B * 10): f.put("fgt-slam3", a, .5, 1, wet=.3); f.put("sig-cut", a, .3, .7, wet=.3); f.put(drop(190, 45, .45), a, .6)
    slam(f, 8 + B * 12); f.put("fgt-thunder", 8 + B * 12, .4, 1, wet=.4); f.put("fgt-air", 13.9, .3, 1.1, -.4, .3); f.put("fgt-slam3", 14.05, .35, .9, wet=.3); f.done("mob", 1.9, 4600, .8, .6)


def spy(d):
    f = Film(d); B = beat(.4); a = .32; k = 0
    while a < 2.2:  # somebody types, fast, and the machine goes back at the end of a line
        f.put(key(k), a, .75, .95 + rand.random() * .15, pan=rand.uniform(-.2, .3), wet=.12); a += rand.uniform(.055, .11); k += 1
        if k % 9 == 0: f.put(real("typebell", .03, 1.2), a, .5, pan=.4, wet=.2); f.put(sweep(.12, 900, 2600, lambda t: np.sin(np.pi * t)), a, .3); a += .13
    f.put("fgt-slam3", 2.42, .7, .7, wet=.25); f.put("impactSoft_heavy_000", 2.42, .9, .6, wet=.2); f.put(drop(120, 45, .4), 2.42, .7)  # top secret
    for i, a in enumerate((3.1, 3.55, 4)): f.put(shutter(i), a, .9, pan=(.5, -.5, 0)[i], wet=.3); f.put(sweep(.5, 5200, 7800, lambda t: (1 - t) ** 2 * t * 3), a + .03, .12); f.put(drop(100, 40, .6), a, .7, wet=.3); f.put(brass(49 * (1, 1.06, .94)[i], .6, 700), a, .4, wet=.4)
    for i, a in enumerate((4.6, 5.02, 5.44)): f.put(f"card-slide-{i + 1}", a - .06, .6, .9, (-.5, 0, .5)[i], .2); f.put("impactSoft_heavy_000", a + .06, .8, 1.1, (-.5, 0, .5)[i], .2); f.put(tick(1, 7000), a + .1, .9, pan=(-.5, 0, .5)[i], wet=.3)
    for i in range(17): a = 3.1 + i * .175; a < 6 and f.put(cymbal(.2), a, .05 if i % 2 else .09, pan=.4, wet=.15)
    for i, a in enumerate((6.1, 6.55, 6.92, 7.2, 7.4)): heartbeat(f, a, .8 + i * .06)  # a heart, faster
    f.put(string(622, 1.4, .02, 3000), 6.1, .08, pan=-.4, wet=.7); f.put(string(659, 1.4, .02, 3000), 6.1, .08, pan=.4, wet=.7); f.put(sweep(1.3, 300, 4800, lambda t: t ** 3), 6.18, .4); f.hush(7.5, 8)
    f.put(noise(.5, 9000) * np.exp(-T(.5) / .06), 8, .9, wet=.45); f.put(cymbal(2.2), 8, .35, wet=.3); f.put(crowd(3.4, .25), 8.1, .22, wet=.4)
    for i in range(3): a = 8 + B * 2 * i; f.put(np.tanh(2 * drop(220, 42, .9)), a, .85); f.put("fgt-slam3", a, .5, 1 + i * .08, (-.5, 0, .5)[i], .25); f.put("sig-cut", a, .22, 1 + i * .15, (-.5, 0, .5)[i], .2)
    slam(f, 8 + B * 8); f.put(cymbal(1.8), 8 + B * 8, .35, wet=.3); f.put(crowd(2.4, .2), 8 + B * 8 + .05, .22, wet=.4); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .3, 1, wet=.3); f.done("spy", 1.5, 5200, .72, .5)



def chime(f, at, base, n, gap, v=.08, up=1): [f.put(bell(base * 2 ** (up * i / 6), 1), at + i * gap, v, pan=np.sin(i * 1.7) * .7, wet=.6) for i in range(n)]
def heartbeat(f, at, v): f.put(np.tanh(3.5 * real("heart", .02, .5)), at - .03, v * .9); f.put(drop(80, 38, .35, .04), at, v * .5)


def hori(d):
    f = Film(d); B = beat(.4054); f.put(bell(1760, 2.2), .35, .13, wet=.7); f.put(bell(2637, 1.8), .5, .07, pan=.3, wet=.7); f.put(string(196, 3, .003, 900), .4, .1, wet=.8)
    f.put(tick(1, 7000), 2.5, .8, wet=.15); s = T(.75); f.put((noise(.75, 14000) - noise(.75, 3500)) * np.minimum(1, s / .02) * np.exp(-s / .22), 2.55, .85, pan=np.linspace(-.2, .7, len(s)), wet=.35); chime(f, 2.62, 1400, 9, .07, .05)  # the spray
    for a, n in ((3.2, 293.7), (4.1, 349.2), (5, 329.6), (5.6, 440)): f.put(piano(n, 2.4), a, .42, wet=.8); f.put(sweep(.9, 500, 1900, lambda t: np.sin(np.pi * t) ** 2), a - .15, .28, wet=.5)
    f.put(sweep(1.35, 300, 7000, lambda t: t ** 3), 6.12, .6); f.put(string(293.7, 1.4, .012, 2600), 6.1, .16, pan=-.4, wet=.7); f.put(string(440, 1.4, .012, 2600), 6.1, .14, pan=.4, wet=.7); [f.put(bell(900 * 2 ** (i / 12), .5), 6.2 + 1.25 * (i / 26) ** .7, .03 + .003 * i, pan=np.sin(i), wet=.5) for i in range(26)]; f.hush(7.5, 8)
    f.put(np.tanh(1.6 * drop(200, 40, 1.8, .1)), 8, .8); f.put(cymbal(2.6), 8, .5, wet=.5); f.put(sweep(1.8, 900, 6500, lambda t: (1 - t) ** 1.6), 8, .6, wet=.5); f.put(crowd(3, .25), 8.1, .2, wet=.5)
    for i in range(30): f.put(bell(1200 * 2 ** (rand.random() * 1.7), 1), 8.02 + 2.2 * (i / 30) ** 1.4, .08 * (1 - i / 44), pan=rand.uniform(-.9, .9), wet=.7)
    for a in (8 + B * 8, 8 + B * 10): f.put(sweep(.5, 700, 4200, lambda t: np.sin(np.pi * t) ** 2), a - .25, .4, wet=.3); f.put(drop(180, 60, .4), a, .5)
    f.put(real("bubbles", 5.4, .85, 1.35), 8 + B * 8, .5, wet=.4)  # bubbles
    f.put(np.tanh(1.5 * drop(170, 40, 1.4)), 8 + B * 12, .6); f.put(cymbal(2), 8 + B * 12, .35, wet=.4); chime(f, 8 + B * 12, 1050, 8, .06, .08); f.put(sweep(.8, 400, 2600, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("hori", 2.4, 6000, .7, .46)


def kagu(d):
    f = Film(d); B = beat(.4651); f.put(string(110, 3, .003, 700), .1, .16, pan=-.4, wet=.7); f.put(string(116.5, 2.9, .003, 700), .15, .1, pan=.4, wet=.7)
    for i, a in enumerate((.65, 1.35, 2.05)): p = (-.5, 0, .5)[i]; f.put(f"card-slide-{i + 1}", a - .02, .8, 1, p, .2); f.put(f"card-place-{i + 1}", a + .27, 1, .9, p, .25); f.put(drop(110, 45, .6), a + .27, .75, pan=p * .4, wet=.3); f.put(bell((880, 622, 932)[i], 1.6), a + .27, .08, pan=p, wet=.7)
    f.put("sig-cut", 3.08, .5, .8, wet=.4); f.put("fgt-slam3", 3.34, .6, .8, wet=.4); f.put(np.tanh(2 * drop(170, 38, 1.1)), 3.34, .75); f.put(string(466, 1.2, .016, 3000), 3.36, .15, pan=-.5, wet=.6); f.put(string(494, 1.2, .016, 3000), 3.36, .15, pan=.5, wet=.6)
    a, i = 4.55, 0
    while a < 6: f.put(np.sin(2 * np.pi * (880 if i % 2 else 740) * T(.1)) * np.exp(-T(.1) / .04), a, .16, pan=.5 if i % 2 else -.5, wet=.3); heartbeat(f, a, .55 + .06 * i); a += max(.17, .46 - i * .045); i += 1
    for i, a in enumerate((6, 6.32, 6.6, 6.84, 7.02, 7.16, 7.27, 7.36, 7.43)): f.put(taiko(1 + i * .09), a, .75 + .03 * i, pan=.3 if i % 2 else -.3, wet=.25); f.put(tick(1, 9000), a, .7, pan=.5 if i % 2 else -.5, wet=.2)
    f.put(sweep(1.45, 250, 6500, lambda t: t ** 3), 6, .6); f.put(brass(58.3, 1.4, 1300), 6.05, .45, wet=.4); f.hush(7.5, 8)
    f.put(np.tanh(2.2 * drop(230, 38, 1.8)), 8, .95); f.put(cymbal(2.6), 8, .6, wet=.4); f.put("sig-blast", 8, .35, 1, wet=.3); f.put(crowd(4.4, .2), 8.05, .45, wet=.4); f.put(sweep(1.1, 5000, 700, lambda t: (1 - t) ** 1.5), 8, .45, wet=.3); chime(f, 8.1, 1600, 10, .055, .06)
    f.put(real("magnum", .03, 1.4, 1.1), 8 + B * 8, .85, wet=.4); f.put(np.tanh(2 * drop(260, 45, .8)), 8 + B * 8, .85)  # she takes the shot
    slam(f, 8 + B * 10, .9); f.put(cymbal(2), 8 + B * 10, .35, wet=.3); f.put(crowd(2.2, .2), 8 + B * 10 + .05, .25, wet=.4); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .3, 1, wet=.3); f.done("kagu", 1.7, 5600, .72, .5)


def ghoul(d):
    f = Film(d); B = beat(.4444); t = T(7.5); f.put(S.low(rand.normal(size=len(t)), 160) * np.minimum(1, t / 1.5) * (.5 + t / 7.5), 0, .5, wet=.4); f.put(string(82.4, 3, .003, 600), .2, .2, wet=.8)
    for i, a in enumerate((.5, 1.1, 1.65, 2.15, 2.6, 3, 3.7, 4.4, 5, 5.6, 6.1, 6.35, 6.57, 6.76, 6.92, 7.05, 7.16, 7.25, 7.33, 7.4, 7.46)): f.put(tick(1, 4200), a, 1, pan=.35 if i % 2 else -.35, wet=.35); f.put(drop(105, 40, .55), a, .5 + .02 * i, wet=.3); i < 10 and f.put(piano(233.1 if i % 2 else 220, 1.4), a, .22, wet=.9)
    for a, v in ((3, 1), (3.07, .6), (3.16, .8)): f.put("fgt-stone", a, .5 * v, 1.9, wet=.35); f.put(tick(1, 9000), a, 1.1 * v, wet=.3)  # a finger cracks
    f.put("fgt-slam3", 4.4, .5, .6, wet=.5); f.put(sweep(.85, 260, 900, lambda t: np.sin(np.pi * t) ** 2), 4.5, .55, wet=.3); f.put(string(622, .7, .025, 3600), 5.42, .17, pan=-.5, wet=.7); f.put(string(659, .7, .025, 3600), 5.42, .17, pan=.5, wet=.7); f.put(brass(41.2, .8, 700), 5.42, .5, wet=.4)
    for i in range(16): f.put("fgt-stone", 6.15 + 1.3 * (i / 16) ** .8, .1 + .02 * i, 1.4 + rand.random(), rand.uniform(-.9, .9), .3)
    f.put(sweep(1.4, 180, 7000, lambda t: t ** 3), 6.08, .75); f.put(roar(1.4), 6.1, .25, wet=.4); f.hush(7.5, 8)
    f.put(np.tanh(2.6 * drop(240, 27, 2.8, .15)), 8, 1.05); f.put("sig-blast", 8, .8, .6, wet=.4); f.put("fgt-boom2", 8.02, .5, .7, wet=.4); f.put(roar(1.7), 8.02, .3, wet=.5); f.put(crowd(3.6, .25), 8.2, .22, wet=.5)
    for i, p in enumerate((-.8, .8, -.4, .4)): f.put("sig-cut", 8.03 + i * .09, .3, .55 + i * .06, p, .4); f.put(real("swordcut", .11, .6, .75 + .06 * i), 8.03 + i * .09, .5, pan=p, wet=.35); f.put(sweep(.6, 300, 1500, lambda t: np.sin(np.pi * t ** .5)), 8.03 + i * .09, .4, pan=p, wet=.3)  # the claws
    for a in (8 + B * 8, 8 + B * 10): f.put("fgt-slam3", a, .5, .9, wet=.3); f.put("sig-cut", a, .3, .6, wet=.3); f.put(drop(190, 42, .5), a, .65)
    slam(f, 8 + B * 12); f.put(piano(110, 2.6), 8 + B * 12, .3, wet=.8); f.put("fgt-air", 13.9, .3, 1.1, -.4, .3); f.put("fgt-slam3", 14.05, .35, .9, wet=.3); f.done("ghoul", 2.2, 4400, .78, .58)


def sao(d):
    f = Film(d); B = beat(.3352); beep = lambda n, s=.16: np.sin(2 * np.pi * n * T(s)) * np.exp(-T(s) / (s / 3)) * np.minimum(1, T(s) / .003)
    f.put(np.sin(2 * np.pi * 73.4 * T(2.7)) * np.minimum(1, T(2.7) / .6), 0, .16, wet=.4)
    for i, a in enumerate((.45, .85, 1.25, 1.65, 2.05)): p = -.7 + .35 * i; f.put(sweep(.28, 900, 3000, lambda t: t), a - .28, .16, pan=p); f.put(beep(1175), a, .3, pan=p, wet=.35); f.put(beep(1760, .3), a + .07, .3, pan=p, wet=.45); f.put(drop(130, 60, .3), a, .35)
    s = T(1.6); f.put(sweep(1.6, 500, 6500, lambda t: np.minimum(1, t * 6) * (1 - t * .3)), 2.68, .8, pan=np.sin(s * 9) * .5, wet=.3); f.put(np.sin(2 * np.pi * np.cumsum(180 * 2 ** (s * 1.7)) / SR) * np.minimum(1, s / .2), 2.7, .16, wet=.4); f.put(drop(150, 40, 1.2), 2.7, .8); chime(f, 2.75, 900, 20, .07, .06)  # the tunnel of light
    f.put(np.tanh(1.6 * drop(170, 40, 1)), 4.2, .7, wet=.3); f.put(sweep(1.3, 400, 1100, lambda t: np.sin(np.pi * t) ** .7), 4.2, .3, wet=.5)
    a = 5.45
    while a < 7.46: f.put(beep(988, .09), a, .32, wet=.25); f.put(beep(1318, .06), a, .12, wet=.25); a += .3 - .22 * (a - 5.45) / 2  # health is running out
    for i in range(4): a = 5.7 + i * .42; f.put(real("sword", .2, .55, 1.1 + i * .1), a, .7, pan=(-.6, .6, -.3, .3)[i], wet=.35); f.put(drop(170, 50, .5), a + .03, .7)
    f.put(sweep(1.6, 220, 6500, lambda t: t ** 3), 5.85, .7); f.put(brass(55, 1.7, 1100), 5.75, .45, wet=.4); f.hush(7.5, 8)
    for i, p in enumerate((-.5, .5)): f.put(real("sword", .2, .6, 1.15 - i * .15), 8 + i * .12, .8, pan=p, wet=.4); f.put(bell(2200 + 500 * i, 1.8), 8 + i * .12, .2, pan=p, wet=.5)  # both swords
    f.put(np.tanh(2.3 * drop(240, 34, 2.2, .12)), 8, .95); f.put("sig-blast", 8, .5, .9, wet=.4); f.put(cymbal(2.6), 8, .45, wet=.4); f.put(crowd(3.6, .22), 8.1, .3, wet=.5)
    for i in range(14): f.put(glass(.9, 1 - i / 18), 8.02 + (i / 14) ** 1.6 * 1.3, .4, pan=rand.uniform(-.95, .95), wet=.4)
    for a in (8 + B * 8, 8 + B * 10): f.put(real("sword", .22, .5, 1.2), a + .02, .7, wet=.35); f.put(bell(2500, 1), a + .02, .12, wet=.5); f.put(drop(200, 50, .45), a, .6)
    slam(f, 8 + B * 12, .9); f.put(cymbal(1.8), 8 + B * 12, .3, wet=.3); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .3, 1, wet=.3); f.done("sao", 2, 5400, .74, .52)



def bocchi(d):
    f = Film(d); B = beat(.3158); t = T(7.5); hum = np.tanh(2 * sum(np.sin(2 * np.pi * 60 * k * t + k) / k for k in (1, 2, 3, 5, 7))); level = np.interp(t, (0, 1.28, 1.32, 1.75, 2.75, 3, 7.5), (0, 0, .25, .25, 1, .4, .5)); f.put(S.low(hum, 1500) * level, 0, .1); f.put(warp("neon", 1, 9, 7.5, lambda t: 1) * level, 0, .3)
    f.put(real("ampjack", .3, .6), .58, 1, pan=-.4, wet=.2); f.put(drop(160, 50, .5), .61, .7, pan=-.3); f.put(noise(.25, 7000) * np.exp(-T(.25) / .05), .62, .5, pan=-.3)  # the plug goes in
    f.put(real("switch", .03, .9), 1.28, .9, pan=.4, wet=.2); [f.put(tick(.3, 7000), 1.75 + i * .09, .7, pan=-.2) for i in range(11)]; s = T(1.3); f.put(np.sin(2 * np.pi * np.cumsum(1700 + 60 * np.sin(s * 34)) / SR) * (s / 1.3) ** 2.5 * np.minimum(1, (1.3 - s) / .05), 1.75, .16, wet=.5)  # it starts to whistle
    a, i = 3.05, 0
    while a < 6: heartbeat(f, a, .6 + .03 * i); a += .56 - .03 * i; i += 1
    for i in range(25): f.put(bell(1400 * 2 ** (rand.integers(0, 12) / 12), .3), 4.5 + 1.35 * (i / 25) ** .7, .07, pan=np.sin(i * 2.3) * .9, wet=.5); f.put(tick(.4, 3000), 4.5 + 1.35 * (i / 25) ** .7, .8, pan=np.sin(i * 2.3) * .9)
    f.put(string(330, 1.6, .03, 2600), 4.5, .14, pan=-.5, wet=.6); f.put(string(349, 1.6, .03, 2600), 4.5, .14, pan=.5, wet=.6)
    for i, a in enumerate((6, 6.4, 6.8, 7.2)): f.put(bell(1150, .16), a, .5, pan=(-.6, -.2, .2, .6)[i], wet=.35); f.put(tick(1, 8000), a, 1.8, pan=(-.6, -.2, .2, .6)[i], wet=.35); f.put(drop(120, 48, .45), a, .6, wet=.2)  # one, two, three, four
    f.hush(7.5, 8); f.put(np.tanh(2.4 * drop(230, 40, 1.8)), 8, .95); f.put(cymbal(2.8), 8, .7, wet=.4); f.put("sig-blast", 8, .4, 1.1, wet=.3); f.put(crowd(5, .2), 8.03, .55, wet=.5); f.put(crowd(3, .3), 9.2, .25, wet=.5)
    for i in range(6): f.put(noise(.16, 9000) * np.exp(-T(.16) / .02), 8.05 + i * .13, .5, pan=rand.uniform(-.8, .8), wet=.3)
    for n in (8, 12): f.put(cymbal(1.4), 8 + B * n, .4, wet=.3); f.put(drop(200, 50, .5), 8 + B * n, .65)
    slam(f, 8 + B * 16, .9); f.put(crowd(2.6, .2), 8 + B * 16, .3, wet=.4); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .3, 1, wet=.3); f.done("bocchi", 1.8, 6000, .74, .5)


def engine(s, hz): return np.tanh(1.6 * warp("cobra", 3, 8.8, s, lambda t: hz(t) / 62))  # hz: how fast it turns, for every moment
def saw(s, hz): return np.tanh(1.5 * warp("chainsaw", 12, 15.5, s, lambda t: hz(t) / 92))
def shutter(i): return real("burst", (.13, .43, .73, 1.58, 1.88)[i % 5], .24)
def key(i): return real("typewriter", (.15, .95, 1.83, 2.28, 2.88, 3.23, 3.73, 4.43, 4.83, 5.63)[i % 10], .16)
def step(i): return real("run", (.63, 1.28, 1.88, 2.53, 3.13, 3.73, 4.33, 4.93, 5.58, 6.18)[i % 10], .26)
def chain(d):
    f = Film(d); B = beat(.5882); t = T(2.2); f.put(real("switch", .03, .9), .43, .9, wet=.3); f.put(drop(300, 60, .4), .45, .6); f.put((noise(2.2, 8000) - noise(2.2, 700)) * np.minimum(1, t / .05) * np.minimum(1, (2.2 - t) / .05), .45, .3, wet=.1); f.put(np.sin(2 * np.pi * 7800 * t) * np.minimum(1, t / .3), .45, .025)  # an old tv
    q = T(5); f.put(np.sin(2 * np.pi * 49 * q) * np.minimum(1, q / 1.5), 2.6, .3); [f.put(bell(620, .4), a, .12, pan=p, wet=.9) for a, p in ((2.9, -.5), (3.45, .6), (4.1, -.2))]; f.put(sweep(.9, 300, 700, lambda t: np.sin(np.pi * t) ** 2), 3.6, .35, wet=.4)
    for a, v in ((4.5, .8), (5.3, .95)):
        f.put(real("chainsaw", 1.72, 1.35, 1, .5), a - .08, .95 * v, pan=-.2, wet=.2)  # it won't start
    [f.put(tick(1, 6500), 6.1 + i * .012, 1.3, pan=-.3) for i in range(10)]; e = lambda t: 30 + 62 * np.minimum(1, t / 1.3) ** 1.6 + 5 * np.sin(t * 21); f.put(real("chainsaw", 6.35, .8), 6, .6, wet=.15); f.put(saw(1.42, e) * np.minimum(1, T(1.42) / .05) * (.65 + .35 * T(1.42) / 1.4), 6.13, .8, wet=.15); s = T(1.4); f.put(sweep(1.4, 900, 6500, lambda t: t ** 1.6), 6.13, .5); f.put(roar(1.4), 6.13, .25, wet=.3)
    f.hush(7.5, 8)
    f.put("sig-cut", 8, .9, .7, wet=.4); f.put(saw(1.3, lambda t: 105 * np.exp(-t * .9) + 20) * np.exp(-T(1.3) / .5), 8, .7, wet=.2); f.put(np.tanh(2.6 * drop(250, 30, 2.4, .13)), 8, 1.05); f.put("sig-blast", 8.01, .7, .75, wet=.4); f.put(crowd(3.6, .22), 8.2, .25, wet=.5)
    for i in range(16): f.put("fgt-stone", 8.05 + i * .06, .2 * (1 - i / 18), 1 + rand.random(), rand.uniform(-.9, .9), .3)
    f.put("sig-cut", 8 + B * 4, .4, 1, -.5, .3); f.put(drop(190, 45, .5), 8 + B * 4, .7); f.put(brass(65, .6, 1800), 8 + B * 5, .5, wet=.3); f.put(drop(190, 45, .5), 8 + B * 5, .7)
    f.put(saw(1.15, lambda t: 70 + 30 * t) * np.minimum(1, (1.15 - T(1.15)) / .1), 8 + B * 6, .4, wet=.2); f.put("fgt-slam3", 8 + B * 6, .5, .8, wet=.3); slam(f, 8 + B * 8, 1.1); f.put("sig-cut", 8 + B * 8, .4, .6, wet=.4); f.put("fgt-air", 13.9, .3, 1.1, -.4, .3); f.put("fgt-slam3", 14.05, .35, .9, wet=.3); f.done("chain", 1.4, 5000, .8, .55)


def mai(d):
    f = Film(d); B = beat(.625); t = T(3)
    f.put(warp("crossing", .15, 1.3, 3.3, lambda t: 1) * np.interp(T(3.3), (0, .02, 2, 2.6, 3.3), (0, 1, 1, .4, 0)), .02, .75, pan=.15, wet=.4)  # the crossing
    s = T(1.9); f.put(real("train", 7.6, 1.9, 1.15) * np.sin(np.pi * s / 1.9) ** .8, 1.45, 1.1, pan=np.linspace(.8, -.8, len(s)), wet=.2)
    for i in range(7): [f.put("fgt-slam3", 1.7 + i * .19 + j, .22, 1.8, .7 - i * .22, .2) for j in (0, .06)]  # the train
    for i in range(34): a = 3 + 3 * i / 34 + rand.uniform(0, .05); f.put(step(i), a, .5 * (1 - .6 * i / 34), rand.uniform(.85, 1.15), rand.uniform(-.9, .9), .35)  # footsteps
    q = T(3); f.put(string(293.7, 3, .005, 2200), 3, .16, pan=-.4, wet=.8); f.put(string(277.2, 2.6, .005, 2200), 3.5, .12, pan=.4, wet=.8)
    for i in range(12): f.put((noise(.07, 9000) - noise(.07, 2500)), 3.75 + 2.1 * (i / 12) ** .8, .3 + .02 * i, pan=rand.uniform(-.7, .7), wet=.2)  # she flickers
    f.put(piano(293.7, 2.2), 6, .4, wet=.8); f.put(piano(440, 2.2), 6.8, .4, wet=.8); heartbeat(f, 6.1, .6); heartbeat(f, 6.8, .75); heartbeat(f, 7.2, .8); f.put(sweep(1.4, 300, 6500, lambda t: t ** 3), 6.08, .45); f.hush(7.5, 8)
    f.put(np.tanh(1.5 * drop(180, 40, 1.8, .1)), 8, .7); f.put(cymbal(3), 8, .4, wet=.6); f.put(sweep(2, 700, 6000, lambda t: (1 - t) ** 1.5), 8, .55, wet=.5); chime(f, 8, 780, 16, .075, .08)
    for n in (4, 6): f.put(sweep(.6, 700, 4000, lambda t: np.sin(np.pi * t) ** 2), 8 + B * n - .3, .4, wet=.4); chime(f, 8 + B * n, 1050, 6, .05, .06); f.put(drop(160, 55, .5), 8 + B * n, .4)
    f.put(np.tanh(1.5 * drop(160, 40, 1.4)), 8 + B * 8, .55); f.put(cymbal(2), 8 + B * 8, .3, wet=.5); chime(f, 8 + B * 8, 1250, 9, .06, .08); f.put(sweep(.8, 400, 2600, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("mai", 2.6, 6000, .7, .44)


def voice(d):
    f = Film(d); B = beat(.3101); marks = (.5, .95, 1.35, 1.7, 1.98, 2.2, 2.36, 2.48); t = T(7.5); y = np.zeros((2, len(t)))
    y = np.stack([bed("crowdtalk", b, 7.5, 1.12)[:len(t)] for b in (12, 41)])  # a room full of people talking
    lows = [np.stack([S.low(c, k) for c in y]) for k in (9000, 1600, 700, 330, 160)]; at = np.interp(t, (0,) + marks + (4.4, 7.5), (0, .3, .7, 1.1, 1.5, 1.9, 2.3, 2.6, 2.9, 3.6, 4)); z = sum(l * np.clip(1 - np.abs(at - i), 0, 1) for i, l in enumerate(lows)); z /= np.abs(z).max()
    for c, p in ((0, -1), (1, 1)): f.put(z[c] * np.minimum(1, t / .3) * np.interp(t, (0, 2.6, 7.5), (1, 1, .8)), 0, .48, pan=p * .8)
    for i, a in enumerate(marks): f.put(noise(.22, 5200 - 450 * i) * np.exp(-T(.22) / .035), a, 1.2, pan=np.sin(i * 2) * .6, wet=.15); f.put(noise(.2, 5000 - 450 * i) * np.exp(-T(.2) / .03), a + .08, 1, pan=np.sin(i * 2) * .6, wet=.15); f.put(drop(140, 50, .5), a, .35 + .05 * i)  # every cross
    s = T(4.9); f.put(np.sin(2 * np.pi * 2950 * s) * np.minimum(1, s / 1.2) * np.minimum(1, (4.9 - s) / .5), 2.6, .035); f.put(S.low(rand.normal(size=len(s)), 120) * np.minimum(1, s / .8), 2.6, 1.3)  # underwater
    a, i = 3, 0
    while a < 7.4: heartbeat(f, a, .55 + .04 * i); a += .74 - .035 * i; i += 1
    f.put(bed("bubbles", 6, 3.4, .7) * np.sin(np.pi * T(3.4) / 3.4), 3.1, .25, wet=.4)
    for i in range(12): f.put(glass(.4, .5), 6.45 + .95 * (i / 12) ** .7, .22 + .02 * i, .7 + rand.random() * .5, rand.uniform(-.6, .6), .4)  # it cracks
    f.put(sweep(1.3, 200, 5500, lambda t: t ** 3), 6.18, .6); f.hush(7.5, 8)
    f.put(np.tanh(2 * drop(220, 42, 1.6)), 8, .85); f.put(cymbal(2.6), 8, .6, wet=.4); f.put(sweep(1.6, 900, 7000, lambda t: (1 - t) ** 1.4), 8, .6, wet=.4); f.put(crowd(4, .3), 8.05, .35, wet=.5)
    for i in range(26): f.put(noise(.12, 4200) * np.exp(-T(.12) / .02), 8.25 + 1.9 * rand.random(), .4, pan=rand.uniform(-.9, .9), wet=.3)  # they all fall off
    for n in (8, 12): f.put(sweep(.5, 700, 4200, lambda t: np.sin(np.pi * t) ** 2), 8 + B * n - .25, .4, wet=.3); f.put(drop(180, 55, .45), 8 + B * n, .5)
    [f.put(real("fireworks", b, 1.8, 1.25, .6), 8 + B * 12 + i * .22, .7, pan=p, wet=.3) for i, (b, p) in enumerate(((66.8, -.6), (71.18, .5), (75.84, 0)))]  # fireworks
    f.put(np.tanh(1.6 * drop(170, 40, 1.4)), 8 + B * 16, .6); f.put(cymbal(2), 8 + B * 16, .35, wet=.4); chime(f, 8 + B * 16, 1050, 7, .06, .06); f.put(sweep(.8, 400, 2600, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("voice", 2.1, 6000, .72, .46)


def smoke(d):
    f = Film(d); B = beat(.5128); t = T(7.5); wetroom = np.interp(t, (0, .2, 5.2, 5.5, 7.5), (0, 1, 1, .45, .1))
    for p in (-.8, .8): f.put(bed("rain", 45 + p * 20, 7.5) * wetroom, 0, .22, pan=p)  # rain
    for i in range(60): a = 5.4 * rand.random(); f.put(np.sin(2 * np.pi * rand.uniform(900, 2300) * T(.05) * (1 + 6 * T(.05))) * np.exp(-T(.05) / .012), a, .11, pan=rand.uniform(-.9, .9), wet=.4)
    q = T(2); on = np.interp(q, (0, 1.55, 1.56, 1.62, 1.63, 1.8, 1.81, 1.86, 1.87, 2), (1, 1, .1, .1, .8, .8, .1, .1, .5, .5)); f.put(warp("neon", 1, 9, 2, lambda t: 1) * on, 0, .3, wet=.2)  # the sign hums, and goes off
    for a in (1.55, 1.63, 1.81, 1.87): f.put(real("bulb", .02, .35), a, .6, wet=.4)
    f.put("fgt-slam3", 2, .55, .8, wet=.6); f.put(drop(110, 40, 1.2), 2, .6, wet=.4); f.put(string(196, 2.4, .005, 1500), 2.3, .22, pan=-.3, wet=.8); f.put(string(233, 2, .005, 1500), 2.7, .16, pan=.3, wet=.8)
    for a, b in ((3.9, .05), (4.55, .05), (5.2, 6.64)): f.put(real("lighter", b, .32), a - .05, 1, wet=.25)  # the lighter
    s = T(1.3); f.put(sweep(.5, 300, 1500, lambda t: np.sin(np.pi * t) ** 1.2), 5.2, .75, wet=.3); f.put(S.low(rand.normal(size=len(s)), 500) * (1 - s / 1.3) * (1 + .4 * np.sin(2 * np.pi * 17 * s)), 5.25, .7)
    f.put(real("cig", .05, 1.7, 1, .3), 5.35, .22, wet=.1); f.put(real("cig", .1, 1.2, 1, .1), 6.4, .4, wet=.1)  # it crackles
    f.put(sweep(.9, 900, 3200, lambda t: t ** 1.5 * (1 - t ** 8)), 6.55, .35, wet=.2); f.put(string(98, 1.4, .003, 700), 6.1, .5, wet=.5); heartbeat(f, 6.5, .5); heartbeat(f, 7.05, .65); f.hush(7.5, 8)
    f.put(np.tanh(1.8 * drop(190, 42, 1.6)), 8, .8); f.put(sweep(1.4, 1000, 7000, lambda t: (1 - t) ** 1.5), 8, .55, wet=.4); f.put(cymbal(2.6), 8, .45, wet=.5); f.put(crowd(4, .3), 8.05, .3, wet=.5)
    for i in range(6): z = T(.5); f.put(S.low(np.sign(np.sin(2 * np.pi * (180 + 60 * i) * z)), 2400) * np.exp(-z / .06), 8 + i * .06, .16, pan=(-.7, .7)[i % 2], wet=.4)  # neon, one light after the other
    for n in (4, 6): f.put(sweep(.4, 800, 5000, lambda t: np.sin(np.pi * t) ** 2), 8 + B * n - .2, .4, wet=.3); f.put(drop(170, 52, .5), 8 + B * n, .5)
    f.put(np.tanh(1.5 * drop(170, 40, 1.4)), 8 + B * 8, .55); f.put(cymbal(1.8), 8 + B * 8, .3, wet=.4); f.put(sweep(.8, 400, 2600, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("smoke", 2.2, 6000, .7, .45)


def dan(d):
    f = Film(d); B = beat(.3529)
    for i in range(3):  # an old telephone at the end of a tunnel
        z = T(.62); g = np.minimum(1, z / .01) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 11 * z))); w = min(3, i * 1.1 + .62) - i * 1.1
        if w > 0: f.put(real("phone", .22, w), i * 1.1, .4 + .14 * i, wet=.7)
    for i, a in enumerate((.9, 1.32, 1.7, 2.02, 2.3, 2.6)): f.put(real("switch", .03, 1.2, .8 - .04 * i), a, .7 + .05 * i, pan=(-.4, .4)[i % 2], wet=.7); f.put(drop(120, 38, .7), a, .35 + .05 * i, wet=.3)  # the lamps go out
    t = T(3); f.put(np.sin(2 * np.pi * 50 * t) * .6 + S.low(rand.normal(size=len(t)), 90), 0, .4)
    for a, v in ((3.02, .7), (3.42, .8), (3.8, .95)): heartbeat(f, a, v)
    f.put(sweep(1.1, 700, 2600, lambda t: np.sin(np.pi * t) ** 2), 3.05, .35, wet=.3); f.put(string(622, 1.25, .012, 4000) + string(659, 1.25, .012, 4000), 3, .1, wet=.8)
    for i in range(6): a = 4.2 + .2 * i; f.put("sig-cut", a, .25 + .06 * i, 1.6 - .12 * i, (-.6, .6)[i % 2], .3); f.put(brass(55 * 1.06 ** i, .4, 1500 + 300 * i), a, .4 + .06 * i, wet=.3); f.put(drop(200, 60, .25), a, .6)  # the faces
    u = T(2.1); w = 520 + 190 * np.sin(2 * np.pi * .9 * u) + 14 * np.sin(2 * np.pi * 7 * u) + 260 * (u / 2.1) ** 3; f.put(np.sin(2 * np.pi * np.cumsum(w) / SR) * np.minimum(1, u / .15), 5.4, .24, pan=np.sin(u * 3) * .5, wet=.7)  # a saucer
    f.put(np.tanh(2 * drop(260, 45, 1.2)), 5.75, .8, wet=.3); q = T(1.75); f.put(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(62 + 40 * (q / 1.75) ** 2) / SR)) * (.6 + .4 * np.sin(2 * np.pi * (9 + 9 * q) * q)) * np.minimum(1, q / .05), 5.75, .42)
    for i in range(22): f.put("fgt-stone", 5.85 + 1.55 * (i / 22) ** .8, .12 + .008 * i, .9 + .9 * i / 22, rand.uniform(-.9, .9), .4)
    f.put(sweep(1.7, 250, 7500, lambda t: t ** 2.2), 5.78, .7); f.hush(7.5, 8)
    f.put(np.tanh(2.6 * drop(260, 34, 1.9)), 8, 1); f.put("sig-blast", 8, .6, .95, wet=.3); f.put(sweep(.9, 7500, 500, lambda t: (1 - t) ** 1.3), 8, .5, wet=.4); f.put(crowd(4, .2), 8.03, .3, wet=.5); f.put("fgt-air", 8, .6, .8, wet=.3)
    for i, n in enumerate((4, 8, 10)): f.put("fgt-air", 8 + B * n - .1, .4, 1.2 + .15 * i, (-.5, .5, 0)[i], .3); f.put(drop(210, 50, .5), 8 + B * n, .7); f.put("fgt-slam3", 8 + B * n, .4, 1.1, wet=.3)
    slam(f, 8 + B * 12, 1); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .35, 1, wet=.3); f.done("dan", 1.8, 5500, .8, .52)


def fri(d):
    f = Film(d); B = beat(.5769); t = T(7.4)
    for p in (-.7, .7): f.put(bed("grass", 30 + 20 * p, 7.4) * (.55 + .3 * np.sin(2 * np.pi * .23 * t + p * 3)) * np.interp(t, (0, .5, 6.4, 7.4), (0, 1, .8, .2)), 0, .22, pan=p)  # wind over the hills
    for i in range(12): f.put(real("grasswalk", (.08, 3, 5.03, 6.73, 7.98, 8.68)[i % 6], .3), .08 + i * .27, .22 - .01 * i, pan=(-.2, .2)[i % 2], wet=.2)  # walking
    for i, h in enumerate((587, 494, 392, 294)):  # a bell for everyone who leaves
        a = (.05, 1.05, 1.9, 2.75)[i]; f.put(bell(h, 2.6), a, .2, pan=(.5, .25, 0, -.3)[i], wet=.9); f.put(real("church", 1.98, 2.4, (1.1, .92, .74, .55)[i], 1), a, .38, pan=(.5, .25, 0, -.3)[i], wet=.6); f.put(piano(h / 2, 2.6), a, .45, wet=.8)
        if i: f.put(sweep(.7, 2500, 7000, lambda t: np.sin(np.pi * t) ** 2), a - .25, .16, pan=.3, wet=.8)
    f.put(string(146.8, 2, .005, 1500), 3.3, .4, pan=-.4, wet=.8); f.put(string(174.6, 1.8, .005, 1500), 3.6, .3, pan=.4, wet=.8)
    for a in (5.15, 5.3, 5.52, 6): z = T(.09); f.put(np.sin(2 * np.pi * (3400 * z + 9000 * z * z)) * np.sin(np.pi * z / .09), a, .1, pan=.45, wet=.5)  # a bird
    f.put(sweep(.7, 1800, 7000, lambda t: np.sin(np.pi * t) ** 1.5), 4.85, .3, wet=.6); chime(f, 4.95, 1318, 7, .07, .1)
    for i in range(30): f.put(noise(.08, 5000) * np.exp(-T(.08) / .014), 6.4 + 1.05 * (i / 30) ** .7, .22 + .01 * i, pan=np.sin(i * .9) * .9, wet=.4)  # petals, closer and closer
    f.put(string(220, 1.2, .006, 2600), 6.3, .35, wet=.7); f.put(sweep(1.1, 350, 6000, lambda t: t ** 2.4), 6.38, .5, wet=.2); f.hush(7.5, 8)
    f.put(np.tanh(1.5 * drop(160, 38, 2, .1)), 8, .75); f.put(cymbal(3), 8, .5, wet=.6); f.put(sweep(2.2, 600, 6000, lambda t: (1 - t) ** 1.4), 8, .6, wet=.5); chime(f, 8, 880, 14, .07, .08); f.put(crowd(4, .5), 8.1, .22, wet=.6)
    for n in (4, 6): f.put(sweep(.6, 700, 4500, lambda t: np.sin(np.pi * t) ** 2), 8 + B * n - .3, .4, wet=.4); chime(f, 8 + B * n, 1175, 6, .05, .06); f.put(drop(150, 50, .6), 8 + B * n, .45)
    f.put(np.tanh(1.5 * drop(150, 38, 1.6)), 8 + B * 8, .55); f.put(cymbal(2.2), 8 + B * 8, .32, wet=.5); chime(f, 8 + B * 8, 1318, 9, .06, .08); f.put(sweep(.8, 400, 2600, lambda t: np.sin(np.pi * t) ** 2), 13.75, .3, wet=.4); f.done("fri", 2.8, 6000, .7, .44)


def ini(d):
    f = Film(d); B = beat(.3797); q = T(4.9)
    f.put(engine(4.9, lambda t: np.interp(t, (0, 2.6, 2.61, 3.7, 3.71, 4.9), (30, 36, 62, 44, 24, 26))) * np.interp(q, (0, .6, 2.55, 2.62, 3.65, 3.75, 4.9), (0, .3, .35, 1, .4, .35, .5)), 0, .55, pan=np.interp(q, (0, 2.6, 3.7, 3.71, 4.9), (0, -.6, .7, 0, 0)), wet=.2)
    for i in range(7): a = .25 + i * .36; f.put(np.sin(2 * np.pi * (1500 + 500 * (i % 3)) * T(.12) * (1 + 1.5 * T(.12))) * np.exp(-T(.12) / .03), a, .3, pan=.15, wet=.5); f.put(bell(2600 + 300 * (i % 2), .5), a + .1, .07, pan=.15, wet=.5)  # the cup
    for i in range(3): f.put(sweep(.7, 500, 1400, lambda t: np.sin(np.pi * t) ** 2), .2 + i * .8, .3, pan=(-.7, .7)[i % 2], wet=.3)  # lamps go by
    f.put(sweep(1, 2200, 500, lambda t: np.sin(np.pi * t ** .6) ** 1.4), 2.62, .7, wet=.4)
    f.put(real("cassette", 3.62, .3, .8), 4.06, .8, wet=.3); f.put(real("cassette", 11.74, .3, .7), 4.2, 1, wet=.3); f.put(drop(140, 48, .7), 4.22, .7, wet=.3)  # the headlights pop up
    for i, (a, b) in enumerate(((4.85, 5.35), (5.35, 6.05), (6.05, 6.75), (6.75, 7.5))):
        L = b - a; lo, hi = (45, 105) if i == 0 else (72, 116) if i < 3 else (74, 132); z = T(L); f.put((.5 * engine(L, lambda t: lo + (hi - lo) * np.minimum(1, t / L) ** .8) + .8 * real("aston", 1.15, L, .95 + .08 * i)) * np.minimum(1, z / .02) * np.minimum(1, (L - z) / .04), a, .6 + .08 * i); f.put(sweep(L, 700 + 200 * i, 3000 + 900 * i, lambda t: t), a, .22 + .07 * i, wet=.2)
        if i: f.put(real("cassette", 11.74, .25, .8), a - .02, 1, pan=.3, wet=.2); f.put(drop(180, 60, .3), a, .6)  # a gear up
    f.hush(7.5, 8); z = T(1.7)
    f.put(real("tires4", 4.5, 1.7, 1, .5), 8, .6, pan=np.linspace(-.7, .7, len(z)), wet=.35)  # tires
    f.put(np.tanh(2.2 * drop(220, 38, 1.7)), 8, .95); f.put("sig-blast", 8, .45, 1, wet=.3); f.put(cymbal(2.4), 8, .45, wet=.4); f.put(crowd(4, .2), 8.03, .3, wet=.5)
    for i, n in enumerate((4, 8, 10)): a = 8 + B * n; f.put(real("aston", 1.9, .75, 1.15) * np.sin(np.pi * T(.75) / .75) ** 1.2, a - .25, .8, pan=np.linspace((-.9, .9)[i % 2], (.9, -.9)[i % 2], int(.75 * SR) + 1)[:len(T(.75))], wet=.3); f.put(sweep(.6, 3500, 700, lambda t: np.sin(np.pi * t) ** 1.5), a - .15, .45, wet=.3); f.put(drop(190, 50, .5), a, .65)  # a car goes by
    slam(f, 8 + B * 12, 1); f.put("fgt-air", 13.9, .3, 1.2, -.4, .3); f.put("fgt-slam3", 14.05, .35, 1, wet=.3); f.done("ini", 1.6, 5500, .78, .52)


def lights(d):  # before every film: the page crashes (js/glitch.js, HITS), half a second is fine, and then three rows of lamps die one by one. After that it's silent for as long as it stays black
    f = Film(d, 5)
    def crush(s, hz, seed, bits=5):  # a digital screech: a few notes that jump around, and noise, at far too few samples
        r = np.random.default_rng(seed); n = int(s * SR); k = np.repeat(r.choice((1, 1.5, 2.02, 3.1, .5, 4.7), n // 900 + 1), 900)[:n]; x = np.sign(np.sin(2 * np.pi * np.cumsum(hz * k) / SR)) * .6 + np.repeat(r.normal(size=n // 9 + 1), 9)[:n] * .55; x *= np.repeat(r.random(n // 1300 + 1) > .16, 1300)[:n]; return np.round(np.tanh(x) * bits) / bits
    f.put(crush(.2, 180, 1), 0, .75, wet=.1); f.put(np.tanh(3 * drop(300, 38, .7)), 0, 1.1); f.put("sig-cut", 0, .7, .8, wet=.2); f.put("fgt-slam3", 0, .8, .7, wet=.3)
    f.put(np.tanh(3 * drop(340, 34, .9)), .46, 1.2); f.put("sig-blast", .46, .5, 1.3, wet=.2); f.put("sig-cut", .46, .6, 1.4, -.5, .2)
    for i in range(4): a = .46 + .195 * i; L = .195; f.put(crush(L, 130 * 1.5 ** i, 7 + i, 5 - i), a, .5 + .13 * i, pan=(-.6, .6)[i % 2]); f.put(np.tanh(2.5 * drop(230, 48, .2)), a, .75)
    q = T(.78); f.put(np.sign(np.sin(2 * np.pi * np.cumsum(60 + 900 * (q / .78) ** 3) / SR)) * (q / .78) ** 2, .46, .3); f.put(tick(1, 9000), 1.235, 2)
    t = T(1.8); b = 1.3; on = np.interp(t + b, (1.3, 1.36, 1.8, 1.82, 2.4, 2.42, 2.95, 3.05, 3.1), (0, .7, .7, .5, .48, .3, .28, 0, 0)); fall = 1 - .35 * np.clip((t + b - 1.8) / 1.25, 0, 1) ** 1.6
    for h, v in ((100, .5), (200, .4), (300, .28), (500, .14), (700, .1)): f.put(np.sin(2 * np.pi * np.cumsum(h * fall) / SR) * on, b, v * .35, wet=.2)
    for i, a in enumerate((1.8, 2.4)): f.put(tick(1, 5000), a, 1.6, pan=(-.6, .6)[i], wet=.7); f.put("fgt-slam3", a, .6 + .15 * i, .75 - .08 * i, (-.5, .5)[i], .8); f.put(drop(105 - 10 * i, 36, .9), a, .55 + .15 * i, wet=.5)
    f.put(tick(1, 5000), 2.98, 1.8, wet=.8); f.put("fgt-slam3", 2.98, 1, .55, wet=1); f.put(np.tanh(1.8 * drop(120, 28, 1.7, .12)), 2.98, 1.1, wet=.5)  # the last one
    f.done("lights", 2.2, 3200, .85, 0, hit=0)



# ---- the takeovers (js/takeover.js): what a show does to the page before its film. The old song is still playing under these
def take_titan(d):  # six steps, each closer, and at the last one everything falls down
    f = Film(d, 6.6); S6 = (0, .85, 1.6, 2.25, 2.8, 3.25); t = T(3.6); f.put(noise(3.6, 65) * (t / 3.6) ** 1.6, 0, .9, wet=.2); f.put(bed("tomb", .5, 3.4, .7) * (T(3.4) / 3.4) ** 1.3, 0, .3, wet=.3)  # the ground grinds
    for i, a in enumerate(S6):
        v = .4 + i * .13; f.put(np.tanh(2.2 * drop(105 - 4 * i, 26, 1.5, .06)), a, v * .9, wet=.3); f.put(real("boom", .03, 2, .5), a, v, wet=.4); f.put(real("tom", .03, 1.6, .55), a, v * .8, wet=.35); f.put(real("cassette", 11.74, .3, .5), a + .02, .1 + .05 * i, wet=.4)
        for j in range(1 + i // 2): f.put(real("stones", (1.68, 3.08, 6.18, 8.2, 10.08, 13.23)[(i + j) % 6], .9, .8), a + .1 + j * .14, .12 + i * .06, pan=rand.uniform(-.8, .8), wet=.3)
    f.put(real("thunder", 1.4, 2.6, .8, 1), 3.25, .9, wet=.4); f.put("sig-blast", 3.25, .5, .5, wet=.5); f.put(real("mirror", .03, 1.2, .7), 3.3, .4, wet=.4)
    for i in range(9): f.put(real("stones", (1.68, 3.08, 6.18, 8.2, 10.08, 13.23, 14.93, 18.58, 20.03)[i], 1, .55 + .05 * i), 3.4 + i * .1, .7 - .05 * i, pan=(-.7, .6, 0)[i % 3], wet=.4)
    f.put(real("steam1", .02, 3.4, .85, 1.6), 2.6, .5, wet=.3); f.done("take-titan", 2.4, 3400, .85, 0, hit=0)
def take_death(d):  # a pencil writes a name while a clock runs. Then a heart beats three more times
    f = Film(d, 6.6); t = T(3.9); f.put(np.sin(2 * np.pi * 46 * t) * np.minimum(1, t / 1.5) * np.minimum(1, (3.9 - t) / .02), 0, .16); f.put(string(103.8, 3.6, .003, 700), .3, .08, wet=.6); f.put(string(110, 3.6, .003, 700), .3, .08, wet=.6)
    f.put(np.tanh(1.6 * real("sign3", .17, 1.7, .86, .05)), .35, .8, pan=np.linspace(-.5, .5, int(1.7 * SR)), wet=.15)
    for i in range(4): f.put(real("clock", .98 if i % 2 else .17, .4), 3.85 - (6 - i) * 120 / 190, .35, .9, (-.4, .4)[i % 2], .5)
    for i, a in enumerate((3.85 - 240 / 190, 3.85 - 120 / 190, 3.85)): v = .75 + i * .14; f.put(np.tanh(4 * real("heart", .02, .6)), a - .03, v, wet=.15); f.put(np.tanh(1.8 * drop(92, 36, .4, .05)), a, v * .6, wet=.2); f.put(np.tanh(1.5 * drop(78, 34, .3, .04)), a + .2, v * .4, wet=.2)
    f.put("sig-gong", 3.85 + 60 / 190, .4, .42, wet=.9); f.put(real("church", 1.98, 2, .42, 1.2), 3.85 + 60 / 190, .4, wet=.7); f.done("take-death", 2.6, 2600, .8, 0, hit=0)
def take_fri(d):  # wind in tall grass, chimes, and a church bell that gets slower and lower, like the song
    f = Film(d, 7.4); t = T(6)
    for p, b in ((-.7, 5), (.7, 48)): f.put(bed("grass", b, 6) * np.interp(t, (0, 1.2, 4.6, 6), (0, 1, .9, 0)), 0, .22, pan=p)
    for a, k, v in ((.3, 1, .3), (1.4, .86, .32), (2.7, .7, .36), (4.3, .52, .42)): f.put(real("church", 1.98, 2.8, k, 1.4), a, v, pan=.2, wet=.7)
    for i, (a, n, k) in enumerate(((.8, "chime1", 1), (1.9, "chimeb", .9), (2.4, "chime5", .85), (3.3, "chime1", .75), (4.6, "chimeb", .6))): f.put(real(n, .08, 1.9, k, .7), a, .34, pan=(-.6, .5)[i % 2], wet=.8)
    f.done("take-fri", 3, 4200, .5, 0, hit=0)
def take_april(d):  # a metronome, and notes that fall off the sheet into the water. Then five strings snap and one note is left
    f = Film(d, 7.2); b = 60 / 160; falls = [4.65 - n * b for n in (9, 8, 7, 6, 5.5, 5, 4.5, 4, 3.5, 3.25, 3, 2.75, 2.5)]
    for i in range(10): f.put(real("metronome", (.53, 1.03, 1.53, 2)[i % 4], .3), 4.65 - (12 - i) * b, .55 + .05 * i, pan=(-.35, .35)[i % 2], wet=.4)
    for i, a in enumerate(falls):
        p = (.24, -.5, .7, -.2, -.8, .4, .85, -.7, 0, .55, -.9, -.35, .1)[i]; f.put(piano((659.3, 587.3, 554.4, 493.9, 440, 415.3, 370, 349.2, 329.6, 293.7, 277.2, 261.6, 246.9)[i], 1.6), a, .3, .985, p, .8); f.put(real("bubbles", (5.42, 7.28, 8.18, 9.2)[i % 4], .22, 1.8), a + .5, .28, pan=p, wet=.7)
    for i, a in enumerate([4.65 - n * b for n in (2, 1.5, 1, .5, 0)]): f.put(pluck(330 / 1.26 ** i, 1.2), a, .8, pan=(-.6, .5, -.3, .6, 0)[i], wet=.6); f.put(tick(1, 9000), a, 1.6, wet=.4); f.put(sweep(.2, 5000, 700, lambda t: 1 - t), a, .22, wet=.4)
    f.put(piano(440, 1.6), 4.9, .45, wet=.8); f.put(piano(110, 2), 5.4, .7, wet=.8); f.put(real("bubbles", 7.28, .3, 1.1), 5.4, .7, wet=.9); f.done("take-april", 3, 4800, .72, 0, hit=0)
def take_ini(d):  # one car, another one from the other side, and then one straight at you
    f = Film(d, 6.8); t = T(4)
    for a, b, k, v in ((.35, 1.3, 1, .9), (1.65, 2.4, -1, 1)):
        n = int(1.7 * SR); x = real("aston", 1.38, 1.7, 1.05 if k > 0 else 1.2, .4); f.put(x, max(0, (a + b) / 2 - .82), v, pan=np.linspace(-.9 * k, .9 * k, n), wet=.25); f.put(sweep(.9, 2800, 500, lambda t: np.sin(np.pi * t) ** 2), a + (b - a) / 2 - .4, .35, pan=np.linspace(-.9 * k, .9 * k, int(.9 * SR)), wet=.3)
    z = T(1.5); f.put(engine(1.5, lambda t: 52 + 78 * (t / 1.5) ** 1.3) * (.08 + .92 * (z / 1.5) ** 2.2), 2.55, .9, wet=.15); f.put(real("aston", .95, 1.45, 1), 2.6, .9, wet=.1); f.put(real("cassette", 11.74, .25, .8), 3.25, .5, wet=.2)
    f.put(sweep(1.4, 200, 5200, lambda t: t ** 3), 2.62, .6); f.put(np.tanh(2.2 * drop(230, 34, 1.4)), 4, .9); f.put(real("tires4", 5.2, 1, 1, .5), 3.95, .4, .8, wet=.5); f.put(real("aston", 2.35, 1.9, .72, 1.2), 4.02, .8, wet=.6); f.put(sweep(1.1, 4200, 260, lambda t: (1 - t) ** 1.6), 4, .8, wet=.4); f.done("take-ini", 2, 4200, .82, 0, hit=0)
def take_dan(d):  # an old phone that won't stop, half a second of nothing, and a beam from above
    f = Film(d, 7); f.put(real("phone", .22, 1.2, 1, .03), 0, .75, wet=.3); f.put(real("phone", .22, .8, 1.03, .004), 1.65, 1, wet=.3); f.put(real("switch", .03, 1, .7), 2.45, .7, wet=.6); q = T(.5); f.put(np.sin(2 * np.pi * 47 * q) * np.sin(np.pi * q / .5), 2.45, .3)
    f.put(np.tanh(2.6 * drop(260, 36, 1.8)), 2.95, 1, wet=.3); f.put(real("mirror", .03, 1, .6), 2.95, .4, wet=.5); t = T(2.1); g = np.minimum(1, t / .05) * np.minimum(1, (2.1 - t) / .02); f.put(warp("neon", 1, 9, 2.1, lambda t: .55 + .75 * (t / 2.1) ** 2) * g * (.7 + .3 * np.sin(2 * np.pi * (7 + 8 * t) * t)), 2.95, .55, wet=.2)
    for k, v in ((1, .3), (1.5, .18), (2.01, .12)): f.put(np.sin(2 * np.pi * np.cumsum(k * (180 + 420 * (t / 2.1) ** 2 + 16 * np.sin(2 * np.pi * 7 * t))) / SR) * g, 2.95, v, pan=np.sin(t * 5) * .5, wet=.6)
    for i in range(16): f.put(real("sword" if i % 3 else "switch", .2 if i % 3 else .03, .35, 1.2 + .05 * i), 3.1 + 1.8 * (i / 16), .1 + .012 * i, pan=rand.uniform(-.7, .7), wet=.4)
    f.put(sweep(2, 250, 7000, lambda t: t ** 2), 3.02, .5, wet=.2); f.put(real("bulb", .02, .4, .7), 5, 1, wet=.5); f.put(drop(140, 40, .9), 5.02, .8, wet=.6); f.done("take-dan", 2.4, 4200, .8, 0, hit=0)
def take_voice(d):  # water fills everything. Down there only a heart is left
    f = Film(d, 7.6); t = T(4.6); w = np.interp(t, (0, .4, 2.6, 3.4, 4.6), (0, .7, 1, .45, 0)); x = bed("rain", 24, 4.6, .6); under = np.clip((t - .8) / 2.2, 0, 1); x = S.low(x, 2600) * (1 - under) + S.low(x, 420) * under * 2; f.put(x * w, 0, .5, wet=.3)
    for a, b, k, v in ((.5, 3.9, .8, .5), (1.6, 11.2, .7, .55), (2.6, 17.2, .6, .5), (3.8, 5.4, .5, .35)): f.put(S.low(real("bubbles", b, 1.6, k, .5), 1800), a, v, pan=rand.uniform(-.5, .5), wet=.5)
    q = T(3.4); f.put(S.low(rand.normal(size=len(q)), 90) * np.sin(np.pi * q / 3.4), 2.4, 1.4); f.put(np.sin(2 * np.pi * 2950 * q) * np.sin(np.pi * q / 3.4) ** 2, 2.5, .03); f.put(drop(70, 30, 2.4, .5), 3.1, .5, wet=.5)
    for a, v in ((3.7, .8), (4.75, .65), (4.75 + 4 * .3109, .3), (4.75 + 6 * .3109, .45)): heartbeat(f, a, v)  # its song has nothing before the drop that could rise, so the heart goes on
    f.done("take-voice", 3, 2600, .66, 0, hit=0)
def take_jujutsu(d):  # nobody is there. Four cuts, then a storm of them, and the pieces fall
    f = Film(d, 6.7); t = T(3.9); f.put(string(46.2, 3.9, .02, 500), 0, .3, wet=.7); f.put(string(49, 3.2, .02, 500), .7, .25, wet=.7); f.put(np.sin(2 * np.pi * 38 * t) * (t / 3.9), 0, .4)
    b = 60 / 185
    for i, a in enumerate([3.85 - n * b for n in (9, 7, 5, 4)]):
        p = (-.5, .5, -.3, .3)[i]; f.put(sweep(.16, 900, 7000, lambda t: t ** 2), a - .16, .3, pan=p); f.put(real("sword", .2, .7, (1, 1.15, .9, 1.05)[i]), a, .8, pan=p, wet=.4); f.put("sig-cut", a, .5, (.8, .95, .7, .85)[i], -p, .3); f.put(np.tanh(2 * drop(210, 40, .9)), a, .75, wet=.25)
    for i in range(30): a = 3.85 - 3 * b + i * b / 10; f.put(real("sword", .2, .22, .9 + rand.random() * .9), a, .22 + .008 * i, pan=rand.uniform(-.9, .9), wet=.25); (i % 3 == 0) and (f.put("sig-cut", a, .22, .7 + rand.random() * .6, rand.uniform(-.8, .8), .2), f.put(drop(190, 60, .3), a, .4))
    f.put(brass(36.7, 1.1, 900), 2.9, .8, wet=.3); f.put(np.tanh(2.6 * drop(230, 28, 2.2, .14)), 3.85, 1.1, wet=.3); [f.put(real("stones", b, .9, .8), 3.95 + i * .16, .4 - .08 * i, pan=(-.5, .5)[i % 2], wet=.5) for i, b in enumerate((1.68, 6.18, 10.08))]; f.done("take-jujutsu", 2.2, 3800, .82, 0, hit=0)
def take_naruto(d):  # a gong, and then wings, more and more of them
    f = Film(d, 7); f.put("sig-gong", .02, .7, .7, wet=.6); f.put(taiko(.6), .02, .8, wet=.5); t = T(4.6); f.put(string(110, 4.6, .012, 900), .2, .16, pan=-.4, wet=.8); f.put(string(116.5, 4, .012, 900), .8, .16, pan=.4, wet=.8); f.put(sweep(4.2, 180, 900, lambda t: np.sin(np.pi * t) ** 1.2), .3, .3, wet=.4)
    for i in range(30): q = i / 30; a = 1.05 + 3.3 * q ** .8; f.put(real("pigeon", .05, rand.uniform(.7, 1.5), rand.uniform(.55, .85), .4), a, .2 + .42 * q, pan=rand.uniform(-.9, .9), wet=.3)
    for i, a in enumerate((1.6, 2.35, 3, 3.5, 3.9)): f.put(taiko(.62 + .05 * i), a, .45 + .1 * i, pan=(-.3, .3)[i % 2], wet=.5)
    f.put(sweep(1.5, 220, 4200, lambda t: np.sin(np.pi * t ** 1.6) ** 1.3), 3.3, .8, wet=.3); f.put(np.tanh(2 * drop(150, 32, 1.6)), 4.75, .6, wet=.7); f.done("take-naruto", 2.8, 3600, .8, 0, hit=0)
def take_slayer(d):  # it catches fire. In the end there is only a wind bell left
    f = Film(d, 7); f.put(sweep(.9, 300, 3800, lambda t: np.sin(np.pi * t ** .5) ** 1.6), .05, .7, pan=-.4, wet=.2); f.put(drop(130, 45, .8), .12, .5); t = T(4.9); k = np.interp(t, (0, .3, 2.6, 3.9, 4.9), (0, .3, .8, 1, 0))
    for p, a in ((-.6, .2), (.6, 3)): f.put(bed("fire", a, 4.9, 1 if p < 0 else .85) * k, .05, .55, pan=p, wet=.12)
    f.put(burning(4.4, lambda t: np.minimum(1, t * 2) * t ** .8 * np.minimum(1, (1 - t) * 6)), .1, .8, wet=.15)
    for i in range(26): a = .5 + 3.6 * (i / 26) ** .7; f.put(tick(1, 5200), a, 1 + rand.random(), pan=rand.uniform(-.8, .8), wet=.25); (i % 5 == 2) and f.put(real("stones", 3.08, .3, 1.5), a, .3, pan=rand.uniform(-.7, .7), wet=.3)
    f.put(sweep(1.9, 160, 2600, lambda t: np.sin(np.pi * t ** 2) ** 1.3), 2.6, .9, wet=.3); f.put(drop(120, 34, 1.6), 4.15, .7, wet=.5); f.put(real("chimeb", .08, 1.5, .9), 4.75, .3, wet=1.1); f.done("take-slayer", 2.6, 4200, .78, 0, hit=0)
def take_sao(d):  # five hits and an alarm. Then half a second of nothing, and everything breaks
    f = Film(d, 6.7)
    for i, a in enumerate((.55, 1.2, 1.75, 2.2, 2.6)): f.put(np.tanh(2.2 * drop(220, 44, .7)), a, .75 + .06 * i, wet=.2); f.put(real("sword", .22, .4, 1.1 + i * .06), a, .4, pan=(-.4, .4)[i % 2], wet=.3); f.put(glass(.4), a, .16, pan=(.4, -.4)[i % 2], wet=.3)
    for i in range(6): t = T(.09); f.put(np.sin(2 * np.pi * 1245 * t) * np.sin(np.pi * t / .09) ** .4, 1.86 + i * .125, .2, wet=.25)  # nearly out
    t = T(1.1); f.put(np.sin(2 * np.pi * 311 * t) * np.exp(-t * 3), 2.62, .25, wet=.8); f.put(sweep(.4, 800, 7000, lambda t: t ** 3), 2.65, .3)
    f.put(np.tanh(2.2 * drop(240, 38, 1.6)), 3.05, .8, wet=.3)
    for i in range(16): a = 3.05 + .5 * rand.random() * (i > 2); f.put(glass(.85), a, .55 if i < 3 else .3, pan=rand.uniform(-.9, .9), wet=.5)
    for i in range(22): f.put(bell(1568 * 2 ** (rand.random() * 1.5), .8), 3.1 + 1.3 * (i / 22) ** 1.2, .12 * (1 - i / 26), pan=rand.uniform(-.9, .9), wet=.8)
    f.done("take-sao", 2.4, 5600, .8, 0, hit=0)
def take_bebop(d):  # six shots with a swing to them, the page falls over, and the last shell rolls
    f = Film(d, 6.8); [f.put(cymbal(.5), a, .14, pan=.45, wet=.2) for a in (.07, .5, .72, 1.15, 1.59, 2.02, 2.46, 2.89)]; [f.put(pluck(n), a, .7, wet=.15) for n, a in ((55, .07), (65.4, .72), (73.4, 1.59), (77.8, 2.46))]
    for i, a in enumerate((.5, 1.15, 1.37, 2.02, 2.24, 2.89)): p = (-.4, .4, .6, -.6, 0, .25)[i]; f.put(real("magnum", .03, 1.1 + .6 * (i > 4), (1.12, .98, 1.2, .94, 1.16, .84)[i]), a, .85, pan=p, wet=.35); f.put(np.tanh(2 * drop(230, 50, .6)), a, .7); f.put(real("stones", 1.68, .4, 1.5), a + .03, .3, pan=-p, wet=.3)
    f.put(sweep(.6, 150, 900, lambda t: t ** 2), 3.52, .8, wet=.2); f.put(np.tanh(2.4 * drop(170, 34, 1.3)), 4.12, 1, wet=.35); f.put(real("stones", 6.18, .9, .7), 4.13, .5, wet=.4)
    for i, a in enumerate((4.42, 4.65, 4.78, 4.85)): f.put(bell(2350 + 90 * i, .5), a, .22 - .045 * i, pan=.2 + .1 * i, wet=.4)
    f.done("take-bebop", 2, 5200, .8, 0, hit=0)
def take_chain(d):  # four bites, each with a chain that rattles before it, and then the big one
    f = Film(d, 6.6); t = T(3.85); f.put(S.low(np.sin(2 * np.pi * 34 * t) * (1 + .6 * np.sin(2 * np.pi * 21 * t)), 300) * (.3 + t / 5), 0, .5)
    for i, a in enumerate((.95, 1.75, 2.4, 2.9, 3.85)):
        big = i == 4; p = (.6, -.6, .5, -.4, 0)[i]; n = 16 if big else 8; s = .6 if big else .36; [f.put(real("typewriter", (.15, .95, 1.83)[k % 3], .08, .6), a - s + k * s / n, .3 + .3 * k / n, pan=p, wet=.2) for k in range(n)]
        f.put(sweep(s, 200, 1500, lambda t: t ** 2), a - s, .5, pan=p); f.put(real("swordcut", .11, .5, .6 - .1 * big), a, .8, pan=p, wet=.3); f.put(real("stones", (1.68, 6.18, 10.08)[i % 3], .8, .65), a, .7, pan=-p, wet=.3); f.put(np.tanh(2.6 * drop(210 + 40 * big, 42 - 14 * big, .7 + 1.5 * big)), a, .85 + .25 * big, wet=.25)
        not big and [f.put(tick(1, 8000), a + .02 + rand.random() * .3, .8, pan=rand.uniform(-.8, .8), wet=.3) for _ in range(9)]
    f.put(roar(1.1), 2.95, .3, wet=.4); f.put(brass(38.9, .8, 700), 3.1, .5, wet=.4); f.done("take-chain", 1.9, 4400, .8, 0, hit=0)
def take_ghoul(d):  # a finger cracks, four stabs, and then everything gets dragged away
    f = Film(d, 6.9); [f.put(real("stones", 3.08, .12, 2.2), a, .5, pan=.3, wet=.5) for a in (.45, .52, .62)]; t = T(3.9); f.put(S.low(rand.normal(size=len(t)), 160) * (t / 3.9), 0, .4, wet=.4); f.put(string(622, 2.1, .02, 3200), 1.3, .1, pan=-.5, wet=.8); f.put(string(659, 1.9, .02, 3200), 1.5, .1, pan=.5, wet=.8)
    for i, a in enumerate((1.05, 1.65, 2.1, 2.4)): p = (-.6, .6, .5, -.5)[i]; f.put(sweep(.12, 500, 5000, lambda t: t ** 2), a - .12, .5, pan=p); f.put(real("swordcut", .11, .6, .8 + .05 * i), a, .8, pan=p, wet=.35); f.put(glass(.6), a, .3, pan=-p, wet=.4); f.put(np.tanh(2.3 * drop(220, 40, .9)), a, .85, wet=.25); f.put(piano((233.1, 220, 207.7, 196)[i], 1.6), a, .3, wet=.9)
    [f.put(real("stones", 3.08, .2, .9 + rand.random()), 2.7 + i * .06, .1 + .03 * i, pan=rand.uniform(-.8, .8), wet=.3) for i in range(11)]
    f.put(sweep(.62, 5200, 180, lambda t: np.sin(np.pi * t ** .8)), 3.35, 1, wet=.3); f.put(roar(.7), 3.33, .35, wet=.4); f.put(np.tanh(2.5 * drop(170, 28, 2, .16)), 3.95, 1, wet=.5); f.put(piano(110, 2.4), 4.05, .3, wet=1); f.done("take-ghoul", 2.5, 4600, .8, 0, hit=0)
def take_mob(d):  # a hum that climbs, half a second of nothing, and then all of it at once
    f = Film(d, 7.4); t = T(3.95); up = t / 3.95; ph = np.cumsum(46 * 2 ** (2.4 * up ** 2)) / SR; f.put(np.tanh(1.6 * np.sin(2 * np.pi * ph) * (1 + .5 * np.sin(2 * np.pi * np.cumsum(3 + 15 * up ** 2) / SR))) * up ** 1.2 * np.minimum(1, (3.95 - t) / .02), 0, .5, pan=np.sin(t * 5 * up) * .6, wet=.3)
    for i in range(26): q = i / 26; a = .3 + 3.55 * q ** .7; f.put(bell(392 * 2 ** ((0, 3, 5, 7, 10)[i % 5] / 12 + int(q * 3)), .7), a, .1 + .12 * q, pan=np.sin(i * 1.3) * .8, wet=.7); (i % 3 == 0) and f.put(real("stones", 3.08, .3, .8 + rand.random()), a, .25, pan=rand.uniform(-.8, .8), wet=.4)
    f.put(sweep(1.45, 200, 7500, lambda t: t ** 2.4), 2.5, .9); f.put(np.sin(2 * np.pi * 2093 * T(.45)) * T(.45) / .45, 4.03, .07, wet=.4)
    f.put(np.tanh(2.8 * drop(260, 25, 2.6, .17)), 4.5, 1.1, wet=.4); f.put(real("thunder", .1, 2.4, 1.1), 4.52, .6, wet=.4); f.put(cymbal(2.6), 4.5, .5, wet=.4); [f.put(bell(784 * 2 ** (rand.random() * 1.8), 1), 4.55 + i * .05, .16 * (1 - i / 16), pan=rand.uniform(-.9, .9), wet=.8) for i in range(14)]; f.done("take-mob", 2.2, 5200, .8, 0, hit=0)
def rip(s, v=1.): n = int(s * SR); g = np.repeat(rand.random(n // 180 + 1) ** 2.2, 180)[:n]; x = noise(s, 9000) - noise(s, 1100); return x / np.abs(x).max() * (.25 + g) * np.sin(np.pi * T(s) / s) ** .35 * v  # paper that tears, fibre by fibre
def take_spy(d):  # somebody types over every word, and then a shredder eats it
    f = Film(d, 6.8)
    for i, a in enumerate((.45, .6, .75, .9, 1.05, 1.32, 1.47, 1.62, 1.77, 1.92)): f.put(real("typewriter", (.15, .95, 1.83, 2.28, 2.88, 3.23, 3.73, 4.43, 4.83, 5.63)[i], .16, .85), a, .8, pan=(-.4, .4)[i % 2] * .7, wet=.2); f.put(drop(170, 60, .3), a, .4)
    f.put(real("typebell", .03, 1.1), 1.17, .22, wet=.4); f.put("impactPlate_heavy_002", 2.32, .6, .7, wet=.3); f.put(np.tanh(2 * drop(150, 40, .8)), 2.34, .7)
    s = 1.95; t = T(s); hz = np.interp(t, (0, .2, 1.5, 1.95), (40, 118, 104, 30)); m = np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(hz) / SR) + .8 * np.sin(2 * np.pi * np.cumsum(hz * 2.98) / SR)); e = np.interp(t, (0, .1, 1.5, 1.95), (0, 1, .9, 0)); f.put(S.low(m, 2600) * e, 2.4, .32, wet=.12); f.put(noise(s, 5200) * e * (1 + .5 * np.sin(2 * np.pi * 31 * t)), 2.4, .22, wet=.12)
    f.put(rip(1.45), 2.52, .6, pan=-.3, wet=.1); f.put(rip(1.45), 2.55, .6, pan=.3, wet=.1); f.put(sweep(.9, 2600, 500, lambda t: np.sin(np.pi * t)), 3.9, .35, wet=.4); f.done("take-spy", 1.8, 4600, .78, 0, hit=0)
def take_kagu(d):  # two sides that take turns: one low, one high, faster and faster. Then it's mate
    f = Film(d, 6.7)
    for i, a in enumerate((.55, 1.25, 1.85, 2.35, 2.75, 3.07, 3.32, 3.52, 3.68, 3.82)):
        b = i % 2; p = .55 if b else -.55; f.put(taiko(.75 + .03 * i), a, .7, pan=p * .5, wet=.3); f.put(piano((98, 103.8)[b] * (1, 2)[b], .9), a, .35, pan=p, wet=.5); f.put(string((196, 207.7)[b], .5, .02, 2600), a, .22, pan=p, wet=.4)
        for k in range(9): f.put(real("cassette", 3.62, .1, 1.2 + rand.random() * .5), a + .02 + k * .034 * (1 - i * .05), .2, pan=p * (1 - k / 5), wet=.15)  # the tiles turn over
    f.put(sweep(1.3, 200, 5200, lambda t: t ** 2.4), 2.75, .7); f.put(np.tanh(2.5 * drop(210, 30, 2, .15)), 4.05, 1.05, wet=.4); f.put(piano(49, 2.4), 4.05, .6, wet=.7); f.put(cymbal(1.8, 6000), 4.05, .3, wet=.4); f.done("take-kagu", 2, 4600, .8, 0, hit=0)
def take_bocchi(d):  # a hum, then feedback that howls louder and louder, and the plug gets pulled
    f = Film(d, 6.7); s = 4.05; t = T(s); up = t / s; f.put(np.tanh(3 * np.sin(2 * np.pi * 50 * t) + np.sin(2 * np.pi * 150 * t)) * np.minimum(1, t / .3) * (.35 + .4 * up), 0, .3, wet=.15); f.put(real("ampjack", .3, .5), .1, .4, wet=.3)
    for i, (hz, a) in enumerate(((329.6, 1.5), (493.9, 1.95), (740, 2.5), (1318.5, 3.05))):
        q = T(s - a); v = np.sin(2 * np.pi * np.cumsum(hz * (1 + .006 * np.sin(2 * np.pi * 5.3 * q + i) + .02 * (q / q[-1]) ** 3)) / SR); f.put(S.low(np.tanh((1.5 + 5 * q / q[-1]) * v), 4200) * (q / q[-1]) ** 1.5, a, .26 - .03 * i, pan=(-.6, .6, -.3, .3)[i], wet=.35)
    f.put(S.low(np.tanh(6 * (np.sin(2 * np.pi * 82.4 * t) + .8 * np.sin(2 * np.pi * 123.5 * t) + .5 * np.sin(2 * np.pi * 164.8 * t))), 2800) * np.interp(t, (0, 1.9, 2.2, 4.05), (0, 0, .35, 1)), 0, .3, wet=.2)
    f.put(real("ampjack", .3, .6, .8), 4.04, .9, wet=.3); f.put(np.tanh(3 * drop(190, 38, .9)), 4.05, .9, wet=.3); f.put(tick(1, 8000), 4.05, 1.4); f.done("take-bocchi", 1.8, 4400, .78, 0, hit=0)
def take_mai(d):  # snow makes everything quiet. Now and then a bell, and at the end nobody
    f = Film(d, 7.6); f.put(sweep(5.4, 260, 800, lambda t: np.sin(np.pi * t) ** .8), .2, .28, wet=.5); t = T(5.2); f.put(string(220, 5, .01, 1300), .5, .13, pan=-.4, wet=.9); f.put(string(329.6, 4.2, .01, 1300), 1.4, .11, pan=.4, wet=.9)
    for i in range(12): a = .75 + 2.7 * ((i * .618 + .11) % 1); f.put(bell((880, 987.8, 1318.5, 1480, 1174.7)[i % 5], 1.4), a, .15, pan=np.sin(i * 2) * .7, wet=.9); f.put(sweep(.4, 3800, 700, lambda t: np.sin(np.pi * t)), a, .1, pan=np.sin(i * 2) * .7, wet=.5)
    for n, a in ((220, 3.65), (261.6, 3.85), (329.6, 4.05), (493.9, 4.4)): f.put(piano(n, 2.6), a, .33, wet=.9)
    [f.put(bell(1760 * 2 ** (-i / 6), .8), 4.8 + i * .11, .1, pan=(-.4, .4)[i % 2], wet=.9) for i in range(7)]; f.put(piano(110, 2), 5.6, .28, wet=1); f.done("take-mai", 2.8, 4200, .4, 0, hit=0)
def take_girl(d):  # one long tear, two short ones, and a low piano
    f = Film(d, 7.1); f.put(string(110, 3, .012, 900), .1, .16, pan=-.4, wet=.8); f.put(string(130.8, 2.6, .012, 900), .5, .14, pan=.4, wet=.8); f.put(piano(110, 2.4), .15, .35, wet=.8); f.put(rip(1.12), .94, 1, pan=np.linspace(-.25, .25, int(1.12 * SR)), wet=.2); f.put(drop(110, 40, 1), 2.05, .6, wet=.4); f.put(piano(103.8, 2.4), 2.05, .4, wet=.8)
    f.put(rip(.34), 2.62, 1, pan=-.35, wet=.2); f.put(drop(120, 42, .7), 2.68, .5, wet=.3); f.put(rip(.3), 3.12, 1, pan=.35, wet=.2); f.put(drop(125, 40, .8), 3.18, .6, wet=.3); f.put(piano(98, 2), 3.18, .35, wet=.8)
    [f.put(rip(.12, .5), 3.7 + i * .13, .3, pan=rand.uniform(-.8, .8), wet=.4) for i in range(7)]; f.put(sweep(1.2, 1500, 260, lambda t: np.sin(np.pi * t)), 3.6, .4, wet=.5); f.put(piano(82.4, 2.6), 4.5, .4, wet=1); f.done("take-girl", 2.4, 4000, .58, 0, hit=0)
def take_doll(d):  # a camera that gets faster, and every flash is one note higher
    f = Film(d, 6.5); snaps = (.7, 1.45, 2.05, 2.55, 2.95, 3.25, 3.48, 3.66, 3.8, 3.92)
    for i, a in enumerate(snaps):
        g = a - (snaps[i - 1] if i else 0); g > .3 and [f.put(np.sin(2 * np.pi * 2640 * T(.05)) * np.sin(np.pi * T(.05) / .05), a - .2 + k * .08, .12, wet=.2) for k in (0, 1)]
        f.put(shutter(i), a, .95, pan=(-.3, .3)[i % 2], wet=.25); f.put(drop(210, 70, .35), a, .45); f.put(bell(784 * 2 ** ((0, 2, 4, 7, 9, 12, 14, 16, 19, 21)[i] / 12), 1.1), a, .2, pan=(.4, -.4)[i % 2], wet=.7); f.put(sweep(.3, 1500, 8000, lambda t: (1 - t) ** 2), a, .22, wet=.4)
    f.put(sweep(1.1, 400, 8000, lambda t: t ** 2.5), 2.95, .7); f.put(shutter(2), 4.05, 1, wet=.4); f.put(np.tanh(2 * drop(200, 36, 1.6)), 4.05, .9, wet=.4); f.put(cymbal(2), 4.05, .35, wet=.4); chime(f, 4.1, 1568, 7, .06, .1); f.done("take-doll", 2.2, 5600, .8, 0, hit=0)
def take_hori(d):  # the last bell of the day, and wind that comes three times
    f = Film(d, 7.3)
    for i, n in enumerate((659.3, 523.3, 587.3, 392)): f.put(bell(n, 1.6), .1 + i * .5, .24, pan=-.3, wet=.9)
    for a, m, e, v in ((.6, 1.5, 2.1, .7), (2.1, 2.85, 3.4, .95), (3.3, 4.15, 5.3, 1.25)): k = (m - a) / (e - a); f.put(sweep(e - a, 220, 1700, lambda t: np.sin(np.pi * np.where(t < k, t / k * .5, .5 + (t - k) / (1 - k) * .5)) ** 1.5), a, v, pan=np.linspace(.7, -.5, int((e - a) * SR)), wet=.3); [f.put(sweep(.22, 200, 900, lambda t: np.sin(np.pi * t)), a + .3 + j * .23, .5 * v, pan=.4 - j * .3, wet=.2) for j in range(3)]
    for n, a in ((261.6, 2.2), (329.6, 2.5), (392, 2.8), (587.3, 3.2), (523.3, 4.2)): f.put(piano(n, 2), a, .24, wet=.8)
    f.put(drop(90, 36, 1.6, .2), 4.2, .5, wet=.5); f.done("take-hori", 2.6, 4200, .5, 0, hit=0)
def take_smoke(d):  # seven things over the scanner, a shutter that slams, and one breath in the dark
    f = Film(d, 7); t = T(2.8); f.put(np.tanh(2 * np.sin(2 * np.pi * 100 * t)) * np.interp(t, (0, .2, 2.6, 2.62, 2.7, 2.72, 2.8), (0, 1, 1, .2, 1, .1, 0)), 0, .05, wet=.2)
    for i, a in enumerate((.55, .95, 1.3, 1.62, 1.92, 2.2, 2.46)): q = T(.11); f.put((np.sin(2 * np.pi * 2093 * q) + .3 * np.sin(2 * np.pi * 4186 * q)) * np.minimum(1, q / .004) * np.minimum(1, (.11 - q) / .01), a, .3, pan=(-.25, .25)[i % 2], wet=.3); f.put(drop(150, 60, .25), a, .3)
    [f.put(real("switch", .03, .3), a, .4, wet=.4) for a in (2.62, 2.78)]
    for i in range(20): a = 2.95 + .78 * (i / 20) ** .8; f.put("impactPlate_heavy_002", a, .12 + .012 * i, 1.7 + rand.random() * .5, rand.uniform(-.6, .6), .2); f.put(noise(.07, 5000) * np.exp(-T(.07) / .02), a, .5, pan=rand.uniform(-.6, .6), wet=.2)
    f.put("impactPlate_heavy_002", 3.75, 1, .6, wet=.4); f.put(np.tanh(2.4 * drop(180, 32, 1.6)), 3.75, 1, wet=.35); f.put("fgt-slam3", 3.76, .4, .7, wet=.3)
    f.put(sweep(.8, 900, 3200, lambda t: np.sin(np.pi * t)), 4.35, .22, wet=.5); f.put(burning(.8, lambda t: np.sin(np.pi * t)), 4.35, .2, wet=.2); f.done("take-smoke", 2, 4400, .8, 0, hit=0)


# ---- the six stages of the big songs without a film (js/bigstage.js). They begin at the drop, so the song is already there: one hit, and then only what's in the picture. No melody
def stage_hype(d):  # the whole place goes off: fire, a boom, and thousands of people
    f = Film(d, 5.2); f.put(drop(190, 30, 2, .09), 0, 1.1, wet=.25); f.put("fgt-slam3", 0, .5, .75, wet=.3); f.put("fgt-boom2", 0, .5, .7, wet=.3); f.put(cymbal(2.6, 7000), 0, .16, wet=.4)
    for a, p in ((.02, -.8), (.06, .8), (.11, -.35), (.15, .35)): f.put(sweep(1.1, 2600, 260, lambda t: np.exp(-t * 4.2) * np.minimum(1, t / .015)), a, .5, pan=p, wet=.25); f.put(real("fire", 3 + a * 20, 1.1), a, .16, pan=p)
    f.put(crowd(5, .22), .05, .62, pan=-.25, wet=.35); f.put(crowd(4.7, .3), .14, .5, 1.05, pan=.35, wet=.35); f.done("stage-hype", 1.7, 5200, .62, 0, hit=0)
def stage_sad(d):  # a switch, a lamp that hums, and rain on a window
    f = Film(d, 5.4); f.put(real("switch", .03, .3), 0, .8, .8, wet=.35); f.put(drop(95, 40, 1.6), 0, .75, wet=.5); t = T(1.2); f.put(np.tanh(2 * np.sin(2 * np.pi * 100 * t)) * np.interp(t, (0, .02, .08, .1, .2, .26, .3, .5, 1.2), (0, 1, 1, .1, .1, 1, .1, .6, 0)), .02, .05, wet=.3)
    for a, p, r in ((12, -.6, 1), (31, .6, .94)): x = bed("rain", a, 5.2, r); f.put(x * np.minimum(1, T(5.2)[:len(x)] / .5), .05, .2, pan=p)
    for i in range(15): a = .5 + 4.2 * rand.random(); f.put(bell(1300 + 1500 * rand.random(), .16), a, .022, pan=rand.uniform(-.9, .9), wet=.7)
    f.done("stage-sad", 2.6, 4200, .46, 0, hit=0)
def stage_eerie(d):  # something enormous breathes in a room that's too large
    f = Film(d, 5.4); f.put(drop(82, 27, 2.6, .12), 0, 1.1, wet=.6); f.put(whole("susCymb1_bow_7")[:int(3.6 * SR)] / np.abs(whole("susCymb1_bow_7")).max(), .1, .22, .6, pan=-.4, wet=.8); f.put(whole("susCymb1_bow_17")[:int(3.6 * SR)] / np.abs(whole("susCymb1_bow_17")).max(), 1.5, .16, .5, pan=.5, wet=.8)
    f.put(real("tomb", 1.2, 4.2, .7), .2, .3, wet=.5)
    for a, s in ((.6, 1.5), (3, 1.7)): f.put(sweep(s, 320, 900, lambda t: np.sin(np.pi * t) ** 2), a, .34, pan=.2, wet=.7)
    f.done("stage-eerie", 3.4, 2600, .5, 0, hit=0)
def stage_playful(d):  # a spring, a slap of glue, and a handful of bells
    f = Film(d, 3); f.put(drop(170, 55, .5), 0, .9); t = T(.5); f.put(np.sin(2 * np.pi * np.cumsum(240 + 130 * np.exp(-t * 6) * np.sin(2 * np.pi * 13 * t)) / SR) * np.exp(-t * 7), .02, .32, wet=.15); f.put("impactSoft_heavy_003", 0, .7, 1.2, wet=.1); f.put(noise(.09, 7000) * np.exp(-T(.09) / .02), 0, .8)
    for i, k in enumerate((0, 4, 7, 12, 16, 19)): f.put(note("glock", 1046.5 * 2 ** (k / 12), .8), .06 + i * .045, .13, pan=(-.5, .5)[i % 2], wet=.3)
    f.put("chips-handle-1", .3, .3, 1.3, pan=.4, wet=.1); f.done("stage-playful", .9, 8000, .56, 0, hit=0)
def stage_epic(d):  # war drums, horns, and the wind on top of a mountain
    f = Film(d, 5.4); f.put(drop(170, 26, 3, .13), 0, 1.2, wet=.45); f.put(hit(HUGE, 2.6, .8), 0, .8, wet=.5); f.put("fgt-thunder", .02, .5, .7, wet=.4); f.put(cymbal(3.4, 5200), 0, .22, wet=.5); f.put(sweep(2.6, 180, 1500, lambda t: np.sin(np.pi * t ** .6) ** 1.5), .05, .5, pan=-.2, wet=.4)
    f.put(brass(36.7, 2.6, 800), 0, .5, wet=.6); x = bed("grass", 20, 5, .62); f.put(x * np.interp(T(5)[:len(x)], (0, 1.2, 3.8, 5), (0, 1, .8, 0)), .1, .26, pan=.3, wet=.3); f.done("stage-epic", 3.2, 3400, .64, 0, hit=0)
def stage_soft(d):  # paper lanterns that catch fire one by one, wind chimes, still water
    f = Film(d, 5.4); f.put(drop(88, 42, 1.4), 0, .55, wet=.5); w = whole("windchimes_slowAsc1"); f.put(w[:int(4.6 * SR)] / np.abs(w).max(), .02, .24, pan=-.3, wet=.7)
    for i in range(7): a = .02 + i * .24; f.put(sweep(.55, 500, 1500, lambda t: np.sin(np.pi * t ** .5) ** 2), a, .2, pan=(-.6, .5, -.2, .7)[i % 4], wet=.4)
    x = bed("bubbles", 6, 4.6, .5); f.put(S.low(x, 900) * np.interp(T(4.6)[:len(x)], (0, 1, 3.6, 4.6), (0, 1, 1, 0)), .3, .09, wet=.4); f.done("stage-soft", 3, 5200, .44, 0, hit=0)



# The stages that come from your own ratings (js/ourstage.js). Three of them already move before the song hits, so their files begin that much earlier (PRE)
def stage_short(d):  # the first 10 comes on: a floodlight, and a big empty hall
    f = Film(d, 5.2); f.put(drop(150, 36, 2.2, .1), 0, 1.1, wet=.4); f.put("sig-gate", 0, .7, .62, wet=.35); f.put(cymbal(2.6, 7000), 0, .22, wet=.5); f.put(brass(55, 1.5, 1300), .02, .4, wet=.5); f.put(sweep(2.4, 300, 2400, lambda t: t ** 2 * (t < .98)), .1, .16, pan=.3, wet=.3); f.done("stage-short", 2.8, 5200, .56, 0, hit=0)
def stage_anthem(d):  # three beams hit each other and hold
    f = Film(d, 5.4); f.put(drop(210, 44, 1.6, .06), 0, 1.1, wet=.35); f.put("fgt-boom2", 0, .8, .9, wet=.35); f.put("sig-blast", 0, .55, .8, pan=-.4, wet=.3); f.put("sig-blast", .03, .5, 1.1, pan=.5, wet=.3); t = T(3.4)
    f.put((np.sin(2 * np.pi * 55 * t) + .5 * np.sin(2 * np.pi * 110.6 * t) + .3 * S.low(rand.normal(size=len(t)), 2200)) * np.interp(t, (0, .1, 2.4, 3.4), (0, 1, .7, 0)) * (.7 + .3 * np.sin(2 * np.pi * 23 * t)), .05, .3, wet=.2); f.done("stage-anthem", 2.4, 5000, .58, 0, hit=0)
def stage_fan(d):  # an old projector starts up in an empty cinema
    f = Film(d, 5.4); f.put(drop(82, 40, 1.6), 0, .8, wet=.6); f.put("impactMetal_heavy_002", 0, .4, .55, wet=.6)
    for i in range(42): f.put(S.low(tick(1, 5200), 3800), .12 + i * .083 + rand.uniform(-.004, .004), .3 * np.interp(i, (0, 6, 30, 42), (.2, 1, .7, 0)), pan=.15, wet=.35)
    f.put("impactSoft_heavy_000", .9, .22, 1.3, pan=-.2, wet=.5); f.put("impactSoft_heavy_000", 1.02, .2, 1.4, pan=.2, wet=.5)
    for i in range(9): f.put(S.low(step(i), 2600), 1.2 + i * .185, .26 * (1 - i / 14), pan=(-1, 1)[i % 2] * (.2 + i * .08), wet=.6)
    x = bed("grass", 20, 5, .5); f.put(S.low(x, 500) * np.interp(T(5)[:len(x)], (0, 1, 3.6, 5), (0, 1, .7, 0)), 0, .2, wet=.5); f.put(string(220, 3.2, .005, 2000, solo=True) * np.interp(T(3.2), (0, 1.2, 3.2), (0, 1, 0)), 1.2, .1, pan=-.2, wet=.7); f.done("stage-fan", 3, 3000, .46, 0, hit=0)
def stage_ours(d):  # a huge hall, and the lights in it go out one after another
    f = Film(d, 4.6); f.put(drop(120, 36, 2, .1), 0, 1, wet=.6); f.put("fgt-boom2", 0, .55, .7, wet=.5); f.put(cymbal(2.2, 5000), 0, .16, wet=.6)
    f.put(sweep(1.9, 1500, 160, lambda t: np.sin(np.pi * t ** .5) ** 1.3), .1, .3, pan=-.2, wet=.5); t = T(1.9); f.put(np.sin(2 * np.pi * (150 * t - 28 * t ** 2)) * np.sin(np.pi * t / 1.9), .1, .16, wet=.5)
    for i in range(20): f.put(tick(1, 3600), .22 + 1.4 * (i / 20) ** .8, .3 * (1 - i / 34), pan=(-1, 1)[i % 2] * (.95 - i * .04), wet=.55)
    f.done("stage-ours", 3.2, 3400, .5, 0, hit=0)
def stage_same(d):  # reels that spin, and all of them stop at once
    f = Film(d, 5); h = 1.5
    for r, hz in enumerate((13, 17, 21)):
        t = 0.
        while t < h - .03: f.put(tick(1, 7000), t, .3 + .3 * t / h, pan=(-.6, 0, .6)[r], wet=.12); t += 1 / (hz * (1.45 - .3 * t / h)) * (1 + .9 * (t / h) ** 4)
    f.put(sweep(h, 200, 1800, lambda t: t ** 2), 0, .3, wet=.2)
    for i, p in enumerate((-.6, 0, .6)): f.put("impactMetal_heavy_002", h + i * .004, .7, .7 + i * .08, pan=p, wet=.25); f.put("sig-gate", h + i * .003, .5, .9, pan=p, wet=.2)
    f.put(drop(170, 46, 1.2, .05), h, 1.2, wet=.25); f.put(cymbal(2, 7000), h, .25, wet=.4)
    for k in (0, 7, 12): f.put(bell(523.25 * 2 ** (k / 12), 2), h + .03, .13, pan=(k - 6) / 12, wet=.5)
    f.done("stage-same", 1.8, 6000, .5, .6, hit=h)
def stage_split(d):  # paper tears slowly, and then all the way through
    f = Film(d, 5); h = .9; f.put(rip(h, .5) * np.linspace(.15, 1, int(h * SR)) ** 1.5, 0, .5, pan=.1, wet=.15); f.put(sweep(h, 120, 900, lambda t: t ** 2), 0, .4)
    f.put(rip(.55), h, .8, pan=-.5, wet=.25); f.put(rip(.5), h + .02, .8, .85, pan=.5, wet=.25); f.put(drop(190, 38, 1.5, .06), h, 1.2, wet=.3); f.put("fgt-slam2", h, .8, .8, wet=.3); f.put("fgt-stone", h + .05, .3, .7, wet=.3); f.done("stage-split", 1.8, 5000, .4, .6, hit=h)
def stage_banned(d):  # three strips of tape snap tight, and a stamp comes down
    f = Film(d, 4.6); h = 1.4
    for i, a in enumerate((.35, .7, 1.05)): f.put(rip(.26, .6) * np.linspace(.3, 1, int(.26 * SR)), a - .26, .42, 1 + .1 * i, pan=(-.7, .7, -.3)[i], wet=.1); f.put("impactPlank_medium_003", a, .65, 1.5 - .15 * i, pan=(-.4, .4, 0)[i], wet=.2); f.put(drop(210, 90, .25, .03), a, .5)
    f.put(sweep(.2, 300, 2500, lambda t: t ** 2), h - .2, .4); f.put(np.tanh(2.2 * drop(150, 34, 1.6, .06)), h, 1.1, wet=.3); f.put("impactWood_heavy_000", h, .9, .55, wet=.3); f.put("fgt-slam3", h, .8, .7, wet=.35); f.put("impactPlate_heavy_001", h, .5, .6, wet=.4); f.done("stage-banned", 2, 4200, .5, .66, hit=h)


# ---- the openings (js/openings.js): how a surprise round and an event come in. The times are the ones in there
def tail(s, *v): return np.interp(T(s), *zip(*v))
def hum(f0, f1, s, up=2): t = T(s); return np.sin(2 * np.pi * (f0 * t + (f1 - f0) * t ** 2 / (2 * s))) * (t / s) ** up
def thump(f, at, v=1., hi=170, lo=38, s=1.3): f.put(np.tanh(2.2 * drop(hi, lo, s, .06)), at, .9 * v, wet=.25)
def open_potato(d):  # a fuse that hisses its way around you, and everything catches fire
    f = Film(d, 3.4); h = 1.12; n = int(h * SR); x = noise(h, 9000) - noise(h, 1800); q = np.linspace(0, 1, n); f.put(x / np.abs(x).max() * (.35 + .65 * q) * (.75 + .25 * rand.random(n // 400 + 1).repeat(400)[:n]), 0, .75, pan=np.interp(q, (0, .1, .4, .7, .92, 1), (0, .9, .8, -.8, -.7, 0)), wet=.06)
    for i in range(34): a = h * (i / 34) ** .9; f.put(tick(1, 8000), a, .55 * rand.uniform(.4, 1), rand.uniform(.8, 1.6), pan=np.interp(a / h, (0, .1, .4, .7, .92, 1), (0, .9, .8, -.8, -.7, 0)), wet=.05)
    f.put(sweep(1.5, 200, 1900, lambda t: np.minimum(1, t / .07) * np.exp(-t * 2.4)), h, 1, wet=.2); f.put("sig-blast", h, .5, .7, wet=.3); thump(f, h, .95, 150, 36); f.put(burning(2.1, lambda q: np.interp(q, (0, .15, .7, 1), (.6, 1, .7, 0))), h + .05, .8, wet=.1); f.done("open-potato", 1.2, 4500, .36, .62, hit=h)
def open_blind(d):  # steel shutters: each rattles down and bangs shut, one after another
    f = Film(d, 3.2)
    for i, a in enumerate((.16, .44, .72)):
        p = (-.65, 0, .65)[i]
        for k in range(9): f.put("impactPlate_light_002", max(0, a - .02 + .13 * (k / 9) ** .6), .28 + .05 * k, 1.1 + .04 * k, pan=p, wet=.1)
        b = a + .13; f.put("impactMetal_heavy_00" + str(i), b, .95, .62 + .05 * i, pan=p, wet=.3); f.put("impactPlate_heavy_001", b, .8, .7, pan=p, wet=.3); f.put("sig-gate", b, .6, .7 + .05 * i, pan=p, wet=.2); thump(f, b, .55 + .18 * i, 150, 48, .7); f.put("impactMetal_light_001", b + .08, .3, 1.4, pan=p, wet=.2)
    f.done("open-blind", 1.3, 5000, .6, 0, hit=0)
def open_doors(d):  # three bolts that weigh a ton. Then the vault breathes out
    f = Film(d, 3.4); h = .98
    for i, a in enumerate((.1, .38, .66)):
        for k in range(5): f.put("impactMetal_light_000", a + k * .022, .35, .9 + .05 * k, pan=(-.2, .2, 0)[i], wet=.2)
        b = a + .12; f.put("impactMetal_heavy_001", b, .9, .44 + .05 * i, wet=.4); f.put("impactPlate_heavy_003", b, .7, .5, wet=.4); thump(f, b, .5 + .1 * i, 120, 44, .7)
    f.put(sweep(1.5, 2600, 300, lambda t: np.exp(-t * 2.2) * np.minimum(1, t / .02)), h, .5, wet=.3); t = T(1.9); f.put(np.tanh(2 * sum(np.sin(2 * np.pi * v * t * (1 + .01 * np.sin(2 * np.pi * 3.1 * t))) for v in (41, 62, 97))) * tail(1.9, (0, 0), (.15, 1), (1.3, .7), (1.9, 0)), h, .22, wet=.4)
    for i, n in enumerate((0, 7, 12, 16, 19)): f.put(bell(261.63 * 2 ** (n / 12), 2), h + .06 + i * .07, .15, pan=(i - 2) * .3, wet=.7)
    f.put(hit(("windchimes_asc1",), 1.8), h + .1, .12, wet=.6); f.done("open-doors", 2, 4800, .55, .56, hit=h)
def open_drop(d):  # it falls, breaks through, falls, breaks through, and lands
    f = Film(d, 3.2); A = (.04, .4, .7, .98)
    for i in range(3):
        s = A[i + 1] - A[i]; f.put(sweep(s, 1700 - 300 * i, 260, lambda t: (t / t[-1]) ** 1.5), A[i], .55, wet=.1); t = T(s); f.put(np.sin(2 * np.pi * (760 * t - 700 * t ** 2) * (1 - .14 * i)) * (t / s) ** 1.2, A[i], .13)
        b = A[i + 1]; last = i == 2; f.put("impactMining_00" + str(i), b, .9, .62, wet=.25); f.put("impactPlank_medium_00" + str(i), b, .8, .55, pan=(-.4, .4, 0)[i], wet=.2); f.put("fgt-stone", b + .02, .55, .8 + .1 * i, pan=(.4, -.4, 0)[i], wet=.2); thump(f, b, 1.3 if last else .62, 190, 32 if last else 50, 1.7 if last else .6)
    f.put("fgt-slam3", A[3], 1, .55, wet=.35); f.put("impactPlate_heavy_002", A[3], .6, .45, wet=.4)
    for i in range(9): f.put("impactMining_004", A[3] + .16 + i * .07 + rand.uniform(0, .03), .24 * (1 - i / 11), 1.5 + rand.uniform(0, .7), pan=rand.uniform(-.7, .7), wet=.2)
    f.done("open-drop", 1.5, 4200, .5, .66, hit=A[3])
def open_flip(d):  # a thumb, a coin that sings, and it never lands
    f = Film(d, 3.2); f.put("impactMetal_light_003", .04, .9, 1.35, wet=.3); f.put("chip-lay-2", .04, .7, 1.1); f.put(bell(2093, 1.2), .05, .3, wet=.4); a, k = .1, 0
    while a < 2.75: f.put(S.low(tick(1, 9000), 7000), a, .34 * np.interp(a, (0, .8, 2, 2.75), (.5, 1, .7, .1)), pan=.5 * (-1) ** k, wet=.12); f.put(np.sin(2 * np.pi * 2960 * T(.05)) * np.exp(-T(.05) / .013), a, .13 * np.interp(a, (0, .8, 2, 2.75), (.6, 1, .6, 0)), pan=-.4 * (-1) ** k, wet=.3); a += max(.022, .1 - .12 * a); k += 1
    t = T(2.4); f.put(sum(np.sin(2 * np.pi * v * t) for v in (1480, 2217, 2965)) * (.6 + .4 * np.sin(2 * np.pi * 27 * t)) * tail(2.4, (0, 0), (.5, .8), (1.6, .5), (2.4, 0)), .4, .045, wet=.6); f.put(sweep(.72, 200, 2300, lambda t: t ** 1.4), .04, .4); thump(f, .76, .75, 140, 46, 1); f.put(cymbal(1.8, 9000), .76, .16, wet=.5); f.done("open-flip", 1.6, 7000, .5, 0, hit=0)
def open_power(d):  # everything is sucked in, a breath, and it's twice as strong
    f = Film(d, 3.4); h = .9; f.put(sweep(h, 180, 5200, lambda t: t ** 2.2), 0, .8, wet=.2); f.put(hum(52, 420, h, 1.8), 0, .5); f.put(hum(105, 1250, h, 2.6), 0, .16, wet=.3); f.put("sig-charge", 0, .5, 1.42, wet=.2)
    for i in range(9): f.put(noise(.04, 9000) * np.repeat(rand.random(40) > .5, 45)[:int(.04 * SR)], h * (i / 9) ** .7, .35 + .04 * i, pan=(-1) ** i * .6, wet=.15)
    f.put("fgt-boom2", h, .9, .8, wet=.3); f.put("sig-blast", h, .7, .8, wet=.3); thump(f, h, 1.2, 230, 34, 1.7); f.put(cymbal(2.2, 8000), h, .2, wet=.4); t = T(.4); f.put(sum(np.sin(2 * np.pi * v * (t + .7 * t ** 2)) for v in (330, 495)) * np.sin(np.pi * t / .4) ** .6, h + .1, .2, wet=.4)
    for i, n in enumerate((0, 7, 12)): f.put(bell(659.25 * 2 ** (n / 12), 1.2), h + .4 + i * .02, .16, pan=(i - 1) * .4, wet=.5)
    t = T(1.8); f.put(np.tanh(2 * np.sin(2 * np.pi * 55 * t)) * (.7 + .3 * np.sin(2 * np.pi * 9 * t)) * tail(1.8, (0, 0), (.3, 1), (1.2, .6), (1.8, 0)), h + .1, .2); f.done("open-power", 1.6, 5500, .5, .62, hit=h)
def open_swap(d):  # two cards pulled off the table, steel on steel in the middle, and both land
    f = Film(d, 4.4); f.put("card-shove-1", .02, .8, 1, pan=-.6); f.put("card-shove-3", .1, .8, .9, pan=.6)
    for i, p in enumerate((-.5, .5)): f.put("cards-pack-take-out-1", .43 + .03 * i, .7, 1 + .1 * i, pan=p, wet=.1); f.put(sweep(1.25, 160, 1500, lambda t: np.sin(np.pi * t / 1.25) ** 1.5), .48, .5, .95 + .1 * i, pan=np.linspace(p, -p, int(1.4 * SR)), wet=.15)
    f.put("sig-clash", 1.08, .55, 1.15, wet=.35); f.put(real("sword", 0, .6), 1.09, .3, 1.2, wet=.4); thump(f, 1.1, .55, 160, 60, .5)
    for i, p in enumerate((.35, -.35)): f.put("card-place-" + str(i + 1), 1.75 + .02 * i, 1, .8, pan=p, wet=.15); f.put("impactWood_heavy_00" + str(i), 1.75 + .02 * i, .8, .75, pan=p, wet=.25)
    thump(f, 1.75, 1, 170, 42, 1.1); f.put(cymbal(1.8, 6000), 1.75, .12, wet=.4); f.done("open-swap", 1.2, 5000, .58, 0, hit=0)
def open_bounty(d):  # a scope that ticks from one to the next, finds one, and locks
    f = Film(d, 3.8); h = 1.3
    for i in range(4): a = .12 + i * (h - .18) / 4; f.put("switch_00" + str(i + 1), a + .19, .5, 1.1, pan=(-.6, .5, -.3, .4)[i], wet=.2); f.put(sweep(.2, 500, 2600, lambda t: np.sin(np.pi * t / .2)), a, .28, pan=(-.6, .5, -.3, .4)[i]); f.put(np.sin(2 * np.pi * (880 + 110 * i) * T(.06)) * np.exp(-T(.06) / .025), a + .2, .3, wet=.2)
    f.put(string(110, h, .004, 1800) * np.linspace(0, 1, int(h * SR))[:len(string(110, h, .004, 1800))] ** 2, 0, .35, wet=.4); f.put("impactMetal_heavy_003", h, .9, .8, wet=.35); f.put(real("magnum", .02, .9), h, .55, .85, wet=.35); thump(f, h, 1.15, 200, 34, 1.7)
    for i in range(2): f.put(np.sin(2 * np.pi * 1760 * T(.09)) * np.minimum(1, (.09 - T(.09)) / .01), h + .06 + i * .13, .2, wet=.3)
    f.put(brass(65.4, 1.6, 1100), h + .02, .5, wet=.5); f.put("impactBell_heavy_001", h + .28, .35, 1.1, pan=.2, wet=.4); f.done("open-bounty", 2, 4500, .42, .62, hit=h)
def open_heist(d):  # quiet steps, a line that runs out, and the alarm
    f = Film(d, 3.4); h = 1.12
    for i in range(3): f.put(S.low(step(i * 2), 1800), .04 + i * .16, .35, pan=-.7 + i * .4, wet=.3)
    t = T(.95); f.put(np.sin(2 * np.pi * 61 * t) * tail(.95, (0, 0), (.4, 1), (.95, 1)), 0, .2); f.put("switch_005", .5, .5, .8, pan=.3, wet=.3); f.put(sweep(.26, 900, 4200, lambda t: t ** .6), .5, .5, pan=.35); f.put("impactMetal_light_002", .74, .8, 1.5, pan=.35, wet=.35); f.put("sig-draw", .78, .4, 1.6, pan=.35, wet=.2); f.put(sweep(.34, 700, 5200, lambda t: t ** 1.6), .8, .7, pan=.35)
    t = T(2.1); sq = np.floor(t * 4.8) % 2; ph = 2 * np.pi * np.cumsum(np.where(sq, 740, 587)) / SR; f.put(S.low(np.tanh(4 * np.sin(ph)), 2600) * tail(2.1, (0, 1), (.8, .8), (2.1, 0)), h, .34, wet=.45); thump(f, h, .9, 150, 40, 1.2); f.put("impactBell_heavy_003", h, .5, .7, wet=.4); f.done("open-heist", 1.8, 4500, .42, .55, hit=h)
def open_payday(d):  # paper, more paper, and a till for everybody
    f = Film(d, 3.4)
    for i in range(46): a = 1.0 * (i / 46) ** .7 + rand.uniform(0, .05); f.put(("card-slide-1", "card-slide-3", "card-slide-5", "card-slide-7", "sig-paper0")[i % 5], a, .22 + .3 * i / 46, rand.uniform(1, 1.7), pan=rand.uniform(-.9, .9), wet=.08)
    f.put(sweep(1, 400, 2600, lambda t: t ** 1.6), 0, .3)
    for i, p in enumerate((-.6, 0, .6)): a = .95 + i * .09; f.put("chips-stack-" + str(i + 1), a, .9, 1.1 + .06 * i, pan=p, wet=.12); f.put("chips-handle-" + str(i + 2), a + .02, .6, 1.2, pan=p, wet=.12); f.put(bell(1046.5 * 2 ** ((0, 4, 7)[i] / 12), 1.4), a, .36, pan=p, wet=.4); f.put("impactMetal_light_004", a, .45, 1.6, pan=p, wet=.3); thump(f, a, .4 + .14 * i, 150, 55, .7)
    f.put(real("typebell", .0, 1.2), 1.13, .35, wet=.35); f.done("open-payday", 1.2, 7000, .56, 0, hit=0)
def open_blackout(d):  # five breakers, each lower, and the hum of the room goes with them
    f = Film(d, 3.4); A = [.14 + i * .18 for i in range(5)]
    for v in (100, 200, 300): t = T(1); f.put(np.sin(2 * np.pi * v * t) * np.repeat([1, .8, .6, .4, .2, 0], (int(.14 * SR), *[int(.18 * SR)] * 4, int(.14 * SR) + 9))[:len(t)], 0, .13)
    for i, a in enumerate(A): p = -.8 + .4 * i; f.put("impactMetal_heavy_000", a, .7, .95 - .1 * i, pan=p, wet=.45); f.put("switch_00" + str(i + 1), a, .7, .7, pan=p, wet=.3); f.put(real("switch", .0, .3), a, .5, .8, pan=p, wet=.3); f.put(noise(.09, 8000) * np.repeat(rand.random(90) > .5, 45)[:int(.09 * SR)], a + .01, .3, pan=p, wet=.2); f.put(drop(130 - 12 * i, 60 - 6 * i, .5), a, .5 + .07 * i, wet=.3); f.put("card-place-" + str(i % 4 + 1), a + .15, .4, .8, pan=p, wet=.2)
    t = T(1.9); f.put(np.sin(2 * np.pi * (92 * t - 18 * t ** 2)) * tail(1.9, (0, 1), (.8, .5), (1.9, 0)), A[-1] + .03, .5, wet=.5); f.put(S.low(bed("grass", 22, 2, .5), 420) * tail(2, (0, 0), (.4, 1), (2, 0)), .95, .25, wet=.5); f.done("open-blackout", 2.6, 3200, .56, 0, hit=0)
def open_lights(d):  # after a blackout: the lamp tries three times, and then somebody throws the big switch
    f = Film(d, 4.4); h = 2.0
    for a, n, v in ((.5, .09, .35), (.62, .05, .22), (1.02, .12, .5), (1.42, .07, .35), (1.55, .16, .7)):
        t = T(n); f.put(np.tanh(4 * np.sin(2 * np.pi * 100 * t)) * tail(n, (0, .6), (.02, 1), (n, 0)), a, .5 * v, wet=.25); f.put(noise(.05, 8500) * np.repeat(rand.random(50) > .4, 45)[:int(.05 * SR)], a, .8 * v, wet=.25); f.put("impactMetal_light_000", a, .5 * v, 1.7, wet=.4); f.put("switch_002", a, .7 * v, 1.2, wet=.3)
    f.put(sweep(.42, 90, 1400, lambda t: (t / t[-1]) ** 2), h - .42, .4, wet=.2); f.put(real("switch", .0, .3), h, .9, .6, wet=.35); f.put("impactMetal_heavy_000", h, .9, .7, wet=.45); thump(f, h, 1.1, 170, 42, .9)
    for i in range(5): p = .2 + .16 * i; [f.put("switch_00" + str(i + 1), h + .06 + i * .075, .5 - .06 * i, .8, pan=s * p, wet=.4) for s in (-1, 1)]; f.put("impactMetal_heavy_00" + str(i % 3), h + .06 + i * .075, .3 - .04 * i, .9 + .06 * i, pan=(-p, p)[i % 2], wet=.5)
    for v, k in ((100, .1), (200, .07), (300, .035)): t = T(2.2); f.put(np.sin(2 * np.pi * v * t) * tail(2.2, (0, 0), (.08, 1), (.9, .5), (2.2, 0)), h + .02, k)
    f.done("open-lights", 2.4, 4200, .34, .62, hit=h)
def open_twice(d):  # the worst show steps out into the light, everything holds its breath, and then it lands twice
    f = Film(d, 3.6); h = 1.25
    f.put(taiko(.8), 0, .7, .8, wet=.4); f.put(taiko(.8), .5, .6, .85, wet=.4); f.put(sweep(.62, 140, 3200, lambda t: (t / t[-1]) ** 2.2), h - .64, .5, wet=.2)
    for i, a in enumerate((h, h + .17)): thump(f, a, 1 + .2 * i, 190 + 30 * i, 42, .9); f.put("impactMetal_heavy_00" + str(i), a, .5, .8 + .2 * i, pan=(-.4, .4)[i], wet=.35); f.put("impactBell_heavy_000", a, .6, (1, 1.335)[i], pan=(-.25, .25)[i], wet=.5)
    f.done("open-twice", 2.6, 6000, .4, .64, hit=h)
def open_rush(d):  # three, two, one, each closer and harder, and a clock that already runs
    f = Film(d, 3.2); A = (.04, .44, .74, .96)
    for i, a in enumerate(A[:3]): f.put(taiko(.8 + .1 * i), a, .7 + .14 * i, 1 + .1 * i, wet=.3); f.put("impactWood_heavy_00" + str(i), a, .6, .9 + .12 * i, wet=.2); f.put(sweep(A[i + 1] - a, 300 + 200 * i, 2200 + 900 * i, lambda t: (t / t[-1]) ** 2), a, .4 + .1 * i, wet=.1); f.put(np.sin(2 * np.pi * (440, 554, 659)[i] * T(.16)) * np.exp(-T(.16) / .06), a, .24, wet=.3)
    f.put("impactBell_heavy_000", A[3], .7, 1.2, wet=.35); f.put("fgt-slam2", A[3], .8, .85, wet=.25); thump(f, A[3], 1.15, 210, 40, 1.1)
    for i in range(14): f.put(("tick_001", "tick_002")[i % 2], A[3] + .14 + i * .125, .5 * (1 - i / 24), 1 + .02 * i, pan=(-.35, .35)[i % 2], wet=.12); f.put("impactMetal_light_000", A[3] + .14 + i * .125, .13, 2.2, pan=(-.35, .35)[i % 2])
    f.done("open-rush", 1.1, 6000, .48, .62, hit=A[3])
def open_allstars(d):  # five spots, each a step higher, and then the whole place stands up
    f = Film(d, 3.4); h = .94
    for i in range(5): a = .08 + i * .155; p = -.8 + .4 * i; f.put(real("switch", .0, .25), a, .55, 1.1, pan=p, wet=.35); f.put("impactMetal_medium_00" + str(i), a, .4, .9, pan=p, wet=.35); f.put(bell(523.25 * 2 ** ((0, 4, 7, 12, 16)[i] / 12), 1.6), a + .12, .3, pan=p, wet=.5); f.put("card-place-" + str(i % 4 + 1), a + .1, .45, 1.1, pan=p, wet=.15)
    f.put(sweep(h, 1500, 7000, lambda t: t ** 2.4), 0, .25, wet=.3); f.put(crowd(2.3, .12), h - .05, .7, wet=.35); f.put(cymbal(2.3, 9000), h, .26, wet=.4); f.put(brass(130.8, 1.3, 2200), h, .4, pan=-.2, wet=.4); f.put(brass(196, 1.3, 2200), h, .3, pan=.25, wet=.4); thump(f, h, .85, 160, 44, 1.1); f.done("open-allstars", 1.9, 6500, .46, .6, hit=h)
def open_dumpster(d):  # things that clatter into an empty steel box, and the lid
    f = Film(d, 3.4); h = 1.02; f.put(np.tanh(2 * S.low(sum(np.sin(2 * np.pi * v * T(.3) * (1 + .5 * T(.3))) for v in (310, 433, 701)), 2500)) * np.sin(np.pi * T(.3) / .3), 0, .1, wet=.4)
    for i in range(7): a = .4 + i * .09; p = rand.uniform(-.5, .5); f.put("impactTin_medium_00" + str(i % 5), a, .6, .62 + .05 * (i % 3), pan=p, wet=.4); f.put("impactPlank_medium_00" + str(i % 5), a, .45, .8, pan=p, wet=.25); f.put(drop(140, 70, .25), a, .35)
    f.put(sweep(.14, 400, 1500, lambda t: t ** 1.5), h - .14, .5); f.put("impactPlate_heavy_004", h, 1, .42, wet=.5); f.put("impactMetal_heavy_004", h, .9, .4, wet=.5); f.put("impactTin_medium_002", h, .7, .4, wet=.4); f.put("fgt-slam", h, .7, .6, wet=.3); thump(f, h, 1.2, 150, 36, 1.5)
    for i in range(4): f.put("impactPlate_medium_001", h + (.17, .27, .34, .39)[i], .4 / (i + 1), .7 + .05 * i, wet=.4)
    f.put("impactTin_medium_004", 1.75, .16, 1.3, pan=.6, wet=.5); f.done("open-dumpster", 1.5, 3800, .46, .66, hit=h)
def open_double(d):  # it tears in two, both halves pull, and they snap back as one
    f = Film(d, 3.4); a, h = .34, .98; f.put(hum(60, 190, a, 2), 0, .5); f.put("sig-cut", a, .8, .9, wet=.3); thump(f, a, .55, 190, 60, .5)
    for i, p in enumerate((-1, 1)):
        t = T(h - a); v = (330, 415)[i]; f.put(np.sin(2 * np.pi * v * (t + .55 * t ** 2)) * np.sin(np.pi * np.minimum(1, t / (h - a))) ** .7, a, .22, pan=np.interp(t, (0, .25, .42, h - a), (0, p, p, 0)), wet=.35); f.put(sweep(h - a, 2400, 500, lambda t: np.exp(-t * 4)), a, .6, 1 + .1 * p, pan=.8 * p, wet=.15); f.put(sweep(.24, 300, 3200, lambda t: t ** 2), h - .24, .6, pan=np.linspace(p, 0, int(.24 * SR) + 200)); f.put(("fgt-slam", "fgt-slam2")[i], h + .004 * i, .9, .75, pan=.35 * p, wet=.3)
    f.put("fgt-boom2", h, .8, .9, wet=.3); thump(f, h, 1.25, 220, 33, 1.7); f.put(cymbal(2.1, 8000), h, .2, wet=.4)
    for i, n in enumerate((0, 12)): f.put(bell(587.33 * 2 ** (n / 12), 1.7), h + .12 + .09 * i, .28, pan=(-.4, .4)[i], wet=.5)
    f.done("open-double", 1.6, 5500, .45, .64, hit=h)
def open_golden(d):  # stone cracks three times, each time more light, and then all of it
    f = Film(d, 3.6); h = 1.
    for i, a in enumerate((.12, .42, .7)): f.put("impactMining_00" + str(i + 1), a, .8, .85 + .07 * i, pan=(.2, -.3, .3)[i], wet=.35); f.put("fgt-stone", a, .4, 1.1, pan=(.2, -.3, .3)[i], wet=.2); f.put(drop(130, 60, .4), a, .5); [f.put(bell(784 * 2 ** ((0, 5, 9)[i] / 12) * m, 1.4), a + .03 + .05 * k, .15, pan=rand.uniform(-.6, .6), wet=.7) for k, m in enumerate((1, 1.5))]
    f.put(sweep(h, 700, 6500, lambda t: t ** 2.6), 0, .4, wet=.4); f.put("sig-glass1", h, .5, .7, wet=.3); f.put("fgt-stone", h, .7, .65, wet=.3); f.put(real("gong_hit_ff", 0, 2.4, out=1), h, .5, wet=.3); thump(f, h, 1, 170, 36, 1.7); f.put(hit(("windchimes_desc1",), 2), h + .05, .2, wet=.5)
    for i, n in enumerate((0, 7, 12, 16, 19, 24)): f.put(bell(392 * 2 ** (n / 12), 2.2), h + .02 + i * .045, .17, pan=(i - 2.5) * .28, wet=.6)
    f.done("open-golden", 2.4, 6500, .44, .6, hit=h)
OPEN = [f for k, f in list(globals().items()) if k.startswith("open_")]



if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    for f in (jujutsu, death, april, bebop, titan, slayer, naruto, girl, doll, mob, spy, hori, kagu, ghoul, sao, bocchi, chain, mai, voice, smoke, dan, fri, ini, lights, take_titan, take_death, take_fri, take_april, take_ini, take_dan, take_voice, take_jujutsu, take_naruto, take_slayer, take_sao, take_bebop, take_chain, take_ghoul, take_mob, take_spy, take_kagu, take_bocchi, take_mai, take_girl, take_doll, take_hori, take_smoke, stage_hype, stage_sad, stage_eerie, stage_playful, stage_epic, stage_soft, stage_short, stage_anthem, stage_fan, stage_ours, stage_same, stage_split, stage_banned, *OPEN):
        if len(sys.argv) > 2 and f.__name__ not in sys.argv[2:]: continue
        film = f.__name__.removeprefix("take_"); take = film != f.__name__
        for tune in (None, *TUNES.get(film, {}).items()): moves = tempo.load()[film + ("-" + tune[0] if tune else "")]["at"] if take else []; f(pathlib.Path(sys.argv[1]))
