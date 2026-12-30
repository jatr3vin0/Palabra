"""Does a clip SOUND right? Whisper checks the words, but it writes "gira" even when the voice says "jira" with an English j (owner, 24 Dec).
Here the sounds themselves are heard (a phoneme model), laid next to the sounds Spanish spelling asks for, and every wrong consonant is named.
  faults(text, heard) -> [(letter, word, what was heard)]
Only mistakes a listener notices: an English j for j/ge/gi, a Spaniard's th for c/z/s, an l for ll, a spoken h, a "yu" for a word that begins with u."""
import re
V = "aeiouáéíóúü"
BAD_X = {"dʒ", "ʒ", "tʃ", "ʃ", "dʑ", "ʑ", "tɕ", "ɕ", "dz", "ʤ", "ʝ", "ɟ", "ts", "z", "dʒː", "tʃː"}
OK_X = {"x", "h", "χ", "ç", "ɣ", "ʁ", "ɦ", "ħ", "ɡ", "k", "f"}
def expect(text):
    """[(sound class, letter, word index)] by Spanish spelling rules"""
    out = []; words = re.findall(r"[a-záéíóúüñ]+", text.lower())
    for wi, w in enumerate(words):
        i = 0
        while i < len(w):
            c, n = w[i], w[i + 1] if i + 1 < len(w) else ""
            if c in "aá": out.append(("a", c, wi))
            elif c in "eé": out.append(("e", c, wi))
            elif c in "ií": out.append(("i", c, wi))
            elif c in "oó": out.append(("o", c, wi))
            elif c in "uúü": out.append(("u", c, wi))
            elif c == "c" and n == "h": out.append(("tʃ", "ch", wi)); i += 1
            elif c == "c" and n and n in "eiéí": out.append(("s", c, wi))
            elif c == "c": out.append(("k", c, wi))
            elif c == "q": out.append(("k", "q", wi)); i += 1
            elif c == "g" and n and n in "eiéí": out.append(("x", "g", wi))
            elif c == "g" and n == "u" and i + 2 < len(w) and w[i + 2] in "eiéí": out.append(("g", "gu", wi)); i += 1
            elif c == "g": out.append(("g", c, wi))
            elif c == "j": out.append(("x", c, wi))
            elif c == "l" and n == "l": out.append(("y", "ll", wi)); i += 1
            elif c == "y": out.append(("y" if n and n in V else "i", c, wi))
            elif c == "h":
                if n == "i" and i + 2 < len(w) and w[i + 2] in "eé": out.append(("y", "hi", wi)); i += 1
            elif c == "r": out.append(("r", c, wi)); i += n == "r"
            elif c == "x": out.append(("k", c, wi)); out.append(("s", c, wi))
            elif c in "zs": out.append(("s", c, wi))
            elif c in "bv": out.append(("b", c, wi))
            elif c == "ñ": out.append(("ɲ", c, wi))
            elif c == "w": out.append(("u", c, wi))
            else: out.append((c, c, wi))
            i += 1
    return out, words
SAME = {"a": "aɐɑæʌə", "e": "eɛəɪi", "i": "iɪje", "o": "oɔʊu", "u": "uʊwoɔ", "k": "kɡxqc", "s": "sθzʃ", "x": "xhχçɣʁɦħ", "g": "ɡɣwkgx", "y": "jʝʎɟiʒl", "r": "ɾrɹdɻlʁ", "b": "βbvwp", "ɲ": "ɲnŋj", "d": "dðtɾθ", "t": "tdθ", "l": "lɫʎr", "m": "mnŋ", "n": "nŋmɲ", "p": "pbf", "f": "fpθv", "tʃ": "ʃt"}
def cost(e, h):
    if e == "x" and h in BAD_X: return .55
    if e == "y" and h in ("dʒ", "ʒ", "j", "ʝ", "ʎ", "tʃ", "ʃ"): return 0
    if e == "tʃ" and h[:2] in ("tʃ", "dʒ", "ʃ", "tɕ"): return 0 if h.startswith("t") else .3
    if h and h[0] in SAME.get(e, e): return 0 if SAME.get(e, e).index(h[0]) < 2 else .35
    return 1.2 if (e in "aeiou") == (h[:1] in "aeiouɐɑæʌəɛɪɔʊw") else 1.7
