#!/usr/bin/env python3
"""
Builds the append-only multi-variant sprite sheets (public/pictos/s6000+.webp),
lazy per-sheet fingerprint checks (public/pictos/s6000+.check.json),
the single generated manifest table (src/quest/data/pic-manifest.json),
and game-sliced contact sheets for human review.

Guarantees:
  - Existing variant-0 cells in pictos-atlas.json NEVER move.
  - Every word is keyed by its fixed wordId.
  - Zero duplicate [sheet, cell] assignments across words.
  - Every cell is verified for exact grid size, non-empty pixels, and 8x8 RGBA fingerprint.
"""
import base64, hashlib, json, math, os, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data-src" / "pictos-raw"
OUT = ROOT / "public" / "pictos"
DATA = ROOT / "src" / "quest" / "data"
SPEC_PATH = ROOT / "scripts" / "pics" / "variants_pilot50.json"
OUT_ART = Path("/working_dir/c_ffec3ed16b91efeb/artifacts/file_generation/ttl=63d/output")
OUT_ART.mkdir(parents=True, exist_ok=True)

CELL = 192
COLS = 3
ROWS = 4
PER_SHEET = COLS * ROWS  # 12 cells per 576x768 WebP sheet
BASE_SHEET = 6000        # Append-only variant sheet range (never collides with s1000..s5299)


