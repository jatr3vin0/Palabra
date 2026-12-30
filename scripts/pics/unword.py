#!/usr/bin/env python3
"""Paints written words out of a finished picture (nothing is written that is not Spanish and spoken): inside each polygon every dark letter takes the light colour around it.
Run by install.sh after the sheets are cut; running it twice changes nothing.   {file: [polygons in 1024ths]}"""
import os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../data-src/pictos-raw/")
AT = {"own_impuesto": [[(686, 244), (802, 256), (802, 298), (686, 290)]], "own_probarse": [[(803, 726), (835, 708), (878, 786), (847, 804)]], "own_libreria": [[(166, 292), (221, 286), (223, 322), (168, 330)], [(692, 252), (750, 262), (748, 294), (690, 284)], [(804, 284), (862, 296), (860, 326), (802, 314)]], "own_salmo": [[(160, 442), (366, 372), (392, 470), (182, 540)]], "own_receta": [[(196, 498), (440, 432), (446, 500), (212, 566)], [(420, 230), (612, 246), (610, 322), (424, 304)]]}
LIGHT = {"own_pasaporte": [[(385, 262), (778, 350), (755, 440), (372, 340)]]}  # light letters on a dark ground
for name, polys, dark in [(n, q, 1) for n, q in AT.items()] + [(n, q, 0) for n, q in LIGHT.items()]:
    p = f"{R}{name}.webp"
    if not os.path.exists(p): continue
    im = Image.open(p).convert("RGBA"); a = np.asarray(im).astype(float).copy(); w = im.width / 1024
    for q in polys:
        m = Image.new("L", im.size); ImageDraw.Draw(m).polygon([(x * w, y * w) for x, y in q], fill=255); m = np.asarray(m) > 0
        lum = a[..., :3].sum(2); light = np.percentile(lum[m], 85 if dark else 30); bad = m & nd.binary_dilation(m & ((lum < light - 40) if dark else (lum > light + 40)), iterations=1 if dark else 2); good = m & ~bad
        k = nd.gaussian_filter(good.astype(float), 5) + 1e-6
        for c in range(3): a[..., c][bad] = (nd.gaussian_filter(a[..., c] * good, 5) / k)[bad]
    Image.fromarray(a.astype(np.uint8)).save(p, "WEBP", quality=95)
