# Quest curriculum

The word ladder in `/quest` is the team-authored content, not anything scraped. It lives on `feat/exam-a1`
(`build/content-packs/*.json`) plus `src/content/unit-01.json` and `src/content/packs/a0-packs.json`.

`scripts/build-quest-curriculum.py <content-packs dir> src/content/unit-01.json` normalises it into
`src/quest/data/curriculum.json` (es / en / spoken line / unit; only Scripture marked verified is kept).
Nothing is retyped: Spanish, English and verse text are copied verbatim (only a trailing "(…)" gloss on `en` is trimmed).

## Ladder today
A0: «Palabras de mi mundo» (pictured words), unit 1, numbers & time, weather & description, verbs · A1: units 1–8 (team-authored, verified verses).
A2 (6 units), B1 (5), B2 (4), C1 (3), C2 (3): vocabulary in `src/quest/data/draft/a2-c2.txt`, **written and owned by the assistant** (the owner put the assistant in charge of the curriculum).
No native-speaker review has happened and no verses are attached yet (none verified). Corrections welcome: edit the text file and re-run the script.

## How words are practised
- One mastery record per word (Leitner box 0–5) shared by every game. Armor never touches it.
- Picturable words are asked with pictures. The rest are asked as text: hear/read Spanish → pick the English,
  or read the English → pick the Spanish. Options never repeat a Spanish word or an English meaning.
- Weak, due and brand-new words are weighted up in whichever game the child plays next; solid words rest.
- Unlock: 12 words to start, +3 for every word mastered, in ladder order.

## Editing the A2–C2 text
Edit the draft text file (or add packs in the same shape (`words[]` with `id/es/en/say`, optional `scripture`) and append them to `ORDER` in the script), then re-run it.

## Exams
- **Official exams (A0: 41 items, A1: 50 items):** the team-authored `exam-a0.json` / `exam-a1.json`, copied into `src/quest/data/exams.json` by the build script and played by `src/quest/games/exam.ts` under their rules: listening items have no printed caption, verses are heard and read before the blank, pass = total (33/41, 40/50) AND each per-type floor. No hints, no armor effect, a miss never costs a life. Only an official pass earns the 🎓 badge (+50 coins the first time).
- **Repasos (A0–C2):** a quiz race over every word of a band — practice only, no badge.

## Armor tiers (play help only)
`src/quest/armor.ts`: six pieces × 8 tiers (madera, bronce, hierro, acero, plata de la Palabra, plata santa, oro, oro celestial). Perks scale per tier (belt: hints, breastplate: lives,
shoes: slower games, shield: forgiven mistakes, helmet: second chances, sword: coin multiplier + hints). An upgrade needs coins AND a goal that fits the piece
(words mastered, village things touched, perfect games, perfect missions, games played, stars). Perfect games drop treasure chests (coins or a free upgrade).
Armor never changes mastery and is switched off in exams.
