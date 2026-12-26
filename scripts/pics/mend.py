#!/usr/bin/env python3
"""Small repairs on finished pictures, found by eye, run by install.sh after unword.py.  Each repair is done once: mended.json keeps the
fingerprint of every mended file, a fresh cut of the sheet has another one and is mended again.   --list shows what each picture gets."""
import hashlib, json, os, sys, colorsys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, "../../data-src/pictos-raw/"); M = os.path.join(H, "mended.json")
md5 = lambda p: hashlib.md5(open(p, "rb").read()).hexdigest()
load = lambda n: Image.open(f"{R}own_{n}.webp").convert("RGBA")

def untint(im, to=(0.93, 1.0, 1.08)):
    """The painting ground was magenta: what shines through glass, or was left as sky, becomes clear light blue (or the colour asked for)."""
    a = np.asarray(im).astype(float).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]; top = np.maximum(r, b)
    m = (a[..., 3] > 20) & (r - g > 6) & (b - g > 6) & (b > r - 45) & (top > 100); f = nd.gaussian_filter(m.astype(float), .7)[..., None]; f = np.where(m[..., None], 1, f * .6)
    l = (top * .75 + g * .25); a[..., :3] = a[..., :3] * (1 - f) + np.stack([np.clip(l * k, 0, 255) for k in to], -1) * f
    return Image.fromarray(a.astype(np.uint8))
def erase(im, *boxes):   # boxes in 1024ths: a scrap of the neighbour picture
    a = np.asarray(im).copy(); w = im.width / 1024
    for x0, y0, x1, y1 in boxes: a[int(y0 * w):int(y1 * w), int(x0 * w):int(x1 * w)] = 0
    return Image.fromarray(a)
