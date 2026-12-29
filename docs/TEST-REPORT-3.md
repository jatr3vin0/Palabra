# Palabra • Worker 3

Base `cb5114313fc8811db2dae185b7e0b58c53b890fd` • codex-test-3 • built static from a clean archive with frozen Bun lock • loopback 8213.

## Initial risk for a child
A quick tap or touching a star passes the lesson. At the house the same tap stalls. The same left/right pad then selects pictures. In [this round](test-evidence-3/blind/170.jpg) pressing right for the right-pointing sign on the left costs the last heart. Follow-up trials with a 900 ms pointer hold moved the player into the left lane on both WebKit and Chromium.

[Timed observations and linked screenshots](test-evidence-3/blind/index.md) • [Unedited impressions](test-evidence-3/blind/notes.md) • [elapsed ms and input log](test-evidence-3/blind/timeline.tsv). Each number maps to the matching three-digit JPG. Linux WebKit, fresh 375 × 667 touch, no audible output to reviewer, 902 real seconds. Script issues only individually chosen taps, waits and screenshots. No source, walkthroughs or game state consulted.

## Highest child impact

Numbers below link to the [blind timeline](test-evidence-3/blind/timeline.tsv). The device for B1–B10 is portrait WebKit at 375 × 667 CSS px. All code locations are under `src/quest/`. Each row gives the reproduction, effect, probable owner, preferred correction and two alternatives. All ten can reuse the present pictures.

|Rank and severity|Screen and evidence|Child's experience and scope|Recommended change|Two alternatives|
|---|---|---|---|---|
|B1 High|[First sign after waiting](test-evidence-3/blind/170.jpg) → [answer](test-evidence-3/blind/171.jpg) → [loss](test-evidence-3/blind/172.jpg). Path 1 section 0, third entry|Wait near house for paired exercises, answer until derecha appears on left, press right. One heart disappears. A learner who follows the direction can be penalized. The side varies. `paths/link.ts` pair uses position() independent of meaning. `paths/road.gen.mjs` waitForChoice maps input to screen index. Shared wherever direction art enters the pair.|During choices replace arrows with two identical unmarked touch pads directly below cards, linked by shape. Keep tapping the pictures.|Accept a swipe to select with explicit confirmation. Or exclude direction words from lateral choices and practice by movement.|
|B2 High|[Lesson](test-evidence-3/blind/006.jpg), [house](test-evidence-3/blind/034.jpg), [after 25 taps](test-evidence-3/blind/047.jpg), [arrow setting](test-evidence-3/blind/155.jpg). Path 1 section 0|Tap rather than sustain. Demo awards a star. A tap on the house jumps. At the house arrows released within one physics step make little or no progress. Waiting can interleave a quiz then return to the house. `Meet.tsx` reach and `paths/PathGame.tsx` slide/lift, three zones on both opening roads. This is a tap/hold mismatch. The automated taps have very short dwell.|Teach a sustained press on a miniature road before the house. Animate a filling ring until the lane is reached.|Latch a quick tap to one lane. Or show a thumb held down until the avatar moves beside the house.|
|B3 High|[Door or left](test-evidence-3/blind/016.jpg), [six options](test-evidence-3/blind/058.jpg). Opening Find and path 1 backpack|Unavailable sound leaves no way to identify the prompt from the screen even after replay. The pictures themselves are excellent. `Meet.tsx` find and recap have a shared audio dependency. This is an accessibility limit, not evidence of a broken recording.|Offer optional show-and-match practice when replay fails. Keep assisted practice separate from listening scores.|Offer captions to readers. Or pause and provide a sound test and resume.|
|B4 High|[Correction](test-evidence-3/blind/063.jpg) → [same seats](test-evidence-3/blind/064.jpg) → [different correction](test-evidence-3/blind/065.jpg). Path 1 recap after X and gate|Miss, wait, then touch what was just taught. The next word has already started, so the child can be wrong again. `Meet.tsx` appends a miss to the queue then advances after speech plus 520 ms. Applies to every recap with unchanged seats.|Have the child match the correction once before advancing, without credit.|Fade to a new prompt with a visible beat. Or keep a small previous-answer chip and visibly reset the speaker.|
|B5 High|[Almost](test-evidence-3/blind/173.jpg). Path 1, section 0|Lose three hearts after four words. Empty stars, +0, a full 4/4 star meter and a flag 6 compete. `paths/link.ts` uses all.length for both progress and goal. `ResultPage.tsx` shows that ratio on every road loss with words. The flag is a separate rival count.|Show a path-distance meter with a fire or finish icon and keep the practice count on the cards.|Show first-try correct / attempts. Or remove the meter on loss and point to one retry goal.|
|B6 Medium|[Retry](test-evidence-3/blind/177.jpg) and [re-entry](test-evidence-3/blind/136.jpg), path 1 before first fire|Exit twice and take green action or retry a loss. Seeing the backpack again feels like lost effort. A small initial fill is easy to miss. `QuestApp.tsx` startPath, `Meet.tsx`, `pack.ts`.|Make the saved portion and the next missing item explicit with occupied slots.|Show one retry card before retaking control. Or offer practice again separately.|
|B7 Medium|[First exit](test-evidence-3/blind/048.jpg), [lock](test-evidence-3/blind/102.jpg), [road card](test-evidence-3/blind/051.jpg). Stop 1 map|X during road returns to a glowing town, highlighted barrier and unlabeled bread-like landmark. Tap village scenery or person, then locked stop. Only the lock gives useful feedback. `QuestApp.tsx`, `map.ts`.|Animate a single short trail from the current town to the barrier then to the destination.|Dim decorative people. Or echo destination art in one large start button.|
|B8 Medium|[Armory](test-evidence-3/blind/119.jpg) → [boots](test-evidence-3/blind/121.jpg) → [lock](test-evidence-3/blind/122.jpg). Stop 1|Tap portrait, boots, hammer. Outfit and face change, tiny English and turtle 5% are hard to interpret. A message names a distant cross while the ribbon shows a gate. The heading fades into the window. `Armory.tsx`, `armoryStage.ts`.|Use a trial indicator, dark title plate, and a picture of the next attainable step at the lock.|Show a ghost equipped comparison. Or animate the effect in a two-second demonstration.|
|B9 Medium|[Progress](test-evidence-3/blind/104.jpg), [levels](test-evidence-3/blind/106.jpg), [review](test-evidence-3/blind/112.jpg). Stop 1|Tap A0 after two runs. 0%, 0/300, 0/40, 0 and 5 are difficult to reconcile. Rewind opens hard words. A floating explanation intrudes on a card. `ProgressPanel.tsx`, `Told.tsx`.|Show the five familiar pictures and next achievable task first, move totals behind details.|Label counters with short spoken captions. Or animate one familiar word into its correct bar.|
|B10 Low|[Empty arches](test-evidence-3/blind/001.jpg) → [portraits](test-evidence-3/blind/002.jpg), [fish](test-evidence-3/blind/183.jpg). Launch|Open cold or choose a new animal. Empty shadows appeared at 1.9 s, photos filled by 5.8 s. An early tap after switching did not select. Timing varies by machine. `QuestApp.tsx` Title, `WhoPlays.tsx`.|Show portraits and choices together after both decode.|Use an existing idle pose while loading. Or retain the animal until the first frame is ready.|

## Intent and evidence boundaries

The first ten minutes are frames 001–153. The observations continue through first loss, restart and a second profile. These are expert role-play reactions, not a study with children. The child can ignore the pad entirely by tapping stars (188–193). The lessons show the meaning by motion beautifully. That permissiveness weakens the transfer to a held pad. Automatic correction is generous in Find (023–024) but visually indistinct in recap. Reading order happened to work once (076–084) and failed on reopening (136–149). No claim of a predictable answer order.

