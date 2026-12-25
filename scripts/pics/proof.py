#!/usr/bin/env python3
"""Proof sheets: every word with the picture THE GAME shows for it, cut out of the game's own sprite sheets, the word right under it.
  python3 scripts/pics/proof.py <shown.json> <out prefix> [--words w,w,...] [--from n --to n] [--cols 8] [--per 48]      (only our own paintings)"""
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
def opt(n, d): return type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
W = [w for w in json.load(open(sys.argv[1])) if w["pic"].startswith("pic:1") and len(w["pic"].split(":")[1]) == 3]
only = opt("--words", ""); W = [w for w in W if w["es"] in only.split(",")] if only else [w for w in W if opt("--from", 0) <= w["n"] < opt("--to", 99999)]
cols, per = opt("--cols", 8), opt("--per", 48); f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 17); f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13); sheets = {}
def cell(tok):
    _, s, i = tok.split(":"); i = int(i); sheets.setdefault(s, Image.open(f"{ROOT}/public/pictos/s{s}.webp").convert("RGBA")); x, y = i % 12 * 192, i // 12 * 192; return sheets[s].crop((x, y, x + 192, y + 192))
def fit(d, t, font, w):                                                          # a long line is written smaller, never cut
    while d.textlength(t, font) > w and font.size > 7: font = font.font_variant(size=font.size - 1)
    return font
for p in range(0, len(W), per):
    part = W[p:p + per]; rows = -(-len(part) // cols); im = Image.new("RGB", (cols * 200, rows * 240), "#fffaf0"); d = ImageDraw.Draw(im)
    for k, w in enumerate(part):
        x, y = k % cols * 200, k // cols * 240; d.rounded_rectangle((x + 3, y + 3, x + 197, y + 237), 14, "#e9f1f4", "#b9c9d0"); c = cell(w["pic"]); im.paste(c, (x + 4, y + 4), c)
        for t, ff, yy, col in ((w["es"], f, 198, "#1b2b4a"), (w["en"], f2, 219, "#5a6a80")): ff = fit(d, t, ff, 188); d.text((x + 100 - d.textlength(t, ff) / 2, y + yy), t, font=ff, fill=col)
    im.save(f"{sys.argv[2]}{p // per + 1}.png")
print(len(W), "words with our own picture,", -(-len(W) // per), "sheets")
