# JOB: the secret world ("El Mundo Secreto"), a 3D adventure that breaks into Palabra as a surprise test

Read this file whole before you touch anything, and read it again every time your memory is shortened. Nobody is there to answer: decide, write down why in one line, go on.

**You are the lead designer and lead developer of this game.** The owner wants it to be the best feature of Palabra: something a 12-year-old and an adult crave to play, on the phone they already have. You are free in everything that is not marked **LAW**. If you have a better idea than the one written here, and it keeps the laws, build yours.

## 1. What it is, in the owner's words

After the Cross the pilgrim begins to receive his armor. From then on, at random, after every 7 to 12 finished games, he is suddenly pulled through a portal into another universe: a full 3D world of its own. It is a "surprise attack", a test. He walks and explores a path that is a small open world, breaks crates with his sword, finds a scroll with a short scripture, then a monster appears: bats, snakes, orcs, demons, dragons of many kinds, Apollyon, the devil. **Melee, no guns.** The last blow is only his if he answers a question about the scripture he just found. The villain flees and swears to come back. Then he comes to a door with a word test: 7 words in level 1, one more in each level, 27 in the last. All right: the next level. One wrong: an evil laugh, he sees the right answer, and he is thrown out of the world; the next time it appears he begins again at level 1. If he only closes the app, he goes on at the level where he was. A better helmet gives him extra tries at the door. 20 levels, each harder, each encounter unique.

The hero is a 3D model of the player's own pilgrim, **boy or girl, wearing exactly the armor he owns in Palabra at this moment**. The player may walk around in peace before the monster comes and after it is gone, as long as he likes.

The owner has a game he loves and sends its link in his message to you. It is his inspiration for the feeling: a dense, sunlit, believable place, quick movement, weight. Facts about it, looked up on 31 Dec 2026: it is made with three.js, like ours; it is a 3-against-3 shooter; **it is not made for phones** (its page says "played with a keyboard and a mouse: open this link on a computer"), it does not start on a computer without a graphics card (so your machine probably cannot run it: then study its page, its pictures and its structure), and has about 990 MB of data on its server. So: learn from it, do not copy anything out of it (no files, names, pictures, code), and beat it at the one thing it was not made for, **playing on a phone**. Its link is private: never write it into the repository, which is public.

## 2. The laws

1. **LAW: it is a phone game, made for the phone from the first line** (owner, 31 Dec 2026: "I want it optimized for our phone, not for computers like that other"). Never a computer game made smaller: thumbs, small glass, short visits, battery, warmth and memory decide every choice of design, art and code. Build and look at everything at phone size first; build the light setting first and add beauty for stronger phones, never the other way round. A computer may run it too, but nothing is designed for it. It plays on every phone Palabra plays on. Oldest: iPhone 7, iOS 15, 2 GB of memory. Also cheap Android phones. Upright and sideways, turning the phone in the middle included.
2. **LAW: words come from the learning engine.** The game never invents or picks words by itself: it asks the store (`src/quest/store.ts`, `src/quest/srs.ts`), and reports each answer with `record()`. When the engine gets other words, this world has them the same day.
3. **LAW: every spoken line is our recorded narrator**, never a robot voice, and nothing is written that cannot be heard. Mexican Spanish.
4. **LAW: ignoring the Spanish never wins.** Nor does mashing buttons, nor standing still.
5. **LAW: armor helps in the fight; at the word door only the helmet helps** (owner, 31 Dec 2026). It forgives wrong answers there, see section 4, step 7. It never answers for him, and a forgiven answer still counts as wrong for the learning engine. The official exams of Palabra stay without armor.
6. **LAW: no phone emoji, no English words in pictures, no flat stand-ins.** Everything seen is our own art or art with a free licence (section 8).
7. **LAW: for families.** Thrilling, even spooky, never gory: no blood, no corpses, no torture, no occult signs. Beaten monsters flee, turn to smoke or break into light. God and scripture are treated with respect, never as a joke. No sexual figures.
8. **LAW: coins, treasures, words and the best level reached are never lost.** The one thing he can lose is his place in the secret world (section 4, step 8). And the rest of Palabra stays as fast and as small as it is today for whoever never enters.
9. **LAW: costs nothing.** No accounts, no paid tools, no server, no money.

