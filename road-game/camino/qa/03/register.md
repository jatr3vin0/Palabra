# Game 3 · La Aldea de la Moralidad

## Changes

1. Required words now take priority over optional race announcements. The returning fire lesson speaks its target after the market.
2. Replaced generic actions with 55 stage-specific prompts, including vertical guidance and a separate refill cue.
3. Shortened speech so it no longer reads out stacked interface hints.
4. A wrong choice in active play now records a miss and gives an explanation without an arbitrary room restart.
5. The moon correction no longer promises a lost life in ordinary play. The east passage now names the pipe.
6. The collectible apple in the plaza had no handler. It now awards two coins once.
7. Stomping one sack could allow picking up another. Stun now belongs to the specific sack.
8. A sack could keep bouncing a player carrying cargo beside the throw target. Fixed and reran the route.
9. Moved small items above the player at close range and enlarged objective illustrations.
10. Removed an arch drawn over the last secret jar.
11. A second Action tap during a throw could overwrite the projectile. The market waits for it to resolve.
12. Lost bread could prevent a second attempt at the shortcut. Bread returns after hitting the vendor.
13. A ghost could trigger the normal key action and unlock the door during contact. A hit now drops a recoverable key and respects immunity.
14. Market collisions now explain their cost and deduct one available unbanked coin.
15. Fixed the misleading fire countdown before opening the oven.
16. The oven, water jug and boss prompts now distinguish pickup, throw and dodge states.
17. Completed market controls no longer accept jumps or throws.

## Checks

The recorded browser route reached 24/24 with all 55 action targets and 187 WebGL snapshots. The market challenge, its alternative routes and its boss were also exercised separately. All 18 decoys were tested from both sides. Contact checks covered 180 interactive props and coins. Two architectural arches are scenery. The six passage challenges passed. Ten scripted behavior profiles finished, and the 25-seed route and shard checks passed with base and full equipment.

Chromium tests covered simultaneous touch input, pause, orientation, focus, slow frames, muting and replay. The separate audio test recorded output for all 24 Spanish cues. A successful speech event does not establish pronunciation quality or comprehension. The device was a Linux browser with simulated touch. This local build is separate from the published campaign.
