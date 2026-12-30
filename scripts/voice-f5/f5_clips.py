#!/usr/bin/env python3
"""Regenerate the quest's voice clips with F5-TTS Spanish, cloning the "Alex" reference voice.

Why not plain F5: it guesses a clip's length from its text length and cuts short words off ("La cas…"). We instead take the
length from the existing Kokoro clip of the same line (its real prosody), then verify every result with a Whisper
transcription and retry / fall back to the original clip when it does not say the line.

  python f5_clips.py --manifest ../../public/voice-clips/manifest.json --orig /path/to/original/voice-clips --out /path/to/out \
        --voices narrator,villagerM,elder,villain,scripture [--shard 0/2] [--limit 50]

Needs: pip install f5-tts transformers soundfile ; ffmpeg ; weights jpgallegoar/F5-Spanish (CC-BY-NC 4.0 — non commercial).
Resumable: results.jsonl in --out records each line; finished lines are skipped.
"""
import sys, argparse, difflib, json, os, re, subprocess, sys, time, unicodedata
import soundfile as sf
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--manifest", required=True); ap.add_argument("--orig", required=True); ap.add_argument("--out", required=True)
ap.add_argument("--voices", default="narrator,villagerM,villagerF,elder,villain,scripture,hero,heroine,child")
ap.add_argument("--max-chars", type=int, default=140, help="longer lines use F5's own length estimate instead of the Kokoro prior"); ap.add_argument("--shard", default="0/1"); ap.add_argument("--limit", type=int, default=0)
ap.add_argument("--nfe", type=int, default=32, help="F5 default; quality over speed — do not lower"); ap.add_argument("--threads", type=int, default=0)
ap.add_argument("--ref", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref_alex.wav"))
ap.add_argument("--ref-text", default="Buenos días. ¿Cómo te llamas? Me llamo Ana y tengo siete años. El camino es largo, pero Dios es bueno.")
ap.add_argument("--pool", default="", help="full manifest used to compare lone words (when --manifest is a small batch)")
ap.add_argument("--state", default="", help="f5-state.json: lines already verified with F5 are skipped")
ap.add_argument("--device", default="cpu", help="cpu | cuda (a GPU, e.g. Colab T4: ~1–2 s per clip)")
ap.add_argument("--skip-fallback", action="store_true", help="do not retry lines already recorded as fallback")
ap.add_argument("--asr", default="openai/whisper-small", help="Whisper model that verifies each clip (medium is more reliable on a GPU)")
ap.add_argument("--seed-base", type=int, default=0, help="shift the F5 seeds, so a rerun of failed lines tries different takes")
ap.add_argument("--lone", action="store_true", help="single words: verified by Whisper's likelihood of the word vs its closest-sounding neighbours (Whisper cannot transcribe a lone word)")
ap.add_argument("--tries", type=int, default=3, help="F5 takes per line before it is given up (more for stubborn lines)")
ap.add_argument("--lone-min", type=float, default=1.0, help="lone words: smallest likelihood margin over the closest-sounding neighbour that counts as verified")
ap.add_argument("--audit", action="store_true", help="re-listen to clips already installed (score<0.97, names, shouted words) with the strict per-word check; failures are written to audit.jsonl")
ap.add_argument("--only", default="", help="JSON list of texts to (re)do, for testing")
ap.add_argument("--cut", default="", help="json {word: [recording, from, to]}: a lone word that never comes out right alone is cut out of a sentence of ours in which it is said well (same voice, natural stress), and must pass the same checks")
ap.add_argument("--stress", default="", help="measured clips (stress.py measure): a word whose wrong syllable is the strong one is recorded again")
ap.add_argument("--no-sounds", action="store_true", help="skip the phoneme check (English j, lisped c/z); only for testing")
a = ap.parse_args()
import torch
if a.threads: torch.set_num_threads(a.threads)
from huggingface_hub import hf_hub_download
from f5_tts.api import F5TTS
from transformers import pipeline

ck = hf_hub_download("jpgallegoar/F5-Spanish", "model_1250000.safetensors"); vc = hf_hub_download("jpgallegoar/F5-Spanish", "vocab.txt")
CUT = json.load(open(a.cut)) if a.cut else {}
if not a.cut: f5 = F5TTS(model="F5TTS_Base", ckpt_file=ck, vocab_file=vc, device=a.device)
BF16 = os.path.exists("/proc/cpuinfo") and re.search(r"avx512_bf16|amx_bf16", open("/proc/cpuinfo").read()) is not None
if a.device == "cpu":
    if not a.cut:
        # bf16 transformer weights: ~3x faster on CPUs with AMX/AVX512-bf16 (the ODE solver and vocoder stay fp32). Without that hardware (most of GitHub's machines) bf16 is slower than fp32.
        if BF16:
            _m = f5.ema_model; _m.transformer = _m.transformer.to(torch.bfloat16); _orig = _m.transformer.forward
            _cast = lambda x: x.to(torch.bfloat16) if torch.is_tensor(x) and x.is_floating_point() else x
            _m.transformer.forward = lambda *x, **k: _orig(*[_cast(i) for i in x], **{kk: _cast(v) for kk, v in k.items()}).float()
    asr = pipeline("automatic-speech-recognition", model=a.asr, device=-1, torch_dtype=torch.bfloat16 if BF16 else torch.float32)
else:
    asr = pipeline("automatic-speech-recognition", model=a.asr, device=0, torch_dtype=torch.float16)
REF_DUR = sf.info(a.ref).duration

_U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte".split()
_T = {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa"}
def es_num(m):  # Whisper writes "7"; the line says "siete"
    n = int(m.group(0))
    if n <= 20: return _U[n]
    if n < 30: return "veinti" + _U[n - 20]
    if n < 100: return _T[n // 10] + ("" if n % 10 == 0 else " y " + _U[n % 10])
    return m.group(0)
_BIG = {"100": "cien", "200": "doscientos", "400": "cuatrocientos", "800": "ochocientos", "10000": "diez mil"}
def norm(s):
    s = re.sub(r"(?<=\d)\s*[x×]\s*(?=\d)", " por ", s)   # Whisper writes "2 x 7"; the line says "dos por siete"
    s = re.sub(r"\b\d{1,3}(?:[.,]\d{3})+\b", lambda m: re.sub(r"[.,]", "", m.group(0)), s)   # "10.000" -> "10000"
    s = re.sub(r"\b([ABCabc])([0-9])\b", lambda m: _LET[m.group(1).upper()] + " " + _U[int(m.group(2))], s)   # Whisper writes "B2"; the line says "be dos"
    s = re.sub(r"\d+", lambda m: _BIG.get(m.group(0)) or es_num(m), s)   # Whisper writes "400"; the line says "cuatrocientos"
    s = re.sub(r"^\s*la v\.?\s*$", "la uve", s, flags=re.I)   # the letter's name
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"g(?=[ei])", "j", s)   # "gira" and "jira" are the same sound: Whisper may write either
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9ñ ]", " ", s)).strip()
_LET = {"A": "a", "B": "be", "C": "ce"}
def speak(t):  # what F5 is asked to say: digits and level codes spelled out ("A1" -> "a uno", "C1" -> "ce uno"), SHOUTED words in lower case (F5 spells CAPITALS letter by letter)
    t = re.sub(r"\b([ABC])([0-9])\b", lambda m: _LET[m.group(1)] + " " + _U[int(m.group(2))], t)
    t = re.sub(r"(?<=\d)-(?=\d)", " ", t).replace("·", ".")
    t = re.sub(r"\b[A-ZÁÉÍÓÚÑÜ]{2,}\b", lambda m: m.group(0).lower(), t)
    return re.sub(r"\d+", es_num, t)
PRON = {"Yelmo": "Ielmo", "entereza": "en te re za", "Apollyon": "Apolión", "hockey": "jóquey", "champú": "cham pú", "Iré": "I ré", "oeste": "o és te", "mánopo": "mano", "Rugido": "Rujido"}
LONE_VARIANTS = {"él": ["el.", "el", "éel.", "él, "], "buey": ["buéi", "bu ey", "buey.", "buéy", "guey"], "ficha": ["ficha", "fi cha", "fichá", "ficha."], "harina": ["arína", "aríina.", "arríina", "aríiina", "a ríina.", "aríina, "], "currículum": ["kurríikulum", "kurríkulum.", "ku rríikulum", "kurríiculum,"], "Séllala.": ["Séeyala.", "Sée yala.", "Séyala, ", "Séeyala"], "¡Púas!": ["Púuas.", "Púu as.", "Púas, ", "Púuaas"],
    "gis": ["jis", "jiis", "jís.", "hiss", "jiss."], "rehilete": ["reilete", "reiléte", "rei lé te", "re ilete."], "soya": ["sóya", "so ya", "sóia", "soia."], "pozole": ["posole", "posóle", "po só le", "posole."],
    "ciempiés": ["siempiés", "siem piés", "sié mpiés", "siempi és."], "tlacuache": ["tlacuáche", "tla cuache", "tlakuáche.", "atlacuache"], "hipopótamo": ["ipopótamo", "ipo pótamo", "ipopóotamo", "ipopótamo."], "oró": ["o ró", "oróo", "oró."], "tía": ["tíia", "tí a", "tía."]}  # spellings tried in turn for lone words Whisper keeps mistaking for a neighbour  # spelling hints for F5 only (what Whisper must hear stays the original text)
def say(t):  # what is actually fed to F5: a lone word with "ll" is respelled with "y" (Latin-American yeísmo; F5 otherwise says "dy")
    t = speak(t)
    t = re.sub(r"\bÉl\b", "El", t); t = re.sub(r"\b[ÁÉÍÓÚ]", lambda m: m.group(0).lower(), t)   # F5 stumbles over a CAPITAL with an accent: 15 of 79 lines with "Él" began "ol", "wes", "al"; of 677 with "El" only one (29 Dec)
    t = re.sub(r"(^|[.!?…:]\s+)([«\"“¿¡]*)Y(?=\s+[^aeiouáéíóúhAEIOUÁÉÍÓÚH])", r"\1\2i", t)   # a line that begins with the lone capital "Y" came out as "o pasando", "yo Dios dijo" (9 of 10 such lines, 29 Dec)
    for k, v in PRON.items(): t = re.sub(r"\b" + k + r"\b", v, t)
    t = re.sub(r"\b(?:J|G(?=[eiéí]))\w*", lambda m: m.group(0).lower(), t)   # A CAPITAL J or G makes F5 read the word as English ("Gira" -> "djira", "Justicia" -> "djusticia"; owner, 24 Dec). In lower case it is always right
    t = re.sub(r"c(?=[eiéí])|z", "s", t); t = re.sub(r"C(?=[eiéí])|Z", "S", t)   # Latin America: "cielo", "corazón" with an s; F5 otherwise lisps now and then like in Spain
    t = re.sub(r"\b([Qq])u([eéiíEÉ])", lambda m: ("K" if m.group(1) == "Q" else "k") + m.group(2), t)   # F5 says "Qué" as "cu-é": spell it "ké" (voice input only)
    t = re.sub(r"(^|[.!?¡¿…:]\s*)Ll", r"\1Y", t)   # a line that begins with "Ll" came out as "L" ("Leva" for "Lleva", 45 of 57 failures of the 2,067 batch): spelled "Y" for the voice only
    return re.sub(r"ll", "y", t) if len(t.split()) == 1 else t
_ACC = {"un": "ún", "una": "úna", "uno": "úno", "unos": "únos", "unas": "únas"}
def apart(t, att):   # "soy una" ran together as "so-yuna", "¿y usted?" as "yusted" (owner, 26 Dec). For the voice only: an accent on the u, or a comma before it; turn about, until sounds.py hears no "yu"
    def f(m):
        y, gap, u = m.group(1), m.group(2), m.group(3); hay = y.lower().endswith("ay"); way = (att + (1 if hay or u.lower() not in _ACC else 0)) % 3
        u2 = _ACC.get(u.lower(), u) if way != 1 else u; u2 = u2.capitalize() if u[0].isupper() else u2
        return y + ("," if way and gap.isspace() else "") + gap + u2
    return re.sub(r"(\b\w*[yY])([\s,.;:!¡¿?…»«\"—-]+)([uUúÚ][a-záéíóúñ]+)", f, t)
def fold(s):  # sounds-alike folding for the check only (Latin-American Spanish: b/v, s/z/c, ll/y, silent h, qu/c/k are homophones, Whisper cannot tell them apart)
    s = re.sub(r"(?<=[aeou])y\b", "i", norm(s))   # "rey lete" is how "rehilete" sounds
    s = re.sub(r"ball\b", "bol", s).replace("ll", "y")   # Whisper writes "basketball" for basquetbol
    s = s.replace("qu", "k").replace("h", "")
    s = re.sub(r"\bi(?=[aeou])", "y", s); s = re.sub(r"(?<=[aeou])y(?![aeiou])", "i", s); s = re.sub(r"n(?=[pbv])", "m", s)   # "hiedra" = "yedra", "géiser" = "geyser", "ciempiés" = "cienpiés": good takes were thrown away for the spelling
    s = re.sub(r"c(?=[ei])", "s", s).replace("z", "s").replace("c", "k").replace("v", "b").replace("w", "u")
    return re.sub(r"(.)\1+", r"\1", s)
def chunks(t, mx):
    """Split a long passage at sentence ends (then ; : ,) into pieces of at most mx characters."""
    out = []
    for sent in re.split(r"(?<=[.!?…»])\s+", t.strip()):
        while len(sent) > mx:
            cut = max(sent.rfind(c, 0, mx) for c in ";:,")
            if cut < mx // 3: cut = sent.rfind(" ", 0, mx)
            out.append(sent[: cut + 1].strip()); sent = sent[cut + 1:].strip()
        if sent: out.append(sent)
    return out
def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout or 0)
def post(w, mp3):
    af = ("silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse,"
          "silenceremove=start_periods=1:start_silence=0.10:start_threshold=-42dB,areverse,"
          "loudnorm=I=-18:TP=-2:LRA=9,apad=pad_dur=0.06")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-af", af, "-ac", "1", "-ar", "24000", "-b:a", "64k", mp3], check=True)
