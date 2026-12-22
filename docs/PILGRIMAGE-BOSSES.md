# Pilgrimage encounters

This supersedes the crown finale described in [the previous audit](LEVEL-REVIEW.md). The existing Spanish missions lead into encounters in the same session. This change does not introduce new speech or modify scheduling, lesson data, rewards storage or engine code.

## Play

Move with a finger, pointer or arrow keys. Gold marks the current objective. Green is a delivery point. Blue lanterns travel along a route unique to the game and protect against a volley. Red warnings become hazards. Repeated missed targets cost health. A lesson streak charges the chapter relic. The last level combines three earlier actions and offers an optional movement challenge for an extra point of damage.

## Scope

- 55 regional skylines, heraldic marks and lantern tracks. Each chapter changes its terrain, lighting, attack and relic blessing across the first ten stages. Some foregrounds cover much of the sky.
- 150 regular opponents across 495 encounters. Each guardian has a body profile built from its family and its fault. The fault also sets pose, attack motion, warning, strike size and recovery. Each opponent appears three or four times across the collection, once at most in any one game.
- 55 exclusive opponents on level ten. Each has an authored profile, a three-phase action sequence and a counterattack condition listed below. Finale attacks include silhouette volleys and game-specific patterns such as the Messenger’s radio sweeps, patrol boats and closing gates, and the Flatterer’s tracking current, paired jaws and expanding web rings. Every finale has its own pairing of arena family and earned power. For example, Tuberías finishes in the Foso with speed and armor, while Frases finishes at the Umbral with a repel effect.
- 550 named relic combinations. Each game has a trait and a trigger in addition to the stage blessing. Abilities, terrain effects, controls and the encounter system are modular. The native missions remain distinct. Regular bosses reuse the expedition arena after the native objective. Most level-ten bosses carry the original controls and equipment into bespoke rooms. Stages beyond ten retain the native route and cycle the chapter sequence.

## Verification

The static build passed with the approved missing-voice setting. The source diagnostic filter returned no entries. The unfiltered project still reports 22 diagnostics outside src. The 15 transfer games finished fresh browser runs with full progress, lives remaining and no page errors in 35–57 seconds.

The final fixed-step browser sweep recorded 1,094 wins and 6 losses across 550 levels in desktop Chromium and phone-sized WebKit. Additional runs covered the losses. Every combination had a win at the required goal. Winning finales reached all three phases. Losses are possible and the automated solver is not a human difficulty assessment. Physical device behavior, frame rate and subjective variety need owner playtesting.

Run `node scripts/qa/check-pilgrimage.cjs` to check roster distribution, skill traces and stage coverage. The traces exercise the bonus rules separately from the game. The browser tests do not require the bonus to win.

## Chapter guide

