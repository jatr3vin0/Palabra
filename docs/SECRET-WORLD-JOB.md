# JOB: the secret world ("El Mundo Secreto")

**You take over. You are the lead designer and lead developer of this game.** The goal, the owner's decisions (section 2) and the quality (section 4) are fixed. **The way there is yours**: another warrior, other villains, other places, other tools, another order, better ideas. What lies ready in this branch is a gift, not a fence. If you find something better, use the better thing and write one line why.

Read this file whole before you start, and again whenever your memory is shortened.

## 1. The goal, in the owner's words

After the Cross the pilgrim begins to receive his armor. From then on, at random, after every 7 to 12 finished games, he is suddenly pulled through a portal into another universe: a full 3D world of its own, a "surprise attack", a test. He explores a path that is a small open world, breaks crates with his sword, finds a scroll with a short scripture, then a monster appears. Melee, no guns. The last blow is only his if he answers a question about the scripture he just found. The villain flees and swears to come back. Then a door with a word test. All right: the next level. Wrong: an evil laugh, and he is thrown out. 20 levels, each harder, each encounter unique, at the end a final boss who is clearly better at fighting than all the rest.

A 12-year-old and an adult should crave to play it, **on the phone they already have**. The owner showed one 3D game made with AI help as his example (the link is in his message to you, never in the repository): "as nice as that, but in our own world, for our phone, and doable".

## 2. What is fixed

**Decided by the owner:**

1. **A phone game from the first line.** It must be easy to play on an iPhone 7 (iOS 15, 2 GB of memory, 375x667), on newer iPhones, on Android, on iPad and on a computer. Upright and sideways. Touch first; keys and mouse must play well too.
2. **The portal** opens only on the map, between two games, after 7 to 12 finished games (draw the number once, save it, for each player), never before the Cross (`S().stage >= 1`), never while he has fewer than 27 words with a picture that he has already answered right.
3. **The door of words:** level 1 asks 7 words, each level one more (level 19: 25), level 20 asks 27. He hears and sees a word and chooses among pictures. One table, so that the owner can change it in one line.
4. **The helmet gives extra tries at the door**, as many as its second chances today (`perks().revive` in `src/quest/armor.ts`): none 0; wood, bronze, iron 1; steel and both silvers 2; gold and celestial gold 3; full again at every door. A forgiven answer still counts as wrong for the learning engine, the right one is shown and spoken, and the word comes again at the same door.
5. **Lost at the door without a try left:** evil laugh, the right word shown and spoken, out of the world. Next time he begins at **level 1** again. **Closing the app is not losing:** level, hearts, open locks and tries are kept, and the portal stands open on the map. No way around a loss: the wrong answer is saved before the laugh, and the words of a door are drawn once and saved. A phone call or a lost 3D picture (`webglcontextlost`) never costs anything.
6. **The hero is the player's own pilgrim, boy or girl, wearing exactly the armor he owns**: 6 pieces (helmet, breastplate, belt, shoes, sword, shield), 8 metals, every mix. Without a sword yet: a staff. Normal human ears.
7. **Many attacks for every villain, in a rhythm:** "fire, then bomb, then stop". No "master of masks". The style of the villains is that of our Apollyon (`public/hero/cast/apolion.webp`): strong, horned, winged, armored, painted.
8. **The final boss is clearly superior in fighting** (section 5).
9. **Everything is downloaded once**, after the Cross, with a button "Descargar", the size and a real progress bar; "Ahora no" is always possible.
10. **The player pays nothing and the running game costs nothing.** You never buy, upgrade or top up anything and never ask for a key or a password.

**Laws of Palabra:**

- The learning engine chooses the words (`src/quest/store.ts`, `srs.ts`); every answer goes back with `record()`. Ignoring the Spanish never wins, nor does mashing buttons.
- Every spoken line is our recorded narrator, never a robot voice; nothing is written that cannot be heard. Mexican Spanish. The voice is always on top.
- For families: thrilling, even spooky, but no blood, no corpses, no occult signs, no unclothed or sexual figures. Beaten monsters flee, turn to smoke or break into light. God and scripture with respect.
- No phone emoji, no English words in pictures, no flat pictures standing in for bodies, no bodies built from spheres and boxes in code.
- Coins, treasures, words and the best level are never lost. Whoever never enters the secret world notices nothing: not slower, not bigger.
- Scripture word for word from the Reina-Valera 1909 (`github.com/danielmiranda/rv1909hispano`, field `text_original`).

