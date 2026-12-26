# Palabra playtest

Open a film's HTML file locally with its WebP sheets beside it. Each caption covers the time until the next frame. “Solve” is the game's own helper. Road inputs come from recorded runs. These are browser checks, not a child's playtest.

## Before · upright / sideways seconds

See app/before-p.html and before-l.html. All 2,851 frames opened in WebKit. No overlapping media among 878 plays. Every early stop is marked “cut” (20 / 12). Boredom and confusion below are risks inferred from the films.

- 0–3 both. Read two similar buttons and a title. 3–13 / 3–15. Guess how long to hold the arrows. The star clips sideways.
- Card runs start at 13, 431, 449, 560, 683, 1182, 1269 / 15, 445, 543, 667, 897, 1393, 1480. Wait to hear, read a gloss, guess similar gestures, then pick from small pictures. Fast taps truncate names.
- Roads 26–430 and 698–1110 / 27–436 and 912–1321. Orders before lessons, repeated long stretches and abrupt switches to word gates. The sideways driver reused a stale road at 680–896 and reentered with the same save. Exclude that delay.
- Game introductions at 462, 573, 642, 1112, 1190, 1282 / 458, 557, 625, 1324, 1401, 1493. Read or infer the green arrow. Six rounds of 36–85s. Tiny targets in planes and stones, sequence recall in Simon, reading needed in phrases and letters.
- Results at 430, 533, 641, 683, 1110, 1180, 1268, 1373 / 436, 529, 625, 666, 1321, 1392, 1479, 1579. Crowded grid, competing buttons, chest underneath. Taps intended for the chest hit replay or the game picker. Extra taps recovered the same player.

## Opening

The default boy floated above two tiny choices. Choosing a pilgrim and closing before Start skipped the title on return. Now either full-size pilgrim can be tapped, the choice comes to life and saving waits for Start. The welcome was immediately interrupted by derecha. The first instruction now has the voice to itself. The phone still needs a gesture before it can speak.

## For Claude

- The market shuffles each pair separately from the road seed. The saved inputs can stall at agua or lago, and the stone at piedra now needs Action. The film driver matches the recorded layout and presses Action. Please update the reference replay. No evidence of a blocked manual route.
- One sideways start showed controls on a blank road before the first draw. Preloading the paintings during departure removed it in both final films. Check the road canvas on slow connections. The media probe still flags short road segments, including salta and sigue upright. Some flags are buffering within one clip.
- The legacy 60% rule in store.ts can offer the next road with fewer than three wins. Neither new player triggered it. The app continues to respect that saved progress.

- WebKit fails keep.cjs “the phone is full” with a zero-length event diary, on both the original and revised build. At full capacity keep.ts has no diary space to reclaim. Chromium passes all 23. Check actual writing and recovery on a full iPhone.

- The engine reserves two order slots per ordinary road lesson. The first entry in roads-teach.json lists 16 orders and 25 words but omits both desvía and alto. Introduce later cues as they come up on the road.
- On the third road the recorded controls repeatedly stalled at a ladder with “piedra”, and at a door with “agua” on reentry. Check the replay against the current physics. This does not establish a defect in manual play.
- Immediate reload during music startup intermittently reported teller.mp3 access control in WebKit. Same test passed unchanged on repeat.
- Eight baseline TypeScript errors are outside src in serve.ts and vercel-entry.ts (server build and Bun types).

## First controls

A quick tap stalled at the first star for over 6.5 seconds before the fix. Each lit arrow now completes its own move. The star stays below the top edge when turned sideways. On the original build, skipping at “derecha” credited all seven words. Credit now follows each completed control or spoken card. Leaving during the next card and reloading brings it back before the quiz. Skipping the final instructions adds no words. Checked both ways in both browsers.

## New words

“Gira” vanished before the recording ended under repeated taps. Cards now wait for their painting, accept an early tap once and finish the recording before advancing. A quick answer also waits for the question. Delayed picture sheets and seven rapid taps passed in Chromium and WebKit, both ways.

## Journey

Kept the winding landscape over a list or carousel. The top row tracks 40 roads. Selecting a distant place still offers the current game or road. The castle appears at Palacio after Leones. Existing upgrades between the Cross and the palace are still available in the armor view. Turning the phone recenters the selected stop.

## Armory

