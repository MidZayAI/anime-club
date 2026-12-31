"""Finds the biggest moment of a full song and makes the short cut the site plays for it.

  python -X utf8 tools/songcut.py <song>                      lists the best moments, with their times
  python -X utf8 tools/songcut.py <song> <out.mp3> <seconds>  makes the cut around the moment closest to that time

The cut has LEAD seconds before the moment (the site plays them without sound, behind the entrance) and REST after it. js/clips.js has the list of cuts (CUTS).
The full song stays where it is and is never copied. Needs numpy and ffmpeg."""
import pathlib, re, subprocess, sys
import numpy as np
SR, STEP, LEAD, REST = 22050, .02, 10, 34


def read(src, sr, ch, *more): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *more, "-i", src, "-vn", "-f", "f32le", "-ac", str(ch), "-ar", str(sr), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch)


def moments(src):
    x = read(src, SR, 1)[:, 0]; w = int(SR * STEP); n = len(x) // w; F = np.abs(np.fft.rfft(x[:n * w].reshape(n, w) * np.hanning(w), 1024)) ** 2; f = np.fft.rfftfreq(1024, 1 / SR)
    bands = [np.log(F[:, (f >= a) & (f < b)].sum(1) + 1e-3) for a, b in ((20, 160), (160, 900), (900, 4000), (4000, 11000))]
    onset = sum(np.maximum(0, np.diff(b, prepend=b[0])) for b in bands); loud = 10 * np.log10((x[:n * w].reshape(n, w) ** 2).mean(1) + 1e-7); c = np.concatenate([[0], np.cumsum(10 ** (loud / 10))]); mean = lambda p, q: 10 * np.log10((c[min(n, int(q / STEP))] - c[max(0, int(p / STEP))]) / max(1, min(n, int(q / STEP)) - max(0, int(p / STEP))) + 1e-7)
    o = onset - onset.mean(); ac = np.fft.irfft(np.abs(np.fft.rfft(o, 2 * n)) ** 2)[:n]; near = lambda k: np.interp(k, np.arange(400 * 4), ac[:1600])
    pulse = max((60 / b for b in np.arange(84, 200, .25)), key=lambda p: sum(near(p / STEP * m) for m in range(1, 9)) * np.exp(-.5 * (np.log2(60 / p / 130) / .8) ** 2))
    chroma = np.stack(bands, 1); out = []
    for t in np.arange(8, n * STEP - 30, .1):  # louder than what came before, louder than most of the song, and different in sound
        i = int(t / STEP); a, b = chroma[max(0, i - 150):i - 5].mean(0), chroma[i + 5:i + 250].mean(0)
        out.append((min(9, max(0, mean(t, t + 5) - mean(t - 2, t - .1))) * .8 + mean(t, t + 12) - mean(0, n * STEP) + .7 * np.abs(b - a).sum(), t))
    best = []
    for s, t in sorted(out, reverse=True):
        i = int(t / STEP); j = np.arange(max(1, i - 15), min(n, i + 16)); t = j[onset[j].argmax()] * STEP
        if all(abs(t - u) > 6 for _, u in best): best.append((s, t))
        if len(best) == 6: break
    return pulse, best


def cut(src, out, at):
    x = read(src, 44100, 2, "-ss", str(max(0, at - LEAD)), "-t", str(LEAD + REST)).copy(); m = np.abs(x).max(1); h = int(.1 * 44100); k = int((at - max(0, at - LEAD)) * 44100)
    if at < LEAD: x = np.concatenate([np.zeros((int((LEAD - at) * 44100), 2), np.float32), x])[:(LEAD + REST) * 44100]; k = LEAD * 44100
    e = np.array([(x[i:i + 441] ** 2).mean() / ((x[i - 1323:i] ** 2).mean() + 1e-6) for i in range(k - h, k + h, 110)]); hit = k - h + 110 * int(e.argmax()) + 0; x = np.roll(x, LEAD * 44100 - hit, 0)  # the hit is at exactly LEAD
    x[:441] *= np.linspace(0, 1, 441)[:, None]; end = int(1.2 * 44100); x[-end:] *= np.cos(np.linspace(0, np.pi / 2, end))[:, None] ** 2
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", "44100", "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x[LEAD * 44100:].tobytes(), capture_output=True).stderr.decode("utf-8", "replace"))[-1])
    x = x * 10 ** ((-5.5 - lufs) / 20); x = np.tanh(x * 1.0) if np.abs(x).max() > .98 else x  # as loud as the previews
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "44100", "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", out], input=x.astype(np.float32).tobytes(), check=True)
    real = max(0, at - LEAD) + hit / 44100 if at >= LEAD else at; print(f"{out}: hits at {int(real // 60)}:{real % 60:05.2f} of the song, {len(x) / 44100:.0f} seconds, {pathlib.Path(out).stat().st_size // 1024} KB, was {lufs} LUFS")


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    if len(sys.argv) > 3: cut(sys.argv[1], sys.argv[2], float(sys.argv[3]))
    else:
        p, l = moments(sys.argv[1]); print(f"a beat every {p:.3f} s ({60 / p:.1f} a minute)"); [print(f"  {int(t // 60)}:{t % 60:05.2f}  score {s:.1f}") for s, t in l]
