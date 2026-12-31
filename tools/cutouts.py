"""Makes the picture layers for the reveal entrances (js/reveals.js) in img/reveal/:  <venv python> tools/cutouts.py <art folder> <model folder>

Needs rembg with its isnet-anime model, and Pillow. They are only needed to make new layers, so keep them outside this project.
The art folder holds the originals from themoviedb.org (LAYERS says which file is which). Only the finished layers belong on the site."""
import os, pathlib, sys
ART, MODEL = map(pathlib.Path, sys.argv[1:3]) if len(sys.argv) > 2 else sys.exit(__doc__)
os.environ["U2NET_HOME"] = str(MODEL)
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from rembg import new_session, remove
OUT = pathlib.Path(__file__).resolve().parent.parent / "img/reveal"; OUT.mkdir(parents=True, exist_ok=True)
session = new_session("isnet-anime")


def art(n): return Image.open(next(ART.glob(n + ".*")))
def save(im, name, wide, q=82):
    if im.width > wide: im = im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS)
    im.save(OUT / (name + ".webp"), quality=q, method=6); print(name, im.size, (OUT / (name + ".webp")).stat().st_size // 1024, "KB")
def figure(n, low=70, high=190):  # the characters without what's behind them. Half-clear leftovers of the background go, soft hair stays
    im = remove(art(n).convert("RGB"), session=session); im.putalpha(im.getchannel("A").point(lambda a: max(0, min(255, round((a - low) * 255 / (high - low)))))); return im
def without(im, *shapes, soft=2):  # shapes: outlines, in parts of the width and height, of what doesn't belong to the figure
    m = Image.new("L", im.size, 255); d = ImageDraw.Draw(m)
    for s in shapes: d.polygon([(x * im.width, y * im.height) for x, y in s], fill=0)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), m.filter(ImageFilter.GaussianBlur(soft)))); return im
def box(im, *b): return im.crop(tuple(round(v * s) for v, s in zip(b, im.size * 2)))
def faded(im, top=0, bottom=0):  # where the picture itself ends in the middle of somebody, that side fades out
    y = np.arange(im.height) / im.height; k = np.clip(y / top, 0, 1) if top else 1; k = k * (np.clip((1 - y) / bottom, 0, 1) if bottom else 1); a = np.asarray(im.getchannel("A"), float) * (k ** 1.4)[:, None]; im = im.copy(); im.putalpha(Image.fromarray(a.astype("uint8"))); return im
def beside(im, side):  # the same for the left and the right side
    x = np.arange(im.width) / im.width; a = np.asarray(im.getchannel("A"), float) * (np.clip(np.minimum(x, 1 - x) / side, 0, 1) ** 1.4)[None]; im = im.copy(); im.putalpha(Image.fromarray(a.astype("uint8"))); return im
def tight(im): return im.crop(im.getchannel("A").point(lambda a: 255 * (a > 20)).getbbox())


def jujutsu():
    # Gojo alone, from the waist up. The other one's sleeve and the dark red gap next to him go
    g = figure("j17", 90, 200).crop((1700, 0, 2820, 1710)); w, h = 1120, 1710; k = 1800 / 700
    g = without(g, [(x * k / w, y * k / h) for x, y in ((0, 0), (140, 0), (165, 110), (165, 170), (118, 205), (100, 240), (84, 290), (73, 340), (69, 390), (70, 440), (84, 462), (112, 462), (117, 520), (109, 600), (108, 670), (0, 670))])
    save(tight(g), "gojo", 900); save(box(art("j7").convert("RGB"), .55, 0, 1, 1), "gojo-face", 864); save(art("j20").convert("RGB"), "sukuna", 1280, 78); save(tight(art("jl").convert("RGBA")), "jujutsu-logo", 1100)
