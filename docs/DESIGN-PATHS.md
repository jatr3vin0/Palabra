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

## Full frame, coach and director (all 40 paths, one place)
| Part | Where |
|---|---|
| Full screen both ways, camera that keeps the hero clear of the buttons | `host.ts` (`view`), `side-view.ts`, `scene.ts` |
| Transitions: a circle closes on the hero and opens on the new scene, or a glide | `director.ts` |
| Spoken instructions; a line without a clip is not shown | `coach.ts` + `COACH.json` (recorded lines) |
| **Melt:** the story picks the scenery, so the world could flip in one frame (a beaten monster, a changed task). When the story state changes and the picture jumps, the old view melts into the new one | `host.ts` (`melt`) |
| **Safe arrival:** after a portal, a door or an iris nothing can take a heart for 1–1.6 s (light-blue ring) | `host.ts` (`shelter`), `armor.ts` (`halo`) |
| Thumb buttons, top bar, sideways layout | `PathGame.tsx`; for the 55 games `games/screen.ts`, `padStart.ts`, `dock.ts` |

Before opening another path: record its coach lines, run the inspector upright and sideways, and get `CUT` = 0.

    QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/games.cjs p 0/2 & QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/games.cjs p 1/2 & wait
    QUEST_URL=http://127.0.0.1:8150/ PATHS=<path-doors checkout> node scripts/inspect/paths.cjs 2 p /tmp/pics 1000

`paths.cjs` saves the two pictures of every `CUT` as `cut-<frame>.png`; a long path is checked in pieces with `START` and `COUNT`.

## The whole glass, sideways too (55 games and every screen of the app)
Owner: "sideways takes all the screen like any other game". One rule, one place:
| What | Where |
|---|---|
| `stage`: what the player can see, in board units (`l r t b`). Backgrounds and loops run from `stage.l` to `stage.r`, never from 0 to 720 | `src/quest/stage.ts` |
| Games: the action stays between the thumbs, the same sharp world goes on to every edge under the buttons | `games/screen.ts` |
| App screens (title, road, village, results, menus): one true scale for the world and what is written on it | `full.ts` (`fullView`, `fitGlass`) |
| Every menu sits on one card that measures itself: narrow and centred if it fits, two columns if not; lists get more columns and a ✕ that stays in reach | `Card.tsx` |
| The road map runs left to right sideways | `map.ts` (`spot`) |

Weighed: stretching the picture (everything fat) / blurred copy at the sides (looks cheap) / bigger zoom (cuts the game) / a second layout per game (55 times the work) / *one stage that every game draws to its edges* → the last.
New buttons: at least 88 board units (44 px on the phone).

    QUEST_URL=http://127.0.0.1:8150/ node scripts/inspect/screens.cjs l /tmp/pics    # 24 app screens; p = upright

## Why this way (weighed first)
- **Connection:** page in a frame / separate page / rewriting the paths / running them inside the app's loop / *own layer plus translator* → the last: one save, one voice, one engine, and 40 tested levels stay untouched.
- **Words:** pop-up cards / geometry inside 40 levels / a chaser / orbs while running / *a portal scene* → the last: same quality in all 40, action instead of a quiz, cannot break a level.

## Known limits
- Leaving a path loses its progress; there is no mid-path save.
- In paths 11, 14, 17, 19, 20, 27, 35, 36 one stop falls on the big challenge, so there are 3 portals, not 4.
- The girl hero has little art of her own in the paths.
