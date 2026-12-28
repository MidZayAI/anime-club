"""Draws the etched foil patterns for signature cards, shared favorites, hated shows and song cards:  python tools/foils.py
Writes img/foil/*.webp, bright where the foil shows (rust is a picture in color, wear is laid over in hard-light). style.css shines light through them (mask-mode: luminance). Needs numpy and ffmpeg."""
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


def mix(a, b, t): return a * (1 - t[..., None]) + np.array(b) * t[..., None]
def drips(r, k): return step(.5, .72, noise(r, 46, 2.2) * .75 + fbm(r, 90, 5, 2) * .25) * step(.42, .6, noise(r, 5, 3)) * k
def scratches(r, n, long=.3):
    out = np.zeros_like(X)
    for _ in range(n): cx, cy, a, L = r.random(), r.random() * 1.5, r.normal() * .5 + (.9 if r.random() < .6 else 2.3), .02 + r.random() ** 3 * long; stroke(out, cx, cy, cx + np.cos(a) * L, cy + np.sin(a) * L, .0006 + r.random() ** 3 * .0016, .3 + r.random() * .7, r.normal() * .008)
    return out
def rust(r):  # an old painted metal sheet that rusted through. In color, for the card itself
    big, mid, fine = fbm(r, 3, 3, 6), fbm(r, 11, 11, 5), fbm(r, 90, 90, 3); eaten = big * .62 + mid * .38; edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1.5 - Y)); eaten = eaten + (1 - step(0, .13, edge)) * .16
    a = np.zeros(X.shape + (3,)) + np.array((.37, .36, .30)); a *= (.74 + .5 * fbm(r, 5, 30, 4))[..., None]  # what's left of the paint
    a = mix(a, (.24, .15, .09), drips(r, .7)); lip = step(.47, .5, eaten) * (1 - step(.5, .535, eaten)); a = mix(a, (.66, .62, .5), lip * .55)
    m = step(.5, .52, eaten); body = np.zeros_like(a) + np.array((.42, .19, .075)); body = mix(body, (.68, .33, .11), step(.45, .7, mid * .5 + fine * .5)); body = mix(body, (.17, .08, .045), step(.52, .7, fbm(r, 20, 20, 4))); a = a * (1 - m[..., None]) + body * m[..., None]
    a *= (.72 + .56 * fine)[..., None]; a = mix(a, (.07, .04, .03), step(.66, .74, fbm(r, 45, 45, 3)) * m * .9); return mix(a, (.74, .69, .58), scratches(r, 60) * .5)
def wear(r):  # dirt, dust, creases and scratches. Middle gray changes nothing, darker is dirt, brighter is damage (hard-light)
    a = np.zeros_like(X) + .5; edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1.5 - Y)); a -= (1 - step(0, .2, edge + (fbm(r, 6, 6, 5) - .5) * .22)) * .27; a -= step(.5, .75, fbm(r, 4, 4, 6)) * .2 + drips(r, .16)
    for cx, cy, R in ((.7, .36, .17), (.2, 1.12, .21)): d = np.hypot(X - cx, Y - cy) + (fbm(r, 7, 7, 3) - .5) * .02; a -= line(d - R, .006, .012) * .2 * step(.3, .55, noise(r, 6, 6)) + (d < R) * .035  # rings left by a cup
    for x0, y0, x1, y1 in ((-.05, .52, 1.05, .4), (.36, -.05, .31, 1.55), (.6, 1.55, 1.05, 1.02)): f = np.zeros_like(X); stroke(f, x0, y0, x1, y1, .0032, 1, .012); a += f * .36 * step(.3, .5, fbm(r, 40, 40, 2)); g = np.zeros_like(X); stroke(g, x0 + .006, y0 + .007, x1 + .006, y1 + .007, .006, 1, .012); a -= g * .14
    a += scratches(r, 95) * .3 + step(.7, .8, fbm(r, 130, 130, 2)) * .2 - step(.72, .8, fbm(r, 70, 70, 2)) * .2; return a + (fbm(r, 200, 200, 1) - .5) * .13