The standing rules and roadmap in Bible §§2, 3, 5, 6, 8, 12 and 17 favor consistent controls, audible cues, a picture-first introduction and repeatable travel. Compare B1–B4. The live app takes precedence over older descriptions of the roads and girl art. The armor lock is intentional. The six previews really do work (119–130). The route and progress counters track different goals. The issue is communicating them. FAMILY-YEAR reports previous fixes to last-card retries, repeated hops, campfires, losing and post-city play. Those reports and the APP, PATHS and JOIN reports are context only. No previous pass counts here.

### Method

- The frozen build passed the packaged word check. Linux WebKit via Playwright, no Safari binary, Apple simulator or physical device. Browser bars, notch, hardware mute switch, real thumb occlusion, haptics, thermal load and VoiceOver remain separate. All references to phone models mean viewport analogs.
- The generated road header and origin/path-doors agree at `d043dc69d1af55f14393c6a8424412f42eacaece`. No external replay or artwork used. paths.cjs and road-film use recorded platform controls, direct starts and modified media. road-monkey drives random actions. road-squeeze launches a separate resizing server. These are unsuitable as first-play or live-audio proof. road-signs and road-bar in the clean Bun copy checked 4,556 written pairs and 33,972 bar cases, zero reported faults. They test meaning and lookup, not directional interference.
- Diagnostic WebKit road sheets use `scripts/inspect/test-3/roads.cjs` with family-year hands only, road-walk thumb, road-fair sprite recognition and the campfire picture-memory fixture. Direct q.path, seeded clock, 700 ms media substitute, no recorded controls. The thumb observes illuminated pads and matches sprites, omits jumps and has a 2.5% slip setting sideways. It can recognize pictures and written meanings a beginner cannot. Skipped intermediate draws make this unsuitable for animation or sound judgments. After finding retained frames, the capture warms the scene across the 550 ms blend. Room labels are zero-based s.room for platform rooms and five-task sections for runners. M denotes mirror, T tunnel, C cellar. Choice and gate are overlays. The live light mode sets seenStage, bypassing the older extra chapter. No credit for optional branches not visited.
- Portrait 393 × 750 boy and landscape 741 × 323 girl. Each group links to contact sheets and the exact JSON trace. Frame F divided by 20 gives simulated seconds. Screenshots show selected moments, not continuous video. Winning is evidence only of reaching the exit with that driver. Camp registrations are not resume evidence.

### Paths 1–5

[Upright](test-evidence-3/paths-01p.jpg) · [Sideways](test-evidence-3/paths-01l.jpg) · [Trace](test-evidence-3/paths-01.json)

Ten exits. Treat the following as visual risks to check in motion. Reproduce using the frame times on each sheet or run the driver with path range and orientation. Scene and platform art come from `paths/road.gen.mjs` and `roadart.ts`, controls from `paths/PathGame.tsx`.

1. Rooftop trench in R1 reads well against the tiles. R0 mixes a coin trail and a competing hand, see B2. Sideways HUD converts three hearts to a numeral.
2. Marsh R2–3 in both views blends the edge of the boards with green water. The hit burst covers the small figure. Contrast the landing edge and move flashes above it.
3. R0–3 market repeatedly returns to the fountain. The darker R1 helps. Mirrored shop 3M is a strong door landmark. R4 portrait caught mid-blend, no clipping conclusion there.
4. R1 and R4 red zigzag over the avatar, particularly sideways, competes with the action and damage tint. Keep the foot outline visible. Long mountain stretch lacks a visible change of objective.
5. R0–4 hedge lane is legible but repetitive. R1 shield and R2 burst obscure the hero momentarily. Vary gate silhouettes and put the halo behind the figure.

### Paths 6–10

[Upright](test-evidence-3/paths-06p.jpg) · [Sideways](test-evidence-3/paths-06l.jpg) · [Trace](test-evidence-3/paths-06.json)

Ten exits. R denotes the section or room number on the sheet. Reproduce with the route and timestamp under each tile.

6. The layered library and pools of light set a high standard. In R1–2 an arc of coins masks the figure for a beat. Draw the ring and figure last.
7. R0–2 dusty floor and brown tunic lack separation in portrait. Preserve the warm light and lift the local rim light.
8. R3–4 [Paciencia](test-evidence-3/detail/08l-road-4.jpg) has a small text plaque. The outstretched hand, blue swirl, and red character compete for attention. Animate only the next actionable object.
9. R3 [sideways](test-evidence-3/detail/09l-road-3.jpg) the key intrudes on the ice. The bright flat hospital and the fire have conflicting scale. Use the existing prop at platform scale.
10. Medium, [R4 sideways](test-evidence-3/detail/10l-road-4.jpg) at 320.3 s. The key pad is over the numeral 10. This is a real frame overlap, not proof the entire task is impossible. Keep numerals above the pad when they enter this lane. Check every shared lower-right prop in the landscape fit. Sources for 6–10 as above, especially objective and lower HUD placement.

### Evidence checks across features

- B1 reproduced in the [shared pair constructor](test-evidence-3/directions.json) on every path given an eligible direction word. Rows are path number, izquierda on right, derecha on left, out of 24 draws each. This is a fixed test vocabulary, not an estimate of frequency in real decks. [Written signs](test-evidence-3/signs.txt) and [bar lookup](test-evidence-3/bar.txt) answer different questions.
- I listened to existing clips from the manifest for derecha, izquierda, salta, abre, gira, casa and ¡Casi! and the first wrong, coin, ouch, jump, gate, win and lose samples indexed by sfx.json. No new media created. Distinct, quick commands (approximately 0.50–0.81 s), clear falling loss flourish, very short jump, a bright double coin and a low damage hit. For a slow beginner a 0.5 s command benefits from replay. This does not rate the live mix. `music.ts` targets gain 0.25 and 0.07 under speech. No claim of perceived loudness from constants. 
- [Post-journey logic](test-evidence-3/after.txt) via the existing after-the-end.ts fixtures, three sets of 2,000 selections. All 55 games appeared. Shortest repeat distance 13 in ordinary and persistently missed game fixtures, 55 with all stars. These are selection checks. They say nothing about finding unfinished activities through the screen.

### Paths 11–15

[Upright](test-evidence-3/paths-11p.jpg) · [Sideways](test-evidence-3/paths-11l.jpg) · [Trace](test-evidence-3/paths-11.json)

Ten exits. Same frame key, files and driver as 1–5.

11. R0–4 amber workshop repeats the same table. Brown avatar nearly blends with table in portrait R0. A cool outline would help.
12. R0–4 elevated lane loses depth at horizon. Coin stream and yellow target more legible than the tiny flag. Scale the next landmark locally.
13. R0–4 best visual hierarchy, cross against soft hills, generous gaps, persistent destination. R1 sideways grapes behind left pad, lift their silhouettes slightly.
14. Night willow separates gold, blue and ground well, including R1M. Sideways R4 shield burst completely hides the figure in the sampled moment. Preserve a dark silhouette.
15. R2 cave makes a memorable change. R1 and R3 the coin trail crosses the high shelf rather than defining a clear landing. Break the arc at the safe ledge.

### Paths 16–20

[Upright](test-evidence-3/paths-16p.jpg) · [Sideways](test-evidence-3/paths-16l.jpg) · [Trace](test-evidence-3/paths-16.json)

Ten exits. Same driver and shared files. See landscape especially.

16. R2 upper shelf, the black direction pill butts into the small figure. Anchor it to the open sky on the opposite side.
17. R0 the two camera positions still overlap at 1.1 s. R1–4 the blue shadows and amber torches work well. Hold the player in focus during the opening dissolve.
18. R1–4 repeated gold bursts sit at shoe height, obscuring the next lane, even under the first question. Make the hit expand upward behind the player.
19. R0–4 ivory palace, tiny red props stand out, but look like rewards regardless of function. Use the same action glyph as the lit pad over usable items.
20. R1 shield, R2–4 impact stars and R4 fireworks. The gate has excellent silhouettes. Limit competing bursts and darken the play lane.