## 3. The idea that makes it Palabra and not just any fighting game

**Spanish is the hero's power.** A moment before a strong attack the narrator shouts what to do, and whoever understands is already moving when the attack comes: *¡Salta! ¡Agáchate! ¡Izquierda! ¡Derecha! ¡Atrás! ¡Escudo! ¡Golpea! ¡Corre! ¡Cuidado!* These words exist, are taught in the first stops, and are recorded (checked 31 Dec). The attack is also seen, but later, and less clearly the higher the level. Use only orders this player has already met; if he has not, show its picture with it the first times.

Scripture is the sword. In the book and in the Bible evil is answered with "Escrito está". So the final blow is a ritual, always the same and always great: the monster staggers, time slows, the scroll opens, the question comes, the right answer lights up the sword, the player himself strikes.

More Spanish in the world, inside the action and never as a card over a frozen game: three crates with one picture each, the voice says one word, the right one holds the heart, a wrong one holds bats; a fork in the path with a spoken direction; a bridge whose stones carry pictures. At least two such moments in each level.

## 4. How one level goes (3 to 5 minutes for the first ones, up to 8 later)

1. **The portal.** Only on the map, between two games, never inside a game, road, lesson or page. Two or three seconds that make the heart jump. Count finished games and roads for each player; draw the number 7 to 12 once and save it, so that reloading changes nothing; draw again after each visit. Not before the Cross (`S().stage >= 1`), not before all data is on the phone (section 7), not while he has fewer than 27 words with a picture that he has already answered right (the last door needs 27, and no door may ever run out of words).
2. **Exploring.** About 30 seconds of path to the scroll, more if he wants. Obstacles, small secrets, crates to smash (heart, shield, coins, sometimes a surprise). Free camera, nothing attacks.
3. **The scroll.** Scripture heard and read, with one picture that carries its key word. He can hear it again at any time.
4. **The fight or fights.** The arena closes, the villain has an entrance.
5. **The final blow** with the question on this scripture: one key word, three pictures or three spoken answers. Right: he strikes, the villain flees with a threat. Wrong: the scroll is heard again, the villain gets back a quarter of its strength, the fight goes on, and the question comes again in another order.
6. **Quiet.** He may walk around, look for what he missed, and goes on when he is ready.
7. **The door of words** (numbers by the owner, 31 Dec 2026): level 1 asks 7 words, each level one more, so level 19 asks 25; the last door, level 20, asks 27. He hears (and sees written) a word and chooses among pictures: three at first, four from level 6. No clock, no hints. The door has as many locks as words; each right answer opens one, which is seen and heard. Ask only words he has answered right before and that have a checked picture; no word twice; wrong pictures must be clearly different (`src/quest/clash.ts`, `distinctPictures` in `src/quest/paths/link.ts`). Levels 1 to 5 take the words he knows best, later levels mix in the shakier ones. **The numbers stand in one table, one for each level** (7, 8, 9 … 25, 27), so that the owner can change them in one line. Every answer goes to the engine.
   **The helmet gives extra tries at the door**, as many as its second chances today (`perks().revive`): wood, bronze, iron 1; steel, silver of the Word, holy silver 2; gold, celestial gold 3; no helmet 0. They are full again at each door. A wrong answer with a try left: the helmet flashes and rings, one of its lights goes out, the right picture and word are shown and spoken, and this word comes again later at the same door. To open the door every word must have been answered right in the end. Show the tries he has as lights on the helmet before the first word, so that he understands what a better helmet is worth.
8. **All right:** the door opens, and on to the next level. **Wrong without a try left: he has lost.** Evil laugh, the right picture and word, large and spoken, then he is whirled back to the map. **The next time the portal appears he begins again at level 1** (owner: "it will make it much more challenging that way"). Show him how far he came and his best level, so that he wants to beat it. The missed word comes back in the normal games.
9. **Closing the app is not losing.** Wherever he stops (closes the app, uses the button to leave, the phone dies), his place is kept: level, hearts, how much of the door is open, tries left. When he opens Palabra again the portal stands open on the map, and one touch brings him back to that level; he does not have to wait for 7 to 12 games. **No way around a loss:** a wrong answer is saved before the laugh begins, and the words of a door are drawn once and saved, so that closing the app neither undoes a mistake nor changes a hard word.

