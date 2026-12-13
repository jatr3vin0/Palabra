# Palabra — audit and plan to 50–70 games

Written 2026-12-13 against branch `fix/game-layout-and-build` (tip of `feat/waveA-breakout` + layout fixes).
Everything marked **verified** was run or read in this session. Everything marked **not verified** was not.

## 1. Vision (as understood)

A free, family-friendly RPG based on *The Pilgrim's Progress* where Spanish is acquired by playing, not by lessons.
Every NPC runs a different mini-game. All games draw on ONE shared Spanish word/level record, so a child who is
bored of one game can switch to another at the same level. A pilgrim hero earns clothes, armor and a sword; gear gives
play help (extra life, a hint) and never changes the learning score. Everything on screen is both **readable and spoken**.
Target: 50–70 mini-games. Reused code comes only from audited MIT repos; no third-party art or audio is shipped.

## 2. Audit — what exists

| Area | State | Evidence |
|---|---|---|
| Build / types | Green after fixes (`bun run build`, `tsc` clean for `src/`) | verified |
| Games | 5 playable frames: shooter, scripture/verse, sokoban, road-cross, breakout | verified start + run, no console errors |
| Game layout | Bottom HUD covered paddle / d-pad; canvas off-centre. **Fixed** in this branch | verified before/after screenshots |
| Pilgrim / armor / powers | **Does not exist in code** | grep, no matches outside comments |
| Shared Spanish mastery | **Not built.** Storage has global XP/coins/hearts, a per-word *miss* list, and a per-game level. No per-word mastery record | `src/lib/storage.ts` |
| Game switching at same level | **Not built** | no picker; each frame is launched only by its own NPC |
| Content | **About 100 words** (A0: 3 unit packs of 12–15 words + 8 sign words + `unit-01` with 52 vocab). A1–C2 packs are not on this branch; the A1 exam data is on `feat/exam-a1` | `src/content` |
| Voice | 662 pre-generated clips (by text hash) + device-voice fallback; code is set to device-only. Instant-first design is sound | `public/voice-clips`, `src/lib/voice.ts` |
| Hub / world | Eldoria: ~12,500 lines of a Zelda-style game in an iframe, bridged to the app. Only its title screen was loaded in this audit | not verified beyond title screen |
| Automated tests | **None.** Only ad-hoc scripts in `qa-tmp/` that reference the old team machine | no test runner in repo |
| Legacy lesson screens | `lesson.$id.tsx` + `Exercise.tsx` (quiz-style) still shipped, against the "no lessons" rule | files present |
| Licence hygiene | Upstream repos verified MIT (2 of 3 with LICENSE file). Eldoria: **no LICENSE file in repo** | verified |

### Root causes of "it keeps running in circles"

1. **Copy-paste frames.** Each game has its own React wrapper (`FrameGame.tsx` 2,073 lines, `BreakoutFrame.tsx` 568,
   `RoadCrossFrame.tsx` 560). Breakout vs road-cross differ by ~318 changed lines of ~560, i.e. they are forks.
   One bug appears N times, and fixing it in one place does not fix the others (this is exactly what the HUD bug was).
2. **No contract tests.** Nothing proves a new game speaks, saves, rewards, and exits correctly. "Done" was judged by
   reading reports, not running the game.
3. **Two engines glued by an iframe bridge** (Phaser mini-games in React, Eldoria in an iframe). Every launch, save,
   return and voice call crosses the bridge.
4. **Plan bigger than the foundation.** 70 games, 52 units, cinematic voices, 14 plan revisions — with no armor, no shared
   mastery and about 100 words.

## 3. Target architecture

```
  Hub (village map, React + Phaser)
    └─ NPC → Game Shell (ONE component) → Game Scene (Phaser, one file per game)
                 │                              │ contract: start(words, difficulty, perks) / events
   Mastery store (per word)  ◄── results ───────┘
   Pilgrim store (look, gear, coins) ──► perks (extra life, hint) — never touch mastery
   Voice layer (clip by hash → device fallback)  ◄── every readable string
```

