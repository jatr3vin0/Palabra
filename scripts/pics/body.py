#!/usr/bin/env python3
"""BODY PARTS, all the same way (owner, 25 Dec: "make a full translucent boy with only the head colored and then point the arrow to the head"):
one boy, see-through; only the part that is meant is in full colour and a yellow arrow touches it. Two paintings (k01 = whole boy, k02 = his face), the rest is cut by this script, so no arrow can miss.
  python3 scripts/pics/body.py <folder with k01.png k02.png> <out.png> [--install]"""
import sys, os, json, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); F, OUT = sys.argv[1], sys.argv[2]; RAW = f"{ROOT}/data-src/pictos-raw"; OVF = f"{ROOT}/scripts/vocab/build5000/pic_overrides.json"
def key(p):                                                                      # the magenta ground away, its colour out of the edge
    a = np.asarray(Image.open(p).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; pink = np.clip((np.minimum(r, b) - g) / 255, 0, 1); al = np.clip(1 - (pink - .12) / .55, 0, 1); spill = np.maximum(np.minimum(r, b) - g, 0) * (pink > .2)
    a[..., 0] -= spill; a[..., 2] -= spill; return Image.fromarray(np.dstack([a, al * 255]).clip(0, 255).astype("uint8"), "RGBA")
BASE = {"body": key(f"{F}/k01.png"), "face": key(f"{F}/k02.png")}
def ghost(im):                                                                   # see-through like clear ice: light, bluish, the outline stays
    a = np.asarray(im).astype(float); l = a[..., :3] @ [.3, .59, .11]; l = 150 + l * .41; line = np.clip((62 - a[..., :3] @ [.3, .59, .11]) / 62, 0, 1)
    return Image.fromarray(np.dstack([l * .93 - line * 30, l * .98 - line * 24, np.minimum(l * 1.05, 255) - line * 12, a[..., 3] * (.56 + .3 * line)]).clip(0, 255).astype("uint8"), "RGBA")
GHOST = {k: ghost(v) for k, v in BASE.items()}
def hair(im):
    a = np.asarray(im).astype(int); m = (a[..., :3] @ [.3, .59, .11] < 118) & (a[..., 3] > 60); m = Image.fromarray((m * 255).astype("uint8")); d = ImageDraw.Draw(m)
    d.rectangle((0, 600, 1024, 1024), fill=0); d.polygon([(312, 402), (420, 396), (456, 440), (450, 600), (300, 600)], fill=0); d.polygon([(575, 440), (600, 396), (705, 415), (722, 470), (722, 600), (560, 600)], fill=0); d.polygon([(205, 535), (246, 520), (286, 600), (286, 660), (205, 660)], fill=0); d.polygon([(822, 535), (780, 520), (742, 600), (742, 660), (822, 660)], fill=0)
    return m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MedianFilter(5))
