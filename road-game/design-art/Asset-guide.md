# Pilgrim artwork

The original PNGs live in helmet-assets as IMG_####.PNG. The runtime uses matching numbered WebPs. Read each sheet left to right across each row.

| Number | Grid | Content | Used by |
|---|---|---|---|
| 3535 | 4 × 4 | White robe, rear movement | Depth sections and fit test |
| 3536 | 4 × 4 | White robe, side movement | Word rooms, platforms and fit test |
| 3538 | 4 × 2 | Alternate side run | Reference only |
| 3550 | 4 × 4 | Pickup, throw, push, pull, climb and other actions | Reference only |
| 3551 | 4 × 2 | Front run | Fit test menu |
| 3557 | 4 × 2 | Side helmets | Campaign and fit test |
| 3558 | 4 × 2 | Rear helmets | Campaign and fit test |
| 3559 | 4 × 2 | Front helmets | Fit test menu |

## Attachment and motion

Keep the supplied PNGs intact. Each helmet cell is one tier. Tier zero draws the bare head. The game removes the magenta background at load time. The first three side helmets also mask the far cheek plate to expose the face. The wing and halo are decorations outside the head shape. Center the dome on the skull rather than centering the full decorated image.

pilgrim.js holds the frame selection, head anchors, tier offsets, clipping and final size adjustments. Its side run uses zero-based frames 0, 2, 3, 6, 5, 7. Rear uses 0, 6, 3, 1. Frame 8 is idle and 10–12 follow vertical velocity. The side view mirrors for leftward motion. helmet-runtime.js handles the front preview. See Helmet-fit.png for the current scale across all 24 views.

Keep the boy’s feet, collision bounds and jump timing unchanged when a helmet is toggled. Check the eyes on the open designs, the space above the shoulders, the halo at the top and drift during takeoff and landing. Some side visors conceal the face. Confirm the girl’s braid and her own anchors separately before making further sheets.

## Build

campaign-player.mjs and campaign-player.js add the character to the standalone campaign. Node uses the included WebPs. To recreate those WebPs from PNGs, run bash prepare-helmets.sh with ImageMagick installed. If a pose changes, update its anchor in pilgrim.js and check both HTML files.
