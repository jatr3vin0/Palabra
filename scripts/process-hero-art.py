#!/usr/bin/env python3
"""Cut the hero stage sheet into game art.

  python3 scripts/process-hero-art.py src-art/hero-stages-sheet1.png

Input: the 5×2 contact sheet of the 10 hero stages (rags → divine armor).
Output (public/hero/): stage-N.webp = painted portrait with its scene, body-N.webp = the character alone on a transparent
background (for walking around the world). Needs `pip install rembg` (downloads a small segmentation model once).
Higher-resolution art generated one stage at a time can simply be dropped in as public/hero/stage-N.webp, and
`python3 scripts/process-hero-art.py --cutout public/hero/stage-N.webp` regenerates body-N.webp from it.
"""
import os, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "hero")
os.makedirs(OUT, exist_ok=True)
XS = [(8, 265), (275, 533), (543, 800), (811, 1068), (1078, 1336)]  # panel columns of the sheet
YS = [8, 383]                                                       # panel tops (banner is 50px, stats bar 35px)

def cutout(img, session):
    from rembg import remove
    out = remove(img.convert("RGB"), session=session)
    bbox = out.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    return out.crop(bbox) if bbox else out

def main():
    from rembg import new_session
    session = new_session("isnet-anime")
    if sys.argv[1] == "--cutout":
        for f in sys.argv[2:]:
            n = os.path.basename(f).split("-")[1].split(".")[0]
            cutout(Image.open(f), session).save(os.path.join(OUT, f"body-{n}.webp"), quality=92)
            print("cutout", f)
        return
    sheet = Image.open(sys.argv[1]).convert("RGB")
    for r in range(2):
        for c, (x0, x1) in enumerate(XS):
            n = r * 5 + c + 1
            p = sheet.crop((x0 + 4, YS[r] + 50, x1 - 3, YS[r] + 337))
            p = p.resize((p.width * 2, p.height * 2), Image.LANCZOS)
            p.save(os.path.join(OUT, f"stage-{n}.webp"), quality=92)
            b = cutout(p, session)
            b.save(os.path.join(OUT, f"body-{n}.webp"), quality=92)
            print(n, "portrait", p.size, "body", b.size)

main()
