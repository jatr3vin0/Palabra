#!/usr/bin/env python3
"""Re-score F5 lines that Whisper's transcript only disagreed with on NUMBER FORMATTING ("100" vs "cien", "15.000" vs "quince mil") or
punctuation, using the transcripts already recorded in results-*.jsonl (no GPU, no re-recording). A line is accepted only when the
transcript, once numbers are spelled out, matches the line at the same thresholds f5_clips.py uses. Then run f5_install.py as usual.

  python f5_rescore.py --out <dataset>/out        # rewrites the rows it rescues (ok=true, "rescored": true) in place
"""
import re, unicodedata, argparse, difflib, glob, json, os, re, unicodedata
ap = argparse.ArgumentParser(); ap.add_argument("--out", required=True); a = ap.parse_args()
_U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte".split()
_T = {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa"}
_H = {1: "ciento", 2: "doscientos", 3: "trescientos", 4: "cuatrocientos", 5: "quinientos", 6: "seiscientos", 7: "setecientos", 8: "ochocientos", 9: "novecientos"}
def words(n):
    if n <= 20: return _U[n]
    if n < 30: return "veinti" + _U[n - 20]
    if n < 100: return _T[n // 10] + ("" if n % 10 == 0 else " y " + _U[n % 10])
    if n == 100: return "cien"
    if n < 1000: return _H[n // 100] + ("" if n % 100 == 0 else " " + words(n % 100))
    th = n // 1000; head = "mil" if th == 1 else words(th) + " mil"
    return head + ("" if n % 1000 == 0 else " " + words(n % 1000))
def spell(s):
    s = re.sub(r"(?<=\d)[.\s](?=\d{3}\b)", "", s)          # 15.000 / 15 000
    return re.sub(r"\d+", lambda m: words(int(m.group(0))), s)
def norm(s):
    s = unicodedata.normalize("NFD", spell(s).lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9ñ ]", " ", s)).strip()
_LET = {"A": "a", "B": "be", "C": "ce"}
def speak(t):
    t = re.sub(r"\b([ABC])([0-9])\b", lambda m: _LET[m.group(1)] + " " + _U[int(m.group(2))], t)
    t = re.sub(r"(?<=\d)-(?=\d)", " ", t).replace("·", ".")
    return re.sub(r"\b[A-ZÁÉÍÓÚÑÜ]{2,}\b", lambda m: m.group(0).lower(), t)
def fold(s):
    s = norm(s).replace("ll", "y").replace("qu", "k").replace("h", "")
    s = re.sub(r"c(?=[ei])", "s", s).replace("z", "s").replace("c", "k").replace("v", "b").replace("w", "u")
    return re.sub(r"(.)\1+", r"\1", s)
def score(heard, text):
    heard = heard.replace(" | ", " ")
    heard = re.sub(r"\byo se\b", "jose", heard, flags=re.I); heard = re.sub(r"\bApoll[oó]n\b", "Apollyon", heard)   # sounds-alike: Whisper writes "José" as "yo sé", "Apollyon" as "Apollón"
    return max(difflib.SequenceMatcher(None, norm(heard), norm(speak(text))).ratio(), difflib.SequenceMatcher(None, fold(heard), fold(speak(text))).ratio())
n = 0
for rf in sorted(glob.glob(os.path.join(a.out, "results-*.jsonl"))):
    rows = [json.loads(l) for l in open(rf) if l.strip()]
    for r in rows:
        if r.get("ok") or not os.path.exists(os.path.join(a.out, r["file"])): continue
        t = r["text"]; need = 0.5 if len(norm(t)) <= 3 else 0.85 if len(norm(t)) <= 8 else 0.92
        sc = score(r["heard"], t)
        same = re.sub(r"[^a-z0-9ñ]", "", unicodedata.normalize("NFC", r["heard"]).lower()) == re.sub(r"[^a-z0-9ñ]", "", t.lower())   # the transcript IS the line (level codes like B1 stay as written)
        if (sc >= 0.99 or same) and len(norm(t)) > 3:      # only an exact transcript (modulo number format); short single words are never rescued
            r["ok"] = True; r["score"] = round(sc, 2); r["rescored"] = True; n += 1; print("rescued", repr(t[:60]), "|", r["heard"][:50], round(sc, 2))
    with open(rf, "w") as fh:
        for r in rows: fh.write(json.dumps(r, ensure_ascii=False) + "\n")
print(f"rescued {n} lines")
