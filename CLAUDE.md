# Palabra — rules for any agent or developer working here

* **Read `docs/PALABRA-BIBLE.md` first (the single source of truth) and update it at the end of every work session.**
* **Audit before sending (owner rule, 2026-12-23):** before giving the owner any suggestion, prompt for another builder, or status claim: (1) check every
  file name, number and claim against the actual code or a test run; (2) look for contradictions and for ways a builder could satisfy the words but miss the goal;
  (3) ask whether there is a simpler or more specific fix; (4) say plainly what was not tested. Only then send it, once.
* **Voice standard (mandatory):** every spoken line must be an F5-verified clip. After adding/changing ANY spoken text, run `bun run voice`, then
  `bun run voice:check` must pass before you commit or publish. Details: `docs/VOICE.md`. Never ship a draft Kokoro clip or a missing clip.
* **Quality system (mandatory, `quality/README.md`):** after every change `node quality/run.mjs quick`; before joining or releasing `node quality/run.mjs full`. Only "GREEN" (exit 0) counts; "NOT COMPLETE" counts like broken. Never weaken a check, lower a number in `quality/expected/` or approve a picture nobody looked at to get green.
* **Every repair stays repaired:** first a check that is red because of the fault, then the repair. Enter the fault in `quality/bugs.tsv` and write `Protected-by: <check>` in the commit; what only eyes or ears can judge goes to `quality/HUMAN.md`. A new test belongs into `quality/checks.mjs`; a test outside of that list does not exist.
* Spoken text lives only in `src/quest/spoken.ts` / `corpus.ts` / the word + dialogue data — never inline in components.
* `master` is the released game: Cloudflare shows every push to it to the families. Never merge to it without the owner's approval and a green `npm run check:full`; work on a branch of your own. No model identifiers in repo files or commits.
* Teaching rule: new words are met picture-first (picture + sound), then sound-only, then picture→word, then word⇄English (see `docs/DESIGN-ROAD-AND-TEACHING.md`).
* Pictures: `src/quest/data/pics.txt` then `python3 scripts/build-pics.py`. Emoji ≤ Unicode 13.
* **Learning engine:** games never pick words themselves — they ask `plan()` (src/quest/srs.ts) and report answers with `review()`. Failed words must keep returning until passed; see `docs/DESIGN-LEARNING-ENGINE.md`; re-run `bun scripts/sim-srs.ts` after changing it.

**Do not waste the owner's quota (owner, 27 Dec 2026): "take care not to waste coins and do things effectively, without losing quality".** Look before you run; one combined command instead of five; read the lines you need, not whole files; never do a check twice when nothing changed; no reports nobody asked for; short answers. Never save on quality: every fix is still seen and tested.
