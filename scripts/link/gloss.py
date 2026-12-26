#!/usr/bin/env python3
"""gloss.txt + the 5,000 words -> src/quest/data/gloss.json: {w: {form: [English, word of the 5,000 or empty, 1 = something to do]}, lead: the orders a line begins with, spoken alone for a beginner}.  Says which words of the instructions nobody explained yet.  python3 scripts/link/gloss.py"""
import collections, json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V = json.load(open(f"{R}/src/quest/data/vocab5000.json", encoding="utf8")); by = {}
bare = lambda s: re.sub(r"^(el|la|los|las) ", "", s.lower())
for pic in (True, False):  # a word with a picture goes before its twin without one
    for w in V:
        if bool(w.get("emoji") or w.get("pic")) == pic: by.setdefault(w["es"].lower(), w); by.setdefault(bare(w["es"]), w)
MORE = {"~" + l.split("|")[0]: f"pic:{5200 + i // 12}:{i % 12}" for i, l in enumerate(l.strip() for l in open(f"{R}/scripts/pics/orders.txt", encoding="utf8") if l.strip() and l[0] != "#")}  # @~resorte = a picture of its own, no word of the 5,000
tok = lambda s: re.findall(r"[\wáéíóúüñ]+", s.lower())
lines = [l.split("\t")[0] for l in open(f"{R}/scripts/link/coach-lines.tsv", encoding="utf8") if l.strip()]
for n in os.listdir(f"{R}/src/quest/games"):
    if n.endswith(".ts"): lines += re.findall(r'howto:\s*\{\s*es:\s*"([^"]+)"', open(f"{R}/src/quest/games/{n}", encoding="utf8").read())
F = collections.Counter(t for l in lines for t in tok(l)); G = {}; bad = []; section = ""; road = []
for l in open(f"{R}/scripts/link/gloss.txt", encoding="utf8"):
    if l[0] in "#[" or not l.strip(): section = l; continue
    for x in l.rstrip("\n").split(" ; "):
        f, r = x.strip().split(" = "); en, _, b = r.partition(" @"); own = MORE.get(b.strip()); w = by.get(b.strip()) if b else None
        if b and not w and not own: bad.append(f"{f}@{b}")
        if section.startswith("[on the roads"): road.append(f)
        G[f] = [en.strip(), own if own else w["es"] if w else (by[f]["es"] if f in by and not section.startswith("[in an") and not section.startswith("[orders") else "")] + ([1] if section.startswith("[orders") or section.startswith("[things to do") else [])
for f in F:
    if f in by and f not in G:
        en = re.split(r"[;,/(]", by[f]["en"].strip("¡!"))[0].strip(" !")
        G[f] = [re.sub(r"^(the|a|an) ", "", en), by[f]["es"]]
NOUN = set("tapiz pila prima carga corredor lomo vía salida entrada tienda carta llave pesada cuadro fuente pie segundo señal nivel trato orden claro regla frente piso techo polvo tiempo punto última tubo vuelta retorno regreso dado alto altos alta altas puesto cierre peso billete cartel corral prueba radio pena pasaje estudio crece vive quiere limpia".split())
for f in NOUN: del G[f][2:]
# "llévala", "entrégalo": for a beginner the plain order is said, "lleva", "entrega"
flat = lambda t: "".join(c for c in unicodedata.normalize("NFD", t) if c != "\u0301"); plain = {flat(f): f for f in G if len(G[f]) > 2}
OWN = {"haz", "di", "pon", "ven", "sal", "dale", "ponte", "hazte", "quédate", "agáchate", "agárrate", "súbete"}
for f, g in list(G.items()):
    m = re.match(r"(.+?)(selos?|selas?|me|te|lo|la|los|las|le|les)$", f)
    if len(g) > 2 and f not in OWN and m and flat(f) != f and flat(m[1]) in plain and plain[flat(m[1])] != f: g.append(plain[flat(m[1])])
