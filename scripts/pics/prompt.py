#!/usr/bin/env python3
"""The painter's prompt for one sheet of word pictures (12, or 6 for more care), in the owner's 3D style of 25 Dec 2026:  python3 scripts/pics/prompt.py 1"""
import sys, os
n = sys.argv[1]; rows = [l.rstrip("\n").split("|") for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "scenes.txt"), encoding="utf8") if l.strip() and l[0] != "#"]
rows = [r for r in rows if r[0] == n]; cols = 4 if len(rows) == 12 else 3; assert len(rows) in (6, 12), len(rows)
print(f"""Make ONE image, landscape, highest resolution: a sheet of {len(rows)} separate 3D cartoon pictures, {cols} across and {len(rows)//cols} down, all the same size, crafted as super neat, playful, modern AAA stylized 3D game icons (Nintendo Switch / Pixar-grade mobile UI icons). Exaggerated silhouettes that read instantly as a thumbnail, clear negative space, distinct materials (glossy lacquer, velvety leaf, soft fur, matte stone, warm wood, satin, soft glowing skin), crisp studio lighting with a bright cool-white rim light along every edge, soft deep shading in the creases. If a picture is attached, match its style, its boy and its girl exactly.

Rules for the whole sheet:
- The background is one flat colour, pure magenta (#FF00FF), everywhere. No lines, no boxes, no borders, no shadows cast onto it.
- Every picture stays centered in its own cell and fills at most 75% of it, with a wide magenta gap all around. Nothing touches the edge of the image or crosses into a neighbour. Nothing is cut off: every person is complete, from the hair to the shoes, and every hand belongs to a visible arm that ends in a sleeve.
- Do not use magenta, pink or purple inside the pictures. No smoke, no glow, no glass and nothing see-through against the background.
- No letters, no numbers, no words, no labels anywhere.
- Simple and bold: each picture must be understood at once when it is as small as a thumbnail. One idea per picture, no extra objects. The thing that matters is BIG; the surroundings are few and small.
- When there is a child, it is always the same boy (short dark brown hair, blue T-shirt, brown trousers) or the same girl (long dark brown braid, yellow T-shirt, blue trousers). Friendly, expressive faces.
- Scenes (a room, a path, a window) are clean floating dioramas with soft rounded edges, like modern 3D collectible stickers.

The {len(rows)} pictures, left to right, top to bottom:""")
for i, r in enumerate(rows): print(f"{i+1}. {r[2][0].upper()+r[2][1:]}.")
