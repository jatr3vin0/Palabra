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