Alternating two outfits showed an open hand through the sword. One tap now holds the full preview, a second restores the equipped piece. The highlight follows the painted grip. The metal no longer flashes white across the face. WebKit rotated in place for all nine outfits on each pilgrim. All 36 views and 18 empty-purse saves passed. See app/outfits.webp.

## Palace

The first approach always passes the chained lions. Leaving the gate early keeps that scene for next time. The sideways caption moved off the chains. The pilgrim walks past the bell toward the armory.

## Rewards and results

A win rendered two pages at once. Now the chest comes first, then the result and next step. Its draw is saved on opening. Closing the game before or after that tap restores the same chest, then returns to the journey. Ten taps, two reload points, two browsers, both ways. The seeded daily fixture bypasses the normal welcome recording. The reward values are unchanged.

## Villages

The sideways entrance cut off the first row. A star now picks out one discovery. Taps immediately animate and save the object. Walking through mud no longer repeats its line every 1.4 seconds. Both engines tapped all 81 objects across nine villages, rotated, reloaded a partial search and checked the existing eight-coin award once per village.

## Settings and parents

Two taps in the same place erased 777 coins in a disposable profile. Confirmation now blocks the background, defaults to Back and expires. After a parent sets a PIN, both erase options require it. Both orientations and both browsers kept the save, rejected a wrong PIN and accepted the right one after turning the phone.

## Album

The album now starts at the most recent stop with collected cards. Tap a picture to hear it. Empty sets show the chest instead of thirty blank slots. Tested the longest word, 2,500 and 5,000 known words, both orientations, leaving and returning, and closing mid-game. The save survives. An unfinished round starts over.

## Stops

Three paintings replace the wall of locks. Green points to the next game or the open road. Tap the rewind control for earlier levels. Checked all 41 stops at 0, 1, 2 and 3 wins in both browsers and both orientations. The first sideways run caught the map controls over the station header. Both now clear those controls while a page is open.

## Arrival

The station name interrupted the next lesson. The walk now starts with the announcement. A fast tap can no longer start the lesson mid-walk. Both arrival films finished all seven clips.

## Other games and side pages

Larger paintings identify the four game choices. Entering one no longer puts the game title in the lesson queue. The league, missions and progress screens still depend on reading. A seeded story page may omit the introduction normally played during travel.


## First hour

app/hour-p.html uses one real-time browser profile on the reward build (before later fixes). 3,600 seconds, 4,369 frames, 910 clips, zero overlaps, 21 cuts. Both roads and six wins by 22:32. The third road could not be cleared by the replay. Returned to the swamp, found all nine objects, played the visitor challenge and continued through other games. 21 game endings including retries. No progress was injected.

The follow-up lesson now asks the same engine for its usual road cards after the four controls. It adds gira and corre before the first run. Later cues still need road support.

The revised first five minutes reach the road at 39.5 / 39.2 seconds. All 239 plays finished without overlap or early stops in these runs. See app/first-five-p.html and first-five-l.html.

Seven early stops in the hour were result totals. Short praise now finishes. Tap the coins for the number. Village wins point home and standalone adventure wins point to the next level.

Adventure now opens at the first unfinished level, with eight painted landscapes. Tap a world to hear its name. Play waits for the last syllable. Back cancels the queued tap.

## Still wanted

- Pictures of the pilgrim dodging and stopping, plus a picture cue for each mission goal. The narrator already has “desvía” and “alto”.
- Short recorded explanations for league rank, mission targets and progress totals. The first word of each lesson should have the voice to itself.

## Picture-first pass

[League](app/compare-league.webp) opens with medals, a portrait, weekly points and the gap to the next pilgrim. The ghost opens the names and earned titles. Play goes to the next game or road. Checked first, fourth, hidden last place and competition off in both browsers, both ways.

[Missions](app/compare-missions.webp) starts on an unfinished game. Choose a painting, choose a topic and press Play. The notebook and cap separate practice from official exams. Both browsers reached all 217 choices across 55 games, seven reviews and five exams. The first grid clipped a row sideways. The paged grid fits.

[Progress](app/compare-camino.webp) puts the child on a trail from A0 to B2. The books open unit counts and recorded verses. The rewind button opens difficult words. Roads and learned words have separate bars. Checked all five levels and eight difficult words. Browsing changed no learning records.

