"""Combine individual design review with the baseline traces. No gameplay text."""
from pathlib import Path
import statistics, csv

root = Path('docs/test-evidence-2')
notes = """carriles|The fork turns recognition into a steering commitment. A detour gives the mistake a physical cost before the next gate.|Readable bends sustain it. Show more of the boat against lava on short landscape screens.
invasores|Charging under a named bunker trades shooting time for firepower. A player who stays exposed can lose cover or be overrun.|The shrinking cover makes a good clock. Check the central translation before adding more effects.
simon|The player changes from listening to striking drums. Hesitation and misses surrender ground that a clean echo can reclaim.|Playback is the action. Confirm that a new listener understands the handoff from demonstration to live call.
zona|Forking away from a central firing lane to hit stations makes the return to the exposed core matter. A late mistake leaves another wave to dodge.|Worth replaying for flight control. Recheck the last retry with audio enabled on a device.
aventura|Movement, jump timing and Spanish share a gate. Gear helps on the way to the guardian, where three dodges buy the attack window.|The strongest part is timing the jumps. Demonstrate the second use visually at the guardian.
bloques|Word recognition buys fall time and the player must still fit shapes and clear a line. Holding a piece saves a bad stack.|The ghost helps planning. Keep a clear path from the rotating piece to its projected row.
columnas|A translation slows the stack. Changing color order can start a cascade and avert a ceiling loss.|Rewarding chains, but the preview is hard to read sideways. Prioritize the next three colors.
pildoras|A correct response buys planning time. Clearing the remaining germs within the dose budget matters more than tidy stacking.|Resource tension builds well. Check whether novices can distinguish remaining doses from the score.
gemas|The answer slows the next placement. Saving a breaker for a larger square can reverse a race to overflow the other tower.|The opponent adds pressure. Make the origin of a sudden rise in the rival tower easier to track.
burbujas|The call charges a shot pair. Banking toward a weak color group advances both the pop and shot objectives before the roof descends.|Precise wall shots are satisfying. Demonstrate the second shot when the answer row disappears.
vuelo|Timed flaps through a named feather bank progress. A crash sends the bird back to a saved arch en route to the perch.|Timing is enough between calls. Separate the bird silhouette from ice and clouds.
escalada|The matching landing advances the climb. A miss adds a gust and leaves the player to recover across fragile ledges.|Altitude and landing timing carry the climb. Give the sideways traveler a stronger edge.
ahorcado|A correct letter lifts the basket. Wrong letters and the faster final descent bring it toward the jaws until the spelling is complete.|The changing height is a good consequence. Preserve spacing on the last rows of letters.
adivina|Spelling by wheel position locks known letters while a failed pull shortens the gap to the giant. Displaced letters guide retries.|The lever gives rhythm. Watch a novice distinguish a displaced letter from a locked one.
crucigrama|The player builds the next tower step by tracing the spoken word. A bad path raises lava before the next attempt.|The tower makes progress tangible. Improve empty-slot contrast on bright scenes.
deletrea|The next letter determines where to jump. Avoiding fire buys time to spell the word before the boulder closes in.|The route makes spelling physical. Check sideways posture and arc clearance at the lower ledge.
parejas|Matching spoken cards with meanings turns memory into risk. Repeated misses and the filling danger bar cost hearts.|Listening is essential. Check how obvious replay and the explored-card marker are with interrupted audio.
conecta|The prompt chooses an origin. The player must light the grid with legal paths and undo bad routes before darkness wins.|The final path is the payoff. Preserve the destination search as the tiles shrink.
bandejas|Spoken orders determine which goods leave the moving belts. Slow service spends patience and a streak delays spoilage.|Good physical rhythm. Make payment and spoilage easier to distinguish near the bottom.
frases|Word order becomes wagon order. Each completed train clears a gap and a derailment costs space on the receding bridge.|Strong integration. Reserve width for long wagons in the sideways bank.
carrera|Named fuel buys a burst. Running out of time or fuel costs a heart, while drafting and lane changes can regain time.|Traffic keeps the gaps lively. Recheck the center lane with the full helmet.
barriles|The named prize competes with a safe line up the ladders. Clean jumps buy time for the rescue above.|The moving drums do the teaching. Clarify the route back to the ladder after an early landing.
tuberias|Recognizing a shell determines what to kick after a jump flips it. A missed window lets it recover and the board can be flipped again.|The two-stage hit is interesting. Improve the white silhouette against snow.
comando|The called robot directs the attack. Rescues and sentries lead into a fortress fight requiring dodges, both outer towers and the core.|Rescue and demolition vary the rhythm. Keep the hero visible during the final warning.
piramide|A named rune freezes the pursuit long enough to recolor more tiles. A disc can rescue an otherwise trapped route.|The layout is a good route puzzle. Test the first diagonal input before explaining it.
justa|The dive toward a named egg competes with gaining height on the next rider. Winning a wave depends on closing from above before eggs hatch.|The vertical duel is distinctive. Check near-tie feedback where riders wrap across edges.
excava|The named supply gives protection for the return route. Clearing enemies, reaching the lift and retracing the dig all require choosing branches.|Tunnels keep the route personal. Make tight sideways turns easier to anticipate.
hamburguesa|The order directs the next descent and replenishes pepper. A well-timed stun opens an escape while finishing the stacks.|Ingredient motion is satisfying. Check ladder alignments with the smallest sideways hero.
arcoiris|The correct gem slows the rising threat. Climbing on arcs and dropping them onto a guard requires different timing.|Height provides tension. Preview the first useful ledge to give the open sky a direction.
pompas|The call picks the bubble to pop. Empty bubbles provide rebounds to upper ledges while the guardian changes color.|Movement between calls has depth. Leave enough room to track a trapped enemy beside the word row.
nieve|The chosen crate grants a shield. Frozen enemies must be cleared before they thaw and crowd the next floor.|Rolling a line of enemies is a strong payoff. Separate the hero and shield from white scenery.
selva|A named pack opens the next leg through the base. Cover, jumps and shot alignment lead to a core that can be struck only when open.|Strong change of pace. Check crate legibility during a checkpoint restart with armor.
empuja|The called crate can unlock a shortcut, but each delivery also changes where the player can stand. Fuse repair can reopen a stuck route.|The route puzzle is substantial. Resolve the extra recovery point before using totals for difficulty.
piedras|The spoken choice determines the actual landing and banks the crossing. A fall tests how much progress the checkpoint preserved.|The best introduction to acting on a word. Keep the changing footing clear of reward banners.
honda|The named stone turns recognition into a shot at the giant. A streak creates a choice between stun and extra impact on the next shot.|The tradeoff is worth showing. Check aim-line contrast over snow.
ladrillos|The word chooses a door, but a safe gap can save a difficult rebound. The player still has to keep the ball alive and break the fortress.|Strong challenge. Investigate the two late defeats with human paddle control.
buscaminas|The beacon adds time and information. Inferring a safe neighborhood from open numbers is the route through a minefield.|Satisfying once understood. Show that a satisfied number can open adjacent cells without identifying a mine.
bombas|Cargo unlocks a kick. The blast route must remove the guards and expose a safe path to the exit without trapping the pilgrim.|The last chase is tense. Test how quickly new players notice the door after the final guard.
flipper|The word chooses a tunnel. A missed window means keeping the ball alive until the next approach and matching the traveling ring.|Quick physical feedback. Protect paddle visibility on shallow landscape fields.
misiles|The matching base launches an interception. Timing chained explosions protects the last district through successive waves.|Lead prediction helps the shot. Check whether newcomers can tell fire and cycle apart.
laberinto|A matching key gives protection. The route through guards and rising water must leave enough room for the last duel.|Planning pays off. Check the ice palette and an additional low-heart duel restart.
calle|A spoken bay is a destination across traffic and moving logs. Sinking supports and occupied bays force a new crossing on the way to two sets.|The gaps are purposeful. Keep both counters distinct from the bays at the top.
serpiente|The fruit call steers the head and each step constrains the tail. The last fruit changes the objective to finding an exit through the remaining space.|The escape is a good finish. Strengthen first-field head contrast.
comecocos|A named fruit interrupts the pellet route. A star reverses the chase and the tunnels offer a second escape from a corner.|The reversal is fun. Check hunter color and visibility near lava corners.
defensor|Altitude and speed determine pickup and delivery at a matching shelter. Rescue before abduction and use the earned pulse to regain space.|A demanding navigation game. Check whether the radar remains readable during a busy rescue.
aviones|The supply call changes the flight line. Withholding fire near parachutes and lining up the carrier landing ask for restraint.|The landing adds variety. Test light cloud overlap on the last approach.
capsulas|A matching cargo path builds the weapon spread. Missing loses wings, so the next corridor is a recovery opportunity before the exposed core.|Narrow approaches reward timing. Check the shape of the targeting ring against a moving gate.
modulo|The word drives the pod swap and gate shot. Wrong alignment can cost a barrier retry, and the exposed eye needs a separate timed attack.|Distinctive side switch. Check the difference between launching and recalling the pod on first use.
campanas|The right catch interrupts the owl. Keeping the bell aloft while dodging hostile clouds determines whether another catch is possible.|The juggle earns the quiet moments. Keep the highest armor out of the choice row.
rayo|The cargo choice changes fire coverage. Surviving bullet streams then lining up the ordered cores makes beam control consequential.|Strong pressure. Resolve the first-frame competition between long translations.
tunel|The called spoke buys spread fire. Orbiting the rim, preserving hearts and waiting for a safe green dive build toward the exit.|The radial movement is unusual. Test reading while the labels rotate on short screens.
ciempies|The named cap takes two hits. Following the key opens a shot at the head through the moving chain.|The swarm gives clear targets. Preserve separation of red segments from lava.
meteoros|The word picks a rock, but each split makes new obstacles. Momentum and screen wrap can bring the fragments back before the saucer leaves.|The drift is compelling. Check aim contrast over mountainous backgrounds.
neon|The named well directs the shot while the other hand escapes the swarm. Gems build a pulse and the final call unlocks escape.|Good two-hand challenge. Check adjacent text borders before increasing crowd density.
escuadron|The matching cargo provides a laser. Firing at the right captor can restore a wingmate before the final ship.|The rescue adds stakes. Recheck long adjacent labels against the moving formation."""
def read(name):
    with (root / name).open() as f:
        return list(csv.DictReader(f))