**Also decided:** hearts gone in a fight = he wakes at the last lamp of this level, the fight begins again; this is not the loss that sends him to level 1. After two defeats in the same fight make it quietly a little kinder. He may leave the world at any time with one button that is always in the same place; his place is kept (step 9). A phone call, a locked phone, or the phone throwing away the 3D picture (`webglcontextlost`; iPhones do this in the background): he comes back to the same place with the same hearts, behind one big "go on" button. **Nobody may ever have to start again because the phone rang.**

**Because everybody plays the first levels many times, they must not become dull.** This follows from the rule above and is as important as the twentieth boss. Each visit differs: other turns of the path, other crates and secrets, another order and mix of small enemies, two or three ways each boss can fight, a second and third scripture for each level (same source, same care), other words at the door. Whoever knows the level may run straight to the scroll. A villain he has beaten before remembers him. Levels 1 to 5 in the hands of somebody who knows them take about two to three minutes each.

## 5. The fight

- One thumb walks (a stick that appears where the thumb lands), the other fights: tap = strike, three taps = combination, hold = shield, swipe = dodge to that side, swipe up = jump, down = duck. He turns to the nearest enemy by himself. Camera behind him, never inside a wall, never needs a third finger; outside a fight the second thumb turns it. Keys and mouse are only a help for testing. The first fight teaches this with the hand pointing and the voice, one thing at a time.
- It must **feel** good before there is a second monster: the blow has weight (a short stop, sparks, a push back, sound, a small jolt), every strong attack is announced at least 0.7 seconds before (more in the first levels), every loss is understood.
- Everything an enemy does can be answered. Each kind has at least two attacks and one weakness of its own. Never two bosses that are the same with another colour.
- **Armor, wired to the real one** (`src/quest/armor.ts`: `tierOf()`, `perks()`, 6 pieces x 8 metals: wood, bronze, iron, steel, silver of the Word, holy silver, gold, celestial gold). Every piece shows its own metal, mixed sets included, 0 = he does not have it. Many players have little armor just after the Cross: white robe, and a pilgrim's staff instead of the sword. Breastplate = hearts, shield = blows held, helmet = extra tries at the door of words (not in the fight), shoes = quicker feet, sword = stronger blows, belt = a hint in the fight. Balance it so that wood wins level 1, and that better armor is felt but never replaces skill or Spanish.

## 6. The twenty levels: a proposal. Keep the rising line, improve everything else

Verses: Reina-Valera 1909, checked word for word on 31 Dec 2026 against github.com/danielmiranda/rv1909hispano (`text_original`). Use exactly these letters, or another verse from the same source.