def missing_words(heard, text):
    """Content words of the line that Whisper did not hear (a mispronounced word: 'roca' heard as 'rofe', 'qué paz' as 'cuepas'; or one left out).
    Each heard word answers for ONE word of the line, so a name said twice in the text and once in the clip is caught. Numbers are skipped when Whisper wrote digits."""
    hw = fold(heard).split(); digits = bool(re.search(r"\d", heard)); out = []
    for w in fold(speak(text)).split():
        if (len(w) < 3 and w != "no") or (digits and w in _NUMW): continue
        two = [i for i in range(len(hw) - 1) if hw[i] + hw[i + 1] == w]   # one word written as two ("rei lete")
        if two: del hw[two[0]:two[0] + 2]; continue
        r = [difflib.SequenceMatcher(None, w, x).ratio() for x in hw]
        if max(r or [0]) < 0.8: out.append(w)
        else: hw.pop(r.index(max(r)))
    return out
_NUMW = {fold(x) for x in ("cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos trescientos cuatrocientos quinientos mil veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve").split()}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sounds import Ear, faults, skipped
import crisp
ear = None if a.no_sounds else Ear(a.device)
import stress
lean = stress.Judge(a.stress, ear) if a.stress and ear else None
def weak(mp3, text):   # the right syllable must be the strong one ("CA-e", owner, 27 Dec)
    p = lean.strong(mp3, text) if lean else None
    return f" [strong syllable: {p:.2f}]" if p is not None and p < .5 else ""
