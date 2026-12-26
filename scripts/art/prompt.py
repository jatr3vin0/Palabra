#!/usr/bin/env python3
"""The painter's prompt for a sheet of game art (people, monsters):  python3 scripts/art/prompt.py cast1"""
import sys, os
D = os.path.dirname(os.path.abspath(__file__)); n = sys.argv[1]
if not n.startswith("cast"):
    rows = [l.rstrip("\n").split("|") for l in open(f"{D}/things.txt", encoding="utf8") if l.startswith(n + "|")]
    if n.startswith("bg-"):
        sys.exit(print(f"""Paint ONE wide background picture for a modern AAA family adventure game (Nintendo Switch / Pixar quality), landscape, highest resolution, it fills the whole picture to all four edges.

WHAT: {rows[0][2]}.

STYLE: the attached picture shows the finish of the game's things: smooth stylized 3D, rich but natural colour, soft light from the upper left. This is the SCENERY BEHIND the game: calm, wide, with depth in several layers, soft contrast, a little hazy towards the back, so that bright game pieces and the hero in front stay easy to see.
RULES: camera at eye level, horizontal, no tilt, straight horizon. No people, no animals, no letters, no numbers, no signs, no frame, no border, no interface. The most interesting part is in the middle third (on a phone held upright only the middle third is seen). The left and the right edge are calm and alike, so that the picture can be mirrored and continued sideways. No strong single object in the foreground.""") or 0)
    if n.startswith("ter-"):
        sys.exit(print(f"""Paint ONE square ground texture for the travel map of a modern AAA family adventure game (Nintendo Switch / Pixar quality). It fills the whole picture to all four edges.

WHAT: {rows[0][2]}, seen from straight above.

STYLE: smooth stylized 3D like the attached picture, but calm: soft contrast, small details only, evenly spread over the whole picture, the same light and the same colour everywhere, because a road, houses and trees are put on top and the picture is mirrored and repeated on all sides.
RULES: no path, no road, no river, no big object, no focus point, no horizon, no sky, no shadows from outside, no people, no animals, no letters, no frame, no vignette.""") or 0)
    if n.startswith("strip-"):
        sys.exit(print(f"""Make ONE image, landscape, highest resolution: exactly {len(rows)} long horizontal strips, one under the other, for a modern AAA family adventure game (Nintendo Switch / Pixar quality). Each strip shows the wall under the edge of a deep hole, seen straight from the front.

STYLE: exactly the finish of the attached picture: smooth stylized 3D, distinct materials, soft light from above, rich colour.

Rules:
- The background between and around the strips is one flat colour, pure magenta (#FF00FF).
- Every strip runs from the left edge of the picture to the right edge without a break, about a quarter of the picture high, with a wide empty magenta band between the strips.
- In every strip the top line is level; below the top line the wall goes straight down and gets darker and darker, and its lowest part is plain black.
- The same light and the same amount of detail along the whole length: no single eye-catching thing, because the strip is repeated sideways.
- No letters, no people, no animals, no frame, no shadow on the magenta.

The {len(rows)} strips, from top to bottom:
""" + "\n".join(f"{i+1}. {r[2][0].upper()+r[2][1:]}." for i, r in enumerate(rows))) or 0)
    sys.exit(print(f"""Make ONE image, landscape, highest resolution: a sheet of {len(rows)} separate game things, {3 if len(rows) == 6 else 4} across and {len(rows)//(3 if len(rows) == 6 else 4)} down, for a modern AAA family adventure game (Nintendo Switch / Pixar quality).

STYLE: exactly the finish of the attached picture: smooth stylized 3D, distinct materials, crisp studio light from the upper left, a cool-white rim light, soft deep shading, a clean dark outline, rich colour.

Rules for the whole sheet:
- The background is one flat colour, pure magenta (#FF00FF), everywhere. No shadow on the magenta, no lines, no boxes, no borders.
- Every thing is complete and stands alone in the middle of an equal cell, at most 78% of the cell's width and height: a wide empty magenta strip stays around each one. Nothing is cut off, nothing crosses into a neighbour, exactly {len(rows)} things, no extras.
- No magenta, pink or purple inside the things unless the line says so. No smoke or haze over the magenta, no light rays, no glow outside the thing, nothing see-through.
- No letters, no numbers, no names, no labels anywhere, also not on signs.
- Clear, simple, strong shapes: each one must be recognised at once when it is only as big as a thumbnail.
- Fit for a family.

The {len(rows)} things, left to right, top to bottom:
""" + "\n".join(f"{i+1}. {r[2][0].upper()+r[2][1:]}." for i, r in enumerate(rows))) or 0)
rows = [l.rstrip("\n").split("|") for l in open(f"{D}/cast.txt", encoding="utf8") if l.startswith(n + "|")]; cols = {12: 4, 6: 3, 4: 2, 2: 2, 1: 1}[len(rows)]
print(f"""Make ONE image, landscape, highest resolution: a character sheet of {len(rows)} separate full-body game characters, {cols} across and {len(rows)//cols} down, for a modern AAA family adventure game (Nintendo Switch / Pixar quality).

STYLE: the first attached picture shows the finish: smooth stylized 3D, distinct materials (cloth, leather, brushed metal, fur, skin), crisp studio light from the upper left, a cool-white rim light, soft deep shading in the folds, a thin dark-brown outline. The second attached picture shows the two heroes of the game (a boy and a girl): the new characters will stand right beside them, so they must belong to the same world: the same kind of faces and eyes, the same natural proportions (NOT big-headed toys: a grown-up is about five and a half heads tall, a child about four), the same outline.

Rules for the whole sheet:
- The background is one flat colour, pure magenta (#FF00FF), everywhere. No ground, no shadow on the ground, no lines, no boxes, no borders.
- Every character stands upright on both feet, complete from the top of the hat, horns or weapon down to the soles of the shoes, in the middle of an equal cell, at most 80% of its height: a wide empty magenta strip stays around each one. Nothing is cut off, nothing crosses into a neighbour.
- Everybody is turned three-quarters towards the RIGHT side of the picture, unless the line says otherwise. Both arms and both hands can be seen, every hand belongs to an arm.
- All feet stand on the same height within a row.
- No magenta, pink or purple inside the characters. No smoke, no glow, no light rays, nothing see-through.
- No letters, no numbers, no names, no labels.
- Clear silhouettes: each one must be recognised at once when it is only as tall as a thumb.
- They are characters of John Bunyan's "The Pilgrim's Progress" and of the Bible, dressed for a storybook past, respectful and fit for a family.

The {len(rows)} characters, left to right, top to bottom:""")
for i, r in enumerate(rows): print(f"{i+1}. {r[2][0].upper()+r[2][1:]}.")