## 3. How to work: three stages, no running in circles

**Stage 1: one place, one villain, as beautiful as you can.** Portal, a small place to explore, crates, scroll, one villain with at least three attacks, final blow with the question, door of words with 7 words, laugh. Boy and girl, in no armor and in full armor. Sound. Thumbs, both ways of holding the phone. Push it, look at it in its preview, and send the owner **a link he can play on his phone**, three pictures and five lines in simple words. **Then stop and wait for his "go on".** Everything that follows is built on this look and this feeling, so it is cheap to change now and dear later.

**Stage 2: levels 1 to 5**, with the first Apollyon; the download gate, the real portal counter, saving, every armor mix, the permanent tests. Link, short report, stop.

**Stage 3: levels 6 to 20**, in groups of five, a link after each group.

Rules that keep it short:
- Research once, at most one page of decisions, then build. Something playable on the phone screen is worth more than a report.
- **Three tries for one problem, then the simpler way.** Never a fourth try of the same kind.
- What works is not built again. Finish one thing before the next.
- After every step look at a picture and a short film from the real game at phone size, then decide. Tests that are green say nothing about beauty.
- The big test runs begin in stage 2.

## 4. The quality: "as nice as that link, in our own world"

What makes the example look expensive, as far as could be seen from outside: textures with relief on everything, light that is baked into the scenery, one strong colour mood, fog and depth, a little film grain, many small things close to the path, weight in every blow, sound. Not many triangles. Its makers say it took them three hours for one map; do not promise the owner such a number.

- Each level has its own light, colours, weather, one landmark and one moment nobody forgets.
- A blow has weight: a short stop, sparks, a push, a sound, a small jolt. Every strong attack is announced at least 0.7 seconds before, longer in the first levels. Every loss is understood.
- One thumb walks, the other fights: tap strikes, hold is the shield, swipe dodges, up jumps, down ducks. The hero turns to the nearest enemy by himself; the camera never goes into a wall. If you find easier controls, take them.
- **Everybody plays the first levels many times.** So each visit differs: way, secrets, small enemies, order of attacks, scripture, words. Whoever knows the way gets through a level in two or three minutes.
- **Spanish is the hero's power.** Just before a strong attack the narrator calls what to do (*¡Salta! ¡Agáchate! ¡Izquierda! ¡Derecha! ¡Atrás! ¡Escudo! ¡Golpea! ¡Corre! ¡Cuidado!*, all recorded already). Who understands is moving before the attack comes. Put at least two more such moments into each level: three crates and one word, a fork in the path, a bridge of pictures.

## 5. The fight

**Rhythm.** Attack, attack, bomb, rest. The rest is the player's chance: the villain breathes hard, his weak spot is open. Each villain has at least four attacks of different kinds: one near (bite, claw, axe), one far (fire, poison, rocks), one that falls on marked circles on the ground (bombs, lava, lightning), one of his own that nobody else has. In level 1 three are enough; from level 5 on at least five, mixed in new orders, with less rest. Everything can be answered.

**The final blow.** The villain staggers, time slows, the scroll opens, the question comes (one key word, three pictures or spoken answers). Right: the sword lights up and the player himself strikes. Wrong: the scroll is heard again, the villain gets a quarter of his strength back, and the question returns in another order.

**The final boss.** Apollyon in level 20 is another class: several stages, the attacks of the others and his own, the longest fight, the shortest rests, he flies, blocks, and answers when the player repeats himself. Still fair, always announced. Prove it with a measuring test: the same robot player needs clearly longer and takes clearly more hits than against any other villain.

**Armor** (`tierOf()`, `perks()`): breastplate = hearts, shield = blows held, shoes = quicker feet, sword = stronger blows, belt = a hint; the helmet works at the door. Wood wins level 1. Better armor is felt but never replaces skill or Spanish. Hearts gone: he wakes at the last lamp of this level, that is not a loss.

## 6. What lies ready (all free, all looked at)

