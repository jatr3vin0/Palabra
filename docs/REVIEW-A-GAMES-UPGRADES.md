# Second gameplay pass · 15 December

Review from `b50390fe` on `games-b-review`. The owner supplied fifteen ideas per game. This is a playable iteration across all fifteen. Individual ideas vary in completeness. The table distinguishes the playable mechanics from important remaining differences. Keep the current learning planner, station vocabulary, save format and campaign assignments.

## What to play

A correct play produces a teal impact, a reward and a visible consequence. A lost life produces a red burst and a correction for a language mistake. A physical hazard costs health independently. Endings use a separate full-width result. The renderer uses layered canvas art, highlights, perspective, glow and pooled debris. Reduced motion suppresses the expanding debris. The scenes are 2D. The existing speed selector and shared Supers carry through.

| Game | Mission and Spanish in play | Additional interactions to try | Limits and rationale |
|---|---|---|---|
| aventura | Reach the flag using optional gear earned at named blocks, creatures and doors. | Ride a lift, spend five coins, carry a spare or dodge three attacks before throwing the key crate at the guardian. | Campaign owns world selection. No roaming map, full slope physics or remix ladder. Ghosts last one session. |
| carrera | Race the pace car through bends, traffic and checkpoint gates. Collect named fuel. | Choose handling, draft, thread close gaps, use a ramp and chase the session ghost. | Pace rival has no independent route planner. No collapsing bridge or persistent photo-finish series. |
| deletrea | Leap for letters and carry them to the temple door before the boulder arrives. A mistake wakes the guardian. | Time salto, dispose of the mimic at basura, beat par for a relic or try the shared-screen vowel relay. | Assisted jumps keep ledges reachable. Turn cues share one character. No branching sound corridors, physics bridge or separate vault word pool. |
| frases | Send orders to move the rescue team under a searchlight. Interference, decoys and pursuit intensify. | Tune the signal, wait out the beam, collect codes for supplies and build a cloak streak. | Uses existing sentences. Longer commands, questions, negation, speech recognition and daily content need separate authoring or services. |
| parejas | Race the rival by locating Spanish pairs before the layout shifts. Mistakes leave pairs in play. | Use scout, freeze, the flip budget and pass-and-play on smaller boards. | Keeps touch targets readable. No large palace, audio triplets, sentence decks or saved daily streak. |
| conecta | Trace each word to its picture. Every open tile needs current. Rerouting does not earn credit twice. | Watch sliding terminals before drawing. Trace around buildings, obey valves, avoid unpowered houses and restore broken wires. | Uses solvable grids of 5 to 8 cells per side with one active route. No crossing bridges or simultaneous two-finger routes. |
| bandejas | Serve three customers with quantities and patience limits from opposing belts. Tap orders to hear them. | Use side chutes for repeats, bargain away patience, buy ice or a mechanical arm and finish a perfect inspection. | Keeps the required life penalty for a wrong delivery. Mixed recipes and persistent market unlocks remain open. |
| bloques | Clear rows freely. Named cells slow gravity and remove rows. Try excavar before the first drop. | Bag draws, hold, ghost, previews, spin and family bonuses. The 40-line sprint adds oversized pieces, fading blocks and a no-hold stretch. | Uses category bonuses for legibility on small blocks. No persistent marathon or mirrored controls. |
| columnas | Cycle in both directions and line up colors. Charge a prism to sweep one color. | Pick 120 s to chase 2,000 points. Time fuses, anticipate rain, thaw adjacent ice and pursue the color bonus. | Other colors still score to reward cascades. No full opponent, voiced countdown or multi-floor finale. |
| pildoras | Match four to cure infections before doses run out. Named bonuses help treatment. | Follow shape symbols, build fever, fight an armored infection and try epidemia for three wards with growth and a gravity reversal. | Three wards keep the outbreak finite. No unlimited series, doctor opponent, shaped bottles or medicine store. |
| gemas | Land breakers against matching squares. Counter gems count down and convert. | Fill the attack meter, use a comeback clear or enter torneo for stacked attacks, mirrored colors and a rotation freeze. | The opposing board simulates pressure and damage. No second full placement game or independent human opponent. |
| burbujas | Aim freely. Bank shots, detach clusters and beat the ceiling. Named pickups change the shot. | Try precision rings, wind, freeze, blasts and color changes. Choose torre before launching and salir once eligible. | The tower has an armored anchor. No articulated boss formation, full fuse network or recorded countdown. |
| barriles | Collect named prizes and reach the captive before time expires. | Read throw warnings, jump close for time, try conveyors and springs, evade climbing fire or forgo the hammer. | Stages share a ladder framework for control consistency. No recorded antagonist script or complete alternate campaign. |
| tuberias | Bump the ledge to stun the named shell and kick it before recovery. Ordinary contact is a hazard. | Watch the pipe signal, chain kicks, conserve POW, recruit aliado and collect coins between phases. | The companion is automated for one phone. No independent second controller or recorded countdown. |
| comando | Cross four zones and break the fortress. Touch a robot or its label to select it. | Rescue travelers, gain armor every third correct hit, ride the vehicle, dodge sentries and jump the core warning. Compare finish ranks. | Arcade pulses keep encounters non-graphic. No individual reaction-time breakdown, branching campaign or arbitrary scenery destruction. |

