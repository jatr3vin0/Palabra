# Play-test checklist (the merge gate: nothing merges until the owner has played it)

Run: `bun install && bun run build && bun run serve.ts` → open `http://localhost:3000/` (it opens `/quest`).
Best on a real phone on the same Wi-Fi (use the computer's LAN address) — portrait.

## 1. First five minutes
- [ ] Pick boy/girl, tap "Empezar el camino". Do you hear a Spanish voice? Is it clear and kind?
- [ ] Walk the road (tap it). Tap a person with ❗ → dialog is read aloud → "¡Jugar!"
- [ ] Play 3 different games. For each: is it obvious what to do? Is it fun? Too hard / too easy?

## 2. Things only a person can judge
- [ ] Voice quality (Kokoro clips) — any words mispronounced? Too fast/slow?
- [ ] Fairness for a child (ages?): maze ghosts, road traffic, platformer enemies, fishing, slingshot.
- [ ] Touch feel on a real phone: D-pad size, swipes, drag games (sort, match, sling).
- [ ] Does losing feel gentle? Do the hearts/stars/coins feel rewarding?

## 3. The new world
- [ ] Walk to a village sign 🏘️ (e.g. Pantano del Desánimo): touch the mud, the frog, the book. Spoken? Fun?
- [ ] "Jugar con estas palabras" from inside a village.
- [ ] 🎯 Misiones: try a mission, a Repaso, and the official A0 exam.
- [ ] 🎓 Mi camino: A0→C2 ladder, "palabras difíciles".

## 3b. Armor (rags → white robe → Armor of God, 8 tiers per piece)
- [ ] After the Cross scene open 🛡️: six pieces, each with wood → leather → bronze → iron → steel → silver → gold → glorious gold.
- [ ] Each upgrade needs coins AND a goal (words mastered, village things touched, perfect games, perfect missions, games played, stars). Is the goal bar motivating?
- [ ] Upgrade a piece: forge screen, new look on the pilgrim, new perk. Is the visual jump exciting at every tier?
- [ ] Get a ⭐⭐⭐ game for the first time → 🎁 treasure chest (coins or a free upgrade).
- [ ] Gold pulsing ⬆ on the 🛡️ button when something can be upgraded. Perks never touch the exams.

## 4. Learning loop
- [ ] Deliberately miss the same word in one game; do you see it again in other games?
- [ ] After the Cross scene: buy armor, check the perks (extra hint/life…) — they must never change the exam.

## 5. Content review (assistant-authored, not yet checked by a Spanish speaker)
- A2–C2 words: `src/quest/data/draft/a2-c2.txt`; village sentences: `src/quest/villageData.ts`.
- Please correct anything unnatural; re-run `python3 scripts/build-quest-curriculum.py <packs-dir> src/content/unit-01.json` and `bun scripts/gen-voice-clips.ts` for changed lines.

## Known gaps
28 mechanics + 113 missions + 9 villages (target was "50–70 games"); real audio/phone untested by the author; only the test bot has played it.