### Paths 21–25

[Upright](test-evidence-3/paths-21p.jpg) · [Sideways](test-evidence-3/paths-21l.jpg) · [Trace](test-evidence-3/paths-21.json)

Ten exits. Same driver, timestamped frame IDs and sources.

21. R0–4 excellent atmosphere, fog hides the horizon and mutes lane edges. Preserve a bright near edge. R3 burst over the player.
22. R2 sideways upper shelf the small objective shares space with the key. R0–4 blue cave gives a warm avatar good contrast. Move the key to the score row.
23. [First choice](test-evidence-3/detail/23l-choice.jpg) salta. The up-arrow distractor reads as jump. A tiny copy of the jump picture in the top bar can resolve this without listening. Useful in teaching. Keep independent recall separate from matching. See paths/link.ts and PathGame.tsx across roads. R4 shield hides the figure.
24. R0–4 balloon, awning and rail repeat in close red values. R2 hit covers hero, R4 pad has changed from key to coin. Give action changes a brief shape cue.
25. R1 star covers face and R4 gold ring on brass is hard to distinguish in portrait. Outline rings in navy. Strong balance-scale landmark.

### Independent adverse input tests across the 40 routes

[Movement by path and checkpoint](test-evidence-3/movement.json) • harness in scripts/inspect/test-3/stress.cjs • generated engine paths/road.gen.mjs, seed 5, portrait 393 × 750 simulated girl. No browser, drawing, save store or sound here. Use the corresponding room sheets for location only. No assertion about perceivable feedback from headless physics.

- Default run, 120 traces. At each task stand still, reverse, press action early in the wrong direction, sustain jump, hop, interrupt a carry, omit a requested jump, pause/resume if still there, steer left when busy. Some tasks end before later inputs. 908 jump suppressions, 678 carry interruptions, 140 observed life reductions. On slow tasks change to right + jump, left + action, then reverse. All 80 checkpoint inputs began on the specified task. Doves on 16 from all three starts and 25 from the beginning.
- TARGET=1, another 40 traces. 692 reversals while carrying, 531 interruptions on serve/press/take, 784 attempts to walk through a jump cue, 368 pauses beneath higher goals. The wrong direction at a nearby push was tried 20 times across 3, 4, 7, 8, 11, 16, 22, 25, 31–34, 37, 40. Repeated hops while waiting on all 25 routes with a wait goal (58 episodes). 68 life reductions. Two dove assists on 22 and one on 32. These counts describe injected behavior. A higher target need not be moving, a carry can persist or be consumed normally, and missing jump need not cause a fall.
- All 160 traces reached the final task with no 95-second per-task cutoff. The empty recall deck makes the terminal zero-life state unsuitable for testing the finish or grading. No irreversible trap established. No universal claim about every ordering, every exact drop, every side of a moving object, or dying on every single checkpoint. Fire state on actual reopening is tested separately.

### Paths 26–30

[Upright](test-evidence-3/paths-26p.jpg) · [Sideways](test-evidence-3/paths-26l.jpg) · [Trace](test-evidence-3/paths-26.json)

Ten exits. Same shared engine and frame legend.

26. R3–4 lightning cuts the silhouette on the terracotta roof in both orientations. Separate hit outline from damage streak.
27. R0–4 tracks add lane guides. Rocks and crystals outline the playable surface. In R1 wood and brown hero merge. Carry the blue outline from the gate into the cart.
28. R0–4 pale sky, very narrow dark strips, center appears to be a gap. Clarify the center lane with a continuous seam and retain the red flags. Right-hand picture of an injury beside cruza is clear as a picture, opaque as a contrast to a beginner.
29. R1 and R3 swimmer in the stream reads well. R2 and R4 show the handover between shelves. Need settled recaptures to judge the final pose. Good landmark at gate.
30. R1–3 the flood reads as a new obstacle but rewards cross it. Mark the safe entry edge with a ripple and show the movement on the pad.

### Paths 31–35

[Upright](test-evidence-3/paths-31p.jpg) · [Sideways](test-evidence-3/paths-31l.jpg) · [Trace](test-evidence-3/paths-31.json)

Ten exits. Same driver, shared sources and per-frame repro.

31. R1 bell and R2 keys read well. R4 two keys on the shelf plus another on the HUD make ownership unclear. Reserve a lock outline for the HUD key.
32. R1–3 repeated alpine shelves, great depth but the coin arc touches the HUD. R4 portrait shield at left edge hides the player. Clamp effects inside the glass.
33. Medium. [R3 sideways](test-evidence-3/detail/33l-road-3.jpg) at 258 s, upper figure loses the head beyond the top and the coin box sits over the robe. Pan up before the figure becomes a target.
34. [R3 sideways](test-evidence-3/detail/34l-road-3.jpg) at 262.1 s the key touches the shield and the gold ring crosses the avatar. Retain mist and moon, offset the badge and put the ring at the feet.
35. R1–4 left side is almost the same gold as the impact and coins. Distinct right lane. Darken the edge of each coin on sand.

### Shared checkpoint and accessibility findings

**High • B11 • fire eligibility and expiry.** [Path 3 upright and sideways, R2 and R3](test-evidence-3/paths-01p.jpg) and [all 80 fire rule tests](test-evidence-3/rules.json). Enter a road, practice, reach a fire. The gray flame changing color and size signifies saved progress, but the eligibility, remaining attempts and effect on stars are hard to infer. In the shared host at both fires on every path, synthetic correct/wrong totals 2/0 and 2/1 failed, 3/1 and 6/2 succeeded, 8/3 failed (powers in that order). Starting twice with a fire then losing sends the third attempt to zero. A nominal three-star win on resume awards two. Reproduced also B5 with four wrong and zero correct still yielding 4/4 on all 80 conditions. Synthetic outcome records, independent of the browser. See paths/link.ts camp, fire, result, paths/PathGame.tsx data-fire and QuestApp.tsx next button. Preserve the learning threshold. Show unlit vs earned with an outline vs solid silhouette, two visible charges and the reward ceiling before restart. Offer a full-road start explicitly. The first attempt at a three-star retry should be an informed choice.

**High • B12 • nonvisual play.** [Lesson](test-evidence-3/blind/006.jpg), [Find](test-evidence-3/blind/016.jpg), [road](test-evidence-3/blind/034.jpg), [question](test-evidence-3/detail/23l-choice.jpg), same viewport keys as B1 and path 23. Attempt to focus and activate replay and arrows without pointing. In Meet.tsx the Find replay glyph is aria-hidden inside an unnamed button. Basic direction divs have button roles and no tab stop. In paths/PathGame.tsx the slide zones are images, and action uses pointer down and up. The engine accepts separate keyboard commands, but assistive activation of a labeled image cannot express a held direction. This applies to all 40. Add focusable semantic controls with a discrete lane input, named replay and optional spoken choice exploration, including a deliberate confirmation before grading. Source inspection and rendered controls, no VoiceOver result claimed.

**Medium • B13 • assisted practice is easy to misread.** Path 23 choice and the shared word strip. A supplied thumbnail plus a picture answer is a welcome scaffold. Strip takes a knowledge flag. Guided practice and actual mastery have separate accounting in link.ts. Do not infer a scoring bug from a matching thumbnail. Visually distinguish demonstration, assisted retry and independent listening, including on the result page.

### Paths 36–40

[Upright](test-evidence-3/paths-36p.jpg) · [Sideways](test-evidence-3/paths-36l.jpg) · [Trace](test-evidence-3/paths-36.json)

Ten exits. Same driver, shared sources and frame legend.

