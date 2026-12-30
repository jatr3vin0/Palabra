#!/usr/bin/env python3
"""WHAT A PERSON HAS LOOKED AT AND READ. "It was changed" is never "it is right" (docena, December 2026: painted again with 8 eggs and counted as repaired).
  python3 quality/approve.py check pictures|words              ends with 0: everything is approved · 3: a person has to look (list and contact sheet in .quality/review/)
  python3 quality/approve.py add pictures docena pan --by Jorge --saw "12 eggs in two rows, bread"      after looking at it at the size of the card, next to its word
  python3 quality/approve.py same pictures                                               before the commit, after pictures were exchanged: their untouched neighbours on the same sheet keep their approval
  python3 quality/approve.py add words docena --by Jorge --saw "meaning and sentence read"
quality/approved/pictures.tsv: word, fingerprint of the picture as the game shows it (the cell of the finished sheet, every pixel), day, who, what was seen.  words.tsv: the same for "word | meaning | example sentence".
An approval belongs to exactly this painting or text. Whatever is painted, cut or written again loses it by itself; what was not touched is never asked for again."""
import hashlib, json, os, subprocess, sys, time
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); os.chdir(R); OUT = os.path.join(os.environ.get("QUALITY_DIR", ".quality"), "review")
now = lambda: json.loads(subprocess.run(["bun", "quality/inventory.ts"], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])["words"]
sheets = {}
def cell(ref):
    from PIL import Image
    _, s, i = ref.split(":"); i = int(i)
    if s not in sheets: sheets[s] = Image.open(f"public/pictos/s{s}.webp").convert("RGBA")
    c = 192 if int(s) >= 1000 else 96; n = 576 // c; return sheets[s].crop((i % n * c, i // n * c, i % n * c + c, i // n * c + c))
def pictures():
    code = open("src/quest/pictureLayouts.ts", "rb").read(); one = lambda r: cell(r).convert("RGBa").tobytes()   # a few pictures are put together by the game out of several cells: then the cells and that code count
    return {w["id"]: hashlib.sha256(one(w["pic"]) + (b"" if w["drawn"] is None else b"".join(one(r) for r in w["drawn"]) + code)).hexdigest()[:16] for w in now() if w["pic"].startswith("pic:")}
def words(): return {w["id"]: hashlib.sha256(f'{w["es"]}|{w["en"]}|{w["sentence"]}'.encode()).hexdigest()[:16] for w in now()}
KIND = {"pictures": pictures, "words": words}
def table(kind):
    p = f"quality/approved/{kind}.tsv"
    rows = {}
    if os.path.exists(p):
        with open(p, encoding="utf8") as source:
            for line in source:
                if not line.strip() or line.startswith("#"): continue
                fields = line.rstrip("\n").split("\t")
                name = fields[0]
                if name in rows or len(fields) < 5 or not all(f.strip() for f in fields[:5]):
                    print(f"LOOK {kind}: incomplete or duplicate approval for {name}")
                    sys.exit(3)
                rows[name] = fields
    return rows
def write(kind, t):
    os.makedirs("quality/approved", exist_ok=True); open(f"quality/approved/{kind}.tsv", "w", encoding="utf8").write("#word\tfingerprint\tday\twho\twhat was seen\n" + "".join("\t".join(t[k]) + "\n" for k in sorted(t)))