NOT = {"duermen", "tomes", "duermas", "puedes", "puede", "abrió", "pasó", "es", "crece", "vive", "sales", "bajas", "entras", "llegas", "viene", "vienen", "dejan", "caen", "caíste", "estás", "estamos", "esté", "perdió", "soltó", "piden", "duele", "necesita", "llevas", "merece", "anochece", "cerramos", "dado", "dicen", "abres", "altos", "altas", "última", "creas", "despiertan", "despiertes", "desvían", "hunden", "llegue", "lograste", "marchita", "quiere", "ruge", "sale", "seas", "sé", "sople", "suben", "subiendo", "unen", "viaja", "comienza", "cruzando", "detiene", "llamo", "termina", "cuida", "hazle", "sirve", "empujes", "enreda", "resbala", "engaña", "despídete"}  # a story, no order
lead = sorted({next(((G[t] + [t])[3] if len(G[t]) > 3 else t for t in tok(l) if t in G and len(G[t]) > 2 and not G[t][0].startswith("to ") and t not in NOT), "") for l in lines} - {""})
M = {k for v in json.load(open(f"{R}/public/voice-clips/manifest.json", encoding="utf8"))["clips"].values() for k in v}
for f, g in G.items():  # only what one is told to do is an order
    if len(g) > 2 and f not in lead and len(g) < 4: del g[2]
print(len(lead), "orders; not recorded:", " ".join(x for x in lead if x not in M))
none = [f for f in F if f not in G]
print(len(F), "forms in", len(lines), "lines;", len(G), "explained; missing:", " ".join(none) or "none"); print("no such word:", " ".join(bad) or "none")
whole = {}
for l in open(f"{R}/scripts/link/lines.txt", encoding="utf8"):
    if l[0] == "#" or not l.strip(): continue
    ps = []
    for x in l.strip().split(" | "):
        es, r = x.split("="); en, _, b = r.partition("@"); w = by.get(b.strip()) if b else None
        if b and not w: print("lines.txt, no such word:", b)
        ps.append([es, en] + ([w["es"]] if w else []))
    t = " ".join(p[0] for p in ps); whole[t] = ps
    if t not in M: print("lines.txt, no recording:", t)
piece, shown = {}, {}  # shown: "al blanco = at the target @diana", the picture this piece gets
for l in open(f"{R}/scripts/link/pieces.txt", encoding="utf8"):
    if l[0] != "#":
        for x in l.split(";"):
            if "=" in x:
                a, b = x.split("=", 1); b, _, p = b.partition("@"); piece[a.strip()] = b.strip()
                if p: assert p.strip() in MORE or p.strip() in by, p; shown[a.strip()] = MORE.get(p.strip()) or by[p.strip()]["es"]
json.dump({"w": {f: G[f] for f in sorted(G)}, "lead": lead, "line": whole, "piece": piece, "shown": shown, "road": road}, open(f"{R}/src/quest/data/gloss.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
# WHAT IS MET BEFORE A ROAD: its first words, and the orders it gives most often (road-lines.json = what a player hears there, written down by scripts/inspect/paths.cjs with HEAR=)
L = json.load(open(f"{R}/scripts/link/road-lines.json", encoding="utf8")) if os.path.exists(f"{R}/scripts/link/road-lines.json") else {}
W = json.load(open(f"{R}/scripts/vocab/build5000/road-words.json", encoding="utf8")); out = {}
for k in range(1, 41):
    n = collections.Counter()
    for l in L.get(str(k), []):
        for t in tok(l):
            if t in G and len(G[t]) > 2:
                f = G[t][3] if len(G[t]) > 3 else t; w = G[f][1]
                if f in lead and f in M and w and (w.startswith("pic:") or by[w.lower()].get("emoji") or by[w.lower()].get("pic")): n[f] += 1
    out[k - 1] = {"orders": [w for w, _ in n.most_common(16)], "words": W.get(str(k), [])}
json.dump(out, open(f"{R}/src/quest/data/roads-teach.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("roads:", *(f"{k + 1}:{'/'.join(v['orders'][:5])}" for k, v in out.items()))