def listen(mp3, text):   # a "ch" begins at once, or it is heard as "sh" (owner, 26 Dec: "ahashate")
    snd = ear.hear(mp3)
    return ear.hear(mp3) if "ch" in text.lower() and crisp.fix(mp3, ear.places(text, snd)) else snd
def wrong(mp3, text, snd):   # the wrong sounds; a lisp only when the air itself is as weak as a lisp
    bad = faults(text, snd); real = any(l == "s" for l, _, h in bad) and ear.lisps(mp3)
    return [b for b in bad if b[0] != "s" or real] + ear.soft(text, snd) + [("silent u", w, "u") for w in ear.says_u(text, snd)] + [(l, w, h) for w, l, h in ear.odd(mp3, text, snd)]
def check(mp3, text):
    sc, heard = check_words(mp3, text)
    if ear and sc >= 0.5:   # the right words can still have a wrong sound: Whisper writes "gira" for "djira"
        snd = listen(mp3, speak(text)); bad = wrong(mp3, speak(text), snd)
        gone = [w for w, lost, n in skipped(speak(text), snd) if lost >= 4 or lost == n >= 3] if len(text.split()) > 2 else []
        if gone: return min(sc, 0.5), heard + "  [skipped: " + ", ".join(gone) + "]"
        short = "" if bad else ear.edges(mp3, speak(text))   # "derech", "traba(jado)": Whisper writes the whole word (worker 1, 29 Dec 2026)
        if short: return min(sc, 0.5), heard + f"  [{short}]"
        soft = "" if bad else weak(mp3, text)
        if soft: return min(sc, 0.5), heard + soft
        if bad: return min(sc, 0.5), heard + "  [sounds: " + ", ".join(f"{w} {l}={h}" for l, w, h in bad) + "]"
    return sc, heard
