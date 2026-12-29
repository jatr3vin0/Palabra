# STATUS: IN PROGRESS

- Worker 4 · reliability · branch `codex-test-4`
- Starting code commit: `cb5114313fc8811db2dae185b7e0b58c53b890fd` (path-link). Final code commit: pending.
- Findings: 25 numbered (plus 3 found by reading). Verified repairs: 0 so far.
- Outstanding critical problems: 1 (progress replaced when the second store answers late), 2 (copies overwritten by a poorer state), 3 (one damaged entry = dark page for good).
- **ARTWORK AND RECORDINGS REQUIRED:** none so far.
- **ACTION REQUIRED FROM CLAUDE:** none yet; do not integrate before READY FOR CLAUDE.

Original report: `docs/TEST-REPORT-4.md` on `codex-test-4`.

## Ownership (so that nobody repairs the same thing twice)

I am changing these production files now:

| Files | Why |
|---|---|
| `src/quest/box.ts`, `keep.ts`, `players.ts`, `Start.tsx`, `quest-main.tsx`, `engage/state.ts`; in `store.ts` only reading/writing of the entries (lines 1–110, 500–530) | storage, copies, two windows, damaged entries |
| `scripts/pwa/sw.js`, `scripts/pwa/add.sh`, `quest.html` | updates, offline |
| `engage/daily.ts`, `engage/rewards.ts`, `engage/director.ts`; in `QuestApp.tsx` only `settle`, pending chests, `giveGear`, daily gift; in `EngageUI.tsx` only limit and PIN | gifts, chests, clock, daily limit |
| `src/lib/voice.ts` (loading of the list only), `pictos.ts` (retry and memory only), `Meet.tsx` (question by ear without sound; waiting for pictures) | sound and pictures that do not come |

Same defects as in the report of `codex-test-4b`, repaired here: 4B-09 (= my 6), 4B-05 (= 13), 4B-02 (= 7), 4B-06 (= 12), 4B-07 and 4B-08 (= 23).
**Not** touched here: 4B-01, 4B-03, 4B-04 (`engine.ts`, `games/exam.mts`, `engage/mastery.ts`), and everything of Workers 1, 2 and 3.
