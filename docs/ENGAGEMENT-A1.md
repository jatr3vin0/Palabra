# Engagement playtest across 55 games

Use the [chapter guide](PILGRIMAGE-BOSSES.md) for each stage's route and opponent. This pass covers levels 1–10 in each game. No new spoken lines. Chimes use synthesized notes. Local points do not spend or grant currency or modify word scheduling.

The [regression review](ARCADE-REGRESSION.md) updates retry and assistance behavior. Waiting for twelve seconds now offers a hint without activating it or suppressing credit.

## How to play together

Finish a level as Sol. Switch to another runner on the same device and try to beat Sol on that level. Six preset names share one learning save. Only scores, run history and surprise timing use the runner slot. Guide opponents are computer targets. No public leaderboard, account, chat or purchase is involved.

## What to check in a recording

1. **Action.** Keep moving through the normal mission and into its encounter. Count seconds without a meaningful action or outcome. Changing pixels alone cannot prove this.
2. **Recovery.** Tap retry at defeat. The current stage reloads in place. Ordinary life losses use native recovery. A full defeat can restart the stage from its beginning, including a race.
3. **Anticipation.** Watch the gold line and listen for the pickup note about 0.68 seconds before a rally payout. Check boss openings too. Some native pickups and final payouts are immediate. Freeze these separately.
4. **Surprise.** Every shuffled set of 20 unaided correct plays has 14 common, five rare and one gold payout. The deck persists per game and runner. Rare and gold give breathing room.
5. **Close calls.** Look for the mission shortfall or remaining opponent health. Thirteen scenes supply extra physical measurements. Others use the goal counter.
6. **Live feedback.** The pace strip shows elapsed time, progress and a running tally. Check small screens with the sound muted.
7. **Pressure.** The first 15 seconds use 86% of the chosen pace. Repeating 32-second cycles mix pushes and relief with rising peaks. Board decisions may still be self-paced.
8. **Language.** Follow a visual hint when stuck. Guided matches forgo the rally bonus. Compare with unaided collection, weapons, routes and shields. Word and letter boards still require legal placements. Verify novice completion without prior vocabulary.
9. **Signature moment.** Each game has a named formation and two pulses of its native special. The countdown uses 300–600 seconds of cumulative play outside bosses. A short round may never show one. Ask what players remember.
10. **Chains.** Compare one success to five. Pitch, points and particles grow. Reduced motion limits bursts. A broken chain leaves banked points alone.
11. **Direction.** Ask for the current goal at launch and again during the encounter. Check the mission marker and moving pace strip.
12. **Variety.** Replay three times to see rotating rules. Four variants share familiar controls.
13. **Rivals.** The two small pilgrims race on the HUD. The opponent uses a recorded pace or guide time, without replaying physical inputs in the scene. The results card lists rank, nearest higher score, rewards and records. Check this with two local runners and a repeat personal best.
14. **Remix.** Win and launch the same stage with stronger pressure and a faster boss. The record table is separate.
15. **Exit.** Check the next goal after a loss, a win and an interrupted run. Resume or leave from the exit prompt.

## Browser evidence and release limits

The automated solver reached full progress on all 1,100 combinations of game, level and layout in Chromium desktop and touch WebKit, including reruns. The first sweep had 1,095 full clears, three losses and two physical wins short of the word goal. The misses were retained in the logs. These runs advance time in fixed steps.

Five forced defeats on level six of every game and layout produced 550 same-stage restarts in 54 simulated frames at 60 Hz. Each game also reached a triggered event on level one on both layouts with the countdown shortened for testing. Run `node scripts/qa/check-caravan.cjs` for isolated schedule, runner and scoring checks. The source filter was clean and the static build used the missing-voice override.

The 15 fresh-page game bots all finished at full progress with no page errors in 27–69 seconds. Frases took 27 seconds, below the 30-second target. All 55 opening stages offered a working remix in touch WebKit. Silent first-stage recordings sampled the scene at six frames per second for a minute each. All 3,300 sampled seconds had pixel changes. Short sessions restarted within the recording.