def chip(r):  # a card shape with its edges eaten away
    edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1.5 - Y)); corner = np.minimum.reduce([np.hypot(X - x, Y - y) - q for x, y, q in ((0, 0, .025), (1, 0, .06), (0, 1.5, .05), (1, 1.5, .02))])
    return step(.004, .009, np.minimum(edge, corner) - np.maximum(fbm(r, 12, 12, 5) - .47, 0) * .05)


# ---- what a show is best at (js/spec.js): the texture of its song cards in the playlist draft
def speed(r):  # speed lines, all pulled toward one point
    x, y = X - .52, Y - .6; d = np.hypot(x, y) + 1e-4; u = np.arctan2(y, x) / (2 * np.pi) + .5; out = np.zeros_like(X)
    for n, k in ((90, .95), (210, .6), (430, .35)):
        i = np.floor(u * n).astype(int) % n; keep, start, wide = r.random(n), .16 + r.random(n) * .38, .15 + r.random(n) * .5
        out = np.maximum(out, (keep[i] < .5) * step(0, .3, d - start[i]) * (1 - step(wide[i] * .5, wide[i] * .5 + .12, np.abs(u * n % 1 - .5))) * k)
    return clip(out * (.75 + .35 * fbm(r, 8, 8, 3)))
def brush(r):  # wide strokes of a dry brush, one over the other
    out = np.zeros_like(X)
    for i in range(26):
        t = r.normal() * .35 - .35; cx, cy = r.random(), r.random() * 1.5; L, wide = .24 + r.random() * .3, .035 + r.random() * .06
        x, y = (X - cx) * np.cos(t) + (Y - cy) * np.sin(t), -(X - cx) * np.sin(t) + (Y - cy) * np.cos(t); y = y - .5 * x * x * r.normal(); q = y / wide
        hairs = noise(r, 34, 1.3, x=q * .5 + .5, y=x + 1); dry = step(.32 + .35 * clip((x + L) / (2 * L)), .8, hairs); body = (1 - step(.82, 1, np.abs(q) + (hairs - .5) * .35)) * (1 - step(L * .9, L, np.abs(x) + (hairs - .5) * .12))
        out = out * (1 - body * .85) + body * (.3 + .7 * dry) * (.55 + .45 * r.random())
    return clip(out)
def pages(r):  # a page of handwriting, with ink that ran
    out = np.zeros_like(X); cx = .06
    while cx < .97:
        cy = .05 + r.random() * .06; wide = .017
        while cy < 1.46:
            if r.random() < .07: cy += .05; continue
            for _ in range(r.integers(3, 6)):
                a, b = cx + r.normal() * wide * .45, cy + r.normal() * .008; t = r.choice((0, np.pi / 2, .8, 2.3)) + r.normal() * .15; L = .008 + r.random() * .013
                stroke(out, a - np.cos(t) * L, b - np.sin(t) * L, a + np.cos(t) * L, b + np.sin(t) * L, .0021, .85, r.normal() * .002)
            cy += .033
        cx += .062
    blot = np.zeros_like(X)
    for _ in range(7):
        a, b, q = r.random(), r.random() * 1.5, .012 + r.random() ** 2 * .07; blot = np.maximum(blot, 1 - step(q, q + .003, np.hypot(X - a, Y - b) + (fbm(r, 16, 16, 3) - .5) * q * 1.1))
    return clip(np.maximum(out * .9 + .14 * step(.55, .8, fbm(r, 3, 50, 3)), blot))
def contour(r):  # the height lines of a map
    f = fbm(r, 2.6, 2.6, 4) * 15; g = np.abs(f - np.round(f)); gy, gx = np.gradient(f); s = np.hypot(gx, gy) + 1e-4; near = g / s; bold = np.round(f) % 5 == 0
    out = np.where(bold, 1 - step(2.6, 4.6, near), (1 - step(1.1, 2.7, near)) * .62); sea = (f < 5.4) * (.12 + .3 * line((Y * 46 + noise(r, 14, 14) * 1.1) % 1 - .5, .07, .08))
    for k in range(1, 5): out = np.maximum(out, line(X - k / 5, .0008) * .35)
    for k in range(1, 8): out = np.maximum(out, line(Y - k / 5, .0008) * .35)
    return clip(np.maximum(out, sea))