def check_words(mp3, text):
    sc, heard = _check(mp3, text)
    if len(text.split()) >= 3 and sc >= 0.5 and not re.match(r"^(\w+): .*….* ¡\1!$", text):
        miss = missing_words(heard, text)
        if miss: return min(sc, 0.5), heard + "  [missing: " + ",".join(miss) + "]"
    return sc, heard
def _check(mp3, text):
    t = asr(mp3, generate_kwargs={"language": "spanish", "task": "transcribe", "max_new_tokens": 10 + 2 * len(text)})["text"]  # capped: Whisper loops on near-empty audio
    m = re.match(r"^(\w+): .*….* ¡\1!$", text)  # spelling lines ("pan: pe… a… ene. ¡pan!"): Whisper writes the letters ("P-A-N"), so only the word itself is verified: said at least twice
    if m: w = fold(m.group(1)); return (1.0 if fold(t).count(w) >= 2 else 0.5 * difflib.SequenceMatcher(None, fold(t), w * 2).ratio()), t
    a_, b_ = fold(t), fold(speak(text))
    if " " not in text.strip(): a_, b_ = a_.replace(" ", ""), b_.replace(" ", "")   # one word may be written as two ("100 pies" for "ciempiés")
    return max(difflib.SequenceMatcher(None, norm(t), norm(speak(text))).ratio(), difflib.SequenceMatcher(None, a_, b_).ratio()), t

