# JOB: the secret world ("El Mundo Secreto")

## Choose the correct journey before working

**Camino inmersivo** is the owner's immersive option from the beginning of the game. For that work, read the [immersive instructions](SECRET-WORLD-IMMERSIVE.md) and [20-chapter roadmap](SECRET-WORLD-ROADMAP.md) first. The player discovers games in the world. A completed round counts even on a loss. The two journeys share Spanish learning and equipment, with independent route progress. Roads 1–20 go forward. Roads 21–40 return to visited chapters.

The surprise portal, after-Cross download, minimum vocabulary, helmet retries at the door, restart at level one and twelve-level ending below describe the earlier adventure. The immersive instructions take precedence for the new journey. Preserve the existing preview, classic map and their saves. The [first immersive chapter](IMMERSIVE-01.md) runs locally with `?inmersivo=1`. Use its evidence as a starting point for the continuous improvement rule.

**You take over. You are the lead designer and lead developer of this game.** The goal, the owner's decisions (section 2) and the quality (section 4) are fixed. **The way there is yours**: another warrior, other villains, other places, other tools, another order, better ideas. What lies ready in this branch is a gift, not a fence. If you find something better, use the better thing and write one line why.

Read this file whole before you start, and again whenever your memory is shortened.

## 1. The goal, in the owner's words

After the Cross the pilgrim begins to receive his armor. From then on, at random, after every 7 to 12 finished games, he is suddenly pulled through a portal into another universe: a full 3D world of its own, a "surprise attack", a test. He explores a path that is a small open world, breaks crates with his sword, finds a scroll with a short scripture, then a monster appears. Melee, no guns. The last blow is only his if he answers a question about the scripture he just found. The villain flees and swears to come back. Then a door with a word test. All right: the next level. Wrong: an evil laugh, and he is thrown out. 12 levels, each harder, each encounter unique, at the end a final boss who is clearly better at fighting than all the rest.

A 12-year-old and an adult should crave to play it, **on the phone they already have**. The owner showed one 3D game made with AI help as his example (the link is in his message to you, never in the repository): "as nice as that, but in our own world, for our phone, and doable".

## 2. What is fixed

**Decided by the owner:**

1. **A phone game from the first line.** It must be easy to play on an iPhone 7 (iOS 15, 2 GB of memory, 375x667), on newer iPhones, on Android, on iPad and on a computer. Upright and sideways. Touch first; keys and mouse must play well too.
2. **The portal** opens only on the map, between two games, after 7 to 12 finished games (draw the number once, save it, for each player), never before the Cross (`S().stage >= 1`), never while he has fewer than 27 words with a picture that he has already answered right.
3. **The door of words** starts with 7 words in level 1 and adds one per level. See section 7 for the open question about the final door. He hears and sees a word and chooses among pictures. One table, so that the owner can change it in one line.
4. **The helmet gives extra tries at the door**, as many as its second chances today (`perks().revive` in `src/quest/armor.ts`): none 0; wood, bronze, iron 1; steel and both silvers 2; gold and celestial gold 3; full again at every door. A forgiven answer still counts as wrong for the learning engine, the right one is shown and spoken, and the word comes again at the same door.
5. **Lost at the door without a try left:** evil laugh, the right word shown and spoken, out of the world. Next time he begins at **level 1** again. **Closing the app is not losing:** level, hearts, open locks and tries are kept, and the portal stands open on the map. No way around a loss: the wrong answer is saved before the laugh, and the words of a door are drawn once and saved. A phone call or a lost 3D picture (`webglcontextlost`) never costs anything.
6. **The hero is the player's own pilgrim, boy or girl, wearing exactly the armor he owns**: 6 pieces (helmet, breastplate, belt, shoes, sword, shield), 8 metals, every mix. Without a sword yet: a staff. Normal human ears.
7. **Many attacks for every villain, in a rhythm:** "fire, then bomb, then stop". No "master of masks". The style of the villains is that of our Apollyon (`public/hero/cast/apolion.webp`): strong, horned, winged, armored, painted.
8. **The campaign ends at level 12.** Follow the owner’s plan for levels 9–12 in section 7. Apollyon at the river is clearly the strongest fighter (section 5).
9. **Everything is downloaded once**, after the Cross, with a button "Descargar", the size and a real progress bar; "Ahora no" is always possible.
10. **The player pays nothing and the running game costs nothing.** You never buy, upgrade or top up anything and never ask for a key or a password.