def halftone(r):  # comic book dots, larger toward the corners, behind a burst
    t = .32; n = 38; x, y = (X * np.cos(t) + Y * np.sin(t)) * n, (-X * np.sin(t) + Y * np.cos(t)) * n; d = np.hypot(X - .5, (Y - .62) * .8); size = clip(.05 + (d - .16) * 1.05 + (fbm(r, 3, 3, 2) - .5) * .25) * .66
    spot = 1 - step(size, size + .07, np.hypot(x % 1 - .5, y % 1 - .5)); a = np.arctan2(Y - .62, X - .5) / (2 * np.pi) + .5; i = np.floor(a * 34).astype(int) % 34; ray = (np.abs(a * 34 % 1 - .5) < .22) * step(0, .02, d - (.42 + r.random(34)[i] * .16))
    return clip(np.maximum(spot * .85, ray))
def claw(r):  # gashes, torn right through
    out = fbm(r, 60, 7, 3, x=X + Y * .5, y=Y - X * .5) * .16
    for cx, cy, t, size in ((.62, .5, 2.05, 1), (.22, 1.05, 1.1, .62), (.8, 1.28, 2.2, .5), (.18, .2, 2, .42)):
        for k in range(4):
            off = (k - 1.5) * .092 * size; L = (.46 - abs(k - 1.4) * .07) * size; x, y = X - cx - off * np.sin(t), Y - cy + off * np.cos(t); u, v = x * np.cos(t) + y * np.sin(t), -x * np.sin(t) + y * np.cos(t); v = v - .35 * u * u / size
            wide = .021 * size * np.sqrt(clip(1 - (u / L) ** 2)) * (1.15 - .35 * u / L) + (fbm(r, 60, 60, 2) - .5) * .008; hit = (np.abs(u) < L) * (1 - step(0, .002, np.abs(v) - wide)); out = np.maximum(out, hit * (.72 + .28 * step(-.006, .004, v))); out = np.maximum(out, (np.abs(u) < L) * line(np.abs(v) - wide - .005, .0011) * .6)
    return clip(out)
def mosaic(r):  # a mosaic, every stone at its own angle to the light
    n = 15; out = np.zeros_like(X); j = np.floor(Y * n).astype(int); shift = r.random(40)[j]; i = np.floor(X * n + shift).astype(int); fx, fy = X * n + shift - i, Y * n - j; k = (i * 31 + j * 97) % 997
    lean, tone = r.random((997, 2)) - .5, r.random(997); edge = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) + (noise(r, 90, 90) - .5) * .05; stone = step(.055, .1, edge)
    return clip(stone * (.2 + .62 * tone[k] ** 1.6 + .5 * (lean[k, 0] * (fx - .5) + lean[k, 1] * (fy - .5))) + stone * (1 - step(.11, .15, edge)) * .22)
def groove(r):  # a record, held up to the light
    x, y = X - .5, Y - .62; d = np.hypot(x, y); a = np.arctan2(y, x); rows = .5 + .5 * np.sin(d * 520 + (noise(r, 90, 1, x=d, y=Y * 0) - .5) * 5); gap = np.zeros_like(X)
    for q in (.2, .335, .49, .66, .83): gap = np.maximum(gap, line(d - q, .0045, .002))
    light = np.abs(np.cos(a - .7)) ** 9 + .75 * np.abs(np.cos(a - 2.1)) ** 14; hub = line(d - .115, .0022) + line(d - .102, .0008) * .7
    return clip((.13 + rows * .24 + rows * light * .8) * (1 - gap * .85) * step(.115, .12, d) + hub)