from transformers import WhisperTokenizer
_wtok = WhisperTokenizer.from_pretrained(a.asr); _wtok.set_prefix_tokens(language="spanish", task="transcribe", predict_timestamps=False)
_wmodel = asr.model
@torch.no_grad()
def word_scores(mp3, words):
    """Whisper cannot transcribe a lone word reliably (it invents 'Gracias por ver el vídeo'), so ask the other way round: how likely is each candidate word given the audio? Returns {word: log-likelihood}."""
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "16000", mp3 + ".16k.wav"], check=True)
    au, _ = sf.read(mp3 + ".16k.wav"); os.remove(mp3 + ".16k.wav")
    dev = next(_wmodel.parameters()).device; dt = next(_wmodel.parameters()).dtype
    feats = asr.feature_extractor(au.astype("float32"), sampling_rate=16000, return_tensors="pt").input_features.to(dev, dt)
    enc = _wmodel.model.encoder(feats).last_hidden_state; npre = len(_wtok.prefix_tokens) - 1; out = {}
    for w in words:
        ids = torch.tensor([_wtok(" " + w).input_ids], device=dev)
        lg = _wmodel(encoder_outputs=(enc,), decoder_input_ids=ids[:, :-1]).logits.float()
        out[w] = float(torch.log_softmax(lg, -1).gather(2, ids[:, 1:].unsqueeze(-1)).squeeze(-1)[0][npre:].sum())
    return out
