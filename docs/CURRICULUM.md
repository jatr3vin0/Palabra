# Quest curriculum

The word ladder in `/quest` is the team-authored content, not anything scraped. It lives on `feat/exam-a1`
(`build/content-packs/*.json`) plus `src/content/unit-01.json` and `src/content/packs/a0-packs.json`.

`scripts/build-quest-curriculum.py <content-packs dir> src/content/unit-01.json` normalises it into
`src/quest/data/curriculum.json` (es / en / spoken line / unit; only Scripture marked verified is kept).
Nothing is retyped: Spanish, English and verse text are copied verbatim (only a trailing "(…)" gloss on `en` is trimmed).

## Ladder today
A0: «Palabras de mi mundo» (pictured words), unit 1, numbers & time, weather & description, verbs · A1: units 1–8 (team-authored, verified verses).
A2 (6 units), B1 (5), B2 (4), C1 (3), C2 (3): **DRAFT vocabulary** in `src/quest/data/draft/a2-c2.txt`, written by the assistant as a starting point.
It is flagged "✎ borrador" in the «Mi camino» panel, has no verses, and still needs the curriculum designer's review, spoken lines and exam coverage.

## How words are practised
- One mastery record per word (Leitner box 0–5) shared by every game. Armor never touches it.
- Picturable words are asked with pictures. The rest are asked as text: hear/read Spanish → pick the English,
  or read the English → pick the Spanish. Options never repeat a Spanish word or an English meaning.
- Weak, due and brand-new words are weighted up in whichever game the child plays next; solid words rest.
- Unlock: 12 words to start, +3 for every word mastered, in ladder order.

## Replacing the drafts
Edit the draft text file (or add packs in the same shape (`words[]` with `id/es/en/say`, optional `scripture`) and append them to `ORDER` in the script), then re-run it.