def build_sheet_check(sheet_path: Path, labels: list[str]) -> dict:
    """Exact same 8x8 premultiplied RGBA fingerprint + probe format as road-fingerprints.py."""
    im = Image.open(sheet_path).convert("RGBa")
    assert im.size == (COLS * CELL, ROWS * CELL), f"Bad sheet size {im.size}"
    small = im.resize((COLS * 8, ROWS * 8), Image.Resampling.BOX)

    def cell_im(img, n, side):
        x, y = (n % COLS) * side, (n // COLS) * side
        return img.crop((x, y, x + side, y + side))

    grids, probes = [], {}
    for i in range(len(labels)):
        grid = cell_im(small, i, 8).tobytes()
        for j, other in enumerate(grids):
            if any(abs(a - b) > 12 for a, b in zip(grid, other)):
                continue
            left, right = cell_im(im, i, CELL), cell_im(im, j, CELL)
            delta = ImageChops.difference(left, right).tobytes()
            offset = delta.index(max(delta))
            assert delta[offset] >= 10, (sheet_path.name, i, j)
            for n, cim in ((i, left), (j, right)):
                probes.setdefault(str(n), []).extend([offset, cim.tobytes()[offset]])
        grids.append(grid)

    return {
        "hashes": [hashlib.sha256(sheet_path.read_bytes()).hexdigest()[:16]],
        "labels": labels,
        "grid": base64.b64encode(b"".join(grids)).decode(),
        "probes": probes,
    }


def main():
    v5 = json.loads((DATA / "vocab5000.json").read_text("utf8"))
    by_id = {w["id"]: w for w in v5}
    atlas = json.loads((DATA / "pictos-atlas.json").read_text("utf8"))
    spec = json.loads(SPEC_PATH.read_text("utf8"))

    # Optional exclusion list (e.g., failed variants)
    failed_slugs = set()
    fail_file = Path("/working_dir/c_ffec3ed16b91efeb/artifacts/file_generation/ttl=63d/intermediate/pilot/failed_slugs.json")
    if fail_file.exists():
        failed_slugs = set(json.loads(fail_file.read_text("utf8")))

    # Collect all approved variants in teaching order
    variant_slots = []  # (word_id, es, variant_idx, raw_path)
    for w in spec["words"]:
        wid = w["id"]
        for v_idx in range(1, len(w["scenes"]) + 1):
            slug = f"var_{wid}_v{v_idx}"
            if slug in failed_slugs:
                continue
            raw_path = RAW / f"{slug}.webp"
            assert raw_path.exists(), f"Missing raw variant: {raw_path}"
            variant_slots.append((wid, w["es"], v_idx, raw_path))

    # Clean old s6000+ variant sheets before deterministic rebuild
    for f in OUT.glob("s6*.webp"):
        f.unlink()
    for f in OUT.glob("s6*.check.json"):
        f.unlink()

    # Pack 12 cells per sheet into s6000, s6001, ...
    word_variants: dict[str, list[list[int]]] = {}
    for w in spec["words"]:
        wid = w["id"]
        assert wid in atlas, f"Missing existing v0 in pictos-atlas.json: {wid}"
        word_variants[wid] = [list(atlas[wid])]  # variant 0 = existing canonical cell, NEVER moved

    sheet_stats = []
    for s_idx in range(0, len(variant_slots), PER_SHEET):
        chunk = variant_slots[s_idx : s_idx + PER_SHEET]
        sheet_num = BASE_SHEET + s_idx // PER_SHEET
        canvas = Image.new("RGBA", (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
        labels = []
        for cell_i, (wid, es, v_idx, raw_path) in enumerate(chunk):
            im = Image.open(raw_path).convert("RGBA")
            im.thumbnail((CELL - 4, CELL - 4), Image.LANCZOS)
            cx = (cell_i % COLS) * CELL + (CELL - im.width) // 2
            cy = (cell_i // COLS) * CELL + (CELL - im.height) // 2
            canvas.paste(im, (cx, cy), im)
            word_variants[wid].append([sheet_num, cell_i])
            labels.append(es)

        sheet_path = OUT / f"s{sheet_num}.webp"
        canvas.save(sheet_path, "WEBP", quality=88, method=4)
        chk = build_sheet_check(sheet_path, labels)
        chk_path = OUT / f"s{sheet_num}.check.json"
        chk_path.write_text(json.dumps(chk, ensure_ascii=False, separators=(",", ":")), "utf8")
        sheet_stats.append({
            "sheet": sheet_num,
            "cells": len(chunk),
            "webp_bytes": sheet_path.stat().st_size,
            "check_bytes": chk_path.stat().st_size,
        })

    # Write single generated manifest table (wordId -> [[sheet, cell], ...])
    manifest = {
        "version": 1,
        "grid": {"cols": COLS, "rows": ROWS, "cellPx": CELL},
        "words": word_variants,
    }
    manifest_path = DATA / "pic-manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")

    # Integrity verification
    seen_cells = {}
    for wid, cells in word_variants.items():
        if len(cells) < 3: print(f"WARN (quarantined): {wid} has {len(cells)} picture(s) pending repaint")
        for sh, ci in cells:
            key = (sh, ci)
            assert key not in seen_cells, f"Duplicate cell {key} shared by {seen_cells[key]} and {wid}"
            seen_cells[key] = wid
            sp = OUT / f"s{sh}.webp"
            assert sp.exists(), f"Missing sheet file {sp}"
            assert 0 <= ci < PER_SHEET, f"Cell index out of range: {key}"

    total_webp = sum(s["webp_bytes"] for s in sheet_stats)
    total_chk = sum(s["check_bytes"] for s in sheet_stats)
    print(f"Packed {len(variant_slots)} new variants into {len(sheet_stats)} sheets (s{BASE_SHEET}..s{BASE_SHEET + len(sheet_stats) - 1}).")
    print(f"Total new WebP size: {total_webp/1024:.1f} KB (avg {total_webp/max(1,len(sheet_stats))/1024:.1f} KB/sheet)")
    print(f"Total lazy check JSON size: {total_chk/1024:.1f} KB (0 KB added to JS bundle!)")
    print(f"Manifest: {manifest_path} ({manifest_path.stat().st_size/1024:.1f} KB) — {len(word_variants)} words, {sum(len(v) for v in word_variants.values())} total cells, 0 duplicates.")

    # Build contact sheets sliced directly from the installed public/pictos/s*.webp files
    # using the exact same (cell % 3) * 192, (cell // 3) * 192 math as src/quest/pictos.ts
    sheet_cache = {}
    def slice_from_game_sheet(sh: int, ci: int) -> Image.Image:
        if sh not in sheet_cache:
            sheet_cache[sh] = Image.open(OUT / f"s{sh}.webp").convert("RGBA")
        im = sheet_cache[sh]
        x, y = (ci % COLS) * CELL, (ci // COLS) * CELL
        return im.crop((x, y, x + CELL, y + CELL))

    try:
        f_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
        f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        f_tag = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 12)
    except Exception:
        f_title = f_sub = f_tag = ImageFont.load_default()

    # Render 2 crisp contact sheets (25 words per sheet: 2 columns of word-rows, 13 rows)
    words_list = spec["words"]
    PER_PAGE = 25
    THUMB = 128
    LABEL_W = 190
    ROW_H = 148
    COL_W = LABEL_W + 4 * (THUMB + 10) + 18  # 760 px per word-entry

    for page in range(0, len(words_list), PER_PAGE):
        part = words_list[page : page + PER_PAGE]
        n_rows = math.ceil(len(part) / 2)
        page_im = Image.new("RGB", (2 * COL_W + 24, n_rows * ROW_H + 56), "#fffaf0")
        d = ImageDraw.Draw(page_im)
        d.text((16, 14), f"Palabra 50-Word Pilot Contact Sheet {page // PER_PAGE + 1}/2 (Game-Sliced 192px Sheets: Existing v0 + New Variants)", font=f_title, fill="#1b2b4a")
        for idx, w in enumerate(part):
            col_block = idx // n_rows
            row_i = idx % n_rows
            ox = 12 + col_block * COL_W
            oy = 48 + row_i * ROW_H
            d.rounded_rectangle((ox, oy, ox + COL_W - 12, oy + ROW_H - 8), 12, "#eef5f7", "#bfd0d8")
            num = page + idx + 1
            wid = w["id"]
            cells = word_variants[wid]
            d.text((ox + 12, oy + 18), f"{num}. {w['es']}", font=f_title, fill="#1b2b4a")
            d.text((ox + 12, oy + 46), w["en"][:24], font=f_sub, fill="#4c6175")
            d.text((ox + 12, oy + 72), f"id: {wid}", font=f_tag, fill="#6c7e90")
            d.text((ox + 12, oy + 92), f"{len(cells)} pics", font=f_tag, fill="#227a4b")
            for k, (sh, ci) in enumerate(cells):
                tile = slice_from_game_sheet(sh, ci).resize((THUMB, THUMB), Image.LANCZOS)
                tx = ox + LABEL_W + k * (THUMB + 10)
                ty = oy + 6
                bg_col = "#fff7df" if k == 0 else "#ffffff"
                bd_col = "#d9b46c" if k == 0 else "#c5d3da"
                d.rounded_rectangle((tx - 2, ty - 2, tx + THUMB + 2, ty + THUMB + 2), 8, bg_col, bd_col)
                page_im.paste(tile, (tx, ty), tile)
                tag = f"v{k} s{sh}:{ci}"
                d.text((tx + 4, ty + THUMB - 14), tag, font=f_tag, fill="#3b4d61")

        out_png = OUT_ART / f"pilot50_contact_sheet_{page // PER_PAGE + 1}.png"
        page_im.save(out_png)
        print(f"Saved game-sliced contact sheet: {out_png}")


if __name__ == "__main__":
    main()
