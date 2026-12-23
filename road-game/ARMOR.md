# El Camino • Armor across 40 stretches

Design for the road adapter, based on the supplied Palabra armor notes. The current standalone game has no connection to the Armory.

## Progression

- Stretches 0–12 approach La Cruz. Keep the pilgrim in rags with three lives and one hint until the host confirms the Cross story. Reaching the destination alone does not unlock gear.
- Stretches 13–39 use the host’s current equipment after that story. Begin in the white robe if unequipped. Keep upgrades across lesson stops. On replays use the saved story flag. The Armory owns all goals, prices, chest rolls and purchases. Weekly chest redemption still needs confirmation.
- Both pilgrims have the same physics and perks. The host provides final totals once per game. Keep remaining charges across rooms and checkpoints. Exams disable all assistance. Never convert a missed word into a correct answer.

## Six road effects

| Piece | Proposed action | Maximum |
|---|---|---|
| Belt of Truth | Tap the hint icon to replay a clue and briefly trace the action, such as the route from spring to fire. Ordinary word replay stays free. | 5 extra hints |
| Shoes of Peace | Slow a pursuing snake, lion or patrolling enemy. Keep the pilgrim, jump arc, lifts and moving platforms at normal speed. | Enemy speed ×0.70 |
| Breastplate of Righteousness | Add hearts to the starting three. Show the remaining count in the HUD. | 7 total hearts |
| Shield of Faith | Flash the shield on a penalized mistake such as the moon door for sol. Spend one charge instead of one heart. Report the miss. Free retries cost no charges. | 5 saves |
| Helmet of Salvation | On a fall, return to the last safe footing without losing a heart. At the river, use the last dry bank. Never also spend a shield charge. | 3 rescues |
| Sword of the Spirit | Multiply earned coins once at settlement. Use raw pickup counts for stars. Add one hint at tiers 4–6 and two at tiers 7–8. | Double coins and 2 extra hints |

At maximum, one base hint plus five belt hints and two sword hints gives eight. Treat help.lives and help.hints as totals and help.revive as a counter. Confirm those conventions with the host adapter. A painted stage never determines the perk values.

## Artwork review

Use the existing average-tier painted stage where available and a vector fallback elsewhere. First test a base body aligned with the eight helmets. Check hair, face opening, neck, scale and the foot anchor. Then test a mixed set, such as a wooden helmet with gold equipment. Assess side and rear views separately. The host can combine layers into one transparent sprite before handing it to the road. Keep collisions independent of the visible outfit. Review both pilgrims before requesting any new pose sheets.

## Standalone playtest

Run `npm run build` and open `Palabra-Aventura.html`. The 40 stretches are playable without armor. The standalone build uses the route number for the costume change. Routes 0–12 retain the basic rags illustration. Routes 13–39 and the samples use the animated white robe and start bareheaded on a fresh load. The eight helmets in the start and pause menus are cosmetic. The optional road effects above remain design proposals. Use `node helmet-demo.mjs` after the main build for the two isolated fit trials. The packaged WebP sheets are sufficient for both builds.