36. R1–4 pale stripe in the center and dark edges help steering, but the action pad cycles small pictures. Make the current item and consuming it visibly related.
37. R1–4 gold and green greenhouse, lovely depth. R4 sideways pot sits in the HUD corner. Move props bearing instructions into the central two thirds of the viewport.
38. R1–4 right white path competes with yellow coins. R1 and R2 upright water meets the feet as the lane changes. Darken coin edges, make the walkable border unbroken.
39. R1–3 water removes the solid route. R3 dark hero looks submerged upright and sideways. Highlight head and shoulders, preserve the glowing skyline. Gate before R4 is real here.
40. R0–4 pale gold on gold makes the progress line and coins harder to read than in 13 or 17. Deepen the sky behind the line. Gate composition is a strong payoff.

**Sweep reconciliation.** 40/40 exits each way. 564 tiles including five base sections for each path both ways, four mirror views, 80 first questions and 80 gates. All observed room markers had corresponding frames. Same seed means **880 matched choices, zero deliberate word misses** despite the configured sideways slip chance. Jump-omission counters 159 upright and 157 sideways. The 19 six-second cue gaps were on 3, 4, 8, 10, 13, 15. They resolved. Gaps in the cue log alone do not establish deadlocks. All 160 camp registrations logged. Reproduce aggregate with summarize.py.

### Ten paths to improve first

Relative to 6's amber library, 13's hill silhouettes, 17's torch-lit foreground and 39's destination on the horizon, these lose more clarity to staging or controls. Numbers and section IDs refer directly to the sheets above. Each preferred option can use existing art and needs layout, timing, rendering or interaction work. Neither a new recording nor a replacement scene is necessary.

|Priority and repro|Why this matters|Preferred change using current assets|Second option|Third option|
|---|---|---|---|---|
|1 • 1 R0, blind 034–047|The very first hold stops a tapper.|Practice moving one whole lane on a sustained press in the lesson.|Animate a held thumb on the stalled pad.|Move one lane on a tap.|
|2 • 10 R4 landscape|Key covers the number being sought.|Reserve the right corner outside the playable lane.|Float the numeral over the object.|Relocate the key beside lives.|
|3 • 33 R3 landscape|A person loses the head and part of a robe to framing.|Lead the camera vertically to the upper shelf.|Lower the upper platform with its character.|Use an offscreen portrait when relevant.|
|4 • 23 first choice|An arrow suggests jumping even on the competing picture.|Pair jumping with a different pose without an up arrow.|Crop a tighter action silhouette from the sprite.|Delay the competing movement picture until a later round.|
|5 • 2 R2–3|The landing vanishes against water while the child is steering.|Outline just the safe edge.|Reduce foreground water contrast.|Raise the splash above the feet.|
|6 • 18 R1–4|Repeated bursts hide the active lane.|Draw the hero after the burst.|Shorten the effect.|Move the effect to the counter.|
|7 • 4 R1 and R4|Red slash competes with steering and tint.|Keep the pose visible inside an edge flash.|Use a short recoil.|Confine the flash to the lost heart.|
|8 • 28 R0–4|Center channel reads as air between two paths.|Carry a center seam to the horizon.|Add repeating footprints.|Place a coin at each safe transition.|
|9 • 8 R3–4|Text and multiple active props compete during waiting.|Settle all except the active prop.|Pulse a small hourglass.|Tie the hand to a shrinking timer.|
|10 • 40 R0–4|Gold progress disappears against bright sky on the longest-awaited approach.|Put a dark plate behind the progress rail.|Cool the distant layer.|Outline checkpoints and coins individually.|

## Application inventory and observations

QuestApp.tsx has seven base screens (boot, title, hub, play, result, village, palace). The following sections include their panels and modal states. IDs on the sheets are screenshot stems. S is Linux WebKit boy, 375 × 560 upright (p) or 667 × 300 sideways (l). A is WebKit girl 430 × 790 or 860 × 370. B is Chromium boy 360 × 640 or 640 × 320. These are usable areas in CSS pixels. The small view reserves space for browser controls. No simulated chrome or native safe-area hardware. Screen tests are direct fixtures unless specified. A tap on a visible control following setup tests that control only. No family-year rerun.

### Stations and route

[All S portrait stops](test-evidence-3/places-Sp.jpg) · [All S landscape stops](test-evidence-3/places-Sl.jpg). Open each stop in order, then reopen 1, 2, 3, 41 after listening and Back. 41 stops, three game cards each, 55 different game IDs. Completed-stop fixture, no game stars. S used an intentionally oversized coin purse and out-of-range stage 9 for the first layout sweep. Real armor stages stop at 2. The later profiles use stage 2. Do not interpret S's 40/40 beside A0 as an earned learning history.

- **Medium • M1** [Stop 1 upright](test-evidence-3/detail/Sp-stop01.jpg), [3 sideways](test-evidence-3/detail/Sl-stop03.jpg). Familiar first options are pictures to connect, remember or sort. At stop 2 a plane, stones and a hand replace them. Stop 3 adds Explore. The game cards show 1/10 before earning a single star. This is level to play, easily read as progress. Last stop removes green Camino and retains games and Back. Put an explicit play triangle before the level and an earned star count elsewhere. QuestApp.tsx station. Good feature across all 41, exit stays outside the game scroller.
- **Medium • M2** In every S landscape station the 88-unit replay and footer targets scale down to about 41 CSS px. Small for a shaky thumb, above WCAG's 24 px minimum. No equivalent under-44 center measurement on upright stations. Keep actions at least 44 CSS px after scaling, take the few pixels from the margin, retain the large cards. QuestApp.tsx / panel scaling. Repro as M1.
- **Medium • M3** [After completion, select 2](test-evidence-3/detail/Sp-oldplace.jpg) and [sideways](test-evidence-3/detail/Sl-oldplace.jpg). The selected field is at left but the dominant yellow button shows a different destination. A green runner, a strip of miniature pictures and a palace compete with it. WorldMap.tsx has separate run, go and next actions. Place the selected town and travel arrow together. Give the recommendation its own small row. A 1.1 s tap timeout on the auto-positioned map is insufficient evidence of a broken button.

### Launch, settings and player selection

[Small portrait](test-evidence-3/start-Sp.jpg) · [small landscape](test-evidence-3/start-Sl.jpg) · [cold title](test-evidence-3/blind/001.jpg). From the first town open settings, change effects, music, pad, speed, change the four English-help levels, exit, reopen, tap the portrait then +. The order is settings → options → immersion → reopen → players → animals. Actions have both pictograms and words. Checkmarks and X's survive a loss of hue. The information button is credits. Its image is withheld as is blind frame 180.

- **High • S1** [Settings portrait](test-evidence-3/detail/Sp-settings.jpg). Labels drop into the gaps between rows. The pad name and slow voice sit in front of the dark background, while the next row's arrow can cover the sound label. Icons remain usable. Sideways is clearer. QuestApp.tsx Settings switches inside JourneyPanel.tsx. Preserve a text line inside each tile. Shrink the illustrations and margins first, then use an accessible scroll area for secondary actions.
- **Medium • S2** [New player portrait](test-evidence-3/detail/Sp-animals.jpg). The bottom of every name is cut. The child can identify the animal but a learning caption should reinforce the picture. Sideways cards fit. WhoPlays.tsx PlayersPage. Reserve a baseline before sizing the animal, or let the grid scroll by row.
- **Medium • S3** [First pad setting](test-evidence-3/blind/155.jpg) and path 1 controls. Choosing a different controller was an intuitive rescue attempt. The path pad has its own layout. A reader cannot infer from this option where it applies. QuestApp.tsx switches and paths/PathGame.tsx. Put a miniature applicable game beside the setting and show a separate lane demo on roads.

### Armor, food and rewards