[Sentence train](app/sentences-p.html) now shows the whole recorded line in order before the child can answer. The first runs exposed “a”, “esa” and “sobre” inside unshown sentences. Leaving a lesson could also stop the first recording. The new test skips the directions, rotates the phone, taps and presses Enter during two examples and checks the recording actually ends with the card still visible in Chromium and WebKit.

## Three more changes after reviewing the films

[Album](app/compare-album.webp) · [Collected cards](app/compare-collection.webp). A shelf, a single-card carousel and an enlarged card with a page of choices were the options. The last keeps the other pictures in sight. Replaced the empty white list with a chest, a spoken ink demonstration and Play. Checked eight quick craft taps, a reload, a rotation and the longest word. The price stayed at ten ink.

[Bakery](app/compare-bakery.webp). Tried the idea of a menu, a recipe and a supper tray. The tray puts Charity behind the food in the palace kitchen. Tap a food to hear it. Pay with its coin button. A check appears in the basket. In both browsers an empty purse and repeat taps were safe. All three cost 35 together. After a reload the first game got one extra heart, hint and shield. The second got none.

[Settings](app/compare-settings.webp). Considered folding groups, a carousel and a picture board. The board keeps the four switches visible. Bars show how much English help remains. The music switch uses the actual on and off clips. The first sideways film caught Done covering the controller. Moving Done to the top fixed it. Credits open under ⓘ. Tested wrong and correct PINs, repeated taps near Delete, rotation and reload.

### Full armor

[Whole outfits and enlarged grips](app/armor-fit.webp) · [Boy upright](app/armor-boy-p.html) / [sideways](app/armor-boy-l.html) · [Girl upright](app/armor-girl-p.html) / [sideways](app/armor-girl-l.html). The fingers close around the hilt. The blade clears the boots, all six pieces fit and no buttons cover the hero. Checked 72 combinations of pilgrim, tier, orientation and browser. No gear changes needed. All 24 names played to the end when heard in turn. Fast selection can replace a queued name.

## Fresh skip runs

[Upright](app/skip-hour-p.html) / [sideways](app/skip-hour-l.html) · 3,604 seconds each on 3dc00fdb with the sentence fix. These replace an interrupted portrait recording. Each started empty, skipped every optional lesson and completed two roads and six games. The third road replay stalled again. We returned through the map to play more without advancing either save.

| Phone | Skips | Quiz, gate and game prompts | Missing introductions | Early audio stops |
| --- | ---: | ---: | ---: | ---: |
| 393 × 750 | 8 | 186 | 0 | 18 |
| 741 × 323 | 7 | 226 | 0 | 12 |

Each target had appeared and a matching recording had finished before the question. All tracked road tasks had previews. No overlapping voices in 2,225 plays. The audit does not cover every spoken road direction. See “For Claude” above. Replayed 12 distinct train sentences at slow speed in both browsers, both ways. The examples stayed up through the last syllable.

To repeat, serve a static build, set QUEST_URL and run app-film.cjs with SKIP=1 HOUR=1 QUICK=1 for p and l in separate output folders. Pass both folders to app-prompts.cjs with COMPLETE=1 and to app-phrase-replay.cjs. All three scripts are under scripts/inspect.

WebKit opened all 81 films, including 7,746 frames from these two runs. The largest file was 214,124 bytes. Ten browser regression suites passed on the final static build.

## One journey to place four

Before, results bypassed the place and the next button changed colour and meaning. Now the hero walks in, one lamp shines for each win, and the third opens the gate. Stars show score. The green button points to the next game or road. Losing lights nothing. Leaving and returning tomorrow keeps the same step.

Compare app/connections-before-{p,l}.html with app/connections-{p,l}.html. Full runs are app/four-places-{p,l}.html. Two fresh Chromium saves reached Aldea de la Moralidad in 30m52s and 31m07s. Each ran three roads, won three games twice and stopped with the next game ready. Recorded controls and game solvers, real clock and media, no progress injected. Repeat with TRIP=1 QUICK=1 and app-film.cjs, then app-sheet.cjs with @changes for the short version.

4,493 frames and 1,284 media playing events, zero overlaps. The two sideways ¡Excelente! fragments were one start and one end in the voice log. WebKit opened all 87 sheets. Chromium and WebKit passed rotation, retry, mid-game exit, next-day reload and gate checks. Both phone layouts passed screens and bare. No physical iPhone or child playtest.
