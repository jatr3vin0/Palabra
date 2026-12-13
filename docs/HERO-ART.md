# The hero's art (10 stages)

The game shows the hero in **10 stages**: 1 rags → 2 white robe → 3–10 = armor tiers 1–8 (the average tier of the six pieces).
Painted art is read from `public/hero/`; if a file is missing the game draws the vector hero instead, so you can replace the art stage by stage.

| Stage | Name (ES · EN) | Armor tier |
|---|---|---|
| 1 | Harapos y descalzo · Rags & barefoot | – (before the Cross) |
| 2 | Túnica blanca de la fe · White robe of faith | – (after the Cross) |
| 3 | Nivel de madera · Wooden tier | 1 Madera |
| 4 | Defensor de bronce · Bronze defender | 2 Bronce |
| 5 | Vanguardia de hierro · Iron vanguard | 3 Hierro |
| 6 | Caballero de acero · Steel knight | 4 Acero |
| 7 | Caballero de la Palabra · Knight of the Word | 5 Plata de la Palabra (silver + royal blue, gold cross) |
| 8 | Campeón santo · Holy champion | 6 Plata santa (white + silver + gold trim, winged helm) |
| 9 | Armadura de oro de Dios · Golden Armor of God | 7 Oro |
| 10 | Armadura celestial divina · Divine celestial armor | 8 Oro celestial (radiant, wings, halo) |

## Files
| File | Used for |
|---|---|
| `public/hero/stage-N.webp` | painted portrait with its scene: armory, upgrade screen, avatar button |
| `public/hero/body-N.webp` | the character alone, transparent background: walking around the road, villages and the platformer |
| `public/hero/girl/stage-N.webp`, `girl/body-N.webp` | same set for the girl hero (until it exists, girls get the vector hero) |

Everything is cut from the contact sheet you made: `python3 scripts/process-hero-art.py src-art/hero-stages-sheet1.png`
(needs `pip install rembg`; it removes the backgrounds). For art generated one stage at a time: save it as `public/hero/stage-N.webp`, then
`python3 scripts/process-hero-art.py --cutout public/hero/stage-N.webp` writes the matching `body-N.webp`.

## Armor piece icons
`public/hero/items/<piece>-<tier>.webp` (piece = `helmet`, `sword`, `shield`, `breastplate`, `belt`, `shoes`; tier 1–8, transparent) show on the armory cards
(current piece and the next upgrade) and on the upgrade screen. They are cut from the six contact sheets in `src-art/pieces-*.png`
(left→right, top→bottom = tier 1…8; the swords sheet is one row) with `python3 scripts/process-piece-art.py`.
Stage 10 is shown with a golden glow (no wings).

## Prompts for Gemini (higher resolution, consistent character)
Use the SAME character description for every stage and only change the **stage block**. Generate each stage in a new chat turn of the same conversation so the face stays the same.

### Shared style block
> Heroic, high-detail video game character art of the young protagonist of a faith-based adventure game, colorful cel-shaded action-RPG style
> (inspired by Breath of the Wild, Genshin Impact and Dragon Quest): crisp hand-drawn line art with vibrant painterly cel-shading.
> A determined, kind, youthful hero (16–18 years old) with ruffled wind-swept brown hair, spirited amber-brown eyes and a courageous, noble half-smile.
> Tangible materials (etched metal, leather straps and buckles, woven cloth), battle-tested yet pristine. A holy Christian cross motif where the stage block says so,
> glowing softly with warm golden light. Warm natural daylight with golden rim light. Family-friendly, no gore.

### Stage blocks (paste after the shared block)
1. **Rags & barefoot** — torn brown-grey tunic and patched ragged shorts tied with a rope, barefoot, a rough wooden walking staff, humble and tired but hopeful.
2. **White robe of faith** — clean cream-white robe with a brown sash and a small cross at the collar, leather sandals, peaceful, no weapon.
3. **Wooden tier** — simple tunic, wooden bowl-helmet, round wooden shield, wooden practice sword, strap sandals, leather bracers.
4. **Bronze defender** — bronze helmet, bronze breastplate over a white tunic, round bronze shield, bronze sword, laced sandals.
5. **Iron vanguard** — iron helmet with nose guard, chainmail and iron plates, iron kite shield with a small cross, iron sword, brown leather boots.
6. **Steel knight** — full polished steel plate armor, great helm, red cape and scarf, steel kite shield with an engraved cross, longsword.
7. **Knight of the Word** — silver plate armor with royal-blue tabard and a large golden cross, winged silver helm (visor up), blue-and-gold cross shield, glowing sword pommel.
8. **Holy champion** — white and silver armor with gold filigree, white tabard with a golden cross, winged helm, blue-and-silver cross shield, flowing white cape.
9. **Golden armor of God** — full golden ornate armor, winged golden helm, deep-red cape, golden cross shield with a ruby, radiant golden sword.
10. **Divine celestial armor** — radiant celestial gold armor, large glowing wings, a golden halo, a shield of light with a cross, a sword of light, soft sacred light particles.

### Three outputs per stage
- **Portrait / avatar (profile picture)**: *"Centered bust, head and upper chest, three-quarters toward the camera, soft-focus sunlit ruins and green hills behind, wispy clouds."*
  → `public/hero/avatar-N.webp` (optional; the hub avatar button uses the portrait's face until this exists).
- **Full-body portrait with scene**: *"Full-body standing pose, slightly three-quarter, in a sunlit meadow with ancient ruins."* → `public/hero/stage-N.webp` (portrait ratio ≈ 7:8).
- **Game sprite**: *"Full-body standing pose facing the viewer, feet at the bottom of the image, on a plain flat green (#00FF00) background, no ground shadow, same pose and scale for every stage."* → run the cut-out command above.

### Girl hero
Repeat the whole set with: *"A determined young heroine (16–18) with a wind-swept chestnut ponytail"* and save under `public/hero/girl/`. The armor stays the same.