def lone_word(text, dest, alex_s, neighbours):
    """A lone word: up to 8 F5 takes (different seeds and lengths); a take passes when the target word is the most likely of its ~12 closest-sounding neighbours plus random words, by a clear margin (calibrated: 79/80 verified words pass, confusions like silla/villa fail)."""
    best = (-99.0, ""); tries = 0
    cands = [text] + neighbours
    for att in range(max(8, a.tries)):
        tries += 1; w = dest + ".w.wav"
        gen = max(0.7, alex_s * (1.0 + 0.12 * (att % 4)))
        if text in CUT:   # a few hundredths earlier or later every time, with a soft beginning and end
            src, t0, t1 = CUT[text]; x, sr = sf.read(os.path.join(os.path.dirname(a.pool or a.manifest), src)); x = x.mean(1) if x.ndim > 1 else x
            i, j = int((t0 + .01 * ((att + 1) // 2) * (1 if att % 2 else -1)) * sr), int(min(t1, len(x) / sr) * sr); y = x[max(0, i):j].copy(); f = int(.012 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); sf.write(w, y, sr)
        else:
         with torch.autocast(a.device, dtype=torch.float16, enabled=(a.device != "cpu")):
            f5.infer(ref_file=a.ref, ref_text=a.ref_text, gen_text=(lambda v: say(v[att % len(v)]) if v else say(stress.marked(text) if a.stress and att % 2 else text))(LONE_VARIANTS.get(text)).replace("¡", "").replace("¿", ""), file_wave=w, remove_silence=False,
                     seed=7 + a.seed_base + att * 13, nfe_step=a.nfe, fix_duration=REF_DUR + gen)
        post(w, dest + ".try.mp3"); os.remove(w)
        d = dur(dest + ".try.mp3")
        if 0.25 <= d <= 2.6:
            sc = word_scores(dest + ".try.mp3", cands); other = max(v for k, v in sc.items() if k != text); margin = sc[text] - other
            heard = max(sc, key=sc.get)
            snd = listen(dest + ".try.mp3", text) if ear else ""; bad = wrong(dest + ".try.mp3", text, snd) if ear else []
            if bad: margin = min(margin, 0.4); heard += " [sounds: " + ", ".join(f"{l}={h}" for l, _, h in bad) + "]"
            soft = "" if bad or not ear else weak(dest + ".try.mp3", text)
            if soft: margin = min(margin, 0.5); heard += soft
            short = "" if bad or soft or not ear else ear.edges(dest + ".try.mp3", text)
            if short: margin = min(margin, 0.6); heard += f" [{short}]"
            if margin > best[0]: best = (margin, f"{heard} ({margin:+.1f})"); os.replace(dest + ".try.mp3", dest)
            else: os.remove(dest + ".try.mp3")
            if best[0] >= 1.5: break
        else:
            os.remove(dest + ".try.mp3")
    ok = best[0] >= a.lone_min
    return ok, (1.0 if ok else 0.5), best[1], tries

man = json.load(open(a.manifest))["clips"]; voices = a.voices.split(",")
_pool = json.load(open(a.pool))["clips"] if a.pool else man  # a small batch still needs the whole vocabulary to compare a lone word with
LONE_POOL = sorted({t for d in _pool.values() for t in d if " " not in t and t.isalpha()})
jobs = sorted([(v, t, f) for v in voices for t, f in man.get(v, {}).items()], key=lambda j: (len(j[1]), j[2]))  # short lines (the vocabulary) first
if a.only:  # test mode: arbitrary texts; the length prior is <orig>/x/<index>.mp3
    keep = json.loads(a.only); jobs = [("narrator", t, "x/%d.mp3" % i) for i, t in enumerate(keep)]
k, n = map(int, a.shard.split("/")); jobs = jobs[k::n]
if a.limit: jobs = jobs[: a.limit]
os.makedirs(a.out, exist_ok=True); resf = os.path.join(a.out, f"results-{k}.jsonl")
done = {r["file"] for r in map(json.loads, open(resf)) if r.get("ok")} if os.path.exists(resf) else set()  # only verified lines are done: failed ones are retried on the next run
if a.state and os.path.exists(a.state):
    st = json.load(open(a.state)).get("clips", {})
    done |= {f for (_, t, f) in jobs if st.get(f, {}).get("status") == "f5" and st[f].get("text") == t}
    if a.skip_fallback: done |= {f for (_, t, f) in jobs if st.get(f, {}).get("status") == "fallback" and st[f].get("text") == t}
t0 = time.time(); fails = 0
if a.audit:
    st = json.load(open(a.state))["clips"]; auf = os.path.join(a.out, "audit.jsonl"); seen = {json.loads(l)["file"] for l in open(auf)} if os.path.exists(auf) else set()
    for idx, (v, text, f) in enumerate(jobs):
        e = st.get(f, {}); src = os.path.join(a.orig, f)
        if f in seen or e.get("status") != "f5" or len(text.split()) < 2 or not os.path.exists(src): continue
        if not (e.get("score", 1) < 0.97 or re.search(r"[A-ZÁÉÍÓÚÑ]{3,}|José|hockey", text)): continue
        sc, heard = check(src, text)
        open(auf, "a").write(json.dumps({"file": f, "voice": v, "text": text, "score": round(sc, 2), "heard": heard, "bad": sc < 0.92 or "[missing" in heard}, ensure_ascii=False) + "\n")
        if (idx + 1) % 20 == 0: print(f"audit {idx+1}/{len(jobs)}", flush=True)
    print("audit done", flush=True); sys.exit(0)
for idx, (v, text, f) in enumerate(jobs):
    if f in done: continue
    orig = os.path.join(a.orig, f); alex = dur(orig) if os.path.exists(orig) else max(0.6, 0.19 + 0.064 * len(text))
    outp = os.path.join(a.out, f); os.makedirs(os.path.dirname(outp), exist_ok=True)
    tm = {"f5": 0.0, "post": 0.0, "asr": 0.0}
    def render(txt, alex_s, dest, long_line):
        """One F5 take (up to 3 attempts, seeds differ), verified by Whisper. Returns (ok, best_score, heard, tries)."""
        best = (-1, ""); ok = False; tries = 0
        for att in range(a.tries):
            tries += 1
            gen = max(0.7, alex_s * (1.10 + 0.18 * (att % 3)))
            w = dest + ".wav"
            _t = time.time()
            say_text = apart(say(stress.marked(txt) if a.stress and att % 2 else txt), att).replace("¡", "").replace("¿", "")  # the inverted marks get vocalised as a stray sound
            with torch.autocast(a.device, dtype=torch.float16, enabled=(a.device != "cpu")):
                f5.infer(ref_file=a.ref, ref_text=a.ref_text, gen_text=say_text, file_wave=w, remove_silence=False,
                         seed=7 + a.seed_base + att * 11, nfe_step=a.nfe,
                         fix_duration=None if long_line else REF_DUR + gen, speed=(0.95 - 0.05 * att) if long_line else 1.0)
            tm["f5"] += time.time() - _t; _t = time.time()
            post(w, dest + ".try.mp3"); os.remove(w)
            tm["post"] += time.time() - _t; _t = time.time()
            score, heard = check(dest + ".try.mp3", txt); tm["asr"] += time.time() - _t
            if score > best[0]: best = (score, heard); os.replace(dest + ".try.mp3", dest)
            else: os.remove(dest + ".try.mp3")
            need = 0.5 if len(norm(txt)) <= 3 else 0.85 if len(norm(txt)) <= 8 else 0.92  # strict: a stray extra sound ("fro muy bien") must fail
            if best[0] >= need: ok = True; break
        return ok, best[0], best[1], tries
    if re.search(r"(^|\s)…\s", text) and len(text) <= a.max_chars:   # a line with a word left out ("David … pan en casa."): F5 filled the hole with a stray vowel (worker 1, 29 Dec 2026). Each side is said by itself, with 0.7 s of real silence between
        sides = [x.strip() for x in re.split(r"(?:^|\s)…\s", text)]; oks = []; scs = []; hs = []; tries = 0; lst = outp + ".list.txt"; still = outp + ".still.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.7", "-b:a", "64k", still], check=True); pieces = []
        for i, part in enumerate(sides):
            if i: pieces.append(still)
            if not part: continue
            pd = outp + f".part{i}.mp3"; near = lambda: sorted([p for p in LONE_POOL if fold(p) != fold(part)], key=lambda p: -difflib.SequenceMatcher(None, p, part.lower()).ratio())[:12]
            if a.lone and " " not in part.strip(): r = lone_word(part.strip(".,").lower(), pd, max(0.6, 0.19 + 0.064 * len(part)), near()); r = (r[0], r[1], r[2], r[3])
            else: r = render(part if i == len(sides) - 1 else part + ",", max(0.6, 0.075 * len(part)), pd, False)
            oks.append(r[0]); scs.append(r[1]); hs.append(r[2]); tries += r[3]; pieces.append(pd)
        ok = all(oks); best = (min(scs), " | ".join(hs)); open(lst, "w").write("".join(f"file '{os.path.abspath(x)}'\n" for x in pieces))
        if ok: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ac", "1", "-ar", "24000", "-b:a", "64k", outp], check=True)
        for x in {*pieces, lst}:
            if os.path.exists(x): os.remove(x)
    elif len(text) > a.max_chars:  # long passage: speak it sentence by sentence (F5 drifts on long input), verify every piece, then join with short pauses
        parts = chunks(text, a.max_chars); oks = []; scs = []; hs = []; tries = 0; pieces = []
        for i, part in enumerate(parts):
            pd = outp + f".part{i}.mp3"
            r = render(part, max(0.6, 0.075 * len(part)), pd, False)
            oks.append(r[0]); scs.append(r[1]); hs.append(r[2]); tries += r[3]; pieces.append(pd)
        ok = all(oks); best = (min(scs), " | ".join(hs))
        lst = outp + ".list.txt"
        with open(lst, "w") as fh:
            for pd in pieces: fh.write(f"file '{os.path.abspath(pd)}'\n")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-af", "apad=pad_dur=0.0", "-ac", "1", "-ar", "24000", "-b:a", "64k", outp], check=True)
        for pd in pieces:
            if os.path.exists(pd): os.remove(pd)
        os.remove(lst)
    elif a.lone and " " not in text.strip() and len(text) <= 14:
        import difflib as _dl, random as _rn
        nb = sorted([p for p in LONE_POOL if fold(p) != fold(text)], key=lambda p: -_dl.SequenceMatcher(None, p, text).ratio())[:12]
        nb += _rn.Random(text).sample([p for p in LONE_POOL if p not in nb and fold(p) != fold(text)], 10)
        ok, sc, heard, tries = lone_word(text, outp, alex, nb); best = (sc, heard)
    else:
        ok, sc, heard, tries = render(text, alex, outp, False); best = (sc, heard)
    if not ok:
        fails += 1
        if os.path.exists(outp) and best[0] < 0.6: os.remove(outp)  # too wrong to ship: keep the original clip
    open(resf, "a").write(json.dumps({"file": f, "voice": v, "text": text, "ok": ok, "score": round(best[0], 2), "heard": best[1], "tries": tries, "t": {k: round(v, 1) for k, v in tm.items()}, "alex": round(alex, 2), "dur": round(dur(outp), 2) if os.path.exists(outp) else 0}, ensure_ascii=False) + "\n")
    if (idx + 1) % 10 == 0: print(f"{idx+1}/{len(jobs)} · {(time.time()-t0)/(idx+1):.1f}s/clip · {fails} unverified", flush=True)
print("done", len(jobs), "clips", round((time.time() - t0) / 60, 1), "min", flush=True)