times = read('timing.csv')
errors = read('mistakes-supplement.csv')
scores = {r['game']:r for r in read('grades.csv')}
review = [s.split('|') for s in notes.splitlines()]
assert len(review) == len({r[0] for r in review}) == len(scores) == 55
with (root/'assessment.csv').open('w', newline='') as f:
    w=csv.writer(f)
    w.writerow('game baseline_score mechanic_goal_risk play_between_calls_and_next_check level1_s level5_s level10_s shortest_level longest_level min_s median_s max_s median_rounds_per_min longest_gap_between_rounds_s strict_miss_recoveries additional_heart_drops_observed'.split())
    for game,mechanic,opinion in review:
        runs={int(r['level']):r for r in times if r['game']==game}
        mistakes=[r for r in errors if r['game']==game]
        assert len(runs)==len(mistakes)==10
        seconds={l:float(r['seconds']) for l,r in runs.items()}
        duration=list(seconds.values())
        w.writerow([game,scores[game]['total'],mechanic,opinion,seconds[1],seconds[5],seconds[10],
            min(seconds,key=seconds.get),max(seconds,key=seconds.get),min(duration),statistics.median(duration),max(duration),
            round(statistics.median(float(x['rounds_per_min']) for x in runs.values()),2),
            max(float(x['max_round_gap_s'] or 0) for x in runs.values()),
            sum(x['outcome']=='recovered' for x in mistakes), sum(max(0,int(x['loss_observations'] or 0)-1) for x in mistakes)])
