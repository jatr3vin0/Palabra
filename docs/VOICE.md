# Voice — the standard

**Every spoken line in Palabra is spoken by the F5 voice (a clone of "Alex") and verified by speech recognition.**
This is enforced by `scripts/voice-check.py --strict` (also `bun run voice:check`), which `build-static.sh` / `build-preview.sh` run.

## When you add or change anything spoken
1. Put the text in `src/quest/spoken.ts` (or `corpus.ts` / the word / dialogue data) — never inline in a component.
2. Run **`bun run voice`** (= `bash scripts/voice.sh`). It
   1. builds the corpus + manifest and a quick Kokoro draft clip for each NEW line (`scripts/gen-voice-clips.ts`, Latin-American phonemes `es-419`),
   2. speaks every line not yet verified with F5-TTS Spanish cloning `scripts/voice-f5/ref_alex.wav`, taking each clip's length from the draft
      (this is what stops F5 cutting words off — plain F5 said only "La cas…" for "la casa blanca"),
   3. checks each result with Whisper (retrying up to 3×; lines that still do not say the text stay as the Kokoro draft and are listed as `fallback`),
   4. installs the verified clips into `public/voice-clips/` and records them in `public/voice-clips/f5-state.json`,
   5. runs `voice-check.py --strict`.
3. Fix any `fallback` lines it lists (reword, or spell the word differently for pronunciation), rerun, commit the new clips + state file.
   `python3 scripts/voice-check.py --asr 50` re-verifies a random sample of what is actually shipped.

## Recording without a special computer (GitHub, free; since 29 Dec 2026)
1. Write the lines to be recorded into `scripts/voice-f5/to-record.json`: new lines with `python3 scripts/voice-f5/make_batch.py scripts/voice-f5/to-record.json`, recordings with a fault with `python3 scripts/voice-f5/again.py list scripts/voice-f5/to-record.json`.
2. Commit and push. `.github/workflows/voice.yml` records them on ten computers with the same voice and checks each one with Whisper (about 40 seconds a line, 120 lines in a quarter of an hour).
3. The takes come on a branch of their own: `git fetch origin voice-takes && git worktree add /tmp/takes origin/voice-takes`.
4. `python scripts/voice-f5/again.py choose /tmp/takes --install` (in the F5 environment, `scripts/voice-f5/setup.sh`) listens to the old and the new take and keeps the better one. New lines: `python3 scripts/voice-f5/f5_install.py --out /tmp/takes`.
5. `python scripts/voice-f5/listen.py measure && python scripts/voice-f5/listen.py join`, then `python3 scripts/voice-check.py --strict` must be green. A recording nobody listened to, or whose last vowel or first sound is missing, is red.

## A new rule for the voice is asked of the OLD recordings too
The ear (`scripts/voice-f5/sounds.py`) writes down sounds and finds only what it has a rule for. When a person hears something wrong ("¿Quién?" with a u, 30 Dec 2026):
1. Write the rule for the whole KIND of fault, not for the one word, in `sounds.py`; raise `RULES` by one.
2. `listen.py measure` then listens again to every old recording that looks doubtful to the new rule, not only to new ones, and `voice-check.py --strict` stays red until it has.
3. Record what it finds, and plant the fault in `quality/selftest.mjs`, so that nobody can lose the rule.

## Facts to know
* Model: `jpgallegoar/F5-Spanish` — **CC-BY-NC 4.0 (non-commercial)**. Fine for a free app; if Palabra is ever sold, swap the engine before shipping
  (the pipeline is isolated in `scripts/voice-f5/`).
* Reference voice: `scripts/voice-f5/ref_alex.wav` (7 s, generated from Kokoro `em_alex`, Apache-2.0); settings are the ones the owner approved by ear: 7 s reference, **32 generation steps (F5 default — quality over speed, do not lower)**, bf16 weights. Change it and every clip should be regenerated
  (delete `f5-state.json` and the clips' state; rerun).
* Speed: ~16–60 s per clip per worker on a 4-core CPU (longer lines cost more). `SHARDS=2 THREADS=2 bun run voice` (default). The full ~2,500 lines take roughly 12–16 h; new lines are quick. The supervisor `scripts/voice-f5/run_all.sh` restarts interrupted runs and installs verified clips every 10 min.
* Env quirks in sandboxes: Hugging Face downloads need `HF_HUB_DISABLE_XET=1` (set by the script).
* All characters (hero, heroine, villagers…) use the same F5 voice for now; per-gender voices need a female reference clip (add a second `--ref` run per cast key).
* Playback speed: Settings → "Voz lenta" plays clips at 0.8×.

## Second batch (the last ~50 lines)
Lone short words ("silla", "ya", "tan", …) cannot be checked by Whisper on their own. `f5_clips.py --lone` verifies a lone word by Whisper's likelihood of the word against its ~12 closest-sounding neighbours (Whisper cannot transcribe a lone word: it invents text). Calibrated on verified words: 79/80 pass, confusions such as silla/villa fail. `--seed-base N` shifts the seeds so a rerun of failed lines tries different takes. The Colab notebook runs with both; only lines not yet F5-verified in `f5-state.json` are processed (about 70, a few minutes).
