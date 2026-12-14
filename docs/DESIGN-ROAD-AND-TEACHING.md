# How the game teaches and how the road works (current design)

## Picture-first teaching (every game, one place: `Session.round()` in `src/quest/engine.ts`)
A word's stage comes from its Leitner box (`stageOf` in `store.ts`):

| stage | when | what the child sees / hears |
|---|---|---|
| 0 NEW | never met | **picture + sound, no written word** (lesson card or in-game "meet" prompt); the word is written only after the tap |
| 1 LISTEN | box 0–1 | **sound only → tap the picture** |
| 2 PIC+WORD | box 2 | see the picture → pick the **written word** |
| 3 WORD | box 3+ | written Spanish ⇄ English, no picture help |

* A miss drops a box, so a word the child stumbles on comes back with pictures again, in whichever game he is playing.
* The "meet" answer never counts as a score; it just marks the word as seen (`markSeen`).
* Before an NPC game, a **lesson card** ("Palabras nuevas") plays itself: picture → spoken → written, for up to 4 new words (`teachSet`).
* Pictures: `data/pics.txt` (`es|emoji`, run `python3 scripts/build-pics.py`). Only words with an honest picture get one (≈410 of 858);
  the rest are met as word + meaning. Emoji are limited to Unicode ≤ 13.

## The road is a game (`hub.ts`, `QuestApp.tsx`)
* The hub is no longer free-walk: each zone ends in a **closed barricade** with fog beyond it.
* To open it: (1) play 1–2 of the stops in the zone (NPC games / villages), (2) **run the stretch** — a Mario-style platformer level
  (`roadLevel(k)` picks one of the 32 levels, harder as you go). Clearing it sets `S().road = k+1`, pays 25 🪙 and moves the barrier.
* Returning players get a daily gift + streak (`claimDaily`).

## Voice
Clips are pre-generated with Kokoro + system espeak-ng using **Latin American Spanish phonemes (`es-419`)**, no "th" (ceceo).
`ESPEAK_VOICE=es bun scripts/gen-voice-clips.ts` brings back Castilian. Settings has a 🐢 slow-voice switch (clip playback 0.8×).
