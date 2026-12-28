#!/usr/bin/env python3
"""Is the right syllable the strong one?  "CA-e", "o-ES-te" (owner, 27 Dec: "oeste and cae sound a little off"). Whisper and sounds.py hear which sounds are there, not which one is strong.
  python3 scripts/voice-f5/stress.py measure <features.jsonl> [--part 0/2]   listens to every one-word clip of the narrator (el/la before it is fine) and writes down length, loudness and pitch of each syllable
  python3 scripts/voice-f5/stress.py judge <features.jsonl> [--out list.json] learns from the clips themselves how this narrator marks the strong syllable, then names the words where another syllable is stronger
Spelling decides which syllable must be strong: the written accent; without one, the last but one after a vowel, n or s, else the last."""
import json, os, re, sys, hashlib
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); ROOT = os.path.join(H, "../.."); CL = f"{ROOT}/public/voice-clips"
from sounds import expect, SAME
STRONG, WEAK = "aeoáéóíú", "iuü"
def syllables(word):
    """number of the syllable of every vowel letter that expect() lists for the word, and the strong syllable"""
    E, _ = expect(word); vs = [k for k, e in enumerate(E) if e[0] in "aeiou" and e[1] != "w"]; syl = []; n = -1; prev = None
    for k in vs:
        c = E[k][1]; c = "i" if c == "y" else c
        glide = prev is not None and k == prev + 1 and (c in WEAK or E[prev][1] in WEAK) and not (c in "íú" or E[prev][1] in "íú")
        if prev is not None and k == prev + 1 and "h" in word and re.search("[aeiouáéíóúü]h[aeiouáéíóúü]", word): glide = False if re.search(E[prev][1] + "h" + c, word) and not (c in WEAK or E[prev][1] in WEAK) else glide
        if not glide: n += 1
        syl.append(n); prev = k
    total = n + 1; acc = [s for s, k in zip(syl, vs) if E[k][1] in "áéíóú"]
    if acc: st = acc[0]
    elif total == 1: st = 0
    else: st = total - 2 if re.search("[aeiouns]$", word) and not word.endswith("y") else total - 1
    if len(word) > 7 and word.endswith("mente") and not acc: st = total - 2
    return E, vs, syl, total, st