def _match(text, heard):
    """every sound the line asks for, laid next to the sound that was heard for it (None: nothing was)"""
    E, words = expect(text); H = [x for p in heard.split() for x in ([p[0], p[1]] if p in ("aɪ", "eɪ", "oɪ", "aʊ", "eʊ", "oʊ", "ɔɪ") else [p])]
    n, m = len(E), len(H); D = [[0.0] * (m + 1) for _ in range(n + 1)]; B = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1): D[i][0] = i * .9
    for j in range(1, m + 1): D[0][j] = j * .9
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i][j], B[i][j] = min((D[i-1][j-1] + cost(E[i-1][0], H[j-1]), 0), (D[i-1][j] + .9, 1), (D[i][j-1] + .9, 2))
    i, j, got = n, m, {}
    while i > 0 and j > 0:
        if B[i][j] == 0: got[i-1] = H[j-1]; i -= 1; j -= 1
        elif B[i][j] == 1: i -= 1
        else: j -= 1
    return E, words, got
def skipped(text, heard):
    """[(word, sounds missing, sounds asked)]: words of the line that the voice left out. The ear writes sounds, not words, so it can not guess a word that is not there (Whisper can: "hijo de Zebedeo, y Juan" said without the name, 25 Dec)."""
    E, words, got = _match(text, heard); o = []
    for w, name in enumerate(words):
        P = [k for k, e in enumerate(E) if e[2] == w]
        lost = sum(k not in got or cost(E[k][0], got[k]) > 1 for k in P)
        if len(P) >= 2 and lost >= .6 * len(P): o.append((name, lost, len(P)))
    return o
def yus(text, heard):
    """[word]: words that begin with u but are said "yu" because the word before ends in y ("soy una" -> "so-yuna", "¿y usted?" -> "yusted"; owner, 26 Dec: "it sounds like yuna")"""
    asked = [m.group(1) for m in re.finditer(r"y[\s,.;:!¡¿?…»«\"—-]+(u[a-záéíóúñ]+|ú[a-záéíóúñ]+)", text.lower())]
    if not asked: return []
    said = len(re.findall(r"(?:^| )(?:j|ʝ|ɟ|dʒ|ʎ) ?[uʊ]", heard)); own = len(re.findall(r"(?:ll|(?<![a-z])hi|(?<=[aeiouáéíóú])y|(?<![a-záéíóúñ])y)[uú]|i[uú]", text.lower()))  # ayuda, lluvia, yugo, ciudad
    return asked[:max(0, said - own)]
TWO = ("aɪ", "eɪ", "oɪ", "aʊ", "eʊ", "oʊ", "ɔɪ")
def silent_u(text, heard):
    """[(word, heard)]: que, qui, gue, gui said with a u: "cuién eres", "cué tipo", "güía" (owner, 30 Dec 2026: "in Spanish it wouldn't sound"). 42 of 1,117 recordings; the ear had written the u down for months and nobody had asked for it."""
    E, words, got = _match(text, heard); H = [x for p in heard.split() for x in ([p[0], p[1]] if p in TWO else [p])]; o = []; j = 0
    for c in sorted(got):
        while j < len(H) and H[j] != got[c]: j += 1
        if j >= len(H): break
        if E[c][1] in ("q", "gu") and ("ʷ" in H[j] or H[j + 1:j + 2] and H[j + 1][0] in "uʊw"): o.append((words[E[c][2]], " ".join(H[j:j + 4])))
        j += 1
    return o
