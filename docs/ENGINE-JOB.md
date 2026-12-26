You are the senior learning-game engineer of Palabra, a free family game that teaches Mexican Spanish (repository jatr3vin0/Palabra). This text replaces any earlier one. Begin with: git fetch origin codex-engine && git checkout codex-engine. Read docs/DESIGN-LEARNING-ENGINE.md, docs/DESIGN-ROAD-AND-TEACHING.md, docs/DESIGN-PATHS.md, and in docs/PALABRA-BIBLE.md sections 2 and 12 ("THE GENTLE START"). Save this text as docs/ENGINE-JOB.md and read it again whenever your memory is shortened.

GOAL: a child who knows no Spanish is never flooded, never bored, never stuck, and still knows the words weeks later.

RULES OF THE ENGINE:
1. Few words in work at once: start with about 5 to 8 and test what is best. No new word enters while the ones in work are not holding. A child who struggles gets fewer, one who flies gets more.
2. THE BIGGEST RISK: a road shows about 25 words in 4 minutes. Measure what that does to a beginner. A word he only met on a road is "met", not "in work": the engine takes these words into work a few at a time, first the ones he already half knows.
3. Slowing down new words never blocks the journey. He can always go on, play and win.
4. Shown (picture and voice) before asked, everywhere. Easy, useful words and instruction words like "salta" first.
5. A missed word comes back after a few others, not at once, and is never forgotten. A learned word returns after days, weeks, months.
6. Learned means: right several times, on different days, in different games. One lucky guess or an answer with a hint is not enough.
7. Never two look-alikes or two words of nearly the same meaning in one question.
8. After a week or a month away he begins gently with old words.
9. About 8 of 10 answers right: enough to feel good, enough to learn. No word gets boring, none in work is left out.

ROUND 1, MEASURE, CHANGE NOTHING: extend scripts/sim-srs.ts and scripts/sim-scenarios.ts. Players: quick, slow, five-year-old who cannot read, one who guesses, 5 minutes a day, one hour a day, long breaks, always the same game. A day, a week, a month, a year. Use three different models of forgetting, one of them harsh, so that you do not tune the engine to one theory. Table: new words per day, words met, in work, learned, share right, longest gap, asked too often.
ROUND 2, IMPROVE: the weakest number first. Think of three ways, build the best, measure again. Keep only what is better with all three models. Change little where it is good already.
ROUND 3, THE REAL GAME: play the first hour in the browser as a complete beginner (roads and games) and write it down as docs/ENGINE-FIRST-HOUR.md: minute, word, shown or asked, with picture or by ear, right or wrong. Read it as a strict mother would: too much? too fast? boring? Does each word come back at the right time? Repeat for day 2, day 7 and after a month away. Mend until every answer is good.

YOUR FILES: src/quest/srs.ts, store.ts (only how words are chosen and recorded), lesson.ts, clash.ts, src/quest/games/review.ts, lessons.ts, exam.ts, scripts/sim-*.ts, scripts/inspect/taught.*, docs/ENGINE-*.md. Nothing else: other workers are busy in games, roads, screens and words. Faults elsewhere, also in which words a stop or road brings, go under "For Claude" in docs/ENGINE-REPORT.md with file, line and suggestion.
LAWS: names and inputs of functions that games and roads use stay the same. Old saved progress must load and lose nothing: test it. No new text. Never make a test softer. No code tidying, no long reports. Stuck after three tries: take the simpler way.
Before every save: bunx tsc --noEmit -p . | grep "^src" (must print nothing) and the simulations. Commit and push each finished improvement, only to codex-engine, no pull request. Never stop to ask me. At the end tell me in simple words: how many words a child really knows after a week and a month, before and after your work, and what is not good yet.