## Voice batch

The twelve Spanish instructions below replace earlier introductions. The other three introductions and all names stay unchanged. In-game signs, controls and status effects are visual. No audio or word data committed. Builder A should generate and verify final narrator clips before release. The [earlier voice list](REVIEW-A-GAMES-VOICE.md) covers the restored games.

| Game | New Spanish instruction |
|---|---|
| conecta | Conecta palabras y dibujos. Ilumina el tablero sin cruzar cables. |
| bandejas | Lleva cada pedido al cliente antes de que se acabe su paciencia. |
| aventura | Corre hasta la bandera. Consigue equipo con la palabra que oyes. |
| carrera | Esquiva el tráfico. Recoge la gasolina correcta y llega primero. |
| bloques | Completa líneas. Usa la palabra que oyes para frenar la caída. |
| columnas | Junta tres gemas iguales. La palabra correcta frena la caída. |
| pildoras | Junta cuatro colores iguales. Elimina los virus antes de quedarte sin dosis. |
| gemas | Revienta grupos con gemas brillantes para atacar al rival. |
| burbujas | Apunta y junta tres burbujas iguales. La palabra correcta potencia el tiro. |
| barriles | Recoge los premios que oyes y sube al rescate. Salta los barriles. |
| tuberias | Golpea la plataforma por debajo. Patea la tortuga que oyes. |
| comando | Dispara al robot correcto. Rescata viajeros y destruye torres y núcleo. |

## Validation and handback

- The static build with the missing-voice override passed the 5,000-word check. The requested TypeScript filter returned no source diagnostics. The unfiltered check still lists 22 outside the source tree.
- Fresh Chromium pages reached every standard goal with lives left and empty error lists. The stock script starts aventura through world selection. An intermediate Tuberías run logged a refused request during server restart. A clean repeat finished 6/6. Its 22-second sample fell below the desired 30 seconds. Other level-one simulations took 36 and 42 seconds.
- An earlier sweep lost two Comando rounds. Direct selection now tracks the indicated robot through traffic. A second seed replayed levels 5 and 7 on both browser engines with three lives remaining. The separate stock run repeated 7/7.
- The final fixed-step sweep completed 300/300 runs across ten levels and two browser engines. An additional 32 challenge-path runs completed. Four excavation checks cleared their physical objective before filling the lesson bar. Physical completion and vocabulary credit are tracked separately.
- All 30 browser checks for game entry, Super, pause, resume, hazard, wrong answer, recovery, restart and exit passed. The phone-sized WebKit checks included rotation. Deliberate incorrect selections in the four stack games, bubbles and market cost one life each with no credit. All twelve browser cases recovered.
- Short WebKit frame samples measured about 60 frames per second. These are desktop-hosted samples. A zero-allocation frame loop is unverified and some draw paths still allocate. Solver wins cannot establish enjoyment, sustained phone performance, voice quality or human difficulty.
- Draft generation used a separate preview directory. The resulting catalog passed round-trip and file checks. Before release, verify final audio, campaign progression and controls on hardware. No merge or deployment to production.
