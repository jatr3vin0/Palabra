#!/usr/bin/env python3
"""Objective sanity check of every shipped voice clip: exists, not silent, not clipped, not truncated. (Does not judge how it SOUNDS.)"""
import json, os, re, subprocess, tempfile, concurrent.futures as cf
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "voice-clips"))
m = json.load(open("manifest.json"))["clips"]
items = [(b, t, f) for b, d in m.items() for t, f in d.items()]
CACHE = os.path.join(tempfile.gettempdir(), "voice-clips-measured.json"); seen = json.load(open(CACHE)) if os.path.exists(CACHE) else {}  # a clip that has not changed since it was measured is not measured again
def probe(it):
    b, t, f = it
    if not os.path.exists(f): return (b, t, 0.0, None, None)
    s = os.stat(f); k = f"{f}|{s.st_size}|{s.st_mtime_ns}"
    if k in seen: return (b, t, *seen[k])
    r = measure(b, t, f); seen[k] = r[2:]; return r
def measure(b, t, f):
    vol = subprocess.run(["ffmpeg", "-nostdin", "-v", "info", "-i", f, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True, stdin=subprocess.DEVNULL).stderr
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", vol); dur = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3]) if d else 0
    mx = re.search(r"max_volume: (-?[\d.]+) dB", vol); mean = re.search(r"mean_volume: (-?[\d.]+) dB", vol)
    return (b, t, float(dur), float(mx.group(1)) if mx else None, float(mean.group(1)) if mean else None)
res = []
with cf.ThreadPoolExecutor(8) as ex:
    for i in range(0, len(items), 1500):  # what is measured is kept, also when the check is stopped half way
        res += ex.map(probe, items[i:i + 1500]); json.dump(seen, open(CACHE, "w"))
bad = [r for r in res if r[2] < 0.25 or r[3] is None or r[3] < -30 or r[3] >= -0.1 or (len(r[1]) > 20 and r[2] / len(r[1]) < 0.03)]
print(f"{len(res)} clips, {sum(r[2] for r in res)/60:.1f} min, problems: {len(bad)}")
for r in bad[:20]: print("  ", r)
raise SystemExit(1 if bad else 0)
