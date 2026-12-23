# 18 · El Paso de los Leones Encadenados

## Changes
- Prioritize all 25 Spanish words, add 68 step directions and give wrong-lane feedback before the player passes the object.
- Support the displayed Action control for letters, preserve an aimed throw and show its actual button.
- Hold the route for missed jumps, actions, bridge crossings and healing. Show healing progress and clear interrupted treatment.
- Preserve earned protection through the matching hazard. Explain lion knockback and remove danger markings from spent attacks.
- Remove triangular gaps in the road by keeping the safe stripes on the same surface as the road.
- Match the rescue lion's strike to the moving lion. Prevent an active distraction from also knocking the player backwards.
- Show gate time, indicate where to find the traveler, explain rock hits and gate failures, and reset traveler position and movement after timeout.
- Keep dust below the player instead of obscuring the whole screen. Prevent repeated airborne jumps while carrying the traveler.
- Safely initialize rescue rewards.

## Verification
The 68 objective steps were tested from the wrong side and then corrected. All ten profiles finished with 25 awards. Separate tests covered pickups, each lion's strike, jump, protected and off-lane approaches, four prolonged protection waits, both rescue strategies, missed gate, rock, traveler drop and retrieval, and 30, 60 and 120 step rates. Both replay orders, both seed suites, type checking, all six passage encounters, browser touch and rotation passed.

The visual check used Chromium mobile dimensions. Audio was recorded in an isolated Spanish voice run. Human comprehension, native pronunciation and physical iPhone playback remain unverified.
