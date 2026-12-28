# Palabra integration

## Joined before fixes

Base 9ebec087. Merged night 4d51c27e, app 4032f56c and engine 2db7e6f7 in order. All are ancestors. Compared files changed by each worker since their fork against the merge. The app and engine changes match exactly. Night differs in the regenerated gameart index and one existing shared change in Excava (elevador). Rebuilt the index from the joined games with gameart.py. Static build with ALLOW_MISSING_VOICE=1 passed. No new assets or voice runs.

Baseline on a separate localhost preview. Real browser automation, no physical phone or child. Contract A every level, B–E at 1/5/10, portrait boy and landscape armored girl. WebKit taps and Chromium field and stretch at those three levels both ways with the previous night inspection harness. All 40 roads opened into a running path. The 110 first-word checks, reckless checks, engine, guess, SRS and journey simulations passed. Stock atlas preflight already fixed. Earlier overlap of the demo and confirmation did not recur.

- 3,072 passing contract rows of 3,296 expected. Start ignored in Simón, Carriles, Zona and Invasores both ways. Misiles upright timed out during setup. No win credited for an incomplete run.
- WebKit touch 165/165 upright and 156/165 sideways. No answer in Parejas 1/10, Carriles 1/5, Defensor 1/5/10, Flipper 1 and Carrera 1. Defensor pressed above the traveler. Screenshots show the two racers accepting the lane before the probe ended.
- Layout flagged Frases fragments both ways at 1/5/10 and a Píldoras frame cut at 5 upright. Stretch flagged text 1.18× in Simón, Zona and Invasores upright plus the deliberate spinning coin in Aventura.
- WebKit phone L1 48/55. Load failed in Empuja, Conecta, Bandejas, Escalada and Barriles. English meaning flagged in Escalada and Excava. Parejas card text split. Listen failures in Bombas, Calle, Empuja, Hamburguesa, Meteoros, Neón, Pompas, Serpiente and Tuberías. Ram timed out.
- Chromium storage passed. WebKit lost the connection on reload. App skip and arrival timed out, intro expected hola in the opening hand. Other app regressions passed (first, connections, progress, resume, adventure, album, bakery, cards, family, league, missions, rewards, route, sentences, station, village, fit).
- Engage expected over 100 at station 1 and received 33. Type check reported eight errors in the two root server entries. Strict voice check flagged 13 audio rows and eight absent lines, below.

## Voice handoff from strict check

```
12805 clips, 329.8 min, problems: 13
   ('villagerF', 'Repaso: el campo, la planta, el árbol y el río. ¡Muy bien!', 4.75, 0.0, -20.7)
   ('elder', 'Toma estas gemas para el viaje. La Puerta Angosta te espera. Ve al oeste. ¡Ve, peregrino!', 5.69, 0.0, -20.2)
   ('villagerM', 'Casi: esta calle es el castillo. ¡Cruza por la PLANTA!', 3.72, -0.0, -19.9)
   ('villagerM', 'Casi: esta calle es el norte. ¡Cruza por el OESTE!', 3.41, 0.0, -19.6)
   ('narrator', 'esposo', 0.82, -0.1, -21.7)
   ('narrator', 'la confianza', 1.08, 0.0, -20.6)
   ('narrator', 'historiador', 0.86, -0.0, -20.3)
   ('narrator', 'No me convencen sus argumentos.', 2.04, -0.0, -20.1)
   ('narrator', 'Es más bien rico que pobre.', 1.8, -0.1, -20.4)
   ('narrator', 'Alcanzamos la cima de la montaña.', 2.38, -0.0, -22.1)
   ('narrator', 'Cruza la piscina.', 1.22, 0.0, -19.3)
   ('narrator', 'Cruza en la balsa.', 1.25, 0.0, -18.1)
   ('narrator', 'Cruza el estanque.', 1.22, 0.0, -18.7)
11721 lines the games can say: 8 not in the manifest
   no recording: 'hipopótamo'
   no recording: 'overol'
   no recording: 'géiser'
   no recording: 'hiedra'
   no recording: 'tlacuache'
   no recording: 'ciempiés'
   no recording: 'El carro pasa despacio el tope.'
   no recording: 'El puercoespín tiene muchas púas.'
```

## Child-facing fixes

- Sideways WebKit, 741 × 323 with gear. Reproduced short taps, then registered correct choices on 1–10 in Parejas, Defensor, Carrera and Flipper, and 1–10 in Carriles after a second pass. The tap probes had assumed a fixed board and a fixed traveler position. They now touch transformed card centers and the actual traveler. Picking a lane speeds up only the committed approach. Flipper launches a reserved ball without the idle hold. The probe now requires a Flipper answer.
- Six games passed 189 contract cases after the pilot control fix. A controller Start hands over immediately. The automatic demo fades separately and uses the same scale on both axes. The listening inspector now converts via the canvas bounds and engine transform. A defensive pulse alone in Tuberías could let a floor enemy hit an idle player. All 12 short and delayed probes at 1/5/10 passed after fixing collision eligibility.
- Adivina scored one word from lever-only play at level 10. Its first wheel now starts stationary and unsolved. All 28 cases passed three consecutive runs. A shared win guard also rejects an early finish outside exams.
- The first movement still responds instantly but the next instruction waits for playback. The word and first question already buffered input. Audio now waits through loads, retries actual stalls, and reserves first calls ahead of chatter. Removed the extra unconditional call after a slow loading cover. Speaker prompts retire when the graded word is cleared. Preloaded finish effects and reserved two mixer voices for accents. Media events do not prove pronunciation or device loudness.
- Keep reserves 64 Ki characters outside the backup so a full browser with no diary can still save. A failed import clears any partially written replacement before restoring old keys. WebKit and Chromium passed the storage suite including a 200-character expansion with zero diary, recovery, transfer and erase. The legacy-save simulation preserved old proof and gear. Finite headroom cannot guarantee writes after both stores are completely exhausted.
- Deferred resize writes to the next animation frame and stopped clearing an unchanged canvas. Honda passed WebKit at 1, 2, 5 and 10. Original L2 error was “ResizeObserver loop completed with undelivered notifications”. It was intermittent. Removed syllable breaks and preserved spaced slashes. The independent phone check used a fixed width of 190 for a 154–260 unit card and measured transformed text in the wrong space. It now checks the actual inner cell in canvas pixels. Parejas passed the same four levels. Inspection now opens the right adventure world and verifies verbatim sentence fragments against the containing recording.
- Carried final board size into recording. Fixed boards and spelling games report remaining matches or distinct playable glyphs instead of counting sampled words. A new listening flag opens print practice after unaided recognition, and three misses revoke it. A clean first find can unlock print without a grade. Matching has speaker cards. Retained exam rules. Added persistence, hint and exam checks to sim-engine. Explicit spelling, sentence construction and packs without pictures still require some literacy.
- Separated several confusing picture pairs. Matched order cards to curriculum actions only when the gloss and verb agree. Kept distinct meanings separate. The first lesson now includes the existing greeting. Intro and partial-skip checks passed WebKit and Chromium in both orientations.
- The set test now checks all 41 exact sizes, including the two empty review stations, the short 33-word opening set and the original large-set threshold on a 437-word set. TypeScript passed with local declarations for the subset of the Bun runtime and the generated SSR fetch entry used by the distribution scripts. This did not test an SSR deployment.

### Integration retest

At a2fdf904 the static build passed all 3,296 contract rows, all 330 touch probes (1/5/10), layout at 1/5/10, 110 opening word runs and the 40 road starts. The listening, collision, reckless play, storage, engagement, learning, guess, journey, typing, SRS, music and equipment checks passed. The station sweep sometimes read the previous card before React had committed the new one. Waited for its station ID before the original assertions. All 164 station states passed in each orientation and both browsers.

The 55-game phone sweep returned 53 successes, one duplicate sound failure in Parejas and no response from Ahorcado. Stopped just the stalled inspector. Ahorcado passed alone. Removed a second call for the matched half in Parejas and passed WebKit 1/2/5/10. Fixed the shared popup scale (three affected titles passed a stretch rerun) and 47 long sideways meanings (5,183 entries in four modes, zero remaining overflow). Aventura's coin intentionally turns edge-on. Strict voice findings remain. The guess model still credits a small fraction of random choices. Its result is evidence against promising zero lucky answers.

## First hour design decisions

Recorded fresh 393 × 750 and 741 × 323 starts. Compared the phone frames to targeted reruns with the same screens. These are design judgments, not child testing. The last column names the implemented choice and the visible difference.

