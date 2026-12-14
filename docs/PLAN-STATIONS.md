# The route: 41 stations, 40 stretches, 5,000 words

Source of truth: `src/quest/data/stations.json` (route order, names, landscape, game kit, word range). Everything below is generated from / consistent with it.
Owner's list: 11 classic places + 30 new stops (Pilgrim's Progress parts I and II) on **one required route**; every stretch ≥ 2 min (80+ min of road).

## Words per station
5,000 words ÷ 41 stations ≈ **122 per station**, in teaching order (everyday + picturable first, frequency ladder): stations 1–6 ≈ A1, 7–12 ≈ A2, 13–24 ≈ B1, 25–41 ≈ B2.
A word is *introduced* at its station but is **never left behind**: the learning engine (`srs.ts`) keeps every learned word coming back in every later station, in every game,
and in sentences. The map lets a player return to any reached station and keep playing its levels with the whole learned pool.
A second pass (theme fit) will swap words between neighbouring stations so a place teaches fitting vocabulary (the Dusty Parlour → house/cleaning words, the River → water/nature, Gaius's Inn → food/hospitality…).

## Route
| # | Station | Kind | Band | Words | Game kit | Twist |
|---|---|---|---|---|---|---|
| 1 | La Ciudad de la Destrucción | existing | A1 | 1–122 | match | start: the burden bundle on the hero's back |
| 2 | El Campo del Evangelista | new | A1 | 123–244 | balloons | follow the light |
| 3 | El Pantano del Desánimo | existing | A1 | 245–366 | stepping | stones in order |
| 4 | La Aldea de la Moralidad | new | A1 | 367–488 | village | explore the village; find the words |
| 5 | El Monte Sinaí | new | A1 | 489–610 | climb | dodge falling rocks while climbing |
| 6 | La Puerta Estrecha | existing | A1 | 611–732 | lanes | cross, then pass the gate |
| 7 | La Casa del Intérprete | existing | A2 | 733–854 | memory-seq | remember what you see |
| 8 | La Sala del Polvo | new | A2 | 855–976 | sweep | swipe to sweep dust and reveal words |
| 9 | El Cuarto de Pasión y Paciencia | new | A2 | 977–1098 | choice | patience: choose now or wait for more |
| 10 | El Fuego tras el Muro | new | A2 | 1099–1220 | maze | find the hidden passage |
| 11 | El Baño del Jardín | new (Part II) | A2 | 1221–1341 | match3 | wash the tiles: match three |
| 12 | El Cuarto del Hombre del Rastrillo | new (Part II) | A2 | 1342–1463 | catch | rake in only the right words |
| 13 | El Camino del Muro de la Salvación | new | A2 | 1464–1585 | platformer | a long run toward the Cross |
| 14 | La Cruz | existing | B1 | 1586–1707 | story | the burden falls (story beat) |
| 15 | La Hondonada de los Tres Durmientes | new | B1 | 1708–1829 | stealth | wake the right one; do not wake the others |
| 16 | La Colina Dificultad | existing | B1 | 1830–1951 | climb | climb the hill |
| 17 | El Cenador de la Colina | new | B1 | 1952–2073 | rest-review | rest and review: a gentle revision stop |
| 18 | El Paso del Gigante Maul | new (Part II) | B1 | 2074–2195 | boss | a boss with many phases |
| 19 | El Paso de los Leones Encadenados | new | B1 | 2196–2317 | stealth | timing: cross when the chain is slack |
| 20 | El Palacio Hermoso | existing | B1 | 2318–2439 | match | welcome: pictures and words |
| 21 | El Valle de la Humillación | existing | B1 | 2440–2561 | boss | Apollyon |
| 22 | El Valle de Sombra de Muerte | new | B1 | 2562–2683 | fog | listen and choose the safe path |
| 23 | La Cueva a la Salida del Valle | new | B1 | 2684–2805 | maze | find the way out |
| 24 | La Posada de Gayo | new (Part II) | B1 | 2806–2927 | feast | set the table: match foods and words |
| 25 | La Feria de la Vanidad | existing | B1 | 2928–3049 | market | buy and sell: sentences at the stalls |
| 26 | El Tribunal de la Feria | new | B2 | 3050–3171 | court | build the sentence: evidence in order |
| 27 | La Casa de Mnasón | new (Part II) | B2 | 3172–3293 | village | explore the house and courtyard |
| 28 | La Mina de Plata de Demas | new | B2 | 3294–3415 | mine | dig for the right words; leave the fool's silver |
| 29 | El Pilar de Sal | new | B2 | 3416–3537 | memory | do not look back: remember the sequence |
| 30 | El Río de Dios | new | B2 | 3538–3659 | stepping | rest and refresh: gentle revision stop |
| 31 | El Prado del Atajo | new | B2 | 3660–3780 | runner | outrun the rising water |
| 32 | El Castillo de la Desesperación | new | B2 | 3781–3902 | escape | dungeon escape: the key opens each door |
| 33 | Los Montes Deleitables | existing | B2 | 3903–4024 | telescope | look through the glass: find the word |
| 34 | El Precipicio del Error | new | B2 | 4025–4146 | climb | do not fall: careful ledges |
| 35 | Las Tumbas del Monte Cautela | new | B2 | 4147–4268 | fog | feel your way through the fog |
| 36 | La Encrucijada del Adulador | new | B2 | 4269–4390 | choice | choose the true road |
| 37 | La Tierra Encantada | new | B2 | 4391–4512 | runner | stay awake: keep moving |
| 38 | El Cenador del Perezoso | new (Part II) | B2 | 4513–4634 | stealth | resist: do not rest |
| 39 | Los Jardines de Beulah | new | B2 | 4635–4756 | rest-review | rest and review: the long revision stop |
| 40 | El Río de la Muerte | new | B2 | 4757–4878 | stepping | the final crossing |
| 41 | La Ciudad Celestial | existing | B2 | 4879–5000 | finale | graduation |

## Game kits (each has many levels; any kit can teach the whole pool, so a player who loves one can stay in it)
Rules for every kit: levels 1…n of rising difficulty; words come only from `plan()`; picture-first for new words; everything spoken; adult-friendly look (no balloons-for-toddlers); stars per level; an "endless" level for fans.
| Kit | Status | Notes |
|---|---|---|
| balloons (globos) | exists | childish: only at the first station; later levels become a faster "arcade" version |
| stepping (piedras) | exists | rivers / swamp; add levels |
| match (parejas, conecta) | exists | pictures ↔ words ↔ sound; add levels + timed variants |
| lanes (carriles, calle) | exists | |
| climb (escalada) | exists | mountains, hills, cliffs; add levels |
| maze (laberinto) | exists | |
| memory-seq (simon), memory | exists | |
| catch (cesta) | exists | muckrake: catch only the right words |
| platformer (aventura) | exists + new road game | Mario-style campaign; the road game is built by an external developer (docs/ROAD-GAME-BRIEF.md) |
| village | exists (9 villages) | Moralidad, Mnasón: explore and touch things |
| boss | new (framework) | multi-phase fights; questions power the attacks; Apolión, Maul, Despair |
| runner | new | outrun rising water / stay awake |
| sweep | new | swipe to sweep dust off words |
| choice | new | patience / the true road |
| match3 | new | wash tiles: match three words ↔ pictures |
| stealth | new | timing: lions, sleepers, the sluggard's arbour |
| fog | new | listen and choose the safe path |
| court | new | build the sentence (word order as evidence) |
| mine | new | dig for words, leave the fool's silver |
| feast | new | set the table: foods, hospitality |
| market | new | buy and sell: sentences at the stalls |
| escape | new | dungeon with doors opened by the key |
| telescope | new | find the word in the distance |
| rest-review | new | gentle revision stop (Arbour, Beulah, River of God): only review, no new words |
| story / finale | exists/new | the Cross (burden falls), the Celestial City (graduation) |

## Build order
1. **Foundation (next):** connect `srs.ts` to the store/games; `stations.json` → station pools; the world map (41 nodes, reached ones revisitable); each station opens a menu of kits with levels; stretches gate progress.
2. **Kits in order of first appearance** (sweep first), each with ≥ 10 levels; adult-friendly polish of the existing kits; open-source research for the larger campaigns.
3. **Content:** the curated 5,000 (docs/PLAN-5000.md) + sentences + voice on a GPU.
4. **Ending:** exams per band, graduation at the Celestial City, after-the-end review mode.
