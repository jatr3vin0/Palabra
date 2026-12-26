#!/usr/bin/env python3
"""The app's icon on the home screen, put together from our own paintings: public/icons/icon-192.png, icon-512.png, maskable-512.png (Android cuts it round), apple-180.png."""
import os
from PIL import Image, ImageFilter, ImageEnhance
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/'); N = 1024
def largest(im):  # the drawing itself, without crumbs of its neighbours on the sheet
    import numpy as np
    from collections import deque
    a = np.array(im.getchannel('A')) > 40; seen = np.zeros_like(a); cy, cx = a.shape[0] // 2, a.shape[1] // 2; q = deque([(cy, cx)]); seen[cy, cx] = 1
    while q:
        y, x = q.popleft()
        for Y, X in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= Y < a.shape[0] and 0 <= X < a.shape[1] and a[Y, X] and not seen[Y, X]: seen[Y, X] = 1; q.append((Y, X))
    m = Image.fromarray((seen * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)); im = im.copy(); im.putalpha(Image.composite(im.getchannel('A'), Image.new('L', im.size), m)); return im.crop(im.getbbox())
def make(size):
    c = Image.open(R + 'hero/bg/city.webp').convert('RGB'); w, h = c.size; s = int(h * 0.74); x = w // 2 - s // 2
    bg = ImageEnhance.Color(c.crop((x, 0, x + s, s)).resize((N, N), Image.LANCZOS)).enhance(1.25); top = Image.new('RGBA', (N, N))
    body = Image.open(R + 'hero/body-2.webp').convert('RGBA'); body = body.crop((0, 0, body.width, int(body.height * 0.47))); k = N * 0.84 / body.height; body = body.resize((int(body.width * k), int(body.height * k)), Image.LANCZOS)
    sh = largest(Image.open(R + 'hero/stand/arms.webp').convert('RGBA').crop((330, 440, 690, 880))); q = N * 0.46 / sh.height; sh = sh.resize((int(sh.width * q), int(sh.height * q)), Image.LANCZOS)
    top.alpha_composite(body, (int(N * 0.56 - body.width / 2), N - body.height));
    top.alpha_composite(sh, (int(N * 0.05), N - sh.height - int(N * 0.03)))
    if size < 1: t = top.resize((int(N * size),) * 2, Image.LANCZOS); top = Image.new('RGBA', (N, N)); top.alpha_composite(t, (int(N * (1 - size) / 2), N - t.height))
    glow = top.getchannel('A').filter(ImageFilter.GaussianBlur(30)); bg.paste(Image.new('RGB', (N, N), (255, 250, 222)), (0, 0), glow.point(lambda v: int(v * 0.8))); bg.paste(top, (0, 0), top); return bg
a, m = make(1), make(0.86)
for n, im, z in (('icon-512', a, 512), ('icon-192', a, 192), ('apple-180', a, 180), ('maskable-512', m, 512)): im.resize((z, z), Image.LANCZOS).save(f'{R}icons/{n}.png', optimize=True)
