#!/usr/bin/env python3
""""semana": one calendar page, seven days across, ONE whole week in colour. Drawn by code, because a painter never gets seven right.  python3 scripts/pics/week.py [--install]"""
import sys, os, json
from PIL import Image, ImageDraw
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); N = 960; im = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(im); INK = "#4a2a1a"
d.rounded_rectangle((40, 120, 920, 900), 60, fill="#b9c2cc", outline=INK, width=14); d.rounded_rectangle((40, 100, 920, 870), 60, fill="#fbf7ee", outline=INK, width=14)
d.rounded_rectangle((47, 107, 913, 290), 54, fill="#e2473c"); d.rectangle((47, 220, 913, 290), fill="#e2473c"); d.rounded_rectangle((70, 122, 890, 160), 18, fill="#f07a68"); d.line((40, 290, 920, 290), fill=INK, width=10)
for x in range(140, 860, 113): d.rounded_rectangle((x - 13, 50, x + 13, 170), 13, fill="#cfd6de", outline=INK, width=6)
W, X0, Y0 = 112, 88, 322
for r in range(4):
    y = Y0 + r * 132; hot = r == 1
    if hot: d.rounded_rectangle((X0 - 22, y - 16, X0 + 7 * W + 22, y + 118), 30, fill="#ffc21f", outline=INK, width=10)
    for c in range(7):
        x = X0 + c * W + 8; d.rounded_rectangle((x, y + 2, x + W - 18, y + 100), 18, fill="#2f8fe6" if hot else "#d9dde2", outline=INK if hot else "#b3bac2", width=7 if hot else 4)
        if hot: d.rounded_rectangle((x + 12, y + 13, x + W - 31, y + 32), 9, fill="#8cc6ff")
o = im.resize((256, 256), Image.LANCZOS); o.save(sys.argv[-1] if sys.argv[-1].endswith(".png") else "/tmp/week.png")
if "--install" in sys.argv:
    o.save(f"{ROOT}/data-src/pictos-raw/own_semana.webp", quality=92); p = f"{ROOT}/scripts/vocab/build5000/pic_overrides.json"; OV = json.load(open(p)); OV["semana"] = "own_semana"; json.dump(OV, open(p, "w"), ensure_ascii=False, indent=0)
