#!/usr/bin/env python3
"""The painter's prompt for one sheet of 12 word pictures:  python3 scripts/pics/prompt.py 1"""
import sys, os
n = sys.argv[1]; rows = [l.rstrip("\n").split("|") for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "scenes.txt"), encoding="utf8") if l.strip() and l[0] != "#"]
rows = [r for r in rows if r[0] == n]; assert len(rows) == 12, len(rows)
print("""Use the attached picture only for its drawing style: look at the red apple, the brown puppy and the little house. Same bold dark outline, same smooth shading and highlights, same rich colours, same polished look of a top mobile game. Ignore the space background, the spaceships, the fire and the laser.

Make ONE image, landscape 4:3, highest resolution: a sheet of 12 separate cartoon pictures, 4 across and 3 down, all the same size, all in that one style.

Rules for the whole sheet:
- The background is one flat colour, pure magenta (#FF00FF), everywhere. No lines, no boxes, no shadows on it.
- Every picture stays in the middle of its own place, with a wide magenta gap all around it. Nothing touches or crosses into its neighbour. Nothing is cut off.
- Do not use magenta or pink inside the pictures.
- No letters, no numbers, no words, no labels anywhere.
- Simple and bold: each picture must be understood at once when it is as small as a thumbnail. One idea per picture, no extra objects.
- When there is a child, it is always the same boy (short dark brown hair, blue T-shirt, brown trousers) or the same girl (long dark brown braid, yellow T-shirt, blue trousers). Friendly faces.
- Scenes (a room, a path, a window) have soft rounded edges, like a sticker.

The 12 pictures, left to right, top to bottom:""")
for i, r in enumerate(rows): print(f"{i+1}. {r[2][0].upper()+r[2][1:]}.")
