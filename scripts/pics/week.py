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
# The seven days: the same page, one row, the letter of the day big and lit.
from PIL import ImageFont
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"; DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]; LET = "LMMJVSD"
def day(k):
    im = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(im); f = lambda s: ImageFont.truetype(FONT, s)
    d.rounded_rectangle((40, 120, 920, 900), 60, fill="#b9c2cc", outline=INK, width=14); d.rounded_rectangle((40, 100, 920, 870), 60, fill="#fbf7ee", outline=INK, width=14)
    d.rounded_rectangle((47, 107, 913, 240), 54, fill="#e2473c"); d.rectangle((47, 200, 913, 240), fill="#e2473c"); d.rounded_rectangle((70, 122, 890, 156), 17, fill="#f07a68"); d.line((40, 240, 920, 240), fill=INK, width=10)
    for x in range(140, 860, 113): d.rounded_rectangle((x - 13, 50, x + 13, 170), 13, fill="#cfd6de", outline=INK, width=6)
    for c in range(7):
        x = 88 + c * 112 + 8; hot = c == k
        if hot: continue
        d.rounded_rectangle((x, 640, x + 94, 800), 20, fill="#d9dde2", outline="#9aa4b0", width=6); d.text((x + 47, 722), LET[c], font=f(70), anchor="mm", fill="#7c8794")
    x = 88 + k * 112 + 8; cx = min(max(x + 47, 300), 660)
    d.polygon([(x + 5, 640), (x + 89, 640), (cx + 70, 560), (cx - 70, 560)], fill="#ffc21f"); d.rounded_rectangle((x - 8, 632, x + 102, 812), 24, fill="#ffc21f", outline=INK, width=10); d.text((x + 47, 722), LET[k], font=f(82), anchor="mm", fill="#7a3b00")
    d.rounded_rectangle((cx - 180, 268, cx + 180, 590), 50, fill="#ffc21f", outline=INK, width=13); d.rounded_rectangle((cx - 158, 284, cx + 158, 330), 22, fill="#ffdf7d"); d.text((cx, 420 if LET[k] != "J" else 398), LET[k], font=f(215), anchor="mm", fill="#d23a30", stroke_width=11, stroke_fill="#5a160f")
    n = k + 1
    for i in range(n): X = cx - (n - 1) * 21 + i * 42; d.ellipse((X - 15, 545, X + 15, 575), fill="#2f8fe6", outline=INK, width=5)   # one dot for the first day of the week, seven for the last: Tuesday and Wednesday share their letter
    return im.resize((256, 256), Image.LANCZOS)
sheet = Image.new("RGBA", (7 * 266, 266), "#1d2b45")
for i, w in enumerate(DAYS):
    p7 = day(i); sheet.paste(p7, (i * 266 + 5, 5), p7)
    if "--install" in sys.argv: p7.save(f"{ROOT}/data-src/pictos-raw/own_{w}.webp", quality=92); OV[w] = f"own_{w}"
if "--install" in sys.argv: json.dump(OV, open(p, "w"), ensure_ascii=False, indent=0)
sheet.save((sys.argv[-1] if sys.argv[-1].endswith(".png") else "/tmp/week.png").replace(".png", "-days.png"))
