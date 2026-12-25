#!/usr/bin/env python3
"""The blind test: does a picture say its word to somebody who cannot read or hear it?   python3 scripts/pics/blind.py <shown.json> <out.json> [--words w,w] [--from n --to n]
Gemini sees 12 pictures at the size of a game button, cut from the game's own sheets, WITHOUT any word.
 1. open guess: what does it teach? (three guesses)       2. choice, only for a picture that was not guessed: which of 6 meanings is it? (the right one + the 5 nearest in the game: same subject, same stop)
 3. a second call, without the pictures, says whether one of the guesses means the word.
FAIL = the choice is wrong. LOOK = right in the choice, but not guessed freely: to be looked at by eye. Costs go into the ledger like the paintings."""
import sys, os, json, random, base64, io, time, re, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); LED = f"{ROOT}/src-art/word-pics/ledger.jsonl"; MODEL = "gemini-3.8-flash"
def opt(n, d): return type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
ALL = json.load(open(sys.argv[1])); own = [w for w in ALL if w["pic"].startswith("pic:") and len(w["pic"].split(":")[1]) == 3]; only = opt("--words", "")
W = [w for w in own if w["es"] in only.split(",")] if only else [w for w in own if opt("--from", 0) <= w["n"] < opt("--to", 99999)]
sheets = {s: Image.open(f"{ROOT}/public/pictos/s{s}.webp").convert("RGBA") for s in {w["pic"].split(":")[1] for w in W}}; random.seed(7)
def png(w):
    _, s, i = w["pic"].split(":"); i = int(i); x, y = i % 12 * 192, i // 12 * 192; c = sheets[s].crop((x, y, x + 192, y + 192)); o = Image.new("RGB", (208, 208), "#eef4f6"); o.paste(c, (8, 8), c); o = o.resize((128, 128), Image.LANCZOS); b = io.BytesIO(); o.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode()
usd = []
def ask(parts):
    body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2, "thinkingConfig": {"thinkingLevel": "low"}}}
    for k in range(4):
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=120).read()); u = r.get("usageMetadata", {})
            usd.append(u.get("promptTokenCount", 0) * .75e-6 + (u.get("candidatesTokenCount", 0) + u.get("thoughtsTokenCount", 0)) * 3.75e-6)
            return json.loads("".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"] if not p.get("thought")))
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, KeyError, ValueError) as e:
            if k == 3: print("no answer:", e, getattr(e, "read", lambda: b"")()[:200]); return None
            time.sleep(6 * (k + 1))
def rivals(w):
    near = [o for o in own if o["pic"] != w["pic"] and o["en"].lower() != w["en"].lower()]; near.sort(key=lambda o: (o["cat"] != w["cat"], abs(o["n"] - w["n"]) // 40, random.random())); return near[:5]
def batch(ws):
    pics = []; [pics.extend([{"text": f"Picture {i+1}:"}, {"inlineData": {"mimeType": "image/png", "data": png(w)}}]) for i, w in enumerate(ws)]
    g = ask([{"text": "These are small pictures from a game that teaches beginners a language without translation. Each one stands for ONE word or short everyday phrase (a thing, a person, an action, a quality, a place, a feeling, a greeting...). You do not know the word. Say what a normal person would think each picture stands for. Answer as JSON: a list of objects {\"n\": picture number, \"guesses\": [three short English guesses, the most likely first]}."}] + pics)
    if g is None: return []
    G = {int(x["n"]): x["guesses"] for x in g}
    j = ask([{"text": "A picture game: for each line, does at least one guess express the meaning, so that a player would connect the picture with it (a synonym, another form of the verb or the same idea is fine; a broader or neighbouring idea is not)? Answer as JSON: a list of {\"n\": number, \"ok\": true/false}.\n" + "\n".join(f"{i+1}. meaning: {w['es']} = {w['en']} | guesses: {', '.join(G.get(i+1, []))}" for i, w in enumerate(ws))}]) or []
    J = {int(x["n"]): x["ok"] for x in j}; res = []; hard = [i for i in range(len(ws)) if not J.get(i + 1)]; Cc = {}   # only what was not guessed gets the second question
    ch = []; [ch.append((lambda L: (random.shuffle(L), L)[1])([w["en"]] + [o["en"] for o in rivals(w)])) for w in ws]
    if hard:
        c = ask([{"text": "These are small pictures from a game that teaches beginners a language. For each picture choose the ONE meaning it shows best. Answer as JSON: a list of objects {\"n\": picture number, \"choice\": number of the meaning, \"sure\": 0-10, \"also\": [numbers of other meanings that would fit just as well]}."}] + [{"text": f"Picture {i+1} meanings: " + "; ".join(f"{k+1} = {m}" for k, m in enumerate(ch[i]))} for i in hard] + [p for i in hard for p in pics[i * 2:i * 2 + 2]])
        Cc = {int(x["n"]): x for x in c or []}
    for i, w in enumerate(ws):
        x = Cc.get(i + 1, {}); k = int(x.get("choice", 0)); res.append({"n": w["n"], "es": w["es"], "en": w["en"], "guesses": G.get(i + 1, []), "guessed": bool(J.get(i + 1)), "chose": ch[i][k - 1] if 0 < k <= 6 else "", "sure": x.get("sure"), "also": [ch[i][a - 1] for a in map(int, x.get("also", [])) if 0 < a <= 6 and ch[i][a - 1] != w["en"]]})
    return res
groups = [W[i::-(-len(W) // 12)] for i in range(-(-len(W) // 12))]      # neighbours in teaching order never sit in one batch
with ThreadPoolExecutor(8) as ex: R = sorted([r for b in ex.map(batch, groups) for r in b], key=lambda r: r["n"])
for r in R: r["verdict"] = "ok" if r["guessed"] else "FAIL" if r["chose"] != r["en"] else "LOOK"
json.dump(R, open(sys.argv[2], "w"), ensure_ascii=False, indent=0); open(LED, "a").write(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M"), "sheet": f"blind test of {len(R)}", "model": MODEL, "usd": round(sum(usd), 4), "ok": True}) + "\n")
for v in ("FAIL", "LOOK"): print(f"\n{v}:"); [print(f"  {r['es']} = {r['en']} | chose: {r['chose'] if v == 'FAIL' else 'right'} | guesses: {', '.join(r['guesses'])}") for r in R if r["verdict"] == v]
print(f"\n{len(R)} of {len(W)} tested: {sum(r['verdict'] == 'ok' for r in R)} understood freely, {sum(r['verdict'] == 'LOOK' for r in R)} to look at, {sum(r['verdict'] == 'FAIL' for r in R)} wrong; about {sum(usd):.2f} dollars")
