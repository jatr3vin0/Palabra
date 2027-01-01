"""Run from the repository root after the hero art build.
Retile four-across pose exports without resizing and stamp the final files.
Old and new layouts are both accepted so a partial art rebuild is safe.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image

hero = Path("public/hero")
data = Path("src/quest/data")
files = {}

def frame(image, i, width, height):
    cols = image.width // width
    x, y = i % cols * width, i // cols * height
    return image.crop((x, y, x + width, y + height))

def stamp(path, size):
    assert Image.open(path).size == size and size[0] <= 640
    files[path.relative_to(hero).as_posix()] = [*size, hashlib.sha256(path.read_bytes()).hexdigest()[:16]]

for path in sorted((hero / "pose").glob("*-*.webp")):
    image = Image.open(path)
    view = path.stem.split("-")[-1]
    count = {"side": 16, "act": 16, "front": 8, "rear": 16, "walk": 6, "express": 8, "meal": 8, "wash": 8, "daily": 8, "school": 8, "ride": 4, "care": 8, "sport": 8, "kitchen": 8, "hobby": 8, "garden": 8, "hand": 8}[view]
    height = 384 if path.name.startswith("helmet-") and view in ("side", "act") else 320
    shape = (640, count // 2 * height)
    if image.width == 1280:
        assert image.height == count // 4 * height, path
        original = image.convert("RGBA")
        result = Image.new("RGBA", shape)
        for i in range(count):
            result.paste(frame(original, i, 320, height), (i % 2 * 320, i // 2 * height))
        saved = result.convert("RGBa")
        for i in range(count):
            assert frame(saved, i, 320, height).tobytes() == frame(original, i, 320, height).convert("RGBa").tobytes()
        result.save(path, quality=89, method=5)
    stamp(path, shape)

path = hero / "stand/arms.webp"
atlas = data / "stand.json"
layout = json.loads(atlas.read_text())

def pack(boxes, limit, order):
    # Place each piece on the lowest available shelf with a pixel of clearance.
    placed = {}
    for name in order:
        w, h = boxes[name][2:4]
        edges = {0} | {x + a + 1 for x, y, a, b in placed.values()}
        def bottom(u):
            return max([y + b + 1 for x, y, a, b in placed.values()
                        if u <= x+a and x <= u+w] or [0])
        y, x = min((bottom(x), x) for x in edges if x+w <= limit)
        placed[name] = (x, y, w, h)
    width = max(x+w for x, y, w, h in placed.values())
    height = max(y+h for x, y, w, h in placed.values())
    return width * height, (width, height), placed

def retile(path, boxes):
    image = Image.open(path).convert("RGBA")
    if image.width > 640:
        choices = []
        for score in (lambda w,h:w, lambda w,h:h, lambda w,h:w*h, lambda w,h:w+h):
            order = sorted(boxes, key=lambda k: (-score(*boxes[k][2:4]), k))
            for width in range(640, max(b[2] for b in boxes.values())-1, -4):
                option = pack(boxes, width, order)
                if option[1][1] <= 4096:
                    choices.append(option)
        _, size, coords = min(choices, key=lambda a:a[0])
        out = Image.new("RGBA", size)
        for name, (x, y, w, h) in coords.items():
            u, v = boxes[name][:2]
            out.paste(image.crop((u,v,u+w,v+h)), (x,y))
            boxes[name][:2] = x,y
        out.save(path, quality=89, method=5)
    stamp(path, Image.open(path).size)

retile(path, layout["arms"])
for who in ("boy", "girl"):
    for tier in range(1, 9):
        retile(hero / f"stand/{who}-{tier}.webp", layout[who][str(tier)])
path = hero / "stand/fist.webp"
im = Image.open(path)
if im.size == (960,160):
    out = Image.new("RGBA", (480,320))
    for i, who in enumerate(("boy", "girl")):
        out.paste(frame(im.convert("RGBA"), i, 480, 160), (0, i*160))
        layout["fist"][who][2] = i*160
    out.save(path, quality=89, method=5)
stamp(path, (480,320))
atlas.write_text(json.dumps(layout, separators=(",", ":"), sort_keys=True))
(data / "hero-sheets.json").write_text(json.dumps(files, separators=(",", ":"), sort_keys=True) + "\n")
print(len(files), "hero sheets")