def death():
    im = art("d15").convert("RGB"); l = figure("d15", 60, 170)
    l = without(l, [(x / 700, y / 394) for x, y in ((285, 0), (700, 0), (700, 394), (452, 394), (432, 340), (404, 288), (352, 238), (300, 206), (289, 168), (297, 130), (299, 80))])
    x = np.asarray(l).copy(); h, w = x.shape[:2]; dark = (x[..., :3].max(2) < 34) | (x[..., 3] < 128); dark[:, :int(w * .36)] = False; dark[int(h * .8):] = False  # the black next to his hair and shoulder isn't his
    out = x[..., 3] < 20; out[:, :int(w * .36)] = False
    for _ in range(90): z = np.pad(out, 1); out = (out | z[:-2, 1:-1] | z[2:, 1:-1] | z[1:-1, 2:]) & dark
    keep = Image.fromarray((~out * 255).astype("uint8")).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.MinFilter(19)).filter(ImageFilter.GaussianBlur(1.2)); l.putalpha(ImageChops.multiply(l.getchannel("A"), keep))
    l = tight(l); a = np.asarray(l.getchannel("A"), float) * np.clip(np.arange(l.width) / (l.width * .1), 0, 1) ** 1.3; l.putalpha(Image.fromarray(a.astype("uint8"))); save(l, "light", 860)  # the picture ends in the middle of his sleeve, so that side fades out
    save(box(art("d14").convert("RGB"), 0, 0, 1, 1), "l-eyes", 1280, 78)
    # The one behind him: the whole face, with black where the other one sits
    b = im.copy(); m = Image.new("L", im.size, 255); ImageDraw.Draw(m).polygon([(x / 700 * im.width, y / 394 * im.height) for x, y in ((0, 0), (270, 0), (300, 60), (304, 190), (375, 225), (440, 285), (480, 394), (0, 394))], fill=0)
    b = Image.composite(b, Image.new("RGB", im.size), m.filter(ImageFilter.GaussianBlur(16))); b = box(b, .39, 0, 1, 1); y = np.asarray(b, float) * 1.5; h, w = y.shape[:2]; e = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .16), 0, 1) ** 1.5; y *= (e(h)[:, None] * e(w)[None])[..., None]  # brighter, and into black at the edges
    save(Image.fromarray(y.clip(0, 255).astype("uint8")), "ryuk", 800, 82)
    dl = art("dl").convert("RGBA"); save(tight(box(dl, 0, .2, 1, 1)), "death-logo", 1200)
def april():
    im = art("y6").convert("RGB"); k = figure("y6", 40, 180); save(k, "kaori", 1500, 84)
    # What's behind her: the painting with her colors pulled out of it and washed together
    small = (96, 54); x = np.asarray(im.resize(small), float); free = np.asarray(k.getchannel("A").filter(ImageFilter.MaxFilter(15)).resize(small)) < 12; y = np.where(free[..., None], x, x[free].mean(0))
    for _ in range(600): z = np.pad(y, ((1, 1), (1, 1), (0, 0)), "edge"); y = np.where(free[..., None], x, (z[:-2, 1:-1] + z[2:, 1:-1] + z[1:-1, :-2] + z[1:-1, 2:]) / 4)
    save(Image.fromarray(y.clip(0, 255).astype("uint8")).resize((960, 540), Image.BICUBIC).filter(ImageFilter.GaussianBlur(14)), "april-sky", 640, 70)
    save(art("y8").convert("RGB"), "piano", 1600, 80); save(box(art("y3").convert("RGB"), 0, 0, 1, 1), "kaori-smile", 1280, 80); save(tight(box(figure("y9", 60, 190), 0, 0, .42, .86)), "violinist", 420)
    save(tight(box(art("yl").convert("RGBA"), 0, 0, 1, .62)), "april-logo", 1200)


def bebop():
    im = art("bebop-spike"); w, h = im.size; s = lambda *l: [(x / 1920, y / 1080) for x, y in l]
    f = without(figure("bebop-spike", 150, 215), s((0, 0), (620, 0), (620, 205), (480, 300), (372, 392), (288, 428), (288, 522), (318, 628), (388, 652), (345, 760), (422, 852), (408, 1080), (0, 1080)), s((862, 772), (1000, 722), (1046, 830), (1052, 1000), (1032, 1080), (822, 1080), (838, 945), (838, 880), (880, 850)), s((1225, 800), (1262, 690), (1500, 640), (1920, 640), (1920, 1080), (1215, 1080)))
    x = np.asarray(f).copy(); red = (x[..., 0] > 95) & (x[..., 1] < 70) & (x[..., 2] < 90); m = Image.fromarray((~red * 255).astype("uint8")).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1)); f.putalpha(ImageChops.multiply(f.getchannel("A"), m)); save(tight(f), "spike", 1100, 84)  # the ones behind him are all in red
    for n, wide in (("gun", 1400), ("lighter", 1280), ("ship", 1280)): save(art("bebop-" + n).convert("RGB"), "bebop-" + n, wide, 78)
    save(tight(art("bebop-logo").convert("RGBA")), "bebop-logo", 1000)
