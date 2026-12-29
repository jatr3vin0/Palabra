#!/usr/bin/env python3
"""Objective sanity check of every shipped voice clip: exists, not silent, not clipped, not truncated. (Does not judge how it SOUNDS.)"""
import hashlib, json, os, re, subprocess, concurrent.futures as cf
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "voice-clips"))
m = json.load(open("manifest.json"))["clips"]
items = [(b, t, f) for b, d in m.items() for t, f in d.items()]
CACHE = os.path.abspath("../../scripts/voice-f5/loudness.json"); seen = json.load(open(CACHE)) if os.path.exists(CACHE) else {}   # {file: [fingerprint of its bytes, seconds, loudest, mean]}: the same bytes always measure the same, so only what changed is measured (the file is part of the repository: GitHub's computers needed 6 minutes for all 13,000)
def probe(it):
    b, t, f = it
    if not os.path.exists(f): return (b, t, 0.0, None, None)
    k = hashlib.sha1(open(f, "rb").read()).hexdigest()[:12]
    if f in seen and seen[f][0] == k: return (b, t, *seen[f][1:])
    r = measure(b, t, f); fresh.append(f); seen[f] = [k, *r[2:]]; return r
fresh = []
def measure(b, t, f):
    vol = subprocess.run(["ffmpeg", "-nostdin", "-v", "info", "-i", f, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True, stdin=subprocess.DEVNULL).stderr
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", vol); dur = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3]) if d else 0
    mx = re.search(r"max_volume: (-?[\d.]+) dB", vol); mean = re.search(r"mean_volume: (-?[\d.]+) dB", vol)
    return (b, t, float(dur), float(mx.group(1)) if mx else None, float(mean.group(1)) if mean else None)
res = []
with cf.ThreadPoolExecutor(8) as ex:
    for i in range(0, len(items), 1500):  # what is measured is kept, also when the check is stopped half way
        res += ex.map(probe, items[i:i + 1500])
        if fresh: names = {x[2] for x in items}; open(CACHE, "w").write("{\n" + ",\n".join(f"{json.dumps(f)}:{json.dumps(v, separators=(',', ':'))}" for f, v in sorted(seen.items()) if f in names) + "\n}\n"); fresh.clear()
bad = [r for r in res if r[2] < 0.25 or r[3] is None or r[3] < -30 or r[3] >= -0.1 or (len(r[1]) > 20 and r[2] / len(r[1]) < 0.03)]
print(f"{len(res)} clips, {sum(r[2] for r in res)/60:.1f} min, problems: {len(bad)}")
for r in bad[:20]: print("  ", r)
raise SystemExit(1 if bad else 0)