def sheet(ids):   # the pictures that wait for a pair of eyes, large and on the white of the card, with the word
    from PIL import Image, ImageDraw
    ref = {w["id"]: w for w in now()}; n = min(6, len(ids)); s = Image.new("RGB", (n * 220, -(-len(ids) // n) * 260), "white"); d = ImageDraw.Draw(s)
    for k, i in enumerate(ids): im = cell(ref[i]["pic"]).resize((200, 200)); x, y = k % n * 220 + 10, k // n * 260 + 6; s.paste(im, (x, y), im); d.text((x, y + 206), f'{ref[i]["es"]}\n{ref[i]["en"][:34]}', fill="black", font_size=16)
    os.makedirs(OUT, exist_ok=True); p = f"{OUT}/pictures.png"; s.save(p); return p
def main(a):
    cmd, kind = a[0], a[1]; have, t = KIND[kind](), table(kind)
    if cmd == "check":
        new = [i for i in have if i not in t]; other = [i for i in have if i in t and t[i][1] != have[i]]; gone = [i for i in t if i not in have]; no = new + other
        if not no and not gone: print(f"ok   {kind}: {len(have)} approved, exactly as they are shown today"); return 0
        if gone: print(f"{kind}: {len(gone)} approved ones are no longer in the game: {' '.join(gone[:20])}")
        if other: print(f"{kind}: {len(other)} are not what was approved any more: {' '.join(other[:40])}")
        if new: print(f"{kind}: {len(new)} nobody has approved: {' '.join(new[:40])}")
        if no and kind == "pictures": print("look at", sheet(no[:120]), "(as the game paints them, also those it puts together: node quality/look.cjs " + " ".join(f"'{i}'" for i in no[:24]) + ")")
        if no and kind == "words": ref = {w["id"]: w for w in now()}; print("\n".join(f'  {i}: {ref[i]["es"]} = {ref[i]["en"]} · {ref[i]["sentence"]}' for i in no[:40]))
        print(f"then: python3 quality/approve.py add {kind} <words> --by <who> --saw \"<what is to be seen>\""); return 3
    if cmd == "same":   # neighbours of an exchanged picture: their sheet was saved again. The same painting (its file untouched since the last commit, less than 3 of 255 away from the sheet of that commit) keeps its approval, with the old day and name
        import io, subprocess, numpy as np
        from PIL import Image
        git = lambda *q: subprocess.run(["git", *q], capture_output=True).stdout; raw = {x.split("/")[-1][:-5] for x in git("status", "--porcelain", "data-src/pictos-raw").decode().split() if x.endswith(".webp")}; src = json.load(open("data-src/pictos-raw/map.json")); src.update(json.load(open("scripts/vocab/build5000/pic_overrides.json")))
        ref, sheets, kept, no = {w["id"]: w for w in now()}, {}, 0, []; white = lambda im: (lambda b: (b.paste(im, (0, 0), im), np.asarray(b).astype(int))[1])(Image.new("RGB", im.size, "white"))
        for i in have:
            if i not in t or t[i][1] == have[i]: continue
            _, s, n = ref[i]["pic"].split(":"); n = int(n); c = 192 if int(s) >= 1000 else 96; r = 576 // c
            if s not in sheets: sheets[s] = Image.open(io.BytesIO(git("show", f"HEAD:public/pictos/s{s}.webp"))).convert("RGBA")
            far = np.abs(white(sheets[s].crop((n % r * c, n // r * c, n % r * c + c, n // r * c + c))) - white(cell(ref[i]["pic"]).convert("RGBA"))).mean()
            if src.get(i) in raw or far > 3: no.append(i)
            else: t[i][1] = have[i]; kept += 1
        write(kind, t); print(f"{kept} are the same painting, saved again; {len(no)} have to be looked at: {' '.join(no[:60])}"); return 0
    who, saw = (a[a.index(x) + 1] if x in a else "" for x in ("--by", "--saw")); ids = [x for x in a[2:] if not x.startswith("--") and x not in (who, saw)]
    if not (who and saw and ids): print("say who looked (--by) and what was seen (--saw)"); return 2
    for i in ids:
        if i not in have: print("there is no", i); return 2
        t[i] = [i, have[i], time.strftime("%Y-%m-%d"), who, saw]
    write(kind, {k: v for k, v in t.items() if k in have}); print(len(ids), "approved"); return 0
if __name__ == "__main__": sys.exit(main(sys.argv[1:]))