def titan():
    c = without(figure("titan-colossal", 60, 190), [(0, 0), (.07, 0), (.07, 1), (0, 1)], [(0, .53), (.175, .53), (.21, .46), (.3, .46), (.3, .36), (.42, .24), (.62, .2), (.585, .3), (.575, .55), (.59, .7), (.592, .86), (.66, .925), (.72, .91), (.73, 1), (0, 1)]); save(faded(tight(c), .13, .1), "colossal", 1500, 80)
    s = figure("titan-back", 90, 200); save(tight(without(s, [(0, 0), (.3, 0), (.3, .55), (.22, .8), (.22, 1), (0, 1)], [(.85, 0), (1, 0), (1, 1), (.85, 1)])), "scout", 800)
    for n, wide, q in (("eren", 1600, 80), ("eyes", 1280, 78), ("wall", 1280, 78)): save(art("titan-" + n).convert("RGB"), "titan-" + n, wide, q)
    save(tight(art("titan-logo").convert("RGBA")), "titan-logo", 1200)
def slayer():
    save(faded(tight(figure("slayer-red", 60, 200)), .09, .06), "tanjiro", 1300, 82)
    for n, wide in (("snow", 1280), ("eye", 1280), ("night", 1280), ("fire", 1500)): save(art("slayer-" + n).convert("RGB"), "slayer-" + n, wide, 78)
    save(tight(art("slayer-logo").convert("RGBA")), "slayer-logo", 760)
def naruto():
    b = figure("naruto-clash", 80, 190); save(tight(box(figure("naruto-clash", 45, 130), 0, 0, .5, 1)), "sasuke", 800); save(tight(box(b, .5, 0, 1, 1)), "naruto-run", 800)
    save(tight(figure("naruto-leap", 80, 190)), "naruto-leap", 1000, 84); save(tight(figure("naruto-rasengan", 70, 190)), "naruto-orb", 1000, 84)
    save(art("naruto-split").convert("RGB"), "naruto-split", 1500, 82); save(tight(art("naruto-logo").convert("RGBA")), "naruto-logo", 900)


def girl():
    for n in ("rui", "hina"): save(art("girl-" + n).convert("RGB"), "girl-" + n, 1280, 78)
    save(box(art("girl-classroom").convert("RGB"), 0, .4, 1, 1), "girl-classroom", 1400, 78); save(tight(art("girl-logo").convert("RGBA")), "girl-logo", 900)
def doll():
    save(faded(tight(without(figure("doll-marin", 90, 200), [(0, 0), (.25, 0), (.25, 1), (0, 1)])), .1), "marin", 1200, 84)
    for n in ("phone", "sky", "mirror"): save(art("doll-" + n).convert("RGB"), "doll-" + n, 1280, 78)
    save(tight(art("doll-logo").convert("RGBA")), "doll-logo", 900)
def mob():
    save(faded(tight(figure("mob-stand", 110, 205)), .12, .05), "mob", 1300, 82)
    for n, wide in (("city", 1280), ("head", 1280), ("power", 1280), ("eyes", 500), ("neon", 720)): save(art("mob-" + n).convert("RGB"), "mob-" + n, wide, 78)
    save(tight(art("mob-logo").convert("RGBA")), "mob-logo", 1000)
def spy():
    save(tight(figure("spy-action", 80, 190)), "forgers", 1000, 84)
    for n, wide in (("three", 1800), ("shadow", 1280), ("anya", 1280)): save(art("spy-" + n).convert("RGB"), "spy-" + n, wide, 80)
    save(tight(art("spy-logo").convert("RGBA")), "spy-logo", 784)

def shots(show, *names):  # pictures that are used whole
    for n, wide in names: save(art(f"{show}-{n}").convert("RGB"), f"{show}-{n}", wide, 79)
def hori():
    save(faded(tight(figure("hori-blossom", 80, 190)), 0, .04), "hori-hug", 900, 84); save(faded(tight(figure("hori-bubbles", 80, 190)), 0, .1), "hori-pair", 1300, 82); save(tight(figure("hori-phones", 80, 190)), "hori-phones", 800, 80)
    shots("hori", ("evening", 1280), ("group", 1280)); save(tight(art("hori-logo").convert("RGBA")), "hori-logo", 806)