[S portrait](test-evidence-3/gear-Sp.jpg) · [S landscape](test-evidence-3/gear-Sl.jpg). Preview each empty slot, try the forge, enter bakery with zero coins, then with 999999, fill all three slots, inspect tier 8, gift animation, daily gift, merchant and chest. The S landscape bakery inherited three packed items from portrait. Its broke and declined tiles therefore show full inventory, not a failed purchase. The card tile showed the hub, insufficient to establish an individual card reward.

- **Medium • R1** [Belt sideways](test-evidence-3/detail/Sl-try-belt.jpg) and [hammer feedback](test-evidence-3/detail/Sl-locked.jpg). Select belt or chest plate. The hammer row descends beyond the small viewport, although the center still responds. The contextual gloss covers the gear name. Armory.tsx. Reserve the action row within the safe area and move prerequisite feedback into the selected slot panel. First apply to all six pieces.
- **Medium • R2** [Empty purse after bread tap](test-evidence-3/detail/Sp-declined.jpg). Price remains 10, basket stays empty. The noticeable response is the red pulse behind zero at the far corner. Difficult without color or when watching the item. Show a shortfall beside the bread with an empty coin outline. Apply to all three purchases. Look in Bakery.tsx and bag.ts.
- **Medium • R3** [Open reward](test-evidence-3/detail/Sp-inside.jpg). Tap Abrir. The hero's delight reads instantly. A chest spilling gold yields Tinta +3, a small quill whose purpose is remote from the scene. New readers can mistake this for spendable gold. Animate the actual reward to the matching album meter. EngageUI.tsx chest, rewards and album. Separate visual metaphor from awarded currency.

### Progress, learning statistics, mission picker, league, rest, letter and album

[Small upright](test-evidence-3/study-Sp.jpg) · [small sideways](test-evidence-3/study-Sl.jpg). After the route fixture open Mi camino, units, back, difficult words, missions, page through five grids selecting games and a topic, then tap the three modes. Open league detail, album and previous page, rest, letter and picker. The figures in the league are in-game fictional rivals. Pages here were changed rapidly through the panel hook. Terminal checks without a carry-over gloss are needed.

- **Medium • P1** [Units](test-evidence-3/detail/Sp-units.jpg) next to [the blind view](test-evidence-3/blind/106.jpg). Near the bottom C2 appears on two successive rows with different totals, then A1, A2, B1, B2. Repeated levels are units, but the unit title only appears as an accessible name. Active highlight follows unlocked content. In this fixture it points to B2 while the learner is A0. ProgressPanel.tsx and store.ts currentUnit. Give the visible unit name and group by level. Distinguish location from mastery.
- **Medium • P2** [Picker after league](test-evidence-3/detail/Sp-picker.jpg). In quick panel changes the league line remains over album, rest, letter and even the suggested games. It does not intercept taps. B9 shows the related collision during ordinary use. Told.tsx watches for increases in page count. A replacement can keep that count constant. Cancel old hints on page identity change and give new ones reserved space. Verify normal exits independently of direct replacement.
- **Medium • P3** Missions0–4 in both sheets. The selected game's pictogram is strong. What looks like a life counter (heart 34) is a topic/count selector. Selecting another topic changes the number. When the pane changes to exams, 33/41 appears alongside a red mark and medal. Make the reason for each quantity audible on focus and tie progress to its own noun or icon. MissionsPanel.tsx. Keep the persistent play target.

### Villages, story and final destination

[Small portrait](test-evidence-3/travel-Sp.jpg) · [small landscape](test-evidence-3/travel-Sl.jpg). All nine villages open with their own story and nine distinct objects. A star and ring give a credible first touch. Repeated search positions make returning easy. The palace gate and hall, forge, food, view, wonders, cards and exit tiles here show the **walk toward** each destination. They do not establish arrival. Cross and city used direct story fixtures. The cross tells a burden story, and the companion and confetti give the city a recognizable ending. The single continue arrow offers little visibility of what remains.

- **Medium • V1** [Castillo sideways](test-evidence-3/detail/Sl-village-castillo.jpg) and village tiles. The instruction asks for a key, the pulsing guide marks the castle, and the key nearly touches the 0/9 count. A child following the star can be doing something different from the narrator. Align the first highlight to the named object, then invite free exploration. Reserve an inset for counters. QuestApp.tsx village and village.ts first untouched item. The shared guide selects the first untouched object. Of the nine village intros, mud, door and shield are aligned, four give general prompts, and two conflict. Montes highlights the shepherd instead of the named flowers, sheep or telescope. Castillo highlights the castle before the requested key. Compare villageData.ts and both village sheets.
- **Low • V2** Enter any small landscape village. Long bilingual copy and a second game action compete for the right thumb. The speaker icon available on station cards is less apparent here. The corner leave and play controls measure about 41 px. Put replay and the illustrated task first. Defer the alternate game offer until the first discovery. Keep leaving available.
- **Medium • V3** City → Seguir. The ending card celebrates arrival but offers no specific remaining goal on the card. The next game's art only becomes apparent on returning. QuestApp.tsx city stage and WorldMap.tsx. Continue with two explicit pictorial choices for replaying a favorite or practicing an unfinished word. Keep the scene and celebration.

### Five repeat openings and the handoff to the first road

[Event and input logs](test-evidence-3/people.json) list elapsed input ms, the selector tapped, count and dwell. A speech event uses page time. DOM picture names and the logged phrase stand in for memory. The probe can use the next target name before speech ends. This is role-based diagnostic evidence. Only the blind sequence was decided without program knowledge. In particular, use the blind notes for the sequence of questions, mistakes, exits, return, equipment and retry a novice experiences.

|Fresh profile|Expectation, action and recovery|Observed outcome|
|---|---|---|
|[Five, 375 × 560 WebKit girl](test-evidence-3/five.jpg)|No reading. Block speech files. Follow basic icons, then try the first picture when no word arrives.|Controls can be demonstrated visually. 57 media errors including repeated requests. 22 Find input attempts in the bounded run. The check appears on a different picture, Find continues, no sound diagnostic appears. Stopped in Find. This is a barrier, not proof of an infinite loop.|
|[Six, 360 × 640 Chromium boy](test-evidence-3/six.jpg)|Tap most actions four times including a deliberately different picture, then recover.|Lesson survived. At road frame 12 try six taps. Frame 13 still central. A 900 ms pointer hold reaches the left lane and coin count rises at 14. Teaching transfer matters more than tap debouncing.|
|[Eight, 741 × 323 WebKit girl](test-evidence-3/eight.jpg)|Start immediately, tap the card, follow control and picture prompts.|All five distinct opening clips finished in the log, road at 11. Frames 12–13 reproduce B2 sideways. Moving the speaker left makes room without shrinking the answer pictures.|
|[Teen, 860 × 370 WebKit boy](test-evidence-3/teen.jpg)|Try X on the first command and press the map's green button.|X does not bypass the introduction. It returns to the map and the control lesson restarts. The probe tried to tap abre after gira had appeared. Frame 11 shows the usable next card. Stale test locator.|
|[Adult, 430 × 790 WebKit girl](test-evidence-3/adult.jpg)|Try both heroes and each color, wait for examples, replay the first Find word, miss, then recover.|Both portraits can still be cheering during a fast switch. First miss has an X and red outline. Replay produced repeated izquierda completions. The slow approach reached the road. Leftward movement started but the held sample alone does not show this house cleared.|

Across these runs, white arrows, the pointing hand and the matching star work without English. The first image of a child opening a door transfers easily to the chest. The first spin card's dashed slot suggests dragging, though tapping and waiting are sufficient. Show it filling as the example runs. Preserve the big X, celebratory poses and non-color correction marks. The blind player's first chest-shaped object was a control demonstration. The loot chest samples use separate, identified launches.

### Game inventory at small phone size