| Moment | Three options considered | Decision and comparison |
|---|---|---|
| 1. Title against clouds | Darken sky, move logo, back the small type | A compact navy panel removes the doubled shadow and keeps the sky visible. |
| 2. Skin choice | Enlarge circle, add check, change border | A white check on teal distinguishes all five selections even without hue. Checked 393, 741 and 568 widths. |
| 3. First arrow | Hide unrelated keys, animate hand faster, isolate the lit key | A steady dark arrow over gold replaces the fading arrow. The open hand stays dim until needed. |
| 4. Star and chest | Hide them, point back at controls, accept direct touches | Their moving centers now respond like the thumb buttons. The jump apex uses character units so it also works on a 260-high phone. |
| 5. Meadow to cards | Keep blue, reuse the meadow, add a traveling transition | The same meadow stays dimly visible behind the cards. Reserved space for the shelf instead of drawing it over the hand. |
| 6. Listening cue | Flash the board, pulse all cards, animate speaker waves | The replay button shows playback and has its own row clear of progress dots. |
| 7. First mistake | Shake harder, show a popup, mark the chosen picture | Red cross and green check stay attached to the chosen picture and leave the other choices clear. |
| 8. Simón at the bottom edge | Smaller drums, tighter orbit, extend the visible floor | Kept the touch areas. Showing the full floor puts ground under the lower rims even sideways. |
| 9. Piedras at launch | Remove upstream prizes, arrow tutorial, separate launch from steering | Upstream prizes and obstacles appear at takeoff. A cyan cursor below the chosen lane replaces the misleading gold ring around a potential wrong answer. |
| 10. Frases after the spoken strip | Replay on hold, number the cars, carry pictures onto cars | Illustrated meaningful wagons, including distractors, using the same glossary. Unpictured pieces like articles keep their lettering. Replayed Toca la puerta in both orientations and saw the touch and door pictures. This still demands word order and some reading. |

## Interruption and load tests

- A cancelled touch in Burbujas passed through the normal release handler. Three interrupted gestures (cancel, blur, turn) produced four releases. One canvas finger now owns the gesture, separately from the thumb buttons. Interrupted actions abandon the drag or charge, clear keys and ignore stale releases. Added join-interrupt.cjs. Chromium and WebKit produced zero accidental releases in Burbujas, Conecta, Bandejas and Adivina. Twenty rapid playfield taps after interruption still reached the scene. Reload released the pointer.
- Added join-start.cjs. WebKit tapped actual painted star and chest positions, chose a wrong card and recovered at 393 × 750, 741 × 323 and 568 × 260 with rotation during the jump. The small profile delayed audio requests by 680 ms. Checked visible feedback and media completions. Chromium slow loading at 400 KiB/s and 150 ms latency after shell load opened Parejas, Carrera, Defensor, Carriles, Flipper, Simón, Frases, Piedras and Honda in 834–2,154 ms at level 3. Inspected those nine initial screens.
- Traced 2,057 answer calls on correct runs at levels 1/5/10 in all 55 games. None lacked choice metadata. One final match in Parejas or Conecta is reported as one remaining choice. Added the evidence and a positive-count assertion to the contract. Ten games with special formats passed 283 targeted cases.
- Paired localhost Chromium comparison of the joined tree (78abe6b3) and c6e3a146, same assets and viewport per pair. First 12 pairs had noisier frame intervals (13.0 → 14.45 ms median). With order and orientation counterbalanced, 24 pairs across Simón, Frases, Parejas and Piedras measured median title frame 189 → 186 ms, launch to cover opening 225 → 219.5 ms, frame interval 14.5 → 14.3 ms and draw submission 0.125 → 0.129 ms. No material change in this sample. Other tests were running. These numbers do not guarantee a frame rate on a physical phone.

## What happened on the two first hours

I reviewed the chronological contact sheets from both 3,600-second fresh starts (4,241 upright frames and 3,546 sideways), enlarged selected scenes and used focused reruns for comparisons. Chromium ran real-clock media and controls with scripted road input and game solvers. These were automated playthroughs. The later changes were checked on the affected parts of the journey.

- The prompt audit with COMPLETE=1 matched 207 upright and 111 sideways questions to prior presentations or previews. Across 109 and 105 presentations respectively, no missing preview, unseen token or question without an earlier completed recording was found. These counts cover the traced prompts. They do not measure what the player retained.
- No overlapping voice intervals in 1,084 and 1,384 logged playback intervals. Investigate the short intervals (27 and 20 more than 120 ms short) and logs without an end (23 and 15 starts). Some split a single clip over two playback intervals, others include leaving, skipping or the recording ending. Check road three around agua on hardware. No blanket claim that every clip finished or was easy to understand.
- The original hour inputs got through two roads and retried road three. The market order and the push action differed from the recorded moves. A second fresh trip with the matching market placements and timed push reached the fourth stop both ways in 1,841 and 1,852 seconds, three roads and six wins each, without injecting progress. Each replay logged 98 presentations and 99 traced questions with prior completed audio. The route is traversable. The automation cannot establish that a new child will discover the push.
- The sentence replay attributed the settings sample to the first sentence when loading took longer than its fixed delay. It now waits for the sample to end before testing the exact file, line, count and fit. Nine encountered sentences passed in both browsers and orientations.

## Handoff for artwork, speech and roads

- Use a face and consoling hand for *el consuelo*, a clear brother cue for *hermano*, a finish tape for *ganó* and a cup and saucer for *El café*. Also request distinct pilgrim dodging and stopping poses, mission goal icons and picture support for unillustrated early sentence pieces where possible. The word preflight counts 3,941 pictured words out of 5,000. A picture can still be ambiguous.
- The eight missing recordings and 13 flagged recordings above are the strict voice list. The app team also requested short recorded explanations of league rank, mission targets and progress totals. No new script or media added.
- For the road owner, review the first road's clustered instructions and immediate repeats, the market and stone push in road three, the shield name mismatch on road five and the 119 spelling differences noted in ENGINE-REPORT. Check gate choice counts and preview order on forced road tasks. Road internals were left with their owner. Starting all 40 roads is separate from finishing all 40.

## Final checks and targeted reruns

The joined checkpoint is 78abe6b3. The broad sweep ran on static build 1aee5e6d63. After the issues below, targeted retests used builds 9948ec2c4d and 21031f9768. The last build matches the source at f93dacc8. No changes to road files, the bible, word data, pictures or audio after joining. No PR or other branch updates.

### Gameplay

Chromium ran one process per game and orientation with a simulated clock, controlled packs and muted audio. Upright boy at 393 × 750 and sideways girl with full gear at 741 × 323. Checked each game, level and pack in the raw records and read the actual endWin flag.

| Scenario | Cases | Wins | Result |
|---|---:|---:|---|
| A, correct | 1,100 | 1,100 | Goal met with zero errors |
| B, long, short and unpictured words | 3,300 | 3,300 | Goal met with zero errors |
| C, ignore the words, including fixed lanes and floors | 1,820 | 0 | 1,537 losses, 283 stalled to the time limit |
| D, deliberately wrong | 1,100 | 0 | A penalty and zero progress in every run |
| E, simulated gamepad | 1,100 | 1,100 | Full level completed |
| Total | 8,420 | 5,500 | All expected outcomes |

All 90,258 logged answer calls supplied a positive choice count. Counts of one only occurred in Parejas and Conecta. Minimum tested goal was eight. The separate reckless probe won zero of 330 simulated attempts at levels 1 and 10. That is evidence for these strategies. Random play can pick correct answers by luck. The exponential guess simulation credited 0.16 words per 100, a learning statistic separate from wins.

### Failures investigated during the sweep

- The first sideways Carriles level 1 tap probe showed no answer after two touches. The probe checked the result of steering before the game update that commits the turn. It now sends exactly one touch, checks the chosen lane on update and requires a single true answer within 5.5 simulated seconds with an 18-second wall limit. Three consecutive passes. The release retest of Carriles and Frases passed all 40 WebKit cases, one touch at every Carriles fork.
- The separate WebKit phone inspection passed 54/55 at level 1. Frases reported LATE 2/3 because the badge moved the painted text off the wagon center. The inspector now gets the drawn label coordinate, preserving its tolerance and the actual answer bounds. Passed three times at level 1, then at 1/5/10 on the release build. All 140 Frases contract cases passed again.
- The rewards check caught a pending music request during reload. The storage inspector also printed a WebKit request failure for the effects bank and music despite a zero exit code. Both loaders now abort pending requests on departure and reopen on return. The inspector now exits with failure on any bad result. Three consecutive full WebKit storage passes and one Chromium pass on the final build. Both browsers passed forced delayed downloads during page hide and return. Rewards passed in both browsers and orientations. Music passed all 95 games and roads.
- The equipment probe answered Simón during the call and never reached the first timed attack. It now waits out the protected opening, checks timing reads both with and without gear, propagates exceptions and fails on absent effects. All 55 reported the expected life, hint, shield and revive differences and read the timing modifier.
- All 330 sampled layout inspections at levels 1/5/10 passed. The stretch detector still flags the intentional rotating coin at 0.54–1.00 width in upright Aventura. No text failed that detector. All four caption modes fit 5,183 entries per orientation.
- Passed 110/110 new-word probes, 115 listening probes across 55 games with zero waiting damage, and 40/40 independent road starts. The 30 collision traces are diagnostic. Fourteen did not reach the proximity threshold. The longest interval in Nieve at level 1 was 5.62 seconds, which includes its opening protection. They do not establish every possible collision.
- Passed the lesson checks, engagement, engine and return simulations, TypeScript, app progression and rotation checks. Build with ALLOW_MISSING_VOICE=1 produced 14,420 files. The build warns of a large bundle. Strict voice remains red with the exact findings above. No audio or picture was replaced.

