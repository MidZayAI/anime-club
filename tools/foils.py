"""Draws the etched foil patterns for signature cards, shared favorites and hated shows:  python tools/foils.py
Writes img/foil/*.webp, bright where the foil shows. style.css shines light through them (mask-mode: luminance). Needs numpy and ffmpeg."""
import concurrent.futures as cf, pathlib, subprocess, sys
import numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / "img/foil"
W, H, S = 480, 720, 2  # drawn twice as large, then halved, so lines stay clean
w, h = W * S, H * S
X, Y = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / w)  # x from 0 to 1, y from 0 to 1.5
clip = lambda a: np.clip(a, 0, 1)
step = lambda lo, hi, a: (lambda t: t * t * (3 - 2 * t))(clip((a - lo) / (hi - lo)))
line = lambda d, width, soft=.0016: 1 - step(width, width + soft, np.abs(d))  # a line where d is 0


def noise(rng, fx, fy, x=X, y=Y):
    """Smooth random hills, fx by fy of them."""
    g = rng.random((int(fy * 1.6) + 4, int(fx) + 4)); a, b = (x * fx) % (g.shape[1] - 2), (y * fy) % (g.shape[0] - 2)
    i, j = a.astype(int), b.astype(int); u, v = a - i, b - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (g[j, i] * (1 - u) + g[j, i + 1] * u) * (1 - v) + (g[j + 1, i] * (1 - u) + g[j + 1, i + 1] * u) * v
def fbm(rng, fx, fy, n=4, **k): return sum(noise(rng, fx * 2 ** i, fy * 2 ** i, **k) / 2 ** i for i in range(n)) / sum(.5 ** i for i in range(n))
def stroke(img, x0, y0, x1, y1, width, power, bend=0):
    """One pen stroke, thinner at both ends."""
    pad = width * 3 + abs(bend); a, b = int((min(x0, x1) - pad) * w), int((max(x0, x1) + pad) * w); c, d = int((min(y0, y1) - pad) * w), int((max(y0, y1) + pad) * w)
    a, c, b, d = max(a, 0), max(c, 0), min(b, w), min(d, h)
    if a >= b or c >= d: return
    x, y = X[c:d, a:b] - x0, Y[c:d, a:b] - y0; L = np.hypot(x1 - x0, y1 - y0) + 1e-6; ux, uy = (x1 - x0) / L, (y1 - y0) / L
    t = clip((x * ux + y * uy) / L); off = (-x * uy + y * ux) - bend * 4 * t * (1 - t); out = np.maximum(np.abs((x * ux + y * uy) / L - .5) - .5, 0) * L
    r = width * (.35 + .65 * np.sin(np.pi * t)); m = (1 - step(r, r + .0013, np.hypot(off, out))) * power; img[c:d, a:b] = np.maximum(img[c:d, a:b], m)


def water(r):  # light on the bottom of a river
    px, py = X * 2 * np.pi * 1.35 - 250, Y * 2 * np.pi * 1.35 - 250; ix, iy, c, z = px.copy(), py.copy(), np.ones_like(X), 0.0045
    for n in range(5):
        t = 23.4 * (1 - 3.5 / (n + 1)); ix, iy = px + np.cos(t - ix) + np.sin(t + iy), py + np.sin(t - iy) + np.cos(t + ix)
        c += 1 / np.hypot(px / (np.sin(ix + t) / z), py / (np.cos(iy + t) / z))
    a = clip(np.abs(1.17 - (c / 5) ** 1.4) ** 8.5 * 1.2); rings = np.zeros_like(X)
    for cx, cy, R in ((.24, .3, .2), (.78, .86, .27), (.3, 1.2, .16)):
        d = np.hypot(X - cx, (Y - cy) * 1.9); rings = np.maximum(rings, sum(line(d - R * k, .0022) * (1.1 - k) for k in (.18, .38, .6, .84)))
    return clip(a * .85 + rings * .9)
def spiral(r):  # a comic book vortex
    x, y = X - .5, Y - .66; d = np.hypot(x, y) + 1e-4; a = np.arctan2(y, x); f = np.sin(a * 6 + np.log(d) * 7.5 + 2.2 * noise(r, 5, 5)); bands = step(.35, .5, f) * (1 - step(.9, .97, f) * .55)
    q = .017; u, v = (X + Y) * .7071 / q, (X - Y) * .7071 / q; dots = np.hypot(u - np.round(u), v - np.round(v)); half = 1 - step(-.07, .05, dots - .5 * clip(.95 - d * 1.05) - .08)
    speed = step(.62, .9, noise(r, 90, 1, x=(a / np.pi + 1) / 2, y=Y * 0)) * step(.42, .85, d); return clip(bands * step(.05, .3, d) * .85 + half * .42 * (1 - bands) + speed * .7)
