# El Camino
## Design for owner approval

**The loop.** Finish a lesson → play the road → beat the stretch → open the next existing lesson. A checkpoint is a lantern that marks where a player restarts after a fall. It never interrupts the run with a lesson. I propose three starting lives, with extra lives supplied by the host, and lanterns roughly every 20 seconds plus one before each major encounter. If lives run out, players can retry the stretch from its start. A good player should take at least two minutes on the main route, excluding retries and optional secrets. The target times below are for clean first clears.

**Camera and feel.** Portrait side-scrolling with smooth vertical tracking for climbs and descents. The camera looks ahead of the runner and frames landings below the host HUD. Use quick acceleration, jump taps and holds, buffered jumps, coyote time and springy stomps. Original coded scenery, strong silhouettes, restrained comedy and fast recovery suit children, teenagers and adults. The host-supplied pilgrim art bobs, turns and stretches over a ground shadow. A vector pilgrim fills in when the sprite is absent.

**Controls and rewards.** Left, right and jump are shared across the road. Down crouches, operates clearly marked switches or raises a shield where one is available. Icons and spoken Spanish teach the controls. Optional palabra pickups use the host’s picture cue and spoken word, with no effect on progression. Each stretch carries coins and three hidden shards. One star rewards finishing, two reward collecting at least 70% of the course’s coins, and three reward all three shards with at most one death. The three-star condition takes precedence. Coin bonuses increase the awarded coins, while the percentage uses actual pickups. Shield, magnet, speed shoes and star pickups support play, and host help follows the master prompt. Enemy slowdown affects enemies only.

**Starting physics for M1.** At 120 Hz, try a baseline run speed of 380 logical px/s, jump launch speed of 850 px/s and gravity of 2,300 px/s², with 100 ms each for coyote time and jump buffering. A full jump has an ideal apex near 157 px and level-ground reach near 281 px. Keep required steps at or below 110 px and level gaps at or below 200 px. Test combined rises and gaps against the actual fixed-step, hitbox and acceleration model at 75% of the available reach. Speed shoes, shields and secret shortcuts remain optional for all mandatory jumps. Every seed uses authored encounters and tested variations between them. The 500-run solvability check covers ten stretches and 50 seeds per stretch.

