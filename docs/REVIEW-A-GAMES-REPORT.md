# Builder B review of the 15 transferred games

## All 55 games · historical review

[The game-by-game index](ARCADE-695.md) covers all 320 + 225 + 150 suggestions, each keyed to its original list and number. The baseline marked 271 partial and 51 missing. The index records an implementation or adaptation for each of those 322, and a review of the other 373. This is a mapping of behavior. One successful campaign cannot verify every feature, optional mode or requested artistic detail.

### Latest historical recheck

Gameplay commit `a5048648`. All 695 entries matched the three uploads and the index. The original audit marked 271 partial and 51 missing. All 322 have implementation or adaptation notes. The other 373 have review notes too. Per-game scenarios verify specific behavior. They cannot establish every requested detail, physical controls, pronunciation or enjoyment.

On this build all 2,200 main campaigns won, including guardian fights. Each of the 550 levels ran twice in Chromium and once in each phone orientation in WebKit. There were 17,360 Spanish credits, 237 physical hits and no blocked runs or wrong answers in solver play. First levels took 32–88 simulated seconds. All 44 additional Aventura runs on stages 11–32 passed. The stage records contain 550 location names, 550 power names, 150 regular guardians and 55 final guardians with distinct final move sequences. They share 20 action types and ten base bonuses. Counts of labels and sequences do not establish unique animations or mechanics.

A third seed added 420 wins for 21 games. Across the three seeds those games won 1,260 times. The clean count is 1,259 because Arcoíris level six in touch WebKit had one wrong answer and recovered. All 100 further runs won, one with a wrong answer. All 20 deliberate retry cases verified a life loss, the same target and one earned credit on recovery.

The follow-up table covers 3,692 browser scenarios for stages 1–10, including controlled states. Aventura has 176 more on stages 11–32. These counts include earlier focused checks. Barriles completed both lift transfers in 20 run cases. Bandejas completed seven phases in all 40 full and packing cases. All 17 market rule checks passed.

Earlier attempts remain in the evidence. On the previous build Pompas level seven lost after six Spanish credits. Four losses in 100 additional runs each had three physical hits with an enemy inside the collision radius. Barriles level nine lost at 13/14 with three hits. Gemas level ten lost after full credit. Each won 100 dedicated replays with the original seed. The Gemas total excludes an interrupted, oversized harness run. A previous landscape WebKit run lost in Bloques level six after 14/14 with two guardian health remaining. All 140 focused replays won. Those individual losses were not reproducible. The repeated seed does not control every source of timing and randomness.

All 550 random-input checks and 550 fault recovery checks passed. Both browsers opened the complete preview and passed 44 direct launches in total. All 65 rotation checks passed, including two delayed Cápsulas layout readings that settled before assertion. Both browsers decoded 944 fixed clips. The build used ALLOW_MISSING_VOICE=1. No new spoken lines in this pass. The TypeScript filter found no source errors. The full command still reports 22 diagnostics in qa-tmp, scripts/sim-srs.ts, serve.ts and vercel-entry.ts.

### Timed retries on the local preview

On Conecta and Gemas level six, 60 controlled defeats across two runs of desktop Chromium and portrait and landscape WebKit took 876–928 ms from the last hit through the first accepted input. The check reads the near-miss message, presses retry and verifies a changed lane or enabled rival. It uses the live animation clock and synthetic input. Physical phone latency remains unmeasured. Run scripts/qa/check-arcade-retry.cjs with PREVIEW pointing at the standalone arcade menu.

### Earlier regression runs

The first combined sweep after individual reviews produced 2,197 wins in 2,200 attempts. Two Pompas runs lost in combat. Columnas lost a tower run. Targeted repeats also exposed the early Columnas finish after rescue. The next combined sweep won all 2,200 attempts. One Nieve run took 92 seconds. The final timing adjustment and focused results appear at the end of this report. Original failures remain in the evidence package.

After the Nieve adjustment the full run reached all Spanish goals and completed the guardian in 2,200 of 2,200 campaigns. All 550 random input checks and 550 recovery checks passed. That earlier build included a 98-second Flipper run. The next change targeted Flipper. Its follow-up covers every level again with both seeds, plus all ten input and ten recovery checks. The verification package keeps the original runs and the follow-up in separate files.

The text of every entry in the review matched the corresponding uploaded list. The package includes a source check with a hash of each list and each request. The static build passed with the missing-voice override. The requested TypeScript filter returned no source errors. Unfiltered TypeScript reported 22 diagnostics in qa-tmp, scripts/sim-srs.ts and the server entry files.

### Parejas · album and payouts

A match reward could obscure the album when it opened immediately after a successful set. Parejas now signals when the menu, daily lobby or album owns the screen. The game skips the extra impact, coach and particle layers while those panels are open. Timers still advance. No changes to the shared engine, Spanish credit or spoken lines.

The original build failed an image comparison when a live payout was drawn over the collection. The browser test now checks that the album pixels stay unchanged and that effects draw again after closing. It runs on every level in both Solo and Casa. On levels seven through ten, the picture and word alone earned no credit, listening was free and completing the triplet earned one credit. Final loot equaled three times the accumulated streak points. Matched objects stay on shelves during the deal. The album carries them between deals.

The focused suite has 200 mode scenarios and 28 daily plays across Chromium and WebKit. It exercises rival memory, sentence halves, the castle board, the timed route, room selection, audio and a daily streak including a skipped day. Copying the daily result uses a test clipboard. Device sharing and physical audio quality remain open.

### Invasores · final countershot

On level five with seed 18129, the last wave disappeared while a countershot was due. The session remained active for the guardian. A remaining physics step tried to fire from a missing enemy and crashed. The new regression recreates that timing on all ten levels at five speeds. Empty formations can no longer shoot or receive fire during the handoff.

All 60 campaigns, 40 level five replays and 100 browser scenarios passed after the fix. The wrong-bunker check requires exactly two lives and no credit immediately after the mistake, then the same word and a successful repair. Enemy fire can still damage the player during the repair. No new spoken lines.

### Píldoras · outstanding prescriptions

The first sweep after the flood changes let a level eight player clear the guardian with 15/16 credits. Separate pre-change probes also reproduced an early win by curing a patient and by banking Epidemia. Physical cures still pay stars immediately. When prescriptions remain, the moving dispenser carries each remaining dose. Time a drop over the matching bin to deliver it. A wrong bin repeats the same prescription for one life. A barrier collision repeats it without grading the word. Only the final successful delivery releases the guardian. Full-credit cures follow the existing direct path. The new instructions are written. No new spoken lines.

Verified 254 scenarios, including 38 early finishes with two deliveries outstanding, in both browsers. The 18 Epidemia cases also hit the barrier before testing a wrong bin and both correct drops. All 60 campaigns, 40 focused level eight replays and a 36-second real-time 10/10 run with three lives passed. Comando and Píldoras produced no page errors in the real-time checks.

### Comando · rocket lock

The first combined run after the flood changes produced an IndexSizeError on level three in WebKit. Painting every fifth simulation step reproduced a negative arc radius in Chromium. A shot could destroy the legs while the next rocket was charging. During the lift, the timer continued to grow even though firing was disabled. The fixture measured 0.984 seconds on a 0.34-second charge.

The charge is now bounded. Changing weapons, boarding and destroying a module drop the pending lock. The lift never spends the rocket. Existing Spanish ammunition cues and recoil remain. No new spoken lines. The 21 physics checks include all ten lift transitions, an obstructed launch, boarding, replacement and fast taps. Both browsers ran 140 scenarios across ten levels. The real-time run finished 7/7 with three lives in 72 seconds. Eight level three replays drew 7,331 frames at five-step intervals with no rendering error.

### Gemas · recovery and the red spell

Batch 150 items 6 and 7 and batch 225 item 8. The gambler restored colors by position, so falling crystals could inherit another crystal’s color. Each crystal now carries its own original color through falls, thaws and repeat spells. The red countdown gives the player three seconds to exploit the color change.

The recovery pad accepts a timed tap even during a drop. Four dots track the four extensions. The falling speed drops by 20% for ten seconds under the longer recovery rule. The multiplier drains once a second. The double heartbeat replaces the duel melody while leaving speech available. The clock runs through the final delivery after a knockout. No new spoken lines.

This Gemas-only follow-up came after the collection run. All 302 browser scenarios and 60 new campaigns passed. Twenty controlled recoveries verified the four timed extensions, ignored duplicate and early taps, spoken counts, expiration at fifteen game seconds and zero extra Spanish credit. Two level-five scenarios checked the red call and expiry after gravity. The well model separately checked thaw, replacement, clone, repeat and crash behavior. WebKit and Chromium rendered both heartbeat peaks, silence in the gap and silence when muted using offline audio. The real-time bot reached 10/10 with three lives in 38 seconds. Physical phone audio remains untested.

### Gemas · timed returns

Batch 225 item 10. The opponent already fired distinct shapes. A matching color below an incoming shape did nothing. The new outline uses the same footprint as the landing calculation. Its Spanish shape and color tell the player what to place. Lower the matching gem into position before impact to send the formation back. A reflected strike pays 100 points per incoming gem and preserves the player's shield. Each crystal can reflect once. Frozen, burning and locked crystals cannot reflect. Rescue and fire attacks keep their original mechanics.

The model checked 216 contact and landing cases. In 20 controlled scenarios the test supplied an ordinary pair and staircase. Players' controls charged the pair and dropped it, turning an unprepared surface into a return with one Spanish credit. Another 40 cases compared a prepared surface with a mismatched one. All 280 browser scenarios, 60 campaigns and a 35-second 10/10 real-time run passed. No new spoken text.

### Conecta · rival streets, cable width and repairs

The rival used to lose its claim as soon as the player restarted that wire. The claimed segment now stays red until the town is complete. Tap or drag through the numbered ramps to get around it. Occupying a junction first stops the rival until the street opens. The rival earns race points and cannot earn Spanish credit.

The old planner gave the longest lead a second lane even when every word was short. In towns three and six every label with seven or more characters now needs two lanes. On compact boards the roads wrap around a central square. The level ten finale retains its separate river plan. All 1,104 layout combinations passed adjacency, width and coverage checks.

Starting a cable used to remove all its scorch marks. From town three, the crew names a damaged street. Tap the corresponding picture or translation to dispatch the van. Wrong addresses cost a life and repeat the word. A repair alone earns no Spanish credit. Super retains its district repair. No new spoken lines.

The checks include 40 complete rival runs with early and late claims, 20 player blockades, 20 drag recoveries, 40 all-long or all-short runs and 20 two-address repairs. The first overpass implementation led off the bottom edge in town six, corrected before the full runs. One earlier WebKit page navigation timed out. Fresh contexts in smaller groups completed all 388 cases.

### Conecta · flood and voltage

Items 150/2 and 225/14. Water now rises through open squares a row at a time. The existing warning plays at first ingress, halfway up and one row before overflow. Picture clues appear on the active route from halfway up, with translations for words without art. A full board drains. Overflow takes a life without grading a word. Dark locks, directional gates and the river keep their own symbols.

Switching word families while hot reduces capacity from four bars to three. The striped segment shows the unavailable capacity and the marker previews the next load. Players can wait on the wire, insulate it or finish a clean three-wire chain. The blue river keeps its special routing requirement. The written tutorial covers cooling and flood clues. No new speech.

The initial mixed-load tuning tripped a line during a repair exercise. Reduced the extra load and increased cooling. A level seven reward restored the lost heart on the fourth connection. Separate checks observe the flood hit and any life awarded during grading. A festival also appeared during a test that required an unaided board. Each scenario now starts in a fresh context and the festival scenario preserves its own countdown through actual losses.

The focused run completed all 60 campaigns and a 71-second real-time game at 28/28 with three lives and no page errors. The 268 browser cases cover both engines, including 60 flood, overload and cooling cases plus two festival replays. A WebKit page navigation timed out after 203 cases. The five affected groups were repeated in both engines using DOM readiness and the game startup check. All 100 repeat cases passed. The evidence retains the initial timeout and counts overlapping cases only once.

### Conecta · crossed feeds

Item 225/12. Four installed connections now conceal two randomized swaps. Colored signal panels with one to four dots let players compare a word to its house even when multiple words have the same category. Correct the two faults first for three extra coins. Tracing either healthy wire first keeps the board playable and forfeits that bonus. All four connections still require manual routing. A screenshot revealed wire ends covering labels. Cables and their current now stop at the tile edge. No new spoken text.

The first reward test also counted unrelated expedition streak coins. The test now measures those separately. The full 206 browser scenarios include 20 ordered repairs and 20 healthy-first paths. All 60 campaigns completed 28/28, and all three preview sizes passed.

### Columnas · color practice

Item 150/4. The earlier round forgot which hue needed practice. The new local weights store five integers only. If storage fails, the round keeps adapting. No new spoken text or learning data changes. The initial seeded test failed. Afterward the touch tests checked remembered hues, contact clears, picture placement, spoken picture cues and the absence of bonus lesson credit. All 500 scenarios, 60 campaign runs, three preview checks and the 10/10 real-time bot passed.

### Módulo · missile pickups

Item 320/8. Rockets now retain their launch guidance, even after switching equipment. Shield vents, a moving floor and a five-round counter show the trade-off. The boss rack waits for an exposed eye. The normal blaster, charge shot, single recovery crate and Spanish side choice remain. No new spoken lines. Shortened the radio delay for this game to protect the equipment call between targets. Verified ten model cases including a hundred mixed flights, 140 browser scenarios, 60 campaigns and the real-time 3/3 finish. Three preview sizes checked playback starts against the original bytes of the gate word and Guiado. The Terrestre check observes the requested cue and the vent recharge.

### Píldoras · fever and inspection

Items 225/7 and 225/14. A rapid second kill fills the fever meter. A slower pair keeps two charges. Tap Inspect on the antibody strip before a germ to hear and see its color without spending the dose. Ordinary treatment stays one tap. Falling halves also name their color on tap. No new spoken lines.

One early level-five run lost with six germs left. Inspection revealed a separate inlet problem that reproduced on a seeded board. A blocked center could cost a heart even when a whole capsule fit beside it. The closest viable lane now takes the dose. A full jam still costs a shield or a heart. After the changes all 216 scenarios passed, including fast and slow pairs and the blocked inlet, plus two more sets of 60 full routes. The focused tests seed the landing cells and use canvas taps.

### Pompas · moon ledge

Item 320/1. The preceding matrix had one Pompas level seven loss on touch. Of 20 replays, one ended on three creature contacts. These were physical losses. The player can still lose during descent. A separate regression reproduced armor granted by an unrelated moon far below the player. Spent bubbles also remained eligible to trap a creature during their last frame.

The upper ledge becomes solid on a moon bounce and pays five extra coins once per room. Moon armor requires contact. Spent bubbles leave play immediately. The existing La luna cue plays on the bounce after resolving the cargo so it does not compete with the opening order. The written hint explains the bonus. No new spoken lines.

Checked the shelf at ten levels, repeated landings, the guarded voice cue, spent bubbles, distant armor and a hundred mixed runs. The focused batches completed 60 campaigns and 100 pointer scenarios. The real-time bot reached 3/3 in 55 seconds with three lives and no page errors. The bot now checks the victory flag, exact goal and page errors. Its verdict tests include the Frases 6/11 loss.

### Frases · verb cards and harbor missions

The audit of batch 225 items 1 and 14 found two orders that awarded credit on assembly and a verb collection shown only as a number. After assembling Abre la puerta roja or Llama al barco, steer the agent across the quays by tapping, dragging or choosing a lane with the arrow keys and crossing with Up or Enter. The upper scene and lower map share the same destinations. A wrong assembly opens the wrong door. Taking a wrong door costs one life and repeats the order. Reaching an empty berth makes the player search again. Touching the right dock starts an opening or boarding animation. Only its completion scores the sentence.

Complete the original gate, seal, freight and winch orders to earn Abre, Cierra, Empuja and Tira. The Verbos book previews the associated orders using existing recordings. Before starting a later mission, equip a card to replace a supply or flexible order with a specific route. This leaves linked exchanges and all five driving segments intact. The first four levels still offer the optional Comandante route. The player can choose one override at a time. A clean card mission earns three coins and armor. No new spoken lines.

Early screenshots showed the large door on a different side from its map marker. An extended test also caught a festival shield changing the alarm during the briefing. The corrected book defers grants until closing. Repeated Shift presses were checked against a single banked charge. Earlier combined error tests spent all three lives before reaching the assignment, so dedicated card scenarios test the selected route separately. Ordinary runs still exercise the original mistakes. The crash check accounts for independent shield grants during the approach.

Chromium and WebKit each completed all four cards at ten levels after earning them in play. Forty card runs used keyboard events to navigate the assignment and forty used simulated scene touches. Ten deliberate wrong doors replayed without the clean bonus. The other 70 checked the armor and coin gain. Separate suites finished 20 ordinary and 22 promotion runs plus 60 standard and wide campaigns. The real-time bot finished 11/11 with all lives in 70 seconds and no page errors. The replay checks include microphone callbacks simulated in the browser. Device microphone behavior and physical phone play remain unverified.

### Frases · promotion routes

Batch 150 item 10 and batch 225 item 14. The previous audit described a daily leaderboard under the rank request. The game already awarded ranks, but the advanced order required an extra mission slot and a stored verb. The first four levels had no such slot. A perfect run now unlocks the optional Comandante button in those levels. It trades one supply order for a route warning. Later missions honor the earned rank even without a stored verb. The daily route and ordinary verb unlocks remain available.

The agent now physically crosses the harbor on hearing *El guardia cerró la puerta* or *El camino está al rojo vivo*. Take the road when the guard closed the door and use the door when the road is dangerous. An incorrect crossing triggers an alarm and repeats the same sentence. A clean crossing awards armor. The closing gate and rising flames show why the route matters. No new spoken lines.

In the first level-ten trial the dock patrol and chase both hit on the correct retry within half a second. A first adjustment removed the duplicate hit but left too little reading time. The corrected order now grants four seconds of pursuit time, and docking protection begins on movement. The final tests earned all three ranks in both browsers. RANK=1 runs a perfect first mission, then replays levels 1–10 with an intentional failed route and correction. Both these 22 missions and 20 standard missions passed. The separate 60 campaigns all finished, and the real-time bot earned 11/11 credits in 66 seconds with three lives. The focused tests used game controls and synthetic clocks. Live microphone recognition and physical phone play remain unverified.

### Frases · drive the escape

Items 225/13 and 150/9. The last five orders used to run as a skippable animation. The player now starts the van, steers through a fork, jumps the river, boosts away from the patrol and crosses a changing bridge. Longer routes add a return lane and a fourth bridge gate. A missed maneuver takes armor or physical damage and replays the assembled order at the failed checkpoint. Clean legs pay two bonus coins. The existing interception, field controls and speech lines remain. No new spoken text.

The first direct checks passed while the full solver lost all 60 attempts. Its final crate delay was frozen during driving. Clearing that delay at the handoff restored all 60 campaigns. Chromium and WebKit each exercised ten levels with a deliberate crash and retry. Forty timing checks cover four speeds including recovery from an early press. The real-time bot reached 11/11 with three lives in 66 seconds and no page errors. Microphone tests simulate recognition callbacks. Actual microphone accuracy remains open.

### Tuberías · ordered waves

Item 225/15. Late missions could rewind from Fase seis to Fase uno. The species could be missing because the old title ignored the spawn mix. The six chapter names now cover the full mission, including after coin breaks. A wave counter distinguishes subwaves. The storm opens with a wind warning and changes the hazard sequence and timing. All voice lines already existed. The original chapter test failed. Twenty chapter runs observed every title and the arrival of wind. The 80 independent control runs, 60 campaigns, 21 model checks and three preview checks passed.

### Simón · duet and melody

Items 320/4 and 320/6. The duet gives a flash and a spatially distinct lower voice. Missing the spoken pad costs a life even with a shield and repeats the same word. The coda uses the original clips with pitched harmony on the pad notes and a lower fourth. Slow playback keeps those pitches. The sound shares the unlocked audio context with the narrator. The new score and pad lighting track the playback. No new spoken text. These are processed recordings, with ordinary voice fallback when the audio buffer is unavailable. Review the source pronunciation of *silla* before voice signoff.

A failed level-one touch test exposed a separate issue. Extra time delayed the boss beat, even closing an active window. A focused test reproduced it. The power now leaves the opening unchanged and extends the playable part. All nine model checks, 60 campaigns, 120 browser touch checks and three exported-preview checks passed after the change. Browser audio probes checked duet pitch shift and five coda clips per engine, including slow WebKit playback. Hardware speaker quality is open.

### Aventura checkpoints, chase clock and aerial rewards

A safe landing can no longer suppress the 500-point flag. Backtracking never pays twice. The timed route shows the clock through all eight pursuits. Spanish numbers appear during the last ten seconds and play in gaps between hazard cues. The finish card shows points earned from time remaining. The airborne meter counts up to ×10, including sky coins. Five-pickup streaks now pay three spendable coins. Each 100 earned coins and each eighth rebound open a heart chest labeled vida extra. No new spoken lines.

All 23 scene checks passed, including a forced same-tile save, a return to the flag, cutoff timing and a timeout during every chase. Chromium and WebKit completed 448 input scenarios. The 64 life scenarios use controls through eight rebounds and then the solver to reach 100 coins. All 256 route attempts reached guardian entry with correct time points and flag credit. The separate 192 full campaigns finished with 864 correct credits. These results cover automated browser play.

### Aventura shop and spring yard

The merchant now quotes a selected item before purchase. Tap the merchant for a repeat or select the same item to confirm. A full bag, duplicate map, full health or low balance explains why a sale is unavailable. Quick bread use on the road still costs three. The fourth descent calls ¡Alto! before contact. Jump during that window and steer right on the fifth rebound for twelve double coins and a 1,000-point sweep bonus. Staying on the pads still earns a life at eight. A running start on water used to swallow the first bounce in stage 9. An active pad now receives that impact first. No new spoken lines.

- 20 scene checks, including a hit and a miss in each of 32 spring yards. Browser controls covered the two fifth-hit paths and shopping in 192 runs, with 256 additional opening, shop, patrol and clock checks. All 256 route and remix attempts reached guardian entry. The three campaign sweeps finished 192/192 through the guardians, with 864 correct credits. The regular bot finished 3/3 without page errors.
- The standalone preview lacked 16 referenced recordings, including every shop price. The preview now includes those recordings. The audio check compares 976 distinct direct cue references, names, introductions and starting words against the manifest. All 1,080 embedded narrator entries matched the build and decoded in both browsers. This check excludes later unlocked vocabulary and dynamically composed lines. Live Chromium and WebKit tests on stages 1 and 32 heard the count in order. The ¡Alto! recording started 926–969 ms before impact. With the jump triggered 240 ms after playback started, all four runs collected 12/12 coins. These are browser playback events. Pronunciation and physical phone ergonomics still need human evaluation.

### Aventura challenge routes and records

Tiempo earns two seconds per clean gate. Monedas offers lower single coins and an aerial double route. Intacto gives a short timed guard on the existing escudo cue. One block covers a clustered attack, a mistimed guard needs recovery, and a wrong Spanish answer still fails the challenge. Added steps at raised brick crossings where swimmers could get trapped. Each stage and mode keeps three local results and a leader ghost through the chase. Rankings use time, clean points or coins. No online leaderboard or new spoken lines.

The first challenge sweep lost 30 Intacto and 12 Monedas attempts. Four later misses on stages 4 and 8 came from predicting movement beyond the arena wall. After fixes, Chromium and WebKit reached guardian entry in 256/256 solver runs across 32 stages and four modes. Unlocks were seeded. Another 72 repeated races exercised ranking, 256 direct-input scenarios checked controls and failures, and 18 physics tests passed. Three campaign sweeps with both inputs finished 192/192 through guardians with 864 correct credits and zero wrong. After moving two overlapping labels, 24 further route checks passed and WebKit screenshots showed separate shield and sign text and a readable podium. Physical phone controls, perceived fun and pronunciation remain unverified.

### Aventura world finales

The eight chases now have authored obstacle sequences and distinct moving threats. A direction steers, ↑ jumps and ↓ ducks. Read the paired arrows in order on springs and cave collapses. Touch players can use the pad and buttons or tap a lane, then tap high or low. An early steering tap cannot spend a jump. The night route hides its direction after the warning. A torch keeps it visible and burns vines. A jacket cuts drift, boots help braking, and a cape extends air time. The flag at halfway accepts a tap or B. Ducking is free. A failed run restores the saved position and key state. A previously paid hurdle cannot award coins twice.

El Lago now moves an idle swimmer with the current. Seesaws tilt around a fixed pivot in response to weight. Confirmed by moving across the pivot, dismounting and swimming against the current. No new recordings. The HUD uses Bandera, Campana and existing cue labels.

All 32 stages passed three paired sets of guided runs, 192 total, plus 256 opening controls and challenge checks. The real-time level bot finished 3/3 in 50 seconds. The physics fixture also drove the eight bosses and chases without solve, then exercised tap controls, a forced miss and checkpoint recovery across four speeds. Captured 110 before and 126 after images of the chases. Physical iPhone play and listening remain open.

### Early victory and timing checks

- Gemas. A level-ten loss after all 18 deliveries prompted 100 more campaigns. Four awarded a win after only 16 or 17 deliveries. A forced second rival overflow reproduced it even with no deliveries. A knockout in the last match now stops attacks and keeps the player’s board active. Charge the remaining pieces with the requested words. Land the last charged piece to win. A wrong selection costs a heart and keeps the same word. The 100 repeats finished with 18 correct answers and all seven guardian phases. `MODES=finish node scripts/qa/check-gemas.cjs` also exercised an early knockout and a wrong selection in both browsers at all ten levels. These runs include a forced board state. Normal play can still end in defeat after a failed defense. The new on-screen labels are “Charge with the word” and “Drop to strike”. Existing target audio is repeated.
- Buscaminas. A 94-second opening led to 100 extra runs. Two exceeded 90 seconds. The first three level-one fields now prefer shorter paths of logical deductions. All mine counts, the hidden-area minimum, the letter finale and the fallback for hard starting cells remain. All 100 repeats took 56–84 simulated seconds, with the median down from 82 to 74. Checked 3,240 introductory boards and 7,560 standard boards plus 26 daily letters and 120 browser interactions.
- Arcoíris. Across ten levels, expired or mismatched arcs paid nothing. Repeated collapse input paid once. The seventh correct color paid the full bonus and the next color was called. No lesson credit was created. This earlier immediate reward was replaced by the physical jewel described below.

No new spoken lines in these changes.

### Arcoíris collectible rewards

A matching arc now drops a jewel with gravity, two bounces and a six-second lifetime. It can fall into the water. The player must move to catch it. A missed color becomes available again. Wrong-color arcs only pay local points. Seven catches pay 17 coins in total, freeze and lower the tide and grant a spring jump. They never award a word. Reused the seven color clips. Suppressed an immediate echo between the name of the next color and a rapid drop of that same color.

The 120 touch cases include all seven catches in order in both browsers on every level. They check the physical gap between collapse and collection, payout, color call order and unchanged learning credit. The separate rule suite checks expiry, rejected colors and repeated inputs. No new spoken lines.

### Serpiente opening routes

One landscape campaign took 91 simulated seconds at level one. Two of 100 additional openings exceeded 90 seconds, with a maximum of 102. Ordinary apple spawns now prefer three to seven cells of Manhattan distance in the first level, falling back to any safe cell if necessary. Named fruit, the movement clock, all three orchards, eggs and later levels retain their rules. Across the same 50 seed values in Chromium and WebKit, the median fell from 79 to 68 seconds and the maximum to 78. Seed values do not guarantee identical routes. All 100 new runs finished with three correct orders and no wrong answers. Another 100 browser control checks covered all ten levels. No new spoken lines.

### Cascade and audio follow-up

- Columnas (225/8, 150/3). The danger music builds over ten seconds until the floor rises. A double drop into one lane could combine the last two waves of a four-chain and suppress rain. Falling bonus jewels now use distinct lanes away from the active clear and buried words, avoiding immediate matches. Reproduced before the change and retested on all ten levels in Chromium and WebKit with `MODES=collision node scripts/qa/check-columnas.cjs`. All 20 forced cases and 480 existing interactions passed.
- Gemas (225/9). Only a player cascade earns the rising chain call. The rival still attacks. Existing recordings gain one, two and three semitones through Web Audio. Fallback speech uses ordinary pitch. All 200 interaction checks passed.
- Each game passed 60 guided campaigns across levels 1–10. `node scripts/qa/check-puzzle-sound.cjs` checks browser audio events for high stacks, mute, relief, floor warnings, reward pitches and slow playback with seeded positions. This measures playback parameters, leaving perceived clarity on a phone for listening tests. No new spoken text.

### How to reproduce

- Run `npx tsc --noEmit 2>&1 | grep '^src/'` and build with `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`. Restart a local server on port 8123 from dist-quest after the build. The source filter was clear. There are still 22 diagnostics in qa-tmp, scripts/sim-srs.ts, serve.ts and vercel-entry.ts.
- Run `scripts/qa/audit-stages.cjs` under Node with SEED=18129, then WIDE=1 and SEED=34691. Both runs include desktop Chromium. The first uses portrait WebKit, the second landscape WebKit. Each uses a fixed simulation clock. Level ten requires all three guardian phases. First attempts are retained. The same seed may produce a different playthrough because the browser and narration also change timing.
- Run `scripts/qa/audit-freeplay.cjs` for short random keyboard and pointer input and `scripts/qa/audit-recovery.cjs` for WebKit taps, controlled hazard damage, a wrong answer on the same tick as another hit, word return, assisted play, loss and retry. The controlled checks use a disposable profile.
- Run `scripts/qa/check-pilgrimage.cjs`, the game-specific checks and `BROWSER_AUDIO=1 node scripts/qa/check-game-cues.cjs`. The two engines decoded all 944 fixed cues. The latest scan additionally found the existing recordings for “¡Enredaderas!”, “Muelle”, “Corriente”, “Las botas”, “La chaqueta” and “La capa”. This excludes unrecorded vocabulary, sound quality and overlap judgments. The inventory in the individual notes includes earlier draft lines.

### Handback limits

There are 550 location names and 550 power names. The expedition layer uses ten biome families, ten bonus effects and twenty action types. The 150 regular guardians recur across campaigns. The 55 final guardians have distinct names, move sequences and profiles. Individual games also have their own mechanics. Unique names alone do not establish visual variety.

The mobile preview opened all 550 levels on both browser engines. The 55 rotation checks kept their sessions. In rapid repeated WebKit rotations, Cápsulas sometimes needed another 68–101 ms after the initial 110 ms sample to finish resizing. This needs real-device confirmation. There was no physical iPhone session or instrumentation to certify sustained 60 fps or zero allocation. Some draw paths still create temporary arrays.

Simón uses one narrator and spoken melody. See [voice requests](REQUESTS-B.md). Human review of fun, thumb reach and spoken clarity remains open. Builder A can review each game separately on games-b-review.

## Earlier checks

**Previous checks** · See [all ten levels and the changes by game](ARCADE-REGRESSION.md). No new voice lines.

**Engagement review** · All fifteen are included in the [55-game playtest](ENGAGEMENT-A1.md). That report distinguishes simulated wins from open player checks.

**Level review** · See the [current chapter guide and tests](PILGRIMAGE-BOSSES.md) for changes across all 55 games. The [earlier audit](LEVEL-REVIEW.md) records the original baseline.

**Earlier gameplay pass** · See the [third pass](REVIEW-A-GAMES-V2.md) for playtest routes, limitations and QA.

**Earlier work** · Read the [second gameplay pass](REVIEW-A-GAMES-UPGRADES.md) for each mission, alternative modes, remaining differences and twelve new narration lines. The tests and controls below describe the earlier baseline.

## First review

Base `games-integration` at `34a99248`. Review branch `games-b-review`. No merge. All 55 IDs retain their positions. The integration snapshot predates the local 40-game overhaul. The first restoration commit (`d4d857e8`) isolates those missing game changes from the subsequent work on the 15. No engine, store, planner, mission, kit, word bank or recording files changed.

All 15 use the shared speed settings (80%, 65%, 50%), in-play help, streaks, match feedback, recharging Supers and interruption handling. A wrong selection goes through the learning API and debits a single hit. Hazards affect lives independently. No new or changed spoken lines for any of the 15. The [voice appendix](REVIEW-A-GAMES-VOICE.md) lists 296 restored fields from the previous 40, including 40 existing instruction rewrites. They represent 289 distinct texts missing from the integration narrator manifest. The local preview uses draft clips. Builder A retains final voice production.

| Game | Changes | Retained and why | Fresh bot |
|---|---|---|---|
| aventura | Added full-height thumb jumps, safe respawns, separated word patrols and a timed contact shield. | World maps and flag exits still drive progression. Use Jump under blocks, Up at doors and land on creatures. | 3/3 · 39 s |
| carrera | Replaced the answer grid with lane steering, barriers, a moving rival, boost trails and a road sweep. | Kept the race goal and spoken introduction to preserve race continuity and audio. | 8/8 · 37 s |
| deletrea | Added a timed lock, spare letters, time recovery and a freeze. A missed key leaves the sequence playable. | Kept accented spelling and short words when available for thumb reach. | 8/8 · 36 s |
| frases | Sent existing sentence cards through round selection. Added a signal timer, recovery, order feedback and fewer visual clues later. | Kept the recorded sentence bank so sequences remain grammatical. | 8/8 · 35 s |
| parejas | Added timed previews, scout reveals, flips and repeat deals at larger goals. Every mismatch costs one hit. | Kept a fixed card position during each deal so spatial memory matters. | 12/12 · 34 s |
| conecta | Added tap-to-link, a recoverable fuse, moving endpoints and a stabilizer. Replaced delayed callbacks with scene time. | Kept dragging for players using a pointer. | 12/12 · 31 s |
| bandejas | Added a moving delivery belt, a brake, animated drop-offs and initial-letter routing for uncategorized packs. | Kept the category bins when available so sorting tests meaning. | 10/10 · 32 s |
| bloques | Added stepped terrain, four thumb controls, a row sweep and animated hard drops. The final placement must resolve. | Kept full-row gravity and the word gate that issues the next piece. | 10/10 · 31 s |
| columnas | Added uneven shafts, a tallest-column clear and landing feedback. | Kept cyclic color order and diagonal matches to preserve planning. | 10/10 · 34 s |
| pildoras | Added tiered infection density, germ details and a targeted cure. | Kept linked halves and four-in-line clears for tactical placement. | 10/10 · 32 s |
| gemas | Added buried color pairs, a dominant-color blast and shared cached tile art. | Kept breaker chains and gravity because they reward setup. | 10/10 · 33 s |
| burbujas | Added bank prediction, drag-release aiming, cached bubbles, tiered formations and a bottom-row clear. Resolve the last shot before winning. | Kept tap aiming and ceiling connectivity to reward bank shots and detachments. | 12/12 · 33 s |
| barriles | Added thumb collection, range rings, ladder protection, animated runner, metal hoops and a drum sweep. | Kept intentional collection so passing a prize cannot grade it. | 7/7 · 44 s |
| tuberias | Added moving shell artwork, stun countdowns, altered patrol spacing, guarded recovery and a stun wave. | Kept the bump then kick sequence to separate stuns from choices. | 6/6 · 37 s |
| comando | Added drawn flyers and walkers, changing patrol heights, shields and offscreen recycling. | Kept direct aiming and interception so timing still matters. | 7/7 · 56 s |

## Review evidence and open checks

- Every listed bot printed FINISHED with full progress, at least one life and an empty error list. The required Aventura harness selects world index 1, stage index 1. Frases initially took 29 seconds. The revised pacing took 35 seconds.
- A separate sweep on desktop Chromium and phone-size WebKit reached both goals in 299/300 first attempts across levels 1–10. A second sweep with Super activation at levels 1, 4, 7 and 10 passed 119/120. Desktop Burbujas 9 and Barriles 10 respectively lost lives and passed on different seeds. No timeouts. Aventura uses the first ten world stages in those sweeps.
- All 30 recovery checks debited one life, awarded no progress for the mistake and then advanced on success. Nine games per browser received scene input and six received a simulated grading call. All 40 restored games cleared a first mission in each browser in accelerated play.
- Short 90-interval WebKit samples measured 59.9–60.0 fps on the development machine. Cached puzzle tile and bubble artwork avoids recurring gradient creation. Remaining allocations include existing canvas helpers, effect particles and board resolution. This is not a zero-allocation certification.

- The unmodified integration build passed the fresh-page bot with full progress and no page errors for escuadron, meteoros, neon, aviones, rayo, campanas, modulo, capsulas, defensor, tunel, ciempies, invasores, selva, zona and misiles.
- The static build passed with missing voice allowed. The source diagnostic filter was empty. The full type check still reports 22 diagnostics in QA, scripts and server files outside src, also present before edits.
- Physical iPhone frame rate, thumb comfort, speaker output, long-label readability, beginner difficulty and final voice processing remain open. Browser automation verifies paths through play. It does not establish enjoyment or guarantee zero allocations in shared drawing, browser or effects code.
- All 30 local preview checks across the 15 games passed for launch, Super use, pause, restart and menu cleanup. Mobile checks also rotated the viewport. The separate local review package includes portrait before and after captures for all 55 and the run logs.

## Frases • rescue missions

The original short phrase bank stays in the supply rotation for review. Ten dispatches now lead into five driving orders each. Wrong cargo and forbidden switches retry the same transmission. Patrol contact costs protection or health through hurt. Rescue orders come from spoken.ts. No changes to the engine, dictionary or SRS.

Historical batch 225 covers the following work.

- 1–5. Order execution, tuning and static, a three-person team, timed patrols and hostile cargo.
- 6–10. Longer conditional orders, harbor navigation, forbidden switches, conversations and Luego chains.
- 11–15. Optional speech input, swap repairs, convoy escapes, verb unlocks and a daily scramble.

Batch 150 adds rescue sequences and negation (1–2), static and physical changes to the route (3–4), stacked crates (5), guard dialogue (6), swaps and a rival transmission (7–8), the convoy and local ranks (9–10).

Verification covered 40 stage runs, 20 scene-input runs across all ten levels, one 11/11 bot finish, and the first order in three browser layouts with audio. The extra patrol check uses a fresh session to isolate unarmored damage from festival grants. Run scripts/qa/check-frases.cjs on port 8123. Scene probes read debugging coordinates and use simulated speech callbacks. Actual recognition, physical phone controls and final voice quality still need review. Daily scores are device local. The rival is timed. These checks do not establish full historical acceptance, difficulty or sustained frame rate.

New narrator lines in the draft voice batch

- Abre la puerta
- Luego enciende la luz
- Llama al barco
- Toca el botón azul
- Toca la palanca roja
- No toques el botón azul
- No toques la palanca roja
- Ella espera aquí
- Él salta el muro
- Tú ve a la izquierda
- ¿Dónde está la llave?
- Está bajo el árbol
- El tesoro está bajo el árbol
- Si llueve, espera bajo el puente de piedra
- Arranca el motor
- Gira a la derecha
- Salta el río
- Acelera a fondo
- Tira de la cuerda
- Empuja la caja
- Cierra la puerta
- El guardia cerró la puerta
- El camino está al rojo vivo
- Luego cruza el puente
- ¿Cuándo sale el barco?
- Sale por la noche
- ¿Quién lleva la llave?
- Ella lleva la llave
- No lo sé
- Abre la puerta roja
- Gira a la izquierda

New villain clips are “No”, “Toca” and “Abre”. All 34 clips decoded with nonzero audio.

## Parejas • sound sets and moving cards

Levels 1–6 preserve picture or meaning pairs and local two-player play. Levels 7–10 require the matching voice too. Tap Escucha to audition a card, then tap again to keep it. A player can compare sounds freely before committing. Triplets earn triple loot and two coins. No new spoken lines. Existing first-encounter and shield rules still apply.

- Batch 225 item 6 and batch 150 item 4 now have three-way matching. The permanent album remains open.
- Batch 225 items 2 and 10 and batch 150 items 2 and 6 have moving cards, a visual warning, neighbor reveals and chaining. Movement waits for the current set. Spoken warnings, the wanderer and dedicated lantern hunt remain open.
- The board fits below the level banner. Hazard pacing follows game speed. The duel button uses its displayed bounds. Keep the existing life penalty for wrong sets per the newer learning contract.

All ten levels passed two browser stage runs apiece in each of two configurations. scripts/qa/check-parejas.cjs exercised a wrong set and full recovery on each level in both engines. It checks that listening is free, two cards alone cannot complete a triplet, and a matched set counts once. The standard bot finished 12/12. Browser hit tests on level 8 covered mouse and emulated touch in both phone orientations. Device play, the memory palace, rival turns, collection and remaining historical suggestions still need work.

### Parejas • Casa and the collection

- Batch 225 item 15 and batch 150 item 1. Tap Casa before the first flip. Peregrino walks to cabinets and carries the selected set between rooms. Kitchen and garden connect to the workshop or bathroom according to level. Every member of a set occupies a different room. Matched objects stay on the shelves until the next deal. The shared album carries the collection beyond that deal. Fixed locations replace moving cards only inside Casa to preserve spatial memory.
- Batch 225 items 1 and 8 and batch 150 items 4 and 9. Both modes collect matched words with repeat tiers at one, two and five finds. Review their audio in Álbum. Six different finds unlock Sol. Twelve album coins buy Jade. These are separate from spendable campaign coins. An efficient board earns up to three stars at par, unlocking optional Noche with half preview time, faster rival pressure and twice the board payout. Stored locally per browser, with in-session fallback.
- Spoken inventory adds references to “cocina”, “jardín”, “taller” and “baño”. All four use existing narrator clips. Replays use the earned word. No new audio batch.
- Run scripts/qa/check-parejas.cjs with and without HOUSE=1. Each covered ten levels in Chromium and WebKit, including a wrong set, recovery, collection playback and the earned Noche option on the next level. The probes reach the word target. Separate standard stage checks include the guardian. The room walkthrough in the offline preview covers a level 8 triplet and album replay in three layouts. It uses browser touch emulation on phones. Physical phone behavior remains unverified.
- Still open in this game are the autonomous rival, daily challenge, sentence halves, tool gates, additional special cards, themed challenge layouts and guardian board. The existing mistake penalty takes precedence over older no-life-loss proposals.

### Parejas • Modos and fair play

- Batch 225 item 4 and batch 150 item 7. In Modos, Fácil remembers three recently revealed slots and Difícil remembers all live reveals. A CPU turn shows its next slot, flips and speaks the cards, and claims complete sets. The rival's score does not affect the learner's recorded answers or album. A missed word remains for the player to recover even if the rival scores it first. Winning a board earns three coins. Losing cuts the next preview in half. The solo pressure timer remains outside competition.
- Batch 225 item 13. Pass-and-play now works on all levels. A miss hands over the turn. Stealing a set exposed by the other player doubles its value. Tap ¡Mío! before completing a steal for one more point. The button uses existing narrator clip “mío” through spoken.ts.
- Batch 225 item 14. Frases in Modos separates the existing ten phrases into beginnings and endings, with full spoken playback on completion. Only one “Yo tengo” beginning can appear per deal. The matching key is the authored sentence. Other plausible combinations are outside the ten-line bank. No new recordings.
- The shared wrapper already scales time. Removed a duplicate speed multiplier from the board clocks and walking. Reproduced a Super reveal canceling a pending cabinet tap. Super now flashes cards without locking the board.
- Run scripts/qa/check-rival.cjs for memory capacity, hidden identities, known pairs and triplets, and both board outcomes. Run scripts/qa/check-parejas.cjs with RACE=1, HOUSE=1 and neither flag as separate runs. The rival probe controls one blind draw on level 1 to guarantee a steal, then restores randomness. Direct probes use scene coordinates and end at the word target. Guardian tests are separate. Physical phone play and perceived opponent difficulty remain open, as do the other historical features listed above apart from rival turns and sentence halves.

### Parejas • Fortaleza

- Batch 225 items 3 and 11 and batch 150 items 3 and 8. In Modos → Fortaleza, play directly on a 64-card board or zoom into one of four sections. Match a Spanish tool name to its symbol to uncover a practice pair. Llave opens the second section. Puente connects the two halves. Antorcha breaks the fog seal and keeps fog away for 16 game seconds. The final section has a thief. A matching pair stops him. If he takes a set first, the red pair returns to play without another grading reward.
- The hooded guardian obscures a row with niebla for ten game seconds. Ojo reveals three remaining cards when available. Reloj delays attacks by ten seconds. Bomba warns and shifts cards using a different movement pattern for each level. Two manual scans are available initially. Opening gates replenishes them.
- The seals are attached to current mission words. The engine chooses all practice words. A small pack can repeat vocabulary across slots and equivalent answers within a section are interchangeable. A seal label never creates a separate SRS record. The regular campaign encounter still follows the board.
- New draft narrator clips are “bomba” and “¡Se mueve!”. Existing narrator clips used for tools and attacks are “llave”, “puente”, “antorcha”, “ojo”, “reloj”, “ladrón” and “niebla”. Check voice quality on a device.
- Run KEEP=1 node scripts/qa/check-parejas.cjs for direct inputs and KEEP=1 node scripts/qa/audit-stages.cjs parejas for full clears. Repeat the latter with SMALL=1 WIDE=1 POWER=1 to restrict the pool to five words. The direct probe covers a wrong answer, a blocked gate, scanning, fog, theft, recovery and all seven seal effects. Automated stage runs check guardian completion. Actual device difficulty, sustained performance and the broader historical audit remain open.

### Parejas • Reto diario

Batch 225 item 12. Open Modos → Reto diario. The same UTC date gives players the same positions and three row shifts after matches three, six and nine. Each match plays the completed Spanish phrase. The challenge uses all ten existing phrases, with different breaks for the two “Yo tengo” sentences. The daily score rewards faster play and fewer flips. Scans and hints reduce the score. The local record keeps the best score for the day, credits the streak once and offers a copy button on returning to the daily menu. A screenshot is the fallback if the browser cannot write to the clipboard. Five bonus coins are awarded on the first daily board completion. The daily board record is separate from the subsequent campaign guardian. No new spoken lines.

Run node scripts/qa/check-pair-day.cjs and DAILY=1 node scripts/qa/audit-stages.cjs parejas. The calendar probe uses isolated browser storage, simulated dates and a clipboard stub. It checks the two browser layouts against each other across levels, repeat attempts, consecutive days and a skipped day. The clipboard stub tests the text requested by the game. Device clipboard permissions and storage persistence after browser cleanup remain outside this test.

### Parejas • Travesía and lanterns

Batch 225 item 9 and batch 150 item 10. Choose Modos → Travesía. Memorize the vocabulary seals, then turn a card to see its translation targets. Each match pays for goods, cooks a dish or finishes a journey. Pay the cheapest price first for kitchen time, cook in recipe order to extend the map clock, then find the landmark for the named city first to earn a stamp and coin. The ten levels use ten different destination orders on a schematic map of Spain. The three rounds grow from six to ten cards and one to three thieves. Preview time shrinks. Stop a thief for a coin and up to two seconds. An escape takes four seconds. Timeouts use hazard damage. A wrong match highlights its partner and leaves the word in play. The lesson seal and the place or price appear separately to avoid presenting them as translations.

Batch 225 items 2, 5, 7 and 10 and batch 150 items 2, 5 and 6. In solo play, find la luz in the dark to reveal nearby cards. Matching its set earns another look. A marked card changes rows on alternate shifts when still available. A selected set stays still. First and later consecutive matches trigger spoken counts when idle. A miss clears the streak and follows the current life rule. Water and clock freezes retain the longer duration. Adjacent sets reveal an extra card when a hidden one remains.

- New draft narrator audio for la luz, muy bien, A Coruña, Madrid, Sevilla, Granada, Barcelona, Torre de Hércules, Palacio Real, Giralda, Alhambra, Sagrada Familia.
- Existing narrator audio for bien, excelente, mercado, mapa, huevo, patata, cebolla, aceite, tomate, pan, uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez, once, doce, trece, catorce, quince, dieciséis, diecisiete, dieciocho, diecinueve, veinte, cocina, ladrón and ¡Se mueve!. All 42 added text entries decoded with measurable sound. Clarity and overlapping narration still need listening on the target phone.
- Run scripts/qa/check-parejas.cjs with TRIAL=1, LIGHT=1, HOUSE=1, KEEP=1, RACE=1 and no flags separately. The 200 Chromium and WebKit cases include forced timeouts, a mismatched pair, rank calls, stamp bonuses, lamp and movement, streak resets, solo, room, fortress and rival play. Some probes intentionally stop at an interaction. The daily check also passed 14 cases per browser.
- Run scripts/qa/audit-stages.cjs parejas with TRIAL=1, with TRIAL=1 SMALL=1 WIDE=1 POWER=1 SEED=933 and without flags. All 60 runs through the guardian completed with full correct credit. The solver knows the card positions. It cannot judge difficulty or enjoyment.

### Conecta • electrical districts

The original board used line thickness and dark colors to suggest constraints. The revised board checks physical occupation on every extension, retraction, short and repair. The lesson goal remains 28. Only a player closing a word circuit earns its first credit. The guardian starts after the final district is physically full. Shorting two lines, storm damage and flood damage do not record translation errors.

- Batch 225 items 1–5, 9–12 and 15 and batch 150 items 1, 2, 4–8. Each town has a constructive route. The two decks of a crossing are perpendicular, with the announced word assigned the upper deck and a blue underpass at the river. Heavy boards reserve a second lane for each label of seven or more characters. Routing through the reserved lane blocks a wire. Dark cells spread inwards. Tap a lock to hear the Spanish source that powers it. Retracting a wire on later boards leaves a repair mark. Three clean connections grant a spare bridge. The repair town starts with four uncredited installations, including two faulty feeds. A clean town triggers a ride along the streets and a spoken sequence. Level 10 ends with eight circuits on 81 tiles and two decks at the crossing. Small packs use two numbered groups.
- Batch 225 items 6–8 and 14 and batch 150 items 3 and 9. Food, animal and house cables have different colors and switching families generates more heat. A blue underpass takes precedence over family color. From level 4, paired houses move along idle stretches of rail while a player wires the district. They announce their Spanish words, avoid occupied streets and stop before the player reaches the last few squares. The level clock drives the lightning warning and gives a player three game seconds to shield a threatened cable. Super stabilizes the routes. A clean streak freezes the timer independently of the visible hint.
- Batch 225 item 13 and batch 150 item 10. From level 6, fingers can independently drag two wires and earn a simultaneous completion bonus. At the first board, tap Rival to race a computer electrician over shared streets. A claimed street stays blocked and the player can build an overpass. Enemy points cannot substitute for Spanish practice.
- Five new draft narrator clips were generated and decoded. They are “¡Cuidado, el rojo!”, “¡Cuidado, el verde!”, “¡Cuidado, el azul!”, “¡Cuidado, el amarillo!” and the previously defined “¡Sube el agua!”. Other calls use “cadena”, “arriba”, “abajo”, “izquierda”, “derecha”, “Une cada palabra con su pareja” and the current lesson words. No changes to the lesson bank, shared grading or engine input.
- Run bun scripts/qa/check-circuit-plan.ts for 1,104 board and word-length combinations. Run node scripts/qa/check-conecta.cjs for 388 Chromium and WebKit scenarios including physical coverage, wrong houses, active rails, overloads, decoy penalties, portable bridge installation and removal, short circuits, wrong decks, scorch repairs, valves, rising water, storms, rivals and two simultaneous pointers. These probes use known routes and synthetic events. Run node scripts/qa/audit-stages.cjs conecta with default settings and WIDE=1 POWER=1 SEED=1249 for 40 guardian clears. Both passes finished with 28 correct answers on each stage. The default run included one hit. The second set had none. The level 1 standard bot finished in 70 seconds at 28/28 with three lives and no page errors.
- Remaining verification includes physical-device latency, real simultaneous thumb accuracy, narration clarity and sustained frame rate. The constrained layouts do not guarantee that every long word has a second lane in every district. The district race uses a computer opponent. The 695-row historical baseline is retained separately.

### Deletrea • pre-change audit

All 20 baseline browser clears passed, yet the player only selected a tile. The outgoing jump and the return were one scripted action. The player could neither steer the return nor choose where to deliver. The relay switch changed text, the bridge bowed cosmetically, and the boulder reached a timer threshold independently of the runner. The word filter excluded nine-letter targets. No daily race, ghost replay, statue pushing, echo fork or optional harder route was present.

The reference is an original side-view temple escape built around the existing spelling game. The essential decisions are which ledge to jump to, when to carry a block across a hazardous floor and when to leave a safe route for treasure. A wrong delivery must physically rebound and reopen the same slot. A fall should cost health without grading spelling. The last door should fight back. Timing, room geometry, collecting and competing against a previous run should remain engaging even when the spelling is already known.

### Deletrea guardian and narrator replay

A rejected stone releases the guardian. A carried mimic kicks and glows red. It can bite only once loose. This fixes an immediate extra hit at pickup, before the wrong delivery already charged a life. Ground impacts now respect the height of the runner. The gate follows a guardian between syllables. A physical hit knocks it back. Completing the word drops the portcullis and pays two coins once on impact, with exit taps locked through the animation. A shield, surge or disposal can still end a pursuit early.

The isolated playback count rose from 3,357 to 4,409 sections of the 12,587 checked. There are still 1,064 distinct sections without a dedicated cue. The game uses the whole word there. No new recordings were requested. The 56 newly referenced existing narrator clips are da, con, mi, si, en, va, ve, tu, su, dar, mar, ver, al, par, por, tan, bar, cien, sal, vio, bol, mis, que, tos, yo, sus, gran, pues, sol, col, plan, mal, pie, ya, van, mas, gas, gol, más, sin, mes, don, paz, bien, sur, voz, tú, red, mil, gel, fluir, clip, dos, tres, tus, fin.

The initial sound fixture fell below the five-item focus minimum. The revised fixture supplies camino and four actual phrases excluded by the single-word deck. On Chromium and WebKit, 20 checks requested ca, mi and no in order. Twenty captures with that focus and 20 fresh-pool captures tested wrong delivery, impact timing and repeated exit taps. The first capture pass exposed a guardian disappearing on an unrelated hit. The corrected build also passed the existing 404 scenarios and 60 campaigns. The preview audit matched 1,057 required lines and checked the bytes of all 1,131 embedded narrator clips. This checks playback requests and assets. Pronunciation and the feel of movement on a real phone still need device testing.

### Deletrea syllable chambers

Longer words now use vowel groups, accents, digraphs and consonant onsets instead of fixed three-letter cuts. The underline follows the current chamber. Tap the slots to replay its sound. The vault prefers recorded words. Other rooms reuse matching clips and fall back to the complete Spanish word. No new spoken lines. In carrying rooms, lifting a block arms a collapse, a rising tide or a pursuit. Delivering a section intact earns a coin. The statue puzzle retains its conveyor hazards.

The old splitter broke guitarra across the double r. Forty spelling fixtures passed with the new splitter. A separate structural check rebuilt 4,649 single-word entries without loss or oversize rooms. Of 12,587 sections in multi-room entries, 3,357 had matching isolated clips. The other sections still lack standalone audio. The structural check cannot certify every linguistic boundary. Chromium and WebKit completed 40 vault tests across all ten levels, including deliberate expiry of all three traps, replay requests and full-word scoring. A screenshot check exposed the tip covering the fuse. Both now share the same strip. The 364 existing scenarios and 60 standard and wide campaigns passed again.

### Deletrea boulder escape

Choose Fuga after an ordinary solo word or press down at the exit. The next word becomes a scrolling run. Jump over spikes and pits, slide below gates, then take the high or low trail to spell the word. A seal pushes the wheel away. A missed obstacle lets it catch up. A wrong letter reveals the next letter and retries that section without erasing the prefix. Clean traps pay once at the closing gate. The regular route, relay, daily race and final guardian remain available. No new spoken lines.

In Chromium and WebKit, 60 pointer scenarios across all ten levels verified a clean escape, a physical hit and a wrong-letter retry. These stop after scoring the escape word. The first pass exposed a dropped input near the end of lunar jumps at level ten. A short input buffer now carries that press through landing. The existing suite passed 304 scenarios. A landscape audit timed out loading during a server restart. All 60 fresh standard and wide campaign runs passed on the rebuilt version. Those campaign runs use the regular route. Physical phone controls and speaker clarity still need device testing.

### Deletrea word powers and echo recovery

The deck and spell resolver now share a list of ten words. Roca grants one stone shell against physical hazards. Sol lights the target, protects its landing from jets and pays two coins for a timely delivery. Repaired boss slots cannot pay twice. Luna eases descent and reduces pressure growth to 55%. A wrong echo fork now costs health even on room entry, repeats briefly lock out and the right route remains open. The compact lock ribbon leaves both exits readable. The preview now embeds viento. No new spoken lines.

Chromium and WebKit completed 284 scenarios covering normal runs, mistakes, local relay, daily ghosts, hazards, throws, floor puzzles, powers and forks. Twenty further checks used an isolated unlocked pool to earn all ten featured powers by touch and inspect the next chamber. The stone test took two impacts, the sun test checked payment and expiry, and the moon test measured descent. The shared ribbon regression covered 17 market checks and 120 campaign runs across Deletrea and Bandejas. Their regular bots finished 8/8 and 36/36 with no page errors. The preview audio check now covers 1,007 distinct lines including the letter and streak tables. Device pronunciation remains unverified.

### Deletrea • temple escape

Replaced the automatic round trip with steerable jumps, pickups and a separate return or throw. Added sinking edges, weighted bridge crossings, timed flames, water, light, echo forks, statue tracks, pursuing mimics, individual vault runs, a vowel/consonant relay and a daily ghost with an unlockable torch. The stone face spits letters and aims blocks and breath attacks. It can heal within the current syllable. Retained the expedition guardian after the temple and left shared progression unchanged.

A wrong deposit uses the current word and costs a life. The player repairs the slot before advancing. Environmental damage uses hurt. The gate gives one answer on full delivery. The initial checks exposed high letters hidden by the guide, an obstructed daily button, lost relay input, a jet striking during a throw and attack timing carried across chamber changes. Fixed those and made the pointer test handle a wrong fork and evade a targeted block.

Checked 20 baseline and 40 final stage runs including guardians across levels 1–10. In Chromium and WebKit, check-deletrea.cjs ran 160 accelerated pointer clears to guardian entry and 40 hazard or keyboard probes. The separate real-time bot finished 8/8 in 71 seconds without page errors. Offline opening word played with mouse at 1280×840 and emulated touches at 390×844 and 844×390. No source diagnostics. The full compiler still reports 22 diagnostics outside src. Static build used the missing voice override.

The later floor update replaces the original fixed statue tracks. Limits include single-device relay, visual direction rings for mono devices, and a treasure wing within the same level. Curated longer words use spoken syllables. Other longer words split into unvoiced spelling groups. A fast exit can interrupt praise. Voice checks covered decoding, content addressing, signal and opening playback. Pronunciation, sustained frame rate and physical phone play still require review.

Narrator inventory for this change, including reused audio and the how-to variant

“a” · “be” · “ce” · “de” · “e” · “efe” · “ge” · “hache” · “i” · “jota” · “ka” · “ele” · “eme” · “ene” · “eñe” · “o” · “pe” · “cu” · “erre” · “ese” · “te” · “u” · “uve” · “uve doble” · “equis” · “ye” · “zeta” · “a con tilde” · “e con tilde” · “i con tilde” · “o con tilde” · “u con tilde” · “u con diéresis” · “¡Corre!” · “rápido” · “perfecto” · “pesado” · “tesoro” · “basura” · “trampa” · “vocal” · “consonante” · “Escucha el eco” · “Corre antes de que se derrumbe el suelo.” · “Escucha la palabra. Recoge las letras en orden y llévalas a la puerta.” · “es” · “tre” · “lla” · “ser” · “pien” · “te” · “san” · “tua” · “rio” · “a” · “ma” · “ri” · “llo” · “ven” · “ta” · “na” · “cas” · “ti” · “de” · “sier” · “to” · “mon” · “ña” · “pan” · “no” · “ca” · “ba” · “po” · “sa” · “puen” · “¿Cómo se juega? Escucha la palabra. Recoge las letras en orden y llévalas a la puerta.”

### Píldoras • pre-change audit

The side-on falling-pair puzzle depends on rotating two colors into horizontal or vertical runs of four, breaking a link so one half drops into a second run, managing the shrinking space at the neck and choosing when to spend rare tools. Clearing the final infection should immediately secure a patient's cure. Blocking the neck or wasting the last dose should be risky. Later wards can reward deliberate cascades, triage and ordered core attacks.

Twenty baseline stage runs passed. The old linked branch still waits for twice the lesson goal in drops, periodically sweeps an arbitrary germ after a charged dose and can repopulate the board. A split only removes the link at lock. The three patients are sequential, the chief occupies one cell, and the fever reward is a slowdown. No simultaneous ward, inspection vocabulary, infected timer, permanent expansion, rival clinic or prescription sequence. Retain the shared guardian, charged word choices, swap, bank, aiming aid, falling clock and manual drop. Keep vocabulary credit separate from the physical cure.

### Píldoras • clinic and outbreak ward

The linked puzzle now uses its own scene and bottle rules. The other three variants stay on the shared path. The last cure seals a patient. Linked falls, controlled split halves, impact powder, cascades, armored and moving germs, ice, infection timers, fever shots, earned antibodies and expanding bottles all affect placement. The symptom chart rewards triage. The spoken word grants a shield and slow fall. Physical cures never create vocabulary credit.

Local clinic stars carry three preview slots, wild doses and tricolor pieces into later patients. Added timed rival drops, an open-ended epidemic, simultaneous ward management, a shared gravity switch, and two-by-two kings with ordered cores, healing, forced rotation and minions. The level 10 ward requires all three cures. Clinic stars stay separate from the expedition accuracy score.

The first board probe found an accidental opening match beside the level 5 king. The first browser run exposed a negative cooldown that stopped new input. Fixed both, added a targeted antibody for obstructed lanes, and moved the prescription below the board after a phone-size capture showed an overlap. One earlier independent route stacked into a loss. Another cured a patient with nine credits in ten available slots. The independent test now steers split halves separately and saves antibodies when pursuing full credit. No early cure awards the missing credit.

Verified the board model, 20 baseline and 40 final guardian clears with zero blocked inputs. The direct checks ran 156 Chromium and WebKit scenarios. These include 60 complete clinic, ward and small-pool runs to guardian entry, 18 rival attack probes, 18 epidemic exits and 60 wrong-answer, split and keyboard probes. Real-time bot finished 10/10 in 34 seconds with no page errors. The offline preview exercised split drops, word charging and selecting the king on desktop and two emulated phone orientations. Static build passed with the voice override. No source diagnostics. Full compiler still reports 22 outside src.

Limits include one large active board with live thumbnails, a timed computer opponent, and a gravity return at the next landing. Fever counts kills through the run. Physical device performance and human pronunciation review remain open. Voice playback may skip lower-priority calls during rapid cascades. The linked code in the original shared puzzle path is unreachable for this game and has been left in place to avoid unrelated changes to the other variants.

Clinic narrator inventory including reused clips

“Cura todos los virus.” · “¡Se mueve!” · “¡Salta!” · “¡Congela!” · “¡Se multiplica!” · “¡Fiebre alta!” · “¡Dolor de cabeza!” · “¡Tos!” · “Medicina universal” · “¡Parte!” · “Mitad y mitad” · “¡Fiebre!” · “Estrecho” · “Ancho” · “¡Al revés!” · “¡El rey virus!” · “¡Sin desperdiciar!” · “Una estrella” · “Dos estrellas” · “¡Tres estrellas!” · “Alto” · “¡Muy alto!” · “¡Aplastado!” · “El anticuerpo rojo” · “El anticuerpo amarillo” · “El anticuerpo azul” · “¡La garganta!” · “¡El estómago!” · “¡El oído!” · “¡Tres rojos vienen!” · “¡Tres amarillos vienen!” · “¡Tres azules vienen!” · “Normal” · “Caliente” · “¡Vitamina!” · “Más espacio” · “Primero el rojo, después el azul, al final el amarillo.” · “Primero el rojo” · “Después el azul” · “Al final el amarillo” · “¡Infectado!” · “¡Cuidado!”

### Gemas • pre-change audit

All 20 baseline runs passed, yet the rival stack gained a row every third placement even without a single detonation. The attack meter spent itself. The comeback erased a color automatically and the diamond used its own color when undeclared. There was no CPU placement decision, timed last chance or lightning intermission.

The core is a side-by-side falling crystal duel. Rotate pairs, plan a landing and let the halves settle into gaps. Save like colors to fuse a square or send a matching breaker now. Cascades and stored attacks should pressure a real opponent, whose own placements can open space or tip their stack over the rim. Counter timing, invasion, holds, splits and a last-chance drop should create meaningful defensive decisions. The goal is to top out the rival, with a three-match ladder and short speed intermissions as an optional run. Keep physical wins separate from Spanish credit.

### Gemas • crystal duel

Replaced automatic rival rows with two six-column wells. Both sides place pieces, break groups and send timed counter patterns. The first overflow offers a rescue. Added square fusion and growth, frozen shells, ally rescues, ability theft, declared diamonds, heartbeat recovery, directional invasions, double-drop splitting, attack tiers, earned calls, timed lightning intermissions and a three-match tournament. Word batteries still grant slowdown and now add shielding. A mistimed rescue costs health without creating a vocabulary error. The other puzzle games retain the shared implementation.

Found a control overlap in the main app, an invasion overwriting a diamond preview, and an unanswered level 10 attack during landing recovery. Moved tournament controls, protected the preview on a successful steal and let a timed meter counter intercept attacks during that recovery. A previous replay also won early with fewer credits than the lesson target. The solver now favors building reserves while practicing. A physical win still gives no unearned credit.

The final build cleared the guardian on all 60 stage runs across three seeds, including the earlier level 10 loss, with full credit and no blocked inputs. The additional 200 browser scenarios include 160 direct keyboard or pointer probes, 20 solver tournaments and 20 solver replays in Chromium and WebKit. Model checks include thaw depth, fused sizes, diamond protection, two-wave gravity, fighter expiry and ring capture. The real-time bot finished 10/10 in 42 seconds with no page errors. The offline file exercised shield, hold, drop and tournament entry on desktop and both phone orientations. Static build passed with the missing voice override. The compiler reports no source issues and 22 diagnostics outside src.

Limits include separate effect sounds in place of continuously pitch-shifted speech. The heartbeat leaves global music settings alone. The most advanced unlocked call is available once per duel. The stored voice inventory decoded successfully. Fast warnings compete for playback, and exact audio timing, voice quality, device frame rate and physical phone feel still need validation. Automated clears do not prove enjoyment.

New narrator inventory

“¡Casi!” · “Grande” · “Enorme” · “¡Gigante!” · “Golpe” · “Golpe fuerte” · “¡Golpe final!” · “¡Fuego!” · “¡Respira!” · “¡Doble!” · “¡Triple!” · “¡Increíble!” · “Escalera” · “Muro” · “Tablero” · “El anillo” · “Guarda” · “¡Quieto!” · “¡Primero!” · “¡Segundo!” · “¡Tercero!” · “¡Cuarto!” · “¡Voy por la izquierda!” · “¡Voy por la derecha!” · “¡Ahora todo es rojo!” · “¡Separa!” · “¡Junta!” · “¡Ayúdame, a la izquierda!” · “¡Ayúdame, arriba!” · “¡Ayúdame, a la derecha!” · “¡Espejo!” · “¡Espera!” · “¡Hielo!” · “¡Sombra!” · “¡Rojo, rápido!” · “¡Rojo, izquierda!” · “¡Rojo, derecha!” · “¡Rojo, espera!” · “¡Verde, rápido!” · “¡Verde, izquierda!” · “¡Verde, derecha!” · “¡Verde, espera!” · “¡Azul, rápido!” · “¡Azul, izquierda!” · “¡Azul, derecha!” · “¡Azul, espera!” · “¡Amarillo, rápido!” · “¡Amarillo, izquierda!” · “¡Amarillo, derecha!” · “¡Amarillo, espera!”

### Burbujas · pass and play

Batch 150 item 8 and batch 225 item 5. Tap 1 vs 1 before launching. Each player has an independent copy of the opening formation, a reserve, a launcher and two-shot charges. The handoff freezes play. Hearts and word progress belong to the shared session. Matches earn a point and send a volley. Drag the catcher to cancel shots. Misses score for the sender and lower the ceiling once per wave. An avalanche sends a wall with a spoken warning. Match its center to push a row onto the sender. The higher score after equal turns at 12 points or 12 rounds wins. Both players then face the guardian. Duelo still plays against the CPU. The ceiling now has a synthesized ratchet and creak with a tick fallback. No new spoken lines.

After the main collection run, 234 portrait cases and 44 each on landscape touch and desktop mouse layouts passed in Chromium and WebKit. Sixty full local matches used solver inputs to reach the guardian. Separate controlled tests used pointer events for handoff, charge preservation, a wrong answer, cancellation, scoring and seam returns. The model passed 26 physics checks. Both engines rendered the 520 ms creak and silence when muted. The ordinary route passed 60 campaigns and a 42-second real-time bot run with 12/12 credits and three lives. No physical device or two-person playtest was performed.

### Burbujas · historical audit before changes

The wall-banking bubble shooter is a fixed-view, aim-and-release puzzle. Reading the next color, finding a support, threading a narrow bank and dropping a whole overhang before the ceiling descends are its main decisions. The current round asks for four pops in two goal-lengths of shots with one extra goal-length to recover. Overflow after rescue costs a life. The optional tower and duel share the board. All 20 baseline browser runs passed.

Source inspection of both lists (15 + 10) found false positives even among the seven core findings. Column equality awarded precision. Rescue trimmed rows immediately. Double banks recolored shots. The color ring rewarded unrelated pops. Cage and opponent were totals. The dotted guide drew straight chords across wind. Drops could score repeatedly. Missing interactions include a real support cue, ordered fuse, rotating and translating collision geometry, countdown, verb activation, catches, cracked hazards, spoken load, five-shot room, changing tower palette and a rear core strike. Keep the working Spanish ammunition, swap, surge, physical mission, shared encounter and progression separate from language credit.

### Burbujas · return lanes and Spanish ammunition

Kept the campaign, physical clear threshold, expedition encounter, held shot, bonus items, original spoken instructions, surge and score multipliers. The launcher slides along a rail below the firing area. Falling groups grant ammunition and cracked drops hurt. The guide and flight use the same fixed step with a shortened preview in gusts. Wall hits widen, pierce and detonate. Precision requires crossing a ring. Structural cuts free prisoners and trigger large drops. The ordered fuse, marks, timed wild call, ceiling warnings, armor and gold rescue have distinct consequences. Tower accelerates and introduces four more colors. Cinco awards its star on exactly five shots. The CPU can intercept attacks or return a wall. A final shield collapse opens two real wall-and-roof routes with aim marks that follow the launcher.

The first pass exposed repeated cage damage and a double penalty on gold. Hit guards now forfeit the rescue once. A spent golden shot can cost at most one life at resolution. An early landscape portal loss after 20 correct words exposed obstructed roof paths. The pillars now fall before the last strike. Quick shots also exposed late countdown and color cues. The five counts and current ammunition now use the coach directly. Power and hazard events still use the game radio. There were no engine, vocabulary, store or SRS edits.

Verification on the static build with the missing voice override

- All 60 campaign runs reached full word credit and cleared the expedition, including the landscape portal case. The earlier baseline had 20 passes on simpler rules.
- The two browsers performed 180 canvas scenarios with direct inputs across the ten levels and two portal scenarios using solve. Counters and calls are measured at the speech handler. The physical probes include independent shots from the left and right, a direct rejection, collision, crack, catch, rescue, avalanche and wall checks. Run node scripts/qa/check-bubble-physics.cjs and node scripts/qa/check-burbujas.cjs with the local server on port 8123.
- Real-time result burbujas FINISHED {"over":true,"progress":12,"goal":12,"lives":3} 43s. No browser errors. The offline preview passed charge, swap, rail, launch and Cinco entry on desktop Chromium and phone-size WebKit in both orientations. The source diagnostic filter was empty. The wider check retains 22 diagnostics outside src.

CPU opposition and an optional cage remain. The timed fuse follow-up below supersedes the original instant cascade. The tower palette caps at seven colors. Shared tick audio signals pressure. Vocabulary speech has priority and fast consecutive sounds can still supersede one another. Decoding and playback checks cannot certify pronunciation, hearing every call, physical phone feel, frame rate or enjoyment.

Narrator inventory for this change, including three phrases with existing recordings and 33 new draft recordings

“morado” · “naranja” · “blanco” · “¡Uno! ¡Rebote!” · “¡Dos! ¡Doble rebote!” · “¡Tres! ¡Explota!” · “¡Lluvia!” · “¡Avalancha!” · “¡Baja!” · “¡Sube!” · “Baja en tres” · “Viento a la derecha, fuerte” · “Viento a la izquierda, fuerte” · “¡Viene la pared!” · “¡Estoy bajo el rojo!” · “Primero rojo, después azul” · “¡Gira!” · “Va y viene” · “¡Rescate!” · “¡Por detrás!” · “Quedan cinco” · “Quedan cuatro” · “Quedan tres” · “Quedan dos” · “Queda uno” · “¡Ahora rojo!” · “¡Ahora amarillo!” · “¡Ahora azul!” · “¡Ahora verde!” · “¡Nuevo color: verde!” · “¡Ahora morado!” · “¡Nuevo color: morado!” · “¡Ahora naranja!” · “¡Nuevo color: naranja!” · “¡Ahora blanco!” · “¡Nuevo color: blanco!”

### Columnas · historical audit before changes

The fixed-view falling-jewel puzzle rewards reading a landing three moves ahead. Slide the stack, cycle its order and drop it to connect lines of three horizontally, vertically or diagonally. Gravity can expose another line. Tall columns close routes. Surviving enough drops with a clear moves the campaign into its encounter. A timed score chase offers another pace.

Both lists contain 25 requests in total, including 17 originally marked partial or missing. All 20 baseline campaign runs passed. Source inspection found a pair-only ghost, reverse rotation implemented as several forward turns, a whole-lane deletion on charge, an automatic four-row rescue, tides driven by a sine wave and a single-color bonus disconnected from the announced rule. The old variant did not provide a picture match engine, opponent well, exact-piece challenge or five-word tower. Preserve hold, drag, soft and hard placement, bonus slowdown, multiplier, ice, blasts, power, expedition and timed goal. Test the rules independently of solver completion.

### Columnas · five excavations and a rival well

The dedicated Columnas scene is selected in puzzle.ts. Kept the six lanes, eleven rows, five colors, original spoken how-to, drag, hold, keyboard and Spanish charge. The named item slows an active stack and powers periodic color clears. Session words also appear on the pieces, inside the tower and on the rescue stack. A picture line can cross colors. Dogs dig a lane, other ordinary picture effects sweep a row. The score includes exponential chains, diagonal trails, double matches, extra-long pieces, a thirty-second target and twenty-second Solo windows. Both rotation buttons now take one step. Three cycles detonate the bottom hue and lane. A third cascade earns a one-use jump over a high wall. A fourth starts rain. Ice, timed bombs, the false forecast, a rising floor, flood pressure and the two-wave rescue use the active board.

The first tower cleared after a single row effect. The revised tower protects each word until a separate cascade reaches its own jewel. Twenty full tower scenarios used 12–55 drops to uncover five words. The CPU now advances through a player's flight and resolves due moves before a new stack can launch. Each full duel test gives the rival the first move to exercise a counter. All twenty received and sent stones. The rain test initially confused a rescue with the reward. The new probe actively plays ten seconds of rain and requires the earned wild piece with no rescue. Separate checks exercise Super and restricted scoring to avoid combining incompatible windows.

The static build passed with the missing voice override. No diagnostic came from src or scripts/qa. There are 22 outstanding diagnostics elsewhere. The sixty campaign runs across three seeds cleared the expedition with full word credit and no covered inputs. The fresh real-time result was columnas FINISHED {"over":true,"progress":10,"goal":10,"lives":3} 36s. No page errors. The offline file passed named item, hold, reverse and forward cycle, blast and duel entry on desktop Chromium and both phone orientations in WebKit.

Use bun scripts/qa/check-prism-well.ts for 14 model checks. With the static server running on port 8123, node scripts/qa/check-columnas.cjs runs 24 scenarios per level and browser, 480 in total. The clock, tower and full duel use solve. Targeted scenarios seed board positions or change a piece for a controlled comparison. Screenshots, game-radio requests and decoded audio have separate evidence. None certify physical device frame rate, pronunciation, every overlapping sound or subjective enjoyment.

Remaining differences include a danger rhythm built from game audio, no new continuous music track, and weakness estimated from current-run hue and vocabulary outcomes. The board uses the current pack. Missing pictures fall back to text. A finishing cascade can settle after the timed cutoff. The prior shared game branch stays in puzzle.ts to avoid unrelated changes while the other variants remain under review.

Narrator inventory for Columnas including one reused recording and 35 new drafts

“¡Magia!” · “¡Comodín!” · “¡Lluvia de gemas!” · “¡Tres, explota!” · “¡Horizontal!” · “¡Vertical!” · “¡Diagonal!” · “¡No te fíes!” · “Bajo” · “Medio” · “Alto” · “¡Peligro!” · “Hielo, agua” · “¡A la izquierda!” · “¡A la derecha!” · “¡Piedra de oro!” · “¡Cadena de dos!” · “¡Cadena de tres!” · “¡Cadena de cuatro!” · “¡Cadena de cinco!” · “¡Solo rojo!” · “¡Ahora, el rojo!” · “¡Solo verde!” · “¡Ahora, el verde!” · “¡Solo azul!” · “¡Ahora, el azul!” · “¡Solo amarillo!” · “¡Ahora, el amarillo!” · “¡Solo morado!” · “¡Ahora, el morado!” · “¡Viene una piedra!” · “¡Vienen dos piedras!” · “¡Vienen tres piedras!” · “¡Vienen cuatro piedras!” · “¡Vienen cinco piedras!” · “¡Vienen seis piedras!”

### Aventura · historical audit before changes

This is an eight-world side-scrolling platformer with four stages per world. The main decisions are when to sprint or stop, whether to chase a high coin line, which enemy to bounce from, which cargo to take into a fight and how much safety to buy. A long jump needs room for acceleration. An airborne chain must reward staying off the ground. The player reaches a flag and then an expedition encounter. Spanish blocks, doors and creatures award supply gear independently of physical completion.

All twenty default stage attempts passed, but those ten stages cover only part of the route. Of 25 historical suggestions, 16 were previously flagged. Several of the nine core findings were incomplete too. The level picker has no playable paths, late runs can outlast the fixed ghost, and a chase and remix unlock are absent. A held direction counts as sprint forever on water. Stair speed substitutes for a slope. Most equipment lacks wardrobe choices. Crates lack actual weight choices. The shop omits keys. The eighth stomp has no dedicated route. The boss accepts any rightward shot after timed jumps. Preserve input and expedition contracts, verify the physical actions separately from Spanish results, and check all 32 stages.

### Aventura · implementation and retest

The map now offers a patrol shortcut, a longer route, a hammer path and three unlockable challenges per stage. The runner has a sprint, a timed surface run, strokes, a ridge loop, airborne scoring, four carved chests, writable personal ghost records, four interchangeable pieces of equipment, a reserve slot and a moving shop. Slams reach vaults. Matching thrown cargo opens bell shortcuts. Lift switches lead to a bonus or a damage loop. Eight attack sequences precede key throws and front-facing escapes with paid checkpoints. The last world requires six dodges. The existing expedition follows the physical finish.

Spanish stations remain optional for physical travel. Only correct contact earns Spanish progress. Walkers previously crossed the stations and forced unintended answers. They now patrol outside the station. A separate phone check caught the Run button over a challenge, which moved into the center. Other fixes cover blocked word jumps, repeat falls, duplicate coin spawns and incorrect combo credit.

Seven of 64 baseline attempts lost. The final static build passed 192/192 fixed-step attempts across all 32 stages, three word orders and two input profiles, including landscape with power. The 864 correct answers came from the solver. Level one took 48–49 simulated seconds. The fresh-page real-time bot finished 3/3 in 50 seconds without page errors. The required source filter was empty. The full compiler still reports 22 diagnostics outside src.

The separate input suite passed 256 cases without solve, setting prior world clears in memory. The physics suite uses controlled starting positions and test doubles for storage, grading and audio. It checks all three answer placements, wrong-door retry, eight manual guardian sequences, checkpoints, damage, chests, gear, vaults and rebounds. The standalone preview exercised desktop Chromium and portrait and landscape WebKit. These are browser simulations. Hardware frame rate, physical phone ergonomics, voice quality and player enjoyment remain unverified.

The leaderboard is local. The shop is a portable house menu. The tilt lift follows a path. Pursuits share three actions and two backgrounds. Power and level completion preserve the existing Spanish contract and story flow. The following 41 narrator entries are draft clips. The name and how-to are unchanged.

“¡Para!” · “¡Rápido!” · “¡Alto!” · “¡Resbala!” · “¡Llegaste!” · “¡Cincuenta!” · “¡Cien!” · “Vida extra” · “La chaqueta” · “Las botas” · “La capa” · “¡Enredaderas!” · “Corriente” · “Izquierda” · “Derecha” · “¡Roca!” · “¡Hoyo!” · “¡Árbol!” · “¡Carro!” · “Cinco monedas” · “Tres monedas” · “Siete monedas” · “Pájaro” · “Muelle” · “Monedas” · “Martillo” · “Caja” · “Nabo” · “Bala” · “Bicho” · “Campana” · “Llave” · “Pesado” · “Ligero” · “Mapa” · “Pan” · “Escudo” · “Poción” · “Atajo” · “Secreto” · “Récord”

### Comando · historical audit before changes

This side-view run-and-gun needs forward pressure, precise movement between lanes, aimed fire, close attacks, finite ammunition and routes whose risks pay different rewards. Each section should teach a movement decision before the fortress combines it with targeting. The player wins by breaking the machine and escaping, loses a life to unprotected contact or a wrong word, and keeps checkpoints after death. A rescued traveler should change the next fight. A decision to spend a grenade should matter at the next shield.

All 20 baseline stage attempts finished in 57–81 simulated seconds, without wrong answers or blocked inputs. Of the 25 historical suggestions, 16 were previously flagged. Inspection shows gaps even where a core feature was recorded. The bridge pushes the player and raft follows their feet. Neither can give way. The three apparent enemy patterns share a single sentry. The crate alternates between rescue and food without a fork. A grenade instantly spends itself on a turret or crate. Limited ammo mostly changes rate and hit radius. Negative horizontal aim is clamped. Vehicle health is a counter. The fortress is fixed and every escape succeeds after two seconds even when the wall hits. The rank omits destruction and reaction times.

Keep the existing round, item, answer and hazard boundaries. Exercise physical routes, missed escapes, rescue roles, vehicle ejection, grenade effects, bidirectional fire, scenery consequences, warning timing and grade calculations separately from the solver. Check both phone orientations for covered aim targets.

### Comando review results

The upper route frees scouts, carriers and gunners. The lower route builds a food chain and supplies explosives. Shots can ignite fuel, open a ramp or flood patrols. Armor, vehicle repairs, ejection, rear fire, launcher lock and four throwable types change how the runner survives. Breaking the leg opens a jump to the lift, then the cannon and moving heart. The ten escape patterns share controls and obstacles. A missed action costs a heart and repeats. The rank tracks rescues, destruction, accuracy, time and missed escapes.

Kept the name, howto, checkpoints and grading contract. The fortress retains protection when words remain. A hazard cannot grade a word. A wrong target still costs a life through answer. The fork is vertical within one scroll and the village shares the crossing. The English help tip changed. Narrator keys follow, including reused Normal and 41 new draft recordings.

“¡Adelante!” · “¡Ayúdame!” · “Ametralladora, veinte tiros” · “Escopeta, diez tiros” · “Lanzacohetes, seis tiros” · “Lanzallamas, doce tiros” · “Dañado” · “¡Rompe!” · “¡Granada!” · “¡Misiles!” · “¡Cerca!” · “¡Última!” · “Dos granadas” · “Tesoro” · “Rescate” · “¡Dispara!” · “Queso” · “Pastel” · “Nuevo” · “Roto” · “Bien” · “Muy bien” · “¡Excelente!” · “¡Tren!” · “¡Detrás de ti!” · “¡La pierna!” · “¡El cañón!” · “¡El corazón!” · “¡Agáchate!” · “Humo” · “Señuelo” · “Adhesiva” · “Normal” · “¡Repara!” · “Gasolina” · “Hielo” · “Dinamita” · “¡Silencio!” · “¡Puente!” · “¡Río!” · “¡Combustible!” · “¡Trepa!”

The static build ran with ALLOW_MISSING_VOICE=1. TypeScript produced no src diagnostics. Three stage sweeps passed 60 attempts and 648 Spanish credits. Level one took 72–73 simulated seconds. Two browser engines exercised seven input scenarios per level without solve, including a deliberate escape miss. All 140 passed. Another 18 controlled scene checks covered physics and consequences. The exported preview passed desktop Chromium and two phone sizes in WebKit. No physical phone, listening panel, allocation profile or sustained frame rate measurement. Clip checks cover identity and decodable signal.

Shared canvas text now strokes and fills at the same transform. Across 220 opening samples of 55 games, 744 mismatched pairs dropped to zero on the same scene set. The final build also passed with additional labels. Opening samples do not cover later dialogue.
The real-time bot finished 7/7 with three lives in 73 seconds and no page errors.

### Barriles baseline audit

The rolling hazard climb works when the player can predict a throw, commit to a ladder and risk a jump for a faster route. The current five flat floors give little route choice. Reviewed both lists of 15 and 10 requests. The 15 flagged entries understate the work. The other ten include hammer restrictions, urgent rescue calls, challenge badges, spring rhythm and a collapse that are absent or incomplete. The timer expires and CLOSE jumps add time, but the remaining time never pays out. One button moves the only ladder. Boots give speed and hammer still permits jumping and climbing. No rivet or lift weight changes the route. Rank selects one modifier instead of four stages in every level.

The initial sweep finished 19/20. Level seven desktop lost three hearts at 12/13, zero mistakes and no blocked inputs. A separate isolated replay survived. The collision code tests a leaping drum against a full-width player even above it. The solver predicts only horizontal approach and ignores the ladder spark. The alternate ladder drop uses a narrow four-pixel window that can be skipped in a frame. A spring changes height without a readable landing cue. Challenge and tool buttons can overlap. Preserve physical danger and distinguish a fair loss from a blocked route. Retest the full sequence and individual runs.

### Barriles review results

Each level now climbs four towers. Sube introduces the thrower, Quita has eight bolts, Cruza adds counterweights and a spring and Rescata combines eight bolts, conveyor drift, moving ladder approaches, lifts and a downward escape. Throw warnings precede rolling, splitting, sliding and cracking hazards. Chasers steal equipment and change floors. A hammer stops climbing and jumping, while boots bounce continuously. Timed cable transfers, built ladders, near misses, supplies, per-stage badges and a clock payout reward risk. A complete kit opens the shorter escape.

Kept the name, howto, graded word pickups, wrong-word retry, surge and expedition guardian. The grade belongs to the selected word. A hit, missed escape deadline or failed jump cannot change its SRS result. The changed English tip covers the route. The same four verbs structure all ten levels. Stage geometry, enemy patterns, pressure, world and expedition challenge vary. The permanent ladder remains so losing a portable ladder cannot strand the player. The single voice channel favors vocabulary. A rapid sequence of calls can leave a secondary warning visible only.

The isolated level-seven retry and the traced baseline sweep survived. Neither establishes what caused the earlier loss. Browser input checks exposed a different issue on the lift. Holding up on landing could start a new climb before releasing the stick. Added landing time and sideways exits. The test also had to jump cracks and check the stage transition instead of walking past it. Landscape artwork now preserves character and drum proportions. The shelter cue moved clear of the controls.

Narrator keys include nine existing clips and 33 new drafts. All 42 files passed hash and signal checks. Listening quality and physical phone performance remain open.

“¡Sube!” · “¡Quita!” · “¡Cruza!” · “¡Rescata!” · “¡Rápido!” · “¡Lento!” · “Zigzag” · “¡Fuego!” · “¡Rebota!” · “¡Pesado!” · “¡Resbala!” · “¡Ahí va!” · “¡Cuidado, bomba!” · “¡Por la escalera!” · “¡Golpea!” · “¡Salta!” · “¡Ayuda!” · “¡Rápido, por favor!” · “Queda poco tiempo” · “¡Se cae!” · “¡Corre!” · “Uno” · “Dos” · “¡Paraguas, quinientos!” · “¡Cerca!” · “¡Muy cerca!” · “¡Casi!” · “¡Doble salto!” · “La cuerda” · “La linterna” · “La llave” · “El mapa” · “Aquí” · “Allí” · “Arriba” · “Abajo” · “¡Voy arriba!” · “¡Ahora abajo!” · “¡Baja!” · “Seguro” · “Sin martillo” · “Sin morir”

Three stage sweeps passed 60 attempts including the guardians and recorded 648 correct credits. Level one took 75–79 simulated seconds. Eighty additional browser scenarios exercised controls without solve across all levels in Chromium and WebKit. Each full climb used 16 bolts, two crossings and four drops. Fifteen controlled scene checks covered tool restrictions, pressure, grade isolation, theft, inventory, deadline and rewards. A separate 500-run seeded scene simulation using fixed words and randomized placements finished 499 climbs. Level two seed 33 lost its third heart at 54 seconds. No timeout or unchanged progress interval longer than five rounded seconds. The standalone export passed movement, tools, jump, audio activity and level switching on desktop Chromium and two WebKit phone sizes. The real-time bot finished 7/7 in 75 seconds without page errors. The static build used ALLOW_MISSING_VOICE=1. TypeScript had no src diagnostics and 22 lines of diagnostics outside src. No sustained frame rate or allocation measurements.

### Bandejas baseline audit

Market play should turn on triage. A customer waiting for two ingredients competes with a fast fragile delivery and a larger ticket. The player can park a crate, reverse the flow, risk a late sale, bargain, buy time with a cold belt or sacrifice a delivery to keep a rush alive. Failure should have a readable cause. A valid delivery earns credit for the requested word, and the customer must stay reachable after an error.

Read all 25 requests across the two lists. Fourteen were flagged. The existing version repeats each customer's single item up to four times. Two sinusoidal paths never reach a belt end. There are no fragile losses, mixed recipes, category customers or parked partial crates. The customer sprite is the same for every role. Goods reset to fresh after age 1.1. Timers and belts pause during arm movement. A missed deadline resets every customer's patience. The truck is a covered ticket cleared by one tap. The sorter can grant word credits without a player choosing an item. Equipment disappears on restart. The offer has a single fixed counter and neither an audible price nor a choice of numbers. Inspector and festival share the final three one-item sales. The visual stars measure only total receipts.

Keep drag delivery, customer audio, freshness, patience, rush multipliers, bargaining, freeze, checkout, inspector and the expedition encounter. Separate reversible logistics errors from wrong graded deliveries. The first may cost time and send back accelerated cargo. The latter must still call answer(false) exactly once, cost a life and keep the requested word in play. Check sparse focus packs and non-food vocabulary before assuming particular recipes exist. All sale items must originate in round and render with item. Equipment can move goods but cannot earn credit on its own.

The 20 baseline runs finished in 47–64 simulated seconds. Level one took 57 and 57 seconds. These checks establish that the existing solver can finish the orders. They do not exercise equipment or validate a varied market.

### Bandejas • implementation and checks

Three belts feed moving crates. Switch routes, unload the truck, freeze stock, compost aging goods and save incomplete recipes on a shelf. A bad sort returns a faster parcel. A wrong delivery costs one life and keeps the ticket. Serve the exact requested quantities to earn one answer per completed order. The arm, companion and diverters can help move stock but cannot buy Spanish credit.

A service day allows up to 120 game seconds. An inspection closes normal trading. A clean inspection changes menu rotation in the next town without restricting direct practice. A festival then gives up to 60 seconds to serve returning guests, three at a time, including up to three additional orders from saved stars. Guests retain their role, costume and purchase. The recap plays distinct purchases with two pitched backing tracks derived from the narrator. The local stall saves five equipment purchases, stars, seals and a separate capped machine allowance. No shared economy or word data changes.

The shop uses the current pack. Food-specific recipes depend on its contents. Other packs get mixed crates. A reversible sorting mistake costs time, while a graded wrong choice still costs a heart. The choir uses pitch shifting. Fast alerts can overlap or displace a less urgent call. Keep the existing name and how-to.

New narrator drafts (42) — ¡Hora pico! · ¡Hora loca! · ¡Atrás! · Rápido · Lento · Al muelle · Al mercado · Lluvia · ¡Fiesta! · Chef · Abuela · Boda · Inspección · Frutas · Fruta roja · Panes · Pescados · Ensalada · Desayuno · Tortilla · Almuerzo · Quiero · Y · Tres · Cuatro · Cinco · Doce · Seis · Diez · Veinte · Treinta · Cuesta diez monedas · Cuesta veinte monedas · Cuesta treinta monedas · Dos huevos · Dos manzanas · Dos panes · ¡Llegó el pescado! · ¡Llegó el camión! · Podrido · Maduro · Fresco

Reused clips — Medio · Hielo · Uno · Dos · ¡Ayúdame! · Izquierda · Derecha · ¡Resbala! · ¡Tres estrellas! · ¡Solo rojo! · ¡Solo verde! · ¡Solo azul! · current round words.

The rebuilt static bundle passed 60 of 60 automated expedition runs across ten levels and three seeds, including wide mode. All guardians cleared with 2,160 correct answers and no wrong answers. Level one took 78–80 simulated seconds. In Chromium and WebKit, 160 of 160 isolated input scenarios passed across all ten levels without scene.solve. These cover retry, return, routes, timeout, parking, equipment, normal service and a restricted pack. Seventeen isolated model checks passed. Earlier checks found obstructed controls, simultaneous deadlines and a test waiting for an arm after closing. The final run includes the fixes. All 51 named clips matched their paths and decoded above the signal threshold. The portable preview passed desktop and two phone-sized layouts, including a real-time purchase and a scripted finale with two audible-channel sources detected. No source diagnostics. No physical phone test, listening panel, sustained frame-rate or allocation profile.
The desktop bot finished 36/36 with three hearts and no page errors.

### Tuberías • audit before changes

Reviewed 25 requests including 13 previously flagged. The fixed camera should let a player track arrivals, position under the right ledge, bump from below and risk a kick before recovery. Banking a sliding shell into other creatures, scarce shock charges and a timed coin route should make movement worthwhile between Spanish calls.

The current version ends the wave 1.55 seconds after one correct kick, freezing other movement. The last-enemy acceleration mostly requires wrong answers to remove rivals. The ally follows only the target and can earn credit automatically. The three creatures use the same turtle body. An angry crab reverses without accelerating. Flight timing is invisible. No game-specific audio calls accompany the tick, phase, pipe, fire, score, bonus or chain. The bonus accepts all eight coins in any order on one flat floor. A fifth-wave refill overwrites any earned reserve. Flood slows movement without floating shells. The dark overlay sits behind all actors. Ice changes a movement coefficient without showing which floor froze. The first enemy enters with zero warning. A POW press can spend charges before any enemy arrives.

Preserve the named-target kick and wrong-creature life cost. Separate ordinary unmarked opponents from marked answer choices so physical play can continue between words. Clearing an unmarked creature should never grade vocabulary. Keep rescue, skill shots, charge management and bonus numbers independent of answer credit. Test failsafe recovery of the named creature, including after pipe travel, missed jumps and accidental secondary hits.

All 20 baseline solver runs finished in 32–66 simulated seconds. The solver bypasses no phase but does not exercise companion rescue, equipment choices or voice timing.

### Tuberías • implementation and checks

The player kicks the spoken target, then clears remaining physical opponents. Only the marked target can advance vocabulary. A wrong marked kick takes one heart and returns the creature. A correct first kick earns protection. Secondary impacts, ally actions, ordinary enemies, coin pickups and rescues never grade an answer. The physical wave must finish before the next round or the expedition encounter can begin.

Added five animated creature types, rising valves, recovery speech, a late-kick bonus, riding and banking shells, three shock intensities, a stored charge reserve, milestone recharges and a collectible strength star. Jump with an ally on your shoulders to throw them. Reach a trapped ally on the indicated floor. Hold up to juggle the last opponent under the ledge. Flooding, darkness, low gravity, slippery surfaces, wind, bouncing fire and reverse traffic change movement. The bonus course after every fifth nonfinal wave lights eight numbered coins in sequence on phasing platforms.

Kept the original name, how-to, joystick, jump button, super and expedition. The owner’s life penalty for a wrong marked creature takes precedence over the older suggestion to allow free misses. Darkness keeps word cards readable. Spike enemies are always physical hazards. The ally is local AI. Six phase titles repeat on longer courses. Recovery calls focus on the target or final enemy. Voice playback can still prioritize an imminent warning over a less urgent call.

New narrator drafts (38) — Siete · Ocho · Nueve · ¡Se levanta! · ¡Enojado! · Mareado · Dormido · ¡Se ríe! · ¡Viene la tortuga! · ¡Viene el cangrejo! · ¡Viene la mosca! · ¡Cuidado con las púas! · ¡Viene el fantasma! · ¡Viento! · ¡Cadena! · Fuerte · Suave · ¡Terremoto! · Fuerza · ¡El último, rápido! · ¡Diez mil! · ¡Todo junto! · ¡Tú! · ¡Yo! · ¡Ayúdame, estoy arriba! · ¡Ayúdame, estoy abajo! · ¡Sin gravedad! · ¡Oscuro! · ¡Agua! · ¡Muy bien! · Fase uno, las tortugas · Fase dos, los cangrejos · Fase tres, las moscas · Fase cuatro, las púas · Fase cinco, los fantasmas · Fase seis, la tormenta · ¡Quedan cinco segundos! · ¡Recoge las monedas!

Reused — Uno · Dos · Tres · Cuatro · Cinco · Seis · Diez · Normal · ¡Fuego! · ¡Hielo! · ¡Resbala! · Bien · ¡Excelente! · ¡Al revés! · ¡Salta! · current round words.

Seven of the first 20 runs lost. Reverse arrivals now rise out of the lower valve before contact. Spiked shells now shatter at the flooded waterline. A phone screenshot revealed a warning over a live word. A layout check now covers 71 positions with three coincident cards and with a new valve warning. A recovery check caught a dropped second count. A complete route proved faster than the number recordings, so each coin now activates on its cue.

The final static build passed 60 of 60 expedition runs across three seeds including wide layouts. The runs cleared all guardians with 576 correct answers and zero wrong answers. Level one took 84–85 simulated seconds. Chromium and WebKit passed 80 joystick, ally, weather, cleanup and retry scenarios without solve. Twenty isolated checks include ten full simulated campaigns plus 100 campaigns with shuffled answer placements and movement through every coin route. All 53 named narrator files matched their expected paths and decoded above the signal threshold. The portable preview passed real-time desktop and two phone-sized checks for launch, shock, audio output, level selection and retry. No source diagnostics. Unrelated TypeScript diagnostics remain outside src. No physical phone, human listening test, sustained frame-rate or allocation profile.
The desktop bot finished 6/6 with no page errors.

### Carrera • audit before changes

Reviewed both lists and all 25 requests. Eleven were flagged. In an overhead arcade road race the driver should look ahead, read a bend, find a gap, choose when to draft or spend a boost and compete for position. A checkpoint should be a physical part of the route. Voiced warnings should change the racing line before a collision. Reaching the finish needs both good driving and correct pickups.

The existing rival is a scalar time offset on a progress line. Three models are freely selectable during sector one. The lateral ghost is kept in memory by goal, so levels sharing a goal can share the wrong trace. Only one traffic row is active, with an optional second block. No bus stops, oncoming traffic or rival interception. A right-lane jump grants airtime or a time penalty without testing a real gap or rolling back to a checkpoint. Forks award time without a distinct route. The patrol is a single proximity check. Pickup grading also drives refueling, repairs and time bonuses. Several items marked core deserve another pass, especially distinct roadside pickups, weather, sustained steering damage, vehicle unlocks and garage pricing. No dedicated traffic, turn, split or position calls.

Keep direct drag and keyboard steering, bends, boost, guard, close passes, road spray, oil, clock, flood pressure, repair, ghost and photo finish. Grade only actual marked pickups. Traffic, gaps, faults and timeouts must never mark a word wrong. A checkpoint return must not re-credit previous words. Leave ruleta isolated.

The baseline solver completed all 20 runs in 45–65 simulated seconds. The baseline does not establish whether real rivals, garage purchases, physical bridge landings or traffic speech exist.

### Carrera results

Race two drafting and blocking rivals. Dodge oncoming vehicles, follow bend calls, choose a fork, stop for repairs, manage fuel and wheel damage, outrun the flood and land the last jump. Eight rotating road events lead to the final chase. Take first place with full Spanish credit to meet the expedition guardian. A wrong pickup costs a life and repeats the target. Missing the last jump returns the car to the approach with earned credit intact.

The four vehicles unlock at zero through three race wins. The three parts cost 10, 20 and 30 local credits. Race rewards post before the guardian. Best ghosts stay local per course and goal. Kept direct steering and the original game name and instructions. Split calls use rounded times or ghost comparisons. Urgent calls can interrupt radio chatter. A double tick signals the horn. No changes to the other arcade game.

Fourteen early losses prompted changes to passing lanes and the final crossing. Adjusted the starting clock for long courses, reserved the five countdown calls and moved the balance below the garage options to clear the opening banner.

All 60 solver runs beat the guardians across ten levels, three seeds and two input profiles with 720 correct credits and zero wrong. Level one took 76 simulated seconds. All 100 Chromium and WebKit input cases passed including retry, bridge recovery and full races. All 21 isolated checks passed including 400 vehicle and equipment trials. The exported preview passed desktop Chromium and portrait and landscape WebKit probes including the first target audio fingerprint. The static build used ALLOW_MISSING_VOICE=1. No src/ diagnostics. Separate qa-tmp diagnostics remain. Physical phone feel, listening quality and sustained frame and allocation performance remain unverified.

New draft narrator clips (48) — ¡No pasarás! · ¡Freno! · ¡Rueda! · ¡Taller! · Agua · ¡Puente roto! · Izquierda, atajo. Derecha, seguro. · ¡Tráfico en contra! · ¡Autobús! · Camión · Moto · Carro de carreras · Coche · Ágil · Curva suave a la izquierda · Curva suave a la derecha · Curva fuerte a la izquierda · Curva fuerte a la derecha · Viento · ¡Turbo! · Segundo · Tercero · ¡Meta! · ¡Foto! · Niebla · Noche · Arena · Aceite · ¡Cuidado con el sol! · ¡Inundación! · ¡Cinco segundos! · ¡Ocho segundos! · ¡Diez segundos! · ¡Vas ganando! · ¡Vas perdiendo! · Motor · Llantas · Depósito · Tramo, tres segundos · Tramo, cuatro segundos · Tramo, cinco segundos · Tramo, seis segundos · Tramo, siete segundos · Tramo, ocho segundos · Tramo, nueve segundos · Tramo, diez segundos · ¡Se acabó el tiempo! · ¡Sin gasolina!

Reused narrator clips (28) — ¡Alto! · ¡Cuidado! · Izquierda · Derecha · ¡Adelante! · Gasolina · Seguro · Atajo · ¡Salta! · Rápido · Fuerte · ¡Primero! · ¡Casi! · ¡Hielo! · Lluvia · Uno · Dos · Tres · Cuatro · Cinco · Seis · Siete · Ocho · Nueve · Diez · Cuesta diez monedas · Cuesta veinte monedas · Cuesta treinta monedas

The desktop bot finished 8/8 with no page errors.

### Bloques audit before replacement

All 20 baseline solver runs passed (52–75 simulated seconds). The solver taps an answer port, then places pieces independently. A port can earn credit without moving a block. The ordinary physical exit checks drop count and one clear, and optional modes use their own goals. Neither requires all targets before requesting the guardian. A stored shape has no permanent vocabulary. A family bonus requires five cells and only grants points and a coin. An ordinary near-floor rotation gets spin credit. An extra cell can duplicate an existing offset.

Preserve the seven-shape bag, five previews, ghost landing, independent pockets, drag and button controls, hard drops, row compression, combos, fading stack, Dig, Sprint, Marathon, surge and expedition guardian. The fun comes from recovering holes under pressure, planning a chain and choosing whether to spend the right shape now or bank it. Grading should occur when the core of a delivery actually locks over a named receiver. Alternate with free construction so awkward placements can be repaired. Keep prior rows and repeat missed deliveries. Require both physical and language objectives.

Test picture sockets, a responding rival, family locks and effects, recovery, giant shapes, coin rain, timed swaps, true slot rotations and the long drill, balloon rescue, ignition, terrain, armor and ice, alternate rules and level ten slide time separately. A passing automatic placement run cannot prove these.


### Bloques results

The glowing core delivers when it lands above the named receiver. An incorrect landing costs a heart and brings the same word back. Unattended gravity gives no credit and repeats the target. Alternate free builds, a slow fall on delivery, a three-delivery compactor and a fifth-drop sweep let players fix holes. The guardian requires both the mode objective and full credit. Retained names, instructions, controls, Super and sibling registration order. Replaced the old shared puzzle implementation after confirming its three siblings already had separate scene factories.

Ten layouts include masonry, flowing tiles, a buried prize, ice, fading blocks, mirror controls and instant gravity. The queue now preserves shape and word, including through timed pocket exchanges. Mechanics include exact sockets, family bonuses, shape-specific spins, a mastery multiplier, adjacent burns, ten-clear balloon rescue and collectible coins. Drop challenges alternate between five hard impacts and five finesse placements for a shield. They are bonus missions so a player with one input style can still finish. Apolión uses a five-step construction meter and incoming rows. Exact picture counters send back two units. Combo audio uses stepped effects. Calls use the existing narrator and can be preempted by new target speech. The longest available round word accompanies the giant. Sprint measures active falling time.

Earlier runs exposed losses from crowded wells, unattended target changes, a blocked instant-gravity retry, an opening piece buried by selecting Dig, a missed Marathon bank tap between drops and a late guardian loss after a long duel. Fixed them with physical recovery, repeat handling, a short ledge climb and retry grace, reseating the opening shape on new terrain, bank input during clears and counterattacks earned from deliveries.

Across three seeds and two input profiles all 60 stage runs beat the guardian with 840 correct credits and no wrong words. Level one took 39–40 simulated seconds. Chromium and WebKit passed 160 canvas input checks spanning all ten levels, wrong retries, drag, hold, idle and four optional modes. Nineteen isolated checks passed. A separate 200 standard and 160 optional runs using mock grading finished with both objectives and no wrongs. The exported preview passed Chromium desktop and both phone orientations in WebKit with first-word playback fingerprinted. The static build used ALLOW_MISSING_VOICE=1. No src/ diagnostics, 22 lines of separate qa-tmp diagnostics. Physical phone play, listening quality, sustained frame rate and allocations remain unverified.

New draft narrator clips — Una · Cuarenta · ¡Cuatro filas! · ¡Otra vez! · ¡En llamas! · ¡Giro! · ¡Voltea! · ¡Vuelta completa! · ¡Maestro! · ¡Perfecto! · ¡Cambia! · La mochila · Al revés · ¡Golpe! · El tesoro está abajo · Excava · Carrera · Maratón · ¡Contraataque! · ¡Monedas!

Reused clips — Dos · Tres · Cuatro · Cinco · Seis · Siete · Ocho · Nueve · Diez · Uno · Veinte · Treinta · ¡Gira! · ¡Cuidado! · Suave · Izquierda · Derecha · Abajo · Escudo · ¡Hielo! · ¡Gigante! · ¡Rescate!

Columnas, Píldoras and Gemas passed all 60 sibling regression runs.
The desktop bot finished 10/10 with no page errors.

### Túnel audit before changes

The original tube shooter rewards reading perspective, intercepting split enemies before they crowd the rim, saving the emergency clear, cutting a safe dive route and risking a harder well. Keep the five geometries, growing waves, depth markers, automatic fire, shield combos, cargo and separate guardian. All 20 baseline solver attempts passed in 49–65 simulated seconds.

The baseline lets the final enemy start a dive with incomplete Spanish credit. An expired vent can discard the word. Any sustained steering can spend the clear and both a vent and the unrelated flare recharge it. Cargo has a single unopposed picture and friendly hits can come from an adjacent automatic shot. Rim collisions have no reaction window. A full lap is impossible on the open V. Its outside spread projectiles duplicate the edge lane. The number gate changes geometry without another language task. The dive timer ends visually before collision detection ends.

Check each enemy, the delayed lane attack, cargo recognition and protection, holding fire separately from steering, wrong and unattended retries, adjacent coverage at both rails, pursuit and point-blank defense, the dive clock and the optional harder-well route.

### Túnel results

Steer independently of the charge control. Hold the lower control or down arrow for 0.85 simulation seconds to spend the clear. A centered shot into named fuel restores it. The separate flare grants triple fire and a shield. Keep the existing longer 14-second spread, with three distinct lanes even on the open V. Shooting friendly hearts costs points and releases a Pulsar. Side shots cannot clip the cargo. Once required deliveries are complete, optional fuel repeats a previously earned word without additional credit.

Each enemy has a distinct silhouette and attack. Lightning and spikes flash their Spanish warnings 1.55 simulation seconds ahead. The rim chase has a grace period, direction changes and a point-blank defense. Escape with a full lap or an end-to-end run on the V. Kept five geometries with different campaign scenery, colors and wave pressure. The gate after a clean run skips ahead two wells inside the current run and adds two graded deliveries. It leaves campaign saves and the selected expedition guardian unchanged. The dive waits for both objectives and uses the actual collision clock.

Earlier probes caught a skipped chase reversal during the audio cooldown and an obscured starting ship. Adjusted the rail height, direction cue retry and collision ordering. The spread test observes surviving shots over several frames because a shot can hit a target before a single snapshot.

All 60 guardian runs finished with 312 correct credits, no wrong words and no blocked input. Level one took 58–59 simulated seconds. All 100 touch scenarios passed across Chromium and WebKit, as did 13 isolated checks including every eligible warp. The exported file played the first word and both tested well names in desktop Chromium and portrait and landscape WebKit. Static build passed with ALLOW_MISSING_VOICE=1 and no src/ type diagnostics. Independent physical phone feel, human pronunciation review and sustained frame and allocation profiling remain open.

No new wording. Restored nine missing narrator recordings for El círculo, La uve, El cuadrado, El triángulo, El lazo, ¡Izquierda!, ¡Derecha!, ¡Púas! and ¡Rayo! Reused Tres, Cuatro, Cinco, Seis, Siete, Ocho, Nueve and Diez. The desktop bot finished 3/3 in 57 seconds without page errors.

### Meteoros audit before changes

All 20 baseline stage runs reached their guardian and won. Aiming at one of two stationary pictures for 0.68 seconds earned credit even if no shot touched a mineral. The last rock could also end the field before its word objective. The instrument labels and continuous drift existed. Repeated stick steering and lost pointer releases need checks. Family rewards tracked the last fragment's edge crossing but forgot an earlier sibling. The small saucer fired only once per raid, while correct picture selection gave a jammer regardless of impact. The beacon pushed from the fixed picture and split the real rock normally. The tow check used a rectangle, attached cargo could receive the wrong tag when the call changed, and a random exit happened only after the first radio call.

Preserve three fields, inertia, wrap-around ballistics, projectile lead, rescue jumps and the campaign guardian. Make the radio designate ore inside moving rocks. Aim and fire while maneuvering, with actual impact, accurate interception through seams and controlled wrong-shot consequences. Test interference, beacons, pursuit fire, cable cuts, shipwrecks, seam shots, lost input and the two independent win requirements.

### Meteoros results

- Keep inertia, the three-wave objective and the level guardian. Hold rotation or thrust to maneuver. Tapping ore tracks it, and a projectile has to connect to grade it. Open space, a cable cut, a warp or a wreck never gives language credit. A wrong hit costs one life and repeats the order.
- Spanish flight instruments sit below the field so the guide can stay visible. Named hits give two jumps, shields and six seconds of interference. Later beacons repel nearby stone and resist follow-up fire briefly. Splits retain their picture. Only a complete family destroyed before an edge crossing pays the extra jump.
- Large patrols tow salvage behind a cuttable cable. Small patrols lead the ship with bursts. Mismatched salvage costs a life. Only a still-current call is graded. Blind jumps carry risk. Crossing the seam offers a shooting bonus without forcing a scripted lane.
- No new fixed spoken lines. Reuse vocabulary from the active round. Fixed-step input checks cover all ten levels in Chromium and WebKit, including single-life retry and no passive credit. All 100 input scenarios and 60 seeded stage runs passed with 312 correct answers in the stage runs. The isolated physics suite checks rare collisions and 100 additional seeded flights. Real-time preview checks matched the first spoken target to its audio bytes, hit it, opened level ten and restarted at three viewport sizes.
- The static build passed with missing voice allowed. The type check had no source diagnostics. Unrelated scratch checks under qa-tmp still report diagnostics. Physical phone handling, sustained frame rate and human listening quality are open.

### Pirámide audit before changes

The isometric hop game depends on committing to a diagonal route, watching the chase ball hatch, baiting pursuit off a side disc and protecting a route through reversible stones. The starting build passed 18/20 solver runs. Desktop level 9 and touch level 10 lost all lives before the boss despite six correct answers. The pilot could spend the entire Spanish supply early. Conversely, the last gold tile could advance without any rune. A hunter could skip a move, the side threat used the same bounce as a ball, both twins paid out regardless of priority, and the ride erased unrelated hazards. Disc credit had no visible breakdown. Keep the original diagonal jump, risk of falling, gold objective, guardian and Spanish clips. Test physical completion independently of the language gate.

### Pirámide results

- Both tasks now matter on every peak. A cumulative rune requirement spreads the spoken targets across the climb. An all-gold peak locks its tiles while the remaining runes are collected. Green must precede gold on advanced boards. A freeze gives a shield and a short grace period as the ice breaks.
- The hatchling follows one hop per player move. The projected landing, spoken direction and marked tile warn of pursuit. Escape on the announced side for armor, or lure a nearby serpent over the edge for six coins. Other threats remain. The end tally speaks the remaining disc count and shows the bonus for unused discs and clean play.
- The named twin freezes its partner. A wrong first capture costs a life and respawns the pair without grading the rune. Side climbers move in opposite directions under Spanish signs. The spoken star ball grants a shield and coins. Touch tests include tapping the lower half of a raised rune.
- No new spoken lines. Kept existing Spanish and guardian encounters. The four flagged items and four related requests were reviewed together. Both previous loss cases passed on rerun. All 60 stage checks completed with 312 correct interactions. All 100 Chromium and WebKit input scenarios passed. Isolated checks covered both completion requirements, disc payouts, chase behavior, twins, side hazards, stars and 100 variable-cadence attempts. The exported preview passed three real-time input and audio checks including the first target and the level ten color order.
- Static build passed with missing voice allowed. No src diagnostics. Scratch checks under qa-tmp still report diagnostics. Physical-device usability, sustained frame rate and subjective difficulty remain open.

### Escalada audit before changes

The vertical climb depends on steering an automatic jump, reading where a moving ledge will be on descent, wrapping through a side and recovering from missed landings. All 20 baseline solver runs reached their goals. Human routes still have gaps. The summit checked only physical altitude. A missed split could leave an old tool behind, and a wrong tool cleared the call while the climber could keep ascending. The feather and rocket had almost identical impulses and both said Cohete. A spring could skip an altitude call. The signs sat far from narrow edge input strips and the vortex lacked a visible pull boundary. Preserve the camp respawns, falling physics, upward pulse, hazardous surfaces, bats, tools, level scaling and guardian.

### Escalada results

- The next split follows earned progress. Crossing the approach height issues the tool call even after a boosted skip. A wrong landing costs one life and sends a gust. The same target stays live until the player steers onto it. A retry net catches late turns across the gap without giving altitude or language credit.
- Kept the 45 ledges, camps, upward pulse, spring and trampoline jumps and guardian. Added edge strips with exit feedback, a lift-producing propeller hat, a stronger rocket pack, visible bat wings and a marked gravity radius. Vortex pull moves the steering point between inputs. Every hundred meters increases ledge speed without a discontinuity. Three altitude bands have distinct scenery.
- Two added fixed cue entries reuse existing narrator recordings, “sombrero” and “trescientos”. Other cues use existing lines. Names and how-to recordings are unchanged. Both browsers decoded 930 fixed clips. Runtime checks on desktop, portrait and landscape verified the first tool and left-wrap voice against the preview audio bytes.
- A late retry initially fell between the ledges. The net fixes the gap. At higher speeds the original ledge can take a second bounce before a late turn crosses. Tests now check that exact rebound for no repeated damage, no free boost and the same word before requiring the actual correct landing. All 100 input checks passed. The 60 stage runs earned 312 correct answers and cleared the guardian. Isolated checks include 100 variable-cadence climbs, unassisted pull, armor, stomp, blast, gravity, speed tiers and the net.
- Build passed with missing voice allowed. No src diagnostics. The existing qa-tmp diagnostics, physical phone handling, sustained frame rate and listening quality remain open.

### Vuelo audit before changes

All 20 baseline runs passed. The continuous side flight depends on timing lift against gravity, judging a gap before committing, reading wind and recovering with shields. The sign was drawn under its pipe. A ten-unit oscillation barely changed the route. The beat clock ran independently of pipe spacing, counted from an arbitrary beat and used a tick. The same sun remained at night. A brush had no fracture animation. The trailing bird sampled a fixed distance and used a growing array. A center miss dropped the word, the last flag could advance without enough feathers and repeated attempts could farm the same center bonus. Preserve single-tap flight, gravity, 36 gates, altitude rewards, twelve-gate checkpoints, the guardian and existing recordings. Exercise collision, word loss, retry and checkpoint credit separately.

### Vuelo results

- Preserved one-tap flight, the three stretches of twelve gates, wind, shields, checkpoints, the guardian and all existing recorded lines. Feather approaches leave space to reach either side. The pickup needs a physical crossing. A center miss returns the same word without a grade. A wrong pickup costs a life. An incomplete stretch loops with collected words intact and no extra life loss.
- Raised the visibility of the moving aperture and drew its sign over the pipe. The drum and middle gates share a two-beat spacing. A tap in the timing window widens the next opening without collapsing an active bonus. The first four beats count aloud. Cracks, breaking edges and moonlit rims distinguish hazards. Ten-gate transitions have a visible banner. Medal bests are per running app session.
- A fixed-size flight history drives the companion one gate behind the bird. Its counter excludes the pickup gate. The previous “×6” label is corrected and tested through departure. A gold ring pays once per run even after checkpoint retries.
- Early stage runs exposed feather approach losses. The initial exported preview test stalled using synthetic gestures. The replacement uses actual browser mouse clicks and touchscreen taps. Test artifacts preserve the early failures. The physical tests include 500 seeded attempts with variable flap cadence. All finished, including recovery from four wrong picks and nine total life losses. Physical phone comfort and sustained frame rate remain open.
- Final checks passed across 60 stage runs with 312 correct interactions and 100 input scenarios. The three exported-preview layouts verified the first ring and target recordings, a real pickup, a level-ten crash and restart. No new lines were recorded. The static build passed with missing voice allowed. No src diagnostics. Existing qa-tmp diagnostics remain.

### Laberinto audit before changes

The three-floor maze needs route planning, predictable stealth, readable Spanish clues and an escape that changes with the floor. All 20 baseline solver runs passed, but the 30 floors used only six wall layouts, each appearing five times. The “pursuer” only mixed 13% of player position into a patrol, and the watcher periodically teleported into a patrol. The gold chest uncovered the entire map. There was no key inventory or choice of gate order. Wind audio arrived after the dark interval. Walls blocked the direct hammer approach from below at 20 of 60 cracks. Flood art and health checks disagreed on the waterline, and the exit duel showed a timer without an actual lunging guardian. Preserve directional taps and holds, shields, spoken chest choices, camps, shortcuts, Spanish sound warnings and the campaign boss.

### Laberinto results

Kept three floors, four hold buttons, vocabulary chests and the campaign boss. All 30 layouts now differ. The patrol walks a fixed route, the pursuer tracks your column and the stationary watcher previews its beam. On later floors a spare key lets you choose the first gate and changes the second route. Crossing seals the gate and saves a checkpoint. A spare cannot skip a word. Chests reveal one map half each. Gold adds protection and coins. Wind changes light at the warning, both hammer lanes are accessible and the flood uses one visual and physical waterline. The guardian marks a tile and lunges while you move to three previously learned words without duplicate grades. Restored existing recordings for “La llave roja” and “La llave azul”. No new spoken wording.

Initial tests found long-route stalls and losses. Added intermediate gate destinations, longer key protection and safe idle respawns. Final results include 60/60 full runs across ten levels with 312 graded words, 100 browser input scenarios, 100 mixed simulated runs and isolated guard, route, flood, recovery and guardian checks. The fresh bot reached 3/3 in 44 seconds without page errors. First-chest audio matched the target in desktop Chromium and both mobile WebKit orientations. All 932 fixed recordings decoded in both browsers. Physical phone handling, narration quality and sustained frame rate remain unverified.

### Buscaminas audit before changes

This deduction game should reward identifying safe openings from numbered cells, marking dangerous ground, opening a whole perimeter with a chord and deciding when to take a radio shortcut. All 20 baseline bot runs passed. The generator already tested deductions, but it could loop indefinitely and dropped the requested mine count on 427 of 7,560 sample boards. Pre-opening flags could block the required daily start. The daily board always displayed LUNA even on its random fallback. Smoke obscured numbers but could be used as a beacon decoy. Digging unmarked treasure reset the board like a bomb. A flagged beacon vanished, flood fill could cancel a call and only level one uncovered neighboring numbers. The same 150-second clock on every board made 18-second beacon bonuses hard to notice. Preserve reversible flags, the first safe opening, chords, four boards and Spanish credit.

### Buscaminas results

Kept four fields and deduction from the visible numbers. A bounded generator now preserves the requested mine count. The last field uses the initial of a word selected through the current vocabulary pool for the UTC day. Accented initials use the base letter shape. Necessary starting clues keep the shape solvable. Gold tiles spell the word during the reveal and the full translation appears below. Protected beacons survive chords, flags and opening cascades. Correct signals add 18 seconds and expose nearby clues. An incorrect signal costs one life and stays available. A later correct play may restore a heart through the existing expedition reward. Smoke obscures adjacent clues. Flagging then digging earns treasure. An unmarked dig costs time. A physical bomb resets only the field. Sped up the clock on higher levels, moved the first row below the banner and kept the time to flag independent of slow-motion effects.

New fixed calls are “veintiuno”, “veintidós”, “veintitrés”, “veinticuatro” and “veinticinco”. Two needed new recordings. Existing clips cover five through twenty. The daily reveal reuses a vocabulary word. Checked 937 fixed recordings in Chromium and WebKit. Listening quality and physical phone feel remain open.

An independent deduction test cleared 7,560 generated boards and 26 daily masks. The isolated suite also checked 100 complete runs. All 60 campaign runs completed with 312 graded answers. An initial pointer-only run exposed a hold that could turn into a dig under slow motion. After the fix, 120 browser scenarios passed including 20 complete four-field routes without solve. Desktop and both WebKit phone orientations played the exact first beacon clip. The fresh bot reached 3/3 in 81 seconds without page errors.

### Adivina audit before changes

Letter deduction should advance a runner toward a locked gate, turn confirmed letters into tools and let the player manage a shrinking lead over a rival. All 20 baseline stage runs passed. The wolf was a static icon placed at the guesses-used fraction. A door paid cash as soon as a button was pressed, even without reaching it. Beginner mode could select a word with no picture, the small clue shared space with coach messages, and a daily win replaced the chest with a temporary symbol. The three-word ladder could end before reaching seven letters. A lost floor could deal a different word. Preserve duplicate-letter grading, Ñ, typed and touch controls, answer privacy, hints and the campaign boss.

### Adivina results

The wolf moves a tile per spent turn including a trap penalty. Solve early for a lead bonus. Tap an earned letter door or use the key button. Payment happens on arrival, once per position. Beginner levels prefer pictured words. With too few pictures the English clue remains available. The tower seeks four through seven letters, using the closest available length. Short runs skip a rung. Higher floors cut the budget from six to five to four. Losing drops a floor and the same word returns. The daily chest stores the best medal per UTC day on this device with seven recent slots. Blocked storage retains the current result only. Retained the on-screen Spanish keyboard, duplicate handling, shield and spoken trap warning. No new spoken lines.

All 60 level runs finished with 312 graded words. The separate 100 browser scenarios cover accented typing, position keys, lost races and retry, traps and daily wins. They use known targets to test controls. Five isolated cases include medal persistence and a lower-tier replay. The bot reached 3/3 in 45 seconds with no page errors. First-word pronunciation playback matched the requested clip in desktop Chromium and both mobile WebKit orientations. Real device feel and subjective difficulty remain open.

### Cápsulas audit before changes

The canyon shooter needs two real handling choices, pressure from terrain emplacements and target-specific weapons while the player steers. All 20 baseline campaign runs completed, but every active slow window automatically reduced speed on a correct word, with no separately labeled cargo to fly into or skip. The ring shooter used an ordinary ship sprite. Its word disappeared during deliveries and “FIRE” gave away the choice between deliveries. Wall shots teleported onto both walls without acquiring a target. They had no independent installations or lock. The option tag appeared only as a gold tracer. Preserve uninterrupted flight, wide thumb controls, the six-slot meter, cargo retries, recovery, cannon tiers, gates and campaign bosses.

### Cápsulas results

At two or three speed tiers, a correct delivery can now release an optional Lento brake. Flying past it retains full speed. Matched stone mouths take damage and armored mouths prime a ring counterattack. Steer the automatic guns away to avoid triggering it. Misil acquires only a matching floor or ceiling installation. Crawlers follow the rock and drop a stale lock if the radio changes. Tagged option volleys show the collected word. Kept all six meter slots, recovery, the full steering range, automatic fire, cannon tiers and the regenerating core gate. No new spoken lines.

A steep bend could put a decoy directly in the pilot's path when it chased a trailing courier. Five of 50 high-speed sequences reproduced it. The pilot now waits for clearance and steers relative to the decoy. All 50 passed after correction. Nine isolated checks include both walls at every level, armor, ring counters, option recovery and both gate states. The final 60 campaign runs reached 492/492 correct answers. The 100 input scenarios cover the joystick, both emplacement types, equipment, right and wrong pickups. First-cargo audio matched on desktop and both phone orientations. Fresh bot 5/5 in 84 seconds with no page errors. Physical thumb feel, sustained frame rate and subjective difficulty remain open.

### Defensor audit before changes

Fly a wrapping valley, protect travelers, shoot abductors and catch falling passengers before docking at a spoken shelter. Losing a traveler already created a four-hit rogue, but it inherited the most recent word at the top even if another call replaced that traveler's original route. Ramming bypassed its hit points. A wrong delivery still counted as a rescue and paid coins. Correct deliveries credited a pulse instantly, without an arming pickup. The terrain clamped the ship along the mountain silhouette automatically. Preserve rescue radar, catches, enemy pods, the baiter timer, jump steering, the two separate upgrade controls and text-only shelter navigation from wave three.

### Defensor results

A lost rider carries the original shelter word into a four-hit pursuit. Ramming no longer removes that hunter. Fly up to clear the ridges and use text-only shelter signs and radar from wave three. A wrong stop now costs a heart once on approach, including after quota. It keeps the rider and word aboard without awarding coins or a rescue. A correct landing resets the jump and drops a timed Pulso pickup. The banner now explicitly says to collect it. The separate expedition sweep still works. Reused the existing Pulso recording. No new spoken lines.

Seven isolated checks include 100 mixed flights, a catch, recovery of the same order, a distinct post-quota penalty, timed pulse collection, mountain stalls and a mutant resisting collision. Three campaign sets finished all ten levels on both platforms with 312 correct answers. The 100 pointer scenarios covered steering, lift, abduction, delivery and retry. Desktop and two phone layouts started the expected first shelter audio and restarted level ten. Fresh bot 3/3 in 82 seconds with no page errors. Actual phone controls, pronunciation and sustained frame rate still need human review.

### Rayo audit before changes

Steer an auto-firing aircraft through a scrolling town. Chase rotating red spread and blue beam supplies, line up ground batteries, time a bomb against incoming fire and take down the moving fortress side cores in the radio's order. A turret's word and a drifting medal's picture could change under it when the next call arrived. A battery could be destroyed before any order. The warning did not guarantee a barrage and a hull loss could eject an invisible recovery pickup above the playfield. Destroying the fortress with incomplete cargo skipped the remaining orders. Keep the moving guns, the hidden fairy, the color choice, parries, medal streaks and ordered cores.

### Rayo results

Gun emplacements lock their words, flash when armored and resist both direct fire and bomb damage while mismatched. Medals preserve the destroyed turret's picture. ¡Bombas! now warns of two staggered curtains and a drifting Bomba. The recovery icon stays visible after a high death and tracks the active call, including the second fortress core. Passing up cargo repeats the call without penalty. The fortress waits until all orders are in. Preserved parries, turret rotation, the hidden fairy, red spread, blue beam and the center core lock. No new spoken lines.

The initial missed-crate probe incorrectly expected a second round. The scene replays the original, so the corrected check waits for disappearance, reappearance and a repeat cue. All 100 touch scenarios passed. Seven isolated checks include 100 flights checking both sides of the fortress in order. The 60 campaign runs finished with 312 correct answers and no wrong cargo. Desktop and two phone layouts played the expected first clip and restarted level ten. Fresh bot 3/3 in 54 seconds with no page errors. No physical phone or sustained performance measurement.

### Nieve audit before changes

Climb four icy shelves, throw snow, kick frozen enemies into chains and collect spoken cargo. Full freezes already slow, crack and expire. A rider crossed the center for automatic coins with no alcove, often without time to mount. The boss teleported on wind and could fire instead of summoning when crowded. Any frozen enemy blocked a shot equally while the named penguin was only an icon. Clearing the room could discard outstanding orders. Keep the five rooms, three boss burials, falling rolls, color powers, angry thaws and controls.

### Nieve results

Press Jump just after kicking to ride a snowball. Crossing La puerta opens a nine-second bottom-floor alcove. Only reaching the treasure pays five coins. The penguin now has a wider barrier and earns a shield immediately. Viento sends the boss on a visible jumping attack, Granizo spreads ice and Tormenta calls minions or rallies them at capacity. Retained the three progressively shorter burials, rolling chains, edge drops, angry thaw, potion colors and ordinary frozen cover. Crates have an arming delay and an unfinished order survives the last enemy. No new spoken lines.

An early boss rendering error and incidental wrong pickups are retained in the test evidence. Kept movement in update and aligned the pilot before its approach jump. After correction, 60 campaign runs finished with 312 correct answers. Seven isolated checks include 100 mixed routes, a three-hit potion chain, all three weather warnings, named cover and a paid ride on every level. The 100 pointer cases covered jumping, throwing, moving each way and collecting supplies. First supply audio and jumping passed on desktop and in both phone orientations using the visible landscape Jump button. Fresh bot 3/3 in 83 seconds without page errors. Physical controls and sustained frame rate still need device review.

### Honda audit before changes

Pull back the sling, lead the wind, pick a Spanish verb and bring down all three crystal towers with a limited stock. The single arriba bonus awarded the full trajectory well outside the printed word. Material names were painted on pieces but never announced. Two of the three stars could pay on contact without breaking a block or successfully using a verb. A wrong tower discarded the order and still dealt damage. Chain debris could remove the target without a delivery. Keep the shot refund, rotating lock, wind forecast, split, dive and stock penalty.

### Honda results

The opening call now pairs with a material priority. The first matching material pays a bonus. Break it for a star, destroy a piece with the featured verb for another and land a clean crystal hit for the precision star. Fire spreads farther through wood. The new arriba, abajo and lejos flight banners each unlock eight seconds of full trajectory. A wrong tower keeps its structure and word, costs one life and rejects secondary hits from the same launch. Kept wind, refunds, the golden wildcard, collapse chains and the rotating crystal lock. Reused existing material recordings. No new spoken lines.

Four of 20 baseline runs completed with a wrong hit. The revised pilot checks the actual arc and lock window. The 60 campaign runs reached 216 correct answers without a wrong shot. The first pointer test excluded crystals and missed a valid rear approach. The revised 100 touch cases use real sling pulls to hit either tower, including deliberate wrong hits. Seven isolated checks cover three banner flights and expiration, locks, material damage, active verbs, precision and 100 mixed campaigns. Desktop and both phone layouts started the first target audio and switched verbs. Fresh bot 2/2 in 42 seconds with no page errors. No physical phone or sustained performance measurement.

### Escuadrón audit before changes

Steer through diving pairs, risk a capture to recover a wing ship, catch named cargo, survive ranked formations and destroy the mothership. A looping entry existed but the target used a fixed slot, and later waves could show icons for enemies already destroyed. Any named kill could freeze the formation. The wave transition could overwrite a missed cargo order or skip it by finishing the mothership early. Keep the fire-free precision wave, carrier rescue, ordinal ranks, drifting cargo and rail warning.

### Escuadrón results

A named courier crosses the formation in a figure eight or spiral for two focus. Later pulses move between surviving ships. Hitting the flashing match freezes the formation for 2.45 game seconds. A missed or incorrect cargo returns even across a wave change. The mothership retains its last hit point until the cargo quota is met. Kept the captured wing ship, leader pairs, ranked kills, bonus wave and rail warning. Reused the existing lines.

The type check and flight test caught a shadowed courier variable that ordinary finishes missed. Seven isolated checks now cover all six entry slots, a live flash and decoy, wingman retreat, challenge fire, wrong cargo, the mothership gate and 100 mixed flights. The final 60 campaign runs finished with 312 correct answers. All 100 touch cases passed, including deliberate wrong deliveries and recovery. Desktop and both phone layouts started the expected first word and switched to level ten. Fresh bot 3/3 in 52 seconds with no page errors. Actual phone controls, sustained frame rate and listening quality remain open.

### Invasores audit before changes

Slide the turret, fire through destructible bunkers, rebuild the called shelter and clear two advancing fleets. The crossing bonus craft displayed a picture rather than the promised word. Its payout varied by shot count without showing the counter. Captains could be destroyed before receiving a picture. A paused column still descended with the rest of the formation and skipped straight to the current horizontal position on release. The fleet could be cleared without finishing the repair orders. Keep self-inflicted erosion, three hostile projectile types, counterfire, accelerating steps, the fast last survivor and the danger reversal.

### Invasores results

The passing craft now displays the scoring word. A seven-shot meter shows when a match earns 2,500 points. Captains display pictures from the opening call. Hitting one holds both coordinates for two beats before easing back. Matching the captain also removes incoming fire from that lane. An uninterrupted three-second hold repairs the bunker. A wrong stop keeps the same order without draining hearts while stationary. The last survivor requires all repairs. Kept accelerating steps, self-inflicted erosion, counterfire and the one-time danger reversal. No new spoken lines.

All 60 campaign runs reached 312 correct orders. The 100 touch checks covered steering, self-erosion, repairs and wrong stops with recovery. Seven isolated checks include 100 mixed patrols, the seventh-shot bonus, interrupted work and a frozen column across a descent. Desktop and both phone layouts started the expected first audio clip and retried level ten. Fresh bot 3/3 in 78 seconds with no page errors. Level one took 77–90 seconds in the campaigns. Physical device timing and sustained frame rate remain open.

### Neón audit before changes

Steer with one thumb and aim with the other. Use the spoken wells to control swarms, chase gems to raise the multiplier and defeat the matching enemy before escaping. The multiplier counted queued enemies outside the arena as active doubles. Tier calls vanished when a well was active. Enemies could change bonus status after their gate flashed, and many gates had no picture. The extraction clock discarded unfinished wells and could permit a win without completing the Spanish orders. Keep the three behaviors, bullet bending, ripple grid, recovery, emergency pulse and timed gate.

### Neón results

Every approaching gate shows a picture for a second. A gold gate guarantees three gems even if the radio changes. Only an active matching enemy doubles gem growth and points. Crossing a tier calls the current word during a well order. Recovery now needs a matching gem. The exit retains unfinished orders at 45 seconds and requires all cores plus the late marked kill. Kept the survival deadline, gravity, dual-stick controls, magnet, pulse and combo. No new spoken lines.

The first wrong-well probe lost the ship before recovery at level six. A wrong well now grants 2.5 seconds to move or pulse. The repeat test spends a pulse to cover the second approach. Seven isolated checks include 100 mixed flights, the gate transition, multiplier loss and recovery, the tier call and extraction lock. The 60 final campaign runs finished with 312 correct answers. The 100 pointer cases cover independent fingers, pulse, well selection and recovery. Desktop and both phone layouts started the expected first word and spent a pulse. Fresh bot 3/3 in 66 seconds with no page errors. Physical phone controls, sustained frame rate and voice quality remain open.

### Galerías de ámbar audit before changes

Dig from the top lift to a named supply and a trapped miner. Bait pursuers under loose rocks, pump them before carrying the miner back and clear the mine. The old bridge disappeared whenever the miner left the marked tile, even on an upward escape. Ghost pathfinding could immediately cross the seal. Deeper soil already awarded points and accelerated pursuers, but the supply route skipped the middle layer, no call named the stratum and the return lift ignored unfinished orders. A wrong supply also changed the successful delivery count. The opening guide obscured the first pair of supplies. Preserve falling rocks, treasure bait, ghost warnings, the hose, fire, food and the slower rescue carry.

### Galerías de ámbar results

Tap a supply, miner or lift to tunnel toward it. Direction input takes over immediately. Kept the pump, rock combos and escape with the miner. Each rescue now needs its share of orders from named strata. Deeper deliveries earn longer drills and larger awards. Dig down at Rompe to cut off pursuit. Nine of 100 mixed routes exposed automatic collection underfoot. Moving the new pair within its stratum fixed all nine.

No new spoken lines. Reused Arriba, En medio, Abajo and Rompe. All 60 campaign runs passed. Seven fixture checks include 100 mixed routes. Chromium and WebKit ran 100 directional, pump, supply and wrong-answer retry cases. The exported preview played the first order and accepted input at three viewport sizes. Fresh bot 3/3 in 50 seconds with no page errors. Overlapping warnings can be suppressed. Physical phone play and pronunciation need human review.

### Pompas de luna pre-change audit

Single-screen platform capture game. Move, jump, drop and blow, chase prisoners through wind and ledges, burst a cargo chain, dodge angry escapees, gather fruit and survive six rooms. Getting hit burns protection or a life. Preserve elemental reach and rising moon lifts. Ordinary empty bubbles all show the next letter, so choosing letters is impossible. Matching prisoners decrement the guardian anywhere with no contact or visible opponent. An unresolved order can vanish on room clear. Require actual letter choices, visible colored prisoner impacts, fresh ammunition, and a retry before advancing.

### Pompas de luna results

Kept the six-room climb, elemental captures and angry escapes. Empty bubbles now carry fixed letters. Bounce on L, U, N and A in order for a life or armor at full health. Popping a prisoner launches it toward a moving guardian. The color at impact determines damage. The fight replenishes ammunition and a missed order gets replacement carriers before the room can clear.

Early level-five runs lost three lives in combat. Added a visible fruit objective, floor pickup window, protection during the wave and solver routing via intermediate ledges. Prior losses remain in the evidence. The final checks covered 60 campaign runs, 100 pointer scenarios, seven fixtures including 100 mixed runs and three exported preview sizes. Fresh bot 3/3 in 59 seconds. No new spoken lines. Homing ammunition is intentional. Real phone precision and pronunciation remain open.

### Vigías de la selva pre-change audit

Side-scrolling run and gun with eight-way shooting, jumping, prone dodges, a waterfall ascent, three depth corridors and a plated tower. Keep the checkpoint rhythm and gun swaps. A single timer removes the whole bridge and there is no tracking burst. The apparent ten-thousand-point reward is checked only after damage and a fall can immediately consume it again. The score bonus ignores ordinary deaths. Missing or taking a wrong pack exhausts that cache, allowing a short order count. Decoy cores only inflict periodic damage. Test the actual collision surface, supply recovery, records and tower gate.

### Vigías de la selva results

Kept the weapon swaps, climb, core lanes and plated tower. Bridges now explode panel by panel with matching collision and a spoken warning. Turrets track the runner and fire a fan. Decoys send guards down the lane. Corrected the waterfall projectile’s vertical collision. Missed packs return players to the approach, wrong packs cost one life and repeat, and the tower requires all orders. A 10,000-point rescue returns a falling player to safety once. The 2,500-point bonus requires a deathless finish. Records remain local to this tab.

No new spoken lines. Reused ¡Explota!, ¡Diez mil!, Abierto and Cerrado. All 60 campaign runs, 100 pointer scenarios including 20 wrong-answer recoveries, seven fixture checks including 100 mixed runs, and three exported preview sizes passed. Fresh bot 3/3 in 75 seconds. Physical device controls and warning clarity during overlapping calls need human review.

### Zona celeste pre-change audit

Top-down flight over three scrolling sectors. Steer the ship, fire automatically at drones and drop a bomb through the forward sight. Track the current, pass between plates, uncover towers and time a core strike. A missed exit costs a life. Releasing any drag bombs immediately, with no dedicated thumb control. Installations use nearly identical silhouettes, the double call is silent and the escort chooses index parity. The canyon warning lacks a spoken cue. A wrong station grants clearance and a missed order can disappear at the next scan. Keep the distinct air and ground systems, give each installation a recognizable shape, require the order and preview the canyon change.

### Zona celeste results

Added an independent gold bomb control alongside release and Space, four installation silhouettes, a rotating double-points call, type-matched wingman strikes and advance warnings for the canyon walls. Preserved the river drift, hidden life towers and timed core. A wrong station now gives zero clearance and reissues the same word. A missed pass circles back. The first retry run exposed a lost steering destination on re-entry. Held steering now survives a hit and replacement ships get their normal hull.

No new spoken lines. Reused Estrecho, Ancho and four installation calls. Final checks covered 60 campaign runs, 100 pointer cases, seven fixture checks including 100 mixed flights and three preview sizes. Fresh bot 3/3 in 87 seconds with no page errors. The hidden-tower cue uses normal radio volume. Physical phone reach and audio clarity remain open.

A second check originally expected two lives even after a correct recovery. Level two grants a healing reward. Both browsers confirmed two lives immediately before the correct strike and three afterward with gift 8 earned.

### ¡Cruza la Calle! pre-change audit

Grid hops across four traffic lanes and three moving water lanes. Ride supports, watch the median and time the final dock. Fill five bays on each bank before running out of lives. Existing truck speed varies continuously. The tick and label do not give a distinct horn before a speed change. Night uses the same road with dark car bodies and a flat cone. Wrong docks reuse the call without replaying it, and recovery can land on the moving snake. Keep the physical route solver, improve forecasts and night navigation, and test recovery, dives and dock hazards.

### ¡Cruza la Calle! results

Preserved timed hops, moving supports and two banks. A two-note horn, ¡Rápido! and a shrinking bar precede a discrete truck surge. The night crossing now uses twin headlight beams, dim bodies, tail lights and lit Spanish landmarks. Added drawn riders, turtle shells, snakes and bonus markers. A wrong dock now repeats the order and returns to a safe point on the median. Hazard retries preserve the order when the available bays have not changed.

No new spoken lines. Reused the existing lowercase libre clip, Lento, Ocupado and position calls. All 60 campaign runs, 100 browser input cases and seven fixture checks including 100 mixed routes passed. Export checked in three sizes. Fresh bot 4/4 in 72 seconds. Horn audibility on a physical phone remains open.

### Corre por el Carril pre-change audit

Forward runner through six bends. Swipe or tap to jump, duck, switch lanes and take a fork. Clean stretches pull away from the flood. A second stumble risks armor, a statue or a life. A wrong fork currently advances the turn, awards a clean bonus and can also trigger fall damage. Beams only apply slower lane switches, and near misses increment a small counter with no visible buildup. Require fork recovery, actual balance input and a clearly telegraphed armored boost.

### Corre por el Carril results

Kept six turns, pursuit, terrain and the CAMINO trail. Despacio introduces small steering corrections on a narrow beam. Oversteering can cause a fall. ¡Casi! fills a visible three-step meter and triggers an armored sprint. A wrong fork used to advance and could charge twice. It now reopens the approach with the same word and no perfect bonus.

No new spoken lines. The initial touch test missed earlier physical hazards. The corrected test clears them and verifies three lives before choosing the wrong sign. Checked 60 campaign runs, 100 browser input scenarios, seven fixture checks including 100 mixed runs, three real preview sizes and a fresh 3/3 bot in 73 seconds. Physical thumb timing remains open.

### Comecocos de Palabras pre-change audit

Two top-down mazes with buffered turns, alternating pursuit and scatter, reversible roles and a tunnel escape. Clear dots and collect named pickups while avoiding four hunters. Existing flank logic can march to a distant wall instead of cutting off the player. The shy hunter always flees to the same corner, even when the player is there. The hint counts defeated eyes and highlights empty quadrants. The last dot can bypass the order quota and a wrong order grants points. Keep the combo ladder, bonus fruit and changed second map. Make tactics readable and route advice reflect live threats.

### Comecocos de Palabras results

Kept buffered turns, tunnel escapes, two mazes and reversal combos. Introduced four named tactics and distinct silhouettes. The flanker cuts across the corridor and the shy hunter retreats to a far corner. A pulsing trail avoids current threats, empty regions and the decoy. Wrong pickups give no bonus. Clearing dots cannot skip the remaining orders.

After a level-nine combat loss with six correct answers, three consecutive correct orders now earn a single shield. The first preview driver steered left blindly. It now reads the requested location and checks the credit. Final checks covered 60 campaign runs, 100 pointer cases, eight fixture checks including 100 mixed attempts, three exported preview sizes and a fresh 3/3 bot in 59 seconds. No new spoken lines. The route reflects current threats, not future movement. Physical phone precision remains open.

### Empuja la Palabra pre-change audit

Top-down crate puzzle. Move one tile, push from behind, undo or reset a blocked route and aim to finish below par. Four warehouse rooms lead to a two-worker workshop. The one-way restriction applies only to walking. Switch logic ignores workers, the dark overlay is optional, and the portal and lamp are not required for completion. A wrong star can clear a room when both pads are covered. Require the named delivery, enforce directional movement for crates and workers, and verify that both worker positions, gate states, lamp and portal are respected by play and search.

### Empuja la Palabra results

The workshop now requires the blue worker on enciende, a portal crossing and both deliveries. Arrow rules apply to walking and moving cargo. Switches read both workers and crates. Preserved ice, heavy limits, feather pulls, undo and par medals. Wrong star pushes cost a life and roll back without advancing. Cached checked paths for undo and repeated solving.

No new spoken lines. All 80 crate assignments had named solutions and the grading test rejected both wrong identities in every layout. The independent touch driver initially reached a dead end. It now tests reset and searches for another route. Of 20 attempted decoys, 15 reached the star and lost a life. Five encountered dead ends first and verified ungraded reset. All 20 recovered with the correct delivery. Final results include 100 pointer cases, 60 campaign runs, eight fixture checks including 100 mixed routes, three preview sizes and a fresh 2/2 bot in 67 seconds. Physical phone legibility remains open.

### Simón Dice pre-change audit

Four rotating pads combine visual patterns, spoken substitutions, reversed phrases and light-then-voice pairs. The final prompt currently accepts immediate answers until a timeout. Its fixed tick is unrelated to a conductor or hit window. A timeout on a solo calls the word grader and a successful solo grants the same shield as a perfect streak. Preserve the memory challenge, build a paced finale and distinguish physical timing from word credit. Verify replay, tempo, word-only errors, shield consumption and a complete coda.

### Simón Dice results

Kept the picture rotation, reverse phrases, bonus shields and melodic replay. The new conductor cues a shrinking green response window, a pulse and a center-hit reward. Each failed beat now repeats the note without a vocabulary debit. An incorrect picture during the window costs a life even with protection.

The first browser run caught a missing drawing import. The pointer test also played a beat before its assertion and was corrected to wait for the conductor. After correction the checks cover 60 campaigns, 100 pointer cases, seven fixtures including 100 mixed melodies, three preview sizes and a fresh 2/2 bot in 86 seconds. No new spoken lines. The duet uses the existing narrator and the coda uses speech over chords. Separate vocalists and sung clips remain audio-production work. Physical phone timing remains open.

### Letras cruzadas pre-change audit

Three grids share cells and pay for crossing cascades, with ink, shop prices and a center lock. The clue picker is a strip of text and emoji, the town is a single glyph and victory covers the walk. Check physical discovery, picture rendering, the completed scene, route and gate, shop and ink recovery, and final center protection including hint and check paths.

### Letras cruzadas results

The market, farm and fortress now have picture landmarks. Tap one to walk there and hear the clue. Solving a street colors its building, and the completed district stays visible while the gate opens. Text-only vocabulary gets a meaning sign. Kept the rising shop price, ink recovery, crossing bonus and locked final center. Checking an unfinished locked grid now redirects to the branch.

No new spoken lines. Seven fixtures including 100 mixed grids, 60 campaign runs, 100 pointer cases, three preview sizes and the fresh bot at 3/3 in 60 seconds passed. The scene follows the learner’s available words, which may span several categories. Very long entries still need physical phone legibility checks.

### El Ahorcado Amable pre-change audit

Letter jumps, timed water, vowel purchases and a two-rope gamble are present. The traveler slides to a fraction of letters shown and automatically recovers after a miss. The word ending can switch unpredictably and failed words are excluded from the next draw. A flood can grade a word wrong. Test a continuous rescue across spans, intentional family selection, the hidden final clue, pricing, replay, failure costs and water separately.

### El Ahorcado Amable results

A completed crossing leaves a span, doubled for an early whole-word solve. The traveler loses ground until the next good jump. Kept the rope price for audio and the consonant economy. Family selection now looks for a shared ending across the whole route and hides the clue at the last crossing. Small pools may only support a one-letter ending. Water loss is physical. Either loss repeats the word.

No new spoken lines. Seven fixtures including 100 mixed bridges, 60 campaigns, 100 pointer cases and three preview sizes passed. All 20 forced spelling losses cost a single life, then the same word could be solved. Fresh bot 5/5 in 60 seconds with no page errors. Physical thumb comfort and narration quality still need human review.

### Escuadrilla del Pacífico pre-change audit

The scrolling fighter already has formation marks, two wing positions, loop sweeps, island bombing, a moving bomber and split carrier landing. The pilot appears on a fixed firing line with no warning and disappears silently on a hit. A missed supply can be discarded at the boss transition, allowing victory without meeting the word goal. Test trigger discipline, recovery, warning timing, replenishment, escorts, turrets, deck damage and a full Spanish quota.

### Escuadrilla del Pacífico results

The rescue pilot now drifts alongside supplies after a visible warning. Hold Fire pauses all guns. F toggles fire and B bombs on desktop. A rescue earns protection and coins. A direct hit destroys the pilot chute. A missed delivery circles back and the bomber waits for the Spanish goal. Kept the moving carrier, island strikes and loop defense. Tag recovery still shows one matching item.

No new spoken lines. Seven fixture groups including 100 mixed flights, 60 campaigns, 100 pointer cases and three preview sizes passed. All 20 deliberate supply errors lost one life and repeated the target. Fresh bot 3/3 in 58 seconds without page errors. Human review of overlapping radio cues remains open.

### Nave con Módulo pre-change audit

The moving gate has constant clearance and a changing direction label. Espera does not control a timed obstruction. A wrong energy side grades an answer and can also deplete the physical shield, advancing past an unanswered word. Verify a narrowing opening with readable safe time, striped warnings, checkpoint recovery, repeated side calls, charge tiers and the rear core before accepting this stage.

### Nave con Módulo results

Striped shutters close in front of the ship. Espera marks a safe rear lane and countdown before the moving gap opens. Rendered clearance and collision use one width. A failed side call repeats the same word at the checkpoint and spends one life. Kept counted charging, orbiting word protection and rear core launches.

No new spoken lines. Seven fixture groups including 100 mixed flights, 100 pointer cases, 60 campaigns and three preview sizes passed. Fresh bot 3/3 in 58 seconds without page errors. The campaigns took physical damage, which did not affect word grades. Human review of cue timing on device is pending.

### El Ciempiés de Palabras pre-change audit

The shooter already has varied layouts, diver poison, splitting, a flashing head and a key bunker. Wave completion instantly sets damaged caps to three before the first restoration frame. Shots keep firing during the pause and the final kill can finish before the word target. Check counted regrowth and scoring, final word recovery, split logic, named drops, head windows and clearing pests between waves.

### El Ciempiés de Palabras results

Replaced instant repair with three protected beats. A surviving cap earns three points once. Shooting and spiders pause, and any active picture order resumes on the next layout. The last chain alone cannot finish a run with words outstanding. Preserved the poison dive, split key, bunker, flashing head and color targeting. The flea still plants by color, separate from the picture order.

Reused existing Uno, Dos and Tres audio when no word is pending. No new lines. Seven fixture groups including 100 mixed gardens, 60 campaigns, 100 pointer cases, three preview sizes and a fresh bot at 3/3 in 59 seconds passed without page errors. The first recovery screenshots exposed an obscured total, so the count now appears in the center. The preview driver originally steered blindly left and hit a decoy. The corrected test requires an actual pickup of the indicated cap. Saved recovery frames at levels one and ten. Human listening and crowded-field readability remain open.

### Justa del cielo pre-change audit

Altitude jousts, material platforms, skids, lava grabs and egg hatches already exist. Only wave three uses ordinals. The ordinal counter advances even when a later egg was caught early, allowing the next spoken target to be an egg that no longer exists. Missed eggs can leave the last wave short of the word goal. Check extra flights, order correction, multiplier payouts, hatching and Spanish recovery before victory.

### Justa del cielo results

Added ordinal flights every third wave. Eggs now enter at staggered times and drift on the later flight. An early catch drops the multiplier and the next call skips eggs already caught. Three ordered catches pay nine coins plus a rescue, versus three coins for a scrambled set. Hatching creates an attacker. The last arena supplies another rival if a word remains. Kept the altitude duels and skid counterflap.

No new spoken lines. Seven fixture groups including 100 mixed tournaments, 60 campaigns, 100 pointer cases, three preview sizes and the fresh 3/3 bot in 75 seconds passed. Ordinal reward paths were checked in fixtures. The live preview checked the first rider color, flight and retry. Thumb precision in the moving clutch needs on-device review.

### Cocina a contrarreloj pre-change audit

The three-tile walk, cascades, pepper and two kitchens exist. Ladders sit two columns from stack centers, outside the existing 78-pixel crush radius. The short warning appears only under the layer. Resolve ladder occupants above and below at release, show the warning at affected ladder tops, keep an escape window, and ensure an unfilled ticket cannot be bypassed by finishing the last kitchen.

### Cocina a contrarreloj results

Ladder tops flash before release. Climbers below are crushed, climbers above ride and stepping clear works. Collision now uses the rider’s actual height. A loss releases the spawn route. Three-layer chains grant brief protection. Correct orders bank up to two emergency pepper charges and a short final ticket reopens the pass. Kept the tile crossing, snacks and two shifts.

The first two builds each lost a level-three campaign after five correct deliveries. Both attempts are preserved. The final build passed 60 campaigns, 100 pointer cases, nine fixture groups including 100 mixed kitchens, three preview sizes and a fresh 3/3 bot in 52 seconds. No new spoken lines. The warning is visual. Cascade pitch and finger comfort remain human checks.

### Puentes de luz pre-change audit

Four islands combine climbing, patrols, rising water and a moving weak point. The secret currently teleports to a flat screen with one center pickup. There is no waterfall door and the main hazard continues during the detour. A wrong gem can be left behind and a summit can be cleared below quota. Check a deliberate entrance, movement and color rewards in the room, timeout, return to the checkpoint and word recovery.

### Puentes de luz results

A collapsed arc reveals a waterfall door. Enter to chase three called colors for escalating coins and a spring. Island hazards pause in the vault. A missed gem now repeats, carries up the route and must be cleared before the final summit. Kept the timed tide, climbing arcs and moving weak point. Added visible hazard names and a call for the shortcut crab.

Reused El cangrejo and ¡Cuidado! with no new spoken lines. Four additional level-one and level-ten routes entered the room, reached all three colors, exited and won. The checks also include seven fixtures with 100 mixed climbs, 60 campaigns, 100 pointer cases, three preview sizes and the fresh 3/3 bot in 60 seconds. Timing and discoverability still need human play.

### Las Piedras del Pantano pre-change audit

The jump uses an instantaneous sine offset, mirrored by straight reeds. There is no advance signal for a stronger gust. A skipped beacon clears the call, a wrong landing can leave it behind, and reaching the bank finishes below quota. A late tilt and an expired timer can also invoke two splashes. Check advance telegraph, curved flight, timing, fail and replay, checkpoints, frog load, dragonfly and end quota.

### Las Piedras del Pantano results

The reeds bend ahead of strong wind. A countdown, spoken direction when the radio is free, and curved guide use the same forecast as the flight. A wrong landing costs one life and retries at takeoff. Skipping the order gives no credit. Added progressive cracks, moving frog and dragonfly sprites, a single splash path and a final quota check. Kept the charge meter, combo shield and gas choices.

Reused Viento a la derecha and Viento a la izquierda. No new lines. Seven fixture groups including 100 mixed crossings, 60 campaigns, 100 pointer cases, three real-clock pointer simulations and a fresh 3/3 bot in 54 seconds passed. Touch timing still needs a physical device.
One first pass flagged an unidentified DIV covering three sampled inputs in portrait at level 1. The identical seed cleared on replay with element diagnostics. Retain as an intermittent startup risk.

### La Serpiente Hambrienta pre-change audit

A fixed edge wrap at length eight is represented by lock icons. No threshold or door name is explained, and the body draws through the entire orchard after a wrap. Fruit spawns stop at the apple quota even if a Spanish target remains. Check a growing and shrinking route, wrap rendering, fruit recovery, the rival, five-apple tiers, one-way gates and final exit.

### La Serpiente Hambrienta results

Added swipe turns alongside the buttons, length counters and visible portals. The exit cannot cut off a fruit order. Preserved the orchard seasons, lane rules, peppers and rival. Reused La puerta. No new speech. Seven checks including 100 mixed orchards, 60 campaigns, 100 pointer cases, three real-time opening checks and a fresh 3/3 bot in 75 seconds. Physical swipe feel remains open.

### Ladrillos de Palabras pre-change audit

Center returns get artificial sideways drift. A filled rectangular opening gives no reason to learn angles. The catcher can finish both walls without the word quota. The speed warning repeats beyond its cap and the crab has an icon. Check angled serves, gated wall completion, multiball, laser, sticky aim, material strength, crab, speed and warp.

### Ladrillos de Palabras results

The baseline had a short finish at level seven and a loss at nine. Replaced minimum sideways drift with center returns, opened a practice channel under gold, drew the moving crab and added direction guides. Supplies wait during a close return so saving the ball need not cost a wrong word. Finishing now requires both walls and the Spanish quota. Kept powers and warp. Reused Apunta. No new speech.

Seven fixture groups including 100 mixed rallies, 60 campaigns, 100 input cases, three real-time serve and audio checks and a fresh 3/3 bot in 51 seconds. Touch feel needs device play.

### Mesa de estrellas pre-change audit

The drain consumes a list with small popups at 0.7 seconds per word and the last bank discards any remaining words. It can clear with unfinished Spanish. Plunger strength hardly changes the trajectory. The orbit awards a spare automatically on every third visit. Check actual launch lanes, ramp order, spell bank, locks, warnings, saves, a picture-linked spinner and audible per-ball count-up.

### Mesa de estrellas results

Added the spoken count-up for both drain and victory with dedicated space for the picture and total. Tuned the plunger rail to send the ball through the selected lane. A matching launch lights a ramp. Fixed the magnet timer, matched the orbit word to a rotating goal and protected the final word quota. Retained the existing letter bank, shot sequence and locks. No new speech.

Seven fixture groups including 100 mixed tables, 60 campaigns, 100 control tests, three real-time opening audio and launch tests and a fresh 3/3 bot in 81 seconds passed. The count-up test checks speech dispatch. Human listening remains open.

### Escudo de la ciudad pre-change audit

The fourth wave uses the same cadence and count formula as earlier waves. Every direct shot already heads for the same base. There is no secondary threat except forks. Losing the named district can still win the siege. The repair plane carries no named cargo. Losing a station can leave an unselectable target and the final wave can finish below quota. Check warnings, convoys, chains, cargo, final defense, replayable orders and the survivor tally.

### Escudo de la ciudad results

Added a concentrated fourth-wave siege, warning ring, secondary attacks and defeat if the marked district falls without repair. The truck and aircraft are now drawn. Carrying the last named supply enables a repair. A portable shot keeps each called station selectable. Wrong words return and the final objective stays active until quota. Reused district names. No new speech.

Seven checks including 100 mixed defenses, 60 campaigns, 100 station tests, three real-time opening audio tests and a fresh 3/3 bot in 72 seconds. Physical phone play remains open.

### Las Campanas Voladoras pre-change audit

Wingmen appear after just one catch, the cloud has a static preview and the helper arms can reach into the partner's area. The wrong pilot gets priority on overlapping ships. A defeated owl can end play below quota. Verify the owner color after a pass, separate pointers, wing vulnerability, chain, arms, fire discipline and ground signs.

### Las Campanas Voladoras results

The first co-op pass lost 16 of 40 campaigns. The wing bell could land before the owner cue. Held bells above the ships until after the call, prioritized the named pilot on overlap and restricted long grabs to the receiver. A wrong catch after quota still costs one life. The second consecutive catch unlocks wingmen and arms. Preserved the ground bomb and the owl stun. No new speech.

Seven fixture groups including 100 mixed missions, 60 solo and 40 co-op campaigns, 100 controls, three real-time steering and audio checks and a fresh 3/3 bot in 50 seconds passed. Two people sharing a physical screen still need to judge reach.

### Galería de chispas pre-change audit

Wrong pickups use one of only three tool slots. The exit has no word gate. Repeated pickups can be exhausted before completion. Chain numbering exists but capacity never exceeds two. The color tile is printed without a spoken call. The final countdown lights only some edge cells. Test the kick, chain rewards, remote, glove, countdown, trap, last exit and retry.

### Galería de chispas results

A wrong pickup no longer spends the tool slot. Both doors wait for the guards and the stage quota. Additional tools unlock up to four sparks, making longer chain rewards reachable. The final countdown now sweeps the perimeter. The glove calls the shortcut color. Reused Rojo and Azul. Kept the two galleries and guard roles. No new speech.

Seven fixture groups including 100 mixed escapes, 60 campaigns, 100 control cases, three real-time walking and audio checks and a fresh 3/3 bot in 69 seconds passed. Physical device play remains open.

### Pompas cross-game regression audit

The combined suite lost on levels five and seven despite zero wrong answers. Three losses on ten focused replays and a trace of approach hits identified a timing issue. The top patrol can strike a player jumping into its ledge before they can line up a bubble. Test upward protection earned from the cargo and retain normal damage on descent.

Recovering the named cargo now grants a visible shield on ascent for the room. Falling and floor contact remain dangerous. The direct test checks both directions. All 60 campaign checks and 100 pointer checks passed. Of 40 extra runs concentrated on levels five and seven, 39 won and one lost three hearts without a wrong word. Three opening audio probes passed. The fresh bot finished 3/3 in 71 seconds. No new speech.

### Columnas cross-game regression audit

The initial campaign sample lost level ten with five floors cleared except one buried prism. Forty extra tower runs revealed two more losses on the final buried piece and a premature victory at 17/18 following a rescue drop. Check the word gate on the normal campaign and the availability of a legal two-step cascade on an exposed final prism. Preserve the six-step tower limit and separate alternate modes.

The route now waits for all word charges even after rescue. An exposed fifth prism with zero or one matching cover receives a stack that can clear in two waves. The player still has to line up the drop. All five colors passed the new two-wave test with both cover states. The ten-level checks passed 60 campaigns, 40 targeted tower replays, 480 browser cases and three real-time preview checks. The fresh bot finished 10/10 in 34 seconds. No new speech.

### Nieve timing audit

One of four level-one runs in the combined check took 92 seconds. The other three took 83–87. Five static victory banners each held the game for 1.45 simulation seconds. Trim only the four intermediate banners at level one, preserving the weather, the full optional vault window, five fights, listening time and final celebration.

Reduced the intermediate banner to 0.68 simulation seconds at level one. Twenty-six level-one measurements ranged from 77 to 83 seconds. All 60 campaign runs, 20 additional timing runs, 100 control cases, the seven fixture groups and three real-time audio probes passed. The fresh bot finished 3/3 in 77 seconds. No new speech.

### Flipper timing audit

The combined check after Nieve finished all goals but one level-one Flipper table ran to 98 seconds. Earlier samples ranged from 48 to 86 seconds. The long run spent 96 seconds on the table before the guardian. I kept all eight banks and spoken orders and reduced only the first level from five to four lights per bank.

After tuning, all 100 full campaign attempts and 20 extra level-one attempts passed. The 30 level-one samples in those runs ranged from 44 to 69 simulation seconds. Three fresh-page bots with normal mouse events finished 3/3 in 91, 48 and 58 seconds of wall time with no page errors. The 30–90 second target remains a range to aim for. At least one real-time bot ran over it. I kept the eight banks so the player still has to work the flippers after earning the word goals. All 100 two-browser control probes and three launch and audio checks passed. No changes to spoken lines.

The exported preview opened ten levels per game in each browser. All 65 WebKit rotation sequences kept the session and returned to bounds, including ten additional Cápsulas runs. In the last run Cápsulas took 93 ms beyond the first sample on one rotation. Both browsers displayed the 695 entries, 322 flags and 51 previously missing items in the review tool.


### Shared recovery display and Burbujas follow-up

The phone capture showed the red life deduction and the new power at the same time. A controlled retry reproduced the stale message in all ten Burbujas levels. A successful retry now dismisses the warning for that word. The updated WebKit recovery test inspects actual canvas text before and after the retry. All 550 levels passed the new check and the previous damage, hint and restart checks.

For list 225 item 14 each lit bubble sends sparks along touching equal colors. A banked match across a gap scores but cannot conduct the fuse. The second front releases the anchors and the three-coin reward only after its final hop. Reversing the order cannot release them. The first shot in level two shows the upcoming blue ball. A quick launch dispatches the pending order before reloading. There are no added lines.

For list 150 items 4 and 6, four cached badges identify the verb bubbles. The wildcard shows a color sample, delays the spelling until help or the last two seconds and shows the answer on failure. The first color test incorrectly expected the inactive round under a wildcard. It now checks the active call and tests choice, timeout, wrong selection and taps outside the cards. A rapid-fire run exposed delayed color requests. The original minimum of 39 requests in the portal test remains in force.

One level-nine campaign lost three lives at the swinging cage after 19 correct deliveries. A separate ten-run trace also lost once. The aiming dots now use the future formation position at contact, including rotation, with a cross over a predicted cage hit. The actual shot uses the same substep clock. The original shorter guide remains in wind. The three physics tests compared 240 trajectories against separately computed drawn positions. The ten traced repeats cleared without damage. All 60 campaigns, 190 browser scenarios, 26 physics checks and three offline checks passed. One earlier fresh bot lost its server during a rebuild. The clean retest below ran in isolation.

The fresh bot finished 12/12 in 42 seconds with three lives and no page errors. The corrected timing and directional tests use the existing vocabulary and session speed.

### Deletrea · corridor audio

List 225 item 12 now routes the word echo and the repeat hint toward the exit. A directional cue stays attached to its own request through the game radio. Ordinary speech stays centered. The rings still identify a safe path on mono devices and the existing speech fallback remains available. No new recordings or engine changes.

The level-five probe in scripts/qa/check-echo-audio.cjs split the panner output into left and right analysers during playback of “hielo”. Chromium and WebKit both measured about seven times the amplitude on the correct side, in both directions. That measures browser playback before any device downmix. All 60 campaigns, 200 direct browser scenarios and three offline checks passed. The fresh bot finished 8/8 in 74 seconds with three lives and no page errors.


### Conecta · one bridge in every district

List 225 items 3, 4 and 11 and list 150 item 4. Towns with a required river deck let the player rebuild a broken crossing by routing from the right direction. Other towns give one portable deck. Tap Puente and listen to the word for the flashing lamp. Use that wire to cross a perpendicular cable or insulate its own route to clear heat and push the water back. A wrong wire breaks the chosen deck, ends the clean chain and forces a reroute. It cannot earn a word point. The earlier three-wire chain still earns a separate spare. Tree and building obstacles occupy the blocked cells. There are no new lines.

The first touch probe hit the power button over the top control. The bridge button now occupies the right end of the bottom panel. Direct touch probes covered breaking, spending and removing bridges, preserving the lower cable, repairing the fixed crossing, and finishing all 138 town visits in the two lamp campaigns across all levels. The browser suite passed all 206 scenarios. All 1,104 layout checks and 60 campaign attempts passed.

The final offline preview wired the first 12 pairs in each of three viewports. The real-time bot finished 28/28 in 70 seconds with all three lives and no page errors.

## Frases · crane delivery and alarm recovery

Batch 150 item 5. Drag Abre onto la in the opening order. Follow the two hanging crates across the rail. Tuning green still hides you from the patrol. A successful landing banks one coin. You still need puerta to earn the phrase. The trolley steers automatically. Single taps, position swaps and ordinary belt drops remain available. No new recordings or changes to the vocabulary.

- Chromium and WebKit each cleared all ten missions with the first pair hoisted. The checks capture the suspended pair, ignore extra taps, tune during travel, verify one coin on landing and check that the right word dropped into the last slot costs one life and retries the same sentence. Patrol damage leaves grading alone.
- The old daily test assumed speech would always finish the order. On a switch mission it now checks for zero premature credit and walks to the target. Recognition callbacks are simulated. Microphone accuracy still needs device testing.
- All 60 campaign runs finished with 768 total Spanish credits, no incorrect submissions and guardian completion. Level one took 41–42 simulated seconds. The fresh real-time bot finished 11/11 in 44 seconds with three lives and no page errors. Offline desktop, portrait and landscape checks each finished the opening sentence and opened level ten.

## Deletrea · two-axis statue rooms

Batch 150 item 6. From level three, the fourth order introduces the statue room. The player swipes or selects a letter and uses an arrow. The pilgrim must walk to the pushing side through empty squares. Ice slides stop at the alignment strip. Conveyors warn before pulling back. A patrolling armored guard can send a displaced statue back without a Spanish penalty. A wrong gate delivery costs one life and the current word returns. Reset keeps delivered letters. A clean chamber pays two coins. The next-letter cue uses existing recordings. No new spoken lines.

The first level seven belt test exposed a stone pinned behind a decoy. The return belt now ends one square earlier. The daily replay initially finished 0.12 seconds slower than its ghost. The reference runner now deliberately spends longer in the first room. The replay must still use the same words, beat that actual time and win the torch.

- The route test traversed all 6,984 possible starting orders for one to six letters, four gate rows and both surfaces, using a clear staging column. It verified 40,312 deliveries. The model excludes patrol timing and arbitrary player mistakes.
- In Chromium and WebKit, MODES=floor and MODES=bonus in check-deletrea.cjs cover 32 cases across levels 3–10. They check the spoken letter request, blocked pushes, catches or belt rollback, wrong delivery, preserved word, recovery and a clean reward with the on-screen arrows. No physical phone was used.
- The 200 standard browser scenarios and 60 campaigns passed. Level one took 72–74 simulated seconds. The real-time bot finished 8/8 in 76 seconds with three lives and no page errors. Three offline viewports completed the opening word and opened level ten.

## Deletrea · weighted bridge and falling letters

- Batch 225 item 10. Carry two light letters in order or take a single pesado carving. Tapping the gate throws one at a time. Relay restrictions and syllable boundaries still apply. The introductory bridge ensures a pair and a heavy alternative. The first probe let some campaigns finish without testing a pair. The revised probe fails if it misses the required interaction. Single loads measured 21.4–22 logical pixels of sag and pairs 43.6–44 after the settling interval.
- Batch 150 item 8. The stone face calls the next letter. Jump into the gold falling block to intercept it. Throw it to crack the face. Picking up the same letter from the ledge remains possible. The shot keeps the identity of the launched block. A wrong throw heals a crack in the active syllable. No new spoken lines.
- MODES=carry,catch in check-deletrea.cjs passed 40 cases across both browsers and all ten levels. Each catch checked that the player was airborne, had the physical letter and still had no crack or new vocabulary credit. The return throw added one crack. Each bridge test checked rejection of a mixed heavy load, the sag of both legal loads, the first delivery and the second. The separate heal cases exercise wrong throws. These are synthesized actions.
- After the bridge and interception changes all 60 campaigns and 272 scenarios passed. The real-time bot finished 8/8 in 73 seconds with three lives and no page errors.

## Bloques · rival construction

Batch 150 item 5. In Duelo and tower level six, Apolión places a visible piece on a separate ten-column board per player lock. The opponent compares orientations for support, holes, surface height and line clears. Your attacks destroy blocks. Only completed rows produce a wall. A flashing picture marks its lock and a neighboring notch accepts the player's return piece. The word uses the existing narrator. An exact-word clear still adds two hits. The first timing probe could miss an early cue. The new warning is timed after the wall lands and before the next delivery. The probe counts only the requests after the wall has appeared. No new voice batch.

Verified 250 computer placements independently against occupied cells and cleared rows. All 21 model checks, 360 seeded model runs, 180 browser scenarios and 60 campaigns passed. The 20 new duel cases inspected the pending rival row, received the wall and detected the matching spoken request exactly once without a Spanish grade. Three other puzzle games cleared 60 campaigns. The three standalone preview layouts passed. The level-one bot finished 10/10 in 39 seconds with three lives and no page errors. These checks exercise speech requests and playback separately from listening on a phone.

## Galerías de ámbar · targeting and rescue follow-up

The initial browser captures showed a banner covering the lift. The mine now starts below the banners, with a persistent objective, three tinted layers, a visible passenger and movement timed to the actual dig. Kept the original grid, bridge, rock physics and directional controls. Tap an enemy in a clear tunnel for four automatic beats. Release a longer press early to escape, risking faster pursuit or fire. The tank extends the hose. The second rock drop queues a timed vegetable until the radio is free. A blocked center uses a nearby cell. No new spoken lines.

All ten fixture groups passed, including 100 mixed rescues. The interrupted-pump test initially expected a fire creature to move. It attacked instead. Separate assertions now cover both attacks. Chromium and WebKit passed 100 controls and supply cases. All 60 campaign runs finished without wrong answers. Level one took 50–56 simulated seconds. The live bot finished 3/3 with three lives in 54 seconds and no page errors. The packaged preview passed steering, target playback, level ten and retry at desktop and two phone sizes. Food cue requests were checked in fixtures. Physical phone play and spoken clarity remain unverified.

## Puentes de luz · gem aiming and the waterfall

The earlier 59 clean runs out of 60 included a completed WebKit campaign with a mistake. Replaying level six with seed 5931 was clean before these edits. I could reproduce a separate problem by walking past both gems. The directional scan could take the nearer gem when the player tapped the farther one.

A picture tap now marks the chosen crystal and runs into casting position when necessary. Steering, jumping or interrupting the game cancels that approach. The facing ring indicates the candidate for the cast key. Empty sky builds a bridge without grading a word. A wrong gem costs one life, repeats the order and allows a short recovery before the tide advances. An initial retry test exposed a cooldown that rejected a deliberate second tap. The shorter cooldown passes both retry and double-tap checks. Each summit waits for any outstanding gem even when the guard dies mid-run. Existing climbing, bridge combat, speed cues, color sequence and guardian rules remain. No new spoken lines.

The revealed waterfall requires walking to the opening. Tap a destination inside to chase the three calls. The six-coin spring reward, timeout and return preserve an outside jewel, a stronger freeze and the original water clearance. Tests cover walking in, finishing and returning across all levels, with a separate timeout case.

All 11 model groups passed, including 100 route runs, 40 starting positions and 280 upper-ledge approaches. Both browsers passed 200 synthetic input scenarios including 40 intentional one-life retries. The three campaign seeds cleared 60/60 without wrong answers. Level one took 58–62 simulated seconds. The real-time bot finished 3/3 in 59 seconds with three lives and no page errors. The initial standalone landscape probe tapped sky above the crystal. The revised check uses the scaled gem centers and tests empty sky separately. Desktop and portrait and landscape WebKit checks cover target playback, casting, level ten and retry. These tests do not establish physical phone feel or pronunciation.

## El Túnel de Palabras · ten routes

The second half reused the opening five shapes. The tunnel name and the starting ship could disappear behind the introduction. The original wide rendering stretched the ship, and a reward label left the player guessing whether they had earned ammunition or more guns.

The new layouts retain the first five rails and the distinction between hazard damage and a wrong cargo choice. The name sits below the rim. The ship points along its actual firing rail, with its proportions independent of the width of the playfield. The smaller reward banner names the bonus. Correct venting still earns 14 seconds of spread. Only named fuel reloads the clear.

| Level | Route and attack | Extra reward for a correct vent or fuel hit |
| --- | --- | --- |
| 6 | La estrella alternates attacks at points and valleys | Five firing lanes for six seconds |
| 7 | El puente has two ends with converging attackers | Six seconds of faster steering. Reach the marked end for a shield and a coin |
| 8 | Escudo sends paired attacks across the crest | Two armor hits, separate from a streak shield |
| 9 | ¡El corazón! mirrors waves across its two lobes | Restore a life or bank one protective hit at full health |
| 10 | El sol rotates under the player while enemies spiral outward | A flash burns spikes and slows approaching hostiles by half for six seconds. Cargo retains normal speed |

Reused five existing spoken lines listed in the table. No new narration. The number gate remains a choice to enter a harder well inside this run. It cannot skip an expedition guardian or change another game's unlocks.

### Evidence by request in the 320-item list

| Item | Focused check |
| --- | --- |
| 1 | Zap and thorn warning windows, damage and lane escape, reflected flippers and distinct tanker children |
| 2 | Separate steering and hold inputs, early discharge prevention, wrong fuel debit and same-word refill. Flare and vent cannot refund a clear |
| 3 | Long and short spikes compared on ten routes. Restart and safe completion after a collision |
| 4 | Direction changes, grace expiry and point-blank defense. Escape by lap or full crossing on each route |
| 5 | Every rim stop on every shape, including moving stops at their live coordinates. The first test used stale positions on the rotating sun |
| 6 | Side beams preserve protected cargo. A center shot loses points and releases an electrical hazard. Safe arrival restores a life |
| 7 | Timed three-rail fire and both open edges. Separate star, bridge, armor, healing, reserve and solar assertions. Wrong choices grant none |
| 8 | Each eligible number and destination announcement, increased credit requirement and completion after every warp. Damage, spent clears and late levels prevent warps |

The 19 groups in `check-tunel-physics.cjs` include injected hazard states. The browser script `check-tunel.cjs` uses pointer events. All 100 scenarios passed across Chromium and WebKit, including 40 deliberate mistakes followed by recovery. All 60 campaign runs ended with the guardian defeated, 312 total credits and no wrong answers. Level one took 58–59 simulated seconds.

Run `node scripts/qa/check-tunel-preview.cjs path/to/Palabra-Arcade.html` with Playwright available. The packaged check passed 30 combinations of well, desktop Chromium and portrait or landscape WebKit. It verifies the actual audio buffer starts for the well and first target, a successful vent with one credit, and a retry on level ten in each layout. The clip audit found all 1,057 required entries. These are browser checks. Physical phone responsiveness and human assessment of pronunciation are still open.

The level-one real-time bot finished 3/3 in 57 seconds with three lives and no page errors. The static build passed with ALLOW_MISSING_VOICE=1. The source diagnostic filter was empty. The full type check still reports errors outside src in qa-tmp.

### Píldoras · outbreak and bottle follow-up

The ten starting bottles now have distinct layouts. Anatomy calls warn before an untreated germ spreads into a reachable neighbor. Switch at the inlet or queue the next treatment while the dose falls. Timely matching treatment adds serum and a coin. Containment alone awards no word credit. One full-size board and three live charts keep the targets large. No new spoken lines.

The board checks cover 60 adjacency cases including inverted layouts. Chromium and WebKit passed 354 scenarios, including 80 interventions and 20 deliberate outbreaks. The antidote fixture controls dose color. Earlier delivery timeouts on levels 9 and 5 prompted more room around shelves and better diagnostics. Their cause remains unconfirmed. Eight further runs of the delivery and banking checks passed 304/304. All 60 campaign runs finished with 840 correct answers combined. Level one took 31–34 simulated seconds. The real-time bot finished 10/10 in 33 seconds with three lives and no page errors.

The static build with ALLOW_MISSING_VOICE=1 passed and the source diagnostic filter was empty. The full type check still has diagnostics outside src. The packaged preview played the stomach alert, contained the outbreak and split a later dose at widths 390, 844 and 1280. Physical phone play and pronunciation quality remain unverified.

### Carrera · merge warning and safe passing

For batches 225 and 150, both item 1, 35 of 76 merges in the baseline had no matching direction call before lateral motion. The updated race reserves the radio slot and adjusts approach speed for the warning. A two-tone horn, moving chevrons and a direction banner precede the maneuver. The banner moves down with the vehicle when clear of the dashboard. A clean ground pass earns two seconds. Only the named fuel earns Spanish credit. No new spoken lines.

The first timing pass still had six warnings under one second. The final input suite observed at least 78 simulated frames at 60 Hz before movement on all 76 merges in 20 races. It distinguishes a car swept away by a festival from one that actually moved. One earlier run missed an expected car and its exact cause is unknown. Before adding the safe pass reward a level-three bridge attempt ran out of time in the preceding sector.

The final Chromium and WebKit suite passed 100 scenarios. All 60 campaign runs finished with 720 correct credits and zero wrong. Level one took 78–80 simulated seconds. The packaged level-two check verified the recorded Derecha clip started before movement, both horn oscillators started, the clock gained two seconds and progress advanced only after collecting the named fuel. Tested at widths 390, 844 and 1280. These checks cover one actual audio direction and both directions at the game call site. Physical device sound and handling remain open.

Four additional bridge runs across all courses and both browsers passed 80/80 deliberate drops and recoveries. The live level-one bot finished 8/8 in 78 seconds with three lives and no page errors. The static build passed with ALLOW_MISSING_VOICE=1. No source diagnostics appeared in the required filter. The full type check still reports diagnostics outside src.

### Laberinto · pursuit and map rewards

The middle guard previously tracked a column but stayed in one lane. Persigue now turns at junctions to enter both side corridors. The three guards have distinct silhouettes, motion and signs. Silencio in the middle hall breaks pursuit while occupied and for another 2.5 seconds after leaving. Losing a close pursuer there earns one coin per floor. Both open doors retain their Spanish color. The gold chest now adds six seconds to remaining protection. The extra shield has a gold ring and the map fragment unfurls on the way to the counter. Kept the existing vocabulary and spoken recordings.

An isolated test reproduced a double penalty when a wrong chest and a pursuing guard overlapped. Two seconds of escape time now follow the word penalty. All ten levels passed the regression. The old wind test waited in a newly dangerous passage. It now isolates wind in an exposed corridor, with separate checks of pursuit into both side rows on all 30 floors. Other tests cover key order, the flood line, alarms, moss, a second visit to the same chest, guardian lunges and 100 mixed routes.

The updated input suite passed 160 Chromium and WebKit scenarios, including 20 captures, 20 escapes and 20 two-fragment recoveries. All 60 campaign runs passed with 312 correct credits and zero wrong. Level one took 40–47 simulated seconds. The exported preview played the recorded El cofre de oro and added six seconds and two coins without a second grade at widths 390, 844 and 1280. The static build passed with ALLOW_MISSING_VOICE=1. No src diagnostics appeared. Type errors elsewhere, physical phone feel and narration quality remain outside these checks.

The live bot finished 3/3 in 48 seconds with all three lives and no page errors.

### Escalada · summit recovery and flight rewards

The baseline centered rocket test at ledge 43 lost the player before summit contact on levels four and five. The launch now limits its apex to keep the summit visible. Landings resolve before the fall check. Steering into gear on the way up can catch it even if a boost skips its platform. A pending Spanish split still blocks the pickup. Flight names play at launch, queued altitude calls survive falls and the vortex warns on approach. No new spoken lines.

Each launch offers an optional moving ring. A direction sign appears below the climber so the prior word reward leaves it readable. A catch pays two coins and armor without grading a word. A miss or a landing expires the ring. An early test caught a missed ring lingering after a high landing. The updated tests cover all 30 pickups with catches and misses, all 10 summit landings at three speeds, blocked interceptions and 100 mixed ascents.

All 120 input tests and 60 campaign runs passed, with 312 correct campaign credits. Level one took 45 simulated seconds. The exported level-one preview verified playback of ¡Aléjate!, Cien and sombrero and a successful ring catch at widths 390, 844 and 1280. The rocket recording was checked at its game call site. Physical phone feel and pronunciation still need human review. The static build passed with ALLOW_MISSING_VOICE=1. No src diagnostics appeared. The full type check still has diagnostics outside src.

The fresh bot finished 3/3 in 45 seconds with three lives and no page errors.

### Pirámide · corner escapes and named interception

The original level-one probe never hatched a serpent. Other peaks started moving it in the same frame as the direction cue. It now hatches earlier, coils with a hiss and marks the next landing before jumping. Spoken directions are spaced around rune calls. The advanced peaks announce the shield disc separately from the color order. No new spoken lines.

One level-nine desktop run timed out. Three similar stalls in a 1,200-run simulation showed the serpent sitting on the sole exit of a bottom corner. The original timeout did not record enemy coordinates. The new Salta marker lets the player vault the blocker as it dives into the vacated corner. Brief landing protection covers intersecting traffic. The bonus pays once per corner. The pilot waits for passing threats and uses the escape jump.

Limpio and Sucio preview their landing tiles. Their starting sides vary. Wrong-first contact costs one life and the pair swaps sides for the next call. Missed pairs return. The frozen partner is now collectible for two coins and armor after the first three-coin catch. Global freeze preserves the preview and the four-second partner window. The red ball no longer arrives on the opening named landing. Four of 160 early direct-route tests exposed another hit on a missed rune retry. Adjusting the arrival and grace timers cleared all 160.

The physics script passed its 100 standard runs and all 1,200 level-adjusted runs with JADE_STRESS=1. Separate fixtures cover 40 stationary and incoming corner escapes, disc payouts, windup timing, partner ice and returning targets. Both browsers passed 140 input scenarios across ten levels. The 60 full campaigns and 24 additional late-level runs finished with 456 correct credits and no wrong answers. Level one took 55–76 simulated seconds.

The exported preview at widths 1280, 390 and 844 verified the actual twin and disc recordings on levels one, six and ten respectively. Both catches paid five coins and a shield with zero rune grades. This does not measure every serpent call, physical phone handling or narration quality. The static build passed with ALLOW_MISSING_VOICE=1. There were no src diagnostics. The full type check still reports errors outside src.

The fresh bot finished 3/3 in 55 seconds with three lives and no page errors.

### Meteoros follow-up on requests 1, 3, 6 and 8

Quick turns release the ore lock even between frames. Touching the instruments no longer consumes a jump. The sniper sight predicts movement across seams with the same trajectory calculation as the next bolt. Its dashed warning thickens before firing. The beacon sends a double pulse across boundaries without kicking itself sideways. Shields and interference preserve longer remaining bonuses. A new order rechecks towed cargo against the new word and removes unrelated freight. A previous decoy can become safe to collect. The same three waves, vocabulary, spoken lines and physical hit requirement remain in place. No new voice lines.

The isolated physics checks passed 100 seeded flights, four moving intercept cases and both cargo transitions. Chromium and WebKit passed 120 touch scenarios. The 60 campaigns covered ten levels with 312 correct credits, zero wrong answers and level-one times of 64–70 simulated seconds. The live bot finished 3/3 in 63 seconds with three lives and no page errors. The standalone Meteoros preview started the matching first word recording at widths 1280, 390 and 844, accepted an aimed shot and restarted level ten. This does not establish physical phone handling, every audio cue or legibility for every word. The static build passed with ALLOW_MISSING_VOICE=1. TypeScript reported no src errors and still reports diagnostics outside src.

### Vuelo follow-up on requests 1, 4, 6 and 7

The drum pulse used to oppose some opening signs. Breathing gates now use one waveform for their arrows, sign and physical gap. There is extra room above the minimum so the animation never stalls against the limit. The first four beats give Uno through Cuatro more playback time. The timing strip displays the accepted flap interval. At dusk the sun sets before the crescent rises. Night adds shooting stars. Dawn reverses the change.

Cracked rims and shield saves can no longer put the bird through a precision ring or award a perfect pass by recentering it. A rescue without a new flap defers the feather instead of letting gravity decide the word. The last approach gives one more wing stroke for a steep ascent. The 36 openings, checkpoint quotas, one-brush limit, medal thresholds and existing spoken lines remain.

The first simulation batch had 15 life losses across 500 completed flights. Several hit the last gate. After extending that approach, all 500 finished with two wrong pickups and one obstacle hit. Physics tests compare 10,800 points on the nine breathing gates across ten levels. A separate recovery test caught a perfect-pass counter error after the gate index advanced. It passed after correction.

Both browsers passed all 100 final touch cases including 20 flights through the gold threshold, with two night calls, one day call and the four-count. All 60 campaign runs finished with 312 correct answers, no wrong answers and level-one times of 74–75 simulated seconds. The live bot finished 3/3 with three lives in 75 seconds and no page errors. The static build passed with ALLOW_MISSING_VOICE=1. No src errors were reported. The full type check still has diagnostics outside src.

The standalone preview at widths 1280, 390 and 844 started the expected recordings for En el centro, the first feather, La noche and all four counts during level one. It also restarted after a level-ten crash. Playback checks compare encoded clip fingerprints at source start. Physical phone handling, full clip playback and voice quality remain unverified.

### Clave de colores follow-up on requests 2–6 and 8

Opening two different green letter doors drops a barrier and pushes the wolf back one step once per word. A seventh playable row fits when the turn budget grows. The wolf flashes on its last approach. The tower marker moves up or down as the result resolves. A sparse beginner bank uses available picture clues first and can reserve a translation for the final chest. Paid clues mark the answer assisted. Word selection and grading remain with the engine. No new spoken lines.

A loss used to reveal the daily answer and a one-turn retry could earn gold. Guesses now accumulate across retries in the run. Seven illustrated seals rotate by UTC date and their rims record the best local medal. A new session can still improve the rank. The number of words remains the mission quota, so a three-word run can skip a length. The local album does not sync between devices.

Nine isolated tests include seven simulated dates, a seventh-turn win and a failed daily race followed by a bronze recovery. Chromium and WebKit passed 140 touch scenarios including both of those races at all ten levels. Sixty full campaign runs finished with 312 correct credits and no wrong answers. The fresh bot won 3/3 in 45 seconds with three lives and no page errors. The standalone preview started the expected first target recording, accepted both door taps, allowed a seven-turn budget and restarted level ten at widths 1280, 390 and 844. Physical phone use and the rest of the recordings remain unverified. The static build passed with ALLOW_MISSING_VOICE=1. No src errors were reported. The full type check still reports diagnostics outside src.

### Cápsulas de Poder follow-up on cargo calls, fire control and the final gate

The previous pilot could skip deliveries, fly into the boss arena and wait for the automatic guns to open a rotating gate. Missed and interrupted orders now return with the same word. A shortfall sends couriers into the arena under spaced enemy fire. The core stays shielded until the last collection. After quota, an option recovery uses the last successful order without extra credit.

Two gates now move above and below the core at the same time. The fire pause at entry gives the word a head start. The order repeats while the lock is closed. The player aims the forward guns. A decoy flashes, breaks and reforms after 0.82 seconds. Fan and escort shots cannot choose the gate. A test caught a residual shot opening the gate at the phase change. The transition now clears that fire. A screenshot also showed an instruction covering the upper gate, so the instructions moved above the targets.

Tap AUTO to hold fire near decoy mouths and OFF to resume. Respawn and entry into the arena restore automatic fire. A compact display keeps the Spanish target visible. The first two levels label both picture bubbles on the repeat call. The landscape transform applies to each bubble, ring and item together. No new spoken lines. The six equipment slots, optional brake, destructible rings and wall missiles remain.

All 13 isolated groups passed, including the 50 fast bend runs and 110 simulated arena entries across ten levels with zero to full deficits. The 160 browser cases include 20 gate encounters where the pilot flies the approach and touch inputs deliberately hit the decoy before switching to the correct lane. All 60 campaign runs finished with 492 correct credits and no wrong answers. Level one took 80–82 simulated seconds. The build passed with ALLOW_MISSING_VOICE=1 and no src diagnostics. The full type check still reports issues outside src.

The live bot finished 5/5 in 81 seconds with three lives and no page errors. The standalone preview at widths 1280, 390 and 844 started the matching recordings for casa, castillo and silla before contact. Mouse and touchscreen pickups advanced the gun tier to two, three and four and the level-ten restart worked. This measures audio source starts for those orders. It does not verify every recording, physical phone performance or listening quality.

### Defensor · rescue and radio follow-up

A downed mutant gives the pilot one last parachute catch. The original order survives and only a safe delivery advances it. Radar marks pursuit and rescue targets. Matching pods give a coin and points, while a decoy splits into five enemies. The hunter can pursue during the last fight. Salto repeats an active order. Pulso waits for playback and has a visible fallback after 4.85 seconds for unavailable or delayed audio. No new or changed spoken lines.

The static build passed with missing voice allowed. No src type errors. The live bot finished 3/3 in 78 seconds with three hearts and no page errors. All 100 Chromium and WebKit scenarios passed across ten levels, including 20 deliberate wrong shelter retries. Ten isolated flight checks include 100 mixed flights. A separate audio queue check covers priority, missing clips and shutdown. Real pointer events and recorded clip fingerprints confirmed the shelter and Pulso in desktop Chromium and portrait and landscape WebKit. Physical phone audio remains unverified.

59 of 60 campaign attempts won. Desktop level 5 at seed 17517 lost all three hearts at 5/6 with no incorrect words or blocked inputs. Both inputs won with power on that seed and without power on seed 17518. Kept the combat risk and the original loss record.

### Rayo Violeta · town, recovery and fortress follow-up

The town now reserves a radio window and keeps all three signs clear of the banner. The first center shot chooses a roof after the call or a silent timeout. Spread fire cannot clear every building. The matching site releases an animated winged guard that intercepts bullets. A missed roof forfeits optional cover without grading a word. A recovery pickup keeps the original Spanish order across later calls. Moving markers track each opening in the barrage. A bomb shows the count cleared. Locked boss cores absorb shots, including during a change of phase. Shots keep the loadout they had on launch. No new or changed spoken lines.

The static build passed with missing voice allowed and no src type errors. All 140 browser scenarios passed in Chromium and WebKit, including 20 intentional wrong cargo retries and 40 correct and decoy roof runs. All 60 campaign attempts won with 312 correct answers. Level one took 58 to 60 seconds. Fifteen isolated checks include 100 mixed flights, both colors at ten rotation speeds, medal expiry, armor, barrage gaps, high-altitude shield pickups and closed core impacts. Desktop Chromium and portrait and landscape WebKit checked playback by matching the cargo and site recordings to the buffers started during play. Physical phone audio remains unverified.

### Alud de palabras · snowball and weather follow-up

The penguin is visible before the first shot. Freeze it to make cover, see the shield flash on impact and watch the cracks spread before thaw. Borde now marks the open end of each upper shelf. Ride through La puerta and dismount for the five-coin alcove. Chain hits leave separate flasks. All four colors work together with separate timers. Duplicate colors extend the effect to twelve seconds. The color is called once per roll, preserving the two and three hit announcements.

A boss shows the remaining burials as crystals. Weather attack order varies by room and level. Wounded final bosses on levels seven through ten widen the hail volley. The boss waits up to 1.6 additional seconds for a delayed recording and cancels its pending attack on a snow hit. No new or changed spoken lines.

Before the recovery fix, a second hit left one heart in 18 of 20 deliberate wrong crate runs. The new protection covers the retry and arming delay. All 20 retries now show the same word, two hearts and no credit. They are included in 160 passing Chromium and WebKit scenarios. All 60 campaign attempts won, with 312 correct answers and 77 to 80 seconds at level one. Fourteen isolated tests include 100 mixed runs, all 30 shelf drops, stacking and expiry, delayed and missing audio, interrupted forecasts and cover after thaw. Desktop Chromium and both WebKit phone layouts matched the recorded crate and thaw clips, with the warning starting before the thaw. Physical phone playback remains unverified.

Landscape drawing preserves character and pickup proportions over a full-width arena. The static build passed with missing voice allowed. No src type errors. The live bot finished 3/3 in 78 seconds with 3 hearts and no page errors.

### La Honda de David · tower collapse and trajectory follow-up

Each broken crystal sends heavy fragments into adjacent towers. A debris strike must break a support and the next crystal must fall to multiply the shot. Debris leaves unanswered towers intact. The material call now queues with the layout. A regular hit cracks stone and Rompe breaks it. A golden shot carries into the next layout and lets the player switch verbs in flight. A banner earns eight seconds of usable aiming time. A three-star layout pays three extra coins. The display tracks earlier layouts during the run. No new or changed spoken lines.

All 180 browser scenarios passed, including 20 deliberate wrong towers and 20 golden switches. All 60 campaign runs won with 216 correct answers. Level one took 39 to 40 seconds. Fourteen isolated tests include 100 mixed routes. Actual launch coordinates demonstrated a debris multiplier and a three-star opening at every level. This covers the first layout of each level for those two feats. Desktop Chromium and WebKit in both phone orientations matched the target, material and selected verb to the recordings that started. Physical phone playback remains unverified.

Landscape drawing preserves crystal and projectile proportions over a full-width arena. The static build passed with missing voice allowed. No src type errors. The live bot finished 2/2 in 39 seconds with 3 hearts and no page errors.

## Gemas · star placement, timing and rescue

The old direction rule used turn parity even though most stars spawn on even turns. Levels 4–7 now check the exposed colors on both sides and alternate when either side works. Levels 8–10 show the wait command, then ¡Ahora! after the call or a bounded visual fallback. The instruction stays above the controls during attack warnings. A well-placed or timed star must itself break a matching group to earn two shield and 150 points. The existing word targets still govern Spanish progress. Replacing a piece expires queued audio. A fast drop gives the queued color call up to 0.32 game seconds to start. Attacks and lateral steering continue. The banner remains visible if the audio queue takes longer. Recorded speech can still be delayed by another call.

Cycle through learned rival calls and spend one each match. The right invasion call now sends the attack right. Giant mutations change the color of an actual slab column. A tournament run lost match three with a rescue unspent. After the normal last chance, a saved ally now clears the tallest column on overflow. Frozen counters resist that rescue.

No new lines. The standalone build was missing the existing ¡Ahora! clip. Added it and included all 16 computed placement, timing and emergency cues in the arcade audio audit. Verified nine target and command playback sequences by matching the audio bytes started in desktop Chromium and portrait and landscape WebKit across levels 1, 5 and 10. Physical phone playback and subjective difficulty remain open.

The latest 382 Chromium and WebKit scenarios passed, including 20 forced repeated overflows and 20 three-match tournaments. Some cases seed boards or unlocks. Tournament completion uses solve(). The static build passed with missing voice allowed. The source type filter was empty. Unrelated qa-tmp diagnostics remain.

The follow-up connects late Gemas rival timing to recorded command rates, including slow speech. Invaders now flatten substantial columns on the warned side and steal the next piece when the column is low. The model checks the frozen replacement and the untouched neighboring column. No additional spoken lines. All 382 browser scenarios passed after reducing the maximum lead delay.

## Pompas · opening spelling cue

Each new room queues the existing La luna recording behind the opening prisoner prompt. The HUD shows all four letters, distinguishes those collected and highlights the next one. The existing heart or armor reward still requires collecting them in order. No new spoken lines.

All 120 focused scenarios and 20 campaign runs across all ten levels passed. Browser playback checks matched the actual La luna clip on desktop Chromium and portrait and landscape WebKit at levels 1, 5 and 10. Phone hardware remains open.

## Selva · extra-heart milestones

Score thresholds at 5,000 and 15,000 restore a heart or bank one against a later hazard at full health. The original 10,000-point checkpoint rescue remains separate and triggers first if both are banked. The thresholds assemble spoken numbers from existing recordings. No new lines.

The physics tests checked threshold boundaries, one-time rewards, the checkpoint, and the penalty on an incorrect supply. All 100 focused Chromium and WebKit scenarios and 20 campaign runs across ten levels passed. The short Spanish number recordings were validated for availability. The new combined announcements still need a listening pass.

## Buscaminas · full daily spelling

The daily board keeps the selected word’s initial as its mine pattern and extends it for longer words. Every letter appears in reading order, including accented letters. The board still has a safe opening and uses number clues to make each length deducible. The footer shows the full spelling with spaces and punctuation and the English gloss. No new spoken lines.

An independent model solved all 572 letter-and-length combinations through visible number clues. All 140 focused Chromium and WebKit scenarios and 20 campaign runs passed. The full input route verified electrodoméstico and la responsabilidad from a constrained daily pool on all ten levels.

## Crucigrama · completed scenes

Each correctly solved entry lights its site. Checking the grid now opens an animated scene showing the completed market, farm or fortress with all solved objects and labels. Unpictured words appear on painted signs with their meanings. The central lock, optional ink purchases and Spanish grading retain their existing rules. No new spoken lines.

All 100 focused control checks passed. A separate set of 40 full routes verified all three completed scenes across ten levels in Chromium and WebKit, using both picture-backed and unpictured vocabulary. The tests verified every word was drawn before the guardian and checked full Spanish credit.

## Tuberías · spoken recovery for ordinary enemies

Every flipped enemy now calls Tres, Dos and ¡Se levanta! at the existing recovery beats. The last call starts just before contact resumes and appears on the enemy. Simultaneous cues share a single recording. Queued warnings expire on a kick, a replacement recovery cycle or a new wave. The existing late-kick double score remains available. The last chapter now starts its warned headwind before its valves open, so even a fast clear takes place in the storm. No new spoken lines.

The focused suite passed 106 browser cases, including physical-input quake scenarios on three level layouts and chapter probes across all ten levels in Chromium and WebKit. All 20 seeded campaign runs passed. The independent model covered ordinary-enemy countdowns and obsolete cue removal at all ten levels.

The completion bot won 6/6 in 80 seconds with no page errors. Desktop Chromium and portrait and landscape WebKit started the exact three archived recordings in order without overlapping playback of the countdown clips. This check matches recorded audio bytes at playback. A physical phone and pronunciation listening pass remain open.

## Burbujas · armored bubble whisper

The first armored hit exposes the crack, shows Otra vez and plays a softer, breathy version of the existing recording. One match emits one cue even when several anchors crack. The second hit breaks them. The crack action gives no Spanish credit and still exposes the damaged bubble’s catch hazard. No new spoken lines.

All 254 focused browser cases passed, including 20 first-crack and second-hit tests in Chromium and WebKit. Twenty seeded campaign runs passed. Desktop Chromium and both phone-sized WebKit orientations played the derived buffer with the original duration and one quarter of the original signal energy. Human pronunciation and perceived whisper quality remain open.

## Conecta · cable width and single-use river bridge

A label with at least seven Spanish letters uses two adjacent cells on each step across all towns. Bridge towns size their streets around both cable widths, including the full two-by-two deck when both cables are wide. Some early river towns grow when their words need more room. The 9×9 finale has eight circuits and a single bridge. The named upper cable passes once before the deck folds and leaves that cable over the blue underpass. Wrong cable approaches break the planks. Returning to the authorized source can reopen the crossing after a cut so a damaged run stays solvable. No new spoken lines.

The rail update transfers compatible street boundaries without pinching a wide wire. Starting another wire no longer shortens the existing protection after flood damage. The model verified 1,344 layouts. All 256 finale width combinations fit with the required coverage and one bridge. Trusted two-contact input completed both routes and awarded the pair bonus in portrait and landscape Chromium. Physical phone testing remains open.

All 402 unique Chromium and WebKit cases and 20 landscape campaign runs passed. Two WebKit page-load timeouts in the long batch interrupted the run before a scenario started. The remaining cases passed in fresh processes, and the runner now starts a new browser for each mode.

## Columnas · color calls during cascades

Each wave lists its matched Spanish colors beneath the well. Color clips now use the radio's ordered reward queue. A new target word keeps priority. Every distinct hue from each wave enters the queue, including a hue that matches again in the next drop. The board and controls continue while the calls play. No new spoken lines.

A four-wave fixture followed by a second drop previously played only one of the six expected color clips in both browsers. The new probe matches the audio buffers to the five original recordings and waits for each source to finish. All 120 expected clips completed in sequence across ten levels in Chromium and WebKit. The slow setting played at 80%. Both browsers also completed the level-ten probe from the standalone preview on the local network. All 520 interaction probes passed. The standard bot finished 10/10 with three lives in 35 seconds and printed no page errors.

The first 60 campaigns included one level-ten landscape loss at 18/18 Spanish credits, before the guardian began. All 120 follow-up campaigns cleared, including three full replays of the original seed and settings. The initial loss remains in the evidence, with its cause unconfirmed. These runs did not use a physical phone.

## Comando · escort warnings and threat bearing

Rescued scouts, carriers and gunners identify off-screen patrols, aircraft and crate ambushes. The ally points at the actual source with a glowing arrow that follows it into the playfield. Aircraft now descend into view and rear attackers enter from the left. Shots can intercept the rear attacker at its current position. Retreating couriers do not trigger warnings.

The cue uses the existing “¡A la izquierda!”, “¡A la derecha!” or “¡Arriba!” recording. Lesson prompts retain priority and stale cues expire when their threat is gone. The first timing test found that a valid warning could expire as its ally left. The final version follows the threat's lifetime after the request. No new spoken lines.

The physics suite covers the three directions on all ten levels, all ally roles, aerial entry, rear interception and cancellation at the fortress. Chromium and WebKit passed 180 interaction checks including actual rescues in portrait and landscape. Twelve browser replays confirmed complete directional recordings while the scene advanced. Both browsers also completed a landscape playback check from the standalone preview. All 60 campaigns cleared with 648 Spanish credits and zero wrong grades. The standard bot finished 7/7 with three lives in 72 seconds and printed no page errors. The browser checks did not use a physical phone.

## Gemas · audible fast drops

The opening star landed silently in the baseline when its clip response was delayed. The radio now decodes the queued cue while the current lesson word plays. A fast drop lights the star and waits for that star's actual audio onset. Steering stays live. A missing recording releases the drop, and the visual fallback expires a stalled cue after at most 1.9 game seconds. Holding a different piece also expires the old call. A tap during the short spawn animation now buffers one drop.

The first long-wait version exposed a late rival-pressure loss and a tournament loss. Existing incoming rows still forecast and resolve, but the rival cannot accrue extra moves or new attack pressure during the audio wait beyond the original short grace window. Ordinary pairs keep their fast drop and the sprint clock still runs. The existing placement, timing and grading rules still decide the outcomes.

The previous “¡Ahora!” recording was transcribed as a different word in two decoding passes. The manifest now uses the already shipped “ahora” clip, which matched the expected Spanish in both passes. The text remains “¡Ahora!”. There are no new spoken lines or audio files. This is local speech-recognition evidence. A full pronunciation review and physical phone playback remain open.

All 382 interaction checks and 60 full campaign runs across all ten levels passed. The final campaigns recorded 840 correct Spanish answers, zero wrong grades and full guardian clears. Testing includes an intentional wrong choice in separate recovery probes. Twenty-eight real playback checks in Chromium and WebKit measured the cue starting 539–834 ms before impact. Those runs covered both orientations, a delayed response, the timed “¡Ahora!” cue, Rayo and the standalone preview. Six blocked, late or replaced-cue checks completed the drop with no stale recording. Twelve Comando and Zona campaign probes also passed with the shared corrected recording.

The standard Gemas bot finished 10/10 with three lives in 38 seconds and printed no page errors.

## Píldoras · timed virus actions

The baseline left a red virus stationary before the first capsule landed. Each bottle now has its own clock, including unattended wards and the rival's bottle. Red viruses hop into supported spaces from level one. Yellow viruses split from level three, and blue viruses freeze settled capsules from level four. The board marks the destination and shows a countdown. The existing Spanish calls identify the action, and a red hop animates between the two cells.

A capsule can land in another lane while the clock runs. A planned action cancels if it would interfere with the moving capsule, if its source has been cured, or if it would disturb a pending ward alert. The clocks try again when space is available. The prescription and hazard rules are unchanged. No new spoken lines.

Sixty model fixtures covered both gravity directions. All 110 browser probes covered movement before the first drop, unattended rooms, overlapping drops and clear neighboring lanes. The existing 354 interaction scenarios and 60 campaigns also passed, with 840 correct Spanish answers and zero wrong grades across the campaigns. Actual speech started before the red, yellow and blue actions in six Chromium and WebKit checks. Both browsers also passed the level-ten freeze check in the landscape preview. The standard bot finished 10/10 with three lives in 34 seconds and printed no page errors. Physical phone play and a listening review remain open.

### Aventura finish and boot impacts

The flag banks ten points per spare second once. Larger balances transfer quickly, then the last ten seconds count down in Spanish and credit the visible total one second at a time. The countdown follows ¡Llegaste! and ends at cero. The record and coin payout retain the full total. The finish panel replaces the running clock and closes the equipment controls. The countdown uses the existing recordings, including the newly referenced cero. There are no new recordings.

Boots give both a successful contact stomp and a ground pound a second impact. Two expanding rings, separate sound cues and a second hit make the timing visible and audible. Only the second hit reaches additional ordinary enemies. Walls shield enemies on the other side, and word targets and armored enemies follow their existing rules.

All 128 Chromium and WebKit stage runs cleared across the 32 stages. Separate checks covered 320 control scenarios, 256 route and remix cases, and 25 physics checks. Live playback on stages 1, 10, and 32 started and completed every number in order in both browsers. Stages 1 and 32 also passed in the landscape preview. The first audio test exposed a skipped number when the arrival call was still queued. Waiting for the arrival recording fixed it. The standard bot finished 3/3 with three lives in 55 seconds and printed no page errors. Physical-phone play and a listening review remain open.

### Deletrea chamber recordings

Each split chamber now announces its recorded section and repeats that section when the player taps the slots. A separate cue preserves the current syllable when a letter hint is also queued. Leaving the chamber invalidates the old cue. The echo door keeps its directional full-word listening challenge and reads the first syllable after the correct door opens. Word grading, the existing syllable divisions and the timed hazards retain their rules.

The current deck admits 4,964 vocabulary entries. All 13,843 occurrences of split sections resolve to 1,191 distinct recorded cues. This pass added 1,091 recordings and reused the other 100. Every new clip decoded successfully. Browser tests verified automatic and replay requests for the three sections of **moneda** on every level. Six real-time Chromium and WebKit cases confirmed that the recordings started and completed in order. The separate **camino** replay passed in both browsers on all ten levels. The clips still need a pronunciation listening review.

The two browsers passed 56 chamber, vault and floor interaction cases and 40 campaign runs across all ten levels. Both browsers opened the standalone preview at levels 1 and 10 and found the new recordings. The standard bot finished 8/8 with three lives in 72 seconds and reported no page errors.

<details>
<summary>New Deletrea spoken lines</summary>

```text
ab ac ad adq ais alg alq alz am an ang aq ar arq
as asq at au aunq aus bac bai bal bam ban banq bas bau
bel ben ber berg bes bi bia biar bier bil bin bio bir bis
biz bién bió bla blan blar blas ble bli blia blio blo bloq blor
blu bló blón bo bom bon bor bos bosq bot bra brar bre bri
brien bril brin brio brir brión bro bron bru bró brú bu bue bui
buir bul bum bun buq bur burg bus by bá bár béis bó bón
bú bús búsq cac cai cal cam can cap car cau caz ceg cei
cel cen cep cer ces cha cham chaq char chas che chen cheq ches
chi chis cho choq chu chí chó chón ci cia cial cian ciar cias
cie ciem cier cil cin cio cir cis cit ciu cié cién ción cla
clar cle cli clien clis clo clu cluir clá clí co com conq cons
cor cord cos cosq cre cres cri cria cris cro cros cru crá cré
crí cró cua cualq cuan cuar cue cuen cuer cues cui cul cum cun
cuo cur cuán cá cál cán cáp cár cás cé cén cés céu cí
cír có cóc cón cóp cú dac dad dal dan dap das del dem
den der des dez di dia diag dian diar dic die dien dies dig
dio diq dir dis diá dián dió diós do doc doq dor dra dral
drar dras dre drez dri drie drio dro dru drón du dua duc due
duen duer dul dum duo dé dén dí dín dón dós ek em eq
er esq ex exq fa fac fal fan far fe fec fei fen fer
fes fi fian fiar fie fies fil fir fla flar flau fle flic flo
fluen fo fom fon for fra frac frag fran franq fras fraz fre fren
fres fri fria friar frir fro fron fru frá frí fu fue fuen fuer
fun fur fut fá fé fí fín fó fón fós fút ga gal gam
gan gar gau gen ger ges gi gia giar gil gim gio gir gis
gión gla glar gle glo glu glés go gon gor gos gra grar gre
gri grie gro gru grue grá grí gu gua gual guan guar guas gue
gui gum gun guo gur gus gé gí gó gón gún güen ha hal
ham has he hec hei hem her hi hie hier hig him hin his
ho hoc hog hom hon hor hos hu hue huel huer hun huér hués
há hé hér hí hú ig im in ins is ist izq ja jal
jan jar jau je jem jen jer jes jez ji jil jo jor jos
ju jue jug jun jus juz jér jín jó jón jú key ki kios
ky la lac lag lahi lahu lai lain lal lam lan lar las lau
le lec lei lem len ler les let ley li lia liar lie lien
lig lim lin lio lir lis liz lió llan llar llas lle lleg ller
lles llet lli llu llue llón lo loj lon lor los loz lu luar
lud lue lum lun luq lus lá lác lám lás lé léc lén lí
lín líq ló lón mag mai man mang maq marq maus me men mer
mez mezq mia miar mic mie miem mien mig min mio mir mix miér
mión mo moi mol molq mons mor mos mosq mu mue muer mul mun
mur mus má mán máq már mé més mí mó món mós mú mún
mús naf nal nan naq nar narq nas nau ne nec nel nem nen
ner nes net neu ni nia nial nie nien nio nir nis nix nión
noc nom nor nos noy nu nual nuar nue nues nun nus ná néc
nés ní nín nó nós nú ob obs oc ol om on op or
orq os pa pai pal paq parq pas pau pec ped peg pei pel
pen peq per pes pesq pi pia piar pier pin ping pio pir pis
piz pié pión pla plar plas plau ple pli plio plir plo plu plá
plás pol pon poq porq pos pra prac prar pre prehis pren pres pri
prin pris pro prohi pron pru prue prác prés prín pró psi psiq pu
pue puer pul pun pués pá pán pár pás pé pén pér pí píl
pó pól pón pós pú púr qui quie quin quios quí ra rac ral
ram ran rar ras raz re rec rei rel ren reng rep req rer
res reu rez ria rial rien ries rin rior rios riq rir ris rit
riz rió ro rom ron ros rra rral rran rrar rras rre rrec rrer
rres rri rrien rries rril rrio rrir rris rro rror rroz rrua rrui rrum
rrup rry rrá rrí rró rrón ru rue rug rui run rup rus rá
rác ré rén rés rí rín rís rón sar sas sau se sec seg
sel sem sen sep seq sex sey sia sias sie siem sien sies sig
sil sim sinq sio sis sión so som son sor sos sua sub sue
suel suer sul sun sué sá sánd séis séq sés sí sín só sú
tac tad tal tam tanq taq tar tas tau tec ted tel tem ten
teq ter tes tex tez tia tial tie tiem tien tier tig til tim
tin ting tio tiq tir tis tión tle tol ton top toq tor tra
trac trai tral tram tran tranq trans trar tras trein tri tria tric trin
tris triz trián trión tro trol trom tron tros tru truc true truir truo
trá trái trás tré trés trí tró tsu tual tuar tud tuer tui tuir
tum tuo tur tá tál tán tás té tén tér tí tín tó tón
ue uel ues ui uia uie uien uier uir uis ur us ué ués
uí vai val vam vaq var vein vel ves vi via viar vic vie
viem vien vier vil vir vis viu vió vión vo vol vor vue vuel
vá ví víc vín whis wich won xa xac xe xi xis xión xí
yar yas yec yen yor yu yus yús za zan zar zas zo zom
zon zu zue zum zur zá zás zó zón zú á ág ál án
ár ás é í ín ír ís íz ñal ñan ñar ñe ñez ñil
ñir ño ñol ñor ños ñue ñí ñón ó ón ú úd úl
```

</details>

### Frases transmission duels and mission clock

Frases now shows two live sentence desks. The rival places their own crates one at a time, transmits their completed Spanish order through the right audio channel and calls a patrol. Finishing first steals the rival's next available crate. A stolen opening verb blocks the rival for six seconds, and a later tile delays them for 3.5 seconds. The incomplete rival sentence carries into the next order until the missing crate is replaced. Word credit still follows the rescue or escape action.

Replay costs two mission seconds on beginner stages and three on later stages. The displayed clock runs through assembly and field execution. Expiry costs one life and restores the same order with a fresh clock. Correctly assembling an order can now trigger a swap just before the crew moves. Select both misplaced words within seven seconds to repair it. Later stages reveal the pair near the deadline. Existing mid-build sabotage and the rescue, voice-input and convoy paths remain playable. Unrepaired sabotage is a hazard and leaves the Spanish grade unchanged. This pass reuses the existing recorded lines, including the rival orders. It adds no spoken text.

Chromium and WebKit passed all 40 campaign runs and 128 mission, rank and verb-card scenarios. Focused checks covered the exact replay debit, correct and incorrect repairs, expiry, the rival's patrol, the two theft delays and the unfinished board carrying over. The standard bot finished 11/11 with three lives in 70 seconds and reported no page errors. Four preview cases identified the original and rival audio buffers and confirmed that the original line ended before the rival line began. Physical microphone recognition remains open.

### Bandejas day clock and customer reputation

Ordinary service, wave changes, inspection and the festival now share one two-minute day. The clock stays visible during purchases and price offers. Closing cancels a pending drag. A sale completed before the deadline keeps its credit and stops the clock for the recap.

Spoiled goods upset the receiving customer and cost 20 reputation and one heart. The ticket stays open and the refusal is a hazard, so it does not grade the Spanish word. A walkout costs eight reputation. Lower reputation reduces sale proceeds, and every three consecutive clean sales restore five points. Compost pays for disposing of aging stock without upsetting a customer. The clock, the reputation meter and the customer reaction use on-screen text and the existing fresh and spoiled recordings. No new spoken text.

Nineteen model checks passed, including exactly 120 game seconds, a drag interrupted by closing and a successful last sale before closing. Chromium and WebKit passed 180 interaction scenarios and 40 campaigns across all ten levels. Six offline preview checks completed a sale with browser input in portrait, landscape and desktop layouts. The standard bot reached 36/36 with three hearts in 82 seconds and reported no page errors. Physical-phone play remains open.

### Bloques piece techniques and excavation clues

Rotate now tucks the square sideways under an overhang when both its starting and destination positions are supported. The square keeps its orientation, earns a shield and counts toward Maestro. The full bar turn still removes a masonry row, the T spin slows the well, the S and Z flips chip armor on their respective sides, the L and J hooks thaw ice and the cross earns two coins. Three distinct techniques unlock triple line scoring. The landing banner names the technique and the impact shows where it happened. Spin rewards and excavation never grade a Spanish answer.

The mine can mirror its terrain, and Excava can bury a treasure at different columns. The sign and its recording guide the falling piece with izquierda, derecha or El tesoro está abajo, depending on its column. The first free excavation in Excava clears a row beneath the treasure. Removing the treasure row awards eight coins once and removes its sign. This pass reuses the existing calls and adds no spoken text.

All 24 model checks passed, including legal and blocked square tucks, mirrored effects, treasure payout and all five modes across the ten stages. Chromium and WebKit passed 240 interaction checks and 40 campaign runs. In six standalone preview checks, each directional recording completed after the active vocabulary clip. The standard bot finished 10/10 with three lives in 39 seconds and reported no page errors. Physical-phone verification remains open.

### Historical upgrade closeout · 21 December

The closeout tracked 28 partial implementation items. The changes resolve all 28, counting equivalent requests under both original list numbers. Pronunciation, timing acceptance and the final 55-game regression still apply to the updated collection.

Frases microphone recognition, Parejas sharing and Conecta multitouch are separate physical-phone checks. The Bandejas wrong-delivery life penalty follows the explicit learning contract and remains a recorded conflict with the earlier suggestion.

### Voice evidence still outstanding

The standalone arcade audit matched all 2,169 currently required clips to their embedded recordings. Before the Deletrea addition, the pronunciation ledger recorded a verified status for 215 of 1,074 lines and a fallback status for five. The other 854 had no corresponding entry. An independent transcript screen checked those 1,074 files and found 739 text matches after normalizing punctuation, accents and numeric equivalents. The other 335 are flagged for listening, including 152 lower-similarity results. The 1,091 new Deletrea segments have separate phoneme and decoding checks. Transcript matches measure intelligibility. Pronunciation and in-game timing still require listening and interaction checks.

### Regression follow-up · 21 December

Invasores now projects a countershot's landing lane on the floor and uses the same trajectory for its guided dodge. A seeded snake countershot costs one life if the ship stays in its path. Evasion preserves both the life and the repair order. Ladrillos now calculates the time needed to reach the returning ball before sending the paddle back to its supply. The far-wall fixture checks the bounce and ensures the supply remains ungraded.

The game radio holds its queue until a fallback recording or device voice finishes. The queue test triggers a missing clip, starts a lesson and an auxiliary call while it is speaking, and checks that the lesson gets the next slot without overlap.

Barriles's “¡Ahora abajo!” and Columnas's “Hielo, agua” reuse the same two phrases and asset keys. Their audio was rebuilt from independently verified vocabulary recordings. Both replacements transcribed as the intended phrases at 88%, 100% and 108% speed. There are no new spoken lines. Human listening, phrase deliveries in live play and the other flagged recordings remain open.

### Rendering audit · 21 December

Tile bevels and award effects now reuse their canvas gradients. Rotation and translation preserve the mobile drawing aspect, so flashes, fragments and labels can reuse it through nested transforms. The audit compares the previous preview with the updated canvas under the same eight-burst load. Across 550 landscape WebKit stages and eight sampled paints each, linear gradient calls fell from 102,880 to 11,088, radial gradient calls from 35,360 to 160, and transform reads from 1,814,024 to 429,912.

The transform fixture compared rotated draws at three aspect ratios and matched every pixel in Chromium and WebKit. Four full-scene comparisons captured failure feedback in Cápsulas and overlapping bursts in Bloques. Two screenshots were pixel-identical and two differed by one pixel each. Each of the 55 final boss encounters reached phase three in landscape WebKit. All 660 frame intervals sampled there were at or below 20 ms. This audit measures shared paint work and short browser frame samples. Sustained frame rate and touch responsiveness on an iPhone remain open.

Use the frame-budget audit with MODE=paint to count allocations from the canvas APIs. The default mode measures animation-frame intervals during play. PROFILE=landscape selects phone-sized WebKit. Use PHASE=final LEVELS=10 to sample the third phase of each final boss. [Frame-budget audit](../scripts/qa/audit-frame-budget.cjs)

### Clave de colores · ten distinct vaults · 21 December

Green letter positions open keyed passages along different courses. The first tap sends the pilgrim through safely and pays the original door coin. While the pilgrim is moving, tapping the same door or the door control on gold earns that vault's reward. A red rush costs a coin in the first seven vaults and a heart in the last three. The spelling and its progress stay in play. Each vault has its own route profile, architecture and ward rhythm. The rewards change from coin caches to a free recording replay, trap clearance, a ward, a wolf setback, a new letter clue and a clear bonus.

The stable keyboard, deduction colors, same-word retries, seven daily seals and the existing guardian remain. They retain the rules needed to read and complete a Spanish deduction puzzle. The replay and revealed-letter perks mark the attempt assisted. There are no new spoken lines.

The model checked safe travel, green and red rushes, all ten reward branches, and preservation of the same Spanish target through ward mistakes. Chromium and WebKit passed 180 portrait interaction checks and 40 landscape rush checks. Three stage profiles covered the ten normal levels in both browser configurations, including a restricted word pack and use of a Super. Physical touch timing and difficulty remain open.

### El Ahorcado Amable · ten bridge courses · 21 December

Completing a Spanish word builds a span. The scene then gives the full canvas to a crossing the player completes with jumps and landing corrections. The ten stages use different ledge layouts, motions and wind. Reaching the bank earns the local coin, rope or tide reward and unlocks the next span. A fall costs one heart and returns the player to the last ledge. It does not grade a word again. The landing hint belongs to the crossing and leaves the Spanish grade alone.

The original clue categories, coin and rope economy, word families, wager for solving the full word, same-word retries and the blind final word still run. The Pilgrimage guardian still follows the final span. There are no new spoken lines.

The model covered all ten courses, 100 mixed speed and level runs, and a missed jump after a passed checkpoint. Browser checks covered 160 portrait interactions, 60 landscape interactions and 60 campaign attempts across three profiles. The all-stage sweep on this build found a Columnas level-ten loss after full Spanish progress, before the guardian. Both focused Columnas replays passed. A separate Pompas level-seven touch loss reproduced on replay. Physical iPhone timing and owner acceptance remain open.

### Pompas de luna · level-seven recovery · 21 December

A hit now moves the player to a mooring clear of floor patrols and removes nearby sparks at the landing. Aiming lines and projectile trails show when and where enemies will fire. The hit banner names the hazard. The guide keeps firing distance and moves away from an imminent collision instead of chasing a creature at close range while the bubble reloads.

The original word, prisoner, moon shelf, chain scoring, spelling pickup and guardian rules remain. The hit uses the physical life penalty and leaves the Spanish grade untouched. No new spoken lines were added.

A controlled level-seven model varied the three possible target-carrier positions across six rooms. It cleared all 729 orders with the fix, up from 630. Chromium and WebKit verified the retry and unchanged Spanish target in portrait and with the actual on-screen controls in landscape. All 60 campaign attempts across the ten levels and three profiles passed.


### Tuberías y Tortugas · ten pipe routes · 21 December

The original wave arenas used the same two shelves in every course. The higher shelves were mostly enemy paths, and the player could stand on them during the coin race only. Each course now has its own pipe deck layout and a separate drawn landmark in the background. A pilgrim can enter an opening, land on a higher deck, then use Down to return to the channel. Enemies enter through valves attached to each deck and fall through openings. A regular bump affects the occupied plate, while the existing strength perk reaches the next deck.

Later calls send the named creature through the higher pipes. Flip it by hitting the top plate from below, then follow it down for the kick. A correct kick after that maneuver earns a route reward such as a POW charge, coins, a strength burst, a reserve, a shield or a thaw. Walking over a falling shell on an upper deck cannot grade a word. The upper bump gives no credit on its own. The original coin race, six chapters, wrong-word retry, ally and Spanish announcements remain playable. No new spoken lines. Course names and perk badges are visual.

The model checked both deck climbs on every level, shell falls through a gap, all ten reward payouts, recovery audio callbacks and 100 shuffled campaigns. Chromium and WebKit checked travel, drop, the partner, weather, a named kick, wrong-word recovery, grouped calls and the six chapters. The portrait interaction suite recorded 126 results. An additional 20 landscape cases reached and dropped through the deck using the touch controls. Forty seeded desktop and mobile stage runs finished at full Spanish progress, including the three-phase final and the landscape Super path. Before and after screenshots cover all ten openings. Physical iPhone touch and sustained frame rate remain open.

The full build passed 1,100 automated campaign runs for the 550 stages in desktop and portrait layouts. The standalone file also opened every stage in Chromium and WebKit and preserved a live stage through both rotations in each game. Its 2,169 required audio assets matched their embedded clips. Tuberías's quake recovery recordings played in order without overlap in the desktop, portrait and landscape checks. These are timing and playback checks. Pronunciation still requires listening.


### Cumbres de jade · ten routes and 24 peak maps · 21 December

The baseline used two jump layouts for the whole campaign. Ten routes now have their own illustrated terrain, staggered tile positions, support beams and breaks in the jump paths. Their two or three peaks use different maps. Each peak starts with a connected path to every stone. A blue rune gate blocks a shortcut before the first correct rune. The rune reconnects that jump in both directions and leaves the marked broken seams out. A red edge still drops the pilgrim and costs a heart without grading the word.

Each first correct rune adds a local reward to the existing freeze and shield. Examples include extra freeze time, a restored escape disc, a charge that deflects one ordinary falling ball and a timed brace that keeps fragile tiles lit. The last route combines a spare shield, a disc and eight seconds of protection against fragile resets after the thaw. The second rune on a peak still freezes enemies but does not give another local payout. The original twins, serpent tells and counter-jumps, two escape discs, green-to-gold rule, tally and word retries still run. No new spoken lines. The names and perk badges are visual.

The connectivity audit found a disconnected stone in the first draft of level eight. After the fix, all 24 production maps were connected with their gates closed, and each tested shortcut opened only on a correct rune. The model checked ten local perks, 1,200 seeded campaigns, and 160 first-rune and retry routes. Chromium and WebKit passed 160 portrait interaction cases and 20 landscape shortcut cases. Forty seeded desktop and mobile progression checks included the final guardian and the landscape Super path. The standalone recordings for the twins played in all three browser layouts, with the frozen-partner reward and no extra word credit. Physical touch and pronunciation listening remain open.

An earlier regression run recorded one loss in Barriles level one on portrait after all seven Spanish credits and before the guardian. Barriles was outside this change. Reproduction and diagnosis are tracked in the next game audit.


### Vigas y Barriles · ten scaffold routes and collision audit · 21 December

A portrait campaign lost its last heart after earning all seven Spanish credits and before the guardian. The focused replays showed a cluster of late-climb hits while jumping high above the third deck. An isolated replay cost a heart when the barrel stayed on the next girder up. With the fix, the same replay preserves the heart. Dropped barrels can still hit the player once they enter the player's deck. On that deck an incoming barrel shows a jump marker. Damage displays its cause using the existing hazard phrases.

Each of the ten yards has its own deck elevations, ladder anchors, lift locations, alternation of safe alcoves and marked escape exits. During the last climb the pilgrim moves with a swaying ladder and can catch a rung while finishing a jump. The first correct prize in each chapter earns the yard's perk, such as extra time, a belt brake, a patched beam, a ward or time to cross a collapsing deck. The eight bolts, two lift transfers, chapter badges, supplies and named-prize retries remain in play. No new spoken lines.

The comparison varied prize positions over the same 500 seeds. The previous scene finished 499, with 93 high-jump hits on the third deck of the last climb. The revised scene finished all 500 with none of those hits. Other hazards remained active. Chromium and WebKit passed 80 portrait and 40 landscape checks through the joystick and action buttons. The portrait set included the complete lift, rivet and escape sequence at each level. Forty additional progression runs included the level-ten final guardian and the landscape Super. Before and after screenshots cover every yard. Physical iPhone touch and human audio acceptance remain open.


### Aventura del Peregrino · 32 opening routes · 21 December

All 32 maps already had different full courses. The first 24 columns were identical. Each level now has a distinct approach with its world's ridge shape, chest heights and two authored opening obstacles. Lake levels introduce stepping bridges and airborne routes. Snow levels ask for gap timing on slick ground. The desert has pipe and gap combinations. Castle, night and cave levels mix low sentries with steps, bridges and airborne patrols. The workshop, slide, spring yard and later Spanish supply sequence still work in their established order.

The first correct supply earns the approach's local favor as well as the usual equipment. These include extra current or spring time, a ward, a spare provision, a torch in the wardrobe, temporary traction or a map. Each route's favor is paid once and adds visual feedback. The flyer sign uses the existing Pájaro recording. There are no new spoken lines.

A live spring-yard test found that the fifty-coin announcement could take the radio slot before the Alto cue. Coin and life rewards are still granted on the correct bounce. Their milestone announcement waits until the spring sequence ends, so Alto can play while the player can still act.

Both engines reproduced a level-21 loss on the first pass. The guide was jumping into low flyers along the route. It now uses a projected takeoff path and can wait before a gap while the flight clears. The two affected runs cleared on replay with full Spanish progress. They still recorded physical contact. The same damage rules apply to all players.

The production map audit checked 32 unique approaches and 32 different opening obstacle sequences. Chromium and WebKit passed 128 manual-input opening checks through the on-screen joystick, Jump and Run in portrait and landscape. Another 128 seeded campaign runs reached full progress across the 32 levels, including landscape Super use. A 96-case regression checked slide, shop wind, patrol damage, time expiry, the high-jump cue and the eight-spring life reward. Before and after screenshots cover all 32 levels. Physical iPhone controls and human pronunciation review remain open.


### Gemas Rompedoras · ten starting arenas · 21 December

The original player board opened on a flat stack of two, three or four rows. Every rival began on two flat rows. Each arena now starts both sides with a different formation. Low ledges, split stacks, tall central crystals and covered approaches change where a pair can settle and when a large group can break. Some arenas start with frozen cells off the marked lane. Their existing thaw rules still apply. Each arena also has an illustrated relief behind the playfield.

Matching the current Spanish supply charges the breaker. The first charged breaker to clear its own group in the marked lane earns the arena's favor. It can reinforce the shield, add charge, delay the rival, thaw counters, steal part of the rival charge, send fire or earn a rescue. Merely charging or clearing with an uncharged piece leaves the reward available. A wrong word still costs a life and keeps the same word. The rival attacks, counter reflection, sprint, tournament, recovery, hold and diamond rules remain in play. There are no new spoken lines.

The model verified ten unique opening profiles on each side and a legal first break in every marked lane. Chromium and WebKit passed 422 portrait input scenarios and 80 landscape scenarios. These included a wrong-word retry, an uncharged break, the first charged break and the timed color command. The reflection fixtures now build their own fixed forecast test bed because the live starting stacks are deliberately different. The existing referee rules and reward remain in the reflection test. Before and after screenshots cover all ten arenas. The standalone file retains every required audio asset. Six recorded color cues began 541–834 ms before the corresponding drop landed. Six separate late, missing and replaced cue tests completed without playing a stale instruction or awarding Spanish credit. The full automated campaign passed all 1,100 runs across 550 levels. Physical iPhone testing and human pronunciation review remain open.


### Ordena el Mercado · ten belt routes · 21 December

The levels shared the same three flat belts, scanner positions and dock loop. Each market now has its own curved track, belt speeds and directions, diverter scanners, helper pickup point and surge order. The dock arrows show where parcels go at the end of each belt. Dragging, release and hit testing use the same track as the parcel drawing. The market awnings and conveyor patterns are drawn separately for each venue.

Stage a matching parcel from the marked belt, then take it out of the crate and complete the customer's correct order to earn the market perk. The perk can dry spilled lanes, cool stock, slow the belt, call the helper, restore patience or pay a higher tip. Staging and transfers do not grade Spanish. A failed customer delivery still costs a life and keeps the order due. The route reward pays at most once per wave. The inspection, wedding, timed rush, machines, truck and festival purchases still work within the original market clock.

The model checked ten belt profiles, scanner crossings, curved hit positions, dock routing and the stamped-order path. Chromium and WebKit passed 200 portrait and 80 landscape interaction checks. Forty additional seeded campaigns completed, including the landscape Super. The packing scenarios included a restricted word pool. The full automated sweep passed 1,100 desktop and portrait runs across 550 stages. Four live audio checks at markets one and ten verified that Quiero finished before the customer's item recording began. Opening screenshots cover all ten markets. No new spoken lines. Physical iPhone gestures and pronunciation listening remain open.



### Arma la Frase · ten harbor and escape routes · 21 December

The harbor used one pair of banks and three vertical crossings, with the middle crossing alternating by level. It now has ten approaches with different bridge angles, patrol arcs and sheltered sections. The dispatch crew follows the same bridge as its animated sprite. The marked optional seal opens an approach through that bridge. After a correct delivery it pays a local perk, from spare armor and coins to time under cover. A seal has no Spanish credit on its own. The perk can pay once per run. The Spanish order still determines the destination and a wrong target still retries the same order. The scope retains the existing sentence cranes, roles, assignments, rival board and five escape legs.

Each closing road has a distinct three- or four-gate route, travel rhythm and skyline. Timing those gates still follows the earlier spoken command and wrong maneuvers retain their damage and retry. Earlier stages could depend on the timed repeat to hear the order and higher ranks had no repeat. Every dispatch now plays its full existing recording at arrival. Enemy chatter waits for the active call to clear, expires after a short delay and stops being eligible when the player leaves the intercept. No new spoken lines.

The model covered all ten bridge and convoy patterns and checked red-door success and trap recovery at three speeds. Chromium and WebKit passed 40 touch paths through the rendered harbors in portrait and landscape. The existing mission, rival, rank and assigned-route checks also passed. Recorded opening orders started 116–329 ms after the Play tap in four standalone runs. A manual tuning replay began at the end of the opening recording within a 5 ms measurement margin. Screenshots capture ten harbors before and after. Real-iPhone recognition, two-finger gestures and human pronunciation review remain open.



### Cocina a contrarreloj · ten kitchens and twenty shift layouts · 21 December

The original kitchens rotated a common ladder catalog over unbroken floors. Twenty authored shift layouts now connect the kitchens differently. Openings in the walkways interrupt horizontal movement and force ladder detours. Each stack remains reachable. The sausage, egg and pickle have distinct drawn silhouettes. Falling layers and player damage retain separate warnings. The named stacks, riders, double-value crush, cascade shield and short final ticket remain active.

Stock an optional pantry, then step through all three pressure tiles of the named stack. The first successful delivery after stocking earns that kitchen’s coins, pepper, burst, stun, shield or extra falling distance. Alternate stacks still fall so the player can clear the kitchen. The first touch sweep exposed a pantry on the same tile as a pressure plate. All twenty pantry locations now use clear walkway tiles. The reward remains available once per shift and requires a correct order.

The existing order plays before the opening ingredient. Short cascade calls are held while the radio is busy. Low-priority commentary waits for free airtime, and an old cascade call expires. No new spoken lines. The model verified twenty connected kitchen graphs, ten venue favors, the prior falling-layer physics and 100 mixed two-shift campaigns. Chromium and WebKit passed 80 pantry and gap scenarios in portrait and landscape, plus 100 earlier input cases for movement, pepper and pressure plates. Before-and-after images cover all ten kitchen openings in the standalone build. Four live playbacks put the order before the ingredient recording. The short WebKit landscape paint probe stayed at 1–2 ms at the 95th percentile for its sampled frames. Physical phone performance and pronunciation still require testing.


The first full sweep also lost at level six after all six credits, before the guardian. Focused traces showed cooks running out of pepper and reserve while finishing stacks in the second shift. Pursuers now show a ring and a charge line before a grab. A cook can move away to reset that attack. Death still costs a life and leaves the Spanish grade intact. In 72 focused level-six runs from the same set of seeds, contacts fell from 38 to three and losses from three to one. The original sweep seed won in both layouts. The remaining loss had three close contacts with no pepper or reserve. The model separately verified the warning, a dodge, and an idle player taking damage.



### Campo de pistas · ten minefield territories · 21 December

The standard fields shared a single mine distribution and suggested starting cell. Ten territories now have authored hazard contours and distinct visual relief. The contours rotate between the three standard fields. Players can use the suggested opening or choose any tile. Generation still requires a safe zero opening and a proof based on visible clues, with the original fallback. The daily letter field, exact full-word spelling and mine count stay on their own path.

Touch the optional relay in the first cleared area, then follow the current Spanish call to earn the territory’s favor. The relay itself grants no learning credit. Rewards include time, echo scans in different directions, coins, a stopped clock or one shield against a physical mine. An incorrect signal spends a life, keeps the same order and leaves the relay armed. The radio serializes the correction with the active prompt. No new spoken lines.

The independent solver validated 8,640 authored starts across ten territories and three standard fields. Exposed contour cells held more mines than sheltered cells, with safe openings retained. Chromium and WebKit passed 80 relay and retry cases in portrait and landscape and 140 earlier input cases, including daily words, large glyph layouts, holds, smoke, treasure, chords and timed retries. Four live playback checks triggered a bad touch during the active recording. The correction played once at the end of the prompt, 491–550 ms after the bad touch. Physical phone acceptance and pronunciation listening remain open.



### Galería de chispas · ten galleries and twenty room layouts · 21 December

The previous layouts shared a regular post grid and three identical tool-cache placements. Each gallery now has authored walls and breaches, rotated movement routes, and different cache and exit positions in its two rooms. The first tool pair can be approached on foot without collecting the other tool or breaking a relic crate. Later passages still reward spark placement, kick, throw, and remote chaining. The original exit still requires the tool quota and clear guardians.

The first correct tool in each room also awards its gallery’s favor. Rewards include more time or carrying capacity, an extended spark, a stopped clock or a temporary guard stun. A wrong tool stays visible with the same word. Standing on it spends one life and gives the player a short window to back away from enemies. The correction waits behind the original clip. Gallery details and reward names are visual. No new spoken lines.

The model proved twenty distinct connected layouts, both opening cache approaches in every room, ten local favors and 100 mixed escapes. It also rechecked kicks, throws, remote chaining, perimeter countdown and the blocked exit. Chromium and WebKit passed 280 canvas input scenarios across ten levels in portrait and landscape, including actual spark damage, wrong-tool retries and successful favors. Four live playback checks played the correction once after the original tool call, without overlap, then collected the correct tool. Before-and-after screenshots cover the ten opening rooms. Physical iPhone behavior and pronunciation listening remain open.



### Comecocos de Palabras · twenty labyrinths · 21 December

The old labyrinths shared open horizontal halls and a tunnel in the same row. Ten territories now have authored cuts, detours, connecting passages and mixed tunnel rows across their first and second maps. Four hunter tactics, returning eyes, timed cherries and strawberries, and the six-to-four star progression remain in play. A second room still requires all dots and its Spanish quota before completion.

The first correct fruit in each labyrinth pays its local favor. Rewards include a longer reversal, wider dot collection, a ward, points or time to slip past a hunter. The wrong fruit spends one life and leaves the same signal in play. The correction waits behind the current radio. The starting shield lasts long enough to hear the first call and start toward either fruit. The player has a short window to back away after a wrong fruit. No new spoken lines.

The model verified that all twenty mazes are connected even with a single corridor tile taken out, that both fruit choices have independent routes from every walkable cell, and that all ten favors pay on a correct order. It also ran 100 complete campaigns at different speeds. Chromium and WebKit passed 280 on-screen input checks across the ten levels in portrait and landscape, including correct fruit, wrong fruit, recovery, buffered turns and reversals. In four live browser playbacks the missed word replayed once after the original word had ended. Before-and-after images cover the ten opening labyrinths. Physical phone controls and pronunciation listening remain open.



### Parejas de la Memoria · ten Solo rooms · 21 December

The Solo campaign uses ten authored row patterns, illustrated room treatments and rotating deals. The optional crest stays with its physical slot as cards move. A correct set using that slot pays the favor once per deal. Perks include a coin bonus, a freeze, a preview of hidden cards, temporary light and more time to claim treasure. A mismatch costs one life and leaves the crest available.

Word, picture and sound selections play in order. Auditioning a sound card remains free and confirming that card keeps its existing recording. Casa retains its walking path and cabinet positions. Rival, pass-and-play, sentence, daily, tower and journey modes retain their rules and layouts. No new spoken lines.

The board model checked 240 footprints. Chromium and WebKit passed 40 room interactions across all ten levels in portrait and landscape, covering an ordinary match, a wrong match and a crest payout. The core, Casa, lantern, streak, rival, tower and journey browser cases also passed. Four rapid-tap playback checks decoded both clips and measured a 3–4 ms gap between them. The collection cleared 1,144 automated campaigns across 572 stages, including all 32 Aventura routes. Physical iPhone touch and human pronunciation remain open.

The fresh level-one game bot finished 12/12 in 39 seconds with three hearts and zero page errors. The standalone preview opened 1,100 stages across two browsers and kept all 110 live sessions through portrait and landscape rotation. All 2,169 required audio keys matched embedded recordings.



### Mesa de estrellas · ten pinball cabinets · 21 December

The old tables varied three bumper centers over the same rails and cabinet art. Ten authored layouts now change the plunger exits, bumper geometry, guides and spring rails. The moving guide in the Casa del Intérprete breaks a repeating bounce. Wider rail clearance keeps the ball from settling between the Feria de Vanidades guide and the outer wall. A real flipper contact reopens the same bumper for another scoring pass.

Claim the bumper named in Spanish to light a return shot. A bounce into that lamp pays the local favor, such as a timed ball save, a magnet, a spare ball, multiball, a new star or a permanent scoring multiplier. Missing the Spanish claim costs one life and brings back the same word. The final cabinet adds the Celestial Crown. It takes three ordered ricochets to break its seals, under a sweeping bar, a pitching bar and then split angled wards. Finishing the table and the Spanish quota still precedes the Pilgrimage finale.

The tilt warnings, bank quota, skill launch, orbit, letter bank, locks, drain tallies and keyboard shortcuts remain. One thumb can flip while the other stays pressed. Releasing or cancelling one contact leaves the other intact. Table recaps queue the existing word recordings. There are no new spoken lines.

The model cleared 1,000 mixed tables at different speeds and checked every local favor and the three-seal order. Chromium and WebKit passed 320 touch scenarios across both orientations, including two contacts, launches, nudges, magnets, wrong claims and successful claims. Four standalone playback cases replayed the same word after an incorrect shot, with the new clip starting within a 3 ms measurement margin of the previous clip ending. Physical iPhone feel and human pronunciation listening remain open.

The fresh bot finished 3/3 in 52 seconds with three hearts and no page errors. Separate level-ten runs in Chromium and WebKit completed all three table seals and the Pilgrimage guardian with three hearts. The standalone file opened all 550 core stages in each browser, kept 110 live sessions through rotation and included all 2,169 required recordings.

The full sweep cleared all 1,100 core runs and 43 of 44 extra Aventura runs. The failed portrait run at Aventura level 26 took its last physical hit at five of six correct words, before the guardian. Four fresh focused replays passed, including the landscape touch case. The original loss remains open for diagnosis.



### Aventura del Peregrino · level-26 crossing recovery · 21 December

A fresh baseline replay reproduced the late loss in portrait. The runner took a flyer hit during takeoff, took ground-patrol hits and reached a pit already descending. The retake could repeat the same early jump. Ground patrols now stop at the edge of the separate flight corridor. The birds retain their motion and collisions. Their shadows and near-flight lines show the path and leave a clear ground approach.

Gold takeoff chevrons and mint landing strips mark the real banks across 114 crossings. Bridge approaches use a blue marker. The guide distinguishes a short descent from an open pit, times its takeoff near the lip and brakes in the air when it can still land on the near bank. Movement controls, gates, word credit, checkpoints, inventory penalties and loss from a fall remain active. No new spoken lines.

Across 12 same-seed comparisons, flyer hits fell from 12 to zero, pit hits from eight to zero, and ground-patrol hits from seven to four. All 12 revised runs cleared. The failing profile also cleared at the 50 percent practice pace in desktop Chromium and landscape WebKit. Seven successful crossing and retry cases per browser and orientation used the on-screen joystick and jump button. The deliberate fall spent one heart and gave no Spanish credit.

The bird warning now uses the existing `pájaro` narrator clip from the vocabulary bank. A blind transcript of that file returned “Pájaro” at 88, 100 and 108 percent speed. The older capitalized key failed all three comparisons. The spoken word stays the same. Caja, Muelle, Bala, Llave and ¡Hoyo! remain flagged for listening or replacement. The transcript test screens intelligibility and leaves human pronunciation review open.

The final build cleared 1,144 fixed-step campaigns across 572 stages. All 64 Aventura runs cleared, with 35 physical hits across the matched desktop and portrait sweep compared with 55 before the route change. The matching standalone build opened each core stage in Chromium and WebKit, retained 110 sessions through rotation and contained all 2,168 required clips. In four live audio runs, the spring cue played between the fourth and fifth contact. The replacement bird cue played after the preceding line in Chromium and WebKit. Physical iPhone behavior remains open.

The fresh level-one bot finished 3/3 in 60 seconds with three hearts and no page errors.



### Bloques de Palabras · ten workshops and the Abismo seals · 21 December

Ten workshop silhouettes and challenges sit behind the playable grid. The Patio rewards a central delivery. Muralla breaks another masonry row after a clear. Corriente stops the moving floor after a piece lands on it. Mina pays for recovered treasure. Glaciar thaws the remaining ice after an impact. Apolión turns a counter into two more hits. Eclipse reveals hidden words after a soft landing. Fragua pays a shield for a turned piece. Espejo ends the reversed controls after a reserve transfer. Correct Spanish deliveries enable the rewards. After the Spanish quota is complete, the player can earn the remaining seals through the physical feats.

Abismo adds three physical seals to its existing Spanish quota. A six-row impact raises a split masonry wall. A real row clear opens the second seal and slows gravity. A turned placement opens the last seal, clears spoil and pays for a shield. The Pilgrimage guardian follows the board objective. Excava, 40 filas, Duelo and Maratón retain their own rules and goals.

Releasing a piece over an unreachable column flashes the blocked column and keeps the piece in play. A cancelled touch also leaves the current piece available. A deliberate wrong drop spends one heart and returns the same word. No new spoken lines.

The well model cleared 1,000 seeded campaigns and isolated all nine workshop payouts and the three final seals. Chromium and WebKit passed 520 touch checks across the two orientations plus 20 desktop keyboard checks. The first Abismo strike was tested with browser touchscreen input. Both browser campaigns opened the three seals in order and finished the guardian at 18/18. Four live incorrect drops replayed the same word before a successful delivery. Six excavation recordings waited for the vocabulary clip to end. The preview kept all 110 sessions through rotation and contained all 2,168 required recordings.

All twenty Bloques runs and 1,143 of the 1,144 collection runs passed on the first try. The remaining run was Barriles level ten in desktop Chromium. It ended at 14/14 with zero hearts before the guardian. Physical iPhone play and human pronunciation remain open.

The fresh Bloques bot finished 10/10 in 40 seconds with all three hearts and zero page errors. Eight focused Barriles level-ten replays produced seven wins and one portrait loss. The portrait trace recorded Zigzag on deck three, then fire on deck two and fire on the bottom deck during the escape. The original loss and this second failure remain recorded for the Barriles audit.



### Vigas y Barriles · rescue warnings and Giant Despair · 21 December

One previous level-ten loss ended during the native climb after 14 correct deliveries. A portrait replay lost its last heart in the guardian's third phase. The native debug state had retained the preceding fire label after entering the guardian, which made that final hit look like another fire hit during escape. Updated traces record the guardian state with every physical hit.

Bomb barrels stop at their fuse point and mark the space before their counter-rolling echo releases. Fire hunters hold their ground, show the lunge direction and then commit to the attack. The warning can wait briefly behind the active Spanish recording. The visible attack proceeds if audio is unavailable. Each rescue deck now has a marked launch gate and a route-specific roller. Launches wait while the player is at the gate mouth. The descent still requires the marked exits and their jump timing.

Gigante Desesperación keeps the same three gold objectives. Falling counterweights attack the first phase. Opposing rollers cross at two heights in the second. A staggered portcullis marks a clear aisle in the last. Adjacent lanes remain dangerous. Each attack shares its geometry between painting and collision checks. The change applies only to the Barriles final guardian.

The fire cue uses the existing `fuego` narrator asset. A blind transcript matched that word at 88, 100 and 108 percent speed. The old exclamation-key recording missed all three comparisons. The spoken word stays the same. Zigzag, ¡Se cae! and ¡Salta! remain flagged for listening. No new spoken lines.

In 500 matched native simulations, hits fell from 278 to 105. All 1,000 revised simulations cleared. All 14 focused level-ten browser replays completed the three guardian phases without taking guardian damage. Chromium and WebKit also passed 160 direct-control tests across portrait and landscape. The two live fire warnings started with the full lunge warning still available and shared the voice lane with the previous recording.

The final guardian's landscape WebKit paint sample took at most 1 ms across 24 draws with overlapping effects. The sample measures the canvas paint pass. Physical phone frame rate, input feel and human pronunciation review remain open.

The complete build cleared 1,144 fixed-step campaigns across 572 native levels, including the 22 additional Aventura routes. The standalone export opened the 550 core levels on both browsers, kept 110 live sessions through orientation changes and included all 2,168 required recordings.

The fresh Barriles bot finished 7/7 in 77 seconds with two hearts and no page errors.


### Invasores de Palabras · ten sectors and the Ram of Unbelief · 21 December

The opening outpost keeps the broad front that teaches the player to slide and aim while the radio names a shelter. Later sectors have their own pair of formations, sloped or staggered ranks, march depths, countershot sequences, and shelter shapes. The faster sectors ask the pilot to exploit the gaps between rows without shooting away their cover. The sky markers, shelter details, and fleet colors change with the sector. A paused captain still holds both coordinates for two beats. The marching border follows the formation's route, so a frozen or rejoining ship cannot bounce the fleet sideways or trigger repeated descent steps.

The correctly named shelter still takes a continuous three-second repair. It now earns a sector-specific ability. The first sector extends the shield. Later repairs grant armor-piercing shots, slow or stop the fleet, clear incoming fire, push the invasion back, rebuild every shelter, speed shot recovery, or call the prize craft. The last sector pairs a piercing cannon with a longer shield and clears incoming fire. A large burst and a timed banner show the reward. Parking at the wrong shelter costs a heart and repeats the same word through the existing correction. Hazard hits never grade the word. The seventh-shot jackpot and the final survivor lock remain in play.

The Ram of Unbelief is unique to level ten. Its cannon locks the ship's position, its escort craft cross in opposing directions, and its last array sends a plasma front with two clearly marked moving openings. The hull opens hangars before escort launches and deploys six emitters for the last phase. Attack drawings and actual hit checks share the same positions. The fight still requires the existing three gold objectives.

No new spoken lines. The existing recordings for Recto, Serpiente and Rodante matched their text in the independent transcript screen. Corrective and reminder calls use the existing voice queue. Human pronunciation and physical-iPhone play remain open.

The in-game prompt now tells players to hold below the named bunker. Four live sessions in Chromium and WebKit decoded the opening order and the same-word correction, with no overlap. Each wrong stop debited one heart. The corrected stop earned one Spanish credit and the sector power. Chromium and WebKit passed 200 control scenarios across all ten levels in portrait and landscape. The sampled landscape WebKit paint pass stayed within 1 ms across 24 final-phase draws with overlapping effects. This measures browser canvas paint on the development machine.

The release build cleared 1,144 fixed-step campaigns across 572 stages. Both level-ten Invasores runs reached phase three with all six Spanish credits. The fresh Invasores bot finished 3/3 in 76 seconds with three hearts and no page errors. The standalone file opened all 550 core levels in Chromium and WebKit, kept 110 live sessions through rotation and included all 2,168 required clips.


### La Honda de David · ten terraces and the Colossus of Pride · 21 December

Each of the ten levels has five distinct tower layouts. The first courtyard teaches a clear pull and release. Later terraces raise or lower the collision surface under each tower, move towers closer together or farther apart, and vary wind direction, force and rotating shield timing. The colored ledge is the real floor for the stones and the structures. The shot preview uses the same bounce as the earned rebound stone. A trajectory that only grazes the wrong tower is no longer recommended by the guided pilot. The right tower, material-star rules, wildcard, and heavy-shard chain remain in use.

A correctly named tower still refunds the shot and now earns the local favor with a visible impact and banner. Across the ten levels those favors reveal the arc, arm a heavy or bouncing stone, calm the wind, crumble a support, extend the next applicable open-shield window, award two spare stones, arm a golden shot, strengthen shard impacts or add a shock blast. The same spoken order comes back after a wrong tower. Protected towers still resist incidental debris.

Coloso de Soberbia has a three-part finale. It throws rocks into marked craters, sends slabs down three sloped tracks and then spreads two broken shock rings from the quarry floor. The gaps in the rings provide two safe approaches. The stone guardian braces for attacks and opens a glowing fracture in the last phase. The original final-stage objectives and full Spanish quota still apply.

The material cue for wood now uses the existing recording “Siguiente: Madera”. Both previously available isolated versions of “Madera” failed the transcript check at 88, 100 and 108 percent speed. The existing phrase matched at all three speeds. No new recording was made. Queued wind and material calls expire when the active layout changes. Human pronunciation and physical phone play remain open.

The model passed 100 campaigns with varying target orders and speeds, verified the real floors and unique geometry in all 50 layouts, and produced a chain multiplier and all three opening stars at every level with real launch coordinates. It also checked the named-tower refund, the once-per-order favor, shield timing and protection of the unanswered towers.

Chromium and WebKit passed 360 portrait and landscape control scenarios, including wrong towers, golden shots, dives, splits and all three banner paths in the model. Four live audio runs identified the actual target, material and verb recordings. The clips began 2–5 ms after the previous clip ended. The final boss completed the standard route and two focused runs using a Super, including landscape WebKit. The short landscape paint sample took at most 1 ms during the final phase with overlapping effects. This measures the browser's canvas paint work on the development machine.

The release cleared 1,144 automated campaigns across 55 games and 572 levels. The fresh Honda bot finished 2/2 in 41 seconds with three hearts and no page errors. The standalone file opened all 550 core levels in both engines, kept 110 live sessions through rotation, and included all 2,169 required recordings. Browser playback preserved the active level-ten session while rotating and fired a sling shot across the full-width canvas.


### Escuadrón de Palabras · ten flight sectors and the Accuser's Ship · 21 December

Ten sectors now use different formation masks, entry directions, vertical offsets, drift and attacks from diving pairs. The missing slots create gaps the pilot can exploit. The introductory sector keeps the full formation. Every third wave remains a precision flight without incoming fire. The rescue, visible courier, order of ranked targets and freezing beacon remain in the route.

The first cargo call waits for the marked courier to finish its entry, or for the courier to be destroyed. The radio still calls the actual word on a missed or incorrect pod. A queued ordinal expires if its squad or rank changes. The same recordings for Primero, Segundo and Tercero passed the transcript screen. No new spoken lines. The incorrect pod still debits a single heart and brings the word back.

Each correct delivery now grants a sector power as well as advancing the Spanish quota. The rewards include a longer beam, five-way fire, a bullet-deflecting shield, longer armor, a spare wing ship, a fleet freeze, a charged precision pulse, a slower next load, twin outboard guns and the siege beam. A color burst and named banner mark the delivery. The mothership keeps the quota lock and has single, paired or three-lane fire with matching warnings and collisions. The tenth mothership changes weapon as it crosses two health thresholds, with a large flash at each change.

The Accuser's Ship finishes the chapter. It sends two escorts down crossing flight paths, throws mines across marked tracks and closes two moving gates from opposite ends. Their gaps line up where the gates cross, so there is always a readable way through the overlap. The ship opens its final weapon banks as the fight advances.

The isolated physics scenarios checked the ten formations, sector powers, native mothership thresholds, the cargo lock, wrong retries and 100 mixed campaigns. Human pronunciation and physical iPhone behavior remain open.

The final-sector model also exercised tractor capture, successful rescue and a return after escape. Chromium and WebKit passed 200 touch scenarios across both orientations. Four live browser audio runs started the opening word and Primero before the cargo recording. The cargo audio began at the top of the drop near canvas Y 464. Two more level-ten runs with a Super, including landscape WebKit, cleared the full quota and all guardian phases with three hearts. The sampled final-phase canvas paints took at most 1 ms across 24 draws with overlapping effects.

The build cleared 1,144 automated campaigns across 55 games and 572 levels. The fresh bot finished Escuadrón 3/3 in 50 seconds with two hearts and no page errors. The standalone file opened all 550 core levels in both browsers, maintained 110 sessions through rotation, and included all 2,169 required recordings.


### Lluvia de Meteoros · ten asteroid belts and the Comet of Judgment · 21 December

Ten belts now have thirty openings with different asteroid locations, travel directions and speeds. Routes include opposing streams, angled approaches, edge lanes and groups entering from one side. Later fields start from different slots and mirror trajectories. Dots preview the first movement. The asteroid outlines and deep colors change with the belt. The ship still rotates, thrusts, coasts and wraps. On touch, two fingers can hold turn and thrust independently. Lifting or canceling one leaves the other active. Pause clears both.

A shot must still hit the actual mineral the radio names. Correct hits restore jumps, shield the ship and jam the patrol. Belt rewards extend the jam, add two side bolts, brake inertia, repel nearby stone, extend armor, increase thrust, widen the beacon, grant a spare jump, slow the field or arm a fragmentation wave on the next ordinary impact. The side bolts can clear rocks without answering for the pilot. A wrong mineral spends one heart and leaves the word outstanding. The existing correction plays once for the miss. Wreck and patrol announcements expire if their relevant order or debris is no longer available. No new spoken lines.

The Comet of Judgment closes level ten with staggered falling stones, an inward spiral and a comet that crosses the edge of the arena with a trail of fragments. The telegraphs use the same flight geometry as collision. The last head has one physical collision area across the seam, including both visible edge copies. The existing guardian objectives follow the three native fields and full Spanish quota.

The model checked thirty distinct initial routes with moving asteroids, the ten powers, the wrapped sniper, the cargo cable and wreck recovery. All 100 seeded flights cleared. Human pronunciation and physical iPhone play remain open.

Chromium and WebKit passed 280 portrait and landscape control scenarios. These included holding turn and thrust together, releasing just the turn, canceling a finger and clearing both on pause. Scripted events passed before a real Chromium input probe exposed a capture-to-bubble timing problem. Pointer identities now remain available through the trusted event dispatch. The probe verified holding and releasing both fingers after rotation on the exported preview. WebKit repeated the test with browser-dispatched synthetic pointers. Neither test represents a physical iPhone.

Four live audio cases identified the encoded target on opening and after an intentional wrong shot. The miss cost one heart. The correct physical hit earned one credit and the belt power. Playback stayed serialized, and the late retry no longer played consecutive duplicate reminders. The final two focused level-ten runs with a Super completed all three guardian phases and six credits. The short landscape WebKit canvas sample stayed within 1 ms across 24 final-phase paints with overlapping effects.

The build cleared 1,144 automated campaigns across 55 games and 572 levels. The fresh Meteoros bot finished 3/3 in 68 seconds with three hearts and no page errors. The standalone file opened all 550 core levels in both browsers, kept 110 sessions through rotation, and included all 2,169 required recordings.


### Enjambre de Neón · ten arenas and the Queen of False Light · 21 December

The opening arena stays clear so players can learn the controls. The other nine use different solid pillar layouts, some with moving pillars that change the safe route. The pilot and enemies collide with the same visible pillar shapes. Shots still pass through the glowing pillar field toward their intended well. Spawn sequences, well locations and extraction points change by arena. The original pursuit, weaving, drifting, warning gates, rich gems, emergency pulse and survival clock remain. Faceted drone and cockpit shapes replace the old square outlines and circular pilot.

A correctly named well triggers the regular pulse and earns the arena power. The ten powers add a spare pulse, spread shots, a longer shield, a magnet, slower enemies, extra gems, movement through pillars, higher damage, a decoy or a delayed second pulse. The two wells keep their own colors while a word is active. The hint marks the correct well. A well miss debits one life and reopens the same order at the same destination, with a shield window long enough to aim again. Older shots still hit enemies. Each well accepts only shots fired for its active order attempt, including after a same-word retry. Aiming assistance in the practice driver follows how both wells bend a projectile, allowing it to avoid curving an ordinary shot into the wrong well.

Both sticks keep their finger identities when dragged across the center. Releasing or canceling aim leaves movement active, and pause or an interruption releases both. The existing enemy calls Perseguidor, Tejedor and Errante passed the transcript screen. An enemy call waits for the current well order or retry to clear, and expires if its enemy type has left before playback. No new spoken lines.

The Queen of False Light has three attacks. One bright prism fires while its pale reflections remain safe. The next phase drops a two-sided mirrored cage with an open center. Three moving spokes then sweep between two radii, leaving a safe inner hub and outer edge. The visible segments define the collision lines. The existing final encounter objectives still lead to extraction.

The model passed 100 seeded runs, checked all ten arena and power assignments, and tested a wrong well on all ten levels with the same word and destination on retry. Human listening and physical iPhone play remain open.

Both browsers passed 240 portrait and landscape control scenarios across ten arenas. A crossing movement finger kept its assigned stick. A cancellation released only its own aim input. The exported preview accepted two concurrent browser-generated Chromium contacts after rotation, preserved the active level and released both sticks. WebKit repeated the check with browser-dispatched pointer events.

Four live runs matched the initial target and wrong-well correction to their recordings and found no audio overlap. The delayed same-word retry and earned tier reminder were distinct calls. Choosing the wrong well cost one heart. The subsequent physical hit earned one credit and its arena power. After the shot-order fix, both focused level-ten campaigns with a Super finished all six words with zero wrong grades and completed the three guardian phases. A short WebKit landscape canvas sample stayed at or below 1 ms per paint during the last phase.


### Invasores · ninth-sector follow-up from the Neón sweep

The first Neón release sweep found a loss in Invasores level nine before the guardian. The pilot had all six Spanish credits and three hearts. Matched simulations reproduced 13 losses in 340 ninth-sector runs. The broad second fleet could bounce off its boundaries and reach the trench shortly after the last repair. The remaining enemies left too little time to counterattack.

The ninth sector's correct repair still calls the prize ship. While that award is active, the fleet flies horizontally and shoots, but its vertical advance pauses. Missing the repair or waiting out the award leaves the normal descent in play. All 340 matched replays cleared with the new behavior. The model retains seven specific failing configurations. No spoken line changed.

Fourteen focused browser replays cleared level nine across desktop and landscape profiles. The retained before-and-after repair images capture the reward after the same first objective.

The combined preview passed 1,143 of 1,144 automated campaigns across all 55 games and 572 levels. All Neón and Invasores runs in that sweep cleared with full language progress. Three Neón runs recovered from one wrong hit each. The unresolved loss was Columnas level ten in desktop Chromium, which failed before reaching the guardian after all 18 Spanish credits. Twenty focused Columnas replays passed. The original loss is retained and the intermittent tower failure still needs investigation. The fresh Neón and Invasores bots each finished 3/3 with three hearts and reported no page errors. The standalone file opened all 550 core levels in both browsers, preserved 110 sessions through rotation and embedded all 2,169 required recordings.

### Columnas · the last prism under a recolored gem

Two of 120 baseline level-ten runs lost on the sixth rising floor with 18/18 Spanish credits, three hearts and one prism remaining. Both traces ended with the last prism capped by a mismatched color. A diagonal recolor can leave that cover in place. The old stack rule then dealt other colors that the solver could keep scoring with away from the prism.

The tower now deals a three-gem stack in the cover's color. The player still has to land the match on that lane. If it is frozen, the first clear thaws it. With the prism exposed, the next tall stack still requires a second wave for the prize. The solver favors placements that expose buried gems. A queued wild piece or tint stays available for the next ordinary stack. The floor limit, guardian, and Spanish requirement are unchanged. No new spoken lines.

All 17 model checks passed, including mismatched covers and thawing ice. In the before-and-after standalone probe, the same drop grew the old lane to five jewels and cleared the updated lane down to the buried prize. The drop earned zero language credit. All 120 follow-up tower replays cleared, and the collection sweep passed all 1,144 campaigns across 55 games and 572 levels. These runs use simulated timing and game-supplied solvers. Physical phone and human listening checks remain open.

The two browser engines passed 500 focused input and alternate-mode cases. The exported arcade opened the 550 core levels in both browsers and kept all 110 rotation sessions active. Live playback at levels one, five and ten played six recorded color calls in order in each browser, with no overlap between those calls. The standalone audio inventory matched all 2,169 required files. Boss collision and roster checks passed. The fresh bot finished 10/10 with three hearts in 35 seconds and reported no page errors.

### Columnas de Gemas · ten chambers and the Idol of Greed

The falling-gem puzzle's decisions come from rotating a mixed stack, making lines across different heights and using gravity to set up cascades. The previous campaign changed speed, heights and some hazards, but used a formula to color each opening. It gave no local reward for steering a charged piece to a specific column. The final idol used a shared attack generator.

| Level | Chamber challenge | Reward for a charged match in the lit lane |
| --- | --- | --- |
| 1 | Open salt terrace with three separated pairs | Four coins |
| 2 | Split river banks with a tide that arrives early | Drain and delay the river |
| 3 | Frozen ledges around a pair of taller open lanes | Thaw the well |
| 4 | Two fast fuses buried in the center stacks | Add eight seconds to live fuses |
| 5 | Two open storm shafts between staggered stacks | Wild gem |
| 6 | Twin stone banks with low middle lanes and an early tide | Fill the Super meter |
| 7 | Offset picture gems that can match by image across hues | Teleport jump |
| 8 | An ice fissure with alternating tall and short landings | Eleven seconds of slow fall |
| 9 | Distant fuses and masonry around the central opening | Blast on the next drop |
| 10 | Five buried prisms and a rising floor | Absorb one floor rise |

An incorrect charge takes one heart and keeps the same word. A correct charge prepares the perk. The actual gem match claims it once. The existing alternate modes and language quota still apply. No new spoken lines.

At level ten the idol's three moving pillars drop stacks into alternating lanes, then close two press jaws around a marked opening, then run three staggered rows across the playfield with a different hole in each. The same coordinates drive warning art and collision. The shared touch and keyboard controls still apply. In both browsers a player in the first falling lane took one hit and a player in the adjacent lane took none. The hit kept 18/18 language credits and zero wrong grades. Later phases passed targeted collision checks and full campaign play. Physical phone acceptance and human listening remain open.

All 1,144 campaigns cleared across 55 games and 572 levels. The forty additional Columnas campaigns covered all ten levels twice per browser, including landscape WebKit. The two browsers passed 520 interaction cases and twenty additional favor checks. Those checked the one-time payout, wrong-word recovery, mineral effects and the shield absorbing a floor. Color playback passed six live sequences with no overlap. The preview opened all 550 core levels in both browsers, preserved 110 rotation sessions and contained all 2,169 required recordings. The fresh bot finished 10/10 with three hearts in 34 seconds and reported no page errors.

### Píldoras · ten treatment trials and Peste del Rencor

The clinic already had ten bottle rims and shelf configurations. Germs still filled nearly flat rows. The first prescription gave the same shield and fall slowdown in every clinic, and the final guardian used the shared attack generator. Rotation, separate placement of the two halves, four-in-line clears, cascades, wards, rival play and the separate prescription delivery rail are the mechanics this change builds on.

The infection now follows the floor plan of each ward, including a central low route in the crystal neck, a staggered solar outbreak and separated infection ridges in the isolation room. Seeded germs and debris are colored with the same four-in-line restriction as the playable well. The opening never needs an automatic match. The constructor retains the infection count. Both gravity directions still use the same settled-cell model.

| Level | Treatment color | One-time reward for a prescribed cure |
| --- | --- | --- |
| 1 | Red | Four coins |
| 2 | Blue | Extended slow fall |
| 3 | Yellow | Full serum |
| 4 | Blue | See three upcoming doses |
| 5 | Red | Immediate fever charge for the next drop |
| 6 | Blue | Thaw frozen doses across the clinic |
| 7 | Red | Wild medicine in the next dose |
| 8 | Yellow | Six extra seconds of the reversal, or slow fall after it |
| 9 | Yellow | Recurring three-color doses |
| 10 | Blue | Remove up to 36 seconds of outbreak progress and refill serum |

A correct spoken prescription arms the capsule. Cure the marked color with a physical drop to earn the reward. A wrong prescription spends a heart and keeps the word. Cures, ward travel and hazards still leave the Spanish grade alone. Inspection, serum, medicine reorder, the timed outbreak and bonus clinic modes remain available. No newly spoken lines.

One hand-driven level-ten run cleared the crown and then lost to untreated growth after all 18 prescriptions. Breaking the last core now refills serum and pauses viral actions in that bottle for nine seconds. The surviving germs still have to be cured. Both browsers verified the reward against the last actual core hit and completed the three-room mission with full Spanish credit afterward.

Peste del Rencor now has a pulsing culture with animated cells and three separate attack designs. Red cultures jump across bays. Yellow cultures divide into two partners and leave a corridor between families. A chilling front leaves two visibly thawed gates. The warning and hit logic use the same paths. In the standalone preview both browsers observed an attempted strike spend protection, then a physical hit cost one heart with all 18 Spanish credits preserved. A player outside the damage path kept all three hearts.

All 1,144 automated campaigns cleared across 55 games and 572 levels. Twenty additional clinic runs covered desktop Chromium and landscape WebKit. All 354 existing browser interaction cases passed, as did the twenty treatment checks and six level-ten recovery checks. The scripted desktop, portrait and landscape previews played the stomach alert before containment, completed a split drop and started no overlapping clips in the sampled sequences. The exported preview opened all 550 core levels in both browsers, preserved 110 rotation sessions and contained all 2,169 required recordings. The static build passed with the approved voice override and the source-only TypeScript diagnostic filter was empty. Physical-phone acceptance and human pronunciation remain open.

The fresh real-time bot finished 10/10 with three hearts in 37 seconds and reported no page errors.

### Gemas Rompedoras · reflected ore and the Demas mine

The ten established arenas already start with different physical wells and rival strategies. The main decisions are where to place the pair, how to fuse a large block and how to break it before the opponent locks the well. Later rivals can delay rotation, freeze counters, recolor crystals or invade a lane. The prior final guardian used the shared hazard generator, and a reflected pattern had no follow-up specific to the final duel.

In the last duel a reflected attack now stores its color. The player can see the color while listening for the next prescription. A breaker charged with the correct word must clear its own matching group in that same color to release the seam. An ordinary break, a different color or a wrong word leaves it available. The strike strips three rival shield points and sends a seven-crystal column to the opposite lane. It also adds two shield points, 800 score and one coin. A later reflection can earn another use. The reserve and visible next piece keep their colors. The stored ore clears on an early knockout so the remaining words still use the existing delivery rules.

Demas el Avaro has a carved stone body with moving pickaxe arms and circulating ore. His first phase sends a coupled ore train down a marked track while the player breaks the ore and collects the shard. His second drops two counterweights while the player moves an ore cart along its track. His last phase closes a rockslide around a marked escape lane while the prize ricochets off the mine walls. Warning marks and collisions use the same tracks. No new spoken lines. The ten opening favors, tournament, recovery and existing rival powers remain available.

All 1,144 automated campaigns cleared across 55 games and 572 levels, including all three Demas phases. An additional 20 Gemas campaigns covered desktop Chromium and landscape WebKit. The 444 browser interaction cases passed, including the reflected-ore charge, wrong-word retry, off-color break and real counter impact. In the live preview, stepping off Demas's marked train track preserved three hearts. Staying on it spent one heart with 18/18 language credits and zero wrong grades in both engines.

The six sampled recordings began 540–832 ms before impact, including slow speech at level ten. They played without overlapping another sampled recording. Six delayed, missing and replaced cue cases finished without stale playback or language credit. The preview preserved all 110 rotation sessions and contains all 2,169 required recordings. The source-only type check and approved static build passed. Physical phone testing, listening acceptance and broader hands-on review remain open.

The fresh bot finished 10/10 in 37 seconds with three hearts and no page errors. Before-and-after boss screenshots and the reflected-ore input captures are available in the preview evidence.

### Burbujas de Palabras · ten wells and the Foam Leviathan

The bubble shooter rewards reading the next color, banking around supports and using an anchor break to drop a whole group. Before this pass, several campaign patterns shared the same ledges even when wind, armor or a cage changed. The final guardian still used the shared attack generator.

The ten wells now have distinct occupied cells, overhangs, arches and full-board reliefs. The existing fuse, cage, pendulum, snake, armor and rotating ring still work. The route reward requires a correct Spanish charge and a shot that pops a matching group. The timed fuse follows the same rule after the last spark. A wrong word costs one heart and keeps the order. Moving the cannon, hitting a ring and clearing a group never grade a word on their own.

| Well | Required shot after charging | Reward |
| --- | --- | --- |
| Pozo del Intérprete | Bank off a wall | Four seconds before the ceiling falls |
| Galería de la Mecha | Drop at least three unsupported bubbles | Blast on the next shot |
| Péndulo del Vigía | Pass through the physical ring | Magnet on the next shot |
| Jaula de la Esperanza | Drop at least three unsupported bubbles | Restore the rescue and raise the ceiling once |
| Corriente de la Feria | Bank off a wall | Ten seconds of ice |
| Senda de la Serpiente | Pass through the physical ring | Heavy shot |
| Cámara de los Anclajes | Drop at least three unsupported bubbles | Raise up to two ceiling rows and reset the shot counter |
| Anillo del Encantador | Bank off a wall | A spoken wildcard |
| Vendaval de Beula | Pass through the physical ring | Recolor power |
| Puerta de Agua Viva | Bank off a wall | Two more charged shots |

A held aim or slide owns its pointer until release. A second finger cannot move the cannon, answer or shoot from that gesture. A canceled contact discards the aim. Rotation, lost capture, pause and focus changes clear the held controls. The shared engine still supplies coordinates. The alternate tower, five-shot room, rival and pass-and-play modes retain their rules. There are no new spoken lines.

The native portal still needs the correct rear wall-and-roof strike. The final Foam Leviathan now fires actual returning bank shots, turns a ring with two open sectors, and releases two waves of bubbles up from marked floor nozzles. The translucent globes and the marked gaps follow the collision geometry. In both browsers, a player who dodged the first bank kept three hearts. Staying on its path cost one heart and preserved all 20 Spanish credits.

All 36 physics checks, 280 portrait interaction cases and 26 additional landscape input cases passed. Twenty desktop and landscape Burbujas campaigns passed alongside all 1,144 full collection runs across 55 games and 572 levels. Before-and-after screenshots cover all ten wells. Both browsers played the quieter armor warning without overlapping another sampled recording on the desktop, portrait and landscape checks. Browser-generated simultaneous Chromium contacts preserved the cannon owner, and a canceled aim fired zero shots. Both engines accepted input after rotation and retained the session. The export opened all 550 core levels in both browsers, preserved 110 rotation sessions and matched all 2,169 required recordings. Phone hardware, microphone acceptance and human pronunciation remain open.

The fresh bot finished 12/12 with three hearts in 42 seconds and reported no page errors.

### Tuberías y Tortugas · return valves and the Drain Guardian

The ten pipe maps already gave each course different decks and openings. Bumping, timing the kick, chaining shell hits and budgeting the POW reserve are the core skills. The audit found that a ground bank had no course-specific payoff and that the last encounter used generic hazards.

The named creature now cues the marked wall the first time it flips. The player can position behind the shell and send its first bank into that wall. The valve awards 850 points and one local power per course. Across the ten courses the rewards include POW, coins, shields, slowing the pipes, clearing wind and relief from ice or storms. Later ricochets and kicks from other creatures retain their usual collision effects. Only the correct kick earns word credit. The higher-deck perk, partner, Spanish chapters and coin interlude retain their rules.

The final guardian has a rotating pump and pressure latches. Approach the first latch from below to unlock the strike, then open three valves and intercept the gold shell as it banks through the decks. Targeted steam, shells on two tracks and staggered water fronts require different dodges. The lit bypasses match the actual gaps. The shield hit burst and the return-valve burst show their own impact locations. The direction calls reuse “¡A la izquierda!” and “¡A la derecha!” with no new spoken lines.

The model checked correct and wrong initial banks in all ten courses and ran 100 seeded campaigns. Chromium and WebKit passed 134 focused scenarios, including eight real-input valve banks on levels 1–4, and 20 additional landscape route scenarios. In both engines the player dodged a steam shaft without damage, staying on the mark consumed armor without grading a word, and dropping from above kept the latch closed. Opening it from below let the strike land. Sampled playback ran the directional call and three recovery calls in order without overlap at desktop, portrait and landscape widths. All 2,169 required recordings matched the export.

The final regression passed 1,144 runs across 55 games and 572 levels, including the 550 core levels and 22 additional Aventura stages in both desktop and touch modes. All 110 export rotation sessions preserved the run. Before-and-after captures cover all ten Tuberías openings. Physical phone acceptance, microphone recognition and human pronunciation listening remain open.

The fresh bot finished 6/6 with three hearts in 86 seconds and reported no page errors. On the compiled export, two simultaneous Chromium contacts moved and jumped after rotation. Canceling the contacts cleared the movement. A WebKit touch jumped after rotation. Both resumed the same level-ten session with unchanged vocabulary credit.

### Comando Palabra · ten patrol routes and Capitán Tirano

All 20 baseline campaigns passed. Every campaign used the same fixed checkpoint distances, bridge collapse, ferry and train cadence. The final pilgrimage encounter used generic hazards. Keep the run-and-gun decisions around firing, ducking, jumping, rescuing travelers and budgeting limited weapons. The terrain should change those decisions from mission to mission.

There are now ten patrol routes with separate bridge spans and collapse windows, different river widths and boarding points, moved wall grips and authored train patterns. The silhouettes shift from reeds and quarry faces to viaducts, market roofs and the keep. The first correct robot hit arms a directional cache. A physical shot opens it and visibly pays its local reward, including grenades, armor, weapons, smoke, coins or a fortress key. The last route can restore a life. An optional cache consumes neither a word nor a vocabulary attempt. The existing left and right recordings identify the position. No new spoken lines.

Capitán Tirano fires staggered tracers along two decks, locks bombardment onto a marked area, then sends armored crawlers across opposite tracks. The first cover switch protects the player from tracers. Step out to shoot the exposed slit. The next two phases use the lift and paired terminals. The old route artwork and new attack geometry were captured before and after across the ten missions. The initial level-ten test exposed a switch below the fixed firing deck. It now sits on that deck, and staying behind the switch cannot score a hit.

Both browsers confirmed that remaining in cover preserves armor, standing exposed consumes it, an early slit attempt leaves the boss intact, and using the switch opens a real strike. All 14 earned words survived these checks. Two simultaneous Chromium contacts steered and fired after rotating the standalone preview. Canceling them cleared both controls. WebKit accepted a jump after rotation. The same level session survived both orientation changes. Physical phone acceptance, microphone recognition and human pronunciation remain open.

The 23 physics checks and 224 direct browser scenarios passed, including retry, real supply hits across all ten levels in both orientations, terrain, rescues, aim, escape success and failure, and scout calls. Both call recordings started and played in eight browser samples without overlapping another decoded clip. The exported arcade contained all 2,169 required recordings and retained all 110 rotation sessions while opening 550 core levels in each engine.

The collection sweep completed 1,142 of 1,144 attempts on its first pass. Deletrea level ten ran out of hearts in the final phase after 16/16 words. Defensor level five ran out at 5/6 before its guardian. The matching isolated touch replays cleared both levels. Keep both initial losses in the regression record. All Comando attempts cleared their Spanish goals and the full final encounter, including the final level-ten checks in portrait and landscape.

The fresh bot finished 7/7 with three hearts in 73 seconds and reported no page errors.

### Defensor del Valle · pursuit recovery and the high rescue route

The desktop level-five loss reproduced at seed 17517. The trace showed five successful deliveries, one lost traveler and one reachable traveler on the ground. A hunter matched the test pilot's speed indefinitely while the pilot tried to line up a shot. The deadline spent the remaining hearts. The first regression sample with seed 1597 did not reproduce its earlier touch loss.

The hunter now marks a lane, dives along the committed path at a fixed altitude and slows before tracking again. Telegraphs and impacts have separate effects. The test pilot gives priority to a reachable traveler and can still intercept an abduction. The rescue deadline, wrong-shelter penalty and carried word remain in play. A hunter can hit the ship during its dive and burst apart when destroyed.

Ten valleys now vary both shelter positions, ridge geometry, colors and the height and direction of a relief ring. Correctly deliver a traveler, then fly through the marked ring to claim the local power. Rewards include armor, time, a faster ship, paired shots and an aerial pulse. The original Pulso charge and Salto controls retain their separate jobs. Every collectible and hazard remains outside vocabulary grading. No new spoken lines.

The level-ten Raptor of Pilgrims launches two crossing fliers, drops three nets down the firing rail and sends diving guards behind the moving dock. Carrying the first rescue through the high ring is required to dock. Direct browser maneuvers left the boss's health intact when the ring was skipped. Flying through the ring enabled the docking strike. Both routes preserved the six earned Spanish credits.

The 13 isolated checks include 100 mixed campaigns, the final rescue with a hunter on four speeds, and the ten relief rewards. All 32 matched level-five stress runs cleared after the change. The previous build cleared 31 of those runs. Both browsers passed all 180 direct-input scenarios across the ten levels, with 60 of those in landscape. Before-and-after captures cover the ten openings. The exported preview opened all 550 core levels in each browser and preserved 110 live sessions through rotation. Chromium accepted simultaneous steering and Salto, and canceling the contacts released steering. WebKit accepted Salto after rotation. Physical phone acceptance, microphone recognition and human pronunciation remain open.

The complete regression passed 1,144 first attempts across 55 games and 572 levels. Defensor reached the full Spanish goal on all 20 focused desktop and touch runs. The standalone export matched all 2,169 required clips. Real desktop and phone-sized browser inputs played the exact shelter recording and Pulso at 1280, 390 and 844 pixels. The two sampled recordings did not overlap at any width.

The fresh bot finished 3/3 with three hearts in 81 seconds and reported no page errors. The final preview marks the landing dock as locked until the carrier clears the high ring.

### Deletrea · the gold ropes and Escriba del Olvido

The earlier collection loss spent the last heart during phase three after 16/16 words. Forty isolated baseline replays at 20 seeds cleared, including the previously flagged seed. The old final attack cast a generic silhouette around the last glyphs. The audit also found that tapping the rope from anywhere launched the letter and awarded a gem before checking the spelling.

Ten shelf arrangements now change jumps and returns. Each gold rope has its own approach and reward, including rock armor, light, speed, reduced pressure, a trap reset or a recovered heart. A correct completed word opens the next eligible rope. Carry a letter to the pulley, use the physical spring when a heavy block needs extra lift and throw from beside the rope. The correct letter has to land to earn the room reward. A decoy costs a heart, pays no rope reward and keeps the word. Existing puzzle rooms, echo doors, rescue boosts, powers, daily ghosts and relay remain available.

Escriba del Olvido drops carved stones through marked columns, spills ink along two reading rows, and sweeps two quills along separate tracks. Phase one climbs three glyphs. The memory phase hides the seal after showing its location. Phase three binds three glyphs on a different route. Actual browser inputs confirmed that the third glyph alone could not damage the guardian, the ordered route landed a hit, a visible falling stone cost a heart and the adjacent aisle avoided it. All 16 Spanish credits survived the encounter tests.

No new recordings. The accented trón chamber now uses the shipped tron clip. The 40-case spelling audit covers 12,587 split chambers in 4,649 vocabulary entries, including the formerly unmatched chamber. The on-screen accent and typed letter remain. Physical device controls, microphone recognition and human pronunciation remain open.

The release passed 1,144 campaign runs across 55 games and 572 levels. All 40 repeated level-ten Deletrea runs reached every guardian phase and full credit. Two browser engines passed 410 distinct targeted cases, including 40 correct and 40 wrong rope deliveries across both orientations. The existing syllable, rope, bridge load, statue, chase, relay and daily tests also passed. Six live checks played pa and tron in order across both engines. The fixture uses the first English gloss to fit the temple deck and keeps patrón on screen. Six matching moneda cases confirmed the existing recordings still completed in order. The export matched all 2,169 required recordings.

The standalone opened all 550 core levels in each browser and preserved the original session in all 110 rotation trials. A real browser touch picked up a letter in portrait and delivered it after rotating to landscape in both engines. The slot advanced and the complete word still required its remaining letters. Before-and-after captures cover all ten native openings.

The fresh bot finished 8/8 with three hearts in 76 seconds and reported no page errors.

### Frases · mic timing and the dispatch crane

The baseline browser trace reproduced a delayed error canceling a newer recording, replay leaving the microphone open, and a recognized sentence dispatching all crates in a single callback. The coach uses its own playback queue, so checking the system voice alone missed the main narrator.

The mic waits until that queue and other narration are idle. A new recording cannot be affected by callbacks from a canceled one. The first tap explains browser recognition, and the next deliberate tap can open it. Interruption, permission denial, replay and a nine-second wall-clock limit close the mic with the crates available. Interim results never start the crane. Final matching tolerates punctuation and omitted acute accents, and preserves ñ, word order and negation.

A recognized order now loads one crate at a time with visible movement and impact sounds. An interrupted load leaves the crates already placed. Sabotage still requires repair. The player performs the physical harbor and escape actions before credit. This pass reuses the existing recordings.

The standalone preview accepted a real browser tap after rotation in Chromium and WebKit with a synthetic recognition callback. The first crate moved while the level session and Spanish score were retained. On desktop Google Chrome a fake microphone carrying the existing Spanish clip produced native audio and speech-start events on localhost, then ended without a transcript. This verifies the synthetic capture path. Physical phone controls, recognition accuracy with live voices and human pronunciation remain open. The browser may use an external recognition service. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)

All 16 browser microphone cases passed at levels 1, 4, 7 and 10 in portrait and landscape. They covered expiry, denied permission, replay, late events, interim results, an extra negation, narrator overlap, successful staged loading and cancellation during the crane animation. The direct Frases suite passed 20 missions and two interaction groups. Eight duel and intercept groups passed. The focused campaign passed 20 runs, and the full collection passed 1,144 runs across 55 games and 572 levels. The standalone matched all 2,169 required recordings, opened all 550 core levels in each engine and preserved all 110 rotation sessions. Before-and-after opening captures cover all ten Frases levels.

The fresh bot finished 11/11 with three hearts in 71 seconds and reported no page errors.

### Arma la Frase · the Messenger's Tower

The ten native harbors already change bridges, patrols, docks and course rewards. All 20 baseline campaigns cleared. The finale still used generic glyph, cargo and beat targets with shared projectile geometry. The new final phases bring the radio relay, harbor transport and convoy gates into that fight. The native Spanish grading, ten sea and land routes, microphone option and dispatch timing retain their rules.

The first phase connects three relay posts in order while marked static sweeps pass through the room. The second carries the order onto a moving ferry above two lanes of patrol boats. Docking opens when the direction recording starts. A bounded fallback opens the dock if playback stalls or is unavailable. The third requires visiting a ground relay before charging the antenna through staggered gate bands. Telegraphs and collisions use the same coordinates. Existing ¡A la izquierda! and ¡A la derecha! recordings identify the dock. No new spoken lines.

The 40 focused campaigns cleared in desktop, portrait and landscape. Chromium and WebKit passed all 20 direct harbor routes, including a real bridge crossing and a delivery reward paid once. The full regression passed 1,144 attempts across all 55 games and 572 levels. A 60-frame landscape WebKit sample in the last phase measured a 17 ms median, an 18 ms 95th percentile and a 20 ms maximum. Before-and-after opening captures cover the ten Frases levels. Physical iPhone controls, microphone recognition and human pronunciation remain open.

Chromium and WebKit each cleared seven direct finale checks. They verified that exposed radio static costs a heart, a high exit avoids it, a closed ferry rejects the delivery, audio onset and the silent timeout each open it, and an unprimed antenna cannot be damaged. All 16 Spanish credits were preserved. Both directional recordings started without overlapping another sampled clip. The standalone matched all 2,169 required recordings, opened the 550 core levels in each engine and retained all 110 rotation sessions.

Eight landscape microphone callback scenarios retained their prior behavior, including after narration and after pause. The fresh bot finished 11/11 with three hearts in 71 seconds and reported no page errors.

### Conecta · independent contacts and interrupted cables

The earlier build continued a drag after pause or rotation. A finger that lost pointer capture could also keep its cable. Conecta now tracks the originating contact on every level. Levels one through five accept one wire contact. The two-finger bonus on levels six through ten still requires both wires to complete together.

Losing one contact leaves the other wire controllable. Pause, rotation and leaving the screen end the active gestures while preserving the laid cable, bridge state, hearts and earned Spanish credit. A player can touch either loose end to continue. Late contact moves or releases do not add a tile or pick a house. The shared engine, cable widths, hazards, vocabulary, and completion rules retain their existing behavior. No new spoken lines.

The standalone passed 16 Chromium contact scenarios in portrait and landscape. They covered independent capture loss, a one-contact cancellation, both wires interrupted mid-rotation, the early single-contact levels, correct credit, and the four-coin celebration. Chromium and WebKit passed 130 additional circuit interactions. The route model passed 1,344 layouts. Before-and-after screenshots cover the ten openings.

All 1,144 regression runs reached their Spanish goals across 55 games and 572 levels. The standalone opened the 550 core levels in both engines and kept all 110 sessions through rotation. The archive check matched all 2,169 required recordings. There were no source TypeScript diagnostics. The static build used ALLOW_MISSING_VOICE=1.

The voice trace found that a rail announcement could overwrite the queued Spanish word for the second selected cable. Wire cues now play in selection order on the same voice channel. Repeated requests for a wire supersede their pending duplicates, and requests expire when the town changes or the wire disappears. The six playback fixtures use archived recordings and deliberately queue a competing announcement during the first cue. Both browser engines played the cable words before the competing announcement without overlap. Pronunciation and physical iPhone input remain open.

The fresh completion bot finished 28/28 with three hearts and no page errors.

### Conecta · the Flatterer's Web

The previous final encounter reused the collection's terminal, right-angle and silhouette-volley patterns. The ten native towns already use spelling widths, twin cables, bridge access, rail movement and overload, with eight circuits and one two-deck crossing on level ten. The finale now continues those wiring decisions after full credit.

The first phase asks for a colored source and an unbroken right-angle run. Taking the other source causes a short and repeats the correct recording. Leaving the route breaks the charge with a visible burst. Phase two closes and opens a folding bridge, with the red jaws visible before contact. Finishing that phase gives an insulated shield. Phase three alternates two longer routes around expanding web rings, and the final coil needs a sustained charge. The first phase uses a tracking current. Unfinished circuits overload and can cause a knockout. The three clear bonuses award three coins each. Physical damage leaves Spanish progress intact. No new spoken lines.

All 1,144 collection runs cleared across 55 games and 572 levels. Another 20 Conecta campaigns covered the ten towns in desktop and landscape. Both Chromium and WebKit exercised recovery from a wrong source and a broken route, a real win with the bridge lock and coil hold, and a knockout in both phone layouts. Four playback checks matched the archived verde and azul recordings to their wire cues and verified that the two clips did not overlap. All 16 native touch regressions passed. Before-and-after captures cover the three final phases. The standalone opened the 550 core levels in each browser and preserved all 110 sessions through rotation. All 2,169 required recordings match the archive. Physical iPhone testing and pronunciation review remain open.

The Retry button opened a fresh level-ten town after all four knockout cases. The fresh completion bot finished 28/28 with three hearts in 70 seconds and no page errors. The static build passed with ALLOW_MISSING_VOICE=1. TypeScript reported no diagnostics under src.

### Parejas · daily score sharing

The old copy action could leave the score drawn in the canvas with no way to select it. After one daily clear, Share score now opens a selectable score card. A second tap can open the native share sheet or copy the text when the browser provides those functions. A canceled share leaves the card open. If the browser denies sharing or copying, the player can select the same score for manual copy. The payload contains the game, UTC day, points, flips and streak. No new spoken lines.

Opening the card on touch down could put its Close control beneath the same touch in landscape. The dialog now opens after the canvas click. It retains the same score through rotation and closes on a game switch. The daily board remains deterministic by UTC and saves the best result and streak locally.

The level-ten audit cleared the native room and all three guardian phases in both automated profiles. Gemelos de la Apariencia still uses the shared reflection and recall objectives. A dedicated memory encounter remains in the overhaul.

Chromium and WebKit passed 60 score-card scenarios across portrait, landscape and desktop. These include rotation with an open card, selecting text without APIs, clipboard rejection, native sharing success, cancellation and denial, and a game switch with the dialog open. Automated share and copy calls use browser fixtures and do not contact a recipient or write to the system clipboard. The two engines also cleared 28 daily boards with the expected UTC deals, row shifts and streaks. Before-and-after score captures cover all three layouts.

All 1,144 collection campaigns cleared across 55 games and 572 levels with full Spanish credit. The standalone opened all 550 core levels in both browser engines and kept all 110 sessions through rotation. The archive matched 2,169 required recordings, and the source TypeScript diagnostic filter was empty. A physical iPhone share-sheet check remains open.

The fresh Parejas bot finished 12/12 with three hearts and no page errors. The static build passed with ALLOW_MISSING_VOICE=1.

### Parejas · the Twins of Appearance

The initial finale used the shared reflection and recall objectives. The new arena earns a hit when a moving player actually completes a matching set. It reuses vocabulary graded in the native room. The first twin uses a word face and a picture or meaning. The second slides a row after the preview. The last needs a third face carrying the recording. The reveal happens when the player stops at the chosen mirror or uses Enter from it. A stationary player beginning a deal cannot preselect a card.

The first twin sends glass across one row. The second closes a shutter down one column. The final sweep leaves a marked gap that alternates sides. The earned reflection intercepts one projectile, and finishing the second phase awards a shield. A mismatch breaks the set, repeats the correct word and briefly reveals the room for a retry. An unattended room shatters. These setbacks preserve previously earned Spanish credit. Face graphics are cached between draws. There are no new spoken lines.

Playtesting exposed two timing faults. The preview was long enough for an attack to land before cards could be chosen, and rapid card play left old room recordings queued into the finale. Each deal now starts its attack warning after observation and movement finish. A recording already playing can finish, and pending room cues expire when the guardian begins.

Chromium and WebKit passed 28 direct finale cases. In both orientations they covered a mismatch and recovery, keyboard selection, the earned reflection, a complete win, a knockout and fresh retry, and rotating between two faces of the same pair. Four audio cases matched two previously heard words to their archived recordings and checked that they played in order without overlap. Another 120 checks covered the native rooms, Casa and four alternate modes. The daily regression cleared 28 boards. Before-and-after screenshots cover all three guardian phases.

All 1,144 collection campaigns cleared across 55 games and 572 levels with full Spanish credit. Twenty additional Parejas campaigns cleared all ten towns in desktop and landscape. The standalone opened the 550 core stages in both engines and kept all 110 live sessions through rotation. The archive matched all 2,169 required recordings, and TypeScript reported no source diagnostics. Human pronunciation listening and physical iPhone play remain open.

The fresh Parejas bot finished 12/12 with three hearts and no page errors. The static build passed with ALLOW_MISSING_VOICE=1.

### Bandejas · the Merchant’s last order

The prior final opponent reused the arcade’s gold pickup, reflection and dock objectives. This market uses recent Spanish orders from the completed town. In the first phase, hear Quiero and the item, intercept the matching crate on a moving belt, and carry it to the lit dispatch point. Taking the wrong one returns it to the belt and repeats the same order. The new harness checks that all earned Spanish grades survive the return.

Phase two requires a real scan at the blue station, then a delivery through the alternating inspection shutter. The scanner briefly repels danger. Clearing the phase grants cargo armor. The last phase asks for two separately named crates. Stage each one on the packing counter, then guide the slower loaded cart to the moving truck. Three distinct attacks use rolling tax weights, opposing rollers and red shipments crossing the belts. Completing each phase pays three coins. An expired order causes physical damage and can lead to a knockout. No new spoken lines.

Twenty direct browser cases exercised wrong cargo and recovery, a three-phase win, a knockout and retry, rotation while loaded, and the archived order recordings. Four more browser runs held a scanned crate at a closed shutter. The four playback samples verified that the recorded Quiero completed before queso, sal or huevo began. Model checks also cover the three attack paths and two-word focus packs. The native market passed 180 landscape checks and 20 isolated rule checks. Eight focused Parejas cases also confirmed the shared vocabulary handoff.

Twenty seeded market runs cleared the ten towns in desktop and landscape. All 1,144 collection runs finished across 55 games and 572 levels. The standalone opened all 550 core stages in both browser engines and kept all 110 live sessions through rotation. The static audio check matched all 2,169 required recordings, and there were no source TypeScript diagnostics. Before-and-after captures cover the three final phases. Physical iPhone play and pronunciation listening remain open.

The fresh Bandejas bot finished 36/36 with three hearts and no page errors. The static build passed with ALLOW_MISSING_VOICE=1.

### Invasores · the Ram’s siege batteries

The earlier Ram already had a tracking beam, crossing escorts and a plasma wall. Its weak points were shared gold contacts. The new fight starts with a named bunker from the sector’s completed repair words. The HUD and recorded order name the same bunker. A good repair loads a finite magazine and gives the ship a short departure window under cover. A wrong repair sparks, repeats the same order and leaves Spanish grades intact.

Slide clear of the bunker and stop to launch a shell. The real trajectory must cross a weak point to do damage. Misses and closed shutters deflect the shell. The first phase fires back at a moving barrel. The second puts the pilot in a lower trench and requires breaking the escort shield, then hitting its engine. The last phase requires both emitters to fall before the central shutter can open. The earned relic widens the siege shell. The attacks use their existing warning and collision positions, and the guide dodges through the same painted plasma gaps. No new spoken lines.

The first four proof runs lost ships during the escort or siege phase. A lower trench and a short guard window after loading give the pilot room to leave cover. The guide now anticipates the existing plasma gaps. Browser checks verified that an off-target shell consumes ammo and causes no hit, an aligned shell must travel before paying damage, and a shell stays live through rotation.

Chromium and WebKit passed 20 direct finale cases across portrait and landscape, including a rejected repair, a hit and miss, rotation with a live shell, a knockout with fresh retry, and recorded reloads. The four audio checks matched the two spoken words to their visible HUD labels and checked that the recordings did not overlap. Another 100 landscape tests covered the native outposts. Twenty additional campaigns cleared all ten sectors in desktop and landscape, and eight stress runs completed the level-ten encounter. Before-and-after captures cover the three guardian phases.

The clean full sweep cleared 1,144 runs across 55 games and 572 levels with full Spanish credit. The standalone opened all 550 core stages in both engines and kept 110 live sessions through rotation. The archive matched all 2,169 required clips, and TypeScript reported no source diagnostics. Physical iPhone play and pronunciation review remain open.

The fresh Invasores bot finished 3/3 with three hearts and no page errors. The static build passed with ALLOW_MISSING_VOICE=1.

### Ladrillos · the Hammer’s last rally

The two original walls still use their stage-specific brick layouts, Spanish supply catches and lesson quota. The old level-ten guardian dropped the ball and counted movement across proximity marks. Mazo de las Obras now stays a brick breaker. Slide the paddle across the court and change the return angle through its center and edges. A marker forecasts where the ball will return, and a dotted trail previews the current paddle angle near contact.

The opening hits require the named pictured brick. In the second phase, a named brick charges the ball. The next return has to reach the sliding Hammer head. In the last phase, approach the core on a real rail bank while its shutter is open. Bad shots ricochet into a faster return, a wrong brick erupts and repeats its word, and a missed ball uses a shield or life. The earned relic widens the paddle. Finishing the second phase grants armor. Fire, debris and three phases of moving stone and metal mark the hits. Archived words come from the finished walls. No new spoken lines.

The browser tests verify wrong-brick recovery without a grade change, a rally continuing after a hit, keyboard movement, a defeat and fresh retry, rotation in flight, and straight-shot rejection followed by an actual wall bank. They passed 28 checks across Chromium and WebKit in portrait and landscape. Four recording checks matched successive words to the displayed prompts and compared actual audio intervals. Eight final layout captures and before-and-after phase images accompany this pass.

Twenty additional runs cleared all ten Ladrillos stages in desktop and landscape. Eight stress runs finished the Hammer with a real banked hit. The collection sweep cleared 1,144 runs across 55 games and 572 stages with full Spanish credit. Both browser engines opened all 550 core stages from the standalone and preserved 110 live sessions through rotation. The standalone matched all 2,169 required audio files. TypeScript reported no source diagnostics. Human pronunciation and physical iPhone play remain open.

The fresh Ladrillos bot finished 3/3 with three hearts and no page errors in 54 seconds. The static build passed with ALLOW_MISSING_VOICE=1.

### Calle · the Boatman’s last crossing

Calle still clears both native banks with its original Spanish dock orders, traffic lanes, log physics and optional passenger rewards. The previous guardian swapped those controls for free motion over pickup points. The new Barquero del Pantano keeps single hops, a drifting rider and water that takes a life or crossing rope. A wrong landing replays the passenger’s recorded word. The tide gives each crossing a visible deadline. These setbacks preserve the grades already earned in the native banks.

The first phase follows three rows of moving rafts and warns before a raft sinks. The second stops at a blue capstan long enough to unlock the crossing, then dodges the moving prow. The last phase boards and rides the ferryman’s boat before hopping to the named lock during a green window. The transition into the final phase awards armor. The Boatman’s oars, rail warning, gate bars, colored water and splash are drawn in the arena. Orders use vocabulary from the finished banks. No new spoken lines.

The direct browser checks cover a wrong dock and its replay, real drift while idle, rotation in flight, a sinking raft, keyboard hops, a locked capstan, successful ferry travel and a tide knockout followed by Retry. Four playback cases matched two successive order prompts to their embedded recordings and checked playback intervals. Before-and-after captures cover the three phases. Physical iPhone play and pronunciation listening remain open.

Chromium and WebKit passed 36 direct checks in portrait and landscape. Twenty more runs cleared Calle's ten levels and eight additional runs cleared the full level-ten series. The collection sweep cleared all 1,144 runs across 55 games and 572 levels with full Spanish credit. Both browser engines opened every core stage and kept 110 live sessions through rotation. The standalone matched all 2,169 required clips. The source TypeScript filter was empty. The static build used ALLOW_MISSING_VOICE=1.

The fresh idle-machine Calle bot finished 4/4 with three hearts and no page errors in 75 seconds.

### Serpiente · the venom orchard

The native three orchards keep their fruit, route gates, and Spanish quota. The old final encounter used a sliding cursor on an ordered chain. The new fight advances the snake on a grid, retains its tail after a successful hit, accepts buffered turns and moves through three authored layouts. Ordinary fruit lengthens the tail. Eat the named antidote to shorten it and charge the fang strike. Stage two exposes its heart only while the same snake occupies both pressure plates. The last stage requires both seals and an open crown.

Venom changes from a vertical lashing lane to a horizontal sweep and then diagonal bursts. Gold warnings precede red damage on the same cells. A hedge, tail, venom or false fruit triggers a visible burst and returns the snake to the checkpoint, preserving the Spanish grades from the native orchards. The same antidote is repeated. The earned relic slows the charged snake further and clearing the plates grants armor. There are no new spoken lines.

The direct interaction tests cover growth and shortening, self-collision, the telegraphed venom strike, wrong-fruit recovery, physical viewport rotation while moving, two buffered turns, keyboard and swipe, simultaneous plate contact, both final seals, a knockout and Retry. Four recording checks matched consecutive named antidotes to their exact embedded clips and checked their playback intervals. Before-and-after captures cover all three phases. Physical iPhone play and pronunciation listening remain open.

The landscape WebKit sample of the last phase stayed at or below 19 ms across 90 frame intervals. Its 24 sampled paints created zero linear or radial gradients. This sample measures the browser scene and leaves sustained device performance open.

Chromium and WebKit passed 44 focused checks in portrait and landscape. Twenty campaigns covered all ten Serpiente levels and eight extra runs reached the final open crown. The collection cleared 1,144 campaigns across 55 games and 572 levels with full Spanish credit. Both engines opened the 550 core stages and preserved 110 sessions through rotation. The standalone matched all 2,169 required audio files. TypeScript reported no source diagnostics. The static build used ALLOW_MISSING_VOICE=1.

The fresh Serpiente bot finished 3/3 with three hearts and no page errors in 61 seconds.

### Empuja · the live freight press

The native warehouse keeps its authored rooms, weighted gates and two-worker puzzle. The original Prensa del Agobio counted movement near a marker and moved a crate on a fixed rail. The new finale has a worker and separately occupied crate tiles. Walk behind a crate and push it one cell. A blocked push leaves the crate in place. The on-screen Undo restores the last position and push count. Reset restarts that bay with the same recorded freight order.

The first bay asks for the named crate under the gold press. The second requires leaving a counterweight on the blue switch, then loading the powered freight lift. Powered belts carry a crate an extra square if there is room. In the final bay, two parked crates keep the gate open while the named load crosses a moving set of jaws. Amber markings warn before the red collision cells. Correct delivery breaks the press with sparks and pays the phase reward. Wrong freight recoils and repeats the correct call without modifying Spanish grades from the native rooms. Earned valor slows the press. No new spoken lines.

The first level-ten test reached the counterweight phase and stopped. Its switch needed access through its own closed gate. The repaired layout starts the loads below the approach and places that switch on the left, clear of the cargo lane. The tested solver routes push from legal walkable positions and can recover from manual detours. The browser checks exercise the real puzzle state and active press, including a wrong load, a freight belt continuing a push, time under the jaws, two fixed weights, keyboard and swipe, undo, and rotation with a moved crate. Physical iPhone play and pronunciation review remain open.

In the landscape WebKit sample of the last phase, all 90 animation intervals were at or below 19 ms. The 24 sampled paints created zero linear and radial gradients. The result describes the browser sample and leaves sustained device performance open.

Chromium and WebKit passed 36 direct checks in portrait and landscape. Twenty extra campaigns covered all ten Empuja stages and eight stress runs delivered the requested crate after setting both counterweights. Four audio checks confirmed that successive orders used the matching archived clips without overlap. The collection passed 1,144 automated runs across 55 games and 572 stages with full Spanish credit. The standalone opened all 550 core stages in both engines, preserved 110 live sessions through rotation, and matched all 2,169 required recordings. The static build passed with ALLOW_MISSING_VOICE=1 and TypeScript reported no source diagnostics.

The fresh Empuja bot finished 2/2 with three hearts and no page errors in 81 seconds.

### Laberinto · the Faceless Jailer’s escape

The original thirty native layouts retain their keys, patrols, hidden routes, tools, and floor duel. The old level-ten encounter used a free-moving marker over an open board. The new Carcelero sin Rostro uses three authored mazes where the player moves one tile at a time through real passages. Find the named chest and bring its key to the arch while the first guard patrols the eastern corridors.

The second maze is dimmed until the route is visited. The named lantern key unlocks the lever, which puts the two portcullises on staggered timers. The last maze requires two recorded keys to open the prisoner’s cell. Escort the prisoner tile by tile to the far side. The jailer’s eye traces a beam through actual empty corridors and stops at walls. Amber lights lead the physical red hit. The earned relic slows the moving patrol and beam. Blue sparks mark the lever and rescue. A wrong chest costs protection or health and repeats the same order. The earned grades from the original rooms survive. No new spoken lines.

The focused tests cover walls, wrong-chest recovery, live guard contact, the timed lever route, a telegraphed beam hit, an escort across the maze, keyboard and swipe, rotation while moving, a knockout and fresh Retry. Four audio cases compare successive orders against the matching archived sounds and their playback intervals. Before-and-after captures cover all three phases. Physical iPhone play and pronunciation listening remain open.

Chromium and WebKit passed 40 direct cases. The 20 Laberinto chapter checks and eight extra finales cleared with full Spanish progress. Each final run delivered the prisoner one tile behind the player at the far arch. The model check verified both portcullis timings and a beam stopping at a wall. In landscape WebKit, all 90 sampled intervals were at or below 19 ms. Its 24 sampled paints created zero linear or radial gradients.

The complete sweep cleared 1,144 runs across 55 games and 572 levels. The standalone opened the 550 core levels in both engines and preserved 110 live sessions through rotation. All 2,169 required audio files matched the embedded copies. The static build passed with ALLOW_MISSING_VOICE=1 and the source TypeScript filter was empty.

The fresh Laberinto bot finished 3/3 with three hearts and no page errors in 37 seconds.

### Simón · the Director’s organ

The native melodies, solo calls, duets, and spoken vocabulary credit remain. The old Director del Silencio moved the pilgrim over hold and recall markers. The new finale keeps the pictured organ pads. Listen to two recorded Spanish notes and echo them during separate green beats. The second register uses three notes and expects the reverse order. The last requires two distinct pads on the same beat and a separate closing note. Two contacts, two quick taps and direction keys can produce the chord. Repeating a single pad cannot.

The organ opens the response once the phrase ends. A recording that starts owns the listening window until its end. If playback is unavailable, the visible Spanish cue still advances. An early, late or incorrect response sparks on the instrument, spends protection or health and repeats the same phrase. The earned relic extends the green window. The third phase awards armor. A pause clears an incomplete chord. Rotation preserves the live phrase. No new spoken lines.

The direct checks use actual browser inputs for forwards and backwards play, an early and late note, a wrong pad, independent touch contacts, keyboard input, rotating during the second beat, pause during a partial chord, defeat and Retry. The playback probes compare the archived Spanish recordings and check that the echo stays closed until playback ends. Physical iPhone gestures and human pronunciation remain open.

Chromium and WebKit passed 44 focused cases across portrait and landscape. Four playback tests verified the two recordings in sequence with no overlap and no early response. Twenty checks covered all ten Simón levels, and eight extra runs confirmed the final chord and closing note. In landscape WebKit, 90 sampled intervals stayed at or below 19 ms. Its 24 sampled paints created zero linear or radial gradients.

The full collection sweep cleared 1,144 runs across 55 games and 572 levels. The standalone opened all 550 core levels in both engines, preserved 110 live sessions through rotation and matched all 2,169 required audio files. The static build passed with ALLOW_MISSING_VOICE=1. TypeScript reported no source diagnostics.

The fresh Simón bot finished 2/2 with three hearts and no page errors in 86 seconds.

### Piedras · the Toad’s crossing

The three native banks keep their moving rocks, gust forecasts, jump charges and Spanish checks. The old Sapo de la Pereza had a seal, a drifting gold contact and shared steps. The new encounter uses the same hold-and-release idea as Piedras, with a visible power range and a trajectory showing the actual quadratic wind drift. Touch can aim during the charge. The arrow keys set aim and power, and Space jumps.

The first crossing reaches the named stone. The second adds a spring stone, crossing tongue and stones at different heights. The last saves the named stone as a checkpoint and requires landing on the moving throat while it is open. Waiting too long on an unsaved stone drops the traveler into the water. An underpowered or off-target jump splashes. A wrong stone spends armor or health and repeats the same Spanish order. A physical fall after the named checkpoint returns there with the earlier lesson grades intact. The earned relic widens the landing window. No new spoken lines.

Direct checks cover charge, a short jump, the real gust curve, wrong-stone recovery, rotation while airborne, keyboard launch, preventing a launch after pause, checkpoint recovery, a failed closed-throat landing and Retry. Four playback checks compare successive calls to their archived recordings and playback intervals. Before-and-after captures cover all phases. Physical iPhone play and human pronunciation review remain open.

Chromium and WebKit passed 40 focused checks in portrait and landscape. Twenty extra runs covered all ten Piedras levels. Eight further finales cleared with all three lives and verified an actual landing on the open throat from the named checkpoint. The model checked the tongue telegraph and open state. All 90 sampled landscape frame intervals stayed at or below 18 ms, with zero gradient creation in the 24 sampled paints.

The collection cleared 1,144 runs across 55 games and 572 levels. Both engines opened all 550 core stages and preserved 110 live sessions through rotation. The standalone matched all 2,169 required recordings. The static build passed with ALLOW_MISSING_VOICE=1 and the source TypeScript filter had no entries.

The fresh Piedras bot finished 3/3 with three hearts and no page errors in 54 seconds.

### Escalada · the Goat’s summit

The native hill keeps its moving ledges, calibrated jumps, tool checks, and summit braking. The old Cabra del Vértigo used free contact with three groups of markers. The new fight keeps automatic jumps and midair steering. Passing through a ledge on ascent does not land. Catch the surface while descending. The first ridge includes moving and fragile ledges, and the named tool saves the high checkpoint.

A stronger spring bounce is required for the second and third high gaps. The crosswind moves the player during flight. A visible amber shaft precedes a falling rock that can physically hit the climber. The final crest closes during the first approach and reopens after another spring bounce. Returning from a fall preserves the named checkpoint and the lesson grades. A wrong tool repeats the same Spanish word. The earned relic widens the landing range. No new spoken lines.

Browser checks cover a one-way landing, automatic rebound, keyboard and touch steering, a wrong tool, spring height, high checkpoint recovery, a rockfall hit, the closed crest, rotation while airborne and knockout with Retry. Four audio checks compare the live sound files and confirm successive calls do not overlap. Before-and-after captures cover all three phases. Physical iPhone testing and pronunciation listening remain open.

Chromium and WebKit passed 40 direct checks. Twenty runs covered all ten Escalada stages, and eight extra finales waited out the closed crest and used at least two spring contacts before a winning landing. The landscape WebKit sample stayed at or below 19 ms across 90 frame intervals. The 24 sampled paints created zero linear or radial gradients.

The collection cleared 1,144 runs across 55 games and 572 levels. Both engines opened all 550 core levels and kept 110 live sessions through rotation. The standalone matched all 2,169 required recordings. The static build passed with ALLOW_MISSING_VOICE=1 and TypeScript reported no source diagnostics.

The fresh Escalada bot finished 3/3 with three hearts and no page errors in 45 seconds.

### Carriles · the Rival’s last road

The native six forks and their distinct obstacles keep the same grades, routes and recovery rules. The previous Corredor de la Prisa placed free-moving gold targets after the road. The new finale stays on a continuous three-lane runner. It uses touch lane taps and swipes, arrow keys, and separate translucent Jump and Slide buttons. The runner changes lanes over time and has to reach the proper height or slide at the obstacle. A jump that finishes too early still hits the gap.

The first sector has a gap and a boulder before the named fork. The second requires sliding under a lintel and staying centered through a beam. The last sector has a marked sweeper, a rival that cuts from the side into the middle, and a low finish gate. The Spanish fork sets a checkpoint. A miss after that returns the runner to the same route. Taking the wrong fork rewinds to the approach and repeats the exact call without changing earlier word grades. The earned relic widens the collision and beam timing margins. No new spoken lines.

The direct checks cover correct and early jumps, a button-triggered slide, lane timing, false forks, beam balance, the sweeper and rival collisions, a checkpoint retry, rotation in flight, pause with a pending gesture, keyboard direction, defeat and Retry. Four playback probes compare the two successive fork calls to their archived recordings. Before-and-after captures cover the three sectors. Physical iPhone play and pronunciation listening remain open.

Chromium and WebKit passed 48 direct cases in portrait and landscape. Twenty runs covered all ten Carriles levels. Eight more finales reached the finish after saving the Spanish fork and sliding under the last gate. The landscape WebKit sample stayed at or below 18 ms across 90 intervals and created zero linear or radial gradients in 24 sampled paints.

The collection cleared 1,144 runs across 55 games and 572 levels. Both engines opened the 550 core stages and preserved 110 live sessions through rotation. The standalone matched all 2,169 required recordings. The static build passed with ALLOW_MISSING_VOICE=1 and the required TypeScript source filter was empty.

The fresh Carriles bot finished 3/3 with three hearts and no page errors in 73 seconds.

### Honda · the Colossus’s quarry

The native terraces keep their structures, material calls, midair verbs and precision rewards. The Colossus keeps the falling craters, rolling slabs and expanding shock rings. The new finale gives the player a movable sling with a visible aim arc, falling stones and physical wall rebounds. Drag and release to fire, tap the rail to move, or use arrows and Space. The earned relic widens the impact area.

An archived Spanish word names the first moving plate. A wrong hit costs armor or health and repeats the word. Break the next named hinge and put a second shot through the moving core before it closes. The last plate charges the sling, then two clasps require bank shots. A straight shot sparks against the clasp without opening it. The final shot needs a rebound and an open crown. Running out of shots costs armor or health before restocking. No new spoken lines.

Chromium and WebKit passed 32 direct cases across portrait and landscape, including touch pulls, wrong plates, rotation in flight, pause, keyboard release, the hinge follow-up and all three bank shots. Four playback checks matched the next two Spanish orders to their recorded clips without overlap. Eight extra runs completed the clasps and timed crown. Before-and-after screenshots cover each phase. Physical iPhone play and pronunciation listening remain open.

The collection cleared 1,144 automated runs across 55 games and 572 levels. Both engines opened every core stage and preserved 110 rotation sessions. The standalone matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1 and the source TypeScript filter was empty.

The fresh Honda bot finished 2/2 with three hearts and no page errors in 39 seconds.

### Aventura · Apolión’s broken bridge

The thirty-two platforming approaches keep their enemies, equipment, Spanish gates and flags. The level-ten handoff now keeps sideways movement and gravity. Rock shelves catch the player on descent. Walking into a gap costs protection or health and returns to the last safe foothold. Phone players keep the translucent joystick and Jump button. The keyboard uses arrows or Space.

First, land on the pictured ward from the Spanish call and stomp the exposed breastplate. On the broken bridge, the new ward gives a second jump in midair. Apolión sends a ground wave across the gap. In the last phase, two descending strikes release the wing latches. The moving shield alternates between a red deflection and a green opening for the finishing stomp. A mistaken ward repeats the call. Successful wards reuse words already credited in the native stage. No new spoken lines.

The browser probes covered one-way landings, a wrong ward, loss and recovery at a gap, jumping during rotation, the second jump, both latches, a deflected stomp, defeat and Retry. The archived audio matched the first two calls and played them in order without overlap. The translucent joystick and Jump button accepted two independent contacts in Chromium and WebKit. Chromium also steered and jumped using browser-generated simultaneous touch contact events in both orientations. Before-and-after screenshots cover the three finale phases. Physical iPhone play and human pronunciation remain open.

Chromium and WebKit passed 40 targeted cases plus the two simultaneous touch runs. Eight seeded finales confirmed both released latches and a descending strike through the open heart. Landscape WebKit sampled 90 frames at a median interval of 17 ms and a maximum of 18 ms. The 24 sampled paints created no gradients.

The collection cleared all 1,144 automated runs across 55 games and 572 levels. The standalone opened every core stage in both engines, preserved 110 live rotation sessions and matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1. The source TypeScript diagnostic filter was empty.

The fresh Aventura bot finished 3/3 with three hearts and no page errors in 60 seconds.

### Comecocos · the Night Hunger’s chase

Comecocos uses an overhead chase maze. The player keeps moving down a legal corridor and can queue a turn before reaching a corner. The twenty native layouts retain their dots, territory favors, tunnels, interceptions and Spanish word grades. The level-ten fight now keeps those movement and pursuit rules through three new chambers.

The first fruit lets the player clear five embers under protection before chasing the Shade. The second chamber has a timed grille and two hunters. Take the side tunnel to break their protection, then tag both. The first capture sends the eyes home and pays two coins. In the last chamber, a powered run lights both lanterns while the Night Hunger tries to intercept. Its heart opens briefly for the winning contact. The earned relic extends reversal by 2.5 seconds. A wrong fruit costs armor or health and repeats the same order. Recovery keeps the cleared embers, tunnel crossing and lanterns. No new spoken lines.

Both browsers exercised a continuous swipe, a turn queued at a wall, rotation mid-corridor, the wrong fruit, the ember quota, a real tunnel crossing, both captures, both lanterns, and defeat followed by Retry. Playback checks matched all three calls to their archived Spanish files without overlap. The native physics suite confirmed twenty distinct connected boards and independently approachable fruits in all ten territories. Before-and-after screenshots cover the three finale phases. Physical iPhone play and human pronunciation remain open.

Chromium and WebKit passed 36 direct cases in portrait and landscape. Eight further seeded finales ended with both lanterns and a powered contact during the opening. Landscape WebKit sampled 90 frame intervals no higher than 19 ms. The 24 sampled paints created no gradients. The collection cleared 1,144 automated runs across 55 games and 572 levels. Both engines opened each of the 550 core stages and preserved 110 rotation sessions. The standalone matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1, and the source TypeScript diagnostic filter was empty.

The fresh Comecocos bot finished 3/3 with three hearts and no page errors in 62 seconds.

### Vuelo · the Gavilán’s storm route

Vuelo’s native thirty-six gates keep their feather calls, wind, rhythm counts, companion routes and medals. The level-ten encounter now scrolls past a fixed flight line. A tap, Space or Up applies a wing stroke. Gravity and gusts change altitude between strokes. Each stage changes the openings, scenery and attack motion while preserving the native lesson results.

The first named feather protects against one physical impact. The hawk’s dive and the canyon lips have real collision heights. The second feather cuts gust acceleration to 24% of its normal strength. A clean center ring pays two coins. The last feather strengthens the wing stroke, and both storm seals become checkpoints. The final barrier alternates between high and low eyes. Flying into the closed side triggers an impact and returns the player to the last seal. A wrong feather repeats the same call. No new spoken lines.

The native fixtures covered 500 successful flights, including quota recovery, wind direction, shields, companions, moving signs and precision rewards. The finale probes use touch and keyboard strokes, rotate a live flight, deliberately take the wrong feather and closed eye, measure protected and unprotected wind acceleration, and check defeat and Retry. The playback probes compare the three orders to their archived recordings. Before-and-after screenshots cover all three phases. Physical iPhone play and human pronunciation remain open.

The first guided finale runs overshot the dive aperture. The revised guide predicts each possible flap at the observed input interval and uses the flight’s actual cooldown and wind force. Fifteen modeled pace and input-interval combinations then cleared all three encounters. Chromium and WebKit passed 40 direct cases and 16 additional checks at 50% and 65% speed. Four playback sequences matched all three archived calls and confirmed they played without overlap.

The collection cleared 1,144 automated runs across 55 games and 572 levels. Both engines opened all 550 core stages and preserved 110 rotation sessions. The standalone matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1. The source TypeScript diagnostic filter was empty.

Eight further seeded finales crossed the correct storm eye with both seals. In landscape WebKit, the 90 sampled frame intervals stayed at or below 19 ms and the 24 sampled paints created no gradients.

The fresh Vuelo bot finished 3/3 with three hearts and no page errors in 75 seconds.

### Ahorcado · the Knot’s letter bridge

El Ahorcado keeps its word families, vowel shop, whole-word wager and native crossings. The finale puts incomplete Spanish words on the river route. Tap to launch and drag to adjust the landing, or aim with arrows and jump with Space. Crosswind moves the jump itself. Correct letters secure their ferries, fill the displayed word and pay a coin. Mistakes spend armor or health, reveal the needed letter and replay the same order from the last safe deck. No new spoken lines.

The first room introduces one missing letter and a moving lift. The second needs two letters and a landing while the hanging weight is clear. The last uses three letter anchors and two separately timed locks. A closed landing rebounds to the checkpoint and retains the built span. The level relic widens the usable deck. Shorter words keep their real length, and accented vowels and Ñ retain their marks.

The native fixtures covered one hundred mixed bridges, the vowel economy, the wager, the shared word ending and flood recovery. The finale probes cover the jump arc, touch drag in flight, keyboard aiming, rotation, crosswind, a deliberate wrong ferry, a water loss, both kinds of lock, defeat and Retry. The recording checks match the Spanish calls themselves and measure their playback intervals. Before-and-after captures cover each phase. Physical iPhone play and human pronunciation remain open.

Chromium and WebKit passed 40 direct checks in portrait and landscape and 16 timed-lock checks at 50% and 65% speed. Four playback checks verified the three recorded calls in order without overlap. Eight seeded finales reached the last bank after all three letter anchors and both timed locks.

The collection cleared 1,144 automated runs across 55 games and 572 levels. Both engines opened all 550 core stages and preserved 110 live rotation sessions. The standalone matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1. TypeScript reported no diagnostics under src.

Landscape WebKit kept the 90 sampled frame intervals at or below 19 ms. The 24 sampled paints created no gradients.

The fresh Ahorcado bot finished 5/5 with three hearts and no page errors in 63 seconds.

### Carrera · Auriga’s storm circuit

La Gran Carrera keeps the ten native routes, steering drift, signals, traffic, shortcuts and garage. The level-ten encounter now adds three scrolling sectors against an independently moving rival. Drag to steer and tap Brake or Boost. The arrow keys and Space offer the same actions. The current chassis, motor and tires carry into the finale.

Market freight and a signaling merger make the first overtake a handling problem. The called fuel gives a nitro charge. The canal adds standing water, and the correct tank protects wet-road grip. The storm drawbridge needs the correct fuel, a fast centered takeoff and a centered landing. The finish compares the cars’ actual crossing times. Second place sends the player back to the fuel checkpoint. Wrong fuel consumes protection, repeats the word and keeps the native vocabulary grades. No new spoken lines.

The garage and lap award for level ten now waits for the complete race to finish in first place. A wrong fuel, a failed ramp and a final loss do not advance the garage. The native physics fixture now drives the full update when checking signal timing, so it observes the radio cue before the actual lane change. Before-and-after captures cover the three sectors. Physical iPhone play and human pronunciation remain open.

Chromium and WebKit passed 44 direct cases and 16 more at 50% and 65% speed. The cases cover braking while steering, rotation during a live race, wrong fuel, a slow drawbridge approach, overtaking, a second-place finish, defeat and Retry, and one garage payout after victory. Four audio checks matched three distinct archived calls to their recorded clips and verified they played in order without overlap.

The collection cleared 1,144 automated runs across 55 games and 572 levels. Both engines opened every core stage and preserved 110 live rotation sessions. The standalone matched all 2,169 required recordings. The static build used ALLOW_MISSING_VOICE=1 and the source TypeScript diagnostic filter was empty.

All four equipped chassis passed in both browsers and orientations. Twenty-four modeled setups also cleared the three sectors across stock and equipped vehicles and three speeds. Eight seeded browser finales landed the drawbridge and finished ahead of Auriga. In landscape WebKit, all 90 sampled frame intervals stayed at or below 19 ms, and 24 sampled paints created no gradients.

The fresh Carrera bot finished 8/8 with three hearts and no page errors in 76 seconds.

### Aviones · the Albatros’s carrier sortie

Escuadrilla keeps its native formations, island bombing, escorts, cargo and landing rules. Ten sea profiles now give the native routes different coastline outlines, reefs, atolls, docks and storm terrain. The water paint is cached for the active canvas. Dragging, keyboard steering, Hold Fire and the evasive loop carry into the finale.

The first order powers twin guns. Both engine housings must take actual projectile hits during their separate openings. The second order names the parachute. Hold fire to pick up the pilot and fly alongside the moving escort to deliver them. A shot through the parachute costs protection and repeats the call. Loops spend limited stock and deflect a passing sweep.

The last order equips triple fire. After the cannon shutters have opened and both cannons are disabled, hold fire and follow the approach ring. Then stay aligned with the named side of the moving carrier for 1.12 seconds. Landing on the other side spends protection and keeps the cleared approach. The earned relic adds one armor layer. No new spoken lines or changes to native word credit.

Native fixtures completed a hundred mixed flights and exercised bombing, shields, holding fire, landing accuracy and friendly fire. The targeted browser probes exercise moving flight, rotation, a physical loop over a sweep, wrong supplies, projectile engine hits, an accidental parachute hit, delivery with guns off, both landing outcomes, defeat and Retry. Before-and-after captures cover the finale and the campaign captures cover all ten coastlines. Physical iPhone play and human pronunciation remain open.

Chromium and WebKit passed 44 direct checks and 16 more at 50% and 65% speed. Four playback checks matched three recorded calls per flight and verified their timing without overlap. Twenty browser runs covered all ten coastlines. Eight extra level-ten runs powered the carrier, held the approach ring and landed on the designated deck.

The collection cleared all 1,144 automated runs across 55 games and 572 levels. Both engines opened the 550 core stages and preserved 110 live rotations. All 2,169 required recordings matched the archive. The static build used ALLOW_MISSING_VOICE=1 and the source TypeScript diagnostic filter was empty.

In landscape WebKit, the 90 sampled finale frame intervals stayed at or below 20 ms, with a median of 17 ms. Sampled paints created no gradients in the finale or in native levels 1, 6 and 10 after warming the canvas.

The fresh Aviones bot finished 3/3 with three hearts and no page errors in 55 seconds.

### Rayo Violeta · Aguijón de la Ira

Rayo is a vertically scrolling fortress shooter. Its main challenge is steering under fire while lining up the useful weapon. The native route keeps the alternating cargo, Spanish fortress seals, medal chains, limited plasma, warning and moving barrage gaps, the shelter rescue and the recovery pickup. The audit found that the old level-ten arena replaced those decisions with taps and shared arena actions. The native city also used the same scrolling shapes at all ten levels.

The ten native playfields now have different architecture. Watchtowers, magma bridges, canals, gardens, ice shelves, foundries, arc gates, turbines, ramps and a broken bastion use separately drawn silhouettes and a pre-rendered scrolling tile. The native combat and lesson rules stay intact so that earlier hazards and practiced words keep their existing behavior. Native and finale keyboard pilots can now trigger plasma with X.

Aguijón keeps English text for the controls and the recorded Spanish words for the modules. Flying through the wrong module costs protection and repeats the call. Each matched module reloads plasma and brings a useful gun online. In the relay phase, spread rounds must reach two separated targets during their own firing windows. A close plasma parry clears the screen, pays coins, restores armor and briefly opens the relay covers. The second phase needs beam fire to pass a moving aperture and reach the prism. The last phase needs spread on both outer plates and a manual switch to beam for a moving heart. The heart stays sealed until the plates break. The barrage changes from a moving lane gap to crossing fire and a denser double curtain. Impacts use visible bursts, equipment messages and damage marks. The native Spanish grade survives the fight and Retry returns to the mission.

There are no new spoken lines. The finale calls three different previously completed words through the existing radio. Browser playback checks can establish which archive clips play and when they start. Human pronunciation and physical iPhone play remain open. Further native world review must verify how different its lane challenges, local rewards and non-final guardian encounters feel across the ten levels.

The native model completed 100 mixed flights. All ten levels passed both campaign passes, and four extra seeds passed the three finale phases in both orientations. Chromium and WebKit passed 36 phone-sized interaction cases, 16 more at 50% and 65% speed and 12 desktop cases. Four playback tests each matched three distinct archived clips without overlap. The before-and-after captures cover the level-ten fight. The campaign contact sheet covers all ten native playfields.

The collection passed 1,144 automated runs covering 55 games and 572 levels. Both browser engines opened all 550 core stages and completed 110 in-session rotation checks. All 2,169 required recordings matched the archive. The warmed landscape paints created no gradients in the finale or in native levels 1, 6 and 10. The static build used ALLOW_MISSING_VOICE=1. The TypeScript source diagnostic filter was empty, and the full command still reported 22 diagnostics outside src.

The fresh Rayo bot cleared 3/3 in 58 seconds, with all three hearts and no page errors.

All 90 sampled finale intervals in landscape WebKit stayed at or below 18 ms. The median was 17 ms.

### Vigías de la selva · Jaguar de la Trampa

The audit found ten variants of one scrolling forest and waterfall layout. The generic final arena also dropped the run-and-gun controls. The native routes now have separate bridge locations and spans, waterfall paths, patrol drift and scenery. Existing checkpoints, native vocabulary supply scoring, collapsing bridge warnings, split corridor and tower rules, and both heart milestones remain in play.

The first named package gives a longer jump. Cross the ravine and put real shots through the far trap. The second gives a faster crouch. Hold it through most of the beam sweep at the center and keep low until the sweep clears. Take out both stations. The final package adds an armor layer and twin shots. Disable both lower locks, jump to the high ledge, avoid the marked falling strikes and put elevated fire into the open heart. Wrong cargo still costs a heart and repeats the call. Landing in the ravine consumes protection and respawns on the bank while keeping earned gear. The native Spanish score never changes during the guardian.

The joystick and translucent Jump, Duck and Aim controls are available in portrait and landscape. A second finger can jump without letting go of the joystick. Arrow keys run, jump and duck on desktop. Space changes the firing angle. Pointer movement and the physical jump share the same collision rules.

No new spoken lines. The three calls reuse completed vocabulary and the scanner reuses ¡Agáchate! Physical iPhone grip, human listening and the rest of the collection’s finale audit remain open.

The native physics model completed 100 mixed missions. The final release passed 100 native touch cases and 32 targeted guardian interactions in Chromium and WebKit, plus 12 desktop cases and 24 guardian cases at 50% and 65% speed. Twenty campaign runs covered all ten routes. Eight additional level-ten runs cleared all three Jaguar phases. Before-and-after captures cover the guardian and the campaign captures cover all ten routes.

The static build passed with ALLOW_MISSING_VOICE=1. The TypeScript source diagnostic filter was empty. The full check still reported 22 diagnostics outside src. The collection cleared 1,144 runs covering 55 games and 572 levels, and passed 110 live rotation probes covering all 550 core stages. All 2,169 required recordings matched their archive entries. Cached native supply art reduced warmed paint from two new linear gradients per frame to zero. The sampled finale also created zero gradients.

The local transcription screen matched castillo and cama. It flagged silla and ¡Agáchate! for listening or replacement. Those two source recordings are also flagged in the collection's existing transcript audit. The local preview retains the original audio assets.

The fresh Selva bot cleared 3/3 in 75 seconds, with all three hearts and no page errors.

Four isolated playback runs matched the three gear recordings and the scanner warning in order with no overlap. An earlier concurrent playback probe did not capture the charge recording. The release probe ran after the fresh bot and captured it in both browsers and orientations. Landscape WebKit sampled 90 live finale frame intervals with a median of 17 ms and a maximum of 19 ms.

### Selva speech follow-up

The delayed gear call reproduced with a queue of native score announcements. The old build played score audio for more than eleven seconds before the first guardian order. The transition now discards pending native calls while allowing the active recording to finish. Native score callbacks expire when the tower is cleared, and the radio warms queued clips that need a playback-start callback. The gear becomes collectible when its order starts, with a 1.5-game-second visual fallback. The scanner starts its warning earlier so the player has time to duck.

The same archive keys now hold a verified recording of silla from the voice dataset and a new take of ¡Agáchate! in the approved narrator voice. The independent transcript check identified silla exactly at all six tested speeds. It identified the warning at all six after folding accent marks and retained the written accent at normal speed. No new spoken lines. Pronunciation still needs a human listening pass.

Four isolated backlog cases in Chromium and WebKit, in portrait and landscape, started the first live order in 447–559 ms. All four ordinary trials and all four backlog trials played the three module calls and scanner cue in order without overlap. The radio fixture confirmed that retiring queued native cues leaves the current recording intact. Six Gemas audio cases checked the existing fast, missing and delayed playback paths.

The release passed 1,144 automated stage runs across 55 games and 572 levels, 110 rotation probes, 100 native touch cases, 36 phone-sized Jaguar checks, 14 desktop checks and 32 slower-speed checks. The archive check matched all 2,169 required recordings. The wider voice audit found 15 objective audio flags across 11,323 entries, including 12 absent files.

The fresh Selva bot cleared 3/3 in 75 seconds with all three hearts and no page errors.

### Zona Celeste · Ojo de la Jactancia

The audit found four relay layouts shared by all ten levels, a repeated painted river and one fixed gate gap. The native campaign now has ten separate landscapes and different relay coordinates, currents, patrol waves and gate openings. Each clean gate pass unlocks that route's perk. The original hidden life towers, timed core, wingman, required vocabulary strikes and exit rules remain in play.

The finale keeps the air gun and the forward bomb sight. The first Spanish order names a ground receiver. Hit it with a bomb, then line up actual forward shots on both moving aerial mirrors. The second order names the floodgate. A tracked current displaces the bomb sight. Once the called gate is hit, fly through its moving opening as the wall reaches the aircraft. Crossing outside that opening costs protection and leaves the gate unlocked for another try. The final order arms twin shots. Bomb both moving ground locks through their openings and put sustained air fire into the exposed iris while dodging marked barrage lanes.

A wrong receiver costs one heart, repeats the same word and leaves the player's earlier grade intact. A touch test caught a cooldown that prevented another bomb after a wrong hit. The repair was verified through a failed drop followed by the correct drop using the real phone control. The phone has a transparent joystick and an independent Bomb button in both orientations. A second finger can bomb without interrupting steering. Direct drag and arrow-key flight remain available. Moving the directions above the arena also keeps the aircraft visible at the very rear.

The native mission hands the radio to the guardian after discarding stale queued announcements. The three target calls reuse completed vocabulary. The gap warning uses the same Entre line and its existing archive key. Its old clip was transcribed as Entré at five of six playback speeds. The replacement uses the verified recording of the same word and matched at all six speeds. There are no new spoken lines. The source diagnostic filter was empty and the static build used ALLOW_MISSING_VOICE=1. The full TypeScript command still reported 22 diagnostics outside src.

The native physics model cleared 100 mixed flights. Twenty campaign runs covered every Zona level, and eight additional level-ten runs cleared all three boss phases. Chromium and WebKit passed 40 phone-sized guardian cases, 100 native touch cases, 16 desktop cases and 32 guardian checks at 50% and 65% speed. The rear-flight checks read the rendered cockpit pixels as well as the aircraft coordinates. The before-and-after captures cover the finale, and the campaign captures cover the ten native routes.

The warmed landscape paints allocated zero gradients in the finale and in native levels 1, 6 and 10. The build before the corrective Entre recording and the released build have identical game bundle bytes.

The published build cleared all 1,144 automated runs across 55 games and 572 levels. The two browser engines opened all 550 core stages and retained 110 live rotation sessions. All 2,169 required recordings matched their archive entries. Human listening, physical iPhone play and the remaining finale reviews are still open.

Eight live playback trials matched the three target clips and Entre in order with no overlap. Four included a scripted queue of native score calls. The first order started within 527 ms in each backlog trial. The fresh Zona bot completed 3/3 in 86 seconds with all three hearts and no page errors. All 90 sampled finale frames in landscape WebKit stayed at or below 19 ms.

### Escudo de la ciudad · Lluvia de Azufre

The audit found that all ten missions used the same skyline and largely the same wave rhythm. The native city defense now uses ten drawn skylines with different routes to the three districts. Its first three waves use authored entry and target sequences. The fourth combines those approaches with the concentrated siege on a marked district. A three-comet chain pays the local reward. Rewards include extra rounds, repairs, wide clouds and district supply. The four-wave structure, Spanish battery orders, convoy, cargo repair, and survivor tally carry forward because they are the main decisions in the city defense.

The finale keeps actual timed rounds, finite station ammunition and expanding chain reactions. In the first phase, arm the named silo and save the marked town from split comets. In the second, lead shots ahead of a moving convoy as it reloads each battery it passes. In the third, break the left vent from A and the right vent from C, then time a blast through the moving furnace's open window. Losing the marked town blocks victory until a named-battery intercept repairs it. A wrong station costs a heart and repeats the same word without spending ammunition or changing the earlier Spanish grade. Local effects distinguish a wrong choice, a district loss, a convoy hit and a clean interception chain. Tap a battery and then the point of interception, or use keys 1–3, the arrows and Space.

The updated standalone archive matched all 2,169 required recordings. No spoken text or recordings changed. The first order drops stale native calls but allows an active clip to finish. Four normal and four backlog playback trials identified the three live orders in order without overlap. The first clip started 1,221–1,225 ms after dispatch in the backlog cases. Independent transcription matched the three target clips used by the fixture and the recorded red warning. The fallback test played the same fight with speech suppressed. The release adds no browser speech-recognition input to this game.

The native physics suite cleared 100 mixed defenses and verified the split warning, convoy reload, smart comet, local chain perk, cargo repair and priority-district fail rule. The finale model cleared 60 mixed seeded and speed cases. Chromium and WebKit passed 36 phone-sized boss interactions, 16 desktop interactions, 32 slower-speed cases, 100 native touch inputs, and 28 focused campaign runs. Live session rotation preserved a round in flight and its remaining ammunition. The warm-paint samples at native levels one, six and ten and in the last phase allocated zero watched gradients. The shared canvas projection still reads a transform while drawing strokes. Physical phone play and human pronunciation acceptance remain open.

The published build passed 1,144 stage runs across the 55 games and 572 stages, with every level-ten attempt reaching all three phases. The 110 layout probes preserved the active session and used the full landscape canvas. The fresh Escudo bot finished 3/3 in 72 seconds with three hearts and no page errors. A 90-frame WebKit sample in the furnace phase had a median of 17 ms, with no frame interval above 20 ms.

### Lluvia de Meteoros · Cometa del Juicio

The prior comet had its own silhouette and moving attacks, but the player used the shared guardian steering and prompts. The finale now retains turn and thrust, coasting, wrapped motion and timed projectiles. The ten native belts, thirty entry formations, belt powers, patrol, tethered salvage and word grading carry forward. They already support the arcade decisions on the way to the finale.

Mine the first called rock to earn armor and an emergency jump. The two pieces of the comet split into fast fragments that still have physical collisions. In the second phase, lead a shot to the moving tow's cable, steer to the named parcel, then cross the drifting extraction gate with it. In the last phase, a named crystal charges the repulsion pulse. The pulse redirects nearby rocks and briefly opens the possibility of hitting the moving core. The core must be open when a real shot reaches it. The pulse recharges if its window expires so the pilot can try again. Portrait and landscape keep separate controls for turning, thrust, fire, jump and pulse. Keyboard players use the arrows, Space and X.

A wrong mineral or parcel produces a visible hull failure, costs a heart under the standard damage rules and repeats the same word. A hit from a hazard does not alter the word grade. Losing a carried parcel leaves it near the wreck to collect again. Correct hits preserve the six native grades and use words already collected on that run. There are no new spoken lines. Stale native radio gives way to the first guardian order. A quiet or unavailable recording reveals the written word after the listening window.

All 60 final-phase model cases cleared, exercising five speeds and every target position. The browser suites passed 280 native interactions, 40 phone-sized finale checks, 16 desktop checks, and 48 slower-speed finale checks. Trusted Chromium touch input verified simultaneous steering and thrust and release in both orientations. Browser checks verified the wrong-ore and wrong-parcel retries, actual projectile travel, forward inertia over a seam, moving cargo delivery, physical repulsion, retrying a closed core, and losing and restarting the game. The exact release completed 28 focused campaigns and 1,144 collection-wide stage runs across 55 games and 572 stages. All 110 rotation probes passed. The fresh Meteoros bot finished 3/3 in 66 seconds with three hearts and no page errors.

The file matched 2,169 required archive recordings. Independent transcriptions matched cama, ventana, silla and the red warning. Eight playback trials recorded all three chapter orders in sequence without overlap. The first order started after 505–570 ms in the four native backlog trials. Warm landscape paints on levels one, six, ten and the final core allocated zero watched gradients. The shared canvas still reads transforms for strokes. In the 90-frame WebKit sample of the final core, every frame interval stayed below 20 ms. Human pronunciation acceptance and sustained physical phone play remain open.

### Enjambre de Neón · Reina de Luz Falsa

The audit found three authored Queen attacks that ran over shared guardian movement. The finale now carries the original twin-stick controls, the shot deflection from live wells, contact hazards, recovery pulses and physical extraction into level ten. All ten native floor plans, well powers, tagged rewards and survival objectives carry forward. The native arenas and finale share the pointer ownership handler and cockpit drawing. The new core uses cached word cards, and the native arena also caches well, enemy and gate cards by word and size. A late-loading pictogram shows the English clue until the picture is ready.

Shoot the named well to charge each phase. First, strafe away from the bright ray and hit the live prisms. Hits on mirrors send an actual projectile back. Next, shoot both cage latches and guide the ship through the shifting opening to the portal. Finally, spend a pulse in range to push the swarm back and open the moving Queen's core, shoot the exposed plates, then fly through the extraction portal. An expired window can restore the last pulse. The rotating spokes have a safe inner hub and outer path. The state remains playable with both touch sticks, or arrows and IJKL with Space for the pulse.

A wrong well costs a heart under the standard damage rules, sends two drones and repeats the same word. It clears stale player projectiles so the prior shot cannot arm a new order. Hazards and boss rewards leave the original Spanish grades intact. The early beam now leaves the starting shield intact through the listening window. A silent run reveals the written order after 1.54 game seconds. The three chapters reuse existing recordings and add no spoken lines.

The physics fixtures verified the live ray, safe reflections, both safe bands around the spokes, rejection of shots from an older order and recharge after an unused opening. The finale model cleared all 60 speed and word-position cases. Browser cases independently verified deflected projectiles, wrong-well feedback, reflecting shots, movement against the closed cage, timed extraction, losing and retrying, opposite keyboard strafe and fire, and independent stick capture, cancellation and pause. Trusted Chromium touch events tested two concurrent contacts, crossing the center and releasing them after rotation. Physical iPhone play and human pronunciation acceptance remain open.

The release passed 1,144 stage runs across 55 games and 572 stages, all 110 rotation probes and 28 additional Neón campaigns. Both browsers passed 240 native controls cases, 36 phone-sized finale cases, 14 desktop cases and 48 slower-speed cases. Each well displayed a readable fallback when the picture-sheet request was blocked in Chromium and WebKit. Warm landscape paints in the native stages and finale allocated none of the sampled linear or radial gradients. The shared canvas still reads transforms for geometry. The static build succeeded, and the TypeScript filter reported no diagnostics in source.

The standalone file matched all 2,169 required archive recordings. In eight playback trials, the three chapter orders played in order with no overlap. The first live order began within 456–559 ms in the four queued-radio trials. Independent transcription matched the fixture's cama, ventana, silla and the red warning.

The fresh bot finished 3/3 in 66 seconds with three hearts and no page errors. In 90 landscape WebKit frame intervals sampled during the final phase, the median was 17 ms and the longest interval was 19 ms.

### Las Campanas Voladoras · Búho del Sueño

The audit found repeated cloud approaches across the ten levels and a finale built on shared movement prompts. The ten native routes now use their own terrain, bell entrances, air formations and ground-sign lanes. Correct catches add a local perk. These include a wider ground strike, reflective cover, a longer owl stun and an earlier bomb recharge. The original wingmen, extending arms, named sign, chain scoring and native owl quota carry forward. The native field caches its word cards and shows a readable clue while a picture sheet loads.

In the first finale phase, hit the real cloud, juggle the bell to the called picture, then fly underneath to catch it. A hit on the false cloud instead releases a counter-volley. The catch opens two moving owl faceplates to forward fire. In the next phase, a named bell charges two ground bombs. Line up each floor baffle, wait for the bomb to arrive and fly through the moving arch. Missing both strikes permits another bell to bring replacements. In the last phase, the named catch stuns the owl. Hit both moving wings during that window, then catch the falling extraction bell. A missed stun window permits another try.

Two-pilot mode carries over from the native campaign. Each touch stays with its own plane after the pilots cross. Passing changes the announced receiver, and the bell stays high through the receiver's steering window with a visual fallback. A wrong picture or receiver costs a heart under the standard damage rules and brings back the same word. A physical hit does not regrade the native Spanish answers. No new spoken text was added. The three stages use completed vocabulary from that campaign and reveal its written form if the recording does not start.

The physics fixtures covered missed bombs, expired stun windows, wrong pictures, the wrong receiver and all ten catch rewards. The model passed 120 finale phases spanning solo and co-op flight, five speeds and four vocabulary arrangements. Both browser engines tested the bomb's travel, actual juggling, reflected sparks, decoy penalty, relay, wrong-receiver retry, two simultaneous drags, actual stun and complete extraction. Trusted Chromium input verified the two-pilot crossing after portrait and landscape rotation. Physical play with two people on one phone remains open.

The old Azul and Rosa pilot cues failed the independent transcript screen at the five tested rates. The Azul replacement isolates the existing Azul from an archived direction cue. The Rosa replacement joins the opening from Rojo with the ending from casa. The uppercase commands and lowercase vocabulary entries use these same replacements. The utterance text stays the same. Both final recordings matched at 82%, 90%, 100%, 108% and 116% playback speed. Sixteen browser playback trials checked the three chapter words, stale native queues and both actual co-op recordings. The called receiver's clip began after the Spanish order. Human pronunciation acceptance remains open.

The release passed all 1,144 collection stage runs across 55 games and 572 stages, and all 110 rotation probes. The focused campaign checks passed 20 solo runs, 20 native co-op runs and eight extra seeded level-ten runs. The browser suites passed 44 phone finale checks, 14 desktop checks, 56 slower-speed checks, 200 native control scenarios and 16 real layout hit tests. The standalone archive matched all 2,169 required recordings. Warm landscape paints at levels one, six and ten and in the final wing phase allocated zero watched gradients. On a narrow portrait viewport, a long English prompt can wrap over the top edge of the owl title.

The fresh bot finished 3/3 in 53 seconds with three hearts and no page errors. In a 90-frame landscape WebKit run during the last phase, the median frame interval was 17 ms and the longest interval was 18 ms.

### Nave con Módulo · Cerco de Hierro

Ten flight yards have their own scenery, shutter heights, sweep timing and equipment rewards. The first openings teach the striped hazard and safe rear lane. Later routes change which lane to approach from, how long to hold and which reward prepares the next run. Core flight, pod recall, front and rear guarding, guided fire, floor-following missiles and the native Spanish quota carry forward.

The finale opens after the native quota. First the physical module must hit the called shutter, then the ship has to fly through the moving opening. Next the player catches Guiado and Terrestre in order and uses each weapon on a different circuit. A lost or missed kit comes back. Last the rear module opens the moving iris. Three fully charged shots break the armor, and the ship must reach the closing extraction dock. A wrong pictured shutter causes a visible blast, spends one heart and repeats the same order. Ship damage and earlier Spanish grades keep their original rules.

The orders reuse practiced words, Guiado, Terrestre, Uno, Dos and Tres. No new spoken lines. The three count keys now use the matching lower-case vocabulary recordings under their original filenames. Those archived clips matched the intended numbers at all 15 tested speeds and word combinations. The earlier files matched 3 of 15. Live playback checked the two learned-word orders, both missile calls, and the charge count in sequence without overlap. Stale orders are dropped on phase transition or when their charge is cancelled.

The independent model cleared 60 finale combinations and 100 native cases. The native browser suite ran 140 interaction checks. The finale passed 94 interaction checks across Chromium and WebKit at the normal, gentle and practice paces, plus 12 audio scenarios. Trusted touch held Charge and steered simultaneously in both orientations. Twenty opening and campaign runs plus eight additional seeded level-ten runs passed. Before and after screenshots cover the ten yards and all three final phases.

The complete sweep passed 1,100 core runs and all 44 additional Aventura runs. The standalone preview opened all 550 stages in both browsers, kept 110 live sessions through both rotations and passed the 2,169-asset audio inventory. Screen paint after warm-up created no new canvas gradients in the sampled rounds. Existing transform queries still allocate during draw. Physical iPhone behavior, microphone verification, human pronunciation and play feel remain open.

The fresh level-one bot finished 3/3 in 53 seconds with three hearts and zero page errors. The required source TypeScript filter was empty. The static build passed with the missing-voice allowance. The unrestricted TypeScript command still reports diagnostics in the pre-existing QA scratch files outside src.

### Cápsulas de Poder · Dragón del Fardo

Ten canyon profiles change the scenery and the flight. Vent sides and cycles, shutter sweep, enemy formations and clean-section rewards vary by route. A clean section can clear incoming fire, grant escorts, extend boost, refill the shield or arm a beam. Existing cargo recovery, the optional Lento pod, switchable fire, marked armored mouths, terrain missile locks, gun tiers and the native boss gate remain.

Dragón del Fardo inherits guns, escorts and shield from the canyon run. In each phase the called picture capsule becomes an equipment pickup. The first powers a wider volley against two independently timed shackles. The second opens a missile route along each wall, with a falling shield to catch after both impacts. The third arms a close-range laser that only damages the exposed heart. The ship then retreats through two moving gaps and reaches the rear arch under a collapsing fire line. Wrong cargo spends one heart, repeats the order and preserves the earlier Spanish grades. Shield catches, armor breaks and crashes use separate visual and audio feedback. The phone's Equip button uses the active capsule rack while the joystick remains held.

The finale reuses three distinct words the player practiced in the canyon. No new spoken text. The existing ¡Abajo! and Velocidad clips now reuse matching archived recordings. Misil uses a new take of the same word in the narrator voice, screened at 80, 90, 100, 108 and 116 percent playback. The archived replacement warnings matched at all three sampled speeds. Eight live cue checks in Chromium and WebKit played the three finale recordings in sequence without overlap, including after deliberately queueing native score announcements. Silent runs still complete with written Spanish orders.

The model passed 300 phase cases over five speeds and both coordinate projections. The existing 13 native fixture groups passed, including 50 sharp-bend cargo deliveries and 110 arena resupplies. Browser interaction checks exercise wrong cargo, the two shackle windows, order of the wall missiles, laser range, the escape, session continuity through rotation, silent play and retry. Before and after captures cover all ten routes and the three boss phases. Physical iPhone play, microphone use, human pronunciation and play feel remain open.

Chromium and WebKit passed 28 release-build controller scenarios. Desktop and slower-pace checks added 52 cases. Native browser checks passed 160 scenarios. Trusted touch steered and equipped simultaneously in portrait and landscape. All 20 Cápsulas campaign runs finished with full progress and all eight extra level-ten seed runs cleared. Both browsers opened all ten levels of all 55 games and retained 110 sessions through both rotations. The standalone audio inventory matched all 2,169 required recordings.

The full release sweep cleared 1,099 of 1,100 core campaigns and all 44 extra Aventura runs. One Bloques level-seven landscape run completed all 16 words and lost its last life during the guardian. Twelve focused desktop and landscape replays over six seeds passed. The original loss remains open. Warm landscape paint samples allocated no new gradients. Shared drawing code still queries transforms. The required source TypeScript filter was empty and the static build passed with the missing-voice allowance. The global strict voice check still reports unresolved corpus entries outside this game.

The fresh level-one bot finished 5/5 in 80 seconds with three hearts and zero page errors.

### Bloques · Mantis de Pereza level-seven recovery

The level-seven guardian previously warned where its projectiles started. Their path could then catch the player at the middle glyph. In twelve matched last-heart scenarios spanning six seeds, nine baseline runs lost. The Mantis now warns across the lane its claws will sweep, alternates the direction and leaves an opening between sweeps. Both the claw art and the live hit check use the same timing and lane. The guide waits above or below a blocked route and resumes the three-glyph trace when the claws pass. The native workshop, glyph order, health cost and Spanish grade carryover remain in force. No spoken lines changed.

All twelve last-heart runs cleared with the new warning and timing. In twelve additional browser scenarios, remaining in the forecast stripe cost the last life and stepping out before the strike preserved it through victory. Those cases used regular canvas input in desktop, portrait and landscape. No extra words were credited or marked wrong. All 20 Bloques campaigns across ten levels passed. Before and after screenshots show the original point warnings and the new full-lane forecast.

The published candidate passed all 1,100 core campaigns and all 44 extra Aventura runs. The fresh Bloques bot finished 10/10 in 39 seconds with three hearts and zero page errors. The required source TypeScript filter was empty. The static build passed with the missing-voice allowance, and the standalone audio inventory matched all 2,169 required recordings.

### Defensor del Valle · Raptor de Peregrinos

Ten native valley routes retain their terrain, shelters, rescue quota, hunter commitments and earned relief rewards. Each has its own landmarks on a cached parallax layer. The new final valley keeps real horizontal wrap and a live radar for the ship, refugees, carrier, shelters, pulse charge and exit. The player brings the native shield and a stored pulse into the fight.

First shoot the lifter, catch the falling traveler and carry them through a high ring before landing at the spoken refuge. Then collect Pulso, fly within range and clear the falling nets before opening the second carrier. Last the Raptor marks and commits to a dive. Only fire that connects during its recovery damages it. The last traveler still needs a physical catch and shelter landing. That rescue opens a distant exit while volleys continue. Wrong shelters spend a heart and return the same order. Abandoned travelers can be recaptured and freed again. Neither physical damage nor a finale rescue records a new grade.

The finale reuses three different words from the native run. Pulso is a new recording of the same word. The previous capitalized clip and its archived lowercase counterpart were both transcribed as “Bulso” at three speeds. The replacement matched Pulso at 80, 90, 100, 108 and 116 percent. The sampled shelter clips matched at all three tested speeds. No spoken text changed. Physical iPhone play, microphone recognition, human pronunciation and play feel remain open.

The 240-case flight model cleared every phase at five speeds and both coordinate projections. An identical set started with one heart and also cleared. Chromium and WebKit passed 36 baseline-pace phone interactions, 16 desktop interactions and 56 slow-pace phone interactions. Both browsers exercised wrap, wrong shelter, the required high ring, pulse range, recapture, final extraction, silent play and Salto. Trusted touch held steering while starting Salto in portrait and while spending Pulso in landscape. Eight live audio cases started the verified shelter and Pulso clips in sequence without overlap, including with queued native score calls. The native radio fixture also passed its missing-clip and closeout checks.

Twenty focused campaigns and eight additional seeded finale campaigns passed with the Spanish quota intact. All 120 native browser interaction scenarios passed. Before and after captures cover all ten route openings and all three finale phases. The standalone preview opened all 550 stages in each browser and preserved all 110 live sessions through both rotations. Its required audio inventory matched 2,169 recordings. Warm final landscape drawing created no new gradients in the sample. Shared canvas transforms still allocate during drawing.

The full preview sweep passed all 1,100 core attempts and 44 additional Aventura attempts. The required source TypeScript filter was empty. The static build passed with the missing-voice allowance.

The fresh bot finished 3/3 in 79 seconds with three hearts and zero page errors. The structural pilgrimage audit again found 150 distinct standard guardian samples, 55 final silhouette and arena assignments, and 550 place and power combinations. These structural samples accompany the browser interaction tests for the live rescue finale.

### El Túnel de Palabras · Gusano del Abismo

The ten native shapes keep their existing rail geometry, open ends, named fuel, depths, warp gates, enemy families and local rewards. Their surfaces now use ten color pairs so the walls and rails have their own depth cues.

Gusano del Abismo stays on the rim. Park at the called vent to open a spread volley. The wing shots intercept rising threats and center shots break the moving exposed segments. In the second chamber, the centre shot must strike the named fuel. Hold Clear to strip the armor, then resume aimed fire. The final jaws open a physical descent with three thorn shelves and shifting safe lanes. A thorn impact returns the pilot to the same shelf. At the end the ship must reach the called exit. A wrong vent, fuel canister or exit costs a heart and repeats the word. An untouched fuel canister can return. Physical hits preserve vocabulary credit. The finale calls three different words from the native run and retains a silent caption fallback.

The dedicated model cleared 180 phases across five speeds and twelve starting profiles. The same 180 scenarios completed when starting with one heart. A real two-finger touch steered the rim and held a charged Clear at the same time in portrait and landscape. The second finger releases the charge independently. Browser checks use actual pointer and keyboard events to exercise the correct and incorrect vent, named fuel, early hold, rotation, descent, thorn impact and exit.

The finale played three archived orders in sequence without overlap in eight live playback tests, including queued native reward calls. All 30 native shape and first-target pairs played in order across the three browser layouts, with gaps of 261–1,498 ms. Both replaced clips passed the audible-signal check at all three widths. El lazo and La uve use replacement recordings of the same text. The El lazo recording matched at all five tested rates. The La uve recording was transcribed as “la V” at normal and slow playback and at two faster rates. The 90 percent sample was ambiguous. Human pronunciation acceptance remains open. No spoken text changed.

Chromium and WebKit passed 36 phone interactions, 16 desktop interactions and 56 slower-pace phone interactions. The native physics checks and all 100 native interaction cases passed. The 20 focused campaigns and eight additional seeded finale campaigns finished with full Spanish progress. The complete sweep cleared all 1,100 core campaigns and the 44 extra Aventura campaigns. The two audio replacements left the tested JavaScript bundle byte-identical. The standalone audio inventory matched all 2,169 required recordings.

Both browsers opened all 550 stages and retained 110 sessions through portrait and landscape rotation. The structural audit passed for the 150 standard guardians and 55 final silhouette and arena assignments. Warm painting of the finale created no new gradients in the sample. Shared canvas transforms still allocate. The required source TypeScript filter was empty and the static build passed with the missing-voice allowance. Physical iPhone behavior, microphone recognition, human pronunciation and play feel remain open.

The fresh level-one bot finished 3/3 in 58 seconds with three hearts and zero page errors.

### El Ciempiés de Palabras · Oruga de la Culpa

The ten gardens vary cap spacing, gaps, depth colors and the available firing lanes. The existing wave rules, scoring and vocabulary schedule carry forward. Poisoned caps, a growing garden and two independent late-wave chains keep changing how the narrow lanes play.

The first chamber opens when a bullet hits the named root. The next shot has to split the chain through the middle. Both halves can turn or drop into the player’s space. The second root drops a physical key. Clear its two escorts, catch the key and reach the bunker to store a ground blast. The last chamber forecasts each poison lane, then exposes the moving head for aimed fire. The player must fly to the exit while the remaining pests are still active. A wrong root costs one heart and repeats the same order. A physical hit preserves Spanish credit. The three named roots use words earned during the native run. The caption fallback enables silent play.

The 210-case model passed at five speeds and passed again when it started with one heart. Chromium and WebKit passed 32 phone-sized interactions, 14 desktop interactions and 48 slower-pace interactions. The actions covered wrong roots, a real chain split, a falling key and live escorts, the stored blast, an exposed head, exit, rotation, silent play and the full steering bounds. Two trusted touch contacts independently steered and spent Clear in portrait and landscape.

No new spoken text. The replacement El azul recording matched at all five transcription speeds from 80 to 116 percent, with an audible peak of −3.4 dB. The three native repair recordings played on their three beats without overlap on desktop Chromium and in both phone-sized WebKit orientations.

All 20 focused campaigns, all 1,100 collection campaigns and 44 extra Aventura campaigns finished with the Spanish quota intact. Before and after captures cover the ten garden openings and three finale phases. The TypeScript source filter was empty and the static build passed using the missing-voice allowance. The 24-frame final-landscape sample produced no gradient allocations. Shared canvas transforms still allocate. Physical iPhone controls, microphone recognition, human listening and hands-on play feel remain open.

The fresh level-one bot finished 3/3 in 59 seconds with 3 hearts and zero page errors. Eight extra seeded finale attempts passed. Both browsers opened 550 stages and retained all 110 live sessions through rotation. Eight playback checks verified the archived finale orders played in sequence without overlap, including with native reward calls queued. The standalone voice inventory matched all 2,169 required clips. The replacement left the tested JavaScript bundle byte-identical.

### Justa del cielo · Jinete de la Envidia

Ten courses vary the floor plan, ledge spacing, shelf materials, direction of gusts and sky. The native rivals keep their height, pursuit and hatchling rules. Wooden skid recovery, the triple payout and a rescue carry forward. The dragon and hot zone now have drawn animated warnings. The native phone pad stays available in portrait and can sustain a flap while the other thumb steers.

Jinete de la Envidia stays in an aerial joust. The sentry takes two high-lance hits. Both eggs fall into the arena, and the called picture must be intercepted before it hatches. Two outriders guard the second approach. Carry the named egg to a physical tower landing to bank armor. In the final sky, touch the called banner, leave the marked lane and strike from above during recovery. The rider gains a second and then third simultaneous dive lane as its armor falls. The last strike opens the signal tower, where landing completes the stage. Wrong eggs and banners cost a heart and replay the word. Earlier Spanish credit survives all fight damage. The rival uses its own armored sprite and falling trails.

No spoken text changed. The finale uses three distinct words earned during the native flight. Caption fallback covers muted or unavailable playback. The seven native cues and three sampled vocabulary words matched automated transcription at 85, 100 and 113 percent. A real-clock festival replay on desktop Chromium and on both WebKit phone layouts played Primero, Segundo and Tercero on their matching objectives without overlap, earning the triple payout and rescue.

The 210-case flight model passed at five speeds and repeated all cases with one heart. Browser inputs exercised a height-based duel, a wrong egg, real hatching, banking armor, three distinct dive forecasts, a wrong banner, safe wrap, silent play and rotation. Trusted two-contact input independently held steering and flap at levels one and ten in both phone orientations. Manual device acceptance, microphone recognition and human listening remain open.

Chromium and WebKit passed 36 phone-sized checks, 16 desktop checks and 64 checks at slower speeds. The eight queued and ordinary live playback checks matched the expected finale words in sequence. One hundred native browser checks exercised the ten routes. The 20 focused campaigns and eight additional seeded finales cleared at full Spanish progress. The complete release sweep passed all 1,100 core runs and 44 additional Aventura runs. Both preview browsers opened all 550 stages and retained 110 live sessions through rotation. The audio inventory matched all 2,169 required recordings.

Before and after captures cover ten openings and three finale phases. Extra captures show the falling eggs, reserve landing and three simultaneous dives in play. Warm painting used no new gradient allocations and measured 1 ms at the 95th percentile in the 24-frame landscape finale sample. The shared canvas projection still allocates transforms. TypeScript reported no source diagnostics, and the static build passed with the missing-voice allowance.

The fresh level-one bot finished 3/3 in 72 seconds with three hearts and zero page errors.

### Cumbres de jade · Esfinge del Mérito

The ten courses retain 24 connected peak maps. The final encounter now uses the same diagonal jumps on three new pyramids with different skyline art and attack rules. The native word quota, green-before-gold rule, twin capture, serpent warning and escape-disc rewards remain in play. Native armor and unused discs carry into the finale.

Land on the called rune to freeze the hunters and open both directions of the broken seam. Reach the three carved stones to end the first chamber. In the second, the named lower rune earns a disc that the player rides to the apex. Its arrival banks armor. In the final chamber, the Sphinx telegraphs which stones will flare. Light the three seals and jump to the illuminated summit to win. A wrong rune costs a heart and repeats the same order. Falling spends armor or a heart while preserving Spanish credit. The campaign replay found a stalled seal after a player landed before its cooldown expired. The seal now lights when the cooldown ends if the player stays on it.

No spoken text changed. Three finale orders use words earned on the native course. A caption appears when audio is unavailable, muted or delayed. The previous Sucio sample transcribed inconsistently at normal and fast playback. Its replacement transcribed as Sucio at all five sampled speeds. The archived recordings for the native disc and twin still play in the appropriate stages. Human pronunciation, physical iPhone controls and live microphone recognition remain open.

The model passed 1,620 phase runs across five speeds and three input cadences. That includes last-heart runs and recovery after deliberately taking the wrong rune. Chromium and WebKit passed 28 phone-sized and 12 desktop interactions plus 48 slower-pace interactions. The twelve cooldown replays proved that a second jump was unnecessary. Trusted phone-sized taps reached a tile through the arrow pad and opened the rune by tapping its tile after rotation in both directions. The original physics suite passed, including every one of the 24 native maps and 160 native rune routes.

All 20 focused campaigns and eight seeded finale attempts reached full Spanish progress. Before and after captures cover all ten route openings and all three finale phases. Additional captures show the freeze, disc flight and active ward. Both engines opened 550 stages and retained 110 live sessions through rotation. Eight live narration runs verified finale order and overlap, including queued reward calls. The audio archive matched 2,169 required recordings. The source TypeScript filter was empty and the static build passed with the missing-voice allowance. Warm painting in the 24-frame final landscape sample made no new gradients. The shared canvas projection still allocates transforms.

The 1,100-run collection sweep had one landscape loss in Burbujas level ten after full Spanish credit. Cumbres completed both core level-ten runs after the seal fix. All 44 extra Aventura runs passed. The Burbujas failure is tracked separately from the Sphinx fix.

The fresh level-one bot finished 3/3 in 73 seconds with 3 hearts and zero page errors.

### Burbujas · safer Leviathan approaches

The Cumbres release sweep recorded one landscape loss with all 20 Spanish credits. Replays of that level showed the route guide leading the player through the bank-shot warning before it reached the highlighted target. The guide and the requested hint now evaluate the approach against the same moving bubble geometry as the collision test. They keep a clear route or select a nearby opening ahead of the cast. Manual movement, the projectile hitboxes, and all three attack phases retain their existing rules. No spoken lines changed.

All sixteen seeded desktop and landscape replays cleared at full Spanish credit with two hearts. Fifteen of the sixteen equivalent runs before the change finished with one heart. The new fixture checks that the hint leaves an active bank line and preserves a clear gap. The previous bank, pressure ring and rising volley collision checks still pass.

The follow-up passed all 1,100 core campaign runs and all 44 additional Aventura runs with full Spanish progress. Chromium and WebKit passed 280 native Burbujas checks. Before and after captures cover the ten openings and each Leviathan phase. There were no source TypeScript diagnostics. The standalone preview inventory matched all 2,169 required recordings.

The fresh level-one bot finished 12/12 in 43 seconds with 3 hearts and no page errors.

### Galerías de ámbar · Topo de la Incredulidad

The ten native approaches vary shaft openings and rock colors. The opening message explains that a supply can be tapped to dig toward it and that Pump needs a clear tunnel. A tapped path that stays blocked now exits automatic movement and shows how to dig around the obstruction. The original timed food, short and long hose behavior, rock catches and loading of the miner remain available.

All three finale chambers use a live grid. Dig through the wooden prop and move aside. The falling boulder has to reach the armored Mole to crack the shell. The called tank extends the hose and the Mole takes pressure damage only along an open, aligned tunnel. Its exposed and protected states use different rings. The final brace opens the center return route. Warning columns show where the next cave-in will fall. Pump the last pursuer, reach the miner and physically return with them to the lift. A decoy supply costs one heart and repeats the original word. Falls and pursuer impacts preserve earlier Spanish credit. Earned helmet and hose upgrades carry forward.

The model passed 1,080 phase cases at five speeds and three input cadences, including 540 one-heart cases. Chromium and WebKit passed 28 phone-sized interactions, 12 desktop interactions and 48 slower-pace interactions. The input checks covered the physical prop, wrong supply, a hose blocked by soil, a real pump hit, the warned column, miner pickup, lift return and rotation. Trusted touch events held steering and Pump separately in portrait and landscape. The native production fixture exercised a timed-out route and returned control without a health or Spanish penalty.

The full gameplay build passed 1,100 core runs and 44 additional Aventura runs. Forty focused Galerías runs covered desktop and both phone orientations, and eight seeded finale replays also finished with the word quota intact. Before and after captures cover ten openings and three finale phases. The final landscape paint sample produced no new gradients. Shared canvas transforms still allocate. The required TypeScript source filter was empty.

No new spoken text. Abajo and La zanahoria use existing, verified recordings of the same lines. Both matched transcription at five tested playback speeds. The asset switch left the tested gameplay bundle byte-identical. Human pronunciation, physical iPhone play and live microphone recognition remain open.

The fresh level-one bot finished 3/3 in 50 seconds with three hearts and no page errors. A 90-frame WebKit landscape sample had a 17 ms median, 18 ms 95th percentile and 20 ms maximum. Both browsers opened all 550 stages and kept 110 sessions through rotation. The standalone audio inventory matched 2,169 required recordings. All eight ordinary and queued finale narration tests used the three earned clips in sequence without overlap. The two updated cue recordings also played in sequence on desktop Chromium and both WebKit phone sizes. The hundred native browser scenarios passed. The static build passed using the missing-voice allowance.

### Cocina a contrarreloj · Glotón del Banquete

The arcade kitchen reference uses a side view, platform gaps and ladders, and ingredients that fall when the player walks over every section. A good route drops several layers onto a pursuer or gives the player time to get away. Pepper buys a short escape window. The existing ten kitchens already deliver that loop across twenty shift layouts. They keep their recipes, pantries, movement, scores, and timing. The level-ten guardian previously switched to shared crate, dock and lane challenges.

The finale now uses three separate ladder layouts. In the first, completing all three sections of the named ingredient drops the upper layer. It strikes two lower layers on its way to the Glutton. In the second, the chef collects a named ticket, carries the matching order down to the oven and waits for the shutter to open. In the third, opposing stacks disable the Glutton while its bellows warn the player away from hot lanes. The chef has to reach the oven, pick up the last plate and carry it through the exit. Lifting the plate briefly vents the kitchen and stuns the guards. Existing pepper, emergency reserve and active shield carry into the battle. Nearby pursuers can also be staggered by a stack impact. A wrong ticket costs one heart and replays the same Spanish word. Hazard hits leave earlier word credit intact.

The Glutton has drawn brass bellows, visible recoil, a furnace that lights as steam builds, and matching warning stripes on the affected floors. Independent touch controls let the chef steer and launch pepper together. Each phase displays the current goal. A missing recording falls back to a caption while the kitchen stays active. No new spoken text was added.

The phase model passed 1,080 cases across five speeds and three guide cadences, including 540 with one heart. Chromium and WebKit passed 28 phone checks, 14 desktop checks and 56 slower-pace phone checks. Tested interactions included actual layer descent and two impacts, the wrong-ticket retry, pepper range, the announced steam lane, plate pickup, door delivery and rotation. Two Chromium two-finger checks held movement and pepper separately in portrait and landscape. The native fixture passed the ladder, cascade, reserve and venue routing checks, and 100 native browser cases passed. Eight playback checks decoded the three expected finale words in order, including with the outgoing narration queue filled, and detected no overlap.

The full build cleared all 1,100 core runs and 44 extra Aventura runs at full Spanish progress. Forty focused runs covered desktop and both phone orientations, and eight seeded finales also cleared. Chromium and WebKit each opened 550 levels and retained 55 sessions through rotation. Before and after screenshots cover the ten openings and three finale phases. A 90-frame landscape WebKit sample measured 17 ms median, 18 ms 95th percentile and 19 ms maximum. The 24-frame paint sample made no gradients. Shared drawing code still uses canvas transform objects. The source TypeScript filter was empty. The static build passed with `ALLOW_MISSING_VOICE=1`. The fresh level-one bot finished 3/3 in 62 seconds with three hearts and no page errors.

The standalone inventory contained the 2,169 required recordings. Ten sampled kitchen and finale recordings matched transcription across three playback speeds. The same check read “¡Cuatro capas!” as either words or the equivalent numeral. It often read the existing “¡Tres capas!” as “Dres capas.” The candidate edits did not improve it reliably enough to replace the original. Human pronunciation, physical iPhone play and live microphone recognition remain open.

### Pompas de luna · Carcelera de Nácar

The original is a single-screen platform capture game. Running, jumping, blowing and bursting bubbles lets the player contain moving enemies on a stack of shelves. Air currents carry prisoners away and adjacent bubbles can chain. Escapists come back angry. A delayed clear brings a pursuing ghost. The existing lagoon already uses those rules, the L-U-N-A bonus, elemental attacks and fruit. Its six shelf patterns had repeated through the ten courses. The previous level-ten guardian used the shared ferry, orbit and rebound encounters.

The ten lagoons now have authored shelf approaches and a named moon reward in each. The landmarks range from a salt palace to bridges in mist and a coral harbor. Landing on the moon shelf can yield bonus coins, faster bubble shots, a longer protective wave or a combination of those benefits. The six-room pacing, spelling, fruit, color guardian and level-seven recovery remain. A popped decoy now spends a heart, retains the same order and contributes no attack. A captive that escapes the bubble becomes angry while leaving the word and its grade intact. Elemental hits now display the Spanish cue and a larger burst on the playfield.

The Warden's first phase uses an actual traveling bubble to trap a named creature. Catch up to the captive and burst it to launch a volley toward the pearl shutter. The second phase requires a real moon bounce onto the raised shelf and two captive shots to break the chains. The third moves the opening across three pearl shutters, forecasts undertow on the floor, and then releases a tide pursuer. The player must bounce up and leave through the exposed door. The boss keeps armor, the earned moon bonus and any remaining rapid-fire charge from the native stage. New tutorial and action labels are visual.

There are no new spoken lines. Fuego, Agua and La manzana now use the archived recordings of those same words. The three chosen recordings matched transcription at five playback speeds. Rayo and La pera still need clearer takes or a human listening review. A missed or unavailable finale cue falls back to a caption.

The finale model passed 1,080 phase cases at five speeds and three guide cadences, including 540 with one heart. Chromium and WebKit passed 32 phone checks, 16 desktop checks and 64 slower-pace phone checks. The checks covered a physical capture and launch, the decoy penalty and replay, moon lift and drop-through, an undertow warning, a tide hit and the actual exit. Two trusted two-finger checks held steering and firing independently. The native browser suite passed 280 cases. The native fixture cleared 100 mixed runs and all 729 level-seven carrier sequences and checked ten shelf rewards.

Eight browser audio checks identified the three expected finale words in order even with queued speech. The three replacement cues played in sequence on desktop Chromium and both phone-sized WebKit layouts. The standalone preview matched the 2,169 required recordings. The full regression cleared 1,100 core runs and 44 additional Aventura runs at full Spanish credit. Forty targeted campaigns and eight seeded finales also finished. Before and after screenshots cover the ten openings and three finale phases. Both browsers opened all 550 levels and retained 110 sessions through rotation. The TypeScript source filter was empty. The static build passed with the missing-voice allowance. A 90-frame landscape WebKit sample recorded a 17 ms median, an 18 ms 95th percentile and a 19 ms maximum. The paint sample made no gradients. Shared drawing still uses transform objects. Physical iPhone play, human pronunciation and live microphone recognition remain open.

The fresh level-one bot finished 3/3 in 56 seconds with three lives and no page errors.

### Puentes de luz · Diluvio de la Duda

The original arcade reference is a vertical climb. Cast a curved bridge, walk up its surface, then jump to a higher ledge. The same bridge can fall onto a patrol underneath. The rising tide limits time at each shelf. Color jewels reward planned casts and deliberate pickups on the way up. Puentes already used those rules, seven ordered jewels, four ascents, a waterfall vault, a crab shortcut and moving summit targets. Its old level-ten finale switched to shared steps and terminals.

The ten routes use authored ledge curves, different widths and heights, and their own illustrated landmarks. A named gem changes the duration of the freeze, the water level and the reach of the next frozen arc. The original waterfall entry, timeout and return continue to preserve the pending jewel and held freeze. The original four hazards and Spanish labels remain.

Diluvio now begins with a physical climb using the named freeze. The player must walk up the powered arc and reach the summit. In phase two, the player climbs to a gem shelf, aims an arc above the visible moving sluice, and drops the arc onto it. The last phase puts three called gems on successive shelves. Falling arcs must cross the moving targets, and the last shutter can block a mistimed hit. A surge column warns before it hits. After opening all three sluices, the player still has to get to the summit above the faster water. A wrong gem costs one heart and returns the same word. The flood pushes the player back to a dry ledge without erasing progress. An earned spring, freeze and arc streak carry into the finale.

No new spoken lines. Naranja, Amarillo and Verde use clearer takes of the same recorded words, each matched at five tested playback speeds. The native color and hazard cues remain available. Violeta still needs human listening because the automatic transcript could not distinguish its spelling.

The finale model cleared 1,080 phase cases at five speeds and three input cadences, including 540 one-heart cases. Chromium and WebKit passed 32 default phone checks, 16 desktop checks, two keyboard checks and 64 checks at the two slower settings. The scenarios covered a bare cast, actual arc traversal and jump, frost, a decoy and its retry, a dropped arc hitting the moving sluice, a tide loss, and all three gates followed by the physical summit. Trusted touch held direction and cast independently in portrait and landscape. The native browser suite passed 400 cases, its standalone checks demonstrated gem playback and aim in three profiles, and the 100 mixed native routes cleared. The native fixture also verified all ten route rewards.

The five finale requests played in order with no overlap in eight browser cases, including with the native queue full. All three replacement clips played in sequence in desktop Chromium and both phone-sized WebKit layouts. The standalone inventory matched the 2,169 required recordings, and the recordings update left the tested gameplay bundle byte-identical. All 1,100 core runs, 44 extra Aventura runs, 40 focused campaigns and eight seeded finales cleared at full Spanish credit. Both browsers opened all 550 levels and retained 110 sessions through rotation. Screenshots cover the ten openings and three finale phases. The source TypeScript filter was empty. The static build passed with the missing-voice allowance. The 90-frame landscape sample measured 17 ms median, 18 ms 95th percentile and 20 ms maximum. The paint sample made no gradients. Shared drawing still uses transform objects. The fresh level-one bot finished 3/3 in 62 seconds with three hearts and no page errors. Physical iPhone play, live microphone recognition and human pronunciation remain open.

### Alud de palabras · Oso de la Frialdad

The arcade reference is a single-screen platform game. The player moves across ice banks, buries enemies in snow and kicks completed snowballs into other creatures. The roll falls off shelf edges, keeps its momentum and earns escalating chain rewards. A buried enemy thaws if left alone. A free enemy can take a heart on contact. The current native game keeps that rhythm across five rooms. Its four independent flask timers, named crates, cover, dismount prize and weather forecasts already belonged to live play. The old level-ten encounter replaced those actions with shared rebound and crate objectives.

The ten snowfields now have authored bank arrangements and distinct flask rewards for the named crate. The native weather order, thaw, cover and bonus dismount remain. In the first finale room, bury the called creature and kick its snowball off the shelf into the Bear. The second room requires a real hailstone to hit the frozen penguin before the player can ride the called snowball and jump off at the raised gate. The last room uses three separate launch shelves and a timed armor opening. Chain impacts leave flasks and two consecutive impacts grant armor. After the last hit, the avalanche advances and the player has to climb to the hatch. The native shield, remaining strength and flight carry forward. An early kick tap at a nearby frozen creature waits for the current throw to finish. A wrong kick costs one heart and repeats that word. Physical impacts preserve the word tally.

No new spoken lines. The earlier Tormenta clip often transcribed as a different word. The existing alternate matched at all five tested playback speeds and now supplies that same cue. The phase queues cancel stale forecasts. Viento and Granizo still need human listening review.

The finale model cleared 1,080 cases over five speeds and three input cadences, including 540 one-heart cases. Chromium and WebKit passed 36 default phone checks, 18 desktop checks, two keyboard checks and 72 checks at slower settings. The tests exercised actual snow impacts, the wrong-creature retry, a thaw, a hailstone hitting frozen cover, mounting and dismounting, chained snowballs, and the avalanche escape. Trusted two-finger input passed in both orientations. Native browser tests cleared 320 cases and the native fixture cleared 100 mixed routes.

Five called creatures played in order in eight browser checks, including with an existing speech backlog. Three native cues played in sequence in desktop Chromium and both phone-sized WebKit layouts. The standalone preview matched all 2,169 required recordings. The regression finished 1,100 core runs and 44 extra Aventura runs with full Spanish credit. Forty focused and eight seeded finale runs cleared. Both browsers opened all 550 levels and retained 110 sessions through rotation. The TypeScript source filter was empty and the static build passed with the missing-voice allowance. In the 90-frame landscape sample, the median was 17 ms, the 95th percentile was 18 ms and the maximum was 19 ms. The paint sample created no gradients. Shared drawing still creates transform objects. Physical iPhone play, live microphone recognition and human pronunciation remain open.

The fresh level-one bot finished 3/3 in 79 seconds with two hearts and no page errors.

### Historical upgrade recheck · Deletrea and Frases

Deletrea has a narrator recording for all 12,587 syllable occurrences across 4,649 audited vocabulary entries. The standalone archive check verified the embedded clip bytes. Chromium and WebKit passed 64 fresh chamber checks across both orientations, including 24 real playback checks. The checks confirmed mo–ne–da and the accented display pa–trón, with the existing tron clip playing for the second chamber. The playback fixture now reads patrón directly from the shipped vocabulary so an unrelated practice unlock cannot exclude it. The fixture uses the first English gloss to fit the temple's length limit. The shipping vocabulary and the audio were unchanged by this recheck.

Frases passed its duel scenarios in both engines and both orientations. Replay debits two seconds at level one and three seconds at levels four, seven and ten from the same clock the field mission uses. At level ten, the fully assembled sentence was scrambled before dispatch. Repairing the correct pair released the crew, while a missed repair cost one heart and returned the same order without grading Spanish. Screenshots show both live desks side by side. The rival resumed work after losing its actual next piece, with a longer delay for a stolen verb. A rival that finished first sent its own sentence from the right radio channel and summoned a patrol. No new recordings were needed.

### Historical upgrade recheck · Conecta cable width and bridge

The newest build passed 1,344 constructed boards, including all 256 width combinations of the eight-circuit 9×9 finale. Chromium and WebKit completed all ten chapters with narrow-only, wide-only and mixed packs. The browser cases verified two occupied lanes per long label, one lane per short label, full board coverage, the absence of a spare bridge in river towns and the spoken light-up order. The small-pack finale, moving endpoints beside wide cables, shorts and overload recovery also passed.

A new regression exercises the bridge after the named cable passes. In both browsers across all ten chapters, the deck folded over an intact underpass and the bridge control could not reopen it while the upper wire remained in place. Returning to that wire's source removed only the upper cable. Its replacement folded the same bridge again without paying duplicate Spanish credit or removing the lower cable. This repair allows a damaged board to remain solvable. The game and its recordings were unchanged.

### Historical upgrade recheck · Bandejas returns and day economy

Chromium and WebKit passed 200 fresh browser cases across the ten markets and both orientations. Forty campaigns earned full Spanish credit. The day clock consistently fell across ordinary sales, inspection, festival and the final sale. The model measured the exact 120-second deadline, including an interrupted drag. A spoiled delivery cost 20 reputation, reduced the next sale's payment and preserved the ticket. Compost paid two coins without another reputation loss. Three clean sales restored five reputation points.

Forty additional pointer checks confirmed that a rejected crate staging sends the parcel back onto the moving belt while both the clock and waiting customer's patience run down. The player recovered the actual parcel, staged it in the right crate and completed the sale. The staged mistake cost no life and submitted no Spanish grade. Explicit delivery of the wrong vocabulary item still costs one life and returns the same ticket under the learning contract. The game and its voice assets were unchanged.

### Historical upgrade recheck · Bloques tucks and directional clues

All 26 model checks passed. The square's sideways tuck preserves its orientation and only pays a shield and spin credit after a valid landing. Unsupported, blocked and ordinary rotations do not count. The other piece treatments and the three-technique multiplier also passed.

Two hundred browser scenarios across ten levels, two engines and both phone layouts confirmed the three live clue directions and completed excavation and duel missions. Six standalone playback checks identified the real archived recordings for Izquierda, El tesoro está abajo and Derecha. Each finished after the current vocabulary recording had finished. The clue does not count as an answer and appears with the matching arrow as the piece moves relative to the buried column.

### Historical upgrade recheck · Columnas cascade speech

The current static build played all 120 expected color clips across ten levels in Chromium and WebKit. Each run reproduced a four-wave cascade and a follow-up drop, with rojo heard a second time. The probe matched each actual decoded recording, checked its duration, and verified the order and non-overlap. Level five repeated the test at 80% playback. Both browsers also passed the level-ten probe with the embedded recordings in the current phone preview. An initial preview probe used the catalog URL and could not find a visible Play button. The game-specific preview URL opened the intended session and passed.

### Píldoras · audible germ warnings

The timed behavior audit confirmed that germs can hop, multiply or freeze a capsule before the first drop and during unrelated placements. The first live run exposed a missed voice cue on chapter five. Its warning was still in the speech queue when the germ changed the board. A visible mutation now keeps its caption up while the existing radio finishes the preceding line. The recording leaves time to react when it starts. A muted or missing clip falls back to the caption, and a stalled request cannot hold the germ indefinitely. Capsule movement, rotation and dropping continue throughout. An overlapping drop still cancels the mutation. Offscreen germs keep their own timers. There are no new or changed spoken lines.

Chromium and WebKit passed 260 interaction cases across all ten levels and both orientations, including stalled speech, unrelated drops and blocked mutation targets. Twenty-eight real audio runs checked that the archived warning started early enough. Standalone checks confirmed the anatomy cues, bottle switching, split-dose controls and Spanish credit in desktop, phone portrait and phone landscape. The export matched all 2,169 required narrator clips. The build passed with the missing-voice allowance and the TypeScript source diagnostic filter was empty.

The collection regression cleared 1,099 of 1,100 core runs on the first sweep and all 44 additional Aventura runs. A Bloques level-six landscape attempt reached full Spanish credit and ran out of hearts before guardian entry. Three fresh desktop and landscape pairs replayed that level successfully. The original loss remains in the evidence. All 550 core levels cleared. A physical iPhone and live microphone still need verification.

The fresh level-one bot finished 10/10 in 31 seconds with three hearts and no page errors.

### Gemas · steerable breakers and rival cues

The previous fast drop spoke the right color but locked steering as soon as the recording began. Breakers and diamonds can now shift or rotate during the original descent window. A move keeps the same impact deadline and continues from the visible height. A taller stack blocks the move once the piece has fallen below its top. Ordinary pieces retain their quick, committed drop. No new or changed spoken lines.

Both browser engines used the live touch controls in both orientations to move the breaker after actual audio onset. Twelve steered placements cleared a matching target in the new column and twelve blocked slides preserved the adjacent stack. Six runs confirmed the same steering with the standalone recordings. The cue began 540–842 ms before impact across these checks. Eighteen missing, replaced or delayed clip checks completed without a stale call.

The rival fixture verified that left and right warnings name the column actually stomped. Recalling the invasion stomped a high stack without taking the stored next piece. A staged tournament earned three different calls and saved each one as it won the corresponding match. The voice-speed setting left early rival turns unchanged and extended the late rival's turn interval by a factor of 1.25 at 80% speech speed. The model and 244 targeted browser scenarios passed. The collection sweep finished all 1,100 core campaigns with full Spanish credit. The source TypeScript diagnostic filter was empty. The standalone archive matched 2,169 required clips. Physical iPhone play and a human listening review remain open.

The extra 44 Aventura campaigns also cleared. The fresh Gemas bot finished 10/10 in 37 seconds with three hearts and no page errors.

### Historical upgrade recheck · Burbujas armor

Forty focused browser cases across the ten levels and both phone layouts passed the two-hit armor checks. Nine standalone desktop and phone-sized cases fired at a group of armored bubbles on levels 1, 5 and 10. The first hit cracked all three. The actual derived Otra vez recording retained the original duration and carried 25% of its signal energy in all nine runs. No new spoken lines. Perceived whisper quality and pronunciation on a physical phone remain open.

### Historical upgrade recheck · Tuberías recovery

Twenty-six physics checks passed, including the final-second kick paying double, ordinary enemies sharing a countdown, and a kick invalidating its queued warning. Twenty-six browser cases covered native quake input and the first ten chapters. Desktop Chromium and both phone-sized WebKit layouts played the exact Tres, Dos and ¡Se levanta! clips in order without overlap. The new playback assertion verified that unmarked enemies were still stunned when the actual ¡Se levanta! recording started. No gameplay or voice assets changed.

### Comando · scout warnings below the train

Rescuing an ally on the train or breaking a booby-trapped train cache can open a service hatch. The attacker rises through it from below the screen. A rescued ally calls ¡Abajo! and points at the actual attacker. Its moving position determines whether a downward shot hits. A missed attacker erupts at the hatch and can hurt a nearby player. The hatch sits between the phone controls. A shot directed into it can miss, but a foreground guard or vocabulary robot cannot take that shot. No new or changed spoken lines.

The narrower hatch position and separate shot handling address two failures in the first phone tests. The controls obscured some targets, and a shot through a robot could grade its word. Forty unrestricted input cases across all ten chapters, two browsers and both orientations now reach the hatch and shoot the attacker without changing Spanish credit during the encounter. Twenty-four model checks cover all ten below warnings, ordinary ground and aerial warnings, stale cues, hits, and missed-hatch damage. Both standalone layouts played the exact embedded ¡Abajo! recording while the attacker was active, with no overlapping narration. The static build passed with missing voice allowed. The TypeScript source diagnostic filter was empty. The preview matched all 2,169 required recordings. Physical iPhone and live microphone testing remain open.

The release sweep passed 1,100 core browser campaigns across all 550 game-level combinations and 44 extra Aventura campaigns. Each run finished at full Spanish credit.

The fresh Comando bot finished 7/7 in 72 seconds with three hearts and no page errors.

### Galería de chispas · Mecha de Contienda

The arcade reference is a fixed, overhead maze in which timed cross-shaped blasts break crates, threaten the player and catch guards. Placing a charge blocks its tile temporarily. Steel stops a blast and a breakable crate absorbs the last cell of a ray. Reading the paths before lighting a spark determines whether the player has a way out. The native game retains this structure, its two rooms per gallery, and the tool quota before the exit.

The three-phase finale keeps the same grid and blast rules. A named tool activates the shield and fuse. The second room has a bulkhead between the marked launch tile and the two relays. Plant one spark, throw the other past the bulkhead and let the blasts link. A single blast cannot open the plated gate. The final room requires three separate called tools and timed blasts against opening shutters. The machine warns before sweeping a row or column. After the final shutter breaks, the floor collapses and the player must move through the real exit. Range, spare capacity, glove, and shield can carry over from the native room. Two contacts can move and plant independently. No new or changed spoken lines.

The first manual walkthrough exposed two pickup problems. During a reward transition the old tool could still be collected, and tapping a decoy could take a path through the correct pickup. The transition now clears the tools until the next cue, and tap movement avoids other tool tiles. Wrong pickups cost one heart, repeat the same word, and preserve the finished Spanish quota. Staying in a spark's cross spends shielding or takes physical damage.

The model cleared 360 phases across five speeds, four input cadences, three loadouts and both one-heart and three-heart starts. The native tests preserved 100 mixed exits and the ten tool favors. Both engines passed the complete manual finale, wrong-tool and own-spark damage checks in both phone orientations. Trusted touch held two independent contacts, retained the arena through rotation and then moved and planted with the keyboard. All four standalone audio runs played five calls each in order without overlap. Before and after screenshots cover the three phases.

All 1,100 core campaigns across 55 games and 550 levels finished with full Spanish credit, as did 44 extra Aventura campaigns. The source type diagnostic filter was empty and the build passed with the missing-voice allowance. The standalone preview matched all 2,169 required recordings. Physical phone play, human pronunciation and live microphone recognition remain open.

A 90-frame landscape WebKit sample measured a 17 ms median, an 18 ms 95th percentile and a 19 ms maximum. No new gradients were created during the paint sample. The shared canvas renderer still creates transform objects.

A fresh level-one bot completed 3/3 in 67 seconds with three hearts and zero page errors.

### Campo de pistas · Sembrador de Tropiezos

The native survey uses a top-down six-by-six minefield inspired by the classic deduction puzzle. A number counts its eight neighbors, a zero opens connected ground, and a satisfied number chords its remaining neighbors. Players dig and flag using touch, hold or keyboard. All four native boards and ten terrain, relay and favor profiles remain in place. Daily spelling still reveals the complete target word. The previous finale left that puzzle for a held seal.

The Sembrador now raises three authored minefields with six, eight and ten mines. The orchard teaches the flag-and-clear condition and one radio relay. The broken terrace introduces warnings before row impacts, two relays and a sonar payout for a clean chord. After three relays in the fault chamber, the surveyor must physically cross the opened tiles to the far gate during tremors. The exit requires neighboring steps and flagged mines stay blocked. A wrong relay spends a heart and repeats its order. Ground damage leaves Spanish progress intact. Earned native survey gear carries sonar or a ward into the fight. The pulsating boss, damage flash, reward bursts, row warnings and changes of terrain mark each phase. The Super button stays in the toolbar so the first row remains accessible.

No new or changed spoken lines. The six finale cuts use existing vocabulary. The queue discards obsolete requests and a visible caption covers missing or delayed playback. The finale uses a single deliberate grid contact. A second touch and a canceled gesture cannot trigger the held tile. Native timers, daily maps and Spanish grading rules were kept because they already serve the deduction game.

The model cleared 540 phase runs across five speeds, four input cadences, three gear states and vocabulary packs of one, two and six words. The native fixture checked 8,640 safe openings and passed 100 four-board runs. Both browsers completed manual clue-based digs, flags and chords, the wrong-relay recovery, a tremor impact and the actual exit in portrait and landscape. Both browsers preserved the live field through rotation. Four standalone playback runs played all six cuts in order without overlap. The archive verified 2,169 required clips. A 24-frame landscape paint sample took 1 ms at the 95th percentile and allocated no gradients. Shared canvas drawing still requests transform objects during painting. Physical iPhone play, human pronunciation and live microphone recognition remain open.

The exact release build cleared all 1,100 core browser campaigns and 44 extra Aventura campaigns at full Spanish credit. All 280 native browser cases across both orientations passed. One preliminary portrait launch timed out before testing the game and its fresh retry passed. A 90-frame landscape sample measured 17 ms median, 18 ms at the 95th percentile and 19 ms maximum. Independent local transcription matched the six recorded words used in the playback tests. The required source type diagnostic filter was empty, the full type check reported 22 diagnostics outside src, and the release build passed with the missing-voice allowance.

A fresh level-one bot completed 3/3 in 50 seconds with three hearts and zero page errors.

### Escuadrón de Palabras · Nave del Acusador

Escuadrón is a fixed-screen formation shooter. Its ten sectors keep the original flight paths, advancing rows, diving pairs, tractor capture and rescue, precision runs, Spanish cargo and sector rewards. The audit confirmed that the old finale used a shared shield, terminal and orbit sequence after the native mothership, even though the incoming escorts, mines and gates had their own animations.

The new boss encounter uses physical projectiles throughout. Shoot down the crossing pair and catch the called cargo to breach the moving hull. Fly through the mine screen and shoot the cage to recover your wing and its extra gun. Then aim through the paired blast doors. Each weapon bank and the core get their own cargo call. The boss sheds armor and weapon banks as the shots land, and the last blast opens a gap the pilot must fly through. Correct cargo repairs one hull plate and makes the guns visibly wider and brighter. A wrong pod spends one heart and sends the same order again. The supply courier clears low shots and fresh heavy salvos wait while the pods descend, leaving the existing warnings and lighter fire active. The analog pad and precision button support independent touch contacts. Keyboard flight and Space also work after rotation.

No new or changed spoken text. Finale cargo uses previously learned words. A caption covers missing or delayed playback, and outdated requests expire at the next cargo call. The native shooter art was moved intact into a shared drawing module, and the Accuser adds animated armor, damaged banks and separate sky treatments for its encounters. The native game retains its existing score, cargo grades, controls and mothership threshold behavior.

The model cleared 540 phase runs at five speeds with three equipment loads and three vocabulary pack sizes. The native fixture passed its mixed campaigns and checks for the ten formations, cargo powers, tractor capture, recovery and mothership thresholds. The exact release passed 200 native browser interaction cases. Manual finale walkthroughs in Chromium and WebKit completed each objective through pointer controls in both orientations, including a wrong pod and retry. Two trusted Chromium contacts steered and fired simultaneously in both orientations. The same live session and keyboard controls survived rotation. A preliminary static WebKit walkthrough hit an intermittent overlay during its test setup; the fresh standalone and static walkthroughs cleared.

Four standalone playback runs confirmed the Spanish calls played in order without overlap. Independent local transcription matched every distinct tested recording. The archive matched all 2,169 required clips. All 1,100 core campaigns and 44 extra Aventura campaigns finished at full Spanish credit. The required source diagnostic filter was empty. The full project reported its existing 22 diagnostics outside src. The static build passed with the missing-voice allowance. A 24-frame landscape paint sample took at most 1 ms and made no new gradients. Shared drawing still requests transform objects. In a 90-frame landscape sample the median was 17 ms and the maximum was 18 ms. Physical phone play, human pronunciation and live microphone recognition remain open.

A fresh level-one bot completed 3/3 in 46 seconds with 3 hearts and zero page errors.

### Vigas y Barriles · Gigante Desesperación

The native scaffold uses side-view movement, gravity, ladders, rolling barrels, cable lifts and a physical rescue. Its ten routes, tools, timed escape, named prizes and Spanish grading stay in place. The prior level-ten finale had custom hazard art but still used the shared leap, rebound and gold-step objectives.

The Barred Court now sends real barrels down sloped girders. Take the called hammer, smash a barrel when it enters range, then climb and shatter two real latches. The Suspended Forge uses a named clutch to ride the moving lift, a physical broken catwalk to jump, and a hoist release on the upper deck. Walking into the break drops back to the floor below. In the last room, the called key frees the captive. The player must take three marked drops and then walk the captive out. A drop pressed just before landing is buffered. The Giant telegraphs counterweights, moving gate strikes and barrel launch positions. The hammer splinters the physical barrel, the native route carries a brace or quicker footing into the fight, and each environmental hit stays separate from Spanish grading. The wrong tool takes a heart and brings back the same order.

No added or changed spoken text. Each room reuses a Spanish word collected in the native course to identify its tool bench. A written cue appears if the recording is delayed or missing. The recoded finale does not change the native four-stage climb, tool inventory, timers, voiced warnings or rescue badges.

The model cleared 270 phases at five speeds, with three gear states, different vocabulary packs and both ordinary and unavailable voice. A negative case let a rolling barrel tear through the brace and later cause a hit while keeping the same word. Manual Chromium and WebKit runs on phone-size viewports broke a moving barrel, cut both latches, rode the lift, recovered from a fall through the catwalk, freed the captive and completed the three physical drops. The wrong-bench tests spent one heart and retained the order. Trusted two-finger input ran and jumped together in both orientations, while rotation preserved the live room and keyboard movement. Four standalone playback tests matched the three expected calls in order with no overlap.

The release gameplay bundle cleared all 1,100 core campaigns and 44 extra Aventura campaigns at full Spanish credit. All 160 native browser interaction cases passed. An intermittent static WebKit onboarding panel intercepted an early landscape test. A fresh landscape run through the standalone launcher completed every case. The required source type filter was empty, and the static build passed with the missing-voice allowance. A 24-frame landscape draw sample took at most 1 ms and made no new gradients. The shared canvas still requests transform objects. The live WebKit frame intervals measured 17 ms median, 18 ms at the 95th percentile and 20 ms maximum.

The shared jump call ¡Salta! keeps its existing Spanish text and clip key. The previous recording was transcribed as a different sound at all three comparison speeds. A local Spanish voice re-recording matched the intended call at 88, 100 and 108 percent. The audio refresh left the gameplay bundle byte-identical. All four standalone playback probes decoded the changed clip and started it 6–8 ms after the preceding recording ended. The archive verifier matched all 2,169 required recordings. Zigzag and ¡Se cae! still need a human listening check. Cesta transcribed ambiguously, including a plausible seseo spelling, so no replacement was selected. Human pronunciation and physical iPhone play, including live microphone recognition, remain open.

A fresh level-one bot completed 7/7 in 76 seconds with 3 hearts and zero page errors.

### Mesa de estrellas · Relojero de Vanidad

The native game is a fixed-camera pinball table. Its ten cabinets keep their real rails, launch lanes, timed flippers, named bumper claims, return favors, saves and Celestial Crown. The previous Relojero switched to shared light and orbit objectives after the native win.

The Relojero now uses three physical tables. Choose the return lane called in Spanish, launch through that chute and take the charged ball into the gear gallery. The second table locks the actual ball and returns two live balls through separate chutes. Hit two returns while the table is in multiball. The final cabinet uses moving shutters. Break the right and left banks with physical rebounds and shoot through the opening to stop the dial. Choosing the wrong launch lane spends a heart and brings back the same order. An unprotected drain spends a heart and leaves the Spanish grade intact. The native spare, magnet and score boost can carry into the fight. Two contacts hold separate flippers, and releasing one leaves the other up. Nudge, tilt, drain protection and the magnet remain explicit controls.

No spoken text or recordings changed. Each new phase calls a word already collected on the native table. The written lane order appears if audio cannot start. The new tables and the existing table share normal-vector collision logic. The native solver, return favors and stage objectives remain as tested.

The model cleared 270 phase runs across five speeds with varied gear, vocabulary packs and recording availability. Negative cases verified the wrong-channel penalty, a real saved ball and the penalty for the next unprotected drain. All 320 native Chromium and WebKit interaction cases passed across the ten cabinets and both orientations. Twelve manual finale walkthroughs verified actual flipper rebounds, both balls in play, impacts on the moving shutter and the final dial. Trusted two-contact checks in both orientations held both flippers, released one without dropping the other and verified the same session and keyboard controls after rotation. A preliminary static WebKit walkthrough met onboarding chrome. The direct standalone launcher passed the equivalent cases.

All 1,100 core and 44 extra Aventura campaigns cleared at full Spanish credit. The source diagnostic filter was empty and the full check reported the existing 22 diagnostics outside src. The static build passed with the missing-voice allowance. Four standalone run-throughs played the three expected word recordings in order with no overlap. Independent local transcription matched silla, ventana and cama, and the standalone archive matched 2,169 required clips. A 24-frame landscape paint sample took at most 1 ms without new gradient objects, while shared drawing still asks for transform objects. A live 90-frame landscape sample showed a 17 ms median and 18 ms maximum. The physical iPhone, human pronunciation and live microphone recognition remain open.

A fresh level-one bot completed 3/3 in 51 seconds with 3 hearts and zero page errors.

### Clave de colores · Camaleón de la Mentira

Clave de colores is the letter-deduction game. Its native ten vaults, daily seals, clue purchases, timed ward rushes, Spanish quota and same-word retries stay in place. The prior Camaleón used a shared light-and-timing objective after the native climb. The expanded finale takes place in three physical vaults and uses the same duplicate-aware green and yellow rules as the native puzzle.

An exact letter position powers its own arch before the entire word is solved. The first vault makes the player walk through three keyed arches. In the mirror vault, timed shutters block physical movement until their openings. In the last room, the full code and all three seals renew the ward and wake the Camaleón in its far lair. The player has to reach the open exit while it follows the actual corridor. Tongue strikes mark their row or column before firing. Using up the probe reserve costs a heart and retains the word, clues and seals. Walking into a live attack is a hazard and the native Spanish credit stays intact. The larger movement controls appear when the code is open.

No new or altered spoken lines. The three passwords draw on the existing vocabulary, and a caption appears if the speech cannot start. The native and finale scenes share the production letter folding and duplicate-aware scoring. The native keyboard releases when the mission hands over to the chase. Its existing controls still work before that changeover.

The model passed 270 phases at five speeds, including 90 pursuits. The negative case proved a closed arch blocks movement, a partial green opens it, and exhausting the probe reserve keeps the seal and the same word. Manual browser runs in both orientations exercised that partial solution, the real shutter, bad-probe recovery and the chase. Two trusted touch contacts moved and typed independently in Chromium. The live vault persisted through rotation and the keyboard continued to edit and move afterward. Four standalone playback runs played the three expected calls in sequence without overlap.

The exact gameplay build passed all 1,100 core browser runs and 44 extra Aventura runs at full Spanish credit, plus 360 native interaction checks across portrait and landscape. The standalone archive verified all 2,169 required narrator recordings. Independent local transcription matched puerta, pantano and ventana. The source diagnostic filter was empty, with 22 existing diagnostics outside src. The static build passed with the missing-voice allowance. A 24-frame landscape paint sample took at most 1 ms with no new gradients. Shared canvas drawing still requests transform objects. The 90-frame live landscape sample measured 17 ms median, 18 ms at the 95th percentile and 19 ms maximum. Physical iPhone controls, live microphone recognition and human pronunciation review remain open.

A fresh level-one bot completed 3/3 in 51 seconds with 3 hearts and zero page errors.

### Letras cruzadas · Censor del Testimonio

The native crossword places two or more clues on shared letters, with an ink budget and streets that open as words are completed. Its ten districts, existing purchases and Spanish grading stay in place. The previous Censor asked the player to follow tracing and timing instructions after the crossword ended.

The new finale has three connected rooms. Copy Spanish clues across actual shared letters, then walk the printed routes to collect the seals. In the press, follow the stamp warning or brace the shared junction to keep it open. Carry the bound testimony through the moving ink and time the final action at the illuminated desk. Purchased vellum, hint currency and quick crossing carry forward. Checking an incorrect clue costs one heart and keeps that word, solved letters and collected seals. Pressure and ink use the hazard path. The finale preserves the Spanish credit earned in the native district.

No new or altered spoken lines. The finale speaks existing clue words and shows the clue text if the recording cannot start. On touch screens the keyboard becomes a movement pad after the clues are copied. Simultaneous touch contacts allow moving and typing. The desktop keyboard hands off from the native district to the finale.

The model passed 270 phases across five speeds, three vocabulary pack sizes and three loadouts, with and without recordings. All 280 native browser checks, 12 manual finale checks and two trusted touch checks passed. The standalone file verified 2,169 required audio keys. Chromium and WebKit each completed the standalone finale in portrait and landscape while all eight selected clues in each run played through in order with no overlap. A 90-frame landscape WebKit sample measured 17 ms median, 18 ms at the 95th percentile and 19 ms maximum.

All 1,100 core runs and 44 extra Aventura runs reached full Spanish credit. The static build passed with the configured missing-voice allowance. The source diagnostic filter was empty, with 22 diagnostics elsewhere. Before and after screenshots cover all three finale rooms. Physical iPhone control, microphone recognition and native-speaker review remain open.

An independent transcription matched 14 of 17 recordings sampled from the clue vocabulary. The lowercase clips for pan, cesta and ciudad need native-speaker review. The clips were preserved.

A fresh level-one bot reached 3/3 in 62 seconds with three hearts and zero page errors.

### Bloques de Palabras · Arquitecto de Babel

The falling-block reference uses a fixed well. The player turns and steers shapes under gravity, reads the landing ghost, anticipates the next piece, and clears rows to avoid losing the well. A simple fit becomes a tactical problem when earlier pieces leave a hole. Palabra’s ten workshops, masonry, named deliveries, queue, timed reserves, original rival, native Abismo seals and optional modes remain in place. The prior finale had a separate movement sequence with a rail, a gold catch and a charge plate.

Babel now has two square foundations, two four-row ash vents and two different irregular crown keyways. Each rack needs a correctly routed Spanish material and a separate support. The blows register only when the support produces a real row clear. A wrong receiver costs a heart and reveals the same material. A misaligned shape is knocked loose and can be retried. The Architect telegraphs a falling hammer on one side, a lateral press at lower height, and alternate inner and outer crown jaws. The red cells are the live danger footprint. The native shield, slow fall and ram carry over. A clean set of four rows grants temporary slow gravity in the ash forge. Charged placements light up the rack, completed rows send a blast into the Architect, and the final crown break ends the fight.

No new or altered spoken lines. The fight makes six calls from the existing vocabulary, with a replay button and a caption for missing or delayed playback. Neighboring racks use different words when the word pool permits it. Finale actions preserve the Spanish credit already earned in the workshop. Drag and release, rotation, the drop buttons, physical arrow keys and two simultaneous touch contacts can all operate the real well.

The model passed 405 phases at five speeds with three input cadences, varied equipment and reduced vocabulary packs. It also checked all three attacks with and without a shield. The browser suite cleared twelve manual finale scenarios, four decoded audio runs, and two trusted touch and keyboard rotation cases. Each manual win cleared 15 real rows at 18/18 Spanish credit. The 520 native interaction probes passed across both orientations, along with the isolated Well checks.

The release cleared 1,100 core and 44 extra Aventura campaigns at full Spanish credit. The archive contained all 2,169 required recordings. In each of the four decoded audio runs the six words finished in order without overlap. Existing clips for olla, cesta and oeste were flagged by independent transcription across multiple playback rates. The test replacements were also ambiguous, so the original recordings remain. The Frases microphone event fixture passed sixteen simulated cases across both browsers and both phone orientations. Physical iPhone play and live microphone recognition remain open.

The static build passed with the missing-voice allowance. The source diagnostics filter was empty, with 22 diagnostics elsewhere. Caching the pictured material cards removed 48 gradient allocations from a 24-frame paint probe. The warmed-up finale created zero gradients. The 90-frame landscape sample measured 17 ms median, 19 ms at the 95th percentile and 19 ms maximum. The shared canvas renderer still queries transforms.

A fresh level-one bot finished 10/10 in 39 seconds with three hearts and zero page errors.

### Columnas de Gemas · El pozo del Ídolo

The fixed-camera falling-jewel reference gets its depth from rotating a vertical group, matching three jewels on any axis and watching gravity uncover another match. A tall column changes what the player can reach. The native ten chambers retain their own geology, dangers, charge rewards, alternate rules and buried-prism mission. The previous Idol interrupted that play with a separate path, charge plate and trace.

The Idol now fights over the native 6-by-11 well. Two diagonal circuits cut through the salt bridge. Two horizontal veins crack the press. Each buried crown prism requires a second wave after the first match drops a gap in the column. Both veins in each room share a board. Spare placements and ordinary cascades change the well. A blocked ceiling can collapse loose pieces and cost a heart. Color-blind shape marks stay with each gem, and the boss and gems retain their proportions in both orientations.

The spoken Spanish hue must lead the falling group. In the crown it must be at both ends to make the two-wave cascade. A wrong lead takes one heart, shows the intended color and returns the same group. Physical danger uses the hazard rule. The Idol forecasts the cells it can hit, with alternating salt rain, closing press jaws and staggered crown waves. Attacks can leave actual rubble. A shield, Super and teleport already earned in the native well carry into the fight. The reserve and both cycle directions remain available. No new or changed spoken lines.

The 405 phase cases covered five speeds, three control cadences, different loadouts, reserve moves, free construction, Super and actual attacks with and without a shield. One landscape run exposed an idle fall committing an answer before the player chose a hue. An untouched stack now returns ungraded when it settles into the active vein. The matched attack tests confirmed that gravity alone spends no heart and a real hit still can.

The two browser runs in each orientation verified twelve manual finale cases, including the actual wrong lead and live attack, and four additional standalone runs timed the decoded cues. All six calls finished in order without overlap on each run. Independent transcription matched rojo, verde, azul, amarillo and morado. Trusted touch tests verified dragging and rotating the same stack with two contacts, and keyboard play after screen rotation. The 1,040 native interaction cases and six native color-audio scenarios passed on the previous candidate. The native well remained unchanged through the final aspect and idle-fall fixes.

Physical iPhone play and live microphone recognition remain open.

The exact build passed 1,100 core campaigns and 44 additional Aventura runs at full Spanish credit. Sixteen additional level-ten Columnas runs passed across four seeds and both phone orientations. The isolated native well suite passed 17 checks. The warmed-up finale created no gradients, and its 90-frame landscape sample measured 17 ms median, 18 ms at the 95th percentile and 18 ms maximum. Shared rendering still queries transforms. The archive verified all 2,169 required recordings. The static build passed with the missing-voice allowance. The type check reported no source diagnostics and 22 diagnostics elsewhere.

A fresh level-one bot finished 10/10 in 35 seconds with three hearts and no page errors.

### Pastillas y Virus · Contención del Rencor

The bottle-puzzle reference is a fixed well with moving two-color pills. Rotate the link, steer the two colors into position and clear four in a line. When one half vanishes, the other can fall into a new match. Keeping the inlet open and preparing the next cure make the board a strategy problem. The native Palabra clinic keeps those rules, its ten infection contours, timed wards, serum and final prescription rail. The old post-ward fight switched to a shell, a gold chase and a crate.

The red room now has two linked drain pairs. A single pill needs to close both four-cell lines to cure each pair. The amber ward separates two pills into four relay treatments inside the same bottle. Both halves land independently. A split can be rejoined before a drop, and a wrong first half returns the pair for reordering. The nucleus changes its required color after each physical strike. It uses red, blue and yellow, and the bottle really flips before the last upward dose. The final cure requires all nine treatments. The same Bottle code performs the matches, impacts, gravity and inversion.

A wrong color in a live receiver costs one heart, shows the intended Spanish hue and restores the dose. Unattended gravity cannot grade a prescription. Red attacks leap across alternating lanes, yellow forks diverge, and the cold front advances through marked gaps. Their warning and collision cells agree. The ward can leave loose material or freeze it, and an earned shield, serum and slow fall carry into the fight. The top replay control shows the Spanish word if a recording is delayed or missing. No spoken lines were added or changed.

The model passed 270 phases across five speeds, three input cadences, equipment and voice availability combinations. It also checked split rejoining, recovery after an incorrect half, and six protected or unprotected hazards. Chromium and WebKit passed sixteen manual finale runs in portrait and landscape, plus four decoded-audio runs with all nine cues playing in order without overlap. Independent transcriptions matched the exact rojo, azul and amarillo clips used by the fight. Trusted touch verified steering with one contact and rotating with another. Keyboard play continued on the same board after screen rotation.

The exact build cleared 1,100 core and 44 extra Aventura campaigns at full Spanish credit. It verified 2,169 archive recordings. The warmed-up finale created no gradients. The 90-frame landscape sample measured 17 ms median, 18 ms at the 95th percentile and 20 ms maximum. Shared rendering still queries transforms. The static build passed with the missing-voice allowance. The type check reported zero source diagnostics and 22 diagnostics elsewhere. Physical iPhone play and live microphone recognition remain open.

Both orientation runs passed all 788 native browser cases. The stalled-warning test now sets a known festival timer in its own browser storage. A nearly due festival had legitimately used the free Remedy and cleared the test germ before the warning ended. With that setup isolated, all forty focused warning and charge checks passed. The three standalone native preview checks also decoded the ward alert before a physical containment and split drop. The native board suite verified ten layouts, both gravity directions, 60 adjacent spreads and 60 timed actions.

A fresh level-one bot finished 10/10 in 34 seconds with three hearts and no page errors.

### Burbujas de Palabras · El pozo del Leviatán

The bubble-shooter reference is a fixed chamber. The player steers the cannon, reads its spare color and banks around nearby bubbles. Attaching a third bubble of one color pops the group. Disconnecting another group from the ceiling makes it fall. The native ten wells retain that physics, their individual rewards, optional modes and rear portal. The previous post-portal fight switched to an avatar catching a rebound, following an orbit and breaking a shell.

The Leviathan now has six real clusters on three boards. Bank the current Spanish color around the first chamber and cut off the foam it holds. Then shoot through the moving aperture and match the two tide clusters. At the crown, the frontal shell stops an ascending shot. Get around it, bank against a side and return downward from the roof to pop the rear clusters. A correctly colored shot attaches as the third bubble. Ordinary misses and direct shots against the guard leave the order in play. A wrong hue on the live anchor costs one heart and shows the same Spanish color for the retry.

The native trajectory and the finale share horizontal reflections, aim limits and hex adjacency. The charged primer steadies the current, inherited ice delays the tide, and the rescue shell absorbs an impact. The defender's actual returning banks, expanding pressure ring and upward foam vents can hit the launcher. The marked warnings use the same attack paths. Existing Spanish color clips and the fallback captions cover the ammunition. No spoken lines changed.

The finale model cleared 180 phase cases across five speeds, three input cadences and both voice and equipment states. Six separate hazard cases checked the hit and shield outcomes. Both browsers passed twelve manual finale cases and four additional playback cases across portrait and landscape. The independent aim probe used canvas inputs and verified a real bank, moving aperture and roof return. Each win matched six triples, released eight unsupported bubbles and preserved 20/20 Spanish credit. Trusted input let the second thumb swap while the first held aim, and physical keyboard events continued on the same board after screen rotation.

The native bubble model passed 36 checks. Both native browser orientations passed all 560 interaction cases. The duel fixture now uses a known festival timer, because a timed festival could drop an ordinary collectible before the expected rival volley. The focused duel checks and three actual armor-whisper playback checks passed. Each finale audio run decoded and played its six color calls in order without overlapping another call. Independent clip transcription matched rojo, azul, verde, amarillo and morado.

The exact build cleared 1,100 core and 44 extra Aventura campaigns at full credit. The two level-ten browser profiles reached all three phases for each of 55 unique bosses and 55 distinct final-phase objectives. The standalone also opened all 550 core levels in both browsers and kept all 110 sessions through rotation. The roster checks covered 150 regular guardian silhouettes and attack samples, 55 final opponents and 550 place and power assignments. The static build passed with the missing-voice allowance. The type check reported zero source diagnostics and 22 diagnostics elsewhere. The archive verified all 2,169 required recordings. The warmed-up paint probe created no gradients. The 90-frame WebKit landscape sample measured 17 ms median and 18 ms maximum. Physical iPhone and live microphone verification remain open.

A fresh level-one bot finished 12/12 in 41 seconds with three hearts and zero page errors.

### Collection pronunciation screen

Automated transcription ran locally against the exact file hashes of all 2,169 required narrator recordings. It matched 808 expected texts strictly and flagged 1,361 for follow-up. Of the flagged records, 266 scored below 0.40 similarity and 170 scored at least 0.90. Isolated words, punctuation, accents and spoken numbers affect this comparison. These results prioritize listening and pronunciation work. The standalone recording inventory and timed browser playback are independent checks.

### Collection-wide narrator playback · 22 December

All 55 games played their opening Spanish cues in desktop Chromium and phone-sized WebKit. The 110 game and browser checks recorded 220 completed cues and no overlaps or page errors in the opening samples. Simón needed its rhythm sequence, Adivina used an audio replay, and Letras cruzadas needed the landmark interaction to reach its word cues.

Five recordings were replaced with existing approved recordings of the same words. The affected lines are ¡Fuego!, ¡Roca!, ¡Hielo!, Hielo and ¡Tú! No new spoken text. Automatic transcription matched each replacement at 0.80×, 0.88×, 1.00× and 1.08×. All five replacements decoded and played through in both browsers. The standalone preview contained all 2,169 required assets at the exact checked build bytes.

Transcript screening matched 813 of the 2,169 required recordings and flagged 1,356 for a listening pass. Flags include numeral formatting, accents and short fragments that an automatic transcript cannot reliably judge. Mid-level and boss timing still require sampling beyond the opening runs. Physical-phone touch, microphone recognition, two-finger gestures and sharing remain open.

### Narrator signal and Selva warning

Both Web Audio decoders read all 2,169 required arcade recordings from the standalone archive. Every recording contained measurable speech signal. The quietest recording was the shared ¡Agáchate! warning. Its peak remained below clipping after a 10 dB adjustment to the existing recording. The adjustment keeps the clip key, text and original duration. Local transcription recognized the warning at all four tested speeds after the adjustment, with the accent absent from the automatic transcript at the two slower speeds.

The Jaguar finale check rejected the old recording for low signal. The revised clip passed eight voice and queued-message cases across Chromium and WebKit in portrait and landscape. The check follows the actual warning and the next spoken target through the game's audio channel. It verifies the source has enough signal to hear and that the warning starts before the attack.

The manifest also contained 12 missing recordings for obsolete versions of six game guides. The current corpus generator omits those lines. Removing the dead entries leaves every current guide, recording and game clip in place. Separate app-wide voice issues remain in the strict check. The current corpus includes 80 lines absent from the delivered manifest, including some mission menu titles. Sixteen have existing draft files without recorded approval. The standalone game clip check and this catalog-wide comparison cover different sets.

The updated arcade listening queue has 814 exact transcripts, 31 number-format matches, 104 accent or stress checks, 985 other listening checks and 235 first-priority checks. Recording approval is listed separately. No new spoken text.

### Mobile drawing and follow-up playback

On phone-sized landscape WebKit, the warmed-up 12-paint sample of each of 550 standard stages went from 645,144 to 57,336 native transform reads. The drawing surface reuses numeric transform state during scale, rotation, translation, save and restore. In both browsers, 128 paint operations each matched the previous text, image and arc projections under nested transforms. All 220 game and browser label checks passed, including 1,848 matching fill and outline pairs. The instrumentation still counted gradient creation in 28 games, so the collection has further allocation work.

The updated build passed 1,100 standard campaigns and 44 additional Aventura runs at full Spanish credit. Level-one runs finished in 30 to 88 simulated seconds, including the local guardian. The catalogue and the runs verify 150 regular boss profiles and 55 distinct final bosses. Regular bosses combine 15 attack families with ten timings and trajectory styles. The arena generator combines ten backdrop families with distinct game silhouettes. Bosses and scenery still share those families, and play-testing is needed to judge whether each level feels different enough.

The preceding timed voice trace sampled levels 1, 5 and 10 in both browsers. It recorded 2,268 complete cues over 330 sessions and found zero overlaps or page errors. Four level-one cases in Adivina and Letras cruzadas needed a clue or landmark interaction to speak. The separate opening-cue checks exercised those interactions in both browsers. Forty-nine game-specific finale voice suites passed, and Bombas passed the Mecha finale audio test in both browsers. Focused tests also verified Comando's lower scout warning, the Gemas landing command and the Tuberías recovery countdown.

Three clip keys now use clearer recordings of the same Spanish words. Queso comes from the verified phrase Como queso y pan. Pájaro and pájaro share a re-recorded call with improved signal level. The words matched at all four transcription test rates, and all three keys played through the standalone game audio channel in both browsers. The pan alternatives still need review. The transcript screen now has 816 exact matches, 31 number-format matches and 1,322 other entries to review.

Current emulator acceptance includes 16 trusted Conecta gesture cases, 60 Parejas share-dialog and fallback cases, and 16 Frases simulated recognition cases. Actual phone microphone recognition, touch feel and platform sharing still need a device pass.

### Arcade drawing follow-up

The shared card, word chip and scenery drawing reuses its gradients. Carriles reuses the road's sky paint and draws its four-point shapes without building a temporary point array. Aventura reuses the lantern and darkness gradients while keeping their centers on the player. Expired particles and score popups are removed in place, preserving their order and avoiding two replacement arrays on every effect update. No new spoken lines.

Phone-sized landscape WebKit went from 15,204 gradient creations to zero in the warmed-up sample of 12 paints in each of the 550 standard stages. The same sampler recorded zero in the opening and closing phases of all 55 final encounters. The counter covers native gradient creation. There are still other allocations and transform reads in the frame loop.

The rendered paint comparison covered moving and rotated cards, highlighted pictures, word chips and four scenery themes in Chromium and WebKit. No channel differed by more than two levels out of 255. The before-and-after archive contains 110 full playfield captures across all 55 games. All 1,144 regression campaigns passed at full credit across 572 distinct stage entries, and all 110 rotation checks preserved their active game session. The portable preview still contains the 2,169 checked arcade recordings.

### Regular guardian attack warnings

Regular guardian warnings now trace the upcoming volley through the arena. Dashed amber arrows show which way it will travel, including sweeps, crossings and curves. Live shots leave a short wake along the same path. Both use the existing hitbox calculation. The Bloques level-seven Mantis already shows the width and direction of its blade sweep through its own warning.

The model checked all 150 regular guardian profiles over two consecutive volleys. Every sampled warning point belonged to the following attack, and the warning itself was safe to cross. A comparison with the previous build matched 2,613,600 hit-test queries across 550 stage entries and 660 boss phases. The test also compared the warning clocks before and after resets.

Chromium desktop and phone-sized WebKit in portrait and landscape each displayed all 495 regular guardian visits. Each profile showed the new paths in 494 visits and verified the bespoke Mantis case separately. The landscape before-and-after archive contains one guardian frame per game in each build. The added warning uses a reused trajectory buffer and solid strokes. No new spoken lines.

The exact preview build passed all 1,144 regression campaigns across 572 stage entries with full Spanish credit. The warmed-up paint probe saw zero gradient creations across 165 regular guardian samples on levels 1, 5 and 9. The 2,169 checked Spanish clips in the standalone archive match the build.

### Spanish warnings during movement

Carriles displays the upcoming Spanish jump or duck instruction above the road. The approach bar shows when the input window is close. Cápsulas uses the vent's direction to mark the safe side with an arrow and can schedule the warning while a cargo order is active. Both games continue moving while the warning is queued or playing.

These warnings wait on the existing single narrator channel. Before starting a recording, the channel checks its decoded duration at the selected voice speed against the estimated time until the hazard. It drops an expired warning or one that would leave less than 300 ms to react. The visual warning stays available. Cápsulas' vent checks also discard requests from the previous checkpoint attempt. No new spoken text.

Chromium in portrait and WebKit in landscape played 26 warnings across the tested routes and voice speeds. The smallest estimated spare time after a complete cue was 0.59 seconds. Separate tests jumped and ducked successfully in both browsers. All eight blocked-channel tests discarded a cue when the preceding narration occupied its usable window. The isolated Carriles and Cápsulas model checks passed, along with all 1,144 standard and extended stage regression runs at full Spanish credit.

Local transcription matched the four warning words at normal speed. At the slower speed it matched Salta, Arriba and Abajo exactly and transcribed Agáchate without the accent mark. The exact standalone build still contains all 2,169 checked arcade recordings. A physical-phone listening pass remains open.

The Dragon and Rival finale suites also passed 12 archived-audio cases across Chromium and WebKit in both orientations. The Dragon backlog tests verified that stale native announcements did not interrupt the finale's vocabulary.

### Starter vocabulary pronunciation

The existing pan and uva calls use clearer recordings from the approved Spanish narrator. Their spelling, audio keys and lesson placements stay the same. Automated transcription recognized pan at all four sampled speeds and in repeated passages at normal and slow speed. It wrote uva with a b when isolated, which matches the sound in Latin American Spanish. The repeated passages returned uva or uba at both speeds. Seven other recordings reviewed in this batch still need listening review. The candidate takes were inconsistent across playback speeds.

The standalone archive matched all 2,169 required recordings. Desktop Chromium and phone-sized WebKit played the two replacement files at normal and slow speed. All eight checks identified the expected audio bytes and measured playback through the end of each file. The compiled gameplay bundle matched the prior build byte for byte. No new spoken text. Human pronunciation and physical iPhone controls, microphone and multitouch remain open.

### Independent input, recovery and reward regression

All 55 games and 572 stage entries passed a random keyboard and pointer run and a separate landscape WebKit run. The random run sent short bursts of input and cancellations through the browser listeners. The recovery run used a browser tap, controlled damage and grading, a repeated word, guided credit, defeat and quick retry. It also confirmed that retries reopened the same physical map on Aventura's extended route.

A new canvas audit checked loss and recovery in Chromium desktop and landscape WebKit. Each of its 1,144 stage runs checked the heart debit, the Spanish word and English correction, the expanding impact ring, the positive ring and the reward star. It verified the coin and on-screen label in 980 three-match streak cases where the vocabulary goal allowed the full check. The test uses controlled grading calls and real canvas drawing. Device controls, live speech recognition and the feel of the effects still need hands-on testing. No game code, assets or spoken text changed.

### Arcade voice during restarts

If Web Audio decoding fails, the game can play the recording through the shared backup voice player. The restart audit reproduced a departing game's backup clip continuing into a fresh session. Closing the game's radio now cancels its own backup request. Speech waiting for a different owner can still proceed.

The browser check forces a real recording to use the backup player, waits for playback to begin, starts a fresh game and verifies that the old recording stops immediately. It also checks that the new recording plays through either Web Audio or the backup player. No new spoken text or recordings. Physical iPhone listening and live microphone recognition remain open.

### Landscape drawing under effects load

The mobile canvas reuses its tracked projection for the common sprite draw calls, the coach's reward and damage overlays, and guardian placement. The sprite draw paths forward their coordinates directly instead of building argument arrays. The browser still applies each drawing transform, and the native fallback supports changes outside the tracked surface.

Phone-sized landscape WebKit recorded 17,736 native transform reads across 12 warmed-up paints at all 550 standard stages, down from 57,336. In the last phase of all 55 final encounters, the same sample fell from 3,324 reads to 1,656. Both runs recorded zero new gradients. Before-and-after captures at the first stage and in the final phase for each game matched pixel for pixel. Desktop Chromium and WebKit also matched the transform and sprite traces across 252 drawing calls per browser. A separate 90-frame landscape sample during the Cápsulas finale measured a 17 ms median, 18 ms at the 95th percentile and a 21 ms maximum. The source TypeScript filter was empty and the static build passed with the missing-voice allowance. The gameplay sweep cleared 1,143 of 1,144 runs on its first pass. Neón level seven lost once in the desktop bot at five of six matches. All three isolated desktop replays and three landscape replays cleared its full quota. The separate canvas feedback sweep passed all 1,100 standard cases. Other frame allocations and physical iPhone frame timing remain open. No new spoken text.

### Neón aiming and level-seven follow-up

While an order is active, the aiming stick draws a dotted prediction from the ship to the first well or arena edge along the shot's curve. The trace uses the same pull as live shots and the same color for both wells. It disappears when aim is released. The player still uses the spoken order to pick the well. The practice driver also briefly steadies its position before a clear shot when the nearby space is safe.

The model compared the forecast against the real shot toward both wells in all ten arenas. A landscape preview capture on level seven verified the trail while aiming and its removal on release. Both browsers passed 240 portrait and landscape touch cases, including concurrent sticks, separate release, a wrong well, same-word recovery and a correct hit. All 20 focused Neón campaigns and all 1,144 collection campaigns cleared at full Spanish credit. Neón level seven cleared on desktop and landscape. No new spoken text. Physical iPhone touch and live microphone behavior remain open.

### Puzzle charges and room rewards

Bloques names the compact charge on a correct placement, then shows the stack compacting or identifies the room's earned seal. Columnas names the prism charge and shows the chamber's reward when the charged match lands in the marked lane. Píldoras names the dose shield and shows the prescribed treatment reward when the player clears the marked virus. Gemas names the crystal barrier and shows the opening favor actually paid after a charged break in its marked lane, including whether the counter cleared a projectile or staggered the rival.

Chromium and WebKit checked all ten stages per game. Each run verified the corresponding on-screen text after native play. The Bloques seal checks covered nine room rewards and all three final seals in both browsers. The Columnas and Píldoras checks included earning the correct physical match and rejecting duplicate payouts. The Gemas check verified that charging alone did not pay the room favor. All 1,144 collection runs finished at full Spanish credit. No new spoken lines or recordings. Phone-sized browser checks cover presentation. Physical iPhone play remains open.

### Held input during rotation

The rotation audit reproduced an active movement key, direction pad and both Neón sticks remaining active after the viewport switched orientation. Games now release held controls through their existing interruption cleanup when the layout changes between portrait and landscape. A resize within one orientation keeps the shared held input. The active session, Spanish progress and hearts remain intact.

The built site and standalone preview each passed 220 orientation changes across all 55 games in Chromium and WebKit. Neón rejected late moves from the released contacts and accepted two new contacts after rotation. Chromium's browser-generated touches also passed the Conecta circuit scenarios and the finale pilot crossing in Campanas. Those browser contacts give desktop test coverage. Physical iPhone gestures and live recognition remain open. No new spoken text.

The standalone layout sweep also opened every standard level in both browsers. All 16 simulated Frases microphone cases passed, including rotating with the receiver active at levels 1, 4, 7 and 10 in both layouts. The receiver closed without passing a word or replacing the session. Cápsulas passed its 40 joystick scenarios across all ten levels in portrait and landscape.

### Canceled touches on the puzzle boards

Browser cancellation launched a column in Columnas and rotated pieces in Píldoras and Gemas. In Bloques, losing capture and then receiving a delayed release could still land a piece. The four boards now clear their drag before the canceled contact can be treated as an intentional release. A fresh touch can still rotate or land its piece. The engine and grading rules stay the same.

The standalone preview passed 320 cases spanning all ten levels of each board, two orientations, two browser engines and both cancellation events. Each case checked the board and Spanish counts through cancellation and a delayed release, then sent a fresh deliberate release. Browser-generated touch checks in both orientations passed for the Babel, Idol, Rencor and Accuser finales. Before-and-after captures cover the four boards in both layouts. No new spoken text. Physical iPhone testing remains open.

### Vocabulary calls during audio loading

A delayed decode reproduced an obsolete word playing after the next word had appeared. The radio now validates pending vocabulary against the active round before it starts a recording or sends it to the backup player. A correct match also clears a pending call for that word. Audio already playing finishes, and a wrong answer can still bring back the same word on the retry.

The controlled tests delay a real recorded word until the field changes, force decoding to fail, switch while the original recording is playing, solve before playback and retry the same word. They identify recordings by their audio bytes and check the order of starts and ends. No new spoken text or recordings.

All ten controlled playback cases passed in the built site and again in the standalone preview. The restart check passed all four cases using Web Audio and the backup player. The opening sweep sampled all 55 games in both browsers, with focused actions for Simón, Adivina and Crucigrama. Every game had a complete opening cue and the sampled narration did not overlap. All 1,144 core and extended level runs finished at full Spanish credit. The standalone archive still matches all 2,169 required recordings. Human pronunciation and physical iPhone play remain open.

### Chase warnings and short gameplay recordings

Aventura's river pursuit now says ¡Agáchate! for the down-arrow obstacle. Up-arrow pits still use ¡Hoyo! The radio checks the reaction window before starting a pursuit cue and discards a cue from an expired obstacle or a failed checkpoint attempt. The warning stays visible while the radio is occupied. The change reuses the existing ¡Agáchate! recording.

The ¡Cerca! and ¡Yo! clips reuse the approved narrator's recordings of the same words. Both matched the Spanish transcript at four playback speeds. Yo matched repeated playback at normal and slow speed. Cerca also matched in a contrasting cerca and lejos sample at both speeds. The automatic transcript combined duplicate repetitions in some samples. Replacement attempts for ¡Hoyo! and ¡Ahí va! did not meet the pronunciation checks, so those recordings still need review.

The river warning played to completion before the first obstacle's action window in Chromium and WebKit at normal speed. It also cleared the window on both engines at slow speed with the earlier narration allowed to finish before the attempt. Eight browser checks played the two replacement clips through their ends at normal and slow speed. The 26 pursuit and platformer physics cases and all 1,144 collection campaigns passed. The standalone archive matched all 2,169 required recordings. No new spoken text. Human pronunciation review and physical iPhone play remain open.

### Regular guardian projectile silhouettes

The 15 regular guardian families now have distinct projectile shapes. A Lobo previews a fang, a Reloj winds up an hourglass, and a Muralla sends a battlement. The outline appears during the warning. The colored projectile follows the marked route when the attack becomes dangerous.

The model recognized all 15 shapes across the 150 regular profiles. Under the fastest configured level and remix multipliers, those profiles still allowed at least 66 frames of safe warning at the default pace. Both slower settings lengthened each warning. The geometry comparison matched all 2,613,600 hit tests across the 550 stages, including the final phases. Chromium and landscape WebKit covered both warning and live art across all 495 regular visits, including Bloques' dedicated Mantis sweep. Before-and-after landscape captures cover one visit per game in warning and live phases. No new spoken text. Physical iPhone readability and play feel remain open.

All 1,144 collection campaigns passed at full Spanish credit. The 165 warmed-up guardian paint samples in landscape WebKit created zero canvas gradients. The standalone preview matched all 2,169 required recordings.

### Level ten arena art

The visual comparison found 28 final encounters using the same horizon treatment. Each now has scenery drawn around its own fight. A few examples are the mirror frames behind Parejas, the pressure mains behind Tuberías, the ore rails behind Gemas, and the radio masts and dish behind Frases. The quietest part of the painting sits behind the targets to keep words, hazards and aim markers readable. Each scene is painted once when the level loads.

Arena art adds no hitboxes, text or recordings. Boss movements, timing, rewards, stage objectives and Spanish credit use their existing paths. The other 27 final encounters already draw their own arenas.

Mobile-sized portrait Chromium and landscape WebKit each captured all three phases of all 55 finales before and after the change. In each browser, exactly 84 of the 165 paired renders changed, matching the three phases of the 28 new settings. All phases opened with no page errors. The 55 closing-phase samples measured 660 warmed-up paints in landscape WebKit. None of the updated arenas created a canvas gradient during those paints. The portable build still matched all 2,169 required voice assets.

The final static build cleared all 1,144 automated campaigns across 55 games and 572 stages at full Spanish credit. The source diagnostic filter was empty. Physical iPhone play, human pronunciation review and live microphone behavior remain open.

### Barriles · spoken hazard timing

Roller warnings appear during the earlier windup, in their own plaque below the scaffold title. The radio checks the remaining time against the recording length and current pace. A jam, an expired throw or a finished stage discards the delayed call. Bomb fuses retain the Spanish warning and the fuse tick at ignition. Their longer spoken warning plays during the launch forecast when it fits.

The fire hunter leaves a dodge window after a complete fuego call. If the radio is occupied or unavailable, the warning still advances on its existing bounded timer. Native hazard damage still uses the physical life system. This change adds zero spoken lines and keeps the existing launch cadence and fuse.

Chromium and WebKit played the initial roller call at normal and slow speech speeds with no overlapping narration. Both also dropped a recording whose decode was deliberately held until the throw had expired. The Barriles input checks covered 160 runs across ten levels and two engines using the desktop, touch and thumb control paths. A second campaign seed cleared all 20 desktop and landscape cases with full Spanish credit. The existing ¡Ahí va! and ¡Hoyo! recordings remain in use. Four new takes were screened and none passed the transcription gate. Physical phone and native-speaker listening remain open.

The exact release passed all 1,144 collection campaigns at full Spanish credit. The source diagnostic filter was empty and the standalone audit matched all 2,169 required recordings.

### Frases · microphone permission and recovery

A browser permission prompt could take focus, abort capture, and spend the player's order time. Frases now holds the order during the pending browser response, with the existing nine-second timeout. The order clock resumes when listening starts. The game still releases the microphone on rotation, an explicit pause, a visibility change, or focus loss during active listening. Permission results from a canceled request cannot load a crate or grade an order.

The local HTTP preview now gives immediate crate instructions when the microphone needs a secure origin. Actual taps on that preview in both browser engines produced no capture attempt and loaded the first correct crate with lives and Spanish progress intact. The permission-prompt regression failed on the previous standalone build in both browsers.

No spoken lines changed. The static release passed all 1,144 automated campaigns across 55 games and 572 stages at full Spanish credit. The source diagnostic filter was empty, and the standalone archive matched all 2,169 required recordings.

The two-contact regression also exercised Flipper and Meteoros at all ten levels in both browser engines and both layouts. Trusted Chromium contacts covered Conecta and the Accuser, Leviatán, Desesperación and Mecha finales. The Mecha test initially pressed a key before resize callbacks settled. The test now waits for rotation to finish and passed three back-to-back repetitions in each layout.

The microphone regressions passed all ten levels in Chromium and WebKit, in portrait and landscape. Ten additional cases exercised the downloadable preview. The test covers consent delay, denial, timeout, canceled callbacks, rotation, and manual crates. These are browser and simulated recognition results. Live microphone capture and recognition on a physical iPhone remain open.

### Selva · spoken storm and scanner warnings

The canopy bridge calls ¡Explota! on approach, before its fuse has started. The scanner and the interior sweep give ¡Agáchate! more time to play. A cue is discarded when its recording would finish too late or when the player has already changed rooms or retried.

The native storm fight shows the next attack with a jump or duck arrow, Spanish command, dashed firing lane and countdown. Low and high shots have different shapes. I gave the waves more warning time and kept the final portion of the fight faster. Abierto and Cerrado stay visible at the core and can be heard through the hint when there is enough time. Weapon, vocabulary and checkpoint rules still use their existing paths.

The native browser controls covered 100 runs across all ten levels. The isolated gameplay check cleared 100 mixed routes. The portrait and landscape captures show both warnings. No new spoken lines.

The standalone playback trace for Selva identified the exact ¡Salta! and ¡Agáchate! recordings. Both finished before their respective shots at normal and slow speech speeds in Chromium and WebKit. Both browsers discarded a recording whose decode was held past the attack. No overlapping storm narration was measured. The archive matched all 2,169 required voice recordings.

### Conecta · storm and flood warning deadlines

The lightning call checks whether the recording fits before the strike. Shielding a wire, finishing a board or changing the charged route expires its warning. Flood calls expire after draining or overflow, and when a more urgent water level supersedes them. The board still shows the existing warnings and cues without waiting for recordings. No spoken lines changed.

Both browsers passed the storm and flood control scenarios on all ten levels, including shielding and reconnecting wires without duplicate credit. The physical flood still takes one life and leaves the vocabulary counters alone. Before-and-after storm captures show the same control affordances.

The collection build cleared all 1,144 desktop and landscape campaigns across 55 games and 572 stages at full Spanish credit. The source diagnostic filter was empty. Hands-on phone and native-speaker listening checks remain open.

### Touch cancellation in the arcade

Honda, Piedras, Carriles, Deletrea, Frases and Bandejas now clear an unfinished drag, charge or swipe before a canceled touch reaches its release handler. The same handling covers the level-ten fights in Honda, Piedras, Carriles, Zona and Módulo. An already accepted delivery or an airborne shot keeps its state during an interruption. In Frases, the browser can still take focus to ask for microphone permission without dismissing the prompt or spending order time.

The previous build failed the cancellation regression at level one of all six missions and in all five final fights. The updated build passed 480 mission cases spanning all ten levels and 40 finale cases in portrait and landscape Chromium and WebKit. Each case checks cancellation or lost capture, a delayed release from the old contact, and an intentional new gesture. The Spanish counters and lives stayed intact after interruptions. The 136 pause and rotation cases, 320 prior puzzle-board cases and 12 trusted Chromium cases also passed. The downloadable build passed 88 additional cancellation cases. Before-and-after portraits and landscapes show representative canceled actions in each changed game.

No spoken lines changed. The archive matched all 2,169 required recordings and the source diagnostic filter was empty. All 1,144 campaigns across 55 games and 572 stages cleared at full Spanish credit. Hands-on iPhone controls, live recognition and native-speaker listening remain open.

Four additional downloadable-build Frases cases passed the permission, timeout, rotation and stale-result checks in landscape Chromium and WebKit on levels one and ten.

### Regular guardian danger lanes

The amber forecast now fills the full swept footprint of a volley, including the player contact margin. Arrows still mark its direction. A narrow outline around each live projectile shows its current contact boundary. The fill brightens as the shot approaches. The Bloques Mantis keeps its own blade-sweep warning.

Two consecutive volleys for each of the 150 regular guardian profiles passed the geometry checks. The painted width matched the live collision diameter. The largest sampled difference between a projectile center and its marked path was 2.23 game units. The previous release and this one agreed on all 2,613,600 collision queries across the 550 standard stages and 660 boss phases.

Landscape and portrait WebKit and desktop Chromium each rendered all 495 regular guardian visits. The new lanes and live edges appeared in 494 visits per layout. The Bloques Mantis retained its own render. The before-and-after archive contains one warning and one live frame per game. Across 165 warmed-up landscape paint samples, the largest sample's 95th percentile was 1 ms. The added drawing creates no canvas gradients.

No spoken lines changed. The standalone archive matched all 2,169 required recordings. Physical iPhone play, live microphone use and native-speaker listening remain open.

In Ladrillos, touch play on the downloadable build confirmed that staying inside the marked Lobo lane costs one life while the central gap is safe. This passed in both phone orientations and both browsers. Neither outcome graded a word. The landscape frame sample covered 810 frames in Ladrillos, Honda and Columnas. The highest 95th-percentile frame interval across those samples was 18 ms.

The exact release passed all 1,144 campaigns across 55 games and 572 stages at full Spanish credit. The source diagnostic filter was empty.

### Prompt replay through the game radio

The Escuchar button and a tap on the Spanish prompt now use the same radio as the game's announcements. Repeated taps queue one replay. A replay expires when its word is solved, the prompt changes, or the active vocabulary round ends. The radio allows the recording already playing to finish.

The static build passed and the source TypeScript filter was empty. All 1,144 campaign runs across 55 games and 572 stages cleared at full Spanish credit. The standalone archive matched all 2,169 required recordings. No spoken text changed. Physical iPhone controls, live recognition and native-speaker listening remain open.

Seven playback cases passed in desktop Chromium and landscape WebKit in both the static site and standalone preview. Both controls finish a recording before starting its replay. Rapid taps coalesce, and queued calls for a solved or replaced word expire. The backup player passed the same sequential playback check when decoding failed. Ten targeted vocabulary cases per build and four restart cases also passed.

### Narration on the results screen

A completed mission queues its win, loss, treasure or exam announcement on the same radio as the last active game cue. The active recording plays to its end. Pending gameplay calls are cleared when results open. A tap on a practiced word queues a single playback behind the announcement. Leaving the run destroys its radio and queued calls.

The previous build started a separate media player for the loss announcement before the last vocabulary recording ended. The four baseline cases reproduced the separate playback in desktop Chromium and phone-sized landscape WebKit. The tests measure the recorded audio start and end times.

The downloadable preview embeds the 113 existing result recordings that were absent from its recording catalog. The loss, prize, exam and the generated range of win lines were checked against the static build files. All 2,169 previously checked narrator clips remain byte-identical to the build. No spoken text changed.

The static build passed with the missing-voice allowance and the source TypeScript filter was empty. All 1,144 campaign runs across 55 games and 572 stages cleared at full Spanish credit. Native-speaker listening and physical iPhone checks remain open.

Both result cases passed in the static site and the downloadable preview in both browsers. The downloadable preview also passed the 14 prompt replay and backup playback cases. The trace confirmed the vocabulary clip, loss announcement and tapped review word each ended without overlapping the next recording.

### Narration when opening a game

Starting a game closes the departing game's radio, stops the menu or lesson recording and cancels the pending daily announcement. A map arrival callback checks that its map is still active before it speaks. A mission or stage title that belongs to the new game goes through the game's own radio ahead of its first vocabulary cue. The playfield update waits for that title, including when the backup player supplies it. Official exams keep their existing speech player for the title and the questions.

The previous downloadable build started the first game cue while a menu recording was still audible in Chromium and WebKit. The browser tests track when the menu recording stops, when the title plays and when the first vocabulary cue starts. They also select Ladrillos from the actual Misiones menu. No spoken text changed.

The static release passed eight browser launch cases and the downloadable build passed ten launch and result cases. The tests covered a forced decoder failure and the actual mission menu with sound effects muted. The source TypeScript filter was empty and the static build passed. The downloadable archive still matches all 2,169 previously checked arcade recordings and the 113 result recordings.

The release sweep cleared 1,143 of 1,144 runs on the first pass. Nieve level four earned full Spanish credit and then lost its standard guardian on desktop. Six isolated replays across three seeds and both layouts cleared the entire stage with lives remaining. Physical iPhone play, live recognition and native-speaker review remain open.

### Guardian collision warning at the player

A regular projectile guardian now puts a red ring and exclamation mark on a player whose current position is about to be hit. The instruction below the arena tells the player to move out of the lane. The warning uses the projectile path and contact radius over the next 0.56 seconds of encounter time. It clears during hit recovery or while the player has a retreat shield. Entering a guardian fight clears the previous mission's word card. The fight can put up its own Spanish cue.

The level-four Nieve fixture used actual browser taps to stand in a Mantis lane, move out on the warning, and stay in a safe position from the start. Both browsers passed the three actions in portrait and landscape on the static site and downloadable preview. Waiting in the lane cost one life. Moving on the warning preserved the life. Neither action recorded a Spanish answer. The before-and-after frames show the warning and the cleared mission prompt. All 2,613,600 collision comparisons against the prior release matched over the 550 standard stages and 660 guardian phases.

The exact release passed all 1,144 campaign runs across 55 games and 572 stages at full Spanish credit. Ten additional live vocabulary playback cases passed. The static build passed and the source TypeScript diagnostic filter was empty.

### Result recording pronunciation screen

Offline Spanish transcription screened the exact 113 result recordings added to the standalone preview. Ninety-three transcripts matched after normalizing punctuation, accents and number notation. Twenty warrant listening. The strongest candidates for a second pass include the win totals 11, 12, 13 and 60, and the treasure descriptions beginning Yelmo de la Salvación. The loss line was transcribed with inténtalo split into two words. No recording changed in this pass.

### Clearer spoken coin totals

The 11, 12, 13 and 60 coin win announcements use replacement recordings of the same Spanish lines. The shipped replacement bytes matched their full transcripts at 0.80×, 0.88×, 1.00× and 1.08×. Loudness was matched to the surrounding win announcements after trimming the unused lead-in. The static build and standalone preview each passed all 16 exact playback checks across desktop Chromium and phone-sized WebKit at both normal and slow game voice speeds. The gameplay bundle stayed byte-identical to the previous release. The standalone build still matches the 2,169 arcade recordings and 113 result clips against the static release.

The reward calculation can reach 70 coins with the top sword tier and the maximum stage bonus. The previous archive displayed 61 and 70 correctly in both browser engines and had no recording for either number. The corpus and downloadable preview now cover the full range through 70. The ten additions match their complete transcripts at 0.80×, 0.88×, 1.00× and 1.08×. Their Spanish text follows the result line the game already generates.

New recordings:

- ¡Muy bien! Ganaste 61 monedas.
- ¡Muy bien! Ganaste 62 monedas.
- ¡Muy bien! Ganaste 63 monedas.
- ¡Muy bien! Ganaste 64 monedas.
- ¡Muy bien! Ganaste 65 monedas.
- ¡Muy bien! Ganaste 66 monedas.
- ¡Muy bien! Ganaste 67 monedas.
- ¡Muy bien! Ganaste 68 monedas.
- ¡Muy bien! Ganaste 69 monedas.
- ¡Muy bien! Ganaste 70 monedas.

The 61–70 coin results passed 40 full playback cases on the static site and 40 on the standalone preview. Both browsers displayed the actual award, played the matching bytes at the selected normal or slow speed, and reached the end of the recording. The build and source TypeScript filter passed, and the bundled gameplay remained byte-identical. The full sweep cleared 1,144 runs across 55 games and 572 stages. The 2,169 checked arcade recordings and 123 result recordings in the standalone file match the static assets. Other flagged recordings still need listening, and live iPhone testing remains open.
