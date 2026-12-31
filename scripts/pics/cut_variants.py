#!/usr/bin/env python3
"""
Strict cutter + geometry gate + exact-count number composer for Palabra multi-variant pictures.
Cuts each sheet from variants_pilot50.json using connected-component blob isolation (matching
cut_sheet.py), validates every cell (empty, cropped, neighbor bleed, key-color spill, centering),
programmatically composes exact-count numbers/amounts from single objects, and writes:
  - data-src/pictos-raw/var_<word_id>_v<k>.webp (256x256 RGBA)
  - cut_report.json (per-cell geometry & fault report)
  - blind_sheets/blind_*.png (128x128 RGB PNGs named ONLY by random blind IDs, plus blind_key.json)
"""
import json, os, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
TOOL_DIR = "/working_dir/c_ffec3ed16b91efeb/user_uploaded_files/ttl=63d/tool_generated"
INTER = "/working_dir/c_ffec3ed16b91efeb/artifacts/file_generation/ttl=63d/intermediate/pilot"
RAW_OUT = os.path.join(ROOT, "data-src/pictos-raw")
os.makedirs(RAW_OUT, exist_ok=True)
os.makedirs(os.path.join(INTER, "blind_sheets"), exist_ok=True)

SHEET_FILES = {
    "p50_m01": "watermarked_img_18437204025118945524.jpg",
    "p50_m02": "watermarked_img_2977515601903264000.jpg",
    "p50_m03": "watermarked_img_15734493122717502404.jpg",
    "p50_m04": "watermarked_img_11994477193593991041.jpg",
    "p50_m05": "watermarked_img_5328589039430177826.jpg",
    "p50_m06": "watermarked_img_11438817327303213398.jpg",
    "p50_m07": "watermarked_img_11253865528856624790.jpg",
    "p50_m08": "watermarked_img_6396758239134370929.jpg",
    "p50_m09": "watermarked_img_4148010180971257584.jpg",
    "p50_m10": "watermarked_img_5715173782837653493.jpg",
    "p50_m11": "watermarked_img_1178733460783699796.jpg",
    "p50_m12": "watermarked_img_18349379771964146747.jpg",
    "p50_m13": "watermarked_img_11458406864550595685.jpg",
    "p50_m14": "watermarked_img_1702477770162544487.jpg",
    "p50_m15": "watermarked_img_1494457290070452403.jpg",
    "p50_m16": "watermarked_img_10062530692987853208.jpg",
    "p50_m17": "watermarked_img_13432840061651675658.jpg",
    "p50_m18": "watermarked_img_9617571935428940216.jpg",
    "p50_m19": "watermarked_img_3720683723984343612.jpg",
    "p50_m20": "watermarked_img_13844659386648174670.jpg",
    "p50_m21": "watermarked_img_12271838197873729120.jpg",
    "p50_g01": "watermarked_img_18399971506675196000.jpg",
    "p50_g02": "watermarked_img_12936382388536890597.jpg",
}