HAIR = hair(BASE["face"])
def oval(x, y, rx, ry): return [(x + rx * math.cos(i / 24 * math.pi), y + ry * math.sin(i / 24 * math.pi)) for i in range(48)]
FACE = [(284, 600), (280, 430), (330, 300), (742, 300), (742, 600), (726, 664), (680, 735), (604, 788), (512, 805), (424, 788), (344, 735), (298, 664)]
HEAD = [(240, 80), (660, 80), (660, 404), (580, 404), (556, 430), (520, 453), (485, 466), (448, 470), (412, 466), (376, 453), (342, 430), (316, 404), (240, 404)]
# word: base, crop (x0, y0, side), the part (outline), arrow: tip (x, y) and where it comes from in degrees (0 = right, 90 = below, 180 = left, 270 = above), hair kept "only" / "not" / None
W = {
 "cabeza": ("body", (-104, 40, 1080), HEAD, (640, 250, 0), None),
 "cabello": ("face", (0, 40, 960), [(0, 0), (1024, 0), (1024, 1024), (0, 1024)], (748, 215, 335), "only"),
 "cara": ("face", (0, 40, 960), FACE, (738, 640, 25), "not"),
 "frente": ("face", (0, 40, 960), [(300, 400), (340, 300), (720, 300), (735, 408), (650, 392), (580, 412), (512, 440), (445, 412), (380, 392)], (540, 395, 300), "not"),
 "ceja": ("face", (120, 200, 700), [(312, 462), (330, 420), (380, 402), (445, 402), (446, 440), (385, 440), (330, 468)], (368, 400, 250), None),
 "ojo": ("face", (120, 200, 700), oval(390, 523, 64, 56), (335, 545, 165), None),
 "nariz": ("face", (120, 200, 700), oval(512, 598, 50, 36), (560, 606, 15), None),
 "boca": ("face", (120, 200, 700), [(408, 650), (512, 655), (614, 646), (604, 690), (560, 720), (512, 726), (462, 718), (424, 690)], (603, 700, 30), None),
 "mejilla": ("face", (120, 200, 700), oval(352, 612, 56, 44), (306, 630, 165), None),
 "barbilla": ("face", (120, 260, 700), oval(512, 766, 92, 36), (540, 800, 65), None),
 "oreja": ("face", (0, 40, 960), [(736, 590), (752, 520), (800, 505), (835, 550), (822, 630), (772, 668), (728, 660)], (826, 585, 0), "not"),
 "cuello": ("body", (148, 200, 600), [(404, 460), (448, 472), (492, 460), (494, 482), (474, 498), (448, 504), (422, 498), (402, 482)], (494, 482, 335), None),
 "hombro": ("body", (108, 200, 680), oval(330, 530, 52, 48), (290, 505, 205), None),
 "brazo": ("body", (98, 180, 700), [(352, 482), (376, 500), (352, 622), (300, 690), (280, 712), (236, 682), (280, 580), (318, 505)], (268, 630, 195), None),
 "codo": ("body", (98, 280, 640), oval(300, 640, 44, 34), (264, 640, 190), None),
 "mano": ("body", (98, 440, 560), [(160, 660), (262, 664), (292, 690), (290, 730), (268, 800), (160, 800)], (178, 700, 200), None),
 "dedo": ("body", (90, 580, 330), [(160, 735), (210, 712), (222, 735), (190, 764), (160, 760)], (172, 745, 190), None),
 "pulgar": ("body", (90, 580, 330), [(176, 662), (238, 672), (236, 702), (214, 706), (178, 694)], (184, 680, 190), None),
 "pecho": ("body", (108, 280, 680), oval(448, 572, 88, 52), (535, 575, 340), None),
 "barriga": ("body", (108, 340, 680), oval(448, 664, 92, 56), (540, 668, 0), None),
 "cadera": ("body", (108, 480, 640), oval(350, 768, 34, 50), (326, 768, 180), None),
 "pierna": ("body", (28, 520, 620 + 140), [(322, 744), (448, 744), (448, 800), (438, 880), (428, 940), (416, 985), (340, 985), (336, 900), (318, 860)], (330, 900, 180), None),
 "muslo": ("body", (108, 640, 520), [(322, 760), (446, 760), (446, 800), (438, 868), (324, 862)], (326, 815, 180), None),
 "rodilla": ("body", (108, 660, 480), oval(384, 896, 50, 34), (338, 898, 180), None),
 "tobillo": ("body", (148, 720, 400), oval(380, 972, 46, 24), (340, 972, 180), None),
 "pie": ("body", (108, 640, 500), [(280, 1070), (280, 1000), (336, 972), (420, 972), (424, 1010), (400, 1070)], (292, 1015, 180), None),
}
def arrow(size, tip, deg, L):                                                     # the yellow arrow of our paintings, lit from above whatever way it points
    im = Image.new("RGBA", (size * 2, size * 2)); d = ImageDraw.Draw(im); a = math.radians(deg); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
    P = lambda u, v: ((tip[0] + ux * u * L + px * v * L) * 2, (tip[1] + uy * u * L + py * v * L) * 2); shape = [P(0, 0), P(.52, -.42), P(.52, -.19), P(1.12, -.19), P(1.12, .19), P(.52, .19), P(.52, .42)]; h = L * .15; w = max(3, round(L * .07))
    for k in range(int(h), -1, -2): d.polygon([(x, y + k) for x, y in shape], fill="#c27a16"); d.line([(x, y + k) for x, y in shape + shape[:2]], fill="#6b3a10", width=w, joint="curve")
    d.line(shape + shape[:2], fill="#6b3a10", width=w + 2, joint="curve"); m = Image.new("L", im.size); ImageDraw.Draw(m).polygon(shape, fill=255); ys = [y for _, y in shape]; g = np.linspace(0, 1, im.size[1]); g = np.clip((np.arange(im.size[1]) - min(ys)) / (max(ys) - min(ys)), 0, 1)
    fill = np.zeros((*im.size, 4), "uint8"); fill[..., 0] = 255; fill[..., 1] = (226 - 48 * g)[:, None]; fill[..., 2] = (92 - 62 * g)[:, None]; fill[..., 3] = 255; m2 = m.filter(ImageFilter.MinFilter(5)); im.paste(Image.fromarray(fill, "RGBA"), (0, 0), m2); return im.resize((size, size), Image.LANCZOS)