### Per-game evidence from the broad sweep

Each cell lists upright + sideways successes before targeted retests. The initial WebKit count was 1,099/1,100 with no false answers. Including the single-touch Carriles retest, all 1,100 distinct game, level and orientation combinations have a successful probe. Most probes exercise the first actionable choice. They are not exhaustive coverage of every coordinate, multi-touch sequence or device. The Aventura coin flag remains intentional.

| Game | A–E | WebKit touch | Layout | Stretch |
|---|---|---|---|---|
| conecta | 80 + 80 | 10 + 10 | 3 + 3 | 1 + 1 |
| parejas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| bandejas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| aviones | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| piedras | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| simon | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| frases | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| ahorcado | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| laberinto | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| empuja | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| escalada | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| columnas | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| pildoras | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| carriles | 70 + 70 | 10 + **9/10** | 3 + 3 | 1 + 1 |
| burbujas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| adivina | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| buscaminas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| calle | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| deletrea | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| piramide | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| pompas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| vuelo | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| bombas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| defensor | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| justa | 100 + 100 | 10 + 10 | 3 + 3 | 1 + 1 |
| ladrillos | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| zona | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| aventura | 70 + 70 | 10 + 10 | 3 + 3 | **0/1** + 1 |
| barriles | 110 + 110 | 10 + 10 | 3 + 3 | 1 + 1 |
| invasores | 100 + 100 | 10 + 10 | 3 + 3 | 1 + 1 |
| neon | 100 + 100 | 10 + 10 | 3 + 3 | 1 + 1 |
| bloques | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| campanas | 100 + 100 | 10 + 10 | 3 + 3 | 1 + 1 |
| gemas | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| escuadron | 100 + 100 | 10 + 10 | 3 + 3 | 1 + 1 |
| comecocos | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| tunel | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| selva | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| flipper | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| comando | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| meteoros | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| rayo | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| serpiente | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| honda | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| arcoiris | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| carrera | 90 + 90 | 10 + 10 | 3 + 3 | 1 + 1 |
| misiles | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| modulo | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| ciempies | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| capsulas | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| nieve | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| tuberias | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| excava | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| hamburguesa | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |
| crucigrama | 70 + 70 | 10 + 10 | 3 + 3 | 1 + 1 |

## Part 3 follow-up — portrait size and life

Compared 55 games × levels 1, 5 and 10 at 393 × 750, with the same save setup and vocabulary seed on each side. Reviewed all 165 views before and again after, including the three replacement frames for Deletrea. These are sampled opening views. Escalada starts with a jump and Buscaminas with a beacon, so those frames show the first action rather than the later word choices. Reviewed the first landing in Pirámide separately.

To reproduce the sheet, run `QUEST_URL=<preview> node scripts/inspect/size-life.cjs <folder>` once per build (before at 9a5b737f). Then run `node scripts/inspect/size-sheet.cjs <after-folder> <before-folder>`. The result includes levels.jpg and a standalone levels.html. Tap a frame to enlarge it and compare just that view. The Wi-Fi copy loads individual images on demand. The captures stay outside the repository.

### Ten scenes with the least depth or sense of place

I prioritized large uninterrupted surfaces, identical spaces between levels, and cases where it was hard to tell the player or landing spot from the floor. Each change uses existing artwork. The earlier request for an Empuja socket is covered by the painted star and recessed markings below. The distant layers share a cropped canvas cached per scene and width. A small horizontal drift moves that layer without repainting its individual objects every frame. The board, prompt and pictures stay on top.

| Game | What I kept after comparison |
| --- | --- |
| Piedras | A horizon, rocky banks, flocks and breaking foam. The scene opens into green cliffs, snowy peaks and a castle at 1/5/10. Moved the stepping stones and their touch zone together, leaving room for the jump arrow. Picture draws grew from 56 to 64 px. |
| Escalada | Swaying foreground plants and crystals, a passing bird or firefly and clearer cloud depth. Made both the pilgrim and later choice pictures bigger. |
| Laberinto | A view past the bottom hedge into the valley. Drew the chest before the walker so the lid no longer hides the face. |
| Empuja | A working dock with a cart or boat. Recessed gold star and cyan sockets stand out on wood and ice. The character stays compact with a picture directly overhead. |
| Bombas | A distant skyline and drifting sparks beyond the floor. Lowered the upright board and its touch origin together to clear the first row. |
| Excava | A mine beneath the playable shaft, mineral detail and moving cart. More space between the status bar and entrance. |
| Carrera | Moving trees and roadside shadows now show the track's direction in portrait. Larger fuel pictures, fewer drawing bands along straight sections. |
| Ciempiés | Painted horizons and fireflies at the edge of the field, with a bigger cannon and clearer choices. |
| Serpiente | A larger head, grove, butterfly or firefly below the grid. No extra objects in the route. |
| Buscaminas | Moving sea life and bubbles or lamp light outside the grid. Removed trial decorative shells that resembled prizes. Cleared the moving beacon of crossing lines. |

### Size decisions in the other games

The target is about 94 visible pixels on this phone. Piedras and Escalada went from about 73 to 98 pixels, measured head to feet in the opening images. The offscreen character canvases include transparent padding, so their full dimensions overstate visible height.

- Enlarged Aventura, Adivina, Comando, Selva and Arcoíris. Lifted the Arcoíris choice row in both drawing and selection. Tuberías uses the space up to the next pipe.
- Gave Hamburguesa, Nieve and Pompas more vertical space with matching position calculations. Rejected a fixed close view in Pompas that hid the upper pearl. The view now eases out during aiming and moves closer for the chase.
- Moved Ahorcado's hanging picture away from the balloons and enlarged the rider. In Crucigrama, Pirámide and Deletrea the character grows where the word, summit or top of the lift allows it.
- Left the other 32 games unchanged. The frame target is for a visible player. Some scenes have no human player. Kept the whole route visible on tight grids, the floor above in Barriles, clearance for fast ships, and the distinction between a rider and mount in Justa. A close crop would hide choices, hazards or the next landing.

### Follow-up verification

Reached 3,340 passing contract cases in the 23 changed games at levels 1–10, both orientations. A, B and E supplied 460 normal wins, 1,380 stress wins and 460 gamepad wins. C and D supplied 580 word-ignoring and 460 wrong-word attempts with zero wins. All 138 layout inspections passed at 1/5/10 in both orientations. TypeScript and the 14,420-file static build passed. A first draft of Crucigrama shadowed the letter wheel's size function. The compiler and browser both caught it. Renamed the local variable, then passed three consecutive upright 70-case sets and the sideways set. No checks were relaxed.

All 460 distinct WebKit touch probes at 1–10 passed, upright and sideways. These cover the first actionable choice, including multi-tap sequences. Used a fresh browser per game, level and orientation after a shared WebKit run stalled. Rechecked Pompas after the camera adjustment. The follow-up numbers count the final configuration once per case.

Paired the previous preview and the revised static build on localhost in Chromium, portrait level 5, all 23 changed games. Alternated order by game and sampled 90 real frame intervals per run following a 320 ms warm-up. Of 2,070 intervals per build, zero exceeded 50 ms on either build. The median of per-game means stayed at 8.33 ms. The median of the per-game 95th percentiles moved from 9.7 to 9.8 ms. Median start to ready was 357.4 and 357.5 ms. This short opening sample shows no material change in cadence. It does not measure late boss fights, hardware throttling or a physical iPhone.

Verified both preview addresses in WebKit against the final bundle quest-OSR_ZYm1.js, including the first interaction and registry of 55. Verified the 165-image sheet, individual zoom comparisons, whole-sheet toggle and the JPEG served over Wi-Fi. Existing voice and road findings above remain open. No new game text, picture files or recordings.

## iPhone follow-up • 1. Before play

