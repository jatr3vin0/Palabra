# Painted action clips

Run from the repository root with the usual learning check dependencies.

- `node scripts/inspect/independent-b/run.cjs ../learning/actions --report /tmp/actions` writes searchable TSV files. Look up the source, spelling, picture and **scene**. The same spelling can mean different things. For instance, turning down the volume has no ladder.
- `node scripts/inspect/learning/action-clips.cjs --out /tmp/actions --only responder` writes one transparent, silent WebP loop per child and its timing and picture keys. Omit `--only responder` for the whole library. Export requires Sharp and Chromium. Keep this directory outside the site.
- In the game, pass the resolved picture to Pic, drawPic or paintObject. They use the shared player, clock and motion preference. Use pieces(line) for the full phrase and ladder for beginner help. Never look up a scene just by the typed Spanish. The export is for reuse and review. The game continues to load small shared sheets.

## Checks

Learning evidence records every card, command, road and game order, the distinct spoken corpus split into parts, the early spoken lead, and candidate train sentences and their cargo. The source lists overlap. A candidate is not necessarily scheduled. A clip on a part illustrates that part only. Text and stills remain valid decisions. Review the unpictured forms and the candidate queue before adding artwork.

The versioned coverage file records source counts, clip counts and a digest of each ordered list, including untranslated and still entries. A changed list fails even if the total stays constant. Compare the prior and proposed TSVs on the same revision of the export script. Investigate every added, removed or changed route. Only then copy the reviewed coverage.json to scripts/inspect/learning/action-coverage.json. The normal inventory writer never updates this file.

Learning scenes checks small-card visibility, motion, duplicate loops, reduced motion, picture rendering and game cargo for both players. On export, embedded timing includes held poses. A two-frame animation may take 2.4 seconds. Use the recorded delays. The 30 Hz samples are not independent drawings.

## Recognition

Use a shuffled, numbered copy of the clips with the key hidden. Write down what happened before showing the word. Require a correct first description and an unambiguous direction for each child. Mark uncertain or missing answers for review. If a word only makes sense in context, keep the still or text until there is a clear painting. See quality/HUMAN.md.

## Acceptance rules for each new scene

1. Cover the word and mute the audio. Would a four-year-old say exactly this word on the first try? If another action is more obvious, redo the scene. Until it is clear, keep the still and list it for review. Record actual first guesses separately from browser tests.
2. Show the starting state, the action and the visible result. Keep the important object in view. Give the child enough time to see what changed. A wheel is missing, the pilgrim fits it, then the cart rolls. During rowing the paddle enters water and raises a splash.
3. Never borrow a pose that teaches a different word. A kneeling pilgrim with hands folded suggests prayer. Show the seed breaking the soil for *brotar*, a child growing taller against a fixed ruler for *crecer*, and a bud opening for *florecer*.
4. Read the card meaning and the complete phrase before choosing art. One spelling may have several senses. *Fuga* here means a leak. Show the water getting out of the barrel. Reserve running away for *huye*. Growth of a plant, a child and a person's confidence need different decisions.
5. Use real proportions and contact. Keep the same child, scale, skin tone and supporting foot position from frame to frame unless the movement itself changes them. The bandage wraps the injured paw. Food touches the mouth, the phone touches the ear and the hands hold the tool. Check both players on light and dark backgrounds at the smallest card size.

Keep the transparent sheets on their original cell grid. Preserve the ruler, table and waterline between frames. Key the magenta before packing and check translucent edges. A complete painting needs no added costume or accessories. Let the shared picture renderer load the same asset for lessons, play, roads and review. Register visually confusable actions and relevant stills in actionWords.ts and test them in both answer orders.