**Game contract** (the thing every game implements; ~6 functions):
`start({words, difficulty, perks, speak})`, events `answer(wordId, correct)`, `finish(summary)`, `pause/resume`, `destroy`.
The **shell** owns: greeting, spoken+written how-to, HUD, hearts, perks UI, reward screen (spoken in Spanish),
saving, exit. A game never renders React or calls storage directly.

**Mastery model** (per word, shared by all games): `new → heard → recognised → produced → mastered`, with
spaced-repetition decay. Games report right/wrong. Armor perks are applied in the *game*, never in this record.
Picker rule: after a session, offer 2–3 other games that can drill the same words.

**Scaling 50–70 games honestly.** Count a "game" as *mechanic + NPC + word-binding + skin*.
Plan ~15–18 distinct mechanics, each reused with different NPC, theme, and word sets. That reads as 50–70 games to a
child without 70 hand-built codebases. Priority mechanics (all have an audited MIT source in the CTO map):
shooter, bubble shooter, road-cross, breakout, sokoban, snake, platformer, memory pairs, maze, invaders,
tower defence, lane racer, bomb toss, hexagon defence, falling-blocks, runner.

## 4. Roadmap (each phase ends with something you can play)

| # | Phase | Deliverable | Exit test (must pass by running it) |
|---|---|---|---|
| 0 | Done | Build fixed; layout bugs fixed; audit | build green, 3 games visibly playable |
| 1 | **Foundation** | Game Shell + contract; per-word mastery store; contract test harness (Playwright) | breakout, road-cross, sokoban run on the shell; the 3 frame files are deleted; one test per game: starts, speaks, scores, saves, exits |
| 2 | **Pilgrim & gear** | Boy/girl pilgrim in rags → white robe → first armor piece; perks (extra life, hint); coin shop | perk changes a game, mastery record is identical with/without perk (tested) |
| 3 | **Hub & picker** | Simple village map with 3 NPCs; "try another game" at same level; remove legacy lesson screens | a child can play → switch game → see shared progress, with no iframe |
| 4 | **Voice pass** | Every readable string has a clip; build fails if one is missing; Spanish voice chosen after listening test | script lists 0 unspoken strings |
| 5 | **Content engine** | A1 word packs built from a schema, validated (no duplicates, level-checked, Scripture verified against RV1909) | validator passes; ≥300 words at A0–A1 |
| 6 | **Waves of games** | Ship 6–8 games per wave, each only after the contract test passes and you play it | wave-by-wave: ~12 → ~24 → ~40 → 50–70 mechanic+skin combos |
| 7 | Story depth | Pilgrim's Progress chapters, milestones (ring, white stone, crown), boss encounters | chapter playable end-to-end |

Eldoria is **frozen, not deleted**: keep it on its branch until the new hub replaces it. Decision needed: reuse it
as the world art, or retire it (see §6).

## 5. Rules for building (so this does not circle again)

- One writer at a time; every change lands with the contract test for the game it touches.
- "Done" means a human-readable screenshot + a passing test, never a report.
- No new game before the shell; no new mechanic before the previous wave is played by you.
- Each port records: source repo, folder, commit SHA, licence, which assets were *not* used. (Pinned SHAs today:
  sausi-7/games `c97ef8b`, prateek121/90s-games `96fdf68`, noowxela/phaser-examples `4b6ac7d`.)
- noowxela/phaser-examples (MIT only in `package.json`) and phaserjs/phaser-by-example (no licence): reference only.

## 6. Open questions for the owner

1. **Eldoria**: keep as the world (needs licence confirmation from its author) or replace with a simple hub I build?
2. **Game count**: is "50–70 mechanic+skin combinations over ~16 mechanics" acceptable, or must each be a unique mechanic?
3. **Voice**: after a listening test of free Spanish voices, which one is the pilgrim-world narrator?
4. **Bible text**: RV1909 (public domain) stays primary until you pick a modern text.
5. **Where it lives**: hosting for the public site and who is allowed to play-test.

## 7. Known gaps in this audit

- Eldoria was only loaded to its title screen; its in-game quality is unknown.
- Audio output was not heard (headless browser); spoken-line coverage was not measured.
- Shooter and verse games were not played beyond launch.
- `shooter/space-waves` (game #11 in the CTO map) does not exist upstream.