def align(P, groups):
    """frames of every sound, in order (CTC, best path)"""
    T, N = P.shape[0], len(groups); pad = np.log(P[:, 0] + 1e-9) if False else np.log(P[:, PAD] + 1e-9); em = np.stack([np.log(P[:, g].sum(1) + 1e-6) for g in groups], 1); S = 2 * N + 1; D = np.full((T, S), -1e18); B = np.zeros((T, S), int)
    e = lambda t: np.array([pad[t] if s % 2 == 0 else em[t, s // 2] for s in range(S)]); D[0, :2] = e(0)[:2]
    for t in range(1, T):
        x = e(t)
        for s in range(S):
            c = [(D[t-1, s], s)] + ([(D[t-1, s-1], s-1)] if s else []) + ([(D[t-1, s-2], s-2)] if s % 2 and s > 1 else [])
            b = max(c); D[t, s] = b[0] + x[s]; B[t, s] = b[1]
    s = S - 1 if D[-1, -1] > D[-1, -2] else S - 2; score = D[-1, s] / T; at = [[] for _ in range(N)]
    for t in range(T - 1, -1, -1):
        if s % 2: at[s // 2].append(t)
        s = B[t, s]
    return [(float(np.mean(a)) if a else None) for a in at], float(score)
def pitch(x, sr, hop):
    """rough pitch (Hz) every hop, 0 where there is no voice"""
    w = int(.04 * sr); lo, hi = int(sr / 330), int(sr / 65); out = []
    for i in range(0, len(x) - w, hop):
        f = x[i:i+w] * np.hanning(w); s = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * w)) ** 2); r = s[lo:hi] / (s[0] + 1e-9); k = int(r.argmax()); out.append(sr / (k + lo) if r[k] > .35 else 0)
    return np.array(out)
def features(path, text):
    import soundfile as sf
    m = re.fullmatch(r"(?:(?:el|la|los|las|un|una) )?([a-záéíóúüñ]+)", re.sub(r"[¡!¿?.,…]", "", text.lower()).strip()); word = m.group(1); E, vs, syl, total, st = syllables(word)
    if total < 2: return None
    allE, _ = expect(re.sub(r"[¡!¿?.,…]", "", text.lower())); off = len(allE) - len(E); EAR.hear(path); P = EAR.P.numpy(); at, score = align(P, [G[e[0]] for e in allE]); x, sr = sf.read(path); x = x.mean(1) if x.ndim > 1 else x
    hop = int(.01 * sr); e = np.array([np.sqrt((x[i:i+2*hop] ** 2).mean() + 1e-10) for i in range(0, len(x) - 2 * hop, hop)]); db = 20 * np.log10(e); top = db.max(); f0 = pitch(x, sr, hop); sec = [None if a is None else a * .02 + .0125 for a in at]
    end = np.where(db > top - 28)[0].max() * .01 + .02; rows = [[] for _ in range(total)]
    for k, s in zip(vs, syl): rows[s].append(k + off)
    out = []
    for ks in rows:
        t = [sec[k] for k in ks if sec[k] is not None]
        if not t: return None
        a, b = min(ks), max(ks); left = next((sec[k] for k in range(a - 1, -1, -1) if sec[k] is not None), None); right = next((sec[k] for k in range(b + 1, len(sec)) if sec[k] is not None), None)
        l = max(0, (left + min(t)) / 2 if left is not None else min(t) - .06); r = min(end, (max(t) + right) / 2 if right is not None else end); r = max(r, l + .03); i, j = int(l * 100), max(int(l * 100) + 2, int(r * 100)); seg = db[i:j]; p = f0[i:j]; p = p[p > 0]
        if not len(seg): return None
        out.append([round(r - l, 3), round(float(seg.max() - top), 2), round(float(np.sqrt((10 ** (seg / 10)).mean()) and 10 * np.log10((10 ** (seg / 10)).mean()) - top), 2), round(float(np.median(p)), 1) if len(p) else 0, round(float(p.max()), 1) if len(p) else 0])
    return {"text": text, "word": word, "n": total, "st": st, "score": round(score, 2), "syl": out}
def table(r):
    """what the judge sees of one clip: length, loudness and pitch of every syllable, against the rest of the word"""
    A = np.array(r["syl"], float); n = len(A); f = np.where(A[:, 3] > 0, A[:, 3], np.nan); g = np.where(A[:, 4] > 0, A[:, 4], np.nan); base = np.nanmedian(f) if np.isfinite(f).any() else 100
    d = np.log(A[:, 0]); q = np.nan_to_num(12 * np.log2(f / base), nan=-3); m = np.nan_to_num(12 * np.log2(g / base), nan=-3); last = np.eye(n)[-1]; first = np.eye(n)[0]
    X = [d - d.mean(), A[:, 1] - A[:, 1].mean(), A[:, 2] - A[:, 2].mean(), np.clip(q, -9, 9), np.clip(m, -9, 9)]; dn = np.append(X[4][:-1] - X[4][1:], 0); X.append(np.clip(dn, -9, 9)); X.append(np.clip(np.append(0, X[1][1:] - X[1][:-1]), -20, 20))
    X = np.stack(X, 1); return np.concatenate([X, X * last[:, None], X * first[:, None], last[:, None], first[:, None]], 1)
def pack(rows, mu=None, sd=None):
    import torch
    fs = [table(r) for r in rows]; M = np.concatenate(fs); mu, sd = (M.mean(0), M.std(0) + 1e-6) if mu is None else (mu, sd); W = max(len(f) for f in fs); X = torch.zeros(len(rows), W, M.shape[1]); K = torch.zeros(len(rows), W, dtype=torch.bool)
    for i, f in enumerate(fs): X[i, :len(f)] = torch.tensor((f - mu) / sd); K[i, :len(f)] = True
    return X, K, mu, sd
def teach(X, K, y, seed):
    import torch
    torch.manual_seed(seed); net = torch.nn.Sequential(torch.nn.Linear(X.shape[2], 24), torch.nn.Tanh(), torch.nn.Linear(24, 1)); opt = torch.optim.Adam(net.parameters(), .03, weight_decay=1e-4)
    for _ in range(150):
        loss = torch.nn.functional.cross_entropy(net(X).squeeze(-1).masked_fill(~K, -1e9), y); opt.zero_grad(); loss.backward(); opt.step()
    return net
def judge(rows):
    """chance (0..1) that the syllable asked for is the strong one, by clips the judge was not taught with (10 parts)"""
    import torch; torch.set_num_threads(1)
    X, K, _, _ = pack(rows); y = torch.tensor([r["st"] for r in rows]); part = torch.tensor([int(hashlib.md5(r["word"].encode()).hexdigest(), 16) % 10 for r in rows]); out = torch.zeros(X.shape[:2])
    for p in range(10):
        net = teach(X[part != p], K[part != p], y[part != p], p)
        with torch.no_grad(): out[part == p] = net(X[part == p]).squeeze(-1).masked_fill(~K[part == p], -1e9).softmax(-1)
    return out.numpy()
LOAN = {"whisky", "curry", "ferry", "camping", "rugby", "snorkel", "récord",   # said the way they are said everywhere, not by the rules of the spelling
        # measured by hand, 28 Dec 2026: rrí is the loudest (0 dB, the end -9) and the highest (144 Hz, the end 88), like "película"; the judge knows no other word in -ículum and calls it weaker the stronger it is made
        "currículum"}
class Judge:
    """for the recorder: strong(clip, text) = chance that the right syllable is the strong one, None where there is nothing to say (a word of one syllable, a sentence)"""
    def __init__(s, measured, ear):
        import torch
        ready(ear); rows = [json.loads(l) for l in open(measured)]; X, K, s.mu, s.sd = pack(rows); y = torch.tensor([r["st"] for r in rows]); s.nets = [teach(X, K, y, i) for i in range(5)]
    def strong(s, path, text):
        import torch
        w = re.sub(r"[¡!¿?.,…]", "", text.lower()).strip()
        if not ONE.fullmatch(w) or w in LOAN: return None
        try: r = features(path, text)
        except Exception: return None
        if not r: return None
        X, K, _, _ = pack([r], s.mu, s.sd)
        with torch.no_grad(): return float(np.mean([n(X).squeeze(-1).masked_fill(~K, -1e9).softmax(-1)[0, r["st"]] for n in s.nets]))
ONE = re.compile(r"(?:(?:el|la|los|las|un|una) )?[a-záéíóúüñ]+")
def marked(text):
    """the same word with an accent written on its strong vowel ("tapa" -> "tápa"): for the voice only, it then leans on it"""
    m = re.fullmatch(r"((?:(?:el|la|los|las|un|una) )?)([a-zñü]+)([.!]?)", text.replace("¡", ""), re.I)
    if not m: return text
    w = m.group(2); E, vs, syl, total, st = syllables(w.lower())
    at = [i for i, c in enumerate(w.lower()) if c in "aeiouü" and not (c == "u" and (w[i-1:i].lower() == "q" or w[i-1:i].lower() == "g" and w[i+1:i+2].lower() in ("e", "i")))]
    if total < 2 or len(at) != len(vs): return text
    mine = [i for i, s in zip(at, syl) if s == st]; k = next((i for i in mine if w[i].lower() in "aeo"), mine[-1])
    return m.group(1) + w[:k] + dict(zip("aeiouAEIOU", "áéíóúÁÉÍÓÚ")).get(w[k], w[k]) + w[k+1:] + m.group(3)
def ready(ear):
    global EAR, PAD, G
    EAR = ear; PAD = EAR.pad; G = {k: [i for i, n in EAR.names.items() if n and n[0] in s] for k, s in SAME.items()}; G["tʃ"] = [i for i, n in EAR.names.items() if n.startswith(("tʃ", "tɕ", "ʃ", "dʒ"))]
    for c in set(e[0] for w in ("bcdfghjklmnpqrstvwxyzñ",) for e in expect(w)[0]): G.setdefault(c, [i for i, n in EAR.names.items() if n and n[0] == c])
if __name__ == "__main__":
    what, f = sys.argv[1], sys.argv[2]; opt = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
    if what == "measure":
        import torch; torch.set_num_threads(int(opt("--threads", "1"))); from sounds import Ear
        ready(Ear())
        man = json.load(open(opt("--manifest", f"{CL}/manifest.json")))["clips"]["narrator"]; base = opt("--base", CL); a, b = map(int, opt("--part", "0/1").split("/")); have = {json.loads(l)["file"] for l in open(f)} if os.path.exists(f) else set()
        T = [t for t in man if re.fullmatch(r"(?:(?:el|la|los|las|un|una) )?[a-záéíóúüñ]+", re.sub(r"[¡!¿?.,…]", "", t.lower()).strip())]; T = [t for i, t in enumerate(sorted(T)) if i % b == a and man[t] not in have]; print(len(T), "clips", flush=True); bad = 0
        with open(f, "a") as o:
            for t in T:
                try: r = features(f"{base}/{man[t]}", t)
                except Exception as x: bad += 1; print("??", t, repr(x)[:90], flush=True) if bad < 9 else None; continue
                if r: r["file"] = man[t]; o.write(json.dumps(r, ensure_ascii=False) + "\n"); o.flush()
        print("done, not measured:", bad)
    else:
        R = [json.loads(l) for l in open(f)]; Q = judge(R); y = [r["st"] for r in R]; p = np.array([Q[i, s] for i, s in enumerate(y)]); hit = np.array([Q[i, :r["n"]].argmax() == r["st"] for i, r in enumerate(R)]); print(len(R), "clips,", f"{100 * hit.mean():.1f}% strongest where the spelling asks;", (p < .15).sum(), "doubtful (<.15),", (p < .05).sum(), "very (<.05)")
        L = sorted(({"text": r["text"], "p": round(float(q), 3), "asked": r["st"] + 1, "strong": int(Q[i, :r["n"]].argmax()) + 1, "n": r["n"], "score": r["score"]} for i, (r, q) in enumerate(zip(R, p))), key=lambda z: z["p"])
        if opt("--out", ""): json.dump(L, open(opt("--out", ""), "w"), ensure_ascii=False, indent=0)
        print("\n".join(f'{z["p"]:.3f} {z["text"]}: asked {z["asked"]}/{z["n"]}, strong {z["strong"]}' for z in L[:int(opt("--show", "40"))]))
