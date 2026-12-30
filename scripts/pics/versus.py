#!/usr/bin/env python3
"""OLD PAINTING AGAINST NEW PAINTING, before anything is exchanged (owner, 30 Dec 2026: "look at them, do not take it for granted that they have been fixed. If they pass then exchange them").
  python3 scripts/pics/cut_sheet.py <sheet.png> <sheet> --out <dir>      every new picture by itself
  python3 scripts/pics/versus.py blind <dir> <sheet> [...]               somebody who does not know the word (Gemini) says what old and new show, at the size of a button → <dir>/guesses.json
  python3 scripts/pics/versus.py show  <dir> <sheet> [...]               pairs old | new with word, meaning and what was guessed → <dir>/pairs_<n>.png, to be looked at
The guess is a second pair of eyes, never the judge: a person or Claude looks at every pair."""
import base64, io, json, os, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); LED = f"{ROOT}/src-art/word-pics/ledger.jsonl"; MODEL = "gemini-3.8-flash"; BUDGET = 29.7
what, D, sheets = sys.argv[1], sys.argv[2], sys.argv[3:]; RAW = f"{ROOT}/data-src/pictos-raw"
V = json.load(open(f"{ROOT}/src/quest/data/vocab5000.json")); by = {}; [by.setdefault(w["es"].lower(), w) for w in V]
M = json.load(open(f"{RAW}/map.json")); M.update(json.load(open(f"{ROOT}/scripts/vocab/build5000/pic_overrides.json"))); OLD = json.load(open(f"{D}/old.json")) if os.path.exists(f"{D}/old.json") else {}   # old.json: which file a word had before the exchange began
rows = []
for s in sheets:
    k = 0
    for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8"):
        if l.startswith(s + "|"): k += 1; ws = l.rstrip("\n").split("|")[1].split(","); w = by.get(ws[0].lower()); w and rows.append(dict(key=f"{s}_{k}", es=", ".join(ws), en=w["en"], old=OLD.get(w["id"]) or f"{RAW}/{M[w['id']]}.webp", new=f"{D}/{s}_{k}.webp"))
rows = [r for r in rows if os.path.exists(r["new"])]; G = json.load(open(f"{D}/guesses.json")) if os.path.exists(f"{D}/guesses.json") else {}
def card(p, n=128): im = Image.open(p).convert("RGBA"); im.thumbnail((int(n * .94),) * 2, Image.LANCZOS); o = Image.new("RGB", (n, n), "#eef4f6"); o.paste(im, ((n - im.width) // 2, (n - im.height) // 2), im); return o
if what == "blind":
    todo = [(r[v], r) for v in ("old", "new") for r in rows if r[v] not in G]; usd = []
    if sum(json.loads(l)["usd"] for l in open(LED)) + len(todo) * .0006 > BUDGET: sys.exit("no money left for the test")
    def ask(parts):
        body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2, "thinkingConfig": {"thinkingLevel": "low"}}}
        for k in range(4):
            try:
                r = json.loads(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=100).read()); u = r.get("usageMetadata", {})
                usd.append(u.get("promptTokenCount", 0) * .75e-6 + (u.get("candidatesTokenCount", 0) + u.get("thoughtsTokenCount", 0)) * 3.75e-6)
                return json.loads("".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"] if not p.get("thought")))
            except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as e:
                if k == 3: print("no answer:", e); return []
                time.sleep(5 * (k + 1))
    def group(part):
        pics = []
        for i, (p, _) in enumerate(part): b = io.BytesIO(); card(p).save(b, "PNG"); pics += [{"text": f"Picture {i+1}:"}, {"inlineData": {"mimeType": "image/png", "data": base64.b64encode(b.getvalue()).decode()}}]
        g = ask([{"text": "These are small pictures from a game that teaches beginners a language without translation. Each one stands for ONE word or short everyday phrase (a thing, a person, an action, a quality, a place, a feeling, a greeting...). You do not know the word. Say what a normal person would think each picture stands for. Answer as JSON: a list of objects {\"n\": picture number, \"guesses\": [three short English guesses, the most likely first]}."}] + pics); g = {int(x["n"]): x["guesses"] for x in g}
        j = ask([{"text": "A picture game: for each line, does at least one guess express the meaning, so that a player would connect the picture with it (a synonym, another form of the verb or the same idea is fine; a broader or neighbouring idea is not)? Answer as JSON: a list of {\"n\": number, \"ok\": true/false}.\n" + "\n".join(f"{i+1}. meaning: {r['es']} = {r['en']} | guesses: {', '.join(g.get(i+1, []))}" for i, (_, r) in enumerate(part))}]); j = {int(x["n"]): x["ok"] for x in j}
        return [(p, {"g": g.get(i + 1, []), "ok": bool(j.get(i + 1))}) for i, (p, _) in enumerate(part) if i + 1 in g]
    n = -(-len(todo) // 12); groups = [todo[i::n] for i in range(n)]
    with ThreadPoolExecutor(8) as ex: [G.update(dict(x)) for x in ex.map(group, groups)]
    json.dump(G, open(f"{D}/guesses.json", "w"), ensure_ascii=False, indent=0); open(LED, "a").write(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M"), "sheet": f"old against new, {len(todo)} pictures", "model": MODEL, "usd": round(sum(usd), 4), "ok": True}) + "\n")
    done = [r for r in rows if r["old"] in G and r["new"] in G]; print(f"{len(done)} of {len(rows)} pairs; understood without the word: old {sum(G[r['old']]['ok'] for r in done)}, new {sum(G[r['new']]['ok'] for r in done)}; {sum(usd):.3f} dollars")
else:
    B = lambda z, b="-Bold": ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf", z); W, H, C, R = 396, 262, 4, 6
    def line(d, x, y, t, f, col, w):
        while d.textlength(t, f) > w and f.size > 8: f = f.font_variant(size=f.size - 1)
        d.text((x, y), t, font=f, fill=col)
    for p in range(0, len(rows), C * R):
        im = Image.new("RGB", (C * W, R * H), "#fffaf0"); d = ImageDraw.Draw(im)
        for k, r in enumerate(rows[p:p + C * R]):
            x, y = k % C * W, k // C * H; d.rounded_rectangle((x + 2, y + 2, x + W - 2, y + H - 2), 10, "#eef4f6", "#9fb2ba"); im.paste(card(r["old"], 192), (x + 4, y + 4)); im.paste(card(r["new"], 192), (x + 200, y + 4)); d.line((x + 198, y + 8, x + 198, y + 196), fill="#9fb2ba")
            line(d, x + 8, y + 198, f"{r['key']}  {r['es']} = {r['en']}", B(15), "#1b2b4a", W - 16)
            for v, yy in (("old", 219), ("new", 238)): g = G.get(r[v]); line(d, x + 8, y + yy, f"{v}: " + ("+ " if g and g["ok"] else "- ") + ", ".join(g["g"]) if g else v, B(12, ""), "#1d7a3a" if g and g["ok"] else "#a0342a", W - 16)
        im.save(f"{D}/pairs_{p // (C * R) + 1}.png")
    print(len(rows), "pairs,", -(-len(rows) // (C * R)), "pages")
