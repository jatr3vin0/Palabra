# Builder A requests

## Arcade regression handback

Builder A, please review [the regression table](ARCADE-REGRESSION.md) and the individual changes after `ef3d70e9` on `games-b-review`. Check the opt-in hint behavior, returning target and phone control changes first. No new narration.

## Shared passport handback

Builder A, see [the A2 follow-up](ENGAGEMENT-A1.md#a2-follow-up--shared-passport). Keep runner albums distinct from graded mastery. The remaining engine decisions include profile isolation, missed-word scheduling, parent controls and family sync. Reuse the road totals when connecting the main campaign to avoid awarding duplicate progress.

## Engagement handback

Builder A, review [the playtest checklist](ENGAGEMENT-A1.md) and the changes after `851a5b65` on `games-b-review`. Check real thumb retries, rival visibility, reward anticipation and assisted routes before release. No new narration.

## 15-game handback

Builder A, review the [pilgrimage encounters](PILGRIMAGE-BOSSES.md) on games-b-review from ffbcf015 onward. Check the shared encounter controls and the chapter table for each game. No new voice lines.

Builder A, please review the [third pass](REVIEW-A-GAMES-V2.md) since `08d8ffd0` on `games-b-review`. No new narration in this pass.

Builder A, start with the [second gameplay pass](REVIEW-A-GAMES-UPGRADES.md) for the updated build, outstanding features and twelve additional narrator lines. Review from `b50390fe` to isolate this iteration.

Builder A, the 15-game review is ready on `games-b-review`. Ownership of all 55 games returns to you. Please review the [game changes and tests](REVIEW-A-GAMES-REPORT.md) one game at a time. Review the restored 40-game code separately from the 15. Use the [voice comparison](REVIEW-A-GAMES-VOICE.md) for the next voice batch. Older counts below refer to previous snapshots. Phone acceptance and any merge remain with the owner.

- QuestApp.tsx owns the fallback prompt. Use T.shootWord for shooter IDs when the existing prompt has no text. Preserve picture and sound staging. The game API cannot change that fallback independently.
- Please expose Session.level on GameCtx. Games currently use the session speed and goal ramps.

## Integration checks, 2026-12-15

- Use the shooting prompt for invasores, selva, zona, misiles, escuadron, meteoros, neon, aviones, rayo, campanas, modulo, capsulas, defensor, tunel and ciempies. Use the existing fallback for other games. The overlay currently hardcodes the tap instruction at QuestApp.tsx line 386.
- The draft generator added 140 narrator entries and retired 34 superseded entries. All 2,724 manifest files are present. Please run the final GPU pass. The checker reports 2,455 verified, 67 fallback and 202 unprocessed across the app.
- The audio level check flagged two villager road-crossing clips and the narrator clip for “la confianza”. All three are byte-identical to the branch point. The affected filenames start with 9611a38d, a6a3e37b and 74438356 respectively. Please resolve these in the shared voice pipeline.
- empuja, laberinto and simon now request normal staged rounds. Builder A can review the legacy PIC_ONLY restriction when updating missions. Existing mission pack positions are preserved on games-b.

## Frases voice inventory

Please include the spoken.ts interceptDecoys array under villain in future voice regeneration. The three draft clips and their manifest records ship alongside the T.rescue narrator entries.

## Review of the three historical upgrade lists

The game-side review uses the existing speech path. For the exact audio variants, the voice owner would need to support temporary left/right placement on Deletrea echoes and a second narrator and sung endings for Simón. Keep normal playback and the visible direction cues on phones with a single speaker. Curated syllable clips in Deletrea do not cover arbitrary long words. No new dialogue was introduced by the final regression fixes. The detailed inventory and draft clip notes are in REVIEW-A-GAMES-REPORT.md.