Everything is listed with source, licence, movements and size in [SECRET-WORLD-MODELS](SECRET-WORLD-MODELS.md).

- `src-art/secret/ready/heroes/`: **boy** and **girl** with 18 movements each (walk, run, slash, thrust, block, roll, jump, kneel, get up...), and **armor**: all six pieces on the same skeleton. `scripts/secret/wear.js` puts any mix on them, the metal is only colour. Still to do: here and there cloth comes through the metal; the five skin colours (`S().skin`); the girl's quiver may go. **Or choose another warrior**, if it is better and recognizably ours.
- `src-art/secret/ready/villains/`: 38 files that already move, most with 10 to 23 movements, among them the owner's favourites: lava monster, minotaur, ogre, manticore, chimera, red dragon, blue wyvern, stone golem, stone gargoyle.
- `src-art/secret/ready/places/`: 60 pieces of scenery and effects (ruins, cave, ice, lava, castle, trees, bridge, portal, chests, traps, fireball, lightning).
- **Tools** in `scripts/secret/` (`npm i` there; python3 with numpy, scipy, pillow, xatlas):
  - `photo.cjs` makes picture sheets of any model in any movement;
  - `remake.mjs` turns a heavy statue into a light model, colours and relief painted fresh from the original (use it for all that is seen close up);
  - `squeeze.mjs` is the quick version, good enough for far away;
  - `rig.mjs` **gives a statue without bones the skeleton and all movements of a model that already moves** (settings in `rigs/`). So thousands of free statues (grab3d.com, CC0) can become villains.
  - `light.mjs` makes ready moving models small.
- **Apollyon is the one figure that is missing.** He must be ours, from `public/hero/cast/apolion.webp`, wings, horns, armor, spear; Bunyan adds scales like a fish, feet like a bear, a mouth like a lion, fire and smoke out of his belly. Ways: a picture-to-3D tool the owner is signed into (Meshy, or the free TRELLIS.2 page), Blender on the owner's Mac by script, or a free statue changed in Blender. Order him **standing straight, arms a little away from the body, wings open, nothing in his hands**; then `rig.mjs` can give him the movements of the others at once (`gargoyle.glb` is a winged figure on two legs). Stage 1 does not need him.
- Which movement of which model can go to which other one: all two-legged monsters of vinish.dev share one skeleton, all its dragons another, the knight, the ninja and our heroes a third.

More free sources that were looked at: vinish.dev/free-3d-models (CC BY 4.0, credit needed), grab3d.com (CC0), Quaternius and KayKit (CC0), Poly Haven (CC0). Always read the licence of the file itself.

**Credits:** everything from vinish.dev needs its line. Put a page "Créditos" beside the music credit in the settings (`QuestApp.tsx`, search "Kevin MacLeod").

## 7. Twenty levels: a proposal, yours to improve

The verses are checked letter by letter against the source. Take others from the same source if they fit better; a second and third one for each level is needed anyway.