def other(text, heard):
    """[(word, letter, heard)]: one sound of the line was heard as quite another ("kranquilízate", "penegrino", "pirar" for girar). No list of known mistakes: whatever the spelling does not ask for (30 Dec 2026: every
    rule before this one only knew the fault that somebody had complained about). Left out is what people say too: vowels that melt into a neighbour (la isla, león), a weak s, d or v, the t in "prinTsipe"."""
    if re.search(r"\d|…|[A-Z]{2,}|\b[A-Z]\.", text): return []
    E, words, got = _match(text, heard); o = []
    for c, g in got.items():
        e, l, w = E[c]
        if cost(e, g) < 1.2 or (e == "s" and g[0] in "tsh") or (e == "n" and g[0] in "mŋɲð") or (e == "t" and g[0] == "ð" and c == 0) or l == "hi" or (l, g[0]) in {("d", "ɣ"), ("v", "ð"), ("y", "ɣ")}: continue
        if e in "aeiou" and (g[0] not in "aeiou" or (c and E[c - 1][0] in "aeiou") or (c + 1 < len(E) and E[c + 1][0] in "aeiouy")): continue
        o.append((words[w], l, g))
    return o
def late(text, heard):
    """The very first sound of the line was not heard at all: [(word, letter)] ("girar" that begins like "pirar" once there is quiet before it)."""
    if re.search(r"\d|…|[A-Z]{2,}|\b[A-Z]\.", text) or re.match(r"\W*(ps|ts|gu[aá]|mmm|je\b)", text.lower()): return []   # "sicología" and "uacamole" are what people say
    E, words, got = _match(text, heard)
    return [(words[0], E[0][1])] if E and got and 0 not in got and E[0][0] not in "aeiou" else []
RULES = 2   # 1: as it was until 30 Dec 2026; 2: silent u, odd. Raise it with every new rule: whatever looks doubtful to the new rule is then listened to again, also in the OLD recordings (listen.py measure)
def doubt(text, heard): return bool(other(text, heard) or late(text, heard) or silent_u(text, heard))
def faults(text, heard):
    E, words, got = _match(text, heard); o = []
    for k, (s, letter, w) in enumerate(E):
        h = got.get(k)
        if h is None: continue
        if s == "x" and h in BAD_X: o.append(("j", words[w], h))
        elif s == "s" and h.startswith("θ"): o.append(("s", words[w], h))
        elif s == "y" and letter == "ll" and h.startswith("l"): o.append(("ll", words[w], h))
    return o + [("y", w, "yu") for w in yus(text, heard)] + [("silent u", w, h) for w, h in silent_u(text, heard)]

def clipped(text, heard):
    """[(word, what is missing)]: a word of the line whose end (or beginning) was swallowed. "trabajado" said "traba", "perdido" said "per", "catorce" said "torce" (worker 1, 29 Dec 2026): Whisper writes the whole word,
    because it knows Spanish, and skipped() only names a word of which more than half is gone. Three sounds in a row are missing at the end, or a whole syllable at the beginning."""
    E, words, got = _match(text, heard); o = []
    for w, name in enumerate(words):
        P = [k for k, e in enumerate(E) if e[2] == w]
        if len(P) < 5: continue
        lost = [k not in got or cost(E[k][0], got[k]) > 1 for k in P]
        tail = next((i for i, x in enumerate(reversed(lost)) if not x), len(P)); head = next((i for i, x in enumerate(lost) if not x), len(P))
        if tail >= 3: o.append((name, "end"))
        elif head >= 2 and any(E[k][0] in "aeiou" for k in P[:head]): o.append((name, "beginning"))
    return o