Each game now starts with a fixed bank of introduced forms, including orders. A mid-game sighting or an old mastery score cannot certify a new form. Old scores stay intact. The board opens with two pictures, grows to three and then uses the full lesson. A miss lights and speaks the solution, then moves it to the back. Practice records the choice count without charging hearts or advancing a box. The first control walk and its cards use one shared six-slot budget. Normal games use up to four with fewer when practice is full. A first board still needs four independent choices. A return to Simón now checks four refreshed pads. Larger market and memory boards wait for a larger bank.

- Ran the new-save driver in game order, levels 1–5 at stop 0 and 6–10 at stop 39. The first pass caught a short-sentence filter in Frases that could leave two examples. After fixing it, all ten Frases wins completed, bringing coverage to 550 wins. The driver checks every drawn option and scored form against actual Meet cards. It simulates media completion for speed.
- Inspected WebKit pictures for 1–6 words at 393×750 and 741×323. Each run included a miss and a return. The layout measurement waits until the half-second entry rotation ends. TypeScript and the engine simulation passed, including 40 fresh road budgets and 400 shared board draws.
- **Worker 2 handoff.** The path launch freezes the taught forms in `roadChoices()` in store.ts. Use this for private portals and commands too. The shared picker restricts its draws, but a path that constructs a question independently can still bypass it. No private path files were opened or changed. The 40 checks above cover the shared boundary only.

## 2. An answer the child can see

The shared Session lets the impact play, freezes movement and results, then shows the correct picture with the exact Spanish form and calls its clip. It stays at least 1.95 seconds from impact, normally through speech plus 480 ms, with a nine-second stall limit. Even a final heart gets the card. Two intervening answers make a miss eligible for the next compatible draw. Solving the same word on a persistent board cancels that return. A level can end before another draw, in which case the ordinary learning record retains the miss.

- scripts/qa/correction.cjs drove an actual wrong move on each of the 55 games at level 1. Reviewed 110 WebKit captures, upright and sideways. Some early captures had a dim background and no visible card despite a valid DOM rectangle. Removed the transparent first frame and checked opacity. Separate orientation passes resolved rotation timeouts. One WebKit screenshot stream failed on sideways Carriles and passed on an isolated rerun.
- scripts/qa/recall-delay.cjs tested 55 delayed returns and 55 last-heart cases directly at the Session boundary. TypeScript passed. Audio evidence checks clip dispatch, not physical iPhone speaker output. These controls and the solution card are in the games. Path-specific feedback remains with Worker 2.

## 3. Play between calls

The 39 action games marked • give the player a physical challenge after three answers. Natural time between answers and the next board counts first. For the remaining time 30 games use their existing game physics without the radio and nine use a movement, shooting or ball challenge where the main obstacles always carry words. A gold meter counts down. Crashes burn bonus coins. The main clock, score, hearts and Spanish progress stay frozen and hints cannot be spent. The eight-answer floor stays, as do Aventura’s authored gates. No cadence changes in the 16 board, memory and language games.

The first playthrough exposed extra calls in Zona and Escalada. Both now respect the silent interval. A first timing pass shortened the average final level from 92 s to 70 s. Reinvested the time in longer playable stretches as the number of removed questions increases, up to 19.5 s.

A 106 s gap in Arcoíris level 6 reproduced twice. On the second peak after falling back from shelf 5 to 4, both the arrow and steering still aimed above shelf 5. Now they use the actual landing while respawn keeps the checkpoint. The driver checks this after every landing. All three repeats passed 28/28, the level 6 gap fell to 14.82 s each time, and ten fresh-save wins passed again. Cleared leftover controls guidance at the exact changeover and blocked hint consumption between questions. Inspected the level 5 bonus captures for all 39. The first set revealed stale prompt bars. The second set had none.

The complete pass recorded 1,648/1,648 contract cases and 550/550 separate fresh-save wins. The driver asserts every simulated bonus frame preserves the question count, progress, result, clock, hearts and score. Ignoring Spanish or always choosing wrong did not win in the negative cases. The table uses the last Arcoíris rerun. Across 390 action levels mean duration went from 82.7 to 85.4 s. Level 1 still requires at least eight and takes 86.3 s on average versus 74.2. Level 5 went from 84.4 to 86.3 and level 10 from 91.8 to 87.8, with 8.13 calls instead of 15.92. Ordinary play can exceed the metered window, notably in Zona. The longest measured action gap was 23.7 s.

Measured with scripts/qa/game-contract.cjs, correct normal play on levels 1–10. Q/min is the mean of ten board requests per simulated minute rates, not individual letters, moves or repeated audio. Gap is the maximum measured opening or time between an answer and the next question including the playable interval. Seconds is mean level duration. Random boards vary. Timings exclude the opening lesson and are not human response times.

| Game | Old Q/min | Old gap s | Old seconds | New Q/min | New gap s | New seconds |
|---|---:|---:|---:|---:|---:|---:|
| carriles • | 9.62 | 3.9 | 74.0 | 6.02 | 19.5 | 79.8 |
| invasores • | 11.12 | 14.3 | 64.6 | 6.24 | 19.5 | 77.5 |
| simon | 7.15 | 1.8 | 40.8 | 7.10 | 1.8 | 41.2 |
| zona • | 9.05 | 22.3 | 79.8 | 5.79 | 23.7 | 83.0 |
| aventura • | 6.79 | 6.0 | 77.8 | 5.87 | 10.1 | 89.7 |
| bloques | 10.05 | 5.2 | 83.2 | 10.09 | 2.6 | 82.8 |
| columnas | 9.59 | 3.0 | 87.2 | 9.60 | 3.3 | 87.0 |
| pildoras | 9.55 | 17.8 | 88.7 | 9.41 | 22.5 | 90.0 |
| gemas | 8.35 | 7.0 | 100.1 | 8.39 | 6.2 | 99.7 |
| burbujas | 9.66 | 7.0 | 99.2 | 9.61 | 7.1 | 99.6 |
| vuelo • | 7.49 | 7.7 | 95.1 | 4.89 | 19.5 | 98.3 |
| escalada • | 9.54 | 9.8 | 74.4 | 5.83 | 19.5 | 82.6 |
| ahorcado | 11.12 | 5.5 | 64.0 | 11.18 | 5.5 | 63.5 |
| adivina | 14.38 | 2.5 | 58.2 | 14.67 | 2.5 | 56.7 |
| crucigrama | 19.18 | 2.5 | 37.2 | 18.50 | 2.5 | 38.6 |
| deletrea | 6.99 | 1.4 | 102.4 | 6.78 | 1.4 | 105.2 |
| parejas | 2.75 | 3.0 | 91.5 | 2.75 | 3.0 | 91.8 |
| conecta | 3.02 | 2.1 | 86.2 | 3.02 | 2.1 | 86.1 |
| bandejas | 3.54 | 1.1 | 85.3 | 3.53 | 1.1 | 85.4 |
| frases | 8.00 | 3.0 | 89.1 | 8.01 | 3.0 | 88.9 |
| carrera • | 9.58 | 1.1 | 74.8 | 6.03 | 19.5 | 80.0 |
| barriles • | 6.54 | 2.4 | 108.8 | 4.60 | 19.5 | 104.7 |
| tuberias • | 9.60 | 5.5 | 74.1 | 6.25 | 19.5 | 76.7 |
| comando • | 9.82 | 11.7 | 72.5 | 6.04 | 19.5 | 79.8 |
| piramide • | 8.32 | 4.5 | 94.9 | 5.88 | 19.5 | 93.7 |
| justa • | 6.86 | 10.7 | 104.0 | 4.69 | 19.5 | 102.6 |
| excava • | 8.33 | 12.2 | 85.6 | 5.34 | 19.5 | 90.3 |
| hamburguesa • | 8.53 | 7.0 | 83.5 | 5.33 | 19.5 | 90.1 |
| arcoiris • | 8.20 | 7.5 | 87.3 | 5.21 | 19.5 | 92.2 |
| pompas • | 9.12 | 8.4 | 84.5 | 5.91 | 19.5 | 91.6 |
| nieve • | 7.75 | 12.1 | 92.7 | 4.90 | 19.5 | 97.9 |
| selva • | 8.34 | 16.2 | 86.8 | 5.57 | 19.5 | 86.3 |
| empuja | 10.40 | 3.7 | 68.6 | 10.40 | 3.7 | 68.6 |
| piedras • | 10.26 | 7.7 | 69.4 | 7.36 | 19.5 | 65.3 |
| honda • | 9.03 | 1.7 | 78.9 | 5.84 | 19.5 | 82.4 |
| ladrillos • | 10.49 | 7.4 | 69.9 | 6.67 | 19.5 | 73.5 |
| buscaminas | 11.50 | 4.2 | 61.8 | 11.49 | 4.3 | 61.8 |
| bombas • | 6.79 | 17.1 | 105.3 | 5.07 | 20.1 | 95.3 |
| flipper • | 10.71 | 1.5 | 67.1 | 6.49 | 19.5 | 74.1 |
| misiles • | 7.62 | 12.2 | 94.3 | 4.90 | 19.5 | 97.9 |
| laberinto • | 10.78 | 3.5 | 66.1 | 6.18 | 19.5 | 77.8 |
| calle • | 11.55 | 2.1 | 72.4 | 7.66 | 19.5 | 78.4 |
| serpiente • | 8.23 | 12.0 | 87.1 | 5.18 | 19.5 | 92.8 |
| comecocos • | 7.71 | 5.4 | 92.1 | 5.49 | 19.5 | 87.5 |
| defensor • | 7.35 | 14.7 | 97.5 | 5.08 | 19.5 | 95.2 |
| aviones • | 8.53 | 2.5 | 83.4 | 5.74 | 19.5 | 83.8 |
| capsulas • | 9.34 | 5.7 | 76.2 | 5.25 | 19.5 | 92.9 |
| modulo • | 7.25 | 12.4 | 98.1 | 5.18 | 19.5 | 92.5 |
| campanas • | 8.74 | 3.4 | 81.3 | 5.97 | 19.5 | 80.4 |
| rayo • | 8.11 | 3.8 | 87.8 | 5.90 | 19.5 | 81.3 |
| tunel • | 9.22 | 3.1 | 77.0 | 6.12 | 19.5 | 78.6 |
| ciempies • | 12.47 | 6.8 | 57.2 | 7.39 | 23.1 | 65.8 |
| meteoros • | 8.21 | 5.8 | 86.8 | 5.92 | 19.5 | 81.4 |
| neon • | 9.54 | 7.0 | 74.7 | 6.85 | 19.5 | 70.2 |
| escuadron • | 8.01 | 10.8 | 88.8 | 5.48 | 19.5 | 87.7 |