def chroma_key(img_rgb: np.ndarray, is_green: bool):
    A = img_rgb.astype(float)
    H, W, _ = A.shape
    edge = np.concatenate([A[:6].reshape(-1, 3), A[-6:].reshape(-1, 3), A[:, :6].reshape(-1, 3), A[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    d = np.sqrt(((A - bg) ** 2).sum(2))
    if is_green:
        spill = np.clip((A[..., 1] - np.maximum(A[..., 0], A[..., 2])) / max(1, bg[1] - max(bg[0], bg[2])), 0, 1)
    else:
        spill = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1)
    far = nd.binary_dilation(d < 60, iterations=max(4, W // 250))
    inner = np.clip((spill - (0.6 if is_green else 0.35)) / 0.4, 0, 1)
    a = 1.0 - np.where(far, spill, inner)
    a = np.where((d < 45) | (a < 0.08), 0.0, a)
    t = np.maximum(a, 0.08)[..., None]
    C = np.where((a > 0)[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), 0)
    return C, a, bg

def de_rim(im: Image.Image, is_green: bool) -> Image.Image:
    arr = np.asarray(im).copy()
    m = (arr[..., 3] > 0) & nd.binary_dilation(arr[..., 3] < 25, iterations=3, border_value=1)
    r, g, b = arr[..., 0].astype(int), arr[..., 1].astype(int), arr[..., 2].astype(int)
    if is_green:
        mg = m & (g - np.maximum(r, b) > 10)
        top = (np.maximum(r, b) + 10).clip(0, 255)
        arr[..., 1] = np.where(mg, np.minimum(g, top), g)
    else:
        mm = m & (np.minimum(r, b) - g > 10)
        top = (g + 10).clip(0, 255)
        arr[..., 0] = np.where(mm, np.minimum(r, top), r)
        arr[..., 2] = np.where(mm, np.minimum(b, top), b)
    return Image.fromarray(arr, "RGBA")

def trim_tight(im: Image.Image) -> Image.Image:
    arr = np.asarray(im)
    ys, xs = np.where(arr[..., 3] > 20)
    if len(ys) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))

def center_into_256(im: Image.Image, pad: int = 10) -> Image.Image:
    tight = trim_tight(im)
    max_side = 256 - 2 * pad
    scale = max_side / max(1, max(tight.width, tight.height))
    nw, nh = max(1, round(tight.width * scale)), max(1, round(tight.height * scale))
    resized = tight.resize((nw, nh), Image.LANCZOS)
    out = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    out.paste(resized, ((256 - nw) // 2, (256 - nh) // 2), resized)
    return out

def compose_count(single_im: Image.Image, count_mode: dict) -> Image.Image:
    """Programmatically copy ONE clean painted object the exact requested number of times."""
    unit = trim_tight(single_im)
    out = Image.new("RGBA", (256, 256), (0, 0, 0, 0))

    def paste_at(cx, cy, box_size):
        scale = box_size / max(1, max(unit.width, unit.height))
        nw, nh = max(1, round(unit.width * scale)), max(1, round(unit.height * scale))
        r = unit.resize((nw, nh), Image.LANCZOS)
        out.paste(r, (int(round(cx - nw / 2)), int(round(cy - nh / 2))), r)

    if count_mode.get("mode") == "double":
        paste_at(62, 128, 96)
        d = ImageDraw.Draw(out)
        d.rounded_rectangle((124, 34, 132, 222), radius=4, fill=(52, 80, 133, 255))
        paste_at(194, 76, 90)
        paste_at(194, 180, 90)
        return out

    n = count_mode["count"]
    if n == 1:
        paste_at(128, 128, 186)
    elif n == 2:
        paste_at(68, 128, 108)
        paste_at(188, 128, 108)
    elif n == 3:
        paste_at(128, 74, 96)
        paste_at(70, 182, 96)
        paste_at(186, 182, 96)
    elif n == 5:
        paste_at(66, 62, 74)
        paste_at(190, 62, 74)
        paste_at(128, 128, 74)
        paste_at(66, 194, 74)
        paste_at(190, 194, 74)
    elif n == 12:
        for row in range(3):
            for col in range(4):
                cx = 36 + col * 61.3
                cy = 50 + row * 78.0
                paste_at(cx, cy, 52)
    else:
        raise ValueError(f"Unsupported count: {n}")
    return out

def main():
    spec = json.load(open(os.path.join(ROOT, "scripts/pics/variants_pilot50.json"), encoding="utf8"))
    report = []
    blind_items = []
    fault_count = 0

    for sh in spec["sheets"]:
        sid = sh["sheet_id"]
        is_green = sh["bg"] == "green"
        items = sh["items"]
        N = len(items)
        COLS = 3 if N == 6 else 2
        ROWS = math.ceil(N / COLS)

        img_path = os.path.join(TOOL_DIR, SHEET_FILES[sid])
        A = np.asarray(Image.open(img_path).convert("RGB"))
        H, W, _ = A.shape
        C, a, bg = chroma_key(A, is_green)
        solid = a > 0.5

        cell_w = W / COLS
        cell_h = H / ROWS
        blobs, _ = nd.label(nd.binary_dilation(solid, iterations=max(3, W // 220)))
        parts = []
        for lid, sl in enumerate(nd.find_objects(blobs), start=1):
            m = (blobs[sl] == lid) & solid[sl]
            sz = int(m.sum())
            if sz < W * H * 0.00025:
                continue
            # Ignore tiny bottom-right corner watermark sparkle
            if sl[0].start > H * 0.90 and sl[1].start > W * 0.92 and sz < W * H * 0.004:
                continue
            cy, cx = nd.center_of_mass(m)
            parts.append((lid, sl, sz, sl[0].start + cy, sl[1].start + cx))

        main_parts = [p for p in parts if p[2] > (W * H / N) * 0.04]
        cell_blobs = {}
        for lid, sl, sz, cy, cx in parts:
            if sz < (W * H / N) * 0.018 and main_parts:
                near = min(main_parts, key=lambda p: max(p[1][0].start - cy, cy - p[1][0].stop, 0)**2 + max(p[1][1].start - cx, cx - p[1][1].stop, 0)**2)
                cy, cx = near[3], near[4]
            rc = min(ROWS - 1, max(0, int(cy / H * ROWS))) * COLS + min(COLS - 1, max(0, int(cx / W * COLS)))
            cell_blobs.setdefault(rc, []).append(lid)

        for k, it in enumerate(items):
            faults = []
            if k not in cell_blobs:
                faults.append("empty (no blob)")
                final_im = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
            else:
                mask = np.isin(blobs, cell_blobs[k])
                clean_a = np.where(mask, a, 0.0)
                clean_solid = clean_a > 0.5
                ys, xs = np.where(clean_solid)
                by0, by1, bx0, bx1 = int(ys.min()), int(ys.max()) + 1, int(xs.min()), int(xs.max()) + 1
                bw, bh = bx1 - bx0, by1 - by0
                area_ratio = clean_solid.sum() / (cell_w * cell_h)
                if area_ratio < 0.03:
                    faults.append(f"too small ({area_ratio:.3f})")
                if bw > cell_w * 1.08 or bh > cell_h * 1.08:
                    faults.append(f"touches neighbor ({bw}x{bh} vs {cell_w:.0f}x{cell_h:.0f})")
                if by0 <= 2: faults.append("cropped at sheet top")
                if by1 >= H - 2: faults.append("cropped at sheet bottom")
                if bx0 <= 2: faults.append("cropped at sheet left")
                if bx1 >= W - 2: faults.append("cropped at sheet right")

                sub_C = C[by0:by1, bx0:bx1]
                sub_a = clean_a[by0:by1, bx0:bx1]
                sub_solid = sub_a > 0.5
                if is_green:
                    left_spill = ((sub_C[..., 1] - np.maximum(sub_C[..., 0], sub_C[..., 2])) / 255.0 > 0.35) & sub_solid
                else:
                    left_spill = ((np.minimum(sub_C[..., 0], sub_C[..., 2]) - sub_C[..., 1]) / 255.0 > 0.35) & sub_solid
                spill_ratio = left_spill.sum() / max(1, sub_solid.sum())
                if spill_ratio > 0.015:
                    faults.append(f"key spill ({spill_ratio:.1%})")

                rgba = np.dstack([sub_C, sub_a * 255.0]).astype(np.uint8)
                cell_im = de_rim(Image.fromarray(rgba, "RGBA"), is_green)
                if it.get("count_mode"):
                    final_im = compose_count(cell_im, it["count_mode"])
                else:
                    final_im = center_into_256(cell_im, pad=10)

            farr = np.asarray(final_im)
            fys, fxs = np.where(farr[..., 3] > 20)
            if len(fys) == 0:
                faults.append("final empty")
            else:
                fcx = (fxs.min() + fxs.max()) / 2.0
                fcy = (fys.min() + fys.max()) / 2.0
                if abs(fcx - 127.5) > 4.0 or abs(fcy - 127.5) > 4.0:
                    faults.append(f"off-center ({fcx:.1f},{fcy:.1f})")

            slug = f"var_{it['word_id']}_v{it['variant']}"
            out_path = os.path.join(RAW_OUT, f"{slug}.webp")
            final_im.save(out_path, "WEBP", quality=92, method=6)

            if faults:
                fault_count += 1
                print(f"FAULT [{sid} #{k+1}] {slug} ({it['es']}): {', '.join(faults)}")

            rec = {
                "sheet": sid, "cell": k + 1, "slug": slug,
                "word_id": it["word_id"], "es": it["es"], "en": it["en"],
                "variant": it["variant"], "count_mode": it.get("count_mode"),
                "faults": faults, "ok": len(faults) == 0
            }
            report.append(rec)
            blind_items.append((rec, final_im))

    with open(os.path.join(INTER, "cut_report.json"), "w", encoding="utf8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f"\nCut complete: {len(report) - fault_count} of {len(report)} passed strict geometry gate ({fault_count} faults).")

    rng = random.Random(20261231)
    shuffled = list(blind_items)
    rng.shuffle(shuffled)
    blind_key = []
    PER = 24
    COLS_B = 6
    for p in range(0, len(shuffled), PER):
        chunk = shuffled[p:p + PER]
        rows_b = math.ceil(len(chunk) / COLS_B)
        sheet_im = Image.new("RGB", (COLS_B * 150, rows_b * 165), "#eef4f6")
        d = ImageDraw.Draw(sheet_im)
        for j, (rec, im256) in enumerate(chunk):
            bid = p + j + 1
            blind_key.append({"bid": bid, "slug": rec["slug"], "word_id": rec["word_id"], "es": rec["es"], "en": rec["en"], "variant": rec["variant"], "count_mode": rec["count_mode"]})
            thumb = im256.resize((128, 128), Image.LANCZOS)
            x, y = (j % COLS_B) * 150, (j // COLS_B) * 165
            d.rounded_rectangle((x + 6, y + 6, x + 144, y + 158), 10, "#ffffff", "#c5d3da")
            sheet_im.paste(thumb, (x + 11, y + 10), thumb)
            d.text((x + 60, y + 142), f"#{bid}", fill="#1b2b4a")
        bs_path = os.path.join(INTER, "blind_sheets", f"blind_{p // PER + 1}.png")
        sheet_im.save(bs_path)
    with open(os.path.join(INTER, "blind_key.json"), "w", encoding="utf8") as f:
        json.dump(blind_key, f, ensure_ascii=False, indent=2)
    print(f"Built {math.ceil(len(shuffled)/PER)} shuffled blind sheets (128px, no labels) in {INTER}/blind_sheets/")

if __name__ == "__main__":
    main()
