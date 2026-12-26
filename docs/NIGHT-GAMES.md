# Night review

| Game | R1 | R2 | R3 | R4 | Last commit subject |
| --- | --- | --- | --- | --- | --- |
| conecta | ✓ | | | | conecta: own sounds, clean field |
| parejas | ✓ | | | | parejas: own sounds, clean field |
| bandejas | ✓ | | | | bandejas: own sounds, clean field |
| aviones | ✓ | | | | aviones: own sounds, clean field |
| piedras | ✓ | | | | piedras: own sounds, clean field |
| simon | ✓ | | | | simon: own sounds, clean field |
| frases | | | | | |
| ahorcado | | | | | |
| laberinto | | | | | |
| empuja | | | | | |
| escalada | | | | | |
| columnas | | | | | |
| pildoras | | | | | |
| carriles | | | | | |
| burbujas | | | | | |
| adivina | | | | | |
| buscaminas | | | | | |
| calle | | | | | |
| deletrea | | | | | |
| piramide | | | | | |
| pompas | | | | | |
| vuelo | | | | | |
| bombas | | | | | |
| defensor | | | | | |
| justa | | | | | |
| ladrillos | | | | | |
| zona | | | | | |
| aventura | | | | | |
| barriles | | | | | |
| invasores | | | | | |
| neon | | | | | |
| bloques | | | | | |
| campanas | | | | | |
| gemas | | | | | |
| escuadron | | | | | |
| comecocos | | | | | |
| tunel | | | | | |
| selva | | | | | |
| flipper | | | | | |
| comando | | | | | |
| meteoros | | | | | |
| rayo | | | | | |
| serpiente | | | | | |
| honda | | | | | |
| arcoiris | | | | | |
| carrera | | | | | |
| misiles | | | | | |
| modulo | | | | | |
| ciempies | | | | | |
| capsulas | | | | | |
| nieve | | | | | |
| tuberias | | | | | |
| excava | | | | | |
| hamburguesa | | | | | |
| crucigrama | | | | | |

## For Claude

- src/quest/sound.ts:29,47–51 and engine.ts:354. Launch Simón in a fresh page, tap a drum and inspect __quest.sounds. The first strike can be missing while later strikes register. The kit preload runs before sounds.bin arrives and open returns null. Queue the requested names until the fetch completes and decode them then. This affects cold starts across games. No shared mixer changes here.

- The project type check reports errors outside src, including qa-tmp/dialogue-miss-audit.ts:6 (top-level await in a script). Run node_modules/.bin/tsc --noEmit -p . and check the project includes and script module settings separately.

## Pictures wanted

## Round one

Checks use the local static build and Chromium. Each R1 tick requires visual ten-level review, a clean src type filter, the default contract and the six portrait and landscape inspections at levels 1, 5 and 10. Sound evidence comes from the event log, not listening. Commit subjects identify the containing commit without a self-referencing hash.

- **conecta** Five streets grow across the phone so even the last board fits a thumb after rotation. Switches, rising electrical pulses, rewinds and a district surge replace duplicate answer notes. Direct decoy taps now register. Both ten-level views reviewed, no FAST. 31 contract cases, six clean inspections.
- **parejas** Cards ripple closed and sonar flips them back gradually to prevent full-frame cuts. Rings pass behind the deck. Card slides, shuffles, glass, clock, coin and wave cues replace repeated generic ticks and double rewards. 28 contract cases, six clean inspections.
- **bandejas** Shared freshness bars stop leaking the order. Enlarged stock stays above moving carts. Plate lifts, gears, coins, clock and chains follow service. The solver now performs pickup and delivery because ten ignored returned coordinates. 28 contract cases, six clean inspections.
- **aviones** Level 10 logged FAST pops. Grouped simultaneous blasts, quieted volleys blocked by parachutes and separated jet, flak, sweep, rescue and touchdown cues. Larger drops stop above the thumb zone. No FAST on rerun. 28 contract cases, six clean inspections.
- **piedras** Brought distant thorns out from under the HUD and put the aim ring behind enlarged answers. Wood, stone, water, coins and shield breaks distinguish actions. Removed double victory and repeated boost sounds. 28 contract cases, six clean inspections.
- **simon** Replaced crossing paths with a rotating quartet and removed the first-answer giveaway. Faces remain above effects throughout the call. Four drums and ogre responses replace generic notes. WebKit taps passed 1–10. Manually chose the fountain for lámpara, lost one heart, replayed cuerpo and recovered with the body picture. Cold-start audio issue above. 28 contract cases, six clean inspections.