Game | Pilgrimage setting | Final opponent | Phase objectives | Extra damage
--- | --- | --- | --- | ---
Ladrillos de Palabras | Muralla de Legalidad | Mazo de las Obras | Bounce into the named brick → Charge and strike the sliding Hammer → Bank a charged ball into the open core | Wider paddle earned by named catches
¡Cruza la Calle! | Vado del Desaliento | Barquero del Pantano | Hop on drifting and sinking rafts → Open the capstan and evade the prow → Ride the ferry to the named open lock | Earned crossing rope
La Serpiente Hambrienta | Huertos del Tentador | Serpiente del Engaño | Eat the named antidote and bite the fang → Occupy two plates with the body → Charge two seals and bite the open crown | Longer antidote slow
Empuja la Palabra | Depósito de Cargas | Prensa del Agobio | Push the named crate onto the die → Weight a switch to power the freight lift → Hold two weights and push through timed jaws | Slower press stroke
El Laberinto | Pasajes de la Duda | Carcelero sin Rostro | Find the named chest and evade the guard → Pull the lever and time the portcullises → Find two keys and escort the prisoner out | Slower patrol and beam
Parejas de la Memoria | Espejos de Hipocresía | Gemelos de la Apariencia | Match Spanish words and pictures → Follow the shifting row and complete its pairs → Bind word, picture and recorded echo |  Stop twice between hits
Conecta y Aprende | Red del Adulador | Araña del Lisonjero | Trace the called-color source → Cross the folding web bridge → Hold the long return at the live coil |  Draw a long L
Deletrea la Palabra | Archivo del Intérprete | Escriba del Olvido | Climb three carved glyphs → Remember the seal through ink → Bind three glyphs between quill passes | Hit dead center after a climb
Ordena el Mercado | Puestos de Vanidad | Mercader de Almas | Dispatch the called crate → Scan the order and cross the weighbridge → Pack two called goods for the moving truck |  Go counter to counter
Simón Dice | Órgano de la Vigilia | Director del Silencio | Echo a two-note Spanish phrase → Play three notes in reverse → Sound a two-note chord and separate closer | Longer echo window
Arma la Frase | Torre del Mensajero | Lengua de Confusión | Connect three relay posts → Carry the order to the radio-cleared ferry → Prime the ground relay and hold at the antenna | Pass the middle then pause
Las Piedras del Pantano | Islas del Cieno | Sapo de la Pereza | Charge and land on the named stone → Use moving and spring stones around the tongue → Jump from the saved stone into the open throat | Wider landing window
Sube la Colina | Riscos de Dificultad | Cabra del Vértigo | Bounce onto the named tool → Use the spring to cross a high gap in the wind → Dodge rockfall and land on the open crest | Wider ledges
Corre por el Carril | Calzada de los Atajos | Corredor de la Prisa | Jump roadblocks and take the named fork → Slide the lintel and center the beam → Dodge the sweeper and rival, then slide the exit | Wider maneuver windows
Invasores de Palabras | Baluarte de la Fe | Ariete de Incredulidad | Repair the called bunker and hit the moving barrel → Break the escort and then its engine → Disable both emitters and fire through the core shutter |  Fire from a stop
La Honda de David | Cantera de Humillación | Coloso de Soberbia | Hit the named plate → Break the named hinge and strike the core → Bank shots through both clasps and hit the open crown | Pull and release the sling or aim with arrows and fire with Space
Aventura del Peregrino | Sendero de la Cruz | Apolión del Valle | Land on the called ward and stomp the breastplate → Double jump across the broken bridge → Stomp both wing latches and the moving open heart | Wider stomp window
Comecocos de Palabras | Claustro de las Sombras | Hambre de la Noche | Clear embers and catch the Shade during reversal → Cross the side tunnel and catch both hunters → Light two lanterns and catch the open Night Hunger | Longer reversal
Vuelo del Ángel | Corrientes de Beula | Gavilán del Temor | Claim the named feather and fly through the dive gap → Use the wind feather to thread moving rings → Cross both storm seals and fly through the open eye | Wider flight windows
El Ahorcado Amable | Puente de Esperanza | Nudo de Desesperación | Land on the missing-letter ferry → Fill two gaps and pass the swinging weight → Tie three letter anchors and cross both timed locks | Wider ferry landings
La Gran Carrera | Circuito de la Feria | Auriga de Vanagloria | Pass market traffic on named fuel → Race the wet canal with a grip bonus → Boost over the centered drawbridge and finish first | Longer nitro
Escuadrón de Palabras | Flota de Destrucción | Nave del Acusador | Shoot down the diving pair and pierce the shield with named cargo → Breach the mine screen and rescue the wing with live fire → Shoot through paired moving doors, strip the banks and core, then fly through the exit | Carried wing, hull plating and precision charge
Lluvia de Meteoros | Cinturón de la Ruina | Cometa del Juicio | Mine the called ore and break both sides of the comet's crust → Cut the moving tow cable and carry the named salvage through a drifting gate → Pulse the escort back and fire through the comet's open core | Armor, jump reserves and a physical repulsion pulse
Enjambre de Neón | Enjambre de la Lisonja | Reina de Luz Falsa | Charge at the named well and target live prisms → Shoot two cage latches and strafe through the moving gap → Pulse the Queen's shield and shoot her exposed core, then extract | Twin-stick movement, physical well gravity, pulses and a recoverable core window
Bloques de Palabras | Torres de Moralidad | Arquitecto de Babel | Complete two square foundations → Rotate drill bars into the ash vents → Fit the two crown keyways under closing jaws | Earned shield, returning slow fall and hard-drop ram
Columnas de Gemas | Pilares de Sal | Ídolo de la Codicia | Complete diagonal salt circuits → Seal horizontal press veins → Extract both crown prisms with two-wave chains | Earned prism shield, Super and teleport
Pastillas y Virus | Hospital de Misericordia | Peste del Rencor | Cure linked drain pairs → Carry split halves into separated relays → Crack the core in Spanish color order, then cure from the inverted inlet | Earned ward shield, serum and slow fall
Gemas Rompedoras | Minas de Demas | Demas el Avaro | Break ore and catch the shard → Move the ore cart along its track → Intercept bouncing ore |  Cut across on a diagonal
Burbujas de Palabras | Pozos de Agua Viva | Leviatán de Espuma | Intercept the rebound → Intercept the orbit → Break the shell, catch both halves |  Bounce off the bottom
Vigas y Barriles | Andamios del Castillo | Gigante Desesperación | Equip the named hammer and break two latches → Ride the clutch-powered lift and jump the broken catwalk → Unlock the captive and take three marked drops to the gate | Earned brace and quick footing
Tuberías y Tortugas | Acueductos del Alivio | Guardián del Desagüe | Get beneath the pressure plate → Open three valves → Catch the shell along its deck banks | Open each latch from below before striking gold
Comando Palabra | Fortín de la Opresión | Capitán Tirano | Use the cover switch and step out to shoot → Break the shield beneath the lift → Carry a charge to the far terminal | Cover 320 without taking a hit
Escuadrilla del Pacífico | Alas del Socorro | Albatros de la Tempestad | Arm twin guns and disable both engines → Hold fire and deliver the called pilot → Break both cannons, follow the approach and land on the called deck | Extra wing armor
Rayo Violeta | Grieta del Relámpago | Aguijón de la Ira | Arm spread and take out the relays → Track the moving prism slit with beam fire → Strip both plates and switch to beam for the heart | Extra wing armor
Las Campanas Voladoras | Campanario de Alerta | Búho del Sueño | Juggle and catch the named bell, then break both faceplates → Arm ground bombs, destroy the floor baffles and fly through the arch → Stun the owl with a matching bell, break both wings and catch the extraction bell | Two-pilot handoff, shielding and a recoverable stun window
Nave con Módulo | Astillero del Pacto | Cerco de Hierro | Launch the pod into the named shutter → Use homing and ground missiles on their matching vents → Rear-launch at the moving iris and fire three charged shots | Fly the ship into the extraction dock
Cápsulas de Poder | Grutas de la Carga | Dragón del Fardo | Equip a called capsule and shoot two timed shackles → Send crawlers up both walls and catch the falling shield → Breach the heart at close range | Retreat through two moving gaps into the arch
Defensor del Valle | Valle de los Cautivos | Raptor de Peregrinos | Shoot the lifter and carry the traveler through the high ring → Collect a pulse to clear falling nets and free the next traveler → Dodge the Raptor’s dive and intercept during recovery | Land at the spoken shelter, then fly through the marked exit
El Túnel de Palabras | Espiral de la Muerte | Gusano del Abismo | Park at the called vent and cut three segments → Shoot the named fuel and hold Clear before firing on the unarmored worm → Break the jaws and steer through the thorn shelves | Aim for the spoken exit at the far end
El Ciempiés de Palabras | Setas del Engaño | Oruga de la Culpa | Shoot the named root and split the chain → Carry the named key through twin escorts to the bunker → Read the poison lanes, hit the exposed head and reach the exit | Weave through the lower half and save Clear for the descent
Justa del cielo | Nidos de la Discordia | Jinete de la Envidia | Win a two-hit lance duel and catch the called egg → Unseat two outriders and land with the egg → Touch the called banner, evade three dive patterns and strike from above | Fly to the signal tower to bank armor and land again to finish
Cumbres de jade | Terrazas de la Prueba | Esfinge del Mérito | Land on the called rune and light three seals → Catch the lower disc and ride to the summit → Read the final rune, evade marked wards and jump to the lit apex | Preserve a reserve disc for a lower-edge escape
Galerías de ámbar | Galerías de la Promesa | Topo de la Incredulidad | Recover the named supply and drop a rock through the shell → Fit the named tank and pump along a clear tunnel → Install the brace, survive the cave-ins and carry the miner to the lift | Preserve the helmet and hose from the native run
Cocina a contrarreloj | Hornos de Hospitalidad | Glotón del Banquete | Drop the named ingredient through two lower layers → Carry the named order to the oven → Dodge steam, drop both stacks and deliver the final plate | Cross two layers without a hit
Pompas de luna | Laguna del Consuelo | Carcelera de Nácar | Send the named captive through a cycling pearl shutter → Ride La luna and break two chains → Crack three shutters and outrun the tide to the upper exit | Rise through the blue light
Puentes de luz | Arcos del Pacto | Diluvio de la Duda | Freeze the tide and climb the powered arc → Drop a charged arc onto the moving sluice → Break three sluices and stay above the rising flood until the summit | Arch over the center line
Alud de palabras | Neveros del Reposo | Oso de la Frialdad | Freeze and kick the named creature downhill → Block hail, mount the snowball and jump through the raised gate → Chain rolls from three shelves and climb above the avalanche | Roll down a long slope
Vigías de la selva | Selva del Extraviado | Jaguar de la Trampa | Gear up and jump the ravine → Hold duck through the central scanner and break both stations → Break the side locks and fire from the high ledge | Harness armor
Zona celeste | Observatorio de los Pastores | Ojo de la Jactancia | Bomb the called receiver and shoot both aerial mirrors → Bomb the called floodgate and fly the moving gap → Bomb both ground locks and shoot the open iris | Observatory armor
Escudo de la ciudad | Ciudad del Centinela | Lluvia de Azufre | Intercept a split salvo and hold the priority district → Lead threats away from a moving supply convoy → Break the source-specific vents and hit the furnace while open | Timed ballistic clouds, limited ammunition and a repair for protecting the district with the named battery
Galería de chispas | Catacumbas del Peligro | Mecha de Contienda | Collect the named tool and blast the fuse from cover → Throw a spark over the bulkhead and chain both relays → Time three shutter blasts and escape the collapse | Earned spark range, capacity and shield
Campo de pistas | Campo de Precaución | Sembrador de Tropiezos | Deduce the buried mines and cut the named relay → Chord between tremors and cut two relays → Disarm three relays and walk the cleared route while the terraces shake | Native ward and sonar, extra sonar on a clean chord
Clave de colores | Cámara del Discernimiento | Camaleón de la Mentira | Use partial green clues to take three floor seals → Place the yellow clues through timed mirror shutters → Open the full code, break the crest and escape the Chameleon | Inherited ward, clue reserve and quick footing
Letras cruzadas | Biblioteca de la Verdad | Censor del Testimonio | Copy intersecting clues and walk their letters for the seals → Brace the live crossing against the clamp → Carry the collected testimony through active ink to the binding desk | Native vellum, clue ink and the crossing bonus
Mesa de estrellas | Firmamento de la Promesa | Relojero de Vanidad | Charge the called return lane and ricochet into both gears → Lock the ball and open two returns during live multiball → Break the side banks and shoot the dial through the sliding escapement | Carried spare ball, magnet and scoring multiplier

