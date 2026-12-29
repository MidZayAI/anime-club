"""Makes the draft's background music, audio/draft.mp3, from a calm song:  python tools/bgm.py <song> [out.mp3] [blend]
Evens out the loudness, cuts faded ends, blends the last few seconds into the first (blend: 5, or 0 for a song that already loops) and repeats a bit of each end at the other, so js/bgm.js can loop it without a gap."""
import pathlib, re, subprocess, sys
import numpy as np
SR, EDGE = 44100, .25


def main(src, out, blend=5):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-af", "dynaudnorm=f=1500:g=21:m=3:p=0.6", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    loud = np.abs(x).max(1) > .002; x = x[loud.argmax():len(x) - loud[::-1].argmax()]  # an mp3 has a little silence at both ends
    if blend:
        e = np.array([np.sqrt((x[i:i + SR] ** 2).mean()) for i in range(0, len(x) - SR, SR)]); ok = np.flatnonzero(e > .45 * np.median(e)); x = x[ok[0] * SR:(ok[-1] + 1) * SR]
        k = int(blend * SR); up = np.sin(np.linspace(0, np.pi / 2, k))[:, None]; x = np.concatenate([x[-k:] * up[::-1] + x[:k] * up, x[k:-k]])
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode("utf-8", "replace"))[-1])
    x = x * min(10 ** ((-19 - lufs) / 20), .95 / np.abs(x).max()); n = int(EDGE * SR); x = np.concatenate([x[-n:], x, x[:n]])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", out], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{out}: {len(x) / SR:.1f} seconds, {pathlib.Path(out).stat().st_size // 1024} KB, was {lufs} LUFS")


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else str(pathlib.Path(__file__).resolve().parent.parent / "audio/draft.mp3"), float(sys.argv[3]) if len(sys.argv) > 3 else 5)