def slash(r):  # dry ink, thrown by a sword
    t = np.radians(-56); u, v = X * np.cos(t) + Y * np.sin(t), -X * np.sin(t) + Y * np.cos(t); u = u + 1.3
    grain = fbm(r, 3, 210, 3, x=u, y=v); body = fbm(r, 2, 7, 3, x=u, y=v); ink = step(.5, .6, grain * .55 + body * .5); out = ink * .55
    for c, wd, p in ((.76, .05, 1), (1.0, .024, .8), (.49, .034, .75)):
        k = v - c - .09 * (u - .8) ** 2; edge = wd * (1 - np.abs(u - .75) ** 1.6 * .9); band = 1 - step(0, .006, np.abs(k) - np.maximum(edge, 0)); out = np.maximum(out * (1 - band * .9), band * p * step(.3, .46, fbm(r, 2.2, 190, 2, x=u, y=v)))
    for _ in range(150): cx, cy = r.random() * 1, r.random() * 1.5; s = r.random() ** 4 * .013 + .0012; out = np.maximum(out, (1 - step(s, s + .0016, np.hypot(X - cx, Y - cy))) * .85)
    return out
def moon(r):  # moonlight on handmade paper
    d = np.hypot(X - .5, Y - .3); out = np.zeros_like(X)
    for _ in range(430):
        cx, cy, a, L = r.random(), r.random() * 1.5, r.random() * np.pi, .03 + r.random() ** 2 * .12; stroke(out, cx, cy, cx + np.cos(a) * L, cy + np.sin(a) * L, .0008 + r.random() * .0009, .25 + r.random() * .5, (r.random() - .5) * .05)
    rings = sum(line(d - R, .0011 + .0016 * (R < .23)) * (1 - R * .75) for R in np.arange(.21, 1.3, .042)); grain = fbm(r, 60, 60, 2)
    return clip(out * .75 + rings * (.45 + .8 * step(.35, .6, fbm(r, 5, 5, 2))) + step(.62, .8, grain) * .2)
def stars(r):  # glints and stage beams
    out = np.zeros_like(X); a = np.arctan2(X - .5, 1.62 - Y); beams = step(.55, .8, noise(r, 34, 1, x=a / 2 + .5, y=Y * 0)) * (.2 + .25 * step(1.5, .2, Y)); put = []
    for i in range(1500):
        s = .15 * (1 - i / 1500) ** 7 + .011; cx, cy = r.random(), r.random() * 1.5
        if any((cx - x) ** 2 + (cy - y) ** 2 < ((s + q) * .8) ** 2 for x, y, q in put): continue
        put.append((cx, cy, s)); f = (np.abs(X - cx) ** .52 + np.abs(Y - cy) ** .52) / s ** .52; full = 1 - step(.96, 1.0, f); out = np.maximum(out, full if i % 3 else full - (1 - step(.7, .75, f)) * .8)
        if len(put) > 150: break
    return clip(np.maximum(out, beams))
def hatch(r):  # pencil lines on a manga page
    out = np.zeros_like(X); tone = fbm(np.random.default_rng(5), 3, 3, 3)
    for ang, lo, n in ((-52, .42, 3600), (-38, .54, 2200), (40, .6, 2000)):
        for _ in range(n):
            cx, cy = r.random(), r.random() * 1.5
            if tone[int(cy * w) % h, int(cx * w)] < lo: continue
            a, L = np.radians(ang + r.normal() * 3), .04 + r.random() * .055; stroke(out, cx, cy, cx + np.cos(a) * L, cy + np.sin(a) * L, .0009 + r.random() * .0008, .4 + r.random() * .5, r.normal() * .003)
    return clip(out * (.62 + .6 * fbm(r, 240, 240, 1)))
