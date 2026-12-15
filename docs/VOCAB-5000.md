# The 5,000-word list (`src/quest/data/vocab5000.json`)

**5,000 unique Spanish lemmas, each with an English meaning, a topic code and its source.** Built 2026-12-15 by `scripts/vocab/build5000/` (re-runnable).

## Composition
| Source (`src`) | Words | Meaning |
|---|---|---|
| `app` | 858 | the words the app ships today (A0–C2 units), meanings kept exactly |
| `road` | 159 | words from the road-game pack (`docs/road-game-pack/words-1000.json`, 976 words; 817 overlap the app list) that the app did not have |
| `manual` | ~1,025 | frequency-ranked words whose English was written by hand (assistant-written) |
| `fix` | ~330 | assistant-corrected meanings (ARASAAC/MT clash resolved by hand) |
| `mt+arasaac` | ~1,490 | machine translation AND the ARASAAC picture keyword agree (high confidence) |
| `arasaac` | ~640 | ARASAAC picture keyword used (flagged `draft`) |
| `mt` | ~490 | machine translation only (flagged `draft`) |
No duplicates (by lemma and by id). **`draft: true` (~1,140 words) = meaning not human-checked; needs native/second review before shipping.**

## How it was made (steps, all in `scripts/vocab/build5000/`)
1. `candidates_big.json` = wordfreq top 16,000 lemmas (simplemma) + ARASAAC pictogram match (`scripts/vocab/build_candidates.py`).
2. `mkpool.py`: keep only words a Spanish (es-MX) Hunspell dictionary accepts (drops typos, names, abbreviations); ranks ≤ 6,500 plus picturable words up to 16,000; the app + road words are taken out (they are always included).
3. Hand curation (assistant): `en/c01–c03.txt` (first 1,300 ranks, English by hand, news/political/adult words dropped), `deny*.txt` (words dropped: names, nationalities, politics, adult/violent, obscure), `fix1/over2/fix3.txt` (corrected meanings).
4. `mt.py`: Helsinki-NLP opus-mt-es-en drafts for the rest, cross-checked with the ARASAAC keyword; `assemble.py` merges everything, makes verbs "to …", removes duplicates, writes the JSON.
Not wired into the app yet (words.ts still ships 858). Next: bands, station table (step 4), pictures, sentences, voice.

## Known limits (honest)
* Frequency comes from web/news text, so mid-ranks lean abstract; the `picks3.txt` / deny lists remove the worst, not all.
* Meanings are one short gloss, no gender/article field yet (nouns show as lemmas like the existing words).
* Native-speaker review is still required (A2+ especially).
