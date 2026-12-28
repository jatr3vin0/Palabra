#!/usr/bin/env python3
"""Repairs on the sheets of 28 Dec 2026 (worker 5's list), before they are cut:  python3 scripts/pics/touch.py <folder> <out.jpg to look at>
Places are parts of a cell (0..1). turn = where the arrow points: 0 down, 90 left, 180 up, 270 right."""
import os, shutil, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); D, OUT = sys.argv[1], sys.argv[2]
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8") if l.strip() and l[0] != "#"]; REF = Image.open(f"{ROOT}/src-art/word-pics/arrow.png").convert("RGBA"); SH = {}; seen = []
def cell(word):
    s = [r[0] for r in rows if r[1].split(",")[0] == word][-1]; k = [r[1].split(",")[0] for r in rows if r[0] == s].index(word); f = f"{D}/{s}.png"
    if s not in SH:
        if not os.path.exists(f + ".orig"): shutil.copy(f, f + ".orig")
        SH[s] = Image.open(f + ".orig").convert("RGB")
    W, H = SH[s].size; C, Q = (3, 2) if sum(r[0] == s for r in rows) == 6 else (4, 3); return s, (k % C * W // C, k // C * H // Q, (k % C + 1) * W // C, (k // C + 1) * H // Q)
def edit(word, f):
    s, b = cell(word); c = SH[s].crop(b); bg = c.getpixel((6, 6)); c = f(c, bg) or c; SH[s].paste(c, b[:2]); seen.append(c)
def clear(c, bg, where=lambda x, y: True):
    """takes away the yellow arrows whose middle lies there; what they covered is filled from beside them"""
    a = np.asarray(c).copy(); i = a.astype(int); lab, n = nd.label(np.abs(i - bg).sum(2) > 60); gold = (i[..., 0] > 205) & (i[..., 1] > 125) & (i[..., 2] < 125)
    for k in range(1, n + 1):   # an arrow that touches nothing: all of it
        m = lab == k; cy, cx = nd.center_of_mass(m)
        if m.sum() < .2 * m.size and (gold & m).sum() > .35 * m.sum() and where(cx / c.width, cy / c.height): a[nd.binary_dilation(m, iterations=7)] = bg
    i = a.astype(int); y = (i[..., 0] > 205) & (i[..., 1] > 125) & (i[..., 2] < 125) & (i[..., 0] - i[..., 2] > 110); lab, n = nd.label(nd.binary_erosion(y, iterations=2)); hit = np.zeros(y.shape, bool)
    for k in range(1, n + 1):
        m = lab == k
        if m.sum() < 1200: continue
        cy, cx = nd.center_of_mass(m)
        if where(cx / c.width, cy / c.height): hit |= nd.binary_fill_holes(nd.binary_dilation(m, iterations=24))
    if hit.any():
        I = nd.distance_transform_edt(hit, return_indices=True)[1]; a = a[I[0], I[1]]; lab, n = nd.label(np.abs(a.astype(int) - bg).sum(2) > 60); near = nd.binary_dilation(hit, iterations=12)
        for k in range(1, n + 1):
            m = lab == k
            if m.sum() < 9000 and (m & near).any(): a[nd.binary_dilation(m, iterations=5)] = bg
    return Image.fromarray(a)
def arrow(c, tip, turn, size=.24):
    r = REF.crop(REF.getbbox()); w = int(c.width * size * .8); r = r.resize((w, round(r.height * w / r.width * .9)), Image.LANCZOS); L = 2 * max(r.size); p = Image.new("RGBA", (L, L)); p.paste(r, ((L - r.width) // 2, L // 2 - r.height)); p = p.rotate(-turn, Image.BICUBIC); c.paste(p, (round(tip[0] * c.width - L / 2), round(tip[1] * c.height - L / 2)), p); return c
def moved(tip, turn, size=.24, where=lambda x, y: True): return lambda c, bg: arrow(clear(c, bg, where), tip, turn, size)
def smaller(k, up, then): return lambda c, bg: then((lambda n: (n.paste(c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS), (round(c.width * (1 - k) / 2), round(c.height * up))), n)[1])(Image.new("RGB", c.size, bg)), bg)
def words(c, box, fill, text="", ink=(200, 24, 30), size=60):
    d = ImageDraw.Draw(c); b = [box[0] * c.width, box[1] * c.height, box[2] * c.width, box[3] * c.height]; d.rectangle(b, fill=fill)
    if text: d.text(((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), text, font=ImageFont.truetype(f"{ROOT}/scripts/pics/Nunito-Black.ttf" if os.path.exists(f"{ROOT}/scripts/pics/Nunito-Black.ttf") else "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size), fill=ink, anchor="mm")
def family(child, left, gap, arrow_at=None):
    """the child hangs below ONE of the two on the second row, not between them (that says "parents")"""
    def f(c, bg):
        c = clear(c, bg, lambda x, y: x > .6 and y > .7) if arrow_at else c; r = .128 * c.width; x, y = child[0] * c.width, child[1] * c.height; p = c.crop((int(x - r), int(y - r), int(x + r), int(y + r))); m = Image.new("L", p.size); ImageDraw.Draw(m).ellipse([1, 1, p.width - 2, p.height - 2], fill=255); d = ImageDraw.Draw(c)
        d.ellipse([x - r * 1.14, y - r * 1.14, x + r * 1.14, y + r * 1.14], fill=bg); d.rectangle([gap[0] * c.width, gap[1] * c.height, gap[2] * c.width, c.height], fill=bg); X = left[0] * c.width; d.rectangle([X - 7, left[1] * c.height, X + 7, y], fill=(74, 45, 28)); c.paste(p, (int(X - r), int(y - r)), m)
        return arrow(c, (left[0] + .14, child[1]), 90, .2) if arrow_at else c
    return f
if __name__ == "__main__":
    R = lambda x0, y0, x1, y1: (lambda x, y: x0 <= x <= x1 and y0 <= y <= y1)
    edit("factura", lambda c, bg: words(c, (.565, .735, .775, .86), (253, 253, 251), "80", size=66))
    edit("recibo", lambda c, bg: ImageDraw.Draw(c).polygon([(x * c.width, y * c.height) for x, y in ((.345, .17), (.57, .10), (.60, .17), (.37, .25))], fill=(243, 241, 236)))
    edit("hora", lambda c, bg: clear(c, bg, R(0, .7, 1, 1))); edit("ayer", lambda c, bg: clear(c, bg, R(.2, .7, .8, 1)))
    def mouth(c, bg):
        w, h = c.size; m = c.transpose(Image.FLIP_LEFT_RIGHT); mid = .497; b = (int(.55 * w), int(.12 * h), w - 4, int(.5 * h)); dx = round((2 * mid - 1) * w)
        n = Image.new("RGB", c.size, bg); n.paste(m, (dx, 0)); c.paste(n.crop(b), b[:2]); return arrow(c, (.56, .36), 45, .26)
    edit("paladar", mouth); edit("cría", smaller(.86, .02, moved((.46, .80), 180, .2, R(0, .5, .45, 1))))
    edit("esposa", moved((.27, .28), 270)); edit("espalda", moved((.50, .5), 90, .24, R(.5, .3, 1, .6)))
    def nephew(c, bg):
        d = ImageDraw.Draw(c); paper = c.getpixel((int(.55 * c.width), int(.75 * c.height))); d.rectangle([.428 * c.width, .485 * c.height, .583 * c.width, .54 * c.height], fill=paper); return c
    def nephew2(c, bg):
        c = nephew(cell_of("tío"), bg); p = c.getpixel((int(.55 * c.width), int(.75 * c.height))); d = ImageDraw.Draw(c); d.rectangle([.60 * c.width, .607 * c.height, .93 * c.width, .88 * c.height], fill=p); d.rectangle([.795 * c.width, .55 * c.height, .93 * c.width, .61 * c.height], fill=p); return arrow(c, (.44, .72), 90, .26)
    def cell_of(w): s, b = cell(w); return SH[s].crop(b)
    keep = {}
    def back(c, bg):
        a = np.asarray(c).copy(); lab, n = nd.label(np.abs(a.astype(int) - bg).sum(2) > 60); w = c.width; lines = Image.new("L", c.size)
        for k in range(1, n + 1):
            m = lab == k
            if m.sum() < 9000 and nd.center_of_mass(m)[1] < .3 * w: a[nd.binary_dilation(m, iterations=4)] = bg
        c = clear(Image.fromarray(a), bg); d = ImageDraw.Draw(c); fig = np.where((np.abs(np.asarray(c).astype(int) - bg).sum(2) > 90).any(0))[0]; n = Image.new("RGB", c.size, bg); n.paste(c.crop((fig.min(), 0, fig.max() + 1, c.height)).resize((int(.62 * w), int(.62 * w * c.height / (fig.max() + 1 - fig.min())))), (int(.27 * w), int(.08 * c.height))); d = ImageDraw.Draw(n)
        return arrow(n, (.04, .5), 90, .28)
    edit("retroceder", back)
    SH_sob = nephew2(None, (255, 0, 255)); s, b = cell("sobrino"); edit("sobrino", lambda c, bg: SH_sob.resize(c.size, Image.LANCZOS))
    edit("tío", nephew)
    for s, im in SH.items(): im.save(f"{D}/{s}.png")
    w = Image.new("RGB", (7 * 300, 2 * 300), "white")
    for i, c in enumerate(seen): w.paste(c.resize((296, 296)), (i % 7 * 300, i // 7 * 300))
    w.save(OUT, quality=90)
