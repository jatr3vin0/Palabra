#!/usr/bin/env python3
"""The phone link's pictures in bundles: one page there may hold 512 files, we have about 1,400. Each bundle holds what is needed together: one armor piece from
all sides, one game's things, two neighbouring roads, three sheets of words of the same stops. Writes p/NNN.webp + pictures.json ({at: {path: [bundle, from, size]}}), removes hero/ and pictos/.
  python3 scripts/link/packs.py /home/user/lk"""
import hashlib, json, os, re, shutil, sys
D = sys.argv[1].rstrip('/') + '/'; R = os.path.dirname(os.path.abspath(__file__)) + '/../../src/quest/data/'
J = lambda n: json.load(open(R + n))
size = lambda f: os.path.getsize(D + f)
hero = sorted(os.path.join(a, f)[len(D):] for a, _, fs in os.walk(D + 'hero') for f in fs if f.endswith('.webp'))
pic = sorted((f for f in os.listdir(D + 'pictos') if f.endswith('.webp')), key=lambda f: int(f[1:-5]))
packs = []
def bundle(files, lim, most=999):
    cur = []; n = 0
    for f in files:
        if cur and (n + size(f) > lim or len(cur) >= most): packs.append(cur); cur = []; n = 0
        cur.append(f); n += size(f)
    if cur: packs.append(cur)
use = J('gameart.json'); who = {}
for g, l in use.items():
    for a in l: who.setdefault('hero/' + a + '.webp', []).append(g)
order = {g: i for i, g in enumerate(use)}
def group(f):
    n = f[5:-5]
    if n.startswith('pose/'):
        m = re.match(r'pose/([a-z]+)-(\d+)-', n); return ('1pose', m.group(1), int(m.group(2))) if m else ('1pose', 'who', 'girl' if n.startswith('pose/girl') or 'braid' in n else 'boy')
    if n.startswith('bg/r') and n[4:6].isdigit(): return ('2bgroad', int(n[4:6]) // 2)
    if n.startswith('bg/ter-'): return ('3ground',)
    if n.startswith('bg/'): return ('4bg',)
    if n.startswith('road/'): return ('5road',)
    if n.startswith('cast/'): return ('6cast', re.sub(r'-?\d+$', '', n[5:]) if re.match(r'cast/(goliat|ogro)', n) else '')
    if n.startswith('art/'):
        k = re.match(r'art/(st\d|icon-|ui-|w-|e-|r-)', n)
        if k: return ('7art', '0' + re.sub(r'\d', '', k.group(1)))
        g = who.get(f, []); return ('7art', '1many' if len(g) > 4 else '2some')
    return ('0' + n.split('/')[0].split('-')[0],)
groups = {}
for f in hero: groups.setdefault(group(f), []).append(f)
for k in sorted(groups, key=str):
    fs = groups[k]
    if k == ('7art', '2some'): fs.sort(key=lambda f: (min([order[g] for g in who.get(f, [])] or [999]), f))
    bundle(fs, 330_000 if k[0] in ('3ground', '4bg') else 420_000 if k[0] != '1pose' else 1_300_000)
stop = {}; at = J('pictos-atlas.json')
for w in J('vocab5000.json'):
    a = at.get(w['id'])
    if a: stop.setdefault(a[0], []).append(w.get('station') or 60)
key = lambda f: (lambda l: (sorted(l)[len(l) // 4] if l else 99, int(f[1:-5])))(stop.get(int(f[1:-5]), []))
bundle(['pictos/' + f for f in sorted(pic, key=key)], 10**9, 3)
shutil.rmtree(D + 'p', ignore_errors=True); os.makedirs(D + 'p'); where = {}
for i, fs in enumerate(packs):
    with open(f'{D}p/{i:03d}.webp', 'wb') as o:
        for f in fs: b = open(D + f, 'rb').read(); where[f] = [i, o.tell(), len(b)]; o.write(b)
assert len(where) == len(hero) + len(pic)
def digest(file):
    with open(D + file, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:16]
versions = [digest(f'p/{i:03d}.webp') for i in range(len(packs))]
json.dump({'at': where, 'versions': versions}, open(D + 'pictures.json', 'w'), separators=(',', ':'))
if os.path.isfile(D + 'index.html'):
    html = open(D + 'index.html').read().replace('@@PICTURES', digest('pictures.json'))
    open(D + 'index.html', 'w').write(html)
shutil.rmtree(D + 'hero'); shutil.rmtree(D + 'pictos')
sz = [sum(size_ for _, _, size_ in [where[f] for f in fs]) for fs in packs]
print(len(where), 'pictures in', len(packs), 'bundles,', round(sum(sz) / 1e6, 1), 'MB, biggest', round(max(sz) / 1e3), 'KB, middle', round(sorted(sz)[len(sz) // 2] / 1e3), 'KB')