VOWEL = 0.5   # calibrated 29 Dec 2026: of 3,334 words 77 lie below it, nearly all of them below 0.2; the clear ones above 0.9
HISS = 26   # dB of air between 3.5 and 11 kHz (clips are all made equally loud): s 32 to 42, f and a real θ 13 to 21
class Ear:
    """facebook/wav2vec2-xlsr-53-espeak-cv-ft: writes down the sounds of a clip. About 0.5 s per clip on a CPU."""
    REPO = "facebook/wav2vec2-xlsr-53-espeak-cv-ft"
    def __init__(self, device="cpu"):
        import json, torch; from huggingface_hub import hf_hub_download; from transformers import Wav2Vec2ForCTC
        self.torch = torch; v = json.load(open(hf_hub_download(self.REPO, "vocab.json"))); self.pad = v["<pad>"]; self.names = {i: p for p, i in v.items()}
        self.dev = device; self.model = Wav2Vec2ForCTC.from_pretrained(self.REPO).eval().to(device)
    def hear(self, path, quiet=0.0):
        """the sounds of the clip; quiet: so many seconds of near silence before and after it (a sound at the very edge of a file is easily missed: "engo" for "tengo")"""
        import soundfile as sf, torchaudio.functional as AF
        x, sr = sf.read(path); x = self.torch.tensor(x.mean(1) if x.ndim > 1 else x, dtype=self.torch.float32); x = AF.resample(x, sr, 16000)
        if quiet: g = self.torch.Generator().manual_seed(0); q = self.torch.randn(int(quiet * 16000), generator=g) * 1e-4; x = self.torch.cat([q, x, q])
        x = (x - x.mean()) / (x.std() + 1e-7)
        with self.torch.no_grad(): self.P = self.model(x[None].to(self.dev)).logits[0].softmax(-1).cpu()
        q = self.P.argmax(-1).tolist(); self.at = [j for j, i in enumerate(q) if i != self.pad and (j == 0 or q[j - 1] != i)]
        return " ".join(self.names[q[j]] for j in self.at)
    def lisps(self, path):
        """after hear(): the seconds at which the clip REALLY lisps ("corathon"). The ear writes θ for c and z out of habit (it learned from Castilian books): 347 of our clips, 90 of 258 with "-ción". The air itself tells:
        a real θ is as weak as an f, 21 dB under an s; what the ear called θ was 1 dB under the s of the same clip (120 clips measured, 29 Dec 2026). Good takes had been thrown away for it."""
        import numpy as np, soundfile as sf
        x, sr = sf.read(path); x = x if x.ndim == 1 else x.mean(1); o = []
        for j in self.at:
            if self.names[int(self.P[j].argmax())][0] != "θ": continue
            t = j * .02 + .0125; y = x[max(0, int((t - .03) * sr)):int((t + .03) * sr)]
            if len(y) < 200: continue
            f = np.abs(np.fft.rfft(y * np.hanning(len(y)), 2048)) ** 2; h = np.fft.rfftfreq(2048, 1 / sr)
            if 10 * np.log10(f[(h > 3500) & (h < 11000)].sum() + 1e-12) < HISS: o.append(round(t, 2))
        return o
    def ending(self, text):
        """after hear(): how sure the ear is that the line ENDS in its vowel: "derecha", not "derech" (0 to 1; None: the line does not end in a vowel). Whisper cannot tell: it writes "derecha" for both."""
        last = re.findall(r"[a-záéíóúüñ]+", text.lower())
        if re.search(r"\d\W*$", text): return None   # "Repaso A2" ends in "dos"
        if not last or last[-1][-1] not in "aeioáéíóú": return None
        vowel = [i for i, n in self.names.items() if n[0] in "aeiouɐəɛɔɪʊæɑɒʌɜyøœɨʉ"]
        q = [(j, int(self.P[j].argmax())) for j in range(len(self.P))]; cons = [j for j, i in q if i != self.pad and not self.names[i].startswith("<") and i not in vowel]
        k = cons[-1] + 1 if cons else 0
        return round(float(self.P[k:, vowel].sum(1).max()), 3) if k < len(self.P) else 0.0
    def swallowed(self, text, heard):
        """after hear(): "" or what is missing of the line: its last vowel, or the end or beginning of a word"""
        e = self.ending(text); o = [f"the last vowel is not said ({e:.2f})"] if e is not None and e < VOWEL else []
        return "; ".join(o + [f"the {b} of {w} is missing" for w, b in clipped(text, heard)])
    def edges(self, path, text):
        """"" or what is wrong at the beginning or the end of the clip, heard with quiet around it"""
        h = self.hear(path, .4); return "; ".join(x for x in (self.swallowed(text, h), front(text, h) and front(text, h, second(path))) if x)
    def says_u(self, text, heard):
        """after hear(): the words with que, qui, gue, gui in which the ear is even half sure of a u, also when it did not write it down ("cuizás": 0.57; a clean one lies below 0.01, there is nothing in between)"""
        H, F = [], []
        for p, j in zip(heard.split(), self.at):
            for c in ([p[0], p[1]] if p in TWO else [p]): H.append(c); F.append(j)
        U = [i for i, n in self.names.items() if n[0] in "uʊw"]; E, words, got = _match(text, heard); o = []; j = 0
        for c in sorted(got):
            while j < len(H) and H[j] != got[c]: j += 1
            if j >= len(H): break
            if E[c][1] in ("q", "gu"):
                z = next((F[x] for x in range(j + 1, len(H)) if H[x][0] in "eɛəiɪj"), F[j] + 6)
                if float(self.P[F[j] + 1:max(F[j] + 2, z + 1), U].sum(1).max()) > .15: o.append(words[E[c][2]])
            j += 1
        return o
    def odd(self, path, text, heard):
        """[[word, letter, heard]] that other() names in all of three hearings: as it is, with quiet around it, and a little slower. One hearing alone errs in 2 of 100 lines."""
        import os, tempfile, soundfile as sf
        a = {(w, l) for w, l, _ in other(text, heard)} | set(late(text, heard))
        if not a: return []
        P, at = self.P, self.at; fd, q = tempfile.mkstemp(suffix=".wav"); os.close(fd)
        try:
            a &= {(w, l) for w, l, _ in other(text, self.hear(path, .4))}
            if not a: return []
            x, sr = sf.read(path); sf.write(q, x, int(sr * .94)); return [[w, l, h] for w, l, h in other(text, self.hear(q, .2)) if (w, l) in a]
        finally: self.P, self.at = P, at; os.remove(q)   # what was heard first stays the one that counts for the other questions
    def places(self, text, heard):
        """after hear(): the seconds at which every "ch" of the line was said (for crisp.py)"""
        two = ("aɪ", "eɪ", "oɪ", "aʊ", "eʊ", "oʊ", "ɔɪ"); H, F = [], []
        for p, j in zip(heard.split(), self.at):
            for c in ([p[0], p[1]] if p in two else [p]): H.append(c); F.append(j)
        E, words, got = _match(text, heard); o = []; k = 0
        for c in sorted(got):
            while k < len(H) and H[k] != got[c]: k += 1
            if k >= len(H): break
            if E[c][0] == "tʃ": o.append(F[k] * .02 + .0125)
            k += 1
        if E and E[0][0] == "tʃ" and 0 not in got: o.append(.05)   # so weak that the ear left it out
        return o
    def soft(self, text, heard):
        """after hear(): [(letter, word, heard)] for every "ch" that sounds like "sh" and every hard g that is only breathed ("ahashate" for "agáchate"; owner, 26 Dec). How sure the ear is counts, not only what it writes."""
        two = ("aɪ", "eɪ", "oɪ", "aʊ", "eʊ", "oʊ", "ɔɪ"); H, F = [], []
        for p, j in zip(heard.split(), self.at):
            for c in ([p[0], p[1]] if p in two else [p]): H.append(c); F.append(j)
        group = lambda *a: [i for i, n in self.names.items() if n.startswith(a)]
        CH, SH, G, X = group("tʃ", "tɕ", "ts"), group("ʃ", "ɕ", "s", "ʂ", "ʒ"), group("ɡ", "ɣ", "g"), group("h", "x", "χ", "ɦ", "ħ", "ç")
        E, words, got = _match(text, heard); o = []; k = 0
        for c in sorted(got):
            while k < len(H) and H[k] != got[c]: k += 1
            if k >= len(H): break
            kind, letter, w = E[c]
            if kind in ("tʃ", "g"):
                Q = self.P[max(0, F[k] - 3):F[k] + 4]; yes, no = (float(Q[:, g].sum(1).max()) for g in ((CH, SH) if kind == "tʃ" else (G, X)))
                if yes < (.45 if kind == "tʃ" else .1) or yes < 2 * no and H[k][0] in "ʃɕxhχɦħç": o.append((letter, words[w], got[c]))
            k += 1
        seen = {c for c in got}
        return o + [("ch", words[w], "-") for c, (kind, _, w) in enumerate(E) if kind == "tʃ" and c not in seen]