def steel(r):  # brushed metal plates, bolted together
    q = .165; best, second = np.full_like(X, 9.), np.full_like(X, 9.); ident = np.zeros_like(X)
    for j in range(-1, 13):
        for i in range(-1, 9):
            cx, cy = (i + (j % 2) * .5) * q, j * q * .866; d = np.hypot(X - cx, Y - cy); near = d < best; second = np.where(near, best, np.minimum(second, d)); ident = np.where(near, (i * 7 + j * 13) % 11 / 11, ident); best = np.minimum(best, d)
    seam = (second - best) / 2; plate = .1 + .34 * ident; brushed = noise(r, 6, 420) * .6 + noise(r, 14, 700) * .4; out = plate * (.35 + 1.1 * brushed) * step(.003, .006, seam) + line(seam - .0075, .0012) * .9
    for _ in range(70): cx, cy, a, L = r.random(), r.random() * 1.5, r.normal() * .5 - .4, .05 + r.random() * .2; stroke(out, cx, cy, cx + np.cos(a) * L, cy + np.sin(a) * L, .0008, .8)
    return clip(out)
def petals(r):  # cherry blossoms
    out, put = np.zeros_like(X), []
    for i in range(3000):
        s = .13 * (1 - i / 3000) ** 3 + .03; cx, cy = r.random(), r.random() * 1.5
        if any(np.hypot(cx - x, cy - y) < (s + q) * .93 for x, y, q in put): continue
        put.append((cx, cy, s)); x, y = X - cx, Y - cy; d = np.hypot(x, y); a = np.arctan2(y, x) + r.random() * 6; p = (a * 5 / (2 * np.pi)) % 1 - .5  # -.5 to .5 across one petal
        edge = s * (.42 + .58 * np.cos(np.pi * p) ** .55 - .13 * np.exp(-(p / .055) ** 2)); inside = 1 - step(0, .0022, d - edge)
        veins = line(np.sin(p * 34) * d, .0012) * step(.25, .7, d / s); core = sum(1 - step(s * .045, s * .045 + .0016, np.hypot(x - np.cos(k) * s * .3, y - np.sin(k) * s * .3)) for k in np.arange(0, 6.28, .4488))
        flower = clip(.2 + .3 * d / s + line(d - edge, .0026) * .8 + veins * .35 + core) * inside; out = np.maximum(out, flower)
        if len(put) > 95: break
    return clip(out)
def glass(r):  # a rose window, with leaded panes around it
    x, y = X - .5, Y - .34; d, a = np.hypot(x, y), np.arctan2(y, x); lead, tone = np.zeros_like(X), np.zeros_like(X); inside = d < .47
    for n, R0, R1, turn in ((8, .0, .1, 0), (8, .1, .23, .5), (16, .23, .34, 0), (16, .34, .47, .5)):
        k = a * n / (2 * np.pi) + turn; f = k - np.floor(k) - .5; on = (d >= R0) & (d < R1); m = (R0 + R1) / 2; arc = d * np.abs(np.abs(f) - .5) * 2 * np.pi / n
        petal = np.hypot((d - m) / ((R1 - R0) * .5), f / .5); val = (np.floor(k) % n * 5 + n * R1 * 31) % 7 / 7; tone = np.where(on, np.where(petal < .86, .25 + .6 * val, .16), tone); lead = np.where(on, np.maximum(lead, np.maximum(line(petal - .9, .045, .02), line(arc, .0022))), lead)
    for R in (.1, .23, .34, .47): lead = np.maximum(lead, line(d - R, .0034))
    pts = r.random((95, 2)) * (1.1, 1.6) - .05; best, second, who, next_ = np.full_like(X, 9.), np.full_like(X, 9.), np.zeros(X.shape, int), np.zeros(X.shape, int)
    for n, (p, q) in enumerate(pts):
        e = np.hypot(X - p, Y - q); first, then = e < best, (e >= best) & (e < second)
        second = np.where(first, best, np.where(then, e, second)); next_ = np.where(first, who, np.where(then, n, next_)); best = np.minimum(best, e); who = np.where(first, n, who)
    tone = np.where(inside, tone, .14 + .5 * ((who * 37) % 10) / 10); lead = np.where(inside, lead, np.maximum(lead, line((second ** 2 - best ** 2) / (2 * np.hypot(*(pts[who] - pts[next_]).transpose(2, 0, 1)) + 1e-6), .0035)))
    return clip(tone * (.7 + .4 * fbm(r, 30, 30, 2)) * (1 - lead) + lead)


