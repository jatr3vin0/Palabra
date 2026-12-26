"""emo.txt -> src/quest/data/emo.json : emoji -> "pic:<sheet>:<cell>" or "art:<name>". Prints what has no painting yet. python3 scripts/art/emo.py"""
import json, os, re, subprocess, unicodedata
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
art = json.load(open(f"{R}/src/quest/data/art.json"))
own = json.loads(subprocess.run(["bun", "run", f"{R}/scripts/art/own.ts"], capture_output=True, text=True, check=True).stdout.strip().split("\n")[-1])
plain = lambda s: s.lower().strip()
out, no_word, no_art = {}, [], []
for r in open(f"{R}/scripts/art/emo.txt"):
    r = r.strip()
    if not r or r[0] == "#": continue
    e, v = r.split("="); k = e.replace("\ufe0f", "")
    if v.startswith("art:c:") or v.startswith("ui:"): continue
    if v.startswith("art:"):
        n = v[4:].split(":")[0]
        if n in art: out[k] = v
        else: no_art.append((e, n))
    elif plain(v) in own: out[k] = own[plain(v)]
    elif "w-" + "".join(c for c in unicodedata.normalize("NFD", v) if not unicodedata.combining(c)) in art: out[k] = "art:w-" + "".join(c for c in unicodedata.normalize("NFD", v) if not unicodedata.combining(c))
    else: no_word.append((e, v))
# one sheet, 128 px cells, 20 across: public/hero/emo.webp ; emo.json: emoji -> cell (negative = mirrored, -1 - cell)
from PIL import Image
C, COLS = 128, 20
cells, index = {}, {}
for k, v in out.items():
    flip = v.endswith(":flip"); src = v[:-5] if flip else v
    n = cells.setdefault(src, len(cells)); index[k] = -1 - n if flip else n
sheet = Image.new("RGBA", (C * COLS, C * -(-len(cells) // COLS)))
for src, n in cells.items():
    if src.startswith("pic:"):
        _, st, i = src.split(":"); im = Image.open(f"{R}/public/pictos/s{st}.webp").convert("RGBA"); i = int(i); im = im.crop((i % 12 * 192, i // 12 * 192, i % 12 * 192 + 192, i // 12 * 192 + 192))
    else: im = Image.open(f"{R}/public/hero/art/{src[4:]}.webp").convert("RGBA")
    b = im.getchannel("A").point(lambda a: 255 * (a > 30)).getbbox(); im = im.crop(b); k = (C - 6) / max(im.size); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    sheet.paste(im, (n % COLS * C + (C - im.width) // 2, n // COLS * C + (C - im.height) // 2))
sheet.save(f"{R}/public/hero/emo.webp", quality=70, alpha_quality=75, method=6)
json.dump(index, open(f"{R}/src/quest/data/emo.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(index), "emoji painted,", sheet.size, os.path.getsize(f"{R}/public/hero/emo.webp") // 1024, "KB")
print("no own picture of the word:", " ".join(f"{e}{v}" for e, v in no_word)); print("not painted yet:", " ".join(f"{e}{v}" for e, v in no_art))
