#!/usr/bin/env python3
"""The voice standard, enforced. Every spoken line must have a clip, and every clip must be an F5-verified one.

  python3 scripts/voice-check.py [--strict] [--asr N]

  exit 2  a line in the manifest has no clip file, or the manifest lists text with no state (run scripts/voice.sh)
  exit 1  (--strict) some lines are only Kokoro "fallback" clips or were never F5-processed
  --asr N re-verifies N random clips with Whisper (needs .venv-f5) — a spot test of what is actually shipped
Also runs the objective audio sanity check (scripts/check-voice-clips.py).
"""
import json, os, random, subprocess, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
cl = os.path.join(root, "public", "voice-clips")
man = json.load(open(os.path.join(cl, "manifest.json")))["clips"]
sp = os.path.join(cl, "f5-state.json")
st = json.load(open(sp))["clips"] if os.path.exists(sp) else {}
lines = [(v, t, f) for v, d in man.items() for t, f in d.items()]
missing = [l for l in lines if not os.path.exists(os.path.join(cl, l[2]))]
# The manifest only knows lines it was generated from. Compare it with everything the games can say NOW, or "0 missing" can be false.
say = "import {questLines} from './src/quest/corpus'; console.log(JSON.stringify(questLines()))"
r = subprocess.run(["bun", "-e", say], cwd=root, capture_output=True, text=True)
if r.returncode: print("FAIL: could not list the game lines (needs bun)\n" + r.stderr[-400:]); sys.exit(2)
game = json.loads(r.stdout.strip().splitlines()[-1]); known = man.get("narrator", {})
unlisted = [t for t in dict.fromkeys(game) if t not in known]
print(f"{len(set(game))} lines the games can say: {len(unlisted)} not in the manifest")
for t in unlisted[:15]: print(f"   no recording: {t[:70]!r}")
status = {"f5": [], "fallback": [], "never": []}
for v, t, f in lines:
    s = st.get(f)
    status["f5" if s and s["status"] == "f5" and s["text"] == t else "fallback" if s and s["status"] == "fallback" else "never"].append((v, t, f))
print(f"{len(lines)} spoken lines: {len(status['f5'])} F5-verified · {len(status['fallback'])} Kokoro fallback · {len(status['never'])} not yet F5-processed · {len(missing)} missing")
for v, t, f in status["fallback"][:15]: print(f"   fallback [{v}] {t[:60]!r}  heard: {st[f].get('heard','')[:50]!r}")
if "--asr" in sys.argv:
    n = int(sys.argv[sys.argv.index("--asr") + 1]); py = os.path.join(root, ".venv-f5", "bin", "python")
    sample = random.sample(status["f5"], min(n, len(status["f5"])))
    code = "import sys,json,re,unicodedata,difflib;from transformers import pipeline;a=pipeline('automatic-speech-recognition',model='openai/whisper-small',device=-1)\n" \
           "def nm(s):\n s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if unicodedata.category(c)!='Mn');return re.sub(r'\\s+',' ',re.sub(r'[^a-z0-9ñ ]',' ',s)).strip()\n" \
           "bad=0\nfor v,t,f in json.load(sys.stdin):\n h=a(f,generate_kwargs={'language':'spanish'})['text'];r=difflib.SequenceMatcher(None,nm(h),nm(t)).ratio()\n if r<0.75: bad+=1;print('  ASR MISMATCH',repr(t[:50]),'->',repr(h[:50]),round(r,2))\nprint('ASR spot test:',len(json.load(open('/dev/null')) if False else []) or 'done','bad =',bad);sys.exit(1 if bad else 0)"
    r = subprocess.run([py, "-c", code], input=json.dumps([(v, t, os.path.join(cl, f)) for v, t, f in sample]), text=True)
    if r.returncode: sys.exit(1)
# THE STRONG SYLLABLE (owner: "Oeste and cae sound a little off"). Every one-word clip was measured (scripts/voice-f5/stress.py); stress-wrong.json names the takes that lean on the
# wrong one. A name leaves the list by being recorded again: the check compares the sound file itself, so an old take can never slip back in.
import hashlib
wrong = json.load(open(os.path.join(root, "scripts", "voice-f5", "stress-wrong.json")))
off = [w for w, h in wrong.items() if w in known and os.path.exists(os.path.join(cl, known[w])) and hashlib.sha1(open(os.path.join(cl, known[w]), "rb").read()).hexdigest()[:12] == h]
print(f"strong syllable: {len(off)} of {len(known)} recordings still lean on the wrong one" + (": " + ", ".join(off[:12]) if off else ""))
# SWALLOWED ENDS (worker 1, 29 Dec 2026: "derech", "catorc"). Whisper writes the whole word all the same, so every clip was listened to by the sound model (scripts/voice-f5/listen.py) and
# what it heard is kept with the fingerprint of the very file. A clip nobody listened to fails like one with a missing end: "not checked" never counts as "fine".
sys.path.insert(0, os.path.join(root, "scripts", "voice-f5")); import listen
new, short = listen.report()
print(f"listened to for swallowed ends: {len(listen.expected()) - len(new)} of {len(listen.expected())} recordings, {len(short)} with a missing vowel or syllable")
if new: text = {f: t for _, t, f in lines}; print(f"   nobody has listened to these {len(new)}: " + ", ".join(text.get(f, f)[:40] for f in new))
for f, x, why in short[:12]: print(f"   {x[:60]!r}: {why[:110]}")
rc = subprocess.run([sys.executable, os.path.join(root, "scripts", "check-voice-clips.py")]).returncode
if missing or rc or unlisted: print("FAIL: missing or broken clips — run scripts/voice.sh"); sys.exit(2)
if "--strict" in sys.argv and (status["fallback"] or status["never"]):
    print("FAIL (--strict): every spoken line must be F5-verified — run scripts/voice.sh, then fix any fallback lines (reword them or add a pronunciation override)"); sys.exit(1)
if "--strict" in sys.argv and off: print("FAIL (--strict): words said with the wrong strong syllable: record them again (colab/batch.json)"); sys.exit(1)
if "--strict" in sys.argv and (new or short): print("FAIL (--strict): recordings nobody listened to, or with a swallowed end: scripts/voice-f5/listen.py measure, join, judge; then record them again"); sys.exit(1)
print("OK")
