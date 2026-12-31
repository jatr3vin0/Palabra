# JOB: join the 3D games with the live game (for the worker of `codex-worlds-3d`, when the games are finished)

Looked at on 31 Dec 2026: everything of the other worker (40 light roads, repairs, 15 pictures) is in `master` = the live game. `codex-worlds-3d` began at `47ac04ba8` and lacks the five commits after it, up to `d0261626c`. A trial merge of `cf8e0bda0` with `palabra-final-review` had conflicts only in `docs/FINAL-REVIEW.md` and `docs/PALABRA-BIBLE.md`; all program files merged by themselves. That does not prove they work together: that is what the tests are for.

1. Commit and push your work. `git fetch origin palabra-final-review`, then `git checkout -b palabra-3d-final` from your finished branch and `git merge FETCH_HEAD` (it holds `master` and the newest papers). Do not rebase, never force.
2. In the two papers keep both sides. In program files nothing of `master` may be lost: the light roads (`src/quest/paths/**`, `src/quest/speed.ts`, `scripts/inspect/speed.cjs`), roads 12, 18 and 33, Deletrea, the 15 pictures, and every row of `quality/bugs.tsv` (two bugs with one number: give yours a new one).
3. The 3D games replace the old versions in every level and on every route; the 13 other games and the 40 roads stay as they are in `master`. A 3D game that is not good enough keeps its old version and goes on a list for the owner.
4. Check: `python3 scripts/voice-check.py --strict`, `node quality/run.mjs full`, the speed test of all roads and all 3D games, the old iPhone engine, an old save with progress opened in the new version (no coins, words or armor lost), offline, upright and sideways. Repair until green. Look at pictures of at least ten games and five roads with your own eyes.
5. Push `palabra-3d-final`. Give the owner its preview link and a short report: what is joined, what is red or not proven, commit number.
6. **`master` only when the owner has tried the link and writes "publish".** Then fast-forward `master` to exactly the tested commit, wait for Cloudflare, open the live page and check that the update button appears and an old save opens.
7. The secret world (`codex-secret-world`) is not part of this.