**Laws of Palabra:**

- The learning engine chooses the words (`src/quest/store.ts`, `srs.ts`); every answer goes back with `record()`. Ignoring the Spanish never wins, nor does mashing buttons.
- All future games and chapters share one learning history per player. Use the [adaptive vocabulary rule](SECRET-WORLD.md#adaptive-vocabulary) for rotating encounters. The verified narration and illustration must belong to the same word. A Spanish action must change something in play.
- Use recorded Mexican Spanish. Keep the regular narrator for lessons and scripture. The owner wants young female voices for the women and girls. Bind the recording to the speaker, including replay. Keep speech above effects. Every instruction must be audible.
- For families: thrilling, even spooky, but no blood, no corpses, no occult signs, no unclothed or sexual figures. Beaten monsters flee, turn to smoke or break into light. God and scripture with respect.
- No phone emoji, no English words in pictures, no flat pictures standing in for bodies, no bodies built from spheres and boxes in code.
- Coins, treasures, words and the best level are never lost. Whoever never enters the secret world notices nothing: not slower, not bigger.
- Use only Reina-Valera 1960 for scripture. Check each verse word for word, name its edition and use the same reading for the scroll, replays and final question. The owner chose this edition after playing the preview.

## 3. How to work: three stages, no running in circles

**Stage 1: one place, one villain, as beautiful as you can.** Portal, a small place to explore, crates, scroll, one villain with at least three attacks, final blow with the question, door of words with 7 words, laugh. Boy and girl, in no armor and in full armor. Sound. Thumbs, both ways of holding the phone. Push it, look at it in its preview, and send the owner **a link he can play on his phone**, three pictures and five lines in simple words. **Then stop and wait for his "go on".** Everything that follows is built on this look and this feeling, so it is cheap to change now and dear later.

**Stage 2: levels 1 to 5**, with the first Apollyon; the download gate, the real portal counter, saving, every armor mix, the permanent tests. Link, short report, stop.

**Stage 3 covers levels 6 to 12.** The owner has set the final four chapters in section 7. The branch preview now includes level 12. Keep it separate from the family map.

Rules that keep it short:
- Research once, at most one page of decisions, then build. Something playable on the phone screen is worth more than a report.
- **Three tries for one problem, then the simpler way.** Never a fourth try of the same kind.
- What works is not built again. Finish one thing before the next.
- After every step look at a picture and a short film from the real game at phone size, then decide. Tests that are green say nothing about beauty.
- The owner requested full testing during Stage 1. Keep this preview separate from the live map.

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

**The final boss.** Apollyon in level 12 fights at full strength with several stages, the attacks of the others and his own, the longest fight, and the shortest rests. He flies, blocks and counters repeated moves. Still fair, always announced. Prove it with a measuring test: the same robot player needs clearly longer and takes clearly more hits than against any other villain.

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

## 7. The twelve-level campaign

**Owner's plan.** The branch preview ends at [Level 12, El Río de la Muerte](SECRET-WORLD-LEVEL-12.md). Keep [Levels 1–11](SECRET-WORLD.md) playable.

The last four levels are for ages 12–18 and adults. Give the story a more serious tone. Let isolation, captivity, exhaustion and fear of the crossing shape what the player does. Keep the family content limits, Mexican Spanish, Reina-Valera 1960, learning rules and phone support in section 2. This is the order for Palabra's adaptation of both parts of *The Pilgrim's Progress*.

### Level 9 · The Valley of the Shadow of Death and the Valley of Humiliation

Five minutes is a minimum for a skilled player on the first stretch, before Apollyon. Keep the full route even when it runs longer. Exploration has no deadline.

A narrow road runs between a deep ditch and a bog. The pilgrim hears voices in the darkness. Traps, dead ends and puzzles complicate the route. Hobgoblins, satyrs and dragons haunt the road. The mouth of hell opens right beside it. Christian walked this stretch alone. Even with Great-heart to guide them, Christiana's party trembled.

At the far end the road enters the Valley of Humiliation. Apollyon, the scaled dragon from [Level 5](SECRET-WORLD-LEVEL-5.md), blocks the way again. Draw on Christian's half-day of hand-to-hand combat and the wounds to his head, hand and foot. Bring the pilgrim close to defeat. Remembering a Scripture promise from the scroll **during the fight** turns the battle. Apollyon will return at the river.

### Level 10 · Doubting Castle

**Giant Despair is the main boss.** He captures Christian and Hopeful and locks them in a dungeon without food or water. His beatings and threats wear down their hope. Keep this part of the backstory non-graphic. Build a modeled castle the player can explore from inside, with a dungeon and hallways to escape through.

The turning point is Christian remembering the key called **Promise**. It has been in his pocket all along. Keep the second visit in the story too. Christiana's party returns and tears the castle down.

The [local Level 10 preview and audit notes](SECRET-WORLD-LEVEL-10.md) follow both visits. The tenth medal leads to the Enchanted Ground.

### Level 11 · The Enchanted Ground

The air makes pilgrims drowsy. In the story, anyone who falls asleep here never wakes. Christian and Hopeful keep each other awake by talking. Christiana's party nearly gives in to the inviting arbors built for travelers to rest.

Give the player **20–30 seconds** to reach the next step. The screen gradually darkens as sleep approaches. At zero, lose one heart. Lose another every few seconds while sleep continues. Staying on the path, completing the next activity or defeating a monster resets the timer and clears the darkness.

See [the garden and audit notes](SECRET-WORLD-LEVEL-11.md) for the 26-second watch, conversation, bell patterns and the knight.

### Level 12 · The River of Death and the Celestial City

There is **no bridge**. Every pilgrim must wade through the river before reaching the Celestial City. The depth depends on faith. Christian sinks and cries out as the water rises over his head. Christiana must cross too.

Here Apollyon fights at full strength. This is the last and most memorable battle of the campaign. The river crossing and the sight of the Celestial City give the fight its stakes. Apply the final boss standard in section 5.

### Decisions still open

Keep the existing door progression and portal eligibility separate. The old plan gave the last door a special count of 27 words. The owner has not set that count for the new finale. The preview follows the one-per-level rule, reaching 18 at the river. The exact Scripture passages, treasure milestones and tuning for the four chapters are also open.

The earlier reward ideas remain available. Award coins only on a first win, with about 400 across the adventure. Possible unique treasures include Bunyan's scroll, the white stone, the ring and the crown of life. Mixed bosses and best times are ideas for replay after the finale.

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
- While it runs, `document.body.dataset.screen` must be `"play"`, or the update page may jump in.
- Use `?secreto=1&level=1..12&gear=0..8&hero=boy|girl&fps=1` for the current preview. The surprise must not appear in the other automatic tests.
- On the owner's Mac you may use his Blender in the background (normally `/Applications/Blender.app/Contents/MacOS/Blender --background --python <script>`). Do not change his settings or files.
- New spoken lines: few and short, text into `src/quest/spoken.ts`, recorded for free on GitHub (`docs/VOICE.md`, "Recording without a special computer"); `python3 scripts/voice-check.py --strict` must pass. Sounds: `src/quest/sound.ts` (evil laughs `ogrelaugh`, `giantlaugh`), music `music.ts`.
- `CLAUDE.md` and `docs/PALABRA-BIBLE.md` hold the rules of the whole project. No names of AI models, no personal data, no private links in the repository.

## 10. Finished means

Answer as the owner would, he is strict: Would a 12-year-old show it to a friend? Does each encounter have something the others do not? Does the player know at every moment what to do, without reading? Is anything ugly close up: torn seams, cloth through metal, an empty back? Is everything visible and reachable at 375x548, 667x331, 430x932, 320x454, on an iPad and on a computer? Does the Spanish decide: a robot that ignores the voice loses, one that listens wins all 12 levels?

Permanent tests from stage 2 on, in `quality/checks.mjs` (`quality/README.md`): portal count 7 to 12 and saved; nothing before the Cross or before the download; a broken download goes on; airplane mode; the number of words at each door; the helmet's tries for each metal; lost begins at level 1; closing the app anywhere comes back to the same place and undoes no mistake; two visits differ; words only from the engine; every armor piece and metal on both heroes; a lost 3D picture; ten levels without growing memory; Apollyon measured as the strongest; the credits page; the rest of Palabra not slower or bigger. Then `node quality/run.mjs full`, or `[full]` in the commit message.

Keep `docs/SECRET-WORLD.md`: how it works, what you decided and why, sources and licences, what is not proven. Tell the owner in simple words what is finished, what is not good yet, how to try it, and what only a real phone can show.
