# Layered hero art — prompts for Gemini

Goal: any mix of the six armor pieces (each tier 1–8) on one hero, so a tier‑6 helmet with a tier‑2 shield looks right.
The game stacks transparent layers on one fixed body, so **every image must share the same pose, scale and framing**.

How to run it
- Use ONE chat/thread for everything so the style stays consistent.
- In the first message attach: the 10‑stage sheet (the one you just sent) + the six piece sheets (helmets, swords, shields, chest, belts, boots). Say "these are the style and design bible".
- Send the prompts below in order. Each step's output goes back to me as images named as shown.
- If Gemini refuses the sheet size, ask for ONE TIER per image instead (same prompt, "only tier N").

---

## 0. Shared rules (paste at the top of every prompt)

```
STYLE BIBLE: Match the attached 10-stage hero sheet and the six attached piece sheets exactly — same painted
anime-adventure look, line weight, shading and colours. The six piece sheets define the 8 tiers of each piece.
Tier 1 wood/leather, 2 bronze, 3 iron, 4 steel, 5 "Silver of the Word" (silver + blue), 6 holy silver (white + gold cross),
7 gold, 8 celestial gold (glowing, NO wings, NO halo-wings; a faint glow is fine).

CANVAS RULES (critical — I composite these by code):
- Every image/cell is exactly the same size, portrait 2:3, at least 768 x 1152 px per cell.
- The hero stands in the SAME place in every cell: front-facing, standing, weight on his right leg, sword hand (his right,
  viewer's left) relaxed with the point of the sword toward the ground, shield on his left arm (viewer's right), feet on the same
  baseline 90 px above the cell bottom, top of head at the same line 90 px below the cell top, centred horizontally.
  Same proportions in every cell (about 4.5 heads tall, as in the sheet). Do not zoom, tilt or re-pose between cells.
- No ground shadow, no text, no labels, no frames inside cells.
- Background: flat pure magenta #FF00FF everywhere (I key it out). If you can export real transparent PNG, do that instead.
- Keep the same lighting direction in every cell (light from top-left).
```

## 1. The base body (1 image)

```
[shared rules]
Draw the base hero ("the pilgrim"), a boy of about 12 with short brown hair, kind eyes, light-tan skin, in the exact pose above.
He wears only a plain knee-length white linen tunic with short sleeves, no belt (the belt is a separate layer), barefoot.
Both hands are loosely open/curled as if about to hold something (the sword hand and shield arm are posed exactly as in the
rules). Bare head, no weapon, no shield. One cell. Background magenta.
```
File: `base-boy.png`

## 2. Piece layers — 6 images, one per slot, 8 tiers each (4 x 2 grid)

For each slot paste the shared rules plus the block below. **Each cell shows ONLY that piece, worn, in place — the body underneath is
painted as a flat solid chroma-green #00FF00 silhouette (no detail), so I can see exactly where the piece sits and remove the body.**
The piece must overlap the body exactly the way it would when worn, and must keep its position identical across all 8 cells.