E_TOP = 2300   # Hz. Our own words, 29 Dec 2026: 105 with "en-/em-" at the beginning lie at 1,740 to 2,315 (middle 2,046), 133 with "in-/im-" at 2,337 to 2,582 (middle 2,516)
def second(path):
    """the second resonance (Hz) of the first vowel of a clip: it tells a real e from a real i. The ear writes i or ɪ for an e before n or m when the e is short ("enfermedad", "encina": fourteen takes each were thrown away for it, 29 Dec 2026)."""
    import numpy as np, soundfile as sf, scipy.signal as ss
    x, sr = sf.read(path); x = x if x.ndim == 1 else x.mean(1); x = ss.resample_poly(x, 10000, sr) if sr != 10000 else x; x = np.append(x[0], x[1:] - .97 * x[:-1]); n = 400; w = np.hamming(n); E, F = [], []
    for i in range(0, min(len(x), 7000) - n, 50):   # every 5 ms a piece of 40 ms; its resonances by linear prediction
        y = x[i:i + n] * w; E.append(float((y * y).sum())); q = np.correlate(y, y, "full")[n - 1:n + 11]
        if q[0] <= 0: F.append([]); continue
        a = np.linalg.solve(np.array([[q[abs(j - k)] for k in range(11)] for j in range(11)]) + np.eye(11) * q[0] * 1e-9, q[1:12]); z = np.roots(np.concatenate([[1], -a])); z = z[z.imag > 0]
        f = np.angle(z) * 5000 / np.pi; b = -np.log(abs(z)) * 10000 / np.pi; F.append(sorted(f[(b < 500) & (f > 200)]))
    k = next((i for i, e in enumerate(E) if e > max(E) * .05), 0); q = [f[1] for f in F[k:k + 14] if len(f) > 1 and f[1] < 3200]
    return round(float(np.median(q))) if len(q) > 4 else None