| | Place | Villain and what is new | Scripture |
|---|---|---|---|
| 1 | Path in the mist, small bats | **blue wyvern**: claw, tail, spits poison. Learn to strike | Salmo 56:3 "En el día que temo, yo en ti confío." |
| 2 | Lake of the snakes | **sea serpent**: water jet, dives and comes up elsewhere. Learn to dodge | Proverbios 3:5 "Fíate de Jehová de todo tu corazón" |
| 3 | Broken bridge | **stone golem** throws rocks. Learn the shield | Josué 1:9 "no temas ni desmayes, porque Jehová tu Dios será contigo" |
| 4 | Ruined tower at night | **gargoyle**: a statue that wakes up, flies, dives | Romanos 12:21 "No seas vencido de lo malo; mas vence con el bien el mal." |
| 5 | Valley of Humiliation | **Apollyon, first meeting**: burning darts; he only tests you | Efesios 6:16 "el escudo de la fe, con que podáis apagar todos los dardos de fuego del maligno" |
| 6 | Hill of Difficulty | **chimera**, three heads: lion bites, goat rams, snake spits; only the head that glows can be hurt | Efesios 6:17 "la espada del Espíritu; que es la palabra de Dios" |
| 7 | Dark cave | **werewolf**, seen only in the light of the lamps you light | Salmo 119:105 "Lámpara es á mis pies tu palabra, y lumbrera á mi camino." |
| 8 | Labyrinth | **minotaur**: axe, and a charge you lead into the wall | Efesios 6:11 "Vestíos de toda la armadura de Dios" |
| 9 | Pass of ice | **ice dragon**: slippery floor, frost, falling icicles | Salmo 18:2 "Jehová, roca mía y castillo mío, y mi libertador" |
| 10 | Burnt valley | **red dragon**: send his balls of fire back with the shield | Isaías 41:10 "No temas, que yo soy contigo" |
| 11 | Lava mines | **lava monster**: lava bombs, the floor breaks open | Isaías 43:2 "Cuando pasares por el fuego, no te quemarás, ni la llama arderá en ti." |
| 12 | Doubting Castle | **Giant Despair**, the ogre with the club: the ground shakes; sunlight makes him weak (as in the book) | Salmo 27:1 "Jehová es mi luz y mi salvación: ¿de quién temeré?" (in the source JEHOVÁ) |
| 13 | Valley of the shadow | **ghost knight**: vanishes, strikes from behind; a duel of shield and answer | Salmo 23:4 "no temeré mal alguno; porque tú estarás conmigo" |
| 14 | Den of lions | **manticore**: leaps, flies, stings with the tail | Daniel 6:22 "El Dios mío envió su ángel, el cual cerró la boca de los leones" |
| 15 | Storm over the valley | **Apollyon, second meeting**: strikes the sword out of your hand; reach it again (as in the book) | Miqueas 7:8 "no te huelgues de mí: porque aunque caí, he de levantarme" |
| 16 | The cliffs | **storm dragon** in the air: lure its lightning onto the iron poles | Salmo 46:1 "Dios es nuestro amparo y fortaleza" (in the source DIOS) |
| 17 | Enchanted Ground | **great spider**: webs, leaps, sleepy mist; stay awake | 1 Tesalonicenses 5:6 "no durmamos como los demás; antes velemos y seamos sobrios" |
| 18 | The siege | small ones in waves, then **bone dragon and crystal dragon** together: make them hit each other | Romanos 8:31 "Si Dios por nosotros, ¿quién contra nosotros?" |
| 19 | Gate of the abyss | **war dragon** in armor, three stages | 1 Juan 4:4 "el que en vosotros está, es mayor que el que está en el mundo" |
| 20 | The last field | **Apollyon, full strength** | Santiago 4:7 "resistid al diablo, y de vosotros huirá" |

Checked and free: Salmo 40:2 "E hízome sacar de un lago de miseria, del lodo cenagoso; y puso mis pies sobre peña, y enderezó mis pasos."; Mateo 7:15 "Y guardaos de los falsos profetas, que vienen á vosotros con vestidos de ovejas, mas de dentro son lobos rapaces."; Juan 8:32 "Y conoceréis la verdad, y la verdad os libertará."; Filipenses 4:13 "Todo lo puedo en Cristo que me fortalece." Small enemies: bat, goblin, skeleton warrior, slime, hellhound, mummy, horned demon (needs a loincloth first). In reserve: swamp hydra, sand worm, kraken, frost troll, bone colossus, forest dragon, three-headed hound.

**Rewards:** coins only for the first win of each level, about 400 in all (the whole economy pays about 4,300). After levels 5, 10, 15 and 20 one treasure that cannot be bought: Bunyan's scroll, the white stone, the ring, the crown of life. After level 20 the portal keeps coming with mixed bosses and a best time.

## 8. Phones: what is known

