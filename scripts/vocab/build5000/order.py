#!/usr/bin/env python3
"""THE ORDER IN WHICH THE 5,000 WORDS ARE TAUGHT (owner, 26 Dec 2026: "very thorough on how to introduce at least the first 500 words").
1. commands.txt: the words that play the game become real words of the list (they take the place of the rarest words of the last band that have no picture).
2. first500.txt: stops 1 to 20 by hand: first what plays the game, then the words the road that leaves the stop shows (Acciones-976.csv of the roads, copied to road-words.json).
3. Stops 21 to 40: the words of their own road. 4. All other words by ease (how often used, has a picture, a thing before an idea, looks like English, short), few at first, more and more later.
A word keeps its band (exams). Run after assemble / select_sentences / mexico.py; running it twice changes nothing. Then: build_atlas.py, lookalikes.py.   ROADS=<checkout of path-doors> python3 order.py"""
import csv, json, math, os, re, unicodedata, difflib
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/../../../src/quest/data/"; L = lambda f: json.load(open(f, encoding="utf8"))
V, S5, SB, OV = L(D + "vocab5000.json"), L(D + "sentences5000.json"), L(D + "sentences-best.json"), L(H + "/pic_overrides.json"); AT = L(D + "pictos-atlas.json")
bare = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn"); slug = lambda s: re.sub(r"[^a-z0-9]+", "_", bare(s)).strip("_")
rows = lambda f: [l.rstrip("\n").split("|") for l in open(f"{H}/{f}", encoding="utf8") if l.strip() and l[0] != "#"]
if os.environ.get("ROADS"):  # what each road shows, in its order
    R = {}
    for r in csv.DictReader(open(os.environ["ROADS"] + "/road-game/camino/Acciones-976.csv", encoding="utf-8-sig")):
        w = {"fútbol": "futbol"}.get(r["Objetivo"].strip(), r["Objetivo"].strip()); l = R.setdefault(r["Juego"], []); w in l or l.append(w)
    json.dump(R, open(f"{H}/road-words.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
ROAD = {int(k): v for k, v in L(f"{H}/road-words.json").items()}; road = {w.lower() for v in ROAD.values() for w in v}
by = {w["es"].lower(): w for w in V}; ids = {w["id"] for w in V}; n = 0
# 1. the commands
used = {str(x).lower() for e in L(D + "exams.json").values() for i in e["items"] for x in [i.get("es"), *(i.get("options") or [])]} | road
KEEP = {"madrastra", "padrastro", "encantado", "pésame", "encantada"}
gone = sorted((w for w in V if w["es"] not in KEEP and w["band"] == "B2" and w["id"] not in AT and not w.get("emoji") and w["id"] not in OV and w["es"].lower() not in used and w.get("src") not in ("mexico", "commands")), key=lambda w: -w.get("rank", 9e9))
for es, en, pic, x, xe in rows("commands.txt"):
    w = by.get(es.lower())
    if not w:
        w = gone.pop(0); by.pop(w["es"].lower()); S5.pop(w["id"], None); SB.pop(w["id"], None); ids.discard(w["id"]); i, j = slug(es), 2
        while i in ids: i = f"{slug(es)}_{j}"; j += 1
        print("in:", es, "· out:", w["es"]); ids.add(i); w.clear(); w.update(id=i, es=es, en=en, topic="verbo", src="commands", rank=200, station=1, band="A1", lvl=0); by[es.lower()] = w; n += 1
    w.update(en=en, pic=True); w.pop("emoji", None); S5[w["id"]] = [{"es": x, "en": xe}]; SB[w["id"]] = {"es": x, "en": xe}
    p = "own_" + w["id"] if pic.startswith("own:") else OV.get(by.get(pic, {}).get("id"), "own_" + slug(pic))
    OV[w["id"]] = p
    if not os.path.exists(f"{H}/../../../data-src/pictos-raw/{p}.webp"): print("PICTURE MISSING:", es, p)  # cut_sheet.py --install puts it there
# 2. what every beginner needs, in its own order; what the list does not know is told
base, unknown = [], []
for l in open(f"{H}/basics.txt", encoding="utf8"):
    if l[0] != "#" and l.strip():
        for es in [x.strip() for x in l.split(",")]:
            w = by.get(es.lower()) or next((by[a + es.lower()] for a in ("el ", "la ", "los ", "las ") if a + es.lower() in by), None)
            if not w: unknown.append(es)
            elif w not in base: base.append(w)
# 3. the rest by ease
PIC = {w["id"] for w in V if w["id"] in OV or w["id"] in AT or w.get("emoji")}
SOFT = ("dad", "ción", "sión", "miento", "ismo", "ncia", "nza", "ura", "itud", "mente")
def ease(w):
    es, en = bare(re.sub(r"^(el|la|los|las) ", "", w["es"])), bare(re.sub(r"^to |\(.*?\)|[,;/].*$", "", w["en"])).strip()
    like = difflib.SequenceMatcher(None, es, en).ratio()
    return (math.log10(max(30, w.get("rank") or 9999)) + .22 * w.get("lvl", 3) + (0 if w["id"] in PIC else .75) + (.35 if es.endswith(SOFT) and w["id"] not in PIC else 0)
            - (.35 if like > .72 else 0) + .02 * max(0, len(es) - 5))
# 4. stop by stop: by hand, then its road, then the basics, then the easiest of the rest. A word the player needs early does not wait for its road.
hands = {int(s): l for s, l in rows("first500.txt")}; teach = [s for s in range(7, 42) if s not in (17, 39)]; stop, seen, hand = {}, set(), {}
def put(s, w):
    if w["id"] not in seen: seen.add(w["id"]); stop.setdefault(s, []).append(w); return True
def by_hand(s):
    for es in [x.strip() for x in hands.get(s, "{road}, {road:39}" if s == 38 else "{road}" if s < 41 else "").split(",") if x.strip()]:
        m = re.fullmatch(r"\{road:?(\d*)\}", es)
        for e in ROAD[int(m[1] or s)] if m else [es]: put(s, by[e.lower()])
    hand[s] = len(stop.get(s, []))
for s in range(1, 7): by_hand(s)
easy = sorted((w for w in V if w["id"] not in seen), key=ease); k = (5000 - len(seen) - 30 * len(teach)) / sum(s - 6 for s in teach); due = len(seen) + 0.0
later = {e.lower(): s for s, v in ROAD.items() for e in v}  # an easy word that a later road shows waits for its road
for s in teach:
    by_hand(s); due += 30 + k * (s - 6)
    for w in [*base, *(w for w in easy if later.get(w["es"].lower(), 0) <= s), *easy]:
        if len(seen) >= round(due): break
        put(s, w)
print(len(base), "basic words by hand; not in the list:", ", ".join(unknown))
out = []
for s in range(1, 42):
    for w in stop.get(s, []): w["station"] = s; out.append(w)
assert len(out) == 5000 == len({w["id"] for w in out}) == len({w["es"].lower() for w in out}), len(out)
for f, d in ((D + "vocab5000.json", out), (D + "sentences5000.json", S5), (D + "sentences-best.json", SB)): json.dump(d, open(f, "w", encoding="utf8"), ensure_ascii=False, **({"separators": (",", ":")} if "best" in f else {}))
json.dump(OV, open(H + "/pic_overrides.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
# the lists to read
def md(f, title, stops):
    o = [f"# {title}", "", "Made by scripts/vocab/build5000/order.py. **Bold** = has a picture.", ""]; t = 0
    for s in stops:
        ws = stop.get(s, []); t += len(ws); o += [f"## Stop {s} · {len(ws)} words · {t} in all", "", ", ".join(("**%s**" if w["id"] in PIC else "%s") % w["es"] + f" ({w['en']})" for w in ws) or "Rest and review: no new words.", ""]
    open(f"{H}/../../../docs/{f}", "w", encoding="utf8").write("\n".join(o))
md("STATION-WORDS.md", "The words of every stop, in teaching order", range(1, 42)); md("FIRST-500.md", "The first 500 words, chosen by hand: what plays the game first, then what the roads show", range(1, 21))
print(n, "commands in;", {s: (hand.get(s, 0), len(v)) for s, v in sorted(stop.items())})
