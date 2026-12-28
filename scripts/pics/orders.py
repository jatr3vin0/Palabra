#!/usr/bin/env python3
"""orders.txt -> public/pictos/s5200.webp, s5201.webp ... (12 cells of 192 px each).  python3 scripts/pics/orders.py"""
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); C = 192
def rows(): return [l.strip().split("|") for l in open(f"{R}/scripts/pics/orders.txt", encoding="utf8") if l.strip() and l[0] != "#"]
def cells(): return {"~" + n: f"pic:{5200 + i // 12}:{i % 12}" for i, (n, _) in enumerate(rows())}
sheets = {}
def cut(name, n):
    """The n-th picture (4 across, 3 down) of a sheet painted on flat magenta."""
    if name not in sheets:
        A = np.asarray(Image.open(f"{R}/src-art/word-pics/{name}.jpg").convert("RGB")).astype(float); mix = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / 255, 0, 1); far = nd.binary_dilation(mix > .75, iterations=9)
        a = 1 - np.where(far, mix, np.clip((mix - .3) / .4, 0, 1)); a = np.where((mix > .82) | (a < .1), 0, np.clip(a * 1.08, 0, 1)); t = np.maximum(a, .1)[..., None]; col = np.clip((A - (1 - t) * np.array([255, 0, 255])) / t, 0, 255)
        solid = a > .35; lab, k = nd.label(nd.binary_dilation(solid, iterations=6)); boxes = nd.find_objects(lab); H, W = a.shape; own = np.zeros(k + 1, int)
        for i, b in enumerate(boxes): own[i + 1] = 1 + int((b[1].start + b[1].stop) / 2 / (W / 4)) + 4 * int((b[0].start + b[0].stop) / 2 / (H / 3)) if (lab[b] == i + 1).sum() > 900 else 0
        sheets[name] = np.dstack([col, a * 255]).astype("uint8"), own[lab]
    im, who = sheets[name]; o = im.copy(); o[who != n] = 0; return Image.fromarray(o)
if __name__ == "__main__":
    L = rows()
    for s in range(-(-len(L) // 12)):
        sheet = Image.new("RGBA", (C * 3, C * 4))
        for i, (n, src) in enumerate(L[s * 12 : s * 12 + 12]):
            k, v = src.split(":"); im = Image.open(f"{R}/public/hero/art/{v}.webp").convert("RGBA") if k == "art" else cut(k, int(v)); im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 30)).getbbox()); f = (C - 10) / max(im.size)
            im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS); sheet.paste(im, (i % 3 * C + (C - im.width) // 2, i // 3 * C + (C - im.height) // 2))
        sheet.save(f"{R}/public/pictos/s{5200 + s}.webp", quality=88, method=6); print(5200 + s, os.path.getsize(f"{R}/public/pictos/s{5200 + s}.webp") // 1024, "KB")