On the network preview, ten forced Parejas defeats with automated clicks and taps took 898–929 ms to switch sessions. The level-four runner switch and remix worked on both layouts. The Cápsulas final practice fight ended in a touch win, a mouse loss and a mouse win on replay.

This is a playtest build. The recorded-session standard still requires people to assess agency, language independence, anticipation, memorable moments, goal clarity, physical device latency and frame rate. Automated results do not certify those judgments.

## Signature event guide

The second pulse needs an active mission. Reaching the encounter or ending the run can cut the sequence short.

| Game | Event | Second pulse | Special | Effect |
| --- | --- | ---: | --- | --- |
| aventura | Crossing of the lions | 4s | Safe passage | Block contact damage for six seconds. |
| carrera | Golden slipstream | 2s | Clear road | Sweep away traffic and start a speed boost. |
| deletrea | Frozen avalanche | 3s | Cold lock | Hold the boulder back and speed up your jumps. |
| frases | Beacon constellation | 2s | Relay | Restore the signal and pause decay. |
| parejas | Hall of reflections | 5s | Panorama | Reveal the remaining cards briefly. |
| conecta | Northern circuit | 4s | Stabilizer | Show every route and delay nightfall. |
| bandejas | Midnight market | 6s | Brake | Freeze both belts and patience for nine seconds. |
| bloques | Fault line | 4s | Excavator | Cut away the bottom row. |
| columnas | Crystal geyser | 5s | Shaft | Clear the tallest column. |
| pildoras | Silver antidote | 4s | Remedy | Remove a germ and settle loose halves. |
| gemas | Prismatic fracture | 2s | Prism | Shatter the most common color. |
| burbujas | Pearl tide | 3s | Undertow | Clear the lowest occupied row. |
| barriles | Splinter storm | 6s | Drum break | Clear rolling drums and shield your climb. |
| tuberias | Bronze shell stampede | 4s | Shockwave | Stun every shell on the floor. |
| comando | Vault of refuge | 3s | Force field | Block contact damage for six seconds. |
| capsulas | Dragonfly escort | 5s | Wing burst | Clear incoming fire and call two escort pods for eight seconds. |
| escalada | Cloud staircase | 3s | Air dash | Phase through hazards and recharge the air pulse. |
| campanas | Choir of brass | 5s | Star guard | Restore armor and wing guns. |
| excava | Amber vein | 3s | Turbo drill | Get a fast drill, a helmet and three extra pumps. |
| selva | Monsoon canopy | 5s | Coolant | Vent all heat, recharge rapid fire and get a protective coat. |
| aviones | Sun squadron | 3s | Flying squad | Clear incoming fire and summon both wing planes. |
| honda | Twin comets | 4s | Calm skies | Stop the wind and add two shots. |
| simon | Echo chamber | 3s | Second chance | Bank a shield and get extra time during your turn. |
| rayo | Violet nova | 3s | Flare | Sweep enemy fire and hit vulnerable enemies. |
| comecocos | Midnight pursuit | 5s | Ghost chase | Turn the tables on pursuers for eight seconds. |
| adivina | Cipher vault | 4s | Supply cache | Bank three tokens for clue purchases. |
| crucigrama | River of ink | 6s | Ink refill | Refill ink and bank enough credit for the next hint. |
| zona | Silent radar | 4s | Jammer | Restore shields and disrupt the next attack. |
| empuja | Hidden loading bay | 4s | Star margin | Add five moves to the star target for this room. |
| calle | Lantern ferry | 5s | Time bank | Add eight seconds to this crossing or the next one between trips. |
| nieve | Whiteout | 5s | Blizzard | Recharge double freeze and shield yourself. |
| laberinto | Hidden passage | 3s | Ghost walk | Clear the alarm and walk through guards under a shield. |
| vuelo | Arch of feathers | 6s | Wind tunnel | Open the current and next gates wider and charge a shield. |
| piramide | Jade eclipse | 6s | Time lock | Freeze hazards and bank a shield. |
| hamburguesa | Feast of the pilgrims | 2s | Spice rack | Refill pepper and shield the chef. |
| pompas | Lunar foam | 5s | Tidal wave | Sweep sparks away and expand your bubble chain. |
| ladrillos | Gilded rebound | 2s | Wide return | Grow a wide paddle for the next rally. |
| meteoros | Meteor caravan | 6s | Warp drive | Bank a jump and jam saucer aim while protected. |
| serpiente | Orchard bloom | 2s | Shed skin | Shed up to six tail segments and slow down. |
| invasores | Bastion of light | 4s | Bunker repair | Restore every bunker and clear incoming fire. |
| arcoiris | Double rainbow | 6s | Low tide | Drop the water and freeze its rise. |
| piedras | Floating causeway | 4s | Sure footing | Cancel reversed steering and gain extra footing time. |
| carriles | Royal procession | 6s | Safety suit | Clear pressure and armor up for the next collision. |
| justa | Flight of the heralds | 6s | Sky guard | Recharge flight protection and a shield. |
| ahorcado | Braid of hope | 5s | Rope rescue | Add two lengths of rope or bank them between rescues. |
| misiles | Celestial umbrella | 3s | Air supply | Resupply each surviving base. |
| ciempies | Phosphor spores | 3s | Purify | Remove poison, restore your barrier and start rapid fire. |
| escuadron | Solar alignment | 4s | Solar flare | Sweep incoming fire and start the triple laser. |
| buscaminas | Crystal survey | 4s | Sonar scan | Add fifteen seconds and briefly expose safe cells near the cursor. |
| neon | Electric swarm | 2s | Shock pulse | Blast nearby enemies and add an emergency charge. |
| flipper | Orbit of fortune | 3s | Safety net | Recharge the ball saver and reset tilt. |
| defensor | Valley exodus | 4s | Rescue pulse | Sweep nearby raiders, clear shots and reset your jump. |
| bombas | Spark festival | 5s | Blast suit | Carry two bombs and protect yourself from a hit. |
| tunel | Corkscrew of fire | 3s | Tunnel flare | Reload a clear and turn on triple fire. |
| modulo | Orbital wings | 3s | Orb sweep | Clear incoming orbs and refill the shield. |