**Book adaptation.** The eleven Palabra stations stay in their current order. Encounters from later chapters become brief side episodes or foreshadowing where needed to fit the road. Part II supplies optional echoes such as Grim and Maul. The pages use proposed Spanish names, retaining the station names and principal character names supplied by the owner. The book supplies the characters and episodes, while the platforming challenges are original. [John Bunyan, The Pilgrim’s Progress, Parts I and II](https://www.gutenberg.org/ebooks/131)

## Stretch 0 · La Ciudad de la Destrucción → El Pantano del Desánimo

**Run time 2:00–2:15 · Difficulty 0.05**

**Layout and look.** Start in a broad cobbled alley at dusk. Follow the Evangelista’s lantern up through laundry lines and across low terracotta rooftops, then descend through an orchard into mist. Ember-lit chimneys drift across the skyline behind the route. Coins trace short practice jumps first, then longer roof jumps above forgiving lower landings.

**New mechanic.** Learn to run and vary jump height. One low awning makes a short tap feel useful, while a broad upper roof rewards holding jump. A gentle bicho on a wide yard introduces stomping. Walking past it by the lower lane also works.

**Hazards and set pieces.** Chimney vents cough a visible puff before releasing fire. Each has a broad waiting spot and ample time to cross. Obstinado appears at a city barricade and rolls a straw bale across the lane after a windup. A single hop carries the player past him. The final roof gives way to a continuous, safe downhill run as the city recedes.

**Shard routes.** A chimney-side ledge off the first roof, a laundry loft with a fluttering curtain and a low orchard alcove behind a coin trail. Each rejoins the path within sight.

**Finish.** The rooftops give way to the first reeds at the swamp. Touch the station lantern to unlock the lesson. Early falls get a quick soot puff and a hop back to solid ground.

## Stretch 1 · El Pantano del Desánimo → La Puerta Estrecha

**Run time 2:05–2:25 · Difficulty 0.18**

**Layout and look.** Pale reeds give way to wide peat pools, little stone islands and a half-submerged bridge. Green water and violet fog move at different speeds. The Puerta Estrecha appears in the distance across the last pool, giving the player a clear direction.

**New mechanic.** Landing on a floating log starts a sink timer. The log dips, rattles and sheds bubbles before going under. Teach the rhythm with one log between two broad banks, then build a chain of two logs with a firm stone between them. Sunken logs rise again, and the current never moves the safe banks.

**Hazards and set pieces.** Mud slows movement at the shallow edges. Deep pools cause a comic splat and a lantern restart. At the broken bridge, Pliable turns back while the player takes a line of wobbling stepping stones. In a later set piece, the Señor Sabio según el Mundo points to glowing coins on a tilted walkway that loops back through ankle-deep mud. The crooked hill behind him hints at Legalidad’s house. The steady lantern ahead marks the direct route.

**Shard routes.** Behind leaning reeds near the first bank, beneath the broken bridge on a broad stepping stone and on a high root reached by jumping promptly off a sinking log.

**Finish.** A final pool combines logs and stones with a stable middle island. The player lands at the dry gate threshold and opens the next lesson.

## Stretch 2 · La Puerta Estrecha → La Casa del Intérprete

**Run time 2:10–2:30 · Difficulty 0.29**

**Layout and look.** Cross garden walls from the gate into clipped hedges and warm stone. Indigo towers sit beyond layers of thorn silhouettes. A narrow arched passage opens into the gatehouse climb, and a long sloped garden leads down to the Casa del Intérprete.

**New mechanic.** Read a hazard’s cue and move during its rest. A light travels along the hedge before an arrow follows the same lane. The player can jump over low volleys or crouch beneath high ones. Recesses beside each lane give time to watch a complete cycle.

**Hazards and set pieces.** Thorn branches frame the edges of safe platforms. A brief Goodwill-inspired opening lets the player duck into shelter as arrows cross behind them. Formalista and Hipocresía appear on a shortcut over the wall. Their false path leads to a lower landing and a chance to climb back. The main gatehouse alternates short vertical jumps with sheltered waits.

**Shard routes.** Inside a hollow hedge revealed by a fluttering leaf, above the first covered recess on a stone finial and at the end of a short alternate climb. The branch rejoins before the descent.

**Finish.** A two-lane volley combines jump and crouch on wide steps. The last stretch is a quiet walk to the warm windows of the Casa del Intérprete.

## Stretch 3 · La Casa del Intérprete → La Cruz

**Run time 2:15–2:40 · Difficulty 0.40**

**Layout and look.** Lantern halls open into a dusty room, a dark waterwheel tower and a terraced courtyard. Amber torchlight, slate masonry and purple arches give the interior depth. Each tall room has visible ledges where the camera can settle.

**New mechanic.** Down operates a marked lever on stable ground. A pulled lever latches its bridge open for the attempt. Crank lifts cycle on their own, and each has a broad platform to wait on. The first lever and its bridge share the screen so the cause is easy to see.

**Hazards and set pieces.** The dusty room fills when dry brushes sweep. Dust rolls and drifting motes show when a lane is occupied. A view through another arch evokes the Interpreter’s fire that keeps burning despite the water poured on it. Then the waterwheel chamber pairs a lift ride with a lever, followed by an optional upper gallery. The last courtyard lets the player put both mechanics together in the open.

**Shard routes.** Behind a hanging cloth in the dusty room, under a bridge in an alcove reached by riding a lift down and above the wheel after a transfer to a small platform.

**Finish.** The last bridge opens a view toward the Cross. A courtyard lantern marks arrival and hands control to the station.

## Stretch 4 · La Cruz → La Colina Dificultad

**Run time 2:00–2:15 · Difficulty 0.23**

**Layout and look.** Depart the Cross along peach-colored terraces and grassy meadows. Layers of golden fields stretch toward the hill. Rounded stone arches and flowered ledges keep the route open and readable. The grade only grows steeper in the final approach.

**New mechanic.** Optional stomp bounces open longer coin lines above the main path. A row of gentle bichos shows the rhythm one bounce at a time. Falling short lands on soft grass and puts the next bounce within reach.

**Hazards and set pieces.** A few low thorns and little stream gaps keep the run active. Three shining figures appear on the far terraces, echoing the book’s Shining Ones. One section uses a magnet pickup to sweep arcs of coins into the pilgrim. The bundle bobs from a fixed point on the hero’s back throughout the stretch.

**Shard routes.** Behind a curtain of leaves under the first arch, above a bicho on a short bounce route and on a waterfall shelf accessible from a stepped ledge.

**Finish.** At the last terrace, the bundle slips free, tumbles down a grassy hollow and comes to rest amid scattered petals. The jump and movement physics stay consistent through the celebration. Bunyan places the release at the Cross itself. Palabra’s road plays it at the end of this stretch, as specified in the master prompt.

## Stretch 5 · La Colina Dificultad → El Palacio Hermoso

**Run time 2:25–2:55 · Difficulty 0.55**

**Layout and look.** Climb switchbacks past red rock faces and pine silhouettes. Short vertical sections wind back across the same hillside and give clear views of the next landing. Clouds pass below the summit. At the top, the narrow trail widens into the causeway to the palace.

**New mechanic.** Read a rockfall and choose a waiting spot. Dust and pebbles spill from an outcrop before a rolling stone drops into a slope. The first stone passes below a wide shelf. Later slopes offer braced alcoves and short hops between safe ledges.

**Hazards and set pieces.** Temeroso and Desconfiado hurry back down the hill and point toward the lions ahead. Small steps make the steep route readable. An arbor halfway up offers a lantern and a quiet ledge in the style of the book’s resting place. Two inviting side trails recall Dificultad’s alternatives. Each rejoins the switchback after a short detour, one via crumbly ledges and one via falling pebbles.

**Shard routes.** Above the arbor on a sunlit ledge, inside a rock shelter exposed after a boulder passes and at an overlook reached by shifting across two short terraces.

**Finish.** Cross three sheltered ledges in sequence as stones tumble down separate chutes. The slope levels out and warm palace windows replace the cold summit sky.

## Stretch 6 · El Palacio Hermoso → El Valle de la Humillación

**Run time 2:20–2:55 · Difficulty 0.64**

**Layout and look.** Pass through a moonlit palace garden, under a pair of stone arches and down a shelf of narrow ledges. Topiary shapes and pale stonework layer against far blue cliffs. The descent gradually brings the dark valley into view.

**New mechanic.** Time a crossing through a lion’s reach. A dozing lion stirs, lifts its head and stretches into its lane. Dust outlines the reach before a swipe. Low alcoves provide safe waiting spots, and a crouch icon marks spots where players can keep below a swipe without changing lanes.

**Hazards and set pieces.** The first lion guards a broad terrace with room to wait. The second patrols beside a short ledge crossing. The main encounter adapts the book’s chained lions as a passage down the middle, with both chains visible and staggered swipes on either side. An optional garden detour brings in the giant Grim from Part II as a slapstick keeper who shakes a hedge and sends harmless leaf piles bouncing. Players hop the moving piles to reach a shard.

**Shard routes.** Behind the clipped hedge near the first lion, on a small balcony reached from a safe alcove and past Grim’s moving leaf piles before a short return to the path.

**Finish.** A safe overlook marks the end of the lions’ territory. Descend a short flight of terraces to the valley lesson.

## Stretch 7 · El Valle de la Humillación → La Feria de la Vanidad

**Run time 2:40–3:15 · Difficulty 0.79**

**Layout and look.** Drop from lavender dusk into a charcoal ravine with blue mist and ember accents. Cross ruined walls, enter Apolión’s arena and take a shorter passage through the Valle de Sombra de Muerte. Fairground pennants appear over the final rise.

**New mechanic.** Raise the shield with Down when its icon is lit. A practice encounter demonstrates dodge, block and opening on a generous piece of ground. The boss arena supplies its own reusable guard, independent of carried power-ups and host shield help. A guard cooldown is shown by the icon refilling.

**Hazards and set pieces.** Apolión, a dragonlike adversary, is the road’s main boss. Eye glow and breath cues announce fireballs. A shoulder dip marks a low sweep, and the windup for a larger blast gives time to guard behind the shield or reach one of two safe stone shelters. After each cycle, Apolión lands and exposes a target that the pilgrim can stomp. Three clean counters send him retreating. A lantern immediately before the arena makes retries quick. Beyond it, shifts in the shadow and small embers cue safe platforms.

**Shard routes.** On a ruined wall before the arena, behind the edge of a visible shelter on an optional perch and above the shadow passage along a short climb. Every shard can be reached outside active boss combat.

**Finish.** Apolión retreats without blood or injury detail. Valley shadows thin into gold pennants and the entrance to the Feria.

## Stretch 8 · La Feria de la Vanidad → Los Montes Deleitables

**Run time 2:35–3:10 · Difficulty 0.87**

**Layout and look.** Cross teal and crimson booths under moving pennants, take a side lane through the judge’s court and exit to a rolling sheep pasture. Near stalls move quickly in parallax while distant tent spires keep the route legible.

**New mechanic.** Land on balloon pads to bounce. Held jump adds height, while a tap gives a shorter arc. Fixed platforms wait beneath the first pad and beside advanced ones. A later section layers bouncing pads with slow-moving carts.

**Hazards and set pieces.** Jugglers preview each toss with a high windup, and moving stalls ring a bell before changing direction. Envidia and Superstición run adjacent booths with clearly patterned tosses. The mini-boss, the judge Odia-lo-bueno, brings down an oversized gavel and rattles the scenery. After each marked strike, a balloon pad lifts the player over a court barrier. Later, the giant Desesperación and Desconfianza appear in a short Castillo de la Desesperación detour drawn from the book’s later imprisonment episode. In this optional mini-boss encounter, Desesperación shakes the floor in two slow, marked waves. Jump the waves to reach a key-shaped lever that opens the exit. A nearby lantern makes the detour quick to retry.

**Shard routes.** Above the highest fair awning, under a parked cart during its long pause and beyond the prison’s release lever. The castle branch also has a safe exit back to the main path.

**Finish.** Lanterns give way to sunrise and the shepherds’ pastures at Los Montes Deleitables.

## Stretch 9 · Los Montes Deleitables → La Ciudad Celestial

**Run time 3:10–3:50 · Difficulty 1.00**

**Layout and look.** Cross the shepherds’ hillside and climb into snowfields, then descend to a dark river under the city’s glow. Near snow flurries move against pale blue mountains. Across the river, layered gold silhouettes steadily come into focus.

**New mechanic.** Time launches from moving river platforms. Buoyant stones and logs follow readable cycles, with broad, fixed islands between runs. Begin with a platform traveling parallel to shore, then combine vertical bobbing and lateral movement on later jumps. Snow gusts preview their timing with snow ribbons and moving scenery. Jumps retain the same physics.

**Hazards and set pieces.** Snow shelves combine rolling stones, narrow ledges and short lift transfers. In a temptation episode adapted from the book, Demas points toward a glittering silver mine. Its short branch loops back from a marked ledge. El Adulador’s false trail ends in a net with a release lever next to the landing and a clear return path. These episodes sit near the opening hills so the river can stand alone as the finale. Lanterns split the mountain and river into short retry stretches.

**Shard routes.** Above the shepherds’ lookout, on a snowy shelf behind a wind break and beneath a stone arch on the river’s last stable island.

**Finish.** Cross the Río de la Muerte alongside a distant lantern that evokes Esperanza. The last jump lands on the bank before the city path opens. Lights rise through the city gates as the road reports the win and opens the final lesson.
