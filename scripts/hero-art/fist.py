#!/usr/bin/env python3
"""THE FIST THAT HOLDS THE SWORD on the armory page (owner, 26 Dec: "all swords should fit perfectly in the hand"):  python3 scripts/hero-art/fist.py
src-art/hero-stand/fist-<who>.jpg = the doll's arm (40,560)-(440,960), four times as large, with a hand that was painted around a sword and then without it: a closed fist with the opening where
the grip goes in. -> public/hero/stand/fist.webp, three cells per hero: OFF (what of the old open hand must go), HAND (the new one, under the sword) and FINGERS (what lies in front of the grip); places -> stand.json."""
import json, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); X0, Y0, N, Z = 40, 560, 400, 4; BOX = (90, 90, 250, 250); n = BOX[2] - BOX[0]     # the hand, inside that square
HOLD = {"boy": (208, 752), "girl": (212, 752)}; HOLE = {"boy": (221.2, 712.5), "girl": (226, 714)}; SKIRT = {"boy": 268, "girl": 262}; LONG, TURN, GRIP = 450, 17, .176                                       # grip point, opening of the fist; the sword's length, its turn, how far down it is held
p = f"{R}/src/quest/data/stand.json"; J = json.load(open(p)); cells = []; J["fist"] = {"long": LONG, "turn": TURN, "grip": GRIP, "size": n}
skin = lambda q: (q[..., 0] > 140) & (q[..., 0] - q[..., 2] > 56) & (q[..., 0] - q[..., 1] > 30)
def part(q, on, box, k):
    """Skin and the dark lines that belong to it."""
    s = nd.binary_opening(skin(q) & on & box, iterations=k); lab, m = nd.label(nd.binary_closing(s, iterations=3 * k)); core = lab == np.argmax(nd.sum(s, lab, range(1, m + 1))) + 1
    return nd.binary_fill_holes(core | ((q.max(2) < 125) & on & box & nd.binary_dilation(core, iterations=4 * k)))
for i, who in enumerate(("boy", "girl")):
    M = N * Z; A = np.asarray(Image.open(f"{R}/src-art/hero-stand/fist-{who}.jpg").convert("RGB").resize((M, M), Image.LANCZOS)).astype(float); D = np.asarray(Image.open(f"{R}/public/hero/stand/{who}-0.webp").convert("RGBA").crop((X0, Y0, X0 + N, Y0 + N))).astype(float)
    box = np.zeros((M, M), bool); box[BOX[1] * Z:BOX[3] * Z, BOX[0] * Z:BOX[2] * Z] = True; a = 1 - np.clip((A[..., 1] - np.maximum(A[..., 0], A[..., 2])) / 190, 0, 1); near = nd.binary_dilation(a < .6, iterations=6)
    inner = nd.distance_transform_edt(near, return_indices=True)[1]; C = np.where(near[..., None], A[inner[0], inner[1]], A)                                                      # the rim takes the colour of the outline beside it: no green
    new = part(C, a > .5, box, 3); yy, xx = np.mgrid[0:M, 0:M]; hx, hy = (HOLE[who][0] - X0) * Z, (HOLE[who][1] - Y0) * Z; t = np.radians(TURN); u, v = (xx - hx) * np.cos(t) + (yy - hy) * np.sin(t), (yy - hy) * np.cos(t) - (xx - hx) * np.sin(t)
    hole = (u / 50) ** 2 + (v / 29) ** 2 < 1; C = np.where((hole & (C[..., 1] > 90))[..., None], [46, 20, 18], C)
    rim = np.where(np.abs(u) < 50, 24 * np.sqrt(np.clip(1 - (u / 50) ** 2, 0, 1)), 0)                                                                                            # the front edge of the opening
    old = part(D[..., :3], D[..., 3] > 40, box[::Z, ::Z], 1); k = np.median(D[..., :3][old & skin(D[..., :3])], 0) / np.median(C[new & skin(C)], 0); print(who, "skin", k.round(3))
    C = np.where((skin(C) & new)[..., None], C * k, C); soft = nd.gaussian_filter(nd.binary_dilation(new, iterations=2).astype(float), 1.6) * np.where(a > .3, 1, 0)
    small = lambda q: np.dstack([np.asarray(Image.fromarray(q[..., j].clip(0, 255).astype("uint8")).resize((N, N), Image.LANCZOS)).astype(float) for j in range(q.shape[2])])
    rgb = small(C); hand = np.dstack([rgb, small((soft * 255)[..., None])]); fingers = np.dstack([rgb, small((soft * nd.gaussian_filter((v > rim).astype(float), 1.2) * 255)[..., None])])
    gone = nd.binary_dilation(old, iterations=4) & (D[..., 3] > 0) & ~(nd.binary_dilation(D[..., 3] > 0, iterations=1) & (xx[::Z, ::Z] > (SKIRT[who] - X0) * Z)); off = np.dstack([np.zeros((N, N, 3)), gone * 255.])
    hand[..., 3] = np.maximum(hand[..., 3], np.where(gone, small((a * 255)[..., None])[..., 0], 0))                                                                           # what goes is painted again, the cuff too: no gap
    cells += [q[BOX[1]:BOX[3], BOX[0]:BOX[2]] for q in (off, hand, fingers)]
    J["fist"][who] = [*HOLD[who], i * 3 * n, X0 + BOX[0], Y0 + BOX[1]]
Image.fromarray(np.hstack(cells).clip(0, 255).round().astype("uint8"), "RGBA").save(f"{R}/public/hero/stand/fist.webp", quality=95, method=6); json.dump(J, open(p, "w"), separators=(",", ":")); print(J["fist"])
