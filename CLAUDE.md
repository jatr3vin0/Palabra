# Palabra — rules for any agent or developer working here

* **Read `docs/PALABRA-BIBLE.md` first (the single source of truth) and update it at the end of every work session.**
* **Voice standard (mandatory):** every spoken line must be an F5-verified clip. After adding/changing ANY spoken text, run `bun run voice`, then
  `bun run voice:check` must pass before you commit or publish. Details: `docs/VOICE.md`. Never ship a draft Kokoro clip or a missing clip.
* Spoken text lives only in `src/quest/spoken.ts` / `corpus.ts` / the word + dialogue data — never inline in components.
* Never merge to `master` without the owner's approval; work on `palabra-rebuild`. No model identifiers in repo files or commits.
* Teaching rule: new words are met picture-first (picture + sound), then sound-only, then picture→word, then word⇄English (see `docs/DESIGN-ROAD-AND-TEACHING.md`).
* Pictures: `src/quest/data/pics.txt` then `python3 scripts/build-pics.py`. Emoji ≤ Unicode 13.
* **Learning engine:** games never pick words themselves — they ask `plan()` (src/quest/srs.ts) and report answers with `review()`. Failed words must keep returning until passed; see `docs/DESIGN-LEARNING-ENGINE.md`; re-run `bun scripts/sim-srs.ts` after changing it.