| | Place | On the way | Villain at the end, and what is new | Scripture |
|---|---|---|---|---|
| 1 | Path in the mist | single bats | the great bat: learn to strike | Salmo 56:3 "En el día que temo, yo en ti confío." |
| 2 | Hollow of the snakes | snakes | giant serpent out of three holes: learn to dodge | Proverbios 3:5 "Fíate de Jehová de todo tu corazón" |
| 3 | Broken bridge | small demons that throw stones | orc with a club: learn the shield | Josué 1:9 "no temas ni desmayes, porque Jehová tu Dios será contigo" |
| 4 | Thorn forest | bats and snakes together | a young dragon that bites and pounces, no fire yet | Romanos 12:21 "No seas vencido de lo malo; mas vence con el bien el mal." |
| 5 | Valley of Humiliation | his scouts | **Apollyon, first meeting**: burning darts; he only tests you and leaves | Efesios 6:16 "el escudo de la fe, con que podáis apagar todos los dardos de fuego del maligno" |
| 6 | Swamp | mud demons | serpent with three heads: only the head that glows can be hurt | Efesios 6:17 "la espada del Espíritu; que es la palabra de Dios" |
| 7 | The dark cave | things that fear the light | the shadow: only visible in the light of the lamps you light | Salmo 119:105 "Lámpara es á mis pies tu palabra, y lumbrera á mi camino." |
| 8 | Orc camp | orcs in pairs | their captain behind a great shield: break his guard | Efesios 6:11 "Vestíos de toda la armadura de Dios" |
| 9 | Pass of ice | ice bats | ice dragon: the floor becomes slippery | Salmo 18:2 "Jehová, roca mía y castillo mío, y mi libertador" |
| 10 | Burnt valley | little demons, then big bats | the middle dragon spits balls of fire: send them back with the shield | Isaías 41:10 "No temas, que yo soy contigo" |
| 11 | Fair of masks | masked thieves | the master of masks makes three of himself, only one has a shadow | Juan 8:32 "Y conoceréis la verdad, y la verdad os libertará." |
| 12 | Doubting Castle | walking chains | **Giant Despair**: his club shakes the ground; sunlight makes him weak (so it is in the book) | Salmo 27:1 "Jehová es mi luz y mi salvación: ¿de quién temeré?" (in the source in capitals: JEHOVÁ) |
| 13 | Valley of the shadow | ghost knights | the empty armor: a duel of shield and answer | Salmo 23:4 "no temeré mal alguno; porque tú estarás conmigo" |
| 14 | The lava mines | fire snakes | the lava worm dives through the floor and comes up under you | Filipenses 4:13 "Todo lo puedo en Cristo que me fortalece." |
| 15 | Storm over the valley | all scouts | **Apollyon, second meeting**: he flies, and strikes the sword out of your hand; reach it again (so it is in the book) | Miqueas 7:8 "no te huelgues de mí: porque aunque caí, he de levantarme" |
| 16 | The cliffs | swarms | storm dragon in the air: lure its lightning onto the iron poles, then it falls | Salmo 46:1 "Dios es nuestro amparo y fortaleza" (in the source in capitals: DIOS) |
| 17 | Enchanted Ground | sleepy mist | the great spider: webs, a floor that moves, stay awake | 1 Tesalonicenses 5:6 "no durmamos como los demás; antes velemos y seamos sobrios" |
| 18 | The siege | every enemy so far, in waves | two dragons, fire and ice: make them hit each other | Romanos 8:31 "Si Dios por nosotros, ¿quién contra nosotros?" |
| 19 | Gate of the abyss | demon captains | the great red dragon, three stages | 1 Juan 4:4 "el que en vosotros está, es mayor que el que está en el mundo" |
| 20 | The last field | silence | **Apollyon, full strength**: four stages, needs everything learned; he flees for good, the sky opens | Santiago 4:7 "resistid al diablo, y de vosotros huirá" |

Apollyon looks as Bunyan describes him: scales like a fish, wings like a dragon, feet like a bear, a mouth like a lion, fire and smoke out of his belly.

**Rewards.** Coins only for the very first win of each level, never again for the same one, small (about 400 in all: the whole economy pays about 4,300, `docs/PALABRA-BIBLE.md`). After levels 5, 10, 15 and 20 one treasure that cannot be bought and is planned since 2026 but not built: Bunyan's scroll, the white stone (Apocalipsis 2:17), the ring (Lucas 15:22), the crown of life (Apocalipsis 2:10). They are seen in the armory page. After level 20 the portal keeps coming with mixed-up bosses and a best time.

## 7. Phones: research first, then decide, then prove

Do the research before you build (documentation of three.js, WebKit, Khronos, what good phone 3D games in the browser do), and write at most one page: what you chose, what you rejected, why. What is already known here:

- **three.js 0.160.1 is already in Palabra** (the roads use it). It can still draw with WebGL 1. Releases from r163 on cannot, and the old iPhone engine we test with has only WebGL 1. So do not raise the version.
- **What another worker does now for 3D games** (branch `codex-worlds-3d`, `src/quest/worlds/performance.ts` and `view.ts`; `git fetch origin codex-worlds-3d`, then read it with `git show FETCH_HEAD:<file>`): four settings that change by themselves. It draws sharp (100 %), measures 1.25 seconds, steps down to 82, 68 or 55 % sharpness when pictures come late, steps up again after 7.5 good seconds; the two lowest also have simpler scenery; phones with iOS 15 and older get lighter drawing from the start. It is not held at 30 pictures a second. A mission draws 8,000 to 104,000 triangles in 17 to 57 calls. `src/quest/speed.ts` does something similar for the flat games and remembers a slow phone for 30 days.
- **Find out what is better**, for example: measure during the portal and remember the result for this phone; first lower the sharpness, then the effects, then the scenery; hold slow phones at an even 30, because an even 30 feels better than a jumping 45; think of phones that become warm and slow after ten minutes; free the memory of the last level before loading the next.
- **Starting budget, my estimate, not measured; replace it with what you measure:** light setting (iPhone 7, cheap Android): 60,000 triangles, 60 draw calls, no real shadows, at most 150 MB of graphics memory, an even 30. Middle: 120,000 and 100. High: 250,000 and 150 with soft shadows, up to 60.
- **Your machine has no real graphics chip. It cannot tell you how fast a phone is.** So build in `?fps=1`: pictures per second, slowest 5 %, setting, triangles, calls, memory of pictures, on the glass, easy to photograph. The owner has an iPhone 7 and a new large iPhone.

