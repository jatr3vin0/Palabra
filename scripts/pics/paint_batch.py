#!/usr/bin/env python3
"""Paints many sheets in one order at HALF price (Gemini Batch API; it may take minutes or hours).
  python3 scripts/pics/paint_batch.py send <folder> <sheet> [sheet ...]     → writes <folder>/batch_<n>.json with the order's name
  python3 scripts/pics/paint_batch.py get  <folder>                         → fetches every finished order: <folder>/<sheet>.png, cost into the ledger
The same budget as paint.py; the money of an open order is set aside, so two orders can never pass the limit together."""
import sys, os, json, base64, time, subprocess, glob, urllib.request, urllib.error, io
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); LED = f"{ROOT}/src-art/word-pics/ledger.jsonl"; API = "https://generativelanguage.googleapis.com/v1beta/"; MODEL = "gemini-nano-banana-2.1"; BUDGET = 19.7; EACH = .037
def call(url, body=None):
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(API + url, json.dumps(body).encode() if body is not None else None, {"Content-Type": "application/json"}), timeout=280).read())
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code} {e.read().decode()[:600]}")
what, folder, sheets = sys.argv[1], sys.argv[2], sys.argv[3:]; spent = sum(json.loads(l)["usd"] for l in open(LED)); openb = [f for f in glob.glob(f"{folder}/batch_*.json") if not json.load(open(f)).get("done")]
if what == "send":
    kept = sum(len(json.load(open(f))["sheets"]) for f in openb) * EACH
    if spent + kept + len(sheets) * EACH > BUDGET: sys.exit(f"stopped: {spent:.2f} spent, {kept:.2f} on order, {len(sheets) * EACH:.2f} asked, limit {BUDGET}")
    b = io.BytesIO(); im = Image.open(f"{ROOT}/src-art/word-pics/sheet-1.jpg").convert("RGB"); im.thumbnail((1200, 1200)); im.save(b, "JPEG", quality=88); ref = base64.b64encode(b.getvalue()).decode()
    reqs = [{"request": {"contents": [{"role": "user", "parts": [{"text": subprocess.check_output([sys.executable, f"{ROOT}/scripts/{'art' if s.startswith(('cast', 'obj', 'bg-', 'ter-')) else 'pics'}/prompt.py", s], text=True)}, {"inlineData": {"mimeType": "image/jpeg", "data": ref}}] + ([{"inlineData": {"mimeType": "image/jpeg", "data": base64.b64encode(open(f"{ROOT}/src-art/hero-ref.jpg", "rb").read()).decode()}}] if s.startswith("cast") else [])}], "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": "16:9" if s.startswith("bg-") else "1:1" if s.startswith("ter-") else "4:3", "imageSize": "1K" if s.startswith("ter-") else "2K"}}}, "metadata": {"key": s}} for s in sheets]
    r = call(f"models/{MODEL}:batchGenerateContent", {"batch": {"displayName": "palabra-" + sheets[0], "inputConfig": {"requests": {"requests": reqs}}}})
    n = len(glob.glob(f"{folder}/batch_*.json")) + 1; json.dump({"name": r["name"], "sheets": sheets, "at": time.strftime("%Y-%m-%d %H:%M")}, open(f"{folder}/batch_{n}.json", "w")); print("ordered", len(sheets), "sheets:", r["name"], f"· {spent:.2f} dollars spent, {kept + len(sheets) * EACH:.2f} on order")
else:
    for f in openb:
        o = json.load(open(f)); r = call(o["name"]); st = r.get("metadata", {}).get("state") or r.get("state"); print(o["name"], st, r.get("metadata", {}).get("batchStats", ""))
        if "SUCCEEDED" not in str(st) and not r.get("done"): continue
        got = []
        for x in (r.get("response") or r.get("metadata", {}).get("output", {})).get("inlinedResponses", {}).get("inlinedResponses", []):
            s = x["metadata"]["key"]; y = x.get("response", {}); u = y.get("usageMetadata", {}); pic = sum(d["tokenCount"] for d in u.get("candidatesTokensDetails", []) if d["modality"] == "IMAGE") or u.get("candidatesTokenCount", 0)
            usd = round((pic * 30 + u.get("promptTokenCount", 0) * 1.5 + (u.get("candidatesTokenCount", 0) - pic + u.get("thoughtsTokenCount", 0)) * 7.5) / 2e6, 4); im = [p["inlineData"]["data"] for c in y.get("candidates", []) for p in c.get("content", {}).get("parts", []) if "inlineData" in p and not p.get("thought")]
            open(LED, "a").write(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M"), "sheet": s, "model": MODEL + " batch", "size": "2K", "usd": usd, "ok": bool(im)}) + "\n")
            if im: open(f"{folder}/{s}.png", "wb").write(base64.b64decode(im[-1])); got.append(s)
            else: print("  no picture for", s, str(x.get("error") or y)[:200])
        o["done"] = True; o["got"] = got; json.dump(o, open(f, "w")); print("  saved", " ".join(got), f"· {sum(json.loads(l)['usd'] for l in open(LED)):.2f} dollars spent in all")
