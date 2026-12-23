Everything below comes from the code (`src/quest/armor.ts`, `herostage.ts`, `draw.ts`, `engine.ts`, `QuestApp.tsx`) and `docs/HERO-ART.md`.

## The basic idea
- **Six pieces.** They come from Ephesians 6: Belt of Truth, Shoes of Peace, Breastplate of Righteousness, Shield of Faith, Helmet of Salvation and Sword of the Spirit.
- **Eight tiers each.** Wood, bronze, iron, steel, silver of the Word, holy silver, gold, celestial gold.
- **Play help only.** Armor never changes the learning score, and the exams ignore it completely. In the engine, `def.exam` turns every perk off: no hints, no forgiven mistakes, no second chances, no slowdown, no coin bonus.
- **Locked until the Cross.** Before the player reaches the Cross story, they're in rags and can't upgrade anything.
- **No change from the 5,000-word plan.** The same armor will apply across all 41 stations.

## What each piece does
The game starts every player with 3 lives and 1 hint.

| Piece | Perk by tier (1→8) | Goal to unlock each tier |
|---|---|---|
| **Belt of Truth** 🎗️ | +1, +1, +2, +2, +3, +3, +4, +5 hints per game | Words learned: 5, 12, 25, 45, 75, 120, 180, 260 |
| **Shoes of Peace** 👟 | Games run 5%, 8%, 11%, 14%, 18%, 22%, 26%, 30% slower | Things touched in villages: 6, 14, 25, 40, 60, 85, 115, 150 |
| **Breastplate** 🛡️ | +1, +1, +1, +2, +2, +3, +3, +4 lives | Games with 3 stars: 1, 2, 4, 6, 9, 13, 17, 22 |
| **Shield of Faith** 🔰 | Forgives 1, 1, 2, 2, 3, 3, 4, 5 mistakes per game | Missions with 3 stars: 1, 3, 5, 8, 12, 17, 23, 30 |
| **Helmet** ⛑️ | 1, 1, 1, 2, 2, 2, 3, 3 second chances when you fall | Games played: 3, 8, 15, 25, 40, 60, 85, 120 |
| **Sword** ⚔️ | Coins ×1.1, 1.2, 1.3, 1.4, 1.5, 1.65, 1.8, 2, plus +1 hint at tiers 4 to 6 and +2 at tiers 7 to 8 | Stars earned: 3, 9, 18, 30, 48, 72, 100, 140 |

A fully maxed set gives 7 lives, 8 hints, games 30% slower, 5 forgiven mistakes, 3 second chances and double coins.

## How a piece is upgraded
- **Two requirements.** You need the goal in that piece's row above and enough coins. The Armory shows a progress bar for the goal.
- **Cost.** The base costs by tier are 20, 45, 90, 160, 260, 400, 600 and 900 coins. Each piece multiplies that by its own factor: belt ×1, shoes ×1.1, breastplate ×1.4, shield ×1.5, helmet ×1.6, sword ×2. For example, the sword's top tier costs 1,800 coins and the belt's costs 900.
- **Treasure chests.** A perfect game (3 stars) gives a chest. It's guaranteed the first time you get 3 stars in each game, and about a 10% chance on later perfect games. A chest upgrades one random piece for free, ignoring the coin and goal requirements. If nothing can be upgraded, you get +15 coins instead.
- **Weekly chest.** Every 7th day of your streak gives a chest. In the code it only adds to a chest counter, and I didn't see it hand out a piece. I'd check that before promising it to players.
- **"Armor complete" banner.** When all six pieces have a tier, the Armory shows a banner with your lowest tier. It's only a display right now and gives no extra perk.

## Boy and girl
- **Choosing.** The player picks "Soy un niño" or "Soy una niña" at the start. It's stored as `gender`.
- **Same gameplay.** Gear and perks don't depend on gender. Both use the same pieces, costs and goals.
- **Vector character.** The drawn character changes hair style and colour for each, and also has skin tone choices.
- **Painted art.** The painted hero art is boy only. There's no `public/hero/girl/` folder yet, so girls currently get the drawn vector hero, not the painted art. The code already looks for `girl/stage-N.webp` and `girl/body-N.webp`, so adding those files switches it on with no code change.

## Are the pieces interchangeable?
- **In gameplay: yes.** Each piece has its own tier, so a player can have a gold sword and a wooden helmet. Perks are added up per piece.
- **In the picture: not yet.**
  - The painted hero is one of 10 full-body images, chosen by the average tier of all six pieces. Stage 1 is rags, stage 2 is the white robe, and stages 3 to 10 follow the average tier.
  - A mixed set doesn't show as mixed. It shows as one full set at the average tier.
  - The drawn vector hero does show each piece at its own tier, which is why girls currently see the mixed version.
- **What's missing.** The icons for each piece (`public/hero/items/<piece>-<tier>.webp`) are done for all 48. Real mix-and-match on the painted hero needs layered art: a base body plus one image per piece. The Gemini prompts for that are in `docs/LAYERED-ART-PROMPTS.md`. I still need your images for it, starting with a test pair (base boy plus a helmet grid).

## What's not done
- Girl painted art.
- Layered pieces on the painted hero.
- The road game: the developer's game isn't wired to the armor yet. I'll do that adapter when it comes back, mapping lives, hints and second chances in.
- Armor perks have been tested in the headless browser, but not by a person on a phone.

The hook warning is a false alarm again. Both remote branches are at `716b171a`, the same as my local HEAD, and nothing is uncommitted.