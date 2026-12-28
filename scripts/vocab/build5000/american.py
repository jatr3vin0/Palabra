#!/usr/bin/env python3
"""American spelling in every English text of the game (owner lives in the USA): color, neighbor, pants. Run after new words or sentences.
python3 scripts/vocab/build5000/american.py [--check]"""
import json, re, sys, pathlib
R = pathlib.Path(__file__).resolve().parents[3]; CHECK = "--check" in sys.argv
B = {"colour": "color", "neighbour": "neighbor", "favour": "favor", "honour": "honor", "labour": "labor", "flavour": "flavor", "humour": "humor", "rumour": "rumor", "harbour": "harbor", "behaviour": "behavior", "armour": "armor", "savour": "savor", "odour": "odor", "vapour": "vapor", "endeavour": "endeavor", "splendour": "splendor", "theatre": "theater", "centre": "center", "metre": "meter", "litre": "liter", "fibre": "fiber", "grey": "gray", "jewellery": "jewelry", "programme": "program", "pyjamas": "pajamas", "aeroplane": "airplane", "trousers": "pants", "mum": "mom", "travell(?=ed|er|ing)": "travel", "cancell(?=ed|ing)": "cancel", "marvell(?=ous)": "marvel", "moustache": "mustache", "plough": "plow", "tyre": "tire", "kerb": "curb", "storey": "story", "defence": "defense", "offence": "offense", "licence": "license", "practise": "practice", "ageing": "aging", "sceptic": "skeptic", "mould": "mold", "smoulder": "smolder", "skilful": "skillful", "fulfil(?!l)": "fulfill", "enrol(?!l)": "enroll", "whilst": "while", "autumn": "fall", "lorry": "truck", "rubbish": "trash", "learnt": "learned", "spelt": "spelled", "burnt": "burned", "dreamt": "dreamed",
     "(organ|real|recogn|apolog|critic|civil|memor|symbol|emphas|summar|util|colon|special|modern|author|minim|maxim|baptism|evangel)is(?=e\\b|ed\\b|es\\b|ing\\b|ation)": "\\1iz"}
KEEP = {"autumn", "burnt", "spelt"}  # right in America as well
PAIRS = [(re.compile(r"\b" + k if k[0] == "(" else (r"\b" + k if "(?" in k else r"\b" + k + r"(?=\b|s\b|ed\b|ing\b|ful\b|less\b|ite\b|able\b|hood\b|ly\b)"), re.I), v) for k, v in B.items() if k not in KEEP]
n = []
def fix(s):
    o = s
    for r, v in PAIRS:
        s = r.sub(lambda m, v=v: (lambda x: x[0].upper() + x[1:] if m.group(0)[0].isupper() else x)(m.expand(v)), s)
    s = re.sub(r"\b(\w+), \1\b", r"\1", s) if s != o else s  # "pants, pants"
    s = s.replace("check, cheque", "check")
    if s != o: n.append((o, s))
    return s
D = R / "src/quest/data"
def walk(x, key=""):
    if isinstance(x, dict): return {k: walk(v, k) for k, v in x.items()}
    if isinstance(x, list): return [walk(v, key) for v in x]
    return fix(x) if isinstance(x, str) and key == "en" else x
for f in ("vocab5000", "sentences5000", "sentences-best", "curriculum", "exams", "exams-bands"):
    p = D / f"{f}.json"; t = p.read_text(); j = json.loads(t); out = walk(j)
    if out != j and not CHECK: p.write_text(json.dumps(out, ensure_ascii=False, separators=(", ", ": ") if '": ' in t[:300] else (",", ":")))
p = D / "gloss.json"; t = p.read_text(); j = json.loads(t); before = json.dumps(j)
for sec in j.values():
    if isinstance(sec, dict):
        for k, v in sec.items():
            if isinstance(v, list) and v and isinstance(v[0], str): v[0] = fix(v[0])
            elif isinstance(v, str): sec[k] = fix(v)
if json.dumps(j) != before and not CHECK: p.write_text(json.dumps(j, ensure_ascii=False, separators=(",", ":")))
for p in [*(R / "src/quest").glob("*.ts"), *(R / "src/quest").glob("*.tsx"), *(R / "scripts/link").glob("*.tsv")]:
    t = p.read_text(); o = t
    if p.suffix == ".tsv": t = "\n".join("\t".join([c if i == 0 else fix(c) for i, c in enumerate(l.split("\t"))]) for l in t.split("\n"))
    else: t = re.sub(r'(\ben: ")([^"]*)(")', lambda m: m[1] + fix(m[2]) + m[3], t); t = re.sub(r'(\["[^"]+", ")([^"]*)(")', lambda m: m[1] + fix(m[2]) + m[3], t) if p.name in ("villageData.ts", "words.ts") else t
    if t != o and not CHECK: p.write_text(t)
u = sorted(set(n))
print(len(n), "places,", len(u), "different"); [print("  ", a[:90], "→", b[:90]) for a, b in u[:400]]
if CHECK and n: sys.exit(1)
