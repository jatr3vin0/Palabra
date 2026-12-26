#!/usr/bin/env python3
"""Gives words the paintings we already have in the games (public/hero/art).  python3 scripts/pics/from_art.py <look-over sheet.png> [--install]
from_art.txt: art name|word,another form. Only words without a painting of their own are touched. After --install: build_atlas.py, lookalikes.py, proof.py as always."""
import json, os, sys, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = f"{H}/../.."; B = f"{R}/scripts/vocab/build5000/pic_overrides.json"
V = json.load(open(f"{R}/src/quest/data/vocab5000.json")); OV = json.load(open(B)); by = {}
for w in V: by.setdefault(w["es"].lower(), []).append(w)
plain = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn"); names = {}
for w in V: names.setdefault(plain(w["es"].lower()), []).append(w)
MINE = set(json.load(open(f"{H}/from_art.json"))) if os.path.exists(f"{H}/from_art.json") else set()  # given by this script before: painted again
own = lambda w: str(OV.get(w["id"], "")).startswith("own_") and w["id"] not in MINE; out = []
for l in open(f"{H}/from_art.txt", encoding="utf8"):
    if l[0] == "#" or not l.strip(): continue
    a, b = l.strip().split("|"); first = None
    for x in b.split(","):
        c = [w for k in (x, "el " + x, "la " + x, "los " + x, "las " + x) for w in by.get(k, names.get(k, []) if a.startswith("w-") else [])]
        for w in c[:1] + [w for w in c[1:] if w["en"] == c[0]["en"]]:
            if not own(w): out.append((a, w, first)); first = first or f"own_{w['id']}"
def pic(a):
    im = Image.open(f"{R}/public/hero/art/{a}.webp").convert("RGBA"); A = np.asarray(im).copy()
    solid = A[..., 3] > 150; lab, n = nd.label(nd.binary_dilation(solid, iterations=2)); box = nd.find_objects(lab); edge = lambda b: b[0].start < 3 or b[1].start < 3 or b[0].stop > im.height - 3 or b[1].stop > im.width - 3; big = [i + 1 for i, b in enumerate(box) if ((lab == i + 1) & solid).sum() > solid.sum() * .0012 and not (edge(b) and min(b[0].stop - b[0].start, b[1].stop - b[1].start) < 14)]  # faint smudges of the cutting, away from the thing itself, go
    A[~nd.binary_dilation(np.isin(lab, big), iterations=3)] = 0; im = Image.fromarray(A); im = im.crop(im.getbbox()); f = 244 / max(im.size); im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
    o = Image.new("RGBA", (256, 256)); o.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2)); return o
C = 14; look = Image.new("RGB", (C * 130, (len(out) + C - 1) // C * 160), "#f3efe4"); d = ImageDraw.Draw(look); F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14); G = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
for i, (a, w, same) in enumerate(out):
    o = pic(a).resize((112, 112), Image.LANCZOS); x, y = i % C * 130, i // C * 160; look.paste(o, (x + 9, y + 4), o); d.text((x + 5, y + 120), w["es"], font=F, fill="black"); d.text((x + 5, y + 139), w["en"][:20], font=G, fill="#666")
    if "--install" in sys.argv: slug = same or f"own_{w['id']}"; OV[w["id"]] = slug; same or pic(a).save(f"{R}/data-src/pictos-raw/{slug}.webp", "WEBP", quality=92)
look.save(sys.argv[1]); print(len(out), "words")
if "--install" in sys.argv: json.dump(OV, open(B, "w"), ensure_ascii=False, indent=0); json.dump(sorted(w["id"] for _, w, _ in out), open(f"{H}/from_art.json", "w"))