def impact(r):  # a wall hit once, hard
    out, cx, cy = np.zeros_like(X), .53, .66; d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx) / (2 * np.pi) + .5; n = 23; cut = np.sort(r.random(n)); i = np.searchsorted(cut, a + (noise(r, 9, 9) - .5) * .022) % n
    left, right = np.where(i == 0, cut[-1] - 1, cut[i - 1]), cut[i]; lean = r.normal(size=n)[i] * .5; flat = d * np.cos(((a + (a > cut[-1]) * (i == 0) * -1) - (left + right) / 2) * 2 * np.pi + lean)  # straight edges between the long cracks
    rings = np.cumsum(.07 + r.random((n, 9)) * .16, 1) ** 1.12; j = (flat[..., None] > rings[i]).sum(-1); k = i * 10 + j; tone = r.random(n * 10 + 10)[k]; di = np.zeros_like(X); m = 2
    di = (np.abs(k - np.roll(k, m, 0)) > 0) | (np.abs(k - np.roll(k, m, 1)) > 0) | (np.abs(k - np.roll(k, -m, 0)) > 0) | (np.abs(k - np.roll(k, -m, 1)) > 0)
    return clip(np.maximum(tone ** 2.2 * .55 + fbm(r, 40, 40, 3) * .12, di * (1 - .45 * clip(d))) * (1 - .5 * step(.055, .03, d)) + (1 - step(.03, .055, d)))
def dusk(r):  # the last sun over water
    cx, cy = .5, .6; d = np.hypot(X - cx, Y - cy); sea = .82; a = np.arctan2(Y - cy, X - cx) / (2 * np.pi) + .5; bars = 1 - step(.0, .012, np.sin(Y * 150) * .02 - (Y - cy) * .1 + .012) * (Y > cy); sun = (1 - step(.2, .202, d)) * np.where(Y > cy, bars, 1)
    ray = step(.5, .62, noise(r, 46, 1, x=a, y=Y * 0)) * step(.215, .26, d) * (.62 - .3 * clip(d)); cloud = step(.56, .74, fbm(r, 2.2, 15, 4)) * .5 * step(.24, .3, d); sky = np.maximum(np.maximum(sun, ray), cloud)
    far = clip((Y - sea) / .68); u = far ** .55 * 26; row = np.floor(u); wide = 3.2 - far * 1.9; chop = noise(r, 30, 1, x=(X * wide * 6 + row * 7.31) / 30, y=row * 0 + .01) ; wave = step(.5, .6, chop + .22 * np.exp(-((X - cx) / (.16 + far * .22)) ** 2) - .1) * step(.14, .3, u % 1) * (1 - step(.62, .8, u % 1))
    glow = np.exp(-((X - cx) / (.15 + far * .24)) ** 2); return clip(np.where(Y < sea, sky, wave * (.2 + .8 * glow)) + line(Y - sea, .0014) * .8)
def grain(r):  # paper: fibres and soft dents. Middle gray changes nothing (hard-light)
    fib = np.zeros_like(X)
    for _ in range(420): a, b, t = r.random(), r.random() * 1.5, r.random() * np.pi; stroke(fib, a, b, a + np.cos(t) * .03, b + np.sin(t) * .03, .0007, .5 + r.random() * .5, r.normal() * .006)
    n = r.random((H, W)).repeat(S, 0).repeat(S, 1); soft = sum(noise(r, f, f, x=X * c + Y * q + 9, y=Y * c - X * q + 9) for f, c, q in ((7, .8, .6), (19, .5, .86), (43, .28, .96), (80, .94, .34))) / 4; return clip(.5 + (n - .5) * .42 + (soft - .5) * .34 + fib * .2)


THEMES = (water, spiral, slash, moon, stars, hatch, steel, petals, glass, hearts, scorch, hole, cracks, rust, wear, chip, speed, brush, pages, contour, halftone, claw, mosaic, groove, impact, dusk, grain)
def make(i):
    f = THEMES[i]; a = clip(f(np.random.default_rng(11 + i))); a = a.reshape(H, S, W, S, *a.shape[2:]).mean((1, 3)); px = (a * 255).astype(np.uint8); to = OUT / f"{f.__name__}.webp"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24" if a.ndim > 2 else "gray", "-s", f"{W}x{H}", "-i", "-", "-c:v", "libwebp", "-quality", "88" if f is grain else "62", str(to)], input=px.tobytes(), check=True); return f"{f.__name__} {to.stat().st_size // 1024} KB"


if __name__ == "__main__":  # python tools/foils.py [names]
    OUT.mkdir(parents=True, exist_ok=True); want = [i for i, f in enumerate(THEMES) if f.__name__ in sys.argv[1:] or not sys.argv[1:]]
    with cf.ProcessPoolExecutor(3) as ex:
        for x in ex.map(make, want): print(x, flush=True)