### Campaign variety check · 21 December

Leviatán de Espuma has three attacks based on bubble physics. It banks shots off the walls, rotates a pressure ring with two open passages, and launches staggered upward volleys beside marked safe shafts. See the [well and collision checks](REVIEW-A-GAMES-REPORT.md#burbujas-de-palabras--ten-wells-and-the-foam-leviathan).

Demas el Avaro now runs a three-track mine train, drops paired counterweights, and closes a rockslide around an open lane. The target changes from a fracture to a cart and then a ricochet. See the [mine review](REVIEW-A-GAMES-REPORT.md#gemas-rompedoras--reflected-ore-and-the-demas-mine).

The Idol of Greed keeps the falling-jewel well. Salt rain strikes alternate lanes, the press shuts the outer channels around a safe opening, and the crown sends offset moving rows. Diagonal and horizontal matches crack its seals. Recovering either buried crown prism requires a second wave. See the [falling-well review](REVIEW-A-GAMES-REPORT.md#columnas-de-gemas--el-pozo-del-ídolo).

Peste del Rencor attacks a live treatment bottle. Red leaps across alternating columns, gold forks into two paths, and blue cold fronts sweep through marked openings. Players complete linked cures, guide separate doses and hit the color-ordered nucleus through its inverted inlet. See [the containment review](REVIEW-A-GAMES-REPORT.md#pastillas-y-virus--contención-del-rencor).

The campaign test checks all 55 routes and their ten standard levels. Each route has ten different terrain and gift assignments. It verifies 150 standard guardian names, body outlines and sampled collision patterns. It also verifies 55 exclusive final silhouettes and objective sequences, 55 distinct sampled attack patterns in each final phase, 55 arena and gift pairings, and 550 place and power combinations. The attack test runs the game's collision code over a fixed set of positions and times. Browser campaigns and screenshots cover the playable versions of these encounters. Physical-device acceptance remains open.

### Post-mission finale audit · 22 December

The latest 550-level browser sweep still reached a shared objective sequence after the native mission in one game. Burbujas already has a native boss scene. The extra encounter also needs to carry the same movement, hazards and earned equipment through to the final win.

| Game | Shared instruction recorded by the level-ten run |
| --- | --- |
| Burbujas de Palabras | Break the shell and catch both halves |

The roster and collision samples establish that the assigned guardians differ in appearance and attack patterns. Review of actual play still has to establish how different each encounter feels, including at the slower settings.