def fit(im):   # what is left fills the picture again
    b = im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox(); k = im.crop(b); z = im.width * .97 / max(k.size); k = k.resize((int(k.width * z), int(k.height * z)), Image.LANCZOS)
    o = Image.new("RGBA", im.size); o.alpha_composite(k, ((im.width - k.width) // 2, (im.height - k.height) // 2)); return o
def sky(im, box=(0, 0, 1024, 1024)):   # a violet sky becomes a clear blue one
    a = np.asarray(im).astype(float).copy(); w = im.width / 1024; x0, y0, x1, y1 = [int(v * w) for v in box]; k = a[y0:y1, x0:x1]; r, g, b = k[..., 0], k[..., 1], k[..., 2]
    m = (b - np.minimum(r, g) > 26) & (b > 130) & (k[..., 3] > 0); f = np.maximum(nd.gaussian_filter(m.astype(float), 1)[..., None] * .8, m[..., None]); l = b
    k[..., :3] = k[..., :3] * (1 - f) + np.stack([np.clip(l * c, 0, 255) for c in (.70, .90, 1.02)], -1) * f; return Image.fromarray(a.astype(np.uint8))
def halo(im, box):   # a rosy rest of the ground around a lit lamp becomes its warm light
    a = np.asarray(im).copy(); w = im.width / 1024; x0, y0, x1, y1 = [int(v * w) for v in box]; k = a[y0:y1, x0:x1]; r, g, b = [k[..., i].astype(int) for i in range(3)]
    k[(r > 170) & (r - g > 14) & (b > g - 22)] = (255, 236, 168, 120); return Image.fromarray(a)
def glow(im, cx, cy, rad):   # the light behind a figure: a soft round one, not a torn piece of the ground (the figure's dark outline protects it)
    a = np.asarray(im).astype(float).copy(); w = im.width / 1024; lum = a[..., :3].mean(2); vis = a[..., 3] > 20; lab, n = nd.label(vis & (lum > 140)); edge = nd.binary_dilation(~vis, iterations=3)
    ids = [k for k in np.unique(lab[edge]) if k and (lab == k).sum() > 200]; m = nd.binary_dilation(np.isin(lab, ids), iterations=1) & (lum > 110); yy, xx = np.mgrid[:im.height, :im.width]; d = np.hypot(xx - cx * w, yy - cy * w) / (rad * w)
    v = np.clip((1 - d) / .45, 0, 1); a[..., 3] = np.where(m & (yy < 700 * w), np.minimum(a[..., 3], 235 * v), a[..., 3]); a[..., :3][m] = (255, 232, 150); return Image.fromarray(a.astype(np.uint8))
def neck(im, y):   # no half head over a body: it ends at the neck
    return fit(erase(im, (0, 0, 1024, y)))
def lefty(im):   # mirrored: now the pencil is in the left hand; the arrow keeps its place and points at that hand
    a = np.asarray(im); lab, n = nd.label(a[..., 3] > 40); size = nd.sum(a[..., 3] > 40, lab, range(1, n + 1)); order = np.argsort(size)[::-1] + 1
    arrow = nd.binary_dilation(lab == order[1], iterations=2) & (lab != order[0]); body = a.copy(); body[arrow] = 0; ar = a.copy(); ar[~arrow] = 0
    o = Image.fromarray(body[:, ::-1].copy()); o.alpha_composite(Image.fromarray(ar)); return o
def skin(im, box):   # green spill on a face
    a = np.asarray(im).astype(float).copy(); w = im.width / 1024; x0, y0, x1, y1 = [int(v * w) for v in box]; k = a[y0:y1, x0:x1]; r, g, b = k[..., 0], k[..., 1], k[..., 2]
    m = (g > r - 18) & (g > b + 12) & (g > 90); f = nd.gaussian_filter(m.astype(float), 1.2)[..., None]; f = np.maximum(f, m[..., None]); l = g / 205
    k[..., :3] = k[..., :3] * (1 - f) + np.stack([np.clip(l * c, 0, 255) for c in (250, 196, 150)], -1) * f; return Image.fromarray(a.astype(np.uint8))
def tiles(im):   # the lower row was cut in an arc: it is the upper row again
    a = np.asarray(im).copy(); ys = np.where((a[..., 3] > 60).any(1))[0]; t = ys[0]; h = int(round(im.height * 474 / 1024)); 
    o = np.zeros_like(a); top = a[t:t + h]; o[t:t + h] = top; o[t + h:t + 2 * h] = top[:max(0, min(h, a.shape[0] - t - h))]; return Image.fromarray(o)
def digit(im, t, cx, cy, h, fill, line=None):
    f = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", h); ImageDraw.Draw(im).text((cx, cy), t, font=f, fill=fill, anchor="mm", stroke_width=3 if line else 0, stroke_fill=line)
def eight(im):   # the painter forgot the runner with the 4: the one with the 3 runs twice, the second time with a 4
    b = im.resize((768, 768), Image.LANCZOS); o = Image.new("RGBA", (869, 768)); o.paste(b.crop((0, 0, 325, 768)), (0, 0)); o.paste(b.crop((224, 0, 768, 768)), (325, 0))
    c = b.getpixel((248, 470)); ImageDraw.Draw(o).rectangle((358, 438, 389, 472), fill=c); digit(o, "4", 373, 455, 38, (232, 233, 240)); return fit(square(o))
def nine(im):   # the painter forgot floors 6 and 3
    b = im.resize((768, 768), Image.LANCZOS); o = Image.new("RGBA", (768, 948)); y = 0
    for y0, y1, t in ((0, 390, None), (390, 480, "6"), (390, 570, None), (480, 570, "3"), (570, 768, None)):
        k = b.crop((0, y0, 768, y1))
        if t:
            a = np.asarray(k).copy(); a[8:78, 226:300] = a[8:78, 222:223]; k = Image.fromarray(a); digit(k, t, 261, 44, 60, (150, 152, 166), (38, 40, 52))
        o.paste(k, (0, y)); y += y1 - y0
    return fit(square(o))
def square(im):
    z = max(im.size); o = Image.new("RGBA", (z, z)); o.paste(im, ((z - im.width) // 2, (z - im.height) // 2)); return o.resize((256, 256), Image.LANCZOS)
def thousand(im):   # owner, 26 Dec: "add the number 1,000 to mil": the jar of coins stays, the number stands before it
    im = untint(im); n = Image.open(os.path.join(H, "../../src-art/word-pics/n1000.png")).convert("RGBA"); n = n.crop(n.getbbox()); w = int(im.width * .74); n = n.resize((w, int(n.height * w / n.width)), Image.LANCZOS)
    im.alpha_composite(n, (int(im.width * .005), int(im.height * .65))); return im
FIX = {
    **{n: untint for n in "lentes cinta medio whisky infusion menta acuario botar futbol gol".split()},
    "llano": lambda i: sky(untint(i)), "condor": lambda i: sky(untint(i), (200, 600, 800, 900)), "apagado": lambda i: halo(i, (460, 500, 1000, 700)), "virgen": lambda i: glow(i, 512, 330, 400), "octavo": eight, "noveno": nine, "mil": thousand, "encendido": lambda i: halo(i, (440, 60, 1024, 700)),
    "zurdo": lefty, "noreste": lambda i: load("noroeste").transpose(Image.FLIP_LEFT_RIGHT), "vientre": lambda i: skin(i, (0, 100, 1024, 400)),
    "vejiga": lambda i: neck(i, 262), "intestino": lambda i: neck(i, 262), "azulejo": tiles,
    "ladrar": lambda i: erase(i, (900, 0, 1024, 400)), "zombi": lambda i: fit(erase(i, (610, 0, 1024, 420))), "veneno": lambda i: fit(erase(i, (0, 0, 478, 620))),
}
if __name__ == "__main__":
    done = json.load(open(M)) if os.path.exists(M) else {}; new = []
    for n, f in FIX.items():
        p = f"{R}own_{n}.webp"
        if not os.path.exists(p): print("no picture", n); continue
        if done.get(n) == md5(p): continue
        f(load(n)).save(p, "WEBP", quality=95); done[n] = md5(p); new.append(n)
    json.dump(done, open(M, "w"), indent=1, sort_keys=True); print("mended:", ", ".join(new) or "nothing new")
