#!/usr/bin/env python3
"""A painted wave that was cut straight (bottom and right side) gets a round edge of foam, in the colours of its own crest. Free: no new picture is bought.
python3 scripts/art/foam_edge.py public/hero/art/r-bigwave.webp"""
import sys, random
from PIL import Image, ImageDraw, ImageFilter
f = sys.argv[1]; im = Image.open(f).convert("RGBA"); w, h = im.size; K = 4; random.seed(4)
W, H = w * K, h * K; big = im.resize((W, H), Image.LANCZOS); a = big.split()[3]
# the line of the foam: along the bottom, up the right side where the water was cut
path = []; x = 20
while x < w - 24: path.append((x, h - 25 + 3 * ((len(path) % 3) - 1), 17 + random.random() * 6)); x += 21 + random.random() * 6
path += [(w - 25, h - 46, 20), (w - 18, h - 70, 15)]
path = [(18, h - 47, 16)] + path
keep = Image.new("L", (W, H), 0); d = ImageDraw.Draw(keep)
d.polygon([(0, 0), (W, 0), (W, int((h - 74) * K))] + [(int(x * K), int(y * K)) for x, y, r in reversed(path)] + [(0, int((h - 52) * K))], fill=255)
from PIL import ImageChops
body = big.copy(); body.putalpha(ImageChops.multiply(a, keep))
def ring(img, grow, colour):
    q = ImageDraw.Draw(img)
    for x, y, r in path: R = (r + grow) * K; q.ellipse((x * K - R, y * K - R, x * K + R, y * K + R), fill=colour)
out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ring(out, 2.2, (84, 118, 201, 255)); out.alpha_composite(body)
top = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ring(top, 0, (198, 236, 243, 255)); q = ImageDraw.Draw(top)
for x, y, r in path: R = r * K * .78; q.ellipse((x * K - R, (y - r * .16) * K - R, x * K + R, (y - r * .16) * K + R), fill=(240, 252, 253, 255))
out.alpha_composite(top); out.resize((w, h), Image.LANCZOS).save(f, quality=90, method=6)