def make(word):
    base, (cx, cy, side), part, (tx, ty, deg), h = W[word]; im = BASE[base]; m = Image.new("L", im.size); ImageDraw.Draw(m).polygon(part, fill=255); m = m.filter(ImageFilter.GaussianBlur(2.2 if base == "body" else 3.2))
    if h: m = ImageChops.multiply(m, HAIR if h == "only" else ImageChops.invert(HAIR.filter(ImageFilter.MaxFilter(3))))
    lit = im.copy(); lit.putalpha(ImageChops.multiply(im.getchannel("A"), m))
    N = 480; pic = GHOST[base].copy(); hole = ImageChops.multiply(pic.getchannel("A"), ImageChops.invert(m)); pic.putalpha(hole); pic = Image.alpha_composite(pic, lit)
    a = math.radians(deg)
    for _ in range(6):                                                            # the view grows until the whole arrow is inside
        q = side / 480; pts = [(tx + q * (math.cos(a) * (5 + u * 120) - math.sin(a) * v * 120), ty + q * (math.sin(a) * (5 + u * 120) + math.cos(a) * v * 120)) for u, v in ((0, 0), (.52, .42), (.52, -.42), (1.12, .19), (1.12, -.19))]; e = 8 * q
        x0, x1, y0, y1 = min(cx, min(x for x, _ in pts) - e), max(cx + side, max(x for x, _ in pts) + e), min(cy, min(y for _, y in pts) - e), max(cy + side, max(y for _, y in pts) + e + 18 * q); n = max(x1 - x0, y1 - y0); cx, cy, side = round((x0 + x1 - n) / 2), round((y0 + y1 - n) / 2), round(n)
    k = N / side; big = Image.new("RGBA", (side, side)); big.paste(pic, (-cx, -cy)); out = big.resize((N, N), Image.LANCZOS); L = 120; gap = 5
    return Image.alpha_composite(out, arrow(N, ((tx - cx) * k + math.cos(a) * gap, (ty - cy) * k + math.sin(a) * gap), deg, L))
if __name__ == "__main__":
    cols = 7; rows = -(-len(W) // cols); s = Image.new("RGB", (cols * 230, rows * 256), "#e9f1f4"); d = ImageDraw.Draw(s); f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18); V = {w["es"].lower(): w["id"] for w in json.load(open(f"{ROOT}/src/quest/data/vocab5000.json"))}; OV = json.load(open(OVF))
    for i, w in enumerate(W):
        p = make(w); x, y = i % cols * 230, i // cols * 256; q = p.resize((226, 226), Image.LANCZOS); s.paste(q, (x + 2, y + 2), q); d.text((x + 115 - d.textlength(w, f) / 2, y + 230), w, font=f, fill="#1b2b4a")
        if "--install" in sys.argv: p.resize((192, 192), Image.LANCZOS).save(f"{RAW}/own_body_{V[w]}.webp", quality=92); OV[V[w]] = f"own_body_{V[w]}"
    s.save(OUT)
    if "--install" in sys.argv: json.dump(OV, open(OVF, "w"), ensure_ascii=False, indent=0); print(len(W), "body parts installed")
