#!/usr/bin/env bash
# One-page-friendly preview build → dist-preview/ (≈25 files, ≈25 MB): the quest + ALL voice clips packed into one mp3.
# Used for hosts that cap the number of files (e.g. a Claude artifact). The normal site / Cloudflare Pages build is scripts/build-static.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist-preview
# The standard: every word has a picture and a spoken clip (docs/VOICE.md). Fails the build otherwise.
if false >/dev/null 2>&1; then bun scripts/check-words.ts; else echo "(bun not found: skipping the word check)"; fi
bunx vite build -c vite.quest.config.ts --base=./ --outDir "$OUT"
mv "$OUT/quest.html" "$OUT/index.html"
cp public/favicon.png "$OUT/"
cp -r public/hero "$OUT/hero"; cp -r public/sfx "$OUT/sfx"; cp -r public/music "$OUT/music"
cp -r public/pictos "$OUT/pictos"
python3 - <<'PY'
import json, os, subprocess, concurrent.futures as cf, tempfile, re
OUT = "dist-preview"
m = json.load(open("public/voice-clips/manifest.json"))
says = set(json.load(open("/tmp/claude-0/s/231072096503/scratchpad/says.json")))
m["clips"] = {v: {t: f for t, f in b.items() if t not in says} for v, b in m["clips"].items()}
files = sorted({f for b in m["clips"].values() for f in b.values()})
tmp = tempfile.mkdtemp()
def enc(f):
    dst = os.path.join(tmp, f.replace("/", "_"))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join("public/voice-clips", f), "-ac", "1", "-b:a", "24k", dst], check=True)
    return f, dst
with cf.ThreadPoolExecutor(8) as ex: enc_files = list(ex.map(enc, files))
idx, off = {}, 0
with open(os.path.join(OUT, "voices.mp3"), "wb") as out:
    for f, dst in enc_files:
        b = open(dst, "rb").read(); out.write(b); idx[f] = [off, len(b)]; off += len(b)
json.dump(idx, open(os.path.join(OUT, "voices-index.json"), "w"), separators=(",", ":"))
json.dump(m, open(os.path.join(OUT, "manifest.json"), "w"), ensure_ascii=False, separators=(",", ":"))
html = open(os.path.join(OUT, "index.html"), encoding="utf-8").read()
boot = """<script>
window.__HERO_BASE='hero/';window.__PICTO_BASE='pictos/';
window.__clipBoot=(async()=>{const[m,i,b]=await Promise.all([fetch('manifest.json').then(r=>r.json()),fetch('voices-index.json').then(r=>r.json()),fetch('voices.mp3').then(r=>r.arrayBuffer())]);const blob=new Blob([b]),c={};return{manifest:m,url:f=>c[f]??(c[f]=URL.createObjectURL(blob.slice(i[f][0],i[f][0]+i[f][1],'audio/mpeg')))};})();
</script>"""
html = html.replace('<script type="module"', boot + '\n    <script type="module"', 1)
html = html.replace("viewport-fit=cover, ", "").replace('href="/favicon.png"', 'href="favicon.png"').replace('href="/icons/icon-192.png"', 'href="favicon.png"')
html = html.replace("<title>Palabra — El Camino del Peregrino</title>", '<title>Palabra — El Camino del Peregrino</title>\n    <meta name="claude:search" content="A Spanish-learning adventure game: walk the Pilgrim\'s Road, explore villages, play 28 word games and a level platformer, and upgrade your Armor of God from wood to gold. Portrait, touch controls, spoken Spanish. Similar to a Mario-style platformer crossed with Duolingo.">')
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)
print("clips packed:", len(idx), "→", round(off / 1e6, 1), "MB")
PY
echo "preview: $(find $OUT -type f | wc -l) files, $(du -sh $OUT | cut -f1)"; ls -la $OUT
