#!/usr/bin/env python3
"""Step 6a: download the ARASAAC pictogram of every word that has one and no emoji, as a 160 px WebP (public/pictos/<ID>.webp) + public/pictos/map.json (word id -> pictogram id).
Pictograms: ARASAAC (Gobierno de Aragón), author Sergio Palao, licence CC BY-NC-SA 4.0 — the app must show this credit (non-commercial use only)."""
import json, os, sys, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
need = json.load(open(sys.argv[1])); out = f"{ROOT}/public/pictos"; os.makedirs(out, exist_ok=True)
ids = sorted({p for _, p in need}); bad = []
def get(pid):
    f = f"{out}/{pid}.webp"
    if os.path.exists(f): return
    for t in range(3):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(f"https://static.arasaac.org/pictograms/{pid}/{pid}_300.png", headers={"User-Agent": "palabra-build"}), timeout=30).read()
            im = Image.open(io.BytesIO(raw)).convert("RGBA"); bg = Image.new("RGBA", im.size, (255, 255, 255, 0)); bg.alpha_composite(im)
            bg.thumbnail((160, 160)); bg.save(f, "WEBP", quality=82, method=6); return
        except Exception: pass
    bad.append(pid)
with ThreadPoolExecutor(8) as ex: list(ex.map(get, ids))
ok = {w: p for w, p in need if os.path.exists(f"{out}/{p}.webp")}
json.dump(ok, open(f"{out}/map.json", "w"), separators=(",", ":"))
print(len(ids), "pictograms,", len(bad), "failed,", len(ok), "words mapped")
