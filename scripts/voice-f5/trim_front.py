#!/usr/bin/env python3
"""Cuts away what does not belong in front of a line: "es bueno ¿Cómo se juega?" (the end of the voice sample ran into it), "e Dilo otra vez". The words themselves stay the same recording.
  python scripts/voice-f5/trim_front.py <list.json: [file, ...]> <outfolder>     (F5 venv) writes the new clips and results-0.jsonl (ok = heard again: nothing before the first word, the same words and the same ending)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import listen; from sounds import Ear, _match, front, clipped, faults
CL = listen.CL; E = listen.expected(); files = json.load(open(sys.argv[1])); D = sys.argv[2]; os.makedirs(D, exist_ok=True); ear = Ear(); out = open(os.path.join(D, "results-0.jsonl"), "w"); n = 0
quiet = lambda x, sr: np.concatenate([np.random.RandomState(0).randn(int(.4 * sr)) * 1e-4, x, np.random.RandomState(1).randn(int(.4 * sr)) * 1e-4])
def hear(x, sr, t): sf.write("/tmp/trim.wav", quiet(x, sr), sr); return ear.hear("/tmp/trim.wav"), ear.ending(t)
for f in files:
    t = E[f]; x, sr = sf.read(os.path.join(CL, f)); x = x.mean(1) if x.ndim > 1 else x; h, e0 = hear(x, sr, t); at = list(ear.at); hs = h.split(); Ex, words, got = _match(t, h)
    k = next((i for i, p in enumerate(hs) if got and p[0] == got[min(got)][0]), 0); best = None
    if front(t, h).startswith("before") and k:
        a, b = (at[k - 1] * .02 - .4) * sr, (at[k] * .02 + .0125 - .4) * sr   # from the last sound that is too much to the first one of the line
        env = np.convolve(np.abs(x), np.ones(int(.008 * sr)) / int(.008 * sr), "same"); lo = max(0, int(a)); hi = max(lo + 1, int(b)); cuts = [lo + int(np.argmin(env[lo:hi]))] + [int(lo + (hi - lo) * q) for q in (.5, .65, .8, .9)]
        for c in cuts:
            y = x[c:].copy(); r = int(.006 * sr); y[:r] *= np.linspace(0, 1, r); h2, e2 = hear(y, sr, t); E2, _, g2 = _match(t, h2)
            if not front(t, h2) and len(g2) >= len(got) and not clipped(t, h2) and not faults(t, h2) and (e2 is None or e2 >= .5): best = (y, h2, c / sr); break
    if best:
        os.makedirs(os.path.dirname(os.path.join(D, f)), exist_ok=True); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "64k", os.path.join(D, f)], input=best[0].astype("<f4").tobytes(), check=True); n += 1
    out.write(json.dumps(dict(file=f, text=t, ok=bool(best), heard=best[1] if best else h, was=h, cut=round(best[2], 3) if best else 0), ensure_ascii=False) + "\n"); out.flush()
print(n, "of", len(files), "repaired")