## 4. Results and praise

Games now build review cards from the exact forms answered in that session. Repeats share a card, orange frames come first, and previews with no attempts stay off the page. For paths the public record function keeps the current run’s attempts in memory. It resets at the next launch. The forty shared-bank simulations also check an empty history, one wrong answer and one recovery. Private path events that never reach record remain outside this evidence.

The coin button and the headline use the existing narrator clips. One star gets “bien”, two get “muy bien”, three get “¡Excelente!” and a loss gets “¡Casi!”. All four files were present and readable. Official exam announcements stay unchanged. No new spoken lines or clips.

The review grid reserves the navigation area and resizes on rotation. At first a 20-card loss on a sideways phone squeezed the cards down to 19 px. Putting the praise beneath the stars in landscape freed space. The results panel also suppresses leftover captions, including a chest message that covered the first row during testing. Reduced-motion mode gets the same layout.

A further visual check caught a missing hero after Parejas despite intact stars, shadows and controls. On the same 1280×1536 costume sheet a previously painted frame changed from 24,370 opaque pixels to zero. WebKit retained the canvas dimensions and discarded its contents during a long accelerated game. Checking at mount and with an ordinary timer both missed that transition. The cache now detects lost contexts and checks one pixel in unused padding at stage entry and on early displayed frames. This also runs on return from a long stall. Healthy sheets are retained. No picture files changed.

The fresh-save driver now compares each attempted form and its exact right/wrong totals to the engine’s result history. All 550 level histories matched, with all 550 levels won. These runs accelerate speech completion. The WebKit result driver checks real game settlement and synthetic histories with 0–24 cards, duplicate forms, unseen options, long words, all star counts, button hit tests, clipping, unwanted captions and the hero. It deliberately clears a costume before the four-word result. The game driver uses a normal word fixture, including for Frases. The separate new-player driver uses the actual first sentences.

Final WebKit run 24/24 at 393×750 and 741×323. Inspected the rendered results including the recovered hero after Parejas in both orientations. TypeScript, the engine simulation, all 55 delayed-return and last-heart checks and the static build with ALLOW_MISSING_VOICE=1 passed. Both preview addresses served the built HTML, script, stylesheet and service worker (3c81420261). Physical phone audio and Worker 2’s private path questions remain unverified.

## Pacific Squadron and the 550-level replay

This replaces the play-break design and measurements in section 3. Baseline 754452b8, game code through 58593e7f. No change to words, art, recordings, path files, lesson limits or the rules for Spanish credit.

### Reproduction and fixes

- In Escuadrilla del Pacífico (`aviones`), a finger already on the glass failed to resume motion when a call arrived. In 20/20 original WebKit probes the plane stayed in place. For example, three samples gave x = 259, 259, 259 with the scene clock stuck at 1.6 seconds. The input wrapper now treats real drag movement as play. Hover and cancellation do not choose a card. The plane keeps moving while a drop is available. Sliding toward a far parachute cannot collect the nearer one in passing. Waiting on the carrier no longer times out or docks automatically. The flag shows correct answers out of the goal. The plane icon counts patrols.
- The old controller started and abandoned a second scene during free play. The before trace counted 767 such excursions in 387 action levels. In the 39 action games the engine now delays dealing the next question. The same scene, clock and input continue. Hazards during the bonus can cost treasure, never a heart. The shared engine protects the last dodge as control returns. The 16 board, puzzle and language games keep their own rules.
- The first trace showed eight scored Pacific calls. A new save also had four introductions and four practice choices before flying. Those are separate interactions. The same four words can be asked again. The lesson does not increase the goal. Seven correct drops and the landing earn eight. An actual mistake requires another attempt.
- There really were 42 surplus correct answers on perfect play across 26 levels. Calle needed 20 extra, Pirámide 12 and Pompas 10. The physical endpoints now match the goal. Laberinto also consumed an extra correct chest after a miss. Its jam now clears while advancing the seal. A later blind test won by repeatedly opening the first chest. Balanced chest placements now distribute the key across the three positions, and all three camping strategies are tested. Misiles also separates the first named target from automatic defence.
- Extended the running and climbing routes through the break, kept moving traffic and collectibles in Carrera, and retained boulder interception in Honda. Reopened supply delivery when Defensor and Excava reached the next physical milestone early. Aventura could get stuck jumping on an answer block after a mistake. A deliberate jump from its centre now works from above too.
- A slide from below the pictures was ignored in Rayo, and Escalada sometimes scored the starting lane. The added test failed 16 times in the first 36 mixed tap and drag cases. The player now aims during the slide and releases on the picture. Repeated the test including cancellation on all ten levels three times, 120/120 per pass.

### Evidence and limits

- Ran all 550 fresh-save levels before and again after the change. The strengthened `little-lesson.cjs` exercises actual lesson cards and practice choices with accelerated presentation and media completion. It uses the early route on levels 1–5 and the late route on 6–10. The test checks the bank, rounds, sampled rendered items, answers and results. Every sample showed four forms. All 550 won with exactly the goal and no other vocabulary detected. The 550 returning launches in `sim-engine.ts` separately exercise prior scores, preview-only exposure, practice and storage reloads. The shared selector passed the 40 path budgets. Private path scenes were outside this replay.
- In the fresh runs, 384 action levels required eight right answers, four required nine and two required ten. The latter six are longer Aventura maps. The 782 measured intervals after groups of three ran from 10.13 to 17.76 seconds on standard speed. The other sixteen games retain their own goals. Multiple correct moves can share one board. All 390 action levels also won after one deliberate mistake on the third choice, with one penalty and one extra board.
- Contract results combine a full run with the latest reruns for corrected games. Across 1,654 cases, 550 ordinary wins, 495 stress wins, 279 blind attempts blocked, 165 wrong-only attempts blocked and 165 gamepad wins. Ordinary play covers every level. Stress, negative and controller cases cover 1, 5 and 10. The last failures in Laberinto and Aventura and the Pacific cases were replayed together three times, each time with 90 contracts and 30 mistake recoveries passing. A negative test blocks a specific strategy. It cannot prove nobody will ever guess correctly.
- The correction checks passed for all 55 delayed returns and last-heart cases. Reviewed the 39 level-five action captures and the Pacific opening, free flight, deck and finish. These are browser checks and sampled visual inspections. No physical iPhone testing, subjective audio assessment or claim of perfect play across every possible input.
- Production build 0989b09c40. TypeScript passed, the build reported zero word problems and the existing large-bundle warning. The final `listen-check.cjs` sweep passed 1,210/1,210 cases across all 550 levels, with immediate and delayed openings. The delay is 12 simulated seconds. Nine board games use an idle-survival check in this suite. Other cases use painted positions, with extra cancellation, pulse and recovery probes.
- WebKit on the final build passed 20 held-finger checks and 40 full touch flights across levels 1–10 at 393×668 and 741×323. That includes six deliberate first mistakes and twenty waits of at least 15 seconds at the landing deck. `pacific-live.cjs` used real-time browser touch taps and real media events. A new player met four forms, practised four, then answered eight in 58.48 seconds of game time. All eight in-flight clips started and ended in order. The gaps after the third and sixth answers were 10.13 and 10.14 seconds.
- The preview on port 8169 served the exact built HTML, JS, CSS, worker and manifest over both loopback and Wi-Fi addresses. No new art or voice requests.