**The one-time download** (the owner's wish):
- After the Cross something mysterious appears on the map once: a sealed gate with the button "Descargar", the size in MB, and a bar that shows real progress. Model: `scripts/pwa/update.js`. "Ahora no" is always possible, everything else goes on as before, and it can be found again in the settings. It goes on where it stopped when the line breaks, checks each piece with its fingerprint, and never blocks a game.
- Aim for 40 to 80 MB in all, never above 120. Cloudflare allows 25 MiB for one file and 20,000 files; Palabra already has about 14,900 and its check `web-address` turns red at 19,000. So: **packs of at most 5 MB, at most 60 files**, with the fingerprint in the name, in a folder of their own (`public/secret/`).
- The service worker (`scripts/pwa/sw.js`) keeps only certain folders and throws away only shelves whose names begin with `shell-`, `used-` or `ahead`. A shelf of your own (for example `secret-1`) survives every update: read from it yourself, and fetch only packs that changed. It must work in airplane mode.
- An iPhone deletes what a website stored after seven days without a visit unless Palabra is on the home screen. Then the gate simply asks again; levels and treasures belong to the player's save (`store.ts`, `keep.ts`, `heal.ts`: a new field needs its rule in `heal.ts`), separately for each of the up to six players on a phone.
- The program part is a file of its own, loaded only when needed (as `Start.tsx` does with the roads).

## 8. How to make it look expensive

- Our boy and girl, recognizable at once: pictures in `src-art/hero-ref.jpg`, `src-art/hero-girl`, `src-art/hero-stand`, armor in `src-art/pieces-*.png` and `src-art/hero-armor`; five skin colours (`S().skin`). One skeleton for both, 8 metals as materials and shapes, all 48 pieces.
- Blender runs without a screen as a Python package (`bpy` on PyPI): model, sculpt, bake light and fine detail into textures, rig, animate, export compressed. Free packs are allowed only with a public-domain (CC0) licence, source and licence noted in `docs/SECRET-WORLD.md`, and reworked until everything looks like **one** world.
- Baked light, fog, a strong sky and a clear silhouette make a phone game look expensive, not many triangles. Each level has its own colours, landmark, weather and one moment nobody forgets.
- Every monster is looked at from all sides, moving, in the light and in the dark setting, before it goes in. A monster that looks like a toy of boxes is not finished.
- Sound: `src/quest/sound.ts` (144 recordings, evil laughs `ogrelaugh` and `giantlaugh` included), music by place (`music.ts`). The voice is always on top. The villains may use our narrator's recordings played deeper, as long as every word stays clear.
- **New lines** (few and short: names, threats, questions, verses): text into `src/quest/spoken.ts` / the data files, then record them yourself for free on GitHub: `docs/VOICE.md`, "Recording without a special computer" (`.github/workflows/voice.yml`). `python3 scripts/voice-check.py --strict` must pass.

## 9. Where you work

- Begin from the released game: `git fetch origin master`, then `git checkout -b codex-secret-world FETCH_HEAD`. This file, always the newest: `git fetch origin palabra-final-review`, then `git show FETCH_HEAD:docs/SECRET-WORLD-JOB.md`. Push only to this branch, after every finished step. **Never push to `master`** (families play it), no pull request, never force.
- Your code lives in `src/quest/secret/`, your data in `public/secret/`, your art sources in `src-art/secret/`. Shared files get only the few lines that hook it in (`QuestApp.tsx`: `settle` is where every game and road ends, the map is the screen "hub"; `Start.tsx`; `store.ts`; `heal.ts`). Another worker is changing `QuestApp.tsx`, `Start.tsx`, `store.ts`, `engine.ts`, `speed.ts` and `vite.quest.config.ts` on `codex-worlds-3d` at the same time: keep your lines there few and together, list them in your report, and use bug numbers from B300 on.
- While it runs, `document.body.dataset.screen` must be `"play"`, otherwise the update page may jump in.
- Cloudflare makes a preview of the other worker's branch (`codex-worlds-3d.palabra-f4g.pages.dev`), so yours will probably be at `codex-secret-world.palabra-f4g.pages.dev`; look before you promise it to the owner. A preview has its own save, separate from the family's game.
- Doors for testing: `?secreto=1&level=1..20&gear=0..8&hero=boy|girl&fps=1`. The surprise itself must never appear in the other automatic tests unless a test asks for it.
- Read `CLAUDE.md` and `docs/PALABRA-BIBLE.md` first. No model names, no personal data in the repository.

## 10. In which order

1. **Research and one page of decisions.** Think of three different ways for look, controls and phones; take the best.
2. **Level 1, completely finished**: portal, download, boy and girl in every metal, exploring, scroll, great bat, final blow, door of words, laugh and being thrown out, save, sound, both ways of holding the phone. Push it. Write to the owner in simple words how he opens it on his iPhone 7 and what he should photograph. Do not wait for the answer: go on.
3. **Levels 2 to 5**, with the first Apollyon. Play them in a row. Repair what is dull.
4. **Levels 6 to 20.** Finish each one before the next. Three bosses that are great are worth more than ten that are nearly the same.
5. **The whole journey** again as three different players: a child of 7 who has just passed the Cross with wooden armor, a 12-year-old who loves games, an adult who hears badly.

## 11. When it is finished

Not when the tests are green. Look at films and pictures from the real program and answer as the owner would, he is strict:

- Would a 12-year-old show it to a friend? Does each of the 20 encounters have something the others do not?
- Does the player know at every moment what to do, without reading?
- Is the hero recognizably ours, sword in the hand, helmet the way the head looks, every metal different, boy and girl?
- Is everything visible and reachable at 375x548, 667x331, 430x932 and 320x454, nothing under the clock or the edge?
- Is the Spanish what decides? A robot that ignores the voice and guesses must lose; one that listens and answers must win all 20 levels, with armor 0 at level 1 and with the usual armor later.

Permanent tests in `quality/checks.mjs` (rules in `quality/README.md`): portal count 7 to 12 and saved; nothing before the Cross; no download, no portal; a broken download goes on; airplane mode; the number of words at each of the 20 doors (7 to 25, then 27); the tries of the helmet for every metal, full again at each door; a wrong word without a try throws out and the next portal begins at level 1; closing the app at any place (fight, door, during the laugh) comes back to the same place and undoes no mistake; two visits to level 1 differ; words only from the engine, each answer reported; every armor piece and metal on both heroes; coming back after a call and after the 3D picture was lost; ten levels in a row without growing memory; no error in the old iPhone engine; the rest of Palabra not slower or bigger. Then `node quality/run.mjs full`, or `[full]` in the commit message for the run on GitHub.

Write `docs/SECRET-WORLD.md`: how it works, what was decided, sources and licences, what is not proven. At the end tell the owner in simple words what is finished, what is not good yet, and how to try it. Say plainly what only a real phone can show.
