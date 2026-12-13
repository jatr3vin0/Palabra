#!/usr/bin/env python3
"""Objective sanity check of every shipped voice clip: exists, not silent, not clipped, not truncated. (Does not judge how it SOUNDS.)"""
import json, os, re, subprocess, concurrent.futures as cf
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "voice-clips"))
m = json.load(open("manifest.json"))["clips"]
items = [(b, t, f) for b, d in m.items() for t, f in d.items()]
def probe(it):
    b, t, f = it
    if not os.path.exists(f): return (b, t, 0.0, None, None)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip()
    vol = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    mx = re.search(r"max_volume: (-?[\d.]+) dB", vol); mean = re.search(r"mean_volume: (-?[\d.]+) dB", vol)
    return (b, t, float(dur or 0), float(mx.group(1)) if mx else None, float(mean.group(1)) if mean else None)
with cf.ThreadPoolExecutor(8) as ex: res = list(ex.map(probe, items))
bad = [r for r in res if r[2] < 0.25 or r[3] is None or r[3] < -30 or r[3] >= -0.1 or (len(r[1]) > 20 and r[2] / len(r[1]) < 0.03)]
print(f"{len(res)} clips, {sum(r[2] for r in res)/60:.1f} min, problems: {len(bad)}")
for r in bad[:20]: print("  ", r)
raise SystemExit(1 if bad else 0)