## Finger play on the phone layouts

Tested on Playwright WebKit at 393×668 and 741×323. A case uses the running game clock, hit testing on the canvas, touch pointer events across animation frames and at least one Playwright touchscreen tap. It checks for an actual correct answer, unexpected wrong answers, browser errors and input still held after release. The driver knows the requested word and observes painted positions. It uses existing learned words. This measures interaction samples, usually the first one or two answers with the play needed to reach them. It does not measure a child's understanding, full playthroughs of 1,100 levels, physical iPhone latency or time to display a pixel.

### What broke and how to check it

- **Shared arrows**. Sliding from left to right used to keep left pressed in both orientations. Keep pointer capture on the original button but transfer the direction under that thumb. A second thumb can hold another control. Sliding between unrelated actions cannot fire the second action. Clear held styling and movement pulses on resize, pause, visibility change and blur. The level 1 control sweep passed in both orientations for 42 games with arrows. The 13 others use direct touch. It checks real browser pointer capture with a mouse, simulated simultaneous touch, reversal, cancellation, pause and resize.
- **Selva**. The drag handler required a hold that touch never set. A stationary tap still aims. Horizontal movement now runs, swiping up jumps and swiping down ducks. The 20 checks run to the next supply with a continuous contact, jumping at the pit.
- **Piedras**. On level 7 in both orientations, the original raft missed all three steering beats and lost all three hearts with a moving finger on the glass. It now follows changes of lane through the landing and the ride. The 20 tests require all three beats without losing a heart, then a fresh tap for the next launch.
- **Invasores**. Calling a word disarmed fire and also disabled steering until the finger lifted. The first sweep found nine zero-travel cases. Dismissing the demo and keeping the finger on the screen reproduced it consistently. Steering now uses the engine's current contact. Cancelling abandons the dock and clears pending fire. The test steers for 54 frames, cancels, waits 1.45 seconds for any stray answer and then taps a shelter.
- **Conecta**. On level 6 a movement of only 8 by 3 CSS pixels within the right picture could trace a straight line through the wrong picture from a bend. Stay in destination mode until the finger leaves that cell. All 20 cases completed two routes, plus three extra level 6 runs each way. A separate driver error was expecting a single tap to turn every corner.
- **Cápsulas and Escuadrón**. The renderer prepared a galaxy under a fully painted scene. Skip that work on painted levels and reuse small light brushes in the fallback sky. Before the change 20 of 40 samples had a frame gap above 100 ms. The immediate repeat had zero, as did four checks with the background images blocked. A WebKit GPU process also crashed in gradient rendering in the preliminary tap run. The incomplete Meteoros and Escuadrón checks passed on rerun, along with Cápsulas, both ways. The crash report alone cannot attribute that crash to a specific game.

### Repeating the audit

Run against the built preview using the project's Playwright installation. The result reader uses the last attempt for each game, level and orientation, even after a previous pass. It preserves previous outcomes in the history column. Input tests that waited passively at a crossing or hunt are recorded as failures. The corrected driver taps the launch arrow in Calle, hunts rivals and eggs in Justa, climbs shelves in Arcoíris, plays the bubble and snow fights and follows the next-move hint in Empuja using taps. It never calls scene.solve or writes player positions.

```sh
export QUEST_URL=http://127.0.0.1:8169/
JOBS=1 SHOTS=/tmp/palabra-touch node scripts/qa/finger-check.cjs > /tmp/first.jsonl
RETEST=/tmp/retest.json node scripts/qa/finger-results.cjs /tmp/first.jsonl > /tmp/first.csv
CASES=/tmp/retest.json JOBS=1 node scripts/qa/finger-check.cjs > /tmp/again.jsonl
node scripts/qa/finger-results.cjs /tmp/first.jsonl /tmp/again.jsonl > /tmp/touch.csv
node scripts/qa/thumb-slide.cjs
node scripts/qa/flight-drag.cjs
```

The timing screen flags a frame gap over 100 ms, 95th percentile frame interval over 33 ms, or a pointer event waiting over 80 ms for the next animation frame. These are retest thresholds. A functional pass can still have a timing flag. The first complete input matrix had 471 timing flags during parallel testing and unusually heavy system media activity. The retest queue includes every one of them. No system services were stopped.

### Results on codex-join

- Latest attempt per case, including retests. **1,100/1,100** functional passes, 550 upright and 550 sideways. All 55 games have exactly 20 cases. No contact left held, no browser error in the accepted runs. There were 3,047 trusted taps, 28,043 pointer moves and 1,653 correct answers in the latest samples. Sample duration ranged from 0.51 to 17.53 game seconds, with a median of 3.27. These are targeted interactions, often much shorter than a level.
- All 471 flagged cases passed the input retest. 32 of those still had timing flags, so they ran once more on a single WebKit page. All 32 cleared. Across the resulting 249,036 measured intervals the median of per-case median frame times was 17 ms. The slowest per-case 95th percentile was 33 ms, the longest individual gap rounded to 100 ms and the longest event-to-frame wait rounded to 76 ms. These measurements include runs on intermediate builds for unchanged games. They do not guarantee constant 60 fps, especially under heavy load.
- The early driver did not count trusted taps independently. All 140 cases that still lacked that evidence were repeated. The first long browser run stalled after 178 actual cases. Unstarted rows from shutting it down were excluded and the interrupted coverage was run again. Independent Escuadrilla drag-across-call checks passed 20/20.
- TypeScript and the static build with ALLOW_MISSING_VOICE=1 passed. Build d0a4ead233 reported zero vocabulary problems and the existing bundle-size warning. The HTML, JavaScript, CSS and service worker on both port 8169 addresses matched the files on disk. No changes to voice, vocabulary, scoring or path files.
- After 195/195 targeted gameplay regressions, ran `LEVELS=1-10 node scripts/qa/game-contract.cjs` on the final build. **4,230/4,230 passed**. Independently checked that each of 550 game-level pairs contained A, B, C, D and E. All 550 normal, 1,650 stress-word and 550 gamepad cases won. No wins in 930 ignore-the-words or 550 deliberate-wrong cases. This suite simulates the frame clock and controller in Chromium, independently of the real-time WebKit interaction samples.

## Full levels with phone controls · December 27

The earlier short WebKit samples stopped after the opening interactions. The earlier full contract wins used a simulated clock. This check played through the entire level on the browser's animation clock, from the first live frame through the engine's final win or loss. It did not stop at the first answers or at the goal counter.

[Full results by game and level](TOUCH-LEVEL-RESULTS.csv) cover all 55 games, levels 1–10, upright at 393 × 668 and sideways at 741 × 323. **1,100 of 1,100** combinations won, 550 each way, with 10,594 correct answers. The final runs took 18 hours 31 minutes of combined play, with concurrent pages. The median run was 61.58 seconds. The shortest took 18.23 seconds and the longest took 118.43. Escuadrilla del Pacífico (aviones) reached exactly eight correct answers in each of its 20 runs.

### What this tested

- Playwright opened an isolated, already-taught profile directly at each level. The controller read targets, scene state, painted positions and route or trajectory calculations. It sent touch pointer events to the hit-tested canvas or thumb buttons, keeping each drag with its original contact. It used Playwright touchscreen taps for the demo and powers. Totals were 90,028 contacts and 1,350,820 moves. Seventeen games used moving contacts. Other games used taps and held buttons. No keyboard, gamepad, clock stepping, answer calls or direct changes to the score drove these runs.
- To count, the session had to settle with a win, reach its goal with correct answers, record increasing progress times and finish without a wrong answer, blocked press, held control or page error. Defensor also had to demonstrate steering reversal across a pickup. No bonus screen after settlement was required. Separate negative tests cover ignoring words and deliberate errors.
- The matrix includes the latest full run per combination, 992 in Chromium and 108 in WebKit. Unaffected games retain runs from intermediate builds. The CSV keeps the outcome and timing history across 1,945 attempts. There were 31 losses, 34 timeouts, 43 interruptions, 19 runs with blocked contacts and 20 older Defensor runs without a verified reversal. All those cases were replayed. These counts include development of the controller and browser interruptions. They are not player error rates.
- The real-time player uses information a child would not have, including the correct target and hidden cards. This verifies that the controls can carry a complete run. It cannot establish what a child understands, the feel of a physical iPhone, or pronunciation. It starts at gameplay, so it does not measure lesson or menu navigation.