- three.js **0.160.1** is in Palabra; keep that version (from r163 on WebGL 1 is gone, and the old iPhone engine we test with has only that). GLTFLoader, KTX2Loader and `meshopt_decoder` are in it.
- **Starting budget, an estimate, not measured:** iPhone 7: 60,000 triangles, 60 draw calls, no real shadows, 150 MB of graphics memory, an even 30 pictures a second. Middle: 120,000 and 100. Strong: 250,000 and 150, soft shadows, 60. The ready effects have around 100 parts each: join them or draw your own.
- First lower the sharpness, then the effects, then the scenery. Free the last level before loading the next. Think of phones that grow warm after ten minutes. Another worker's way: `git fetch origin codex-worlds-3d`, `git show FETCH_HEAD:src/quest/worlds/performance.ts`.
- **No computer can tell how fast a phone is.** Build in `?fps=1` (pictures per second, slowest 5 %, setting, triangles, calls), easy to photograph.
- **Download:** 40 to 80 MB in all, never above 120; packs of at most 5 MB, at most 60 files, fingerprint in the name, in `public/secret/`; goes on where it stopped, works in airplane mode. `scripts/build-static.sh` copies only certain folders of `public/`: add `secret`. Cloudflare allows 25 MiB for one file and 20,000 files (about 14,900 are used). The service worker (`scripts/pwa/sw.js`) throws away only shelves named `shell-`, `used-` or `ahead`: use a shelf of your own. Model for the bar: `scripts/pwa/update.js`.
- An iPhone deletes stored files after seven days without a visit unless Palabra is on the home screen; then the gate simply asks again.

## 9. Where you work

- Start: `git fetch origin secret-world-start`, then `git checkout -b codex-secret-world FETCH_HEAD`. Push only to `codex-secret-world`, after every finished step. **Never to `master`** (families play it), no pull request, never force.
- Cloudflare builds a preview of a branch by itself, probably `https://codex-secret-world.palabra-f4g.pages.dev`. Open it yourself before you give it to the owner. A preview has its own save.
- Code in `src/quest/secret/`, loaded only when needed; finished files in `public/secret/`; sources in `src-art/secret/`, no file over 10 MB. Shared files get only the few lines that hook it in: `QuestApp.tsx` (`settle` is where every game ends, the map is the screen "hub"), `Start.tsx`, `store.ts`, `heal.ts` (every new saved field needs its rule there; up to six players on one phone). Another worker changes the same files on `codex-worlds-3d`: keep your lines few and together, list them in your report, number bugs from B300 on.
- Every new folder needs its place in `quality/areas.mjs`, or the check `registry` is red.
- While it runs, `document.body.dataset.screen` must be `"play"`, or the update page may jump in.
- Doors for testing: `?secreto=1&level=1..20&gear=0..8&hero=boy|girl&fps=1`. The surprise must not appear in the other automatic tests.
- On the owner's Mac you may use his Blender in the background (normally `/Applications/Blender.app/Contents/MacOS/Blender --background --python <script>`). Do not change his settings or files.
- New spoken lines: few and short, text into `src/quest/spoken.ts`, recorded for free on GitHub (`docs/VOICE.md`, "Recording without a special computer"); `python3 scripts/voice-check.py --strict` must pass. Sounds: `src/quest/sound.ts` (evil laughs `ogrelaugh`, `giantlaugh`), music `music.ts`.
- `CLAUDE.md` and `docs/PALABRA-BIBLE.md` hold the rules of the whole project. No names of AI models, no personal data, no private links in the repository.

## 10. Finished means

Answer as the owner would, he is strict: Would a 12-year-old show it to a friend? Does each encounter have something the others do not? Does the player know at every moment what to do, without reading? Is anything ugly close up: torn seams, cloth through metal, an empty back? Is everything visible and reachable at 375x548, 667x331, 430x932, 320x454, on an iPad and on a computer? Does the Spanish decide: a robot that ignores the voice loses, one that listens wins all 20 levels?

Permanent tests from stage 2 on, in `quality/checks.mjs` (`quality/README.md`): portal count 7 to 12 and saved; nothing before the Cross or before the download; a broken download goes on; airplane mode; the number of words at each door; the helmet's tries for each metal; lost begins at level 1; closing the app anywhere comes back to the same place and undoes no mistake; two visits differ; words only from the engine; every armor piece and metal on both heroes; a lost 3D picture; ten levels without growing memory; Apollyon measured as the strongest; the credits page; the rest of Palabra not slower or bigger. Then `node quality/run.mjs full`, or `[full]` in the commit message.

Keep `docs/SECRET-WORLD.md`: how it works, what you decided and why, sources and licences, what is not proven. Tell the owner in simple words what is finished, what is not good yet, how to try it, and what only a real phone can show.
