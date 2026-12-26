#!/usr/bin/env python3
"""Has Gemini paint one sheet of word pictures:  python3 scripts/pics/paint.py <sheet> <out.png> [--model id] [--size 2K] [--ref image ...] [--edit "what to change"]
The key is never here: the cloud environment adds it to the request (Network secrets). Every call is written down with its cost in src-art/word-pics/ledger.jsonl,
and nothing is painted once the total would pass BUDGET (owner: 20 dollars on 25 Dec, limit raised to 30 on 26 Dec)."""
import sys, os, json, base64, time, subprocess, urllib.request, urllib.error
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); LED = f"{ROOT}/src-art/word-pics/ledger.jsonl"; BUDGET = 29.7
PRICE = {"gemini-nano-banana-2.1": 30, "gemini-nano-banana-3": 30, "gemini-3-pro-image": 120, "gemini-3.1-flash-image": 60}   # dollars per million picture tokens
def opt(n, d=None): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
sheet, out = sys.argv[1], sys.argv[2]; model = opt("--model", "gemini-nano-banana-2.1"); size = opt("--size", "2K")
refs = [sys.argv[i + 1] for i, x in enumerate(sys.argv) if x == "--ref"] or [f"{ROOT}/src-art/word-pics/sheet-1.jpg"]
spent = sum(json.loads(l)["usd"] for l in open(LED)) if os.path.exists(LED) else 0
if spent + .15 > BUDGET: sys.exit(f"stopped: {spent:.2f} dollars spent of {BUDGET}")
text = opt("--edit") or subprocess.check_output([sys.executable, f"{ROOT}/scripts/pics/prompt.py", sheet], text=True)
parts = [{"text": text}] + [{"inlineData": {"mimeType": "image/png" if r.endswith("png") else "image/jpeg", "data": base64.b64encode(open(r, "rb").read()).decode()}} for r in refs]
body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": opt("--ratio", "3:2"), "imageSize": size}}}
for k in range(3):
    try:
        t = time.time(); r = json.loads(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=280).read()); break
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:500]; print("HTTP", e.code, msg)
        if e.code not in (429, 500, 503) or k == 2: sys.exit(1)
        time.sleep(8 * (k + 1))
u = r.get("usageMetadata", {}); pic = sum(d["tokenCount"] for d in u.get("candidatesTokensDetails", []) if d["modality"] == "IMAGE") or u.get("candidatesTokenCount", 0)
usd = round(pic * PRICE.get(model, 120) / 1e6 + u.get("promptTokenCount", 0) * (2 if "pro" in model else 1.5) / 1e6 + (u.get("candidatesTokenCount", 0) - pic + u.get("thoughtsTokenCount", 0)) * (12 if "pro" in model else 7.5) / 1e6, 4)
imgs = [p["inlineData"] for c in r.get("candidates", []) for p in c.get("content", {}).get("parts", []) if "inlineData" in p and not p.get("thought")]
os.makedirs(os.path.dirname(LED), exist_ok=True); open(LED, "a").write(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M"), "sheet": sheet, "model": model, "size": size, "usd": usd, "ok": bool(imgs)}) + "\n")
if not imgs: sys.exit("no picture came back: " + json.dumps(r)[:600])
open(out, "wb").write(base64.b64decode(imgs[-1]["data"])); print(f"{model} {size}: {out} in {time.time()-t:.0f}s, about {usd:.3f} dollars; {spent+usd:.2f} in all; tokens {json.dumps({k: v for k, v in u.items() if isinstance(v, int)})}")