```
[shared rules]
SLOT = HELMET. A 4 x 2 grid, 8 cells, tiers 1 to 8 left to right, top row 1–4, bottom row 5–8. Each cell: the hero's body as a flat
green #00FF00 silhouette in the standard pose, wearing ONLY the tier-N helmet (copy the design from the attached helmet sheet).
Do not draw hair, face or anything else — the face area inside an open helmet is left green; I add the real face from the base layer.
```
Repeat for the other five, changing the middle:
- `SLOT = BREASTPLATE` — chest armor **plus pauldrons (shoulders) and bracers (forearms)**, as on the chest sheet. Tier 1 can be a leather jerkin.
- `SLOT = BELT` — belt with buckle and any hanging pouch/scabbard strap; sits at the waist over the tunic.
- `SLOT = BOOTS` — both feet and shins (tier 1 sandals with straps, up to greaves/golden boots).
- `SLOT = SHIELD` — the shield held on his left arm (viewer's right), including the forearm strap and the fist gripping it,
  drawn bare-handed (no gauntlet) so it works with any breastplate.
- `SLOT = SWORD` — the sword held in his right hand (viewer's left), point down, **including the fingers wrapped over the hilt**
  (bare hand) so the grip looks right over any bracer.

Files: `layer-helmet.png`, `layer-breastplate.png`, `layer-belt.png`, `layer-boots.png`, `layer-shield.png`, `layer-sword.png`

## 3. Extra layers (3 images)

```
[shared rules]
CAPES: 5 cells (one row), the cape ONLY, drawn as a BACK layer (the part visible behind the hero), body as a green silhouette.
Cape 1 red, 2 deep crimson with gold trim, 3 royal blue with white inner lining, 4 gold with crimson inner lining,
5 white-gold glowing. Hangs from the shoulders to about mid-calf, slight natural fold, no wind.
```
File: `layer-cape.png`

```
[shared rules]
RAGS OUTFIT + STAFF: the stage-1 look from the sheet (torn tunic, torn trousers, rope belt, wooden staff in his right hand),
on the base boy (barefoot), one cell, normal full-colour figure with NO green silhouette.
```
File: `outfit-rags.png`

```
[shared rules]
WHITE ROBE + SANDALS: the stage-2 look (long white robe with brown sash, brown sandals), on the base boy, one cell, full colour.
```
File: `outfit-robe.png`

## 4. Extra poses I need (side view, for the platformer and cutscenes)

The platformer and cutscenes need the hero moving. Here the poses are whole-figure, one image per pose, with the **same 10 stages**
(rags → celestial) in the same order as the 10-stage sheet, facing right, a 5 x 2 grid like your last sheet, magenta background,
same outfits, same scale, feet on a common baseline.

Ask Gemini for these 6 images (priority order — send #1–3 first, the rest later):

1. `walk-a`: side view walking, left foot forward (contact pose).
2. `walk-b`: same walk, the opposite foot forward (passing/contact pose). (Two frames + my code bobbing is enough.)
3. `jump`: mid-jump, knees tucked a little, arms out for balance.
4. `attack`: sword swing at the peak of the swing (stage 1–2 swing the staff / bare fists with a shout; stage 3+ swing the sword).
5. `hurt`: recoiling, eyes shut, knocked slightly back, one arm raised to protect the face.
6. `victory`: both arms raised, big smile. Stage 1–2: arms raised in thanks. Stage 3+: sword raised high.

And one extra pair, stages 1 and 2 only (rags, robe):
7. `kneel`: kneeling at the Cross with head bowed, hands together in prayer (the burden falls from his back in the rags version
   — draw the bundle on the ground beside him, separately, in a second cell).

## 5. Girl version (same pipeline)

Give her the SAME body silhouette, height, proportions and pose as the boy so the armor layers (breastplate, belt, boots, shield,
sword, capes) are shared. Only the base, helmet, outfits and poses need redrawing (~12 images).

```
[shared rules, "boy" -> "girl"]
GIRL VERSION. Exactly the same body silhouette, height, proportions and pose as the boy. A girl of about 12, warm brown skin,
dark brown eyes, long dark hair in a single thick braid over her right shoulder, kind expression. Armor designs identical to the
boy's; the armor is not gendered.
```
Files, in order: `base-girl.png` (white tunic, barefoot, braid behind the shoulder so it never clashes with the breastplate),
`girl-layer-helmet.png` (8 tiers, braid exits the back/side of each helmet), `girl-outfit-rags.png`, `girl-outfit-robe.png`,
`girl-walk-a/b`, `girl-jump`, `girl-attack`, `girl-hurt`, `girl-victory`, `girl-kneel` (the section 4 pose sheets with her).
If shared layers look wrong on her, redraw only that layer for her silhouette.

## 6. Optional round 3

- Villagers/enemies for the hub, using the same style bible.
## What I do with them

I key out magenta (and green), align each cell to the base, and the game composes `base + outfit/cape + your six piece tiers`.
Pose images are used as whole-figure sprites per stage. Anything missing keeps today's behaviour (painted whole-figure by average tier).