## A2 follow-up · Shared passport

After a game, tap the card count to see the active runner’s Spanish words, meanings, game of origin, uses and bridges. Earn a card with an unaided correct action, then use the same Spanish and English pair in another game. The first crossing awards five extra miles and five seconds of pace relief during active play. The slowdown can end early at a mission boundary. Cards and miles survive defeat. Hints and misses leave them untouched.

Each qualifying action earns one mile. Three games rotate by device calendar day for double base miles. A cache every sixth qualifying action across games adds two, four, six or ten miles with respective probabilities of 60%, 25%, 10% and 5%. Every 120 miles reaches another landmark. Nine landmarks repeat. No reward expires. This tracker is separate from campaign unlocks. Local standings show nearby runners and omit the total and bottom rank.

Runner slots keep separate local albums in this browser. Learning schedules still belong to the existing save. A card records successful use, without certifying mastery. No new speech. No data leaves the device for this feature.

Checks covered 55 games × 10 levels in desktop Chromium and touch WebKit. Of 1,100 simulated runs, 1,098 cleared with full progress on the first pass. Tuberías 6 on desktop lost a life too many and Escuadrón 3 on touch finished one word short. Both cleared on replay. All 55 first-stage remixes launched. Two runners opened separate albums in Parejas on both layouts. The isolated caravan test covers cache cadence, crossings, rotation, guided actions, defeat and storage isolation.