def front(text, heard, hz=None):
    """"" or what is wrong at the very beginning of the line: a sound that does not belong there ("es bueno ¿Cómo se juega?": the end of the voice sample ran into the line) or a first consonant that is
    missing ("engo sed"). (Worker 1, 29 Dec 2026: "unclear opening", "stray onset".) Natural things are left out: a rolled r begins with a little knock, psicólogo has no p, guacamole begins like "wa", aunque like "on"."""
    if re.search(r"\d", text): return ""
    E, words, got = _match(text, heard); H = heard.split()
    # THE FIRST VOWEL, when the line begins with one ("Él es" came out as "ol es", "empuja" as "impuja", "Ayuda" as "eyuda"; 170 lines, 29 Dec 2026). Left out: "aunque" sounds like "on", and hielo, hueso begin like ye, we. A lone "Y" is an i ("Y pasando" came out as "o pasando").
    a = re.search(r"\w+", text); a = a.group(0) if a else ""; c = a.lower().lstrip("h").translate(str.maketrans("áéíóú", "aeiou")); c = "i" if c == "y" else c; v = c[:1] if c[:1] in tuple("aeiou") and not re.match(r"au[n]|[iu][aeo]", c) else ""
    first = next((x[0] for x in H if x[0] not in "ʔhɦ"), "")
    if v == "e" and first in ("i", "ɪ") and hz and 1700 < hz < E_TOP: return ""   # measured: it is an e (hz: second() of the clip)
    if v and H and first not in tuple({"a": "aɐʌɑæə", "e": "eɛə", "i": "iɪj", "o": "oɔ", "u": "uʊw"}[v]): return f"the {v!r} at the beginning of {a!r} is not said (heard {' '.join(H[:4])!r})"
    if not E or not got: return "nothing was heard" if E else ""
    f = min(got); k = next((i for i, x in enumerate(H) if x[0] == got[f][0]), 0)
    if f == 0:
        s = [x for x in H[:k] if x[0] not in "ʔhɦ"]
        return "" if not s or (E[0][0] == "r" and len(s) == 1 and s[0][0] in "pbtdkɡɾɹr") else "before the first word something else is said: " + " ".join(s)
    lost = "".join(e[1] for e in E[:f]); w = words[E[0][2]]
    if w.startswith(("ps", "ts", "gua", "hua", "hue", "aun", "aún", "mmm", "je")) or (f < len(E) and lost == E[f][1]): return ""
    return f"the {lost!r} at the beginning of {w!r} is not said"
