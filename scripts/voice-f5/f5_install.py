#!/usr/bin/env python3
"""Install the F5 clips that passed the Whisper check into public/voice-clips and record them in f5-state.json.

  python f5_install.py --out .voice-f5-out [--clips public/voice-clips]

Lines that failed verification keep their existing Kokoro clip and are recorded as status "fallback" (with what Whisper heard),
so `scripts/voice-check.py` can list them for a human to fix (rewrite the line, or add it to the pronunciation overrides).
"""
import argparse, glob, json, os, shutil
ap = argparse.ArgumentParser(); ap.add_argument("--out", required=True); ap.add_argument("--clips", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "voice-clips"))
a = ap.parse_args()
man = json.load(open(os.path.join(a.clips, "manifest.json")))["clips"]
valid = {(v, t): f for v, d in man.items() for t, f in d.items()}
sp = os.path.join(a.clips, "f5-state.json")
state = json.load(open(sp)) if os.path.exists(sp) else {"version": 1, "engine": "f5-spanish (jpgallegoar/F5-Spanish), reference voice scripts/voice-f5/ref_alex.wav", "clips": {}}
n_ok = n_fb = 0
for rf in sorted(glob.glob(os.path.join(a.out, "results-*.jsonl"))):
    for line in open(rf):
        r = json.loads(line)
        if valid.get((r["voice"], r["text"])) != r["file"]: continue  # the line was renamed/removed since
        src = os.path.join(a.out, r["file"])
        if r["ok"] and os.path.exists(src):
            os.makedirs(os.path.dirname(os.path.join(a.clips, r["file"])), exist_ok=True)
            shutil.copyfile(src, os.path.join(a.clips, r["file"]))
            state["clips"][r["file"]] = {"text": r["text"], "status": "f5", "score": r["score"], "tries": r["tries"]}; n_ok += 1
        elif state["clips"].get(r["file"], {}).get("status") != "f5":
            state["clips"][r["file"]] = {"text": r["text"], "status": "fallback", "score": r["score"], "heard": r["heard"]}; n_fb += 1
json.dump(state, open(sp, "w"), ensure_ascii=False, indent=0)
print(f"installed {n_ok} F5 clips, {n_fb} fallbacks; state now {sum(c['status']=='f5' for c in state['clips'].values())} f5 / {sum(c['status']=='fallback' for c in state['clips'].values())} fallback")