### What broke during full play

| Game | Finding and fix |
| --- | --- |
| Burbujas | After a shot, the reload circle could freeze while the next pictures were already active. The cannon now shows reload only when charged. The player can answer as soon as the pictures appear. |
| Ladrillos | The paddle could travel farther than a finger could reach at either edge. The middle still follows the finger directly. Near the edges the last bit of travel now puts both corner returns within reach. |
| Defensor | A pickup discarded the active drag. The ship now waits while listening, then accepts a deliberate movement without a lift. Near the floor the thumb offset tapers so a low rescue does not require pressing a power button. |
| Excava | A direction released in the pump frame could cancel the pump and send the player toward the creature. A fresh turn can still cancel, but the previous turn no longer overrides the pump. |
| Carriles | Sideways, two perspective layers repeatedly painted overlapping fractional strips. Snap the rows to actual pixels and adjust the spacing. At 741 × 323 the opening scene went from about 227 patterned fills per frame to 86, from roughly 37 to 74 fps in the same Chromium probe. Checked the river and lava pictures. The longest independently measured animation gap in the final Chromium sweep was 31 ms. |
| Neón | A random deal let a player win level 7 by camping the left socket. After two successful charges from one location, a different socket must supply the next charge. Misses cannot reset this limit. Picture order changes before the offer is painted. The words and scoring stay the same. |

Burbujas, Ladrillos, Defensor and Excava each had at least three consecutive successful replays of their previously failing cases. Test-driver fixes included following the reordered Laberinto chests, matching Bandejas orders, tapping Adivina dials individually, using the worker swap in Empuja, and keeping the second thumb separate. Laberinto levels 1 and 2 passed three consecutive times both ways after correcting the driver. Goals, word lists and scoring stayed the same.

### Release replays

- In WebKit, played the six changed games at 1, 5 and 10 both ways. Defensor lost a sideways level 10 to damage after four successful deliveries, with no wrong choice, blocked touch or steering failure. The screenshot and state showed a normal loss. Three more sideways WebKit attempts finished with all three hearts. Damage and enemy difficulty stayed in place. Six long frame gaps on paired WebKit pages cleared on single-page replays.
- The first separate contract sweep found one blind win among 4,230 cases. Neón level 7 reached eight correct answers from the left socket despite three mistakes. Added 30 adversarial cases that put the right word at the same incoming index every round, across three sockets and ten levels. All 30 won before the fix. After the fix all 30 lost with at most two correct answers, three consecutive times. Kept the original unmodified deals and blind strategies in the suite too. The informed player uses the order shown on the screen.
- TypeScript passed. The final static build with ALLOW_MISSING_VOICE=1 produced 28428aab97, with zero vocabulary errors and the existing bundle size warning. Verified index, JavaScript, CSS, service worker and manifest against both preview addresses on port 8169.
- Replayed Escuadrilla del Pacífico in WebKit at every level, in both orientations. All 20 reached eight correct answers with no blocked touches. The final separate accelerated suite passed 4,260 of 4,260 checks. Each of 550 game-level pairs had all five test groups. Normal play (550), stress words (1,650) and gamepad (550) won. Ignoring words (960) and deliberately wrong choices (550) never won in these probes. This does not rule out every lucky guessing strategy.

### Reading the evidence

In the CSV, p means upright and l means sideways. Wall time is elapsed browser time in seconds. Hits are game seconds when progress advanced. History runs oldest to newest. Timing history pairs each run's 95th percentile interval in milliseconds with the number of intervals over 100 ms. A dash means the instrument did not collect that value. Missing timing, a rounded 95th percentile above 33 ms or a gap over 100 ms prompted a replay. All 1,100 final rows have timing and none triggered that screen. A slow machine can still produce delays.

The timing loop includes waits for the browser to send a native tap. A separate animation sampler added for Carriles revealed that a long tap round trip can span several short frames. The last two columns report the independent frame gap and tap wait where collected. Both checks remain active.

```sh
BROWSER=chromium JOBS=2 node scripts/qa/touch-levels.cjs > full.jsonl
RETRY=retry.json TIMING=timing.json node scripts/qa/touch-level-results.cjs full.jsonl > results.csv
BROWSER=chromium CASES=retry.json node scripts/qa/touch-levels.cjs > replay.jsonl
BROWSER=chromium CASES=timing.json node scripts/qa/touch-levels.cjs > timing.jsonl
node scripts/qa/touch-level-results.cjs full.jsonl replay.jsonl timing.jsonl > results.csv
```

## 27 December · Joined paths and one opening

The merge `4780d01a` keeps both `289c767d` and the finished path branch `403bfd06` in its ancestry. I compared the incoming files against the merge, including the five shared files. All 40 paths started in the joined browser build. The playable build below is `6abdf844`, static shell `f20bd0c461`. No new spoken lines, pictures or clips. No changes to the generated course engine.

**What the player gets.** One engine draw follows the player through the entire run. The separate path recap screen is gone. The old recap-board utility remains only for an offline inspector. The app asks the store for practice room, prioritizes due and missed words and keeps orders and the actual words of recorded sentences together with the rest of the pack. Exams bypass preparation. Only the selected forms can be targets. A foreign draw or prompt gets an in-pack replacement and a test failure. Foreign answers cannot earn points.

New words have a voiced introduction, followed by shuffled recognition with two, three, then all the new cards. The first path also teaches the four actual controls. With old words in the mix, the next step is a six-place backpack board, or fewer places if the pack is smaller. A catch flies to the bag. A miss costs no heart, gets a large voiced correction and returns later. A missing painting uses writing. An immediate retry from the result page keeps the successes packed and asks just the misses in the opening. The level itself still requires play.

The first old-word attempt is recorded before help. Repeating a corrected answer cannot promote it twice. The game puts misses first and schedules extra retrieval where space allows. When every available slot is needed for a distinct word, unique coverage takes precedence over an extra repeat. The selector needs four distinct cards to start the shared board games. A sparse old save with fewer than four usable cards can therefore get a small introduction even if otherwise in review. Four usable written cards are enough for a review-only return. In Frases, if the existing vocabulary and allowance cannot form any complete recording, the train uses its word-building fallback instead of introducing unknown sentence parts.

**Evidence.** [All 820 rows, with both actual lists](BACKPACK-COVERAGE.csv). Room is capacity. New + old equals distinct opening targets and distinct answered words. Repeated practice can use spare slots. A recorded sentence counts by its constituent words. Each row reached a real win. Across 7,753 word appearances counted once per run, zero outside and zero unused. This evidence concerns the tested saves and input sequences. It cannot establish what a child remembers.

|Profile|Games at 1, 5, 10|Full paths|New|Review|Outside / unused|
|---|---:|---:|---:|---:|---:|
|New|165|40|899|0|0 / 0|
|Strong|165|40|894|1,398|0 / 0|
|Struggling|165|40|0|2,281|0 / 0|
|Back after a month|165|40|0|2,281|0 / 0|

The coverage drivers accelerate the opening and use the real game sessions with scripted correct choices. For paths they replay movement against the matching prop layout, time calls by MP3 duration, steer through forks and fly to the actual exit. Counts come from the opening buttons and answer events. The driver can see correct choices. This is not a blind play test. In separate negative runs all 40 courses lost with every choice wrong. Ignoring every call for 594 simulated seconds produced no answers and no win in any course. Every first deliberate practice miss was free and every final miss on a new save cost one heart and required a successful recovery.

I compared two sets of ten timed openings at 4, 5, 6, 7, 8, 10, 12, 14, 16 and 18 words, alternating portrait and landscape. The first version could move a card during a tap. I kept the hit areas still, stopped the explanation from giving away old words, and timed a bright catch and final check to the arrival at the bag. On the second pass I checked the wrong-card close-ups, refills and final catches. All ten reached play with sounds, no page errors and no off-screen or undersized tested buttons. This is browser emulation, not a physical iPhone session.

**Regression.** TypeScript and the static build passed. The store simulation covered old saves, first tries, return after an absence, 550 returning launches and both 2 + 14 and 4 + 12. Browser resume passed in Chromium and WebKit at 2,500 and 5,000 records. The large-bank test checked 1,675 pairs and flights, 60 sparse schedules and 600 recovery schedules. The guard test checked first-answer credit, immediate replay, foreign draws, prompts and answers, and exam bypass. Full arcade controls and gameplay checks passed 4,259 of 4,260 on the first run, including all 550 ordinary wins. Comecocos level 9 lost one long-word stress run to a hunter after three correct answers and zero wrong answers. All three complete 70-case reruns of Comecocos passed. Difficulty and pass criteria stayed intact.

