#!/usr/bin/env python3
"""Step 4: put the 5,000 words in TEACHING ORDER and assign them to the 41 stations (docs/STATION-WORDS.md, data/vocab5000.json).
Level first (A0/A1 → … → C2), inside a level: picturable and everyday words first, then by frequency. Stations of a band get a slice of that band;
each station prefers words of its theme (soft: up to 60% of its words) but never jumps a level. The two rest-and-review stations get no new words."""
import json, re, collections, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../../.."))
V = json.load(open(f"{ROOT}/src/quest/data/vocab5000.json")); ST = json.load(open(f"{ROOT}/src/quest/data/stations.json"))["stations"]
CAND = {c["es"]: c for c in json.load(open(os.environ.get("CAND", f"{ROOT}/scripts/vocab/candidates_big.json")))} if os.path.exists(f"{ROOT}/scripts/vocab/candidates_big.json") else {}
APPL = json.load(open(os.environ.get("APPWORDS", "/tmp/app_words.json")))  # `bun scripts/dump-words.ts`: the words the app shipped before, in their curriculum order
APP = {w["es"].lower(): w for w in APPL}; APPIDX = {w["es"].lower(): i for i, w in enumerate(APPL)}
CUR = json.load(open(f"{ROOT}/src/quest/data/curriculum.json")); UNITS = {u["id"]: u["cefr"] for u in CUR["units"]}
ROAD = {w["es"].lower(): w for w in json.load(open(f"{ROOT}/docs/road-game-pack/words-1000.json"))}
LV = {"A0": 0, "A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 5}
CATMAP = {"casa": "home", "comida": "food", "colores": "qual", "animales": "ani", "naturaleza": "nat", "lugares": "place", "cuerpo": "body", "familia": "fam", "ropa": "cloth", "números": "num", "numeros": "num", "tiempo": "time"}
EVERYDAY = {"fam", "body", "food", "home", "nat", "ani", "place", "trav", "cloth", "time", "num", "feel", "health", "sport", "money", "work", "sch"}
THEME = {  # station id -> preferred topics (from its place in Pilgrim's Progress)
 "ciudad": "home place fam", "campo-evangelista": "nat ani", "pantano": "nat ani", "aldea-moralidad": "fam home work", "monte-sinai": "nat sport",
 "puerta": "home place", "interprete": "home sch art", "sala-polvo": "home", "cuarto-pasion": "feel money", "fuego-muro": "home nat", "bano-jardin": "body health nat",
 "hombre-rastrillo": "money work", "muro-salvacion": "trav place", "cruz": "faith", "tres-durmientes": "body feel health", "colina": "nat sport", "cenador-colina": "",
 "paso-maul": "faith sport", "leones": "ani", "palacio": "art fam faith", "humillacion": "faith", "sombra-muerte": "faith feel", "cueva-valle": "nat",
 "posada-gayo": "food home", "feria": "money cloth food", "tribunal-feria": "law abs", "casa-mnason": "fam home", "mina-demas": "money nat work", "pilar-sal": "faith time",
 "rio-dios": "nat food health", "prado-atajo": "nat trav", "castillo-desesperacion": "faith feel law", "montes": "nat ani faith", "precipicio-error": "sch abs", "tumbas-cautela": "faith",
 "encrucijada-adulador": "abs sch", "tierra-encantada": "nat time", "cenador-perezoso": "feel health", "beulah": "", "rio-muerte": "faith", "celeste": "faith"}
def topic(w):
    t = w.get("topic") or ""
    return CATMAP.get(t, t) if t else ""
rows = []
for w in V:
    es = w["es"].lower(); c = CAND.get(w["es"], {}); rank = c.get("rank", 99999)
    if es in APP and APP[es].get("u"): lvl = LV.get(UNITS.get(APP[es]["u"], "A1"), 1) if APP[es]["u"] in UNITS else 0
    elif es in ROAD: lvl = LV[ROAD[es]["band"]]
    else: lvl = 1 if rank <= 700 else 2 if rank <= 1500 else 3 if rank <= 3000 else 4
    pic = bool(w.get("emoji") or c.get("picture"))
    t = topic(w) or (APP[es].get("cat") if es in APP else "")
    t = CATMAP.get(t, t) if t else ""
    rows.append({**w, "lvl": lvl, "rank": rank, "pic": pic, "t": t})
def okey(r):  # inside a level: the designed curriculum order first, then road-pack words (their own order), then new words (picture, everyday, frequency)
    e = r["es"].lower()
    if e in APPIDX: return (r["lvl"], 0, APPIDX[e], 0)
    if e in ROAD: return (r["lvl"], 1, ROAD[e]["rank"], 0)
    return (r["lvl"], 2, (0 if r["pic"] else 1) * 100000 + (0 if r["t"] in EVERYDAY else 1) * 50000, r["rank"])
rows.sort(key=okey)
teach = [s for s in ST if s["game"] != "rest-review"]; N = len(rows); per = N // len(teach); extra = N - per * len(teach)
quota = {s["route"]: per + (1 if i < extra else 0) for i, s in enumerate(teach)}
bands = collections.OrderedDict()
for s in teach: bands.setdefault(s["band"], []).append(s)
pos = 0; assign = {}
for b, sts in bands.items():
    need = sum(quota[s["route"]] for s in sts); pool = rows[pos: pos + need]; pos += need
    for s in sts:
        q = quota[s["route"]]; th = set(THEME.get(s["id"], "").split()); win = pool[: q * 3]
        themed = [r for r in win if r["t"] in th][: int(q * 0.6)]; chosen = list(themed)
        for r in pool:
            if len(chosen) >= q: break
            if r not in chosen: chosen.append(r)
        ids = {id(r) for r in chosen}; pool = [r for r in pool if id(r) not in ids]
        assign[s["route"]] = chosen
order = []
for s in ST:
    for r in assign.get(s["route"], []): r["station"] = s["route"]; r["band"] = s["band"]; order.append(r)
assert len(order) == N and len({r["id"] for r in order}) == N
out = [{k: v for k, v in r.items() if k not in ("lvl", "pic", "t")} | {"lvl": r["lvl"], "pic": r["pic"]} for r in order]
json.dump(out, open(f"{ROOT}/src/quest/data/vocab5000.json", "w"), ensure_ascii=False, indent=0)
md = ["# Station word table (5,000 words, teaching order)", "", "Generated by `scripts/vocab/build5000/assign_stations.py`. Words are met in this order; each station teaches its slice (new words) and reviews everything earlier.",
      "Rest-and-review stations (17, 39) teach no new words. Level inside a band: picturable + everyday first, then by frequency; themed words are preferred (soft).", "",
      "| # | Station | Band | Kit | New words | With picture | Draft meaning | Theme | First words |", "|---|---|---|---|---|---|---|---|---|"]
for s in ST:
    a = assign.get(s["route"], []); n = len(a)
    md.append(f"| {s['route']} | {s['en']} | {s['band']} | {s['game']} | {n} | {sum(1 for r in a if r['pic'])} | {sum(1 for r in a if r.get('draft'))} | {THEME.get(s['id'],'') or '—'} | {', '.join(r['es'] for r in a[:10])} |")
md += ["", f"Total {N} words · {sum(1 for r in order if r['pic'])} picturable · {sum(1 for r in order if r.get('draft'))} drafts needing review."]
open(f"{ROOT}/docs/STATION-WORDS.md", "w").write("\n".join(md) + "\n")
print(N, per, extra, collections.Counter(r["band"] for r in order))
