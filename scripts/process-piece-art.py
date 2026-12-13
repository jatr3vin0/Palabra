#!/usr/bin/env python3
"""Cut the armor-piece contact sheets (8 tiers each) into transparent icons: public/hero/items/<piece>-<tier>.webp

  python3 scripts/process-piece-art.py            # reads src-art/pieces-*.png
Needs `pip install rembg`. Sheets are laid out left→right, top→bottom = tier 1 … 8 (swords: one row of 8)."""
import os
from PIL import Image
from rembg import remove, new_session

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SHEETS = {  # file → (piece id, columns, rows)
    "pieces-helmets.png": ("helmet", 4, 2), "pieces-swords.png": ("sword", 8, 1), "pieces-shields.png": ("shield", 4, 2),
    "pieces-chest.png": ("breastplate", 4, 2), "pieces-belts.png": ("belt", 4, 2), "pieces-boots.png": ("shoes", 4, 2),
}
OUT = os.path.join(ROOT, "public", "hero", "items")
os.makedirs(OUT, exist_ok=True)
session = new_session("isnet-general-use")
SIZE = 256
for fn, (piece, cols, rows) in SHEETS.items():
    sheet = Image.open(os.path.join(ROOT, "src-art", fn)).convert("RGB")
    cw, ch = sheet.width / cols, sheet.height / rows
    for i in range(cols * rows):
        c, r = i % cols, i // cols
        cell = sheet.crop((int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)))
        cut = remove(cell, session=session)
        bbox = cut.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        if bbox: cut = cut.crop(bbox)
        k = (SIZE - 16) / max(cut.width, cut.height)
        cut = cut.resize((max(1, round(cut.width * k)), max(1, round(cut.height * k))), Image.LANCZOS)
        icon = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        icon.alpha_composite(cut, ((SIZE - cut.width) // 2, (SIZE - cut.height) // 2))
        icon.save(os.path.join(OUT, f"{piece}-{i + 1}.webp"), quality=92)
    print(piece, "ok")
