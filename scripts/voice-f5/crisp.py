#!/usr/bin/env python3
"""A strong Spanish "ch" (owner, 26 Dec: "agáchate ... a small sh instead of strong ch Spanish sound").
What makes a "ch" is a moment of silence and then noise that begins AT ONCE; noise that swells up slowly is heard as "sh". The voice often lets it swell for 40 ms.
crisp(x, sr, at) takes the swelling away in front of every "ch" (silence, then the noise at full strength within 4 ms). `at` = the seconds where the ear
(sounds.py, Ear.places) heard a "ch": an "s" is never touched, it must swell. Used by f5_clips.py for every take."""
import subprocess, sys, numpy as np, soundfile as sf
def bursts(x, sr):
    """[(start, full, end)] in samples: hiss that comes out of silence (or begins the clip)"""
    n, w = int(sr * .002), int(sr * .008); win = np.hanning(w); N = max(0, (len(x) - w) // n)
    F = np.abs(np.fft.rfft(np.stack([x[i * n:i * n + w] * win for i in range(N)]), 512)) ** 2; f = np.fft.rfftfreq(512, 1 / sr); db = lambda a: 10 * np.log10(a + 1e-10)
    hi, lo, al = db(F[:, (f > 2300) & (f < 9500)].sum(1)), db(F[:, (f > 100) & (f < 1300)].sum(1)), db(F[:, f > 100].sum(1)); top = al.max(); on = (hi > lo + 3) & (al > top - 40); out = []; i = 0
    while i < N:
        if not on[i]: i += 1; continue
        j = i
        while j < N and (on[j] or on[j + 1:j + 5].any()): j += 1
        if 32 <= (j - i) * 2 <= 170:
            pk = hi[i:j].max(); a = max(0, i - 40); quiet = al[a:i + 1].min()
            if pk > top - 26 and (quiet < pk - 24 or i < 25): # out of silence, or the first sound of the clip
                full = next((k for k in range(i, j) if hi[k:k + 4].mean() > pk - 6), i); out.append((i * n, full * n, j * n))
        i = j
    return out
def crisp(x, sr, at):
    y = x.copy(); done = 0
    for a, full, end in bursts(x, sr):
        if full - a < sr * .014 or not any(a / sr - .05 <= t <= end / sr + .02 for t in at): continue # it begins at once already, or it is no "ch"
        cut = min(full - int(sr * .004), end - int(sr * .045)) # never leave less than 45 ms of noise
        if cut <= a: continue
        z = max(0, a - int(sr * .012)); r = int(sr * .004); g = np.ones(len(x)); g[z:cut] = .02; k = min(int(sr * .006), cut - z); g[z:z + k] = np.linspace(1, .02, k); g[cut:cut + r] = np.linspace(.02, 1, r); y *= g; done += 1
    return y, done
def write(path, y, sr):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-b:a", "64k", path], input=y.astype("<f4").tobytes(), check=True)
def fix(path, at):
    if not at: return 0
    x, sr = sf.read(path); x = x if x.ndim == 1 else x.mean(1); y, n = crisp(x, sr, at)
    if n: write(path, y, sr)
    return n