def hearts(r):  # hearts, each with a thin echo around it, over rays
    out, put = np.zeros_like(X), []; a = np.arctan2(X - .5, Y - .5); rays = step(.52, .78, noise(r, 44, 1, x=a / (2 * np.pi) + .5, y=Y * 0)) * step(.1, .6, np.hypot(X - .5, Y - .5)) * .3
    for i in range(2600):
        s = .12 * (1 - i / 2600) ** 4 + .02; cx, cy = r.random(), r.random() * 1.5
        if any(np.hypot(cx - x, cy - y) < (s + q) * .98 for x, y, q in put): continue
        put.append((cx, cy, s)); t = r.normal() * .3; x, y = (X - cx) * np.cos(t) + (Y - cy) * np.sin(t), -(X - cx) * np.sin(t) + (Y - cy) * np.cos(t); x, y = np.abs(x) / s, -y / s + .12
        f = np.sqrt(x * x + (y * 1.12 - .62 * np.sqrt(x + 1e-6)) ** 2); full = 1 - step(.62, .62 + .003 / s, f); echo = line(f - .78, .022 + .0008 / s, .02); shade = .45 + .5 * clip(.5 + y * .6 - x * .3)
        out = np.maximum(out, np.maximum(full * shade, echo * .8 * (s > .035)))
        if len(put) > 120: break
    return clip(np.maximum(out, rays))
def scorch(r):  # where a poster has burned: bright means charred
    edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1.5 - Y)); n = fbm(r, 7, 7, 6); d = np.hypot(X - 1.02, Y - .02); e = np.hypot(X + .02, Y - .86); near = np.minimum(np.minimum(edge * 1.5, d - .2), e - .16) + (n - .5) * .34
    return clip((1 - step(.03, .05, near)) + (1 - step(.05, .16, near)) * .55)
def hole(r):  # light falling into a black hole, seen from above
    x, y = X - .5, Y - .57; d = np.hypot(x, y) + 1e-4; a = np.arctan2(y, x); u = ((a + np.log(d) * 2.4) / (2 * np.pi)) % 1
    streak = noise(r, 26, 1, x=u, y=Y * 0) * .5 + fbm(r, 60, 9, 2, x=u, y=d) * .7; disk = step(.52, .95, streak) * step(.15, .2, d) * (1 - step(.26, .49, d))
    return clip(np.maximum(disk * .9, line(d - .172, .0045, .006) + line(d - .19, .001, .02) * .5))
def cracks(r):  # glass broken from one point
    out = np.zeros_like(X); arms = []
    for k in range(15):
        t = k * 2 * np.pi / 15 + r.normal() * .13; rad = .17 + r.random() * .05; px, py, W0 = .5 + np.cos(t) * rad, .57 + np.sin(t) * rad, .0042; arm = [(px, py)]
        while -.1 < px < 1.1 and -.1 < py < 1.6:
            b = t + r.normal() * .22; L = .05 + r.random() * .08; qx, qy = px + np.cos(b) * L, py + np.sin(b) * L; stroke(out, px, py, qx, qy, W0, 1); arm.append((qx, qy)); W0 *= .9
            if r.random() < .3: c = b + (1 if r.random() < .5 else -1) * (.5 + r.random() * .5); stroke(out, qx, qy, qx + np.cos(c) * L * 1.5, qy + np.sin(c) * L * 1.5, .0022, .75)
            px, py = qx, qy
        arms.append(arm)
    for i in range(15):
        for n in range(1, 9):
            if r.random() < .42 and n < len(arms[i]) and n < len(arms[(i + 1) % 15]): stroke(out, *arms[i][n], *arms[(i + 1) % 15][n], .002, .7)
    return clip(out)


THEMES = (water, spiral, slash, moon, stars, hatch, steel, petals, glass, hearts, scorch, hole, cracks)
def make(i):
    f = THEMES[i]; a = clip(f(np.random.default_rng(11 + i))).reshape(H, S, W, S).mean((1, 3)); px = (a * 255).astype(np.uint8); to = OUT / f"{f.__name__}.webp"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-i", "-", "-c:v", "libwebp", "-quality", "62", str(to)], input=px.tobytes(), check=True); return f"{f.__name__} {to.stat().st_size // 1024} KB"


if __name__ == "__main__":  # python tools/foils.py [names]
    OUT.mkdir(parents=True, exist_ok=True); want = [i for i, f in enumerate(THEMES) if f.__name__ in sys.argv[1:] or not sys.argv[1:]]
    with cf.ProcessPoolExecutor(3) as ex:
        for x in ex.map(make, want): print(x, flush=True)
