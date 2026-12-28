#!/usr/bin/env python3
"""Finds the pictograms that look the same (many ARASAAC words share one drawing) and writes src/quest/data/lookalikes.json {"station:cell": ["station:cell"...]}.
`clash()` in src/quest/clash.ts keeps them out of the same question. Run after build_atlas.py."""
import json, os, numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
AT = json.load(open(f"{ROOT}/src/quest/data/pictos-atlas.json")); ids = list(AT); sheets = {}
def cell(st, i):
    if st not in sheets: sheets[st] = Image.open(f"{ROOT}/public/pictos/s{st}.webp").convert("RGBA")
    z = 192 if st >= 1000 else 96; cols = sheets[st].width // z; x, y = (i % cols) * z, (i // cols) * z
    q = sheets[st].crop((x, y, x + z, y + z)); c = Image.new("RGB", (z, z), "white"); c.paste(q, (0, 0), q)
    return (1 - np.asarray(c.resize((24, 24)), dtype=float) / 255).ravel()
V = np.array([cell(*AT[k]) for k in ids]); G = V @ V.T; sq = np.diag(G)
D = np.sqrt(np.maximum(0, sq[:, None] + sq[None] - 2 * G)) / np.sqrt(np.maximum.outer(sq, sq))  # difference as a share of the ink, so thin drawings count too
out = {}
tok = lambda i: "%d:%d" % tuple(AT[ids[i]])
for i, j in np.argwhere(np.triu(D < 0.3, 1)): out.setdefault(tok(i), []).append(tok(j))
json.dump(out, open(f"{ROOT}/src/quest/data/lookalikes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(sum(map(len, out.values())), "pairs that look the same")
