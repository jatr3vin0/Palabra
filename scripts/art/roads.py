#!/usr/bin/env python3
"""The roads' things: scripts/art/roads.txt (old drawing = painting) + roads-box.json (the box of each old drawing, measured in the browser) -> src/quest/data/roads.json
   {thing: [kind, name, x, y, w, h, flags]}: where the painting stands, in the roads' drawing units (contact point 0,0; up is minus). Word pictures are exported to public/hero/road/.
   python3 scripts/art/roads.py"""
import json, os, re, subprocess, unicodedata
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); Q = f"{R}/src/quest/data/"
art, cast, box = json.load(open(Q + "art.json")), json.load(open(Q + "cast.json")), json.load(open(f"{R}/scripts/art/roads-box.json"))
own = json.loads(subprocess.run(["bun", "run", f"{R}/scripts/art/own.ts"], capture_output=True, text=True, check=True).stdout.strip().split("\n")[-1])
raw = json.load(open(f"{R}/scripts/vocab/build5000/pic_overrides.json")); ids = {}
for w in json.load(open(Q + "vocab5000.json")): ids.setdefault(w["es"].lower(), w["id"])
plain = lambda s: re.sub(r"\W+", "_", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode())
os.makedirs(f"{R}/public/hero/road", exist_ok=True); out, bad, used = {}, [], set()
def pick(s):
    kind, name = s.split(":")
    if kind == "art": return ("art", name, art[name][:2]) if name in art else None
    if kind == "cast": return ("cast", name, cast[name][:2]) if name in cast else None
    if name not in own: return None
    f = f"{R}/data-src/pictos-raw/{raw.get(ids.get(name.lower(), ''), 'own_' + plain(name))}.webp"
    if os.path.exists(f): im = Image.open(f).convert("RGBA")
    else:
        _, st, i = own[name].split(":"); i = int(i); im = Image.open(f"{R}/public/pictos/s{st}.webp").convert("RGBA").crop((i % 12 * 192, i // 12 * 192, i % 12 * 192 + 192, i // 12 * 192 + 192))
    im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 30)).getbbox()); n = plain(name).lower(); im.save(f"{R}/public/hero/road/{n}.webp", quality=88, method=6); used.add(n + ".webp"); return ("road", n, im.size)
for l in open(f"{R}/scripts/art/roads.txt", encoding="utf8"):
    l = l.strip()
    if not l or l[0] == "#": continue
    k, v = l.split("=", 1); src, *opt = re.split(r" (?=x[\d.]|flip|dim|wide|hang|mid|code)", v); p = next((q for q in map(pick, src.split("|")) if q), None)
    if not p: bad.append(k); continue
    x, y, w, h = box.get(k) or [-40, -80, 80, 80]; big = next((float(o[1:]) for o in opt if o[0] == "x"), 1); iw, ih = p[2]
    if "wide" in opt: W, H = w, max(h, w * ih / iw * .6)                                    # floors: as wide as before, not flatter than it looks right
    else:
        f = (w * h / (iw * ih)) ** .5; f = min(f, 1.18 * w / iw, 1.18 * h / ih) if not (h < 55 or w < 55) else f; f *= big; W, H = iw * f, ih * f     # the same area as the old drawing, about in its box
    X = x + w / 2 - W / 2; Y = y if "hang" in opt or "wide" in opt else y + h / 2 - H / 2 if "mid" in opt else y + h - H
    out[k] = [p[0], p[1], round(X, 1), round(Y, 1), round(W, 1), round(H, 1), "".join(c for o, c in (("flip", "f"), ("dim", "d"), ("code", "c")) if o in opt)]
# ---- the signs' word pictures: one sheet, 12 to a row, 96 px each ----
said = dict((l.split("=") + [l])[:2] for l in open(f"{R}/scripts/art/signs.txt", encoding="utf8").read().split("\n") if l and l[0] != "#"); words = sorted(set(said.values())); none = [w for w in words if w not in own]; assert not none, none
sheet = Image.new("RGBA", (12 * 96, -(-len(words) // 12) * 96))
for i, n in enumerate(words):
    _, st, c = own[n].split(":"); c = int(c); sheet.paste(Image.open(f"{R}/public/pictos/s{st}.webp").convert("RGBA").crop((c % 12 * 192, c // 12 * 192, c % 12 * 192 + 192, c // 12 * 192 + 192)).resize((96, 96), Image.LANCZOS), (i % 12 * 96, i // 12 * 96))
sheet.save(f"{R}/public/hero/road/signs.webp", quality=74, alpha_quality=70, method=6); used.add("signs.webp"); json.dump({k: words.index(v) for k, v in sorted(said.items())}, open(Q + "signs.json", "w"), ensure_ascii=False, separators=(",", ":"))
for f in os.listdir(f"{R}/public/hero/road"):
    if f not in used and f.endswith(".webp"): os.remove(f"{R}/public/hero/road/{f}")
json.dump(out, open(Q + "roads.json", "w"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
size = sum(os.path.getsize(f"{R}/public/hero/road/{f}") for f in os.listdir(f"{R}/public/hero/road")) // 1024
print(len(out), "things painted;", len(used), f"word pictures exported, {size} KB; not painted yet:", " ".join(bad))