[Upright](test-evidence-3/games-p.jpg) · [sideways](test-evidence-3/games-l.jpg). Each tile is named by the actual game ID. All 55 station games opened in both orientations, level 2, fresh(3) fixture. Rotate while playing. Entry snapshots, including the sentence card in frases, are not wins. Ayuda was present in the DOM on all 110 captures. The timed play inspection for the first three stations follows separately.

- **High • G1** [First station, conecta, landscape](test-evidence-3/detail/l-conecta.jpg) and [parejas](test-evidence-3/detail/l-parejas.jpg). Launch level 2. A word is visible on Conecta, four identical speakers decorate different cells, and the right arrow is also one of the items. On Parejas the instruction itself is two diamonds and a double arrow, with three speakers and three pictures. Sound is essential. Unclear to a novice whether a speaker is an item, a preview or a committed move. Mark listening cells and replay differently. Allow previewing a sound before committing. Give one short animated paired example on reopening Help. games/brain.ts and QuestApp.tsx prompt.
- **Medium • G2** [Bandejas upright](test-evidence-3/detail/p-bandejas.jpg). Derecha again has a right-pointing sign on the left. Here touching the tray makes more sense than on the road but reversing meaning during acquisition still adds load. For first exposure keep direction signs on corresponding sides or use another word. Apply B1 to trays, sign cards and directional distractors. games/brain.ts.
- **Medium • G3** [Simón sideways](test-evidence-3/detail/l-simon.jpg). The compact dark coach appears on top of the four pale circles, with small colored rims and blank faces. Similar compact demonstrations in carriles, zona and invasores. Make the demo echo on the actual targets with a distinctive shape and sound per position. The image alone does not establish that the task is color-only. games/chimes.ts and games/coach.ts.
- **Medium • G4** [Calle sideways](test-evidence-3/detail/l-calle.jpg), [Aviones upright](test-evidence-3/detail/p-first2-game.jpg). A second dashboard of tiny fractions, diamonds and cyan bars competes with stars, hearts and question target. On Calle the pads cover the traffic at both sides. Some aircraft and scrolling games first show no word at all. Keep one immediate objective, separate charges from words, reserve two outer thumb zones for noncritical scenery. games/ferry.ts, games/thumbs.ts and QuestApp.tsx. Risk in motion, no claim of an untappable answer here.

### Stops 1–3, help in play and transitions

[Portrait](test-evidence-3/first-p.jpg) · [landscape](test-evidence-3/first-l.jpg) · [screen state log](test-evidence-3/play.json). The numbered prefix identifies the stop. Read menu → entry → game → sound or hint when present → out → loot → result → pick → launch. Tap the actual game card for entry, then directly launch level 2 to separate the lesson from the game. This strip uses forced outcomes (1 and 3 wins, 2 loss), useful for testing the transition only. The picker hook reveals suggestions. Tapping its first card brings up a new demonstration. The 32-level adventure selector was also opened after 0, 3, 15 and 32 completions (adv tiles). It centers the next available level and retains a playable final level at 32.

