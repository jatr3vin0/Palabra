# Armor plug-in for El Camino

Pass the saved story flag and the player's current totals when creating a run. The host owns equipment, unlocks and progression. A level number, costume or helmet drawing never grants perks. Standalone games default to three hearts and one free hint. A saved Cross completion also works on replays. Exams disable hints, bonus lives, coin multipliers, protection, enemy slowdown and map items.

## Host with calculated totals

```js
const options = {
  crossStoryComplete: true,
  exam: false,
  help: { lives: 6, shield: 2, revive: 1, hints: 4, enemySlow: 0.75, coinBonus: 1.5 }
};
```

For the self-contained HTML, set window.PALABRA_ARMOR to the options object before the module loads, or call window.CaminoArmor.configure(options) in the game window before starting a run. Call window.CaminoArmor.state() to read remaining hearts and charges. A paused run keeps its original perks. Reapply the current host profile on each new page load. There is no connection to a remote account in the demo.

For TypeScript, pass options as the fourth argument to platform or run. The companion armor.mjs works in the browser without TypeScript. Import roadBonuses to inspect final stats. The corresponding source and types live in armor.ts.

## Host with individual pieces

```js
const options = {
  crossStoryComplete: true,
  pieces: {
    beltHints: 2,
    shoeSpeedFactor: 0.85,
    breastplateHearts: 1,
    shieldSaves: 3,
    helmetRescues: 2,
    swordTier: 4,
    swordCoinFactor: 1.25
  }
};
```

Omit unequipped pieces. Values here are examples. Use the Armory's actual factors and charges. Each supplied help field overrides its corresponding piece calculation to avoid double counting. The sword adds one hint at tiers 4–6 or two at tiers 7–8 when the host omits help.hints.

| Equipment | Effect | Limit |
|---|---|---|
| Belt | Pista or H traces the next action for three seconds. Pressing the word repeats the audio for free. | Five extra hints, eight total with the sword |
| Shoes | Slow chasing and walking enemies. Platforms and the player retain their speed. | 70% of normal enemy speed |
| Breastplate | Adds hearts at the start of the game. | Seven starting hearts |
| Shield | Protects a heart on a penalized error. A missed answer still counts as missed. | Five charges |
| Helmet | Returns a falling player to safe footing with the current objective intact. The shield stays available. | Three rescues |
| Sword | Multiplies unspent coins at settlement. Collectible stars use the raw number picked up. | Double payout |

A perk only activates where its mechanic exists. Equipment carried into a quiet room keeps its remaining charges. A restart creates fresh counters. Run node build.mjs, node tests/armor.mjs and node tests/equipped.mjs from the camino directory to check limits, mistakes, recovery, payout and route completion.
