# The 40 El Camino paths inside the app

**What the player gets:** the road between two stations is a real path game. Three or four times per path a *light portal* opens: the hero runs through a tunnel of light, hears a word, and steers into the gate with its picture. Right: a heart, or 5 coins when hearts are full. Wrong: a heart is lost and the right picture is shown large. Then the path goes on, and it waits until the player touches it.

## Who owns what
| Part | Where |
|---|---|
| Levels, art, path words, word cards, portal scene | branch `path-doors`, `road-game/camino/` (`host.ts` is the only door in, `portal.ts` the portal) |
| Built file used by the app | `src/quest/paths/road.gen.mjs` — never edit; `bash scripts/build-paths.sh <path-doors checkout>` |
| Translator to the ONE engine, voice, sound, armor | `src/quest/paths/link.ts` |
| Screen: canvas, hearts, progress line, buttons, loading, pause | `src/quest/paths/PathGame.tsx` |
| Which paths are open in the app | `LIVE_PATHS` in `link.ts` (now 1, 3, 20; the other stretches keep the platformer run) |

## Rules
1. **Portals never choose words.** `gate()` asks the engine (`pickWords`) over every pictured, recorded word that is unlocked or already met. The path's own 24–25 words come back in a portal only when they were missed more often than known.
2. A word missed at a portal returns later in the same run, never at the very next portal.
3. A word never met before is shown and spoken first (`markSeen`, not scored).
4. Path words match the app's **by spelling**: 327 of 976 have another id in the path pack.
5. Falls, crashes and skips are not word mistakes and never reach the learning engine. An answer after a hint counts as assisted.
6. Only recorded clips are spoken. `data/path-lines.json` (copied by the build script) puts every path line into `voice:check`.
7. Purse: 15 + a fifth of the path's coins, at most 60 (the spoken "Ganaste N monedas" goes up to 60). First win of a stretch: +25 and the road opens.
8. If the 3 MB path file does not arrive (error, or 25 s), the platformer run opens instead. It is fetched only when the player reaches a gate that needs it.
9. In the background the path pauses and waits for a tap. Leaving destroys it.

## Why this way (weighed first)
- **Connection:** page in a frame / separate page / rewriting the paths / running them inside the app's loop / *own layer plus translator* → the last: one save, one voice, one engine, and 40 tested levels stay untouched.
- **Words:** pop-up cards / geometry inside 40 levels / a chaser / orbs while running / *a portal scene* → the last: same quality in all 40, action instead of a quiz, cannot break a level.

## Known limits
- Leaving a path loses its progress; there is no mid-path save.
- In paths 11, 14, 17, 19, 20, 27, 35, 36 one stop falls on the big challenge, so there are 3 portals, not 4.
- The girl hero has little art of her own in the paths.
