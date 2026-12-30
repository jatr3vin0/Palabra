#!/usr/bin/env python3
"""Pictures put together from finished paintings, where the painter gets the MEANING wrong however it is asked (30 Dec 2026: in its family trees the aunt was married to the mother, so she read as "daughter").
Run by install.sh after mend.py; the parts are kept in src-art/word-pics/parts/.   python3 scripts/pics/compose.py [--sheet out.png]
  tree    who somebody is to THE BOY: he and the person asked for are in colour, everybody else is pale; every line is drawn, so it is right
  verdad  the girl who tells the truth, beside the pale liar of "mentira"
  SHARE   two words with one meaning have one painting"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f"{H}/../.."); R = f"{ROOT}/data-src/pictos-raw/"; P = f"{ROOT}/src-art/word-pics/parts/"; B = f"{ROOT}/scripts/vocab/build5000/pic_overrides.json"
Z = 1536; INK = (74, 38, 34, 255); SHARE = {"siguiente": ["próximo"], "llanura": ["llano"]}; load = lambda p, z: Image.open(p).convert("RGBA").resize((z, z), Image.LANCZOS)
def pale(im): a = np.asarray(im).astype(float).copy(); l = a[..., :3] @ [.3, .59, .11]; l = 105 + l * .55; a[..., :3] = np.stack([l * .95, l * .98, l * 1.05], -1).clip(0, 255); return Image.fromarray(a.astype(np.uint8))
def arrow(d, x, y, z):   # the golden arrow of all our pictures, its tip at x, y, pointing left
    q = [(0, 0), (.5, -.5), (.5, -.22), (1, -.22), (1, .22), (.5, .22), (.5, .5)]; pts = [(x + a * z, y + b * z) for a, b in q]
    d.polygon(pts, fill=(255, 196, 30, 255)); d.polygon([(x + a * z, y + b * z) for a, b in ((.09, -.03), (.45, -.38), (.45, -.15), (.95, -.15), (.95, -.03))], fill=(255, 226, 110, 255)); d.line(pts + pts[:2], fill=INK, width=20, joint="curve")
def tree(who, right, below=None):   # top: his grandparents; middle: his mother and her brother or sister; below: the boy, and the cousin. The one asked for is the biggest by far: in a game the whole picture is as wide as a thumb
    o = Image.new("RGBA", (Z, Z)); d = ImageDraw.Draw(o); w = 24; x0, x1 = 236, 946; big = 338
    top, mid, low = (128, 620, 1300) if not below else (120, 540, 1160); g = 124; m = 206 if not below else 178; y = top + g + 34; c = (x0 + x1) // 2; line = lambda *q: d.line(q, fill=INK, width=w)
    line(c, top, c, y); line(x0 - w // 2 + 1, y, x1 + w // 2, y); line(x0, y, x0, mid); line(x1, y, x1, mid); line(x0, mid, x0, low)
    if below: line(x1, mid, x1, low)
    line(c - 150, top, c + 150, top)
    at = [("grandma_grey", c - 150, top, g), ("grandpa_grey", c + 150, top, g), ("mother_grey", x0, mid, m), (right, x1, mid + (150 if not below else 0), m if below else big), ("boy", x0, low, 206)] + ([(below, x1, low, big)] if below else [])
    for n, x, yy, r in at:
        if n == who: d.ellipse((x - r - 30, yy - r - 30, x + r + 30, yy + r + 30), fill=(255, 196, 30, 255), outline=INK, width=14)
        o.alpha_composite(load(f"{P}{n}.webp", 2 * r), (x - r, yy - r))
        if n == who: arrow(d, x + r + 44, yy, Z - x - r - 60)
    return o
def verdad():
    o = Image.new("RGBA", (Z, Z)); liar = pale(load(R + "own_mentira.webp", 830)); girl = load(f"{P}verdad_girl.webp", 1130); o.alpha_composite(liar, (0, 10)); o.alpha_composite(girl, (Z - 1130, Z - 1130)); return o
MAKE = {"tia": lambda: tree("aunt", "aunt"), "tio": lambda: tree("uncle", "uncle"), "primo": lambda: tree("cousin_boy", "uncle_grey", "cousin_boy"), "prima": lambda: tree("cousin_girl", "uncle_grey", "cousin_girl"), "verdad": verdad}
if __name__ == "__main__":
    if not os.path.exists(f"{P}verdad_girl.webp"): Image.open(R + "own_verdad.webp").save(f"{P}verdad_girl.webp", quality=95)
    out = {n: f().resize((384, 384), Image.LANCZOS) for n, f in MAKE.items()}
    if "--sheet" in sys.argv:
        im = Image.new("RGBA", (384 * len(out), 384 + 128), "#eef4f6")
        for i, c in enumerate(out.values()): im.alpha_composite(c, (i * 384, 0)); s = c.resize((112, 112), Image.LANCZOS); im.alpha_composite(s, (i * 384 + 130, 392))
        im.save(sys.argv[sys.argv.index("--sheet") + 1]); sys.exit()
    [c.save(f"{R}own_{n}.webp", "WEBP", quality=94, method=6) for n, c in out.items()]
    V = {w["es"].lower(): w["id"] for w in reversed(json.load(open(f"{ROOT}/src/quest/data/vocab5000.json")))}; ov = json.load(open(B))
    for a, b in SHARE.items(): ov.update({V[x]: ov[V[a]] for x in b})
    json.dump(ov, open(B, "w"), ensure_ascii=False, indent=0); print("put together:", ", ".join(out), "| shared:", SHARE)