def kagu():
    save(beside(faded(tight(figure("kagu-duo", 70, 180)), 0, .06), .1), "kagu-duo", 500, 88); shots("kagu", ("hall", 1920), ("screens", 1600), ("moon", 1280), ("shot", 744)); save(tight(art("kagu-logo").convert("RGBA")), "kagu-logo", 1200)
def ghoul():
    shots("ghoul", ("claws", 1600), ("upside", 1280), ("eye", 1280), ("red", 1400), ("flowers", 1280), ("mask", 900)); save(tight(art("ghoul-logo").convert("RGBA")), "ghoul-logo", 1100)
def sao():
    shots("sao", ("pair", 1700), ("tower", 900), ("swords", 1280), ("reach", 1400), ("dusk", 1280)); save(tight(art("sao-logo").convert("RGBA")), "sao-logo", 505)

def bocchi():
    save(figure("bocchi-guitar", 90, 200), "bocchi", 1700, 84); shots("bocchi", ("band", 1700), ("stage", 960), ("neon", 1600)); save(tight(art("bocchi-logo").convert("RGBA")), "bocchi-logo", 788)
def chain():
    shots("chain", ("tv", 1280), ("hall", 1280), ("denji", 1280), ("city", 1800), ("saw", 1600), ("aki", 900), ("makima", 900)); save(tight(art("chain-logo").convert("RGBA")), "chain-logo", 1200)
def mai():
    im = art("mai-crowd").convert("RGB"); m = remove(im.crop((560, 60, 1000, 1080)), session=session); m.putalpha(m.getchannel("A").point(lambda a: max(0, min(255, round((a - 90) * 255 / 110))))); save(faded(tight(m), 0, .12), "mai-stand", 440, 86)
    shots("mai", ("class", 1800), ("platform", 1600), ("lamp", 1600), ("faces", 1280)); l = tight(art("mai-logo").convert("RGBA")); a = l.getchannel("A"); l = l.convert("RGB").point(lambda v: round(255 - (255 - v) * .4)); l.putalpha(a); save(l, "mai-logo", 796)  # lighter, so it reads on a dark picture
def voice():
    shots("voice", ("crosses", 1500), ("hands", 1280), ("sun", 1800), ("bridge", 1700), ("sparks", 1400)); save(tight(art("voice-logo").convert("RGBA")), "voice-logo", 1100)

def smoke():
    save(faded(box(tight(figure("smoke-wall", 80, 190)), 0, 0, 1, .82), 0, .16), "smoke-pair", 1400, 84); shots("smoke", ("sasaki", 1280), ("tayama", 1280), ("light", 1600), ("register", 1500)); save(tight(art("smoke-logo").convert("RGBA")), "smoke-logo", 1000)
def dan():
    s = lambda *l: [((x - 800) / 790, y / 461) for x, y in l]; m = without(tight(figure("dan-pair", 90, 200)), s((800, 0), (985, 0), (985, 120), (974, 200), (950, 262), (800, 262)), s((1440, 0), (1590, 0), (1590, 461), (1481, 461), (1481, 232), (1468, 180), (1476, 110)), s((1190, 78), (1226, 78), (1226, 128), (1190, 128)))  # bits of the wild background
    save(tight(m), "dan-pair", 1300, 84); shots("dan", ("power", 1700), ("okarun", 1280), ("faces", 1280), ("momo", 1500), ("gold", 1500), ("purple", 1600)); save(tight(art("dan-logo").convert("RGBA")), "dan-logo", 1000)
def fri():
    shots("fri", ("night", 1599), ("road", 1400), ("spark", 1280), ("magic", 1400), ("party", 1700), ("moon", 1700)); save(tight(art("fri-logo").convert("RGBA")), "fri-logo", 1000)
def ini():
    shots("ini", ("drift", 1700), ("front", 1366), ("pass", 1500), ("lights", 1500), ("gtr", 1500), ("race", 1600)); save(tight(art("ini-logo").convert("RGBA")), "ini-logo", 1200)


for f in (jujutsu, death, april, bebop, titan, slayer, naruto, girl, doll, mob, spy, hori, kagu, ghoul, sao, bocchi, chain, mai, voice, smoke, dan, fri, ini):
    if len(sys.argv) < 4 or f.__name__ in sys.argv[3:]: f()