- **High • G5, B1 outside roads.** At stop 3 launch Piedras, hear derecha and tap the bulb. [The hint lights the left-hand stone with a right arrow](test-evidence-3/detail/p-first3-hint.jpg). Flight controls below use the arrows to select a lane and then jump. In this case the child must separate steering from vocabulary. games/rapids.ts. Filter directional opposites during the first arc or use direct touch on cards before choosing lanes. [Stop 1's hint](test-evidence-3/detail/p-first1-hint.jpg) can draw the precise path between board items. Helpful, but this is explicitly guided practice. Keep it distinct in feedback. No claim that it grants independent mastery.
- **Medium • G6** [Stop 1 result](test-evidence-3/detail/p-first1-result.jpg). Chest → Genial → reward. One bright star, nine coins, 7/90, a chest meter, flag 7 and three lanterns. What will fill on the next play is unclear. The large star animation is delightful. ResultPage.tsx and QuestApp.tsx. First show one lamp lighting on the town card. Put unrelated race and mileage values behind progress details.
- Stop 2's pilot starts moving before the later word bar. Let the child experiment without charging an instructional mistake. The entry image and verb are an effective cue. On stop 3, the illustrated apunta and the left/right/jump layout suggest physical aim. Keep those introductory examples, then use non-directional objects for the first listening choice.

### Family controls and error recovery

[Small portrait](test-evidence-3/adult-Sp.jpg) · [small landscape](test-evidence-3/adult-Sl.jpg). Fresh isolated test profile. Enter a wrong sum, retry the changed sum, set a throwaway PIN, inspect both delete questions and cancel each, open copies, inspect restore, reopen parent, enter an incorrect code and tap ?. Second orientation reuses that test PIN. No code or backup content recorded. The initial keypad harness had an undefined selector in its event logger. Fixed and reran. The S restore prompt appeared, but the exact-text No selector missed a bilingual button. The panel was then closed by the fixture. Neither erase, import, export nor restoration was executed.

- **High • F1** S both ways, confirm-one and confirm-all. Choose delete progress vs delete everything. The narrower action asks about *all progress*, with translation. The broader action only says “¿Seguro? Borrar”, apparently without the same English support. The risk is choosing the wrong scope in a family. EngageUI.tsx EraseButton. keep.ts scopes both to the current player. The first preserves a recovery copy and the second also deletes that player’s copies. Name the player, state the effect on backups and translate both confirmations. Keep focus on the green back button and the short safe timeout.
- **Medium • F2** Wrong sum screen. A small red X appears under an already changed question. The new operand can look like an input error. Keep or briefly show the old calculation before change. The wrong PIN text and separate reset action are much clearer. Landscape loses some button height, about 41 px. EngageUI.tsx ParentPanel. Keep numerals at least 44 px high after scaling. This is usability testing of a local family gate.

### Access under time pressure

- **Contrast.** Compare [S1 reopened upright](test-evidence-3/detail/Sp-reopen.jpg) and [sideways](test-evidence-3/detail/Sl-reopen.jpg). The same dark Voz lenta label falls on scenery upright and a light tile sideways. In the [sampled text bands](test-evidence-3/contrast.json) the ratio between the 95th and 5th luminance percentiles is 3.74 vs 15.54. Reopening did not remove the collision. These are local JPEG contrast diagnostics, not a CSS contrast certification.
- **One hand.** A single hand can choose a card or tap a star. Split jump and direction pads require a long reach or two simultaneous presses. The road driver has two virtual fingers. Offer a one-hand option that carries direction into the next jump, with a visible cancel and mirrored positioning. Test left and right. A third of a compact pad is a smaller target than the whole container.
- **Color.** Check, X, grayscale lock and stars are strong redundant cues. Positive and negative picture feedback use shape. The bakery shortfall and hint pulse rely heavily on brief color changes. In the [large practice grid](test-evidence-3/detail/p-1-arrival-3result.jpg) a border dominates. Use both an icon and an outline for status. No color-vision diagnosis or human color-deficiency trial.
- **Motion.** A static scene can establish an obscured avatar but not a flash frequency. Frequent white-gold bursts, scrolling lanes and the gate zoom warrant an opt-in quieter mode. Keep player input and intelligibility intact. Reduce secondary bursts and camera shifts. Existing reduced-motion checks in Meet.tsx, paths/PathGame.tsx, games/impact.ts and the generated road cover selected effects. No photosensitivity safety certification.

### Scored play at stops 1–3

[Upright girl](test-evidence-3/early-p.jpg) · [sideways boy](test-evidence-3/early-l.jpg) · [trace](test-evidence-3/early.json). WebKit S. Filenames here start at 0 for stop 1. Launch each game at level 1 with a fresh save for its station. The diagnostic family-year player uses the game contract and simulated sound. After grading, tap Abrir, wait for the contents and tap Genial. Conecta, Parejas and Bandejas at 1, Aviones, Piedras and Simón at 2 and Piedras at 3 reached scored results each way. Both runs include two errors on the second stop's stones and one on the third's. These are repeated scripted decisions. Frases stalled on neutral resume and Ahorcado failed to start in the affected controller. Black error tiles are inconclusive. See isolated retries below.

- **Medium • G7**, [Simón at 2](test-evidence-3/detail/p-1-simon-3result.jpg) vs [road arrival review](test-evidence-3/detail/p-1-arrival-3result.jpg). Visit the result after the chest. Shorter lists have room for bilingual detail. Eighteen cards make a nearly uniform mass with small marks. The cost of a single wrong answer becomes difficult to find. ResultPage.tsx. Show missed pictures at the top and collapse already-known items behind a count.
- The separate arrival sequences use a forced road finish at 1 and 2 to observe the actual chest, results, green continuation, [return to town](test-evidence-3/detail/p-1-arrival-4back.jpg) and next lesson. Opening a glowing chest by hand is an unusually clear invitation. Retain that timing. Use the town's illustration on the forward button to show where it leads.

### Large WebKit and completed-save comparison

- [Start p](test-evidence-3/start-Ap.jpg) · [l](test-evidence-3/start-Al.jpg) · [parents p](test-evidence-3/adult-Ap.jpg) · [l](test-evidence-3/adult-Al.jpg). At 430 × 790 animal names recover and Spanish settings labels fit, although the smaller English is still very near the lower edge. Both family switches and the time limit change in the parent panel. With the new selector, No returns from restore. Wrong PIN then ? again returns to arithmetic. F1 persists. No actual family data used.
- [Stops p](test-evidence-3/places-Ap.jpg) · [l](test-evidence-3/places-Al.jpg) · [progress p](test-evidence-3/study-Ap.jpg) · [l](test-evidence-3/study-Al.jpg). All 41 stations repeated at A. At the final station with all levels populated with three stars, all three games still show 10/10 and Otra vez. Useful invitation to repeat. Little indication on the card of where a word still needs work. Filled album shows 5000 and a 2/44 page control, with clear English in the focused card. Dormant league shows a lock, active league shows a podium. Holding the prior description over the album persists in the immediate transitions, clears in the settled samples. P1 also recurs at A. The populated book uses synthetic familiar words, independent of the journey's learning counters. Emptybook names an attempted state. After rotation the A profile retains cards.
- [Equipment p](test-evidence-3/gear-Ap.jpg) · [l](test-evidence-3/gear-Al.jpg) · [palace and villages p](test-evidence-3/travel-Ap.jpg) · [l](test-evidence-3/travel-Al.jpg). At max armor the small hero, large preview and raised shield remain recognizable. The halo washes out the top of the helmet and title. R1 persists on all six free previews even at 860 × 370. The initial tap on Abrir in Al timed out during animation. Al-inside still shows the closed chest. Check again when settled. For palace-dest frames, advance scene updates after requesting each destination. Forge leads to equipment, food to bakery, view and wonders to illustrated dialogue, cards to album, exit to the map. The brass light, worn stone and arched doors establish depth. Before walking, the small bright icons floating above people give a clearer sense of destination sideways than in portrait, which shows only part of the room. Keep the active icon pinned at the visible edge until arrival.

### Death after a checkpoint

[80 checkpoint loss traces](test-evidence-3/drop.json) • drop.cjs, Bun physics with stress.cjs canvas stub. Use each recorded task number as a starting fire, fixed 120 seconds, three hearts and no armor. Force known vocabulary, put the distractor on the left, take it at each pair and steer away from the right portal answer. This is a deliberate fault test with solver information. All 80 started at the requested task and reached zero lives one to six tasks later. In 70 runs the host saw three wrong answers. In ten runs it saw fewer. Life changes include movement damage. Do not infer that fewer than three errors alone cost three hearts. On 4 and 32 from task 10, and 10, 11, 25 and 31 from task 15, the attempt ended only one task further on. See B11 and the corresponding path sheets. The test exercises death after resuming. Persistence of the save is a separate measurement.

### Small Android comparison and target measurements

Chromium B. [Start p](test-evidence-3/start-Bp.jpg) · [l](test-evidence-3/start-Bl.jpg) · [stations p](test-evidence-3/places-Bp.jpg) · [l](test-evidence-3/places-Bl.jpg) · [gear p](test-evidence-3/gear-Bp.jpg) · [l](test-evidence-3/gear-Bl.jpg) · [progress p](test-evidence-3/study-Bp.jpg) · [l](test-evidence-3/study-Bl.jpg) · [travel p](test-evidence-3/travel-Bp.jpg) · [l](test-evidence-3/travel-Bl.jpg) · [parents p](test-evidence-3/adult-Bp.jpg) · [l](test-evidence-3/adult-Bl.jpg).

All 41 stations fit the three large choices again. S1/S2 noticeably improve at 360 × 640, despite the narrower screen. Prioritize short usable height. R1 recurs on every piece sideways. Castle destinations match A. A red price pulse after trying to spend zero coins does little to help the child recover. In B picker, letter and rest, compare the immediate frame to the clear frame after 3.2–3.3 s. The obstructing text eventually vanishes in all three. B parent toggles change and the lock can be reopened. B uses 20 ink. At stop 41 there are no craftable slots in these frames. Do not count a tap on a missing optional control as a successful purchase.

[Sizes](test-evidence-3/sizes.json) • [screen records, attempted selectors and exceptions](test-evidence-3/menus.json). With the menu open, measure the short side of visible DOM controls whose center hits the control or a descendant. Repeated measurements include reopened controls. They exclude canvas targets and controls with hidden centers. Counts are rounded CSS pixels. A 44 px design goal is useful here, distinct from the 24 px WCAG minimum with exceptions. No measured target below 24. The cropped column counts screens with a control edge outside the window. It cannot detect text overflow inside a button.

|Profile|Frames|Measured|Under 44|Stations with a small target|Cropped|
|---|---:|---:|---:|---:|---:|
|Sp|129|1052|3|0|0|
|Sl|127|1040|518|41|7|
|Ap|134|1034|0|0|0|
|Al|131|984|0|0|7|
|Bp|134|984|4|0|0|
|Bl|131|945|4|0|7|

**Medium • R4.** Empty and fully equipped armory, all three devices both ways. Enter with no piece selected. The button made of ten stage dots lacks a text name when there is no set bonus. With a bonus the text can be just a sparkle. Tapping speaks, which helps only after discovery. At the smith, the no-selection hammer can also be illustration-only. Armory.tsx stageLine and data-forge. Name both controls, include the numeric stage and give the first eligible upgrade and cost on focus. Check with screen readers and switch access.

### Examinations and deeper menu tests

[393 × 750](test-evidence-3/exam-p.jpg) · [741 × 323](test-evidence-3/exam-l.jpg) · [375 × 560](test-evidence-3/exam-s.jpg) · [667 × 300](test-evidence-3/exam-a.jpg). WebKit. Run checks.cjs exam-look on the frozen build. Direct A1 entry, solver-located touch on the first instance of each kind, solver for the rest with four deliberate gap misses. All 20 first touches counted. Five kinds appeared on this paper. Result reached in three profiles at the built-in check time. At 393 × 750 the report had appeared but the check still read play. That timer result needs retesting. These results apply to A1 and the shared presentation, not every exam bank.

- **High • E1**, report tile in each sheet. Score 46/50 with one failed skill. The large green total carries a checkmark. A single orange bar and flexed arm indicate 4/8 on sentence completion. The five small icons have no visible skill names. Even a fluent reader must infer why that performance can fall short. The report advances on its own after five simulation seconds. games/exam.ts report and passed. Keep it until an explicit continue, distinguish overall exam outcome from total points and show the one skill to try again with a sample and replay.
- **Medium • E2**, reading-item after wrong gap-fill in all four fast runs. The previous “Casi…” particle effect is still centered in the next passage. The question at the bottom of the passage and the answer cells are readable, but it can look like a mark against a question the child has yet to answer. The solver advances scene time much faster than real play. Confirm at human reading speed before treating this as a production bug. Clear feedback on item change in games/exam.ts and the shared effects layer. The larger accessibility concern is that only the correction colors clearly disambiguate the chosen and expected cells during feedback. Add shapes beside the answers.
- **Mission rotation**, app-missions. The first five pages enumerated 55 games and 217 options before a layout assertion at the review selector. At 200 ms after changing orientation the check listed Back, header, mode buttons and several level cards. That assertion combines minimum 40 px, viewport bounds and center hits. It cannot identify the cause on its own. Recheck at rest before diagnosing a blocked control. MissionsPanel.tsx.
- **Other WebKit interactions**, same 393 × 750 and 741 × 323 pair. app-village taps computed centers of all 81 objects, first four in each village sideways, remaining five upright. Reload after the third object in village one retained three. Each village counted nine and awarded eight coins, including a repeat tap on the last object. app-rewards forces a Parejas win, reloads before opening and again after ten rapid clicks. One chest counted, no duplicate coins and no further chest on reentry in both orientations. app-progress placed 0, 300, 1500, 2500 and 5000 synthetic known words at A0, A1, A2, B1 and B2 respectively. Last unit and eighth difficult-word taps returned. Viewing left the mastery store unchanged. Functional checks supplement the S/A/B capture sheets.

### Test assumptions checked against the current version

1. app-adventure recorded 12 passing level layouts. app-station stopped at mode 0, index 40, expecting no suggested game. That expectation conflicts with loop.ts nextStep. Until three final wins, station 41 must still highlight a game. See the last station on each places sheet. The CITY variant in checks.cjs changes just this expectation, retaining checks of game count, replay count, overflow, active choice and level.
2. [Retry upright](test-evidence-3/retry-p.jpg) · [sideways](test-evidence-3/retry-l.jpg) · [trace](test-evidence-3/retry.json). At stop 3, these games have distinctively inviting art. The taught sequence becomes a train with hook slots. Missing letters become balloons over a recognizable rescue. It is harder to know when the board is ready. Calling just the scene solver for 450 simulated seconds in fresh contexts did not advance either game. games/listening.ts pauses board updates until input. This is insufficient evidence of a child-facing deadlock. A separate driver explicitly resumes the board.
3. In drop.cjs the portal solver returns a signed lane. I corrected the deliberate miss to account for the left lane being −1 and reran all 80. The six short losses, 70 with three wrong reports and 80 terminal losses were unchanged. The corrected trace supersedes the initial one.

[Teen retry](test-evidence-3/teenagain.jpg) • 860 × 370 WebKit. Guard the tap against a command change. X on the first command, green start on the map, completed lessons and reached the road. The problem on the first attempt belonged to the probe. Frames 13–15 are the repeated tap and sustained press trial. The next-action hand still illustrates a position much better than a duration.

### Browser checkpoint and optional room inspection

Each five-path comparison below uses WebKit S. Top rows show resuming from the first fire upright and the second sideways. Bottom rows show the optional room in both orientations. Use fires.cjs with the camp records from roads.cjs. Write a two-use camp in an isolated profile. Enter the path, capture, exit, rotate, reload the document, launch again. Compare task number, timestamp and remaining uses. Start [n,1] → reenter [n,0] is expected. First fire also grants eligibility for the secret button by setting the award counter, enters, rotates and taps Regresar. This checks entry, composition and return. It does not establish that a beginner finds the room or reaches every wave.

Path 1 uses the real-time controller and recap fixture. Others use FAST=1 with simulated clock and media and real WebKit reloads. A first pilot on 2 timed out waiting for scripted animation frames during reload. Polling with wall-clock waits resolved it. At the second fire on 2–40, bump.cjs tries to choose an incorrect picture via the pad using learned sprite signatures. A miss means attempted wrong input. Only the extended samples show the result of repeated errors. The captures can be before the hearts update. Inspect with the corresponding road sheets. Shared code in paths/PathGame.tsx, paths/link.ts and the generated road's detour, secret and flight logic.

**1–5** • [upright](test-evidence-3/camp-01p.jpg) · [sideways](test-evidence-3/camp-01l.jpg) · [trace](test-evidence-3/camp-01.json) · [errors and outcome](test-evidence-3/camp-01m.jpg). Ten task and save comparisons matched. At 4 the dark reveal around the hero temporarily hides most destinations. Delay cues until it opens. The apples over rooftops and fish over misty water are legible at entry. The dark six-star strip and tiny closed chest nearly merge with the ground on 1 and 4. Give the chest a gold rim. Repeated errors after fire two on 2 and 3 reached zero and showed a full 3/3, reinforcing B5 on additional routes.

**6–10** • [upright](test-evidence-3/camp-06p.jpg) · [sideways](test-evidence-3/camp-06l.jpg) · [trace](test-evidence-3/camp-06.json) · [errors and outcome](test-evidence-3/camp-06m.jpg). Ten saves and reentries matched. On 10, three misses again yield 3/3. Blue drops and shields stand apart from the interiors. The drop at the far edge on 10 competes with the controls. The first images after rotation on 7 and 10 show only controls and on 9 a stretched room. Their reported hero positions have not caught up to the viewport. Inspect a settled frame before treating this as a layout fault.

**11–15** • [upright](test-evidence-3/camp-11p.jpg) · [sideways](test-evidence-3/camp-11l.jpg) · [trace](test-evidence-3/camp-11.json). Ten matching saves. A gold key on 15's blue rock is distinct. The workbench overlaps the hero’s outline on 11. A thin dark ground shadow against the wood would help. On 12 the gold hour banner sits on the player. On 12–14 the earliest landscape captures again include stretching or blank scenery after rotation. The star strip in 13 aligns with the distant cross, lowering its salience.

**16–20** • [upright](test-evidence-3/camp-16p.jpg) · [sideways](test-evidence-3/camp-16l.jpg) · [trace](test-evidence-3/camp-16.json) · [errors and outcome](test-evidence-3/camp-16m.jpg). Ten reentries matched. Path 20 repeats the three-error full meter. Fruit on 16 and shields on 17 have clear silhouettes. On 18 the target lamps look like fixed lamps along the street. Change the scale of collectible lamps and give them a visible arc or outline. On 19 gold crowns nearly echo the chandelier. Initial sideways depth was unreliable on 18–20.

**21–25** • [upright](test-evidence-3/camp-21p.jpg) · [sideways](test-evidence-3/camp-21l.jpg) · [trace](test-evidence-3/camp-21.json). Ten reentries matched. Goldfish in a misty forest on 21 are conspicuous but the locale offers little clue why fish are here. On 22 the near crystal and the rock facets have the same icy hue. Add a collection halo. On 23 bread matches the furnishings and oven glow. On 24 red balloons repeat the tent decoration. Reserve the bouncing motion for the collectible. The large scales on 25 establish place immediately. Early sideways samples on 22 and 25 require settling.

**26–30** • [upright](test-evidence-3/camp-26p.jpg) · [sideways](test-evidence-3/camp-26l.jpg) · [trace](test-evidence-3/camp-26.json) · [errors and outcome](test-evidence-3/camp-26m.jpg). Ten matches. Path 30 loss again shows 3/3. At 26 and 27 the yellow Hora dorada strip is exactly over the chest and sometimes the hero. Reserve space near the timer instead. On 28 the dark blue crescents pop against the snow. On 29 water invites a swim, a nice change of pace. The floating sheep on 30 read clearly but an early sideways image lost the entire scene. Recheck 27–30 after rotation.