**What remains.** See [earlier faults checked again and marks side by side](PATHS-TEST.md#joined-paths-and-shared-opening--second-viewing). A lights-only player can stall on twelve side courses. The old market overshoot remains unverified. The runner on 05 is still hard to pick out. Three old standalone inspectors also remain red. `road-words.cjs:18` assumes a separate six-card draw from preview flags, `road-bank.cjs:31` mandates exactly 8 or 10 reviews, and `road-lessons.cjs:19` starts without running the shared opening. These are the removed selection rules. I left those inspectors intact and tested live packs with the checks below.

To reproduce, point QUEST_URL at the built game, NODE_PATH at Playwright and PATHS at the worker's checkout containing road-game/camino and the paired recordings. Use a separate output directory for each batch.

```sh
bun scripts/sim-engine.ts
bun scripts/qa/backpack-bank.cjs
node scripts/qa/backpack-guards.cjs
node scripts/qa/backpack.cjs > games.jsonl
node scripts/qa/backpack-paths.cjs > paths.jsonl
node scripts/qa/backpack-report.cjs games.jsonl paths.jsonl > coverage.csv
for fault in first last wrong ignore
do
  PROFILES=new FAULT="$fault" node scripts/qa/backpack-paths.cjs > "$fault.jsonl"
done
SHOTS=watch node scripts/qa/backpack-watch.cjs
LEVELS=1-10 node scripts/qa/game-contract.cjs > contract.jsonl
node scripts/inspect/app-resume.cjs
HOUR=1 HANDS=1 node scripts/inspect/app-film.cjs p hour 3600
```

### First hour and preview

The uninterrupted real-time portrait run lasted 3,600 seconds. It reached the sixth stop, cleared six paths and 17 games, saved 5,026 sampled frames and logged no page exceptions. It used opening taps, highlighted controls on the first two paths, the worker's movement tapes for the later platform courses, and automated choices and game solving. A lights-only rehearsal had stopped at the beginning of 03. The long run started before the last change to reserve an exit question. The final build separately passed the 160 complete path runs and 40 recovery tests.

Calle lost three times at the sixth stop. I checked the [loss and retry frames](http://localhost:8169/audit/dec27/calle.jpg). Retry worked and play resumed, but the next stop was not reached within the hour. Calle passed its separate level and vocabulary checks. Human difficulty here remains a concern. Of 652 clip starts, I found no overlap longer than 65 ms. A hub announcement, *La Puerta Estrecha*, was cut short when the driver entered Carriles at about 41:14. This was a place name, not an opening target.

The release course films reached all 40 exits with 679 spoken decisions in order. On the actual preview, WebKit passed Frases at all ten levels with its constituent-word check. The old-save and lock tests passed again. The Mac preview runs at http://localhost:8169/ and the same-Wi-Fi address at publication was http://192.168.1.126:8169/. I verified the HTML, both scripts, CSS, service worker and web manifest against the static build over both addresses.

## 28 December · Playable vocabulary in 550 levels

The lesson, backpack, due-word selection, recordings, answer credit and free-play clock stay in place. The game uses the same painting and word ID it received. The shared drawing path now builds a transparent sprite from a verified painting, caches its light edge and shadow with that tile, and paints it at the game's own contact point. A hint lights that same object. The first two eligible picture rounds are visual, with at least two picture rounds between optional reading turns. Missing paintings keep the written fallback. No new assets or lines.

- In Escuadrilla the cargo hangs from a moving canopy. Contact sends the object to the wingman. Once both escorts are flying, another correct delivery adds two angled shots for 4.2 units of game time, alongside the existing three shots. The firing lanes close at the next delivery. In a WebKit run with a focused fruit list I tapped the apple between grapes and a banana. The plane collected it, gained its first escort and reached 1/8 with no miss.
- Carrera and Carriles use road pickups. Aventura connects objects to the blocks, doors and creatures they operate. Barriles, Tuberías and Comando lost the extra white panels. Piedras keeps the object on the chosen rock through the jump. In Bandejas the goods ride the tray. In the mazes, objects sit in the grid or on the chests.
- Burbujas loads the picture into the cannon and carries it on the shot. Bloques, Columnas, Píldoras and Gemas transfer the selected painting into the current piece with different feeder shapes. The spelling winch in Deletrea lifts the clue as letters arrive.
- Some formats need cards or writing. Parejas still has memory cards, Simón has playable pads, Frases uses moving word wagons, and four letter games use the painting as a clue. Most games already had collisions, steering or a board action tied to the engine word. Those games keep their controls and rewards.

### Checks and limits

[One row per level](OBJECT-LEVELS.csv) and the [phone gallery](http://localhost:8169/audit/objects/) cover both orientations. Run `QUEST_URL=http://127.0.0.1:8169/ WIDE=both SHOTS=/tmp/objects node scripts/qa/objects.cjs`. This launches the actual opening on a fresh profile, checks the lesson against the engine's asked set, then drives the existing contract to the end with accelerated time. The inspector checks a majority per run. It samples the canvas on a new round and every 30 simulated frames, recording the target label at an on-screen sprite center between answers. Frases checks that the train has each token with multiplicity. The cruise columns are total seconds of free play per level, not one interval.

- All 1,100 runs won and matched the opening list. In the 48 games outside the seven formats above, the matching object appeared for 8,812 of 8,812 responses in these fresh profiles. In the other seven, the check recorded 1,717 of 1,774. The 57 unobserved matches were in Parejas and Simón. Sampling cannot prove what happened between frames. I reviewed the contact sheets and selected full-size captures. They show sampled game canvases, without the surrounding controls.
- WebKit passed 40 Escuadrilla runs with simulated taps and drags, including misses and waiting. A separate real-time WebKit phone run won with eight calls, eight matching audio starts and ends, and gaps of 10.14 and 10.13 seconds after answers three and six. The focused fruit example used a separate test profile. Normal play draws its vocabulary from the engine. These are browser tests, without a physical iPhone or a child playtest.
- The first contract sweep exposed three failures. Camping won Invasores 7 and 9. Two successful repairs now exhaust that shelter until another is powered, using the same rule as Neón. A forced shuffle tries every fixed position at every level. Both games passed three consecutive 260-case sweeps together.
- Pompas 9 reached 8/8 and lost in the last room. A springboard already spent by jumping could trap a creature during that tick and disappear, leaving the creature unreachable. `scripts/qa/bubble-contact.cjs` reproduced that collision on all ten levels of the old preview. The fix skips spent bubbles. All ten contact checks and three consecutive 70-case Pompas sweeps passed. The contract also checks that every trapped creature still has a bubble.
- The next complete A–E sweep passed 4,289 of 4,290. In Comecocos 9 the tap route ran into the same ambush twice after respawning. Of 81 possible four-pick sequences repeated in both mazes, only 1222 (zero-based) reproduced that loss. Steering now anticipates protection expiring and the hunters' partially elapsed turns. It changes no hunter, collision, score, life or word. Three consecutive 151-case Comecocos sweeps passed, each including all 81 arrangements. Reproduce with `LEVELS=1-10 MAZE_ROUTES=all node scripts/qa/game-contract.cjs comecocos` and a running QUEST_URL.
- Final coverage combines the other 54 games from that sweep with the affected game's complete retest. All 4,371 distinct contract cases passed after fixes. The 1,100 opening and canvas results likewise include reruns for changed games. This counts automated coverage, not 1,100 hand-played sessions. It does not guarantee a player can never guess a sequence.
- TypeScript, `sim-engine.ts`, backpack guards and the static build with ALLOW_MISSING_VOICE=1 passed. Build `60af7aff91` from `f79ad197` is on port 8169. Verified the served HTML, scripts, CSS, manifest and service worker against the build on loopback and the LAN address. WebKit loaded 55 games and the gallery on the LAN link. The published Pompas contact check also passed.

### Opening lesson • wrong choice feedback

- The green backpack correction hid the selected card immediately. Both matching screens now show the selected card with a red ring and ✕ for 520 ms before showing and saying the right answer. The shake respects reduced motion. The 60 ms vibration request is optional. Scoring, retries and recordings are unchanged.
- WebKit phone checks covered both orientations, one through six new words with simulated media, and real-time backpack misses and retries in Aviones and Simón. Reviewed both stages visually. A fast double tap on the LAN preview replayed the target clip in both orientations. Tested the vibration request with a stub, not physical hardware.
- TypeScript, backpack guards and static build passed. Build `33e7829acb` verified on port 8169.
