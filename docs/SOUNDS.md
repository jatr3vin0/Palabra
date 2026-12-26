# The sounds

144 recordings, one file (`public/sfx/sounds.bin`, 2 MB), one mixer (`src/quest/sound.ts`). The Spanish voice is always on top: while it speaks everything else goes down to a third. Works with the silent switch of an iPhone; the button "Sonidos" in the settings turns them off (the voice stays).

Made by `scripts/sfx/build.py` from `scripts/sfx/sounds.txt` (name, length, loudness, recordings).

**Where they come from:** Kenney (kenney.nl), CC0 · Versilian Community Sample Library (VCSL), CC0 · sfx-kit, CC0 · "Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0, cut and levelled.

Each game's own sounds: `src/quest/games/soundkits.ts` and the `c.sfx("name")` calls in the game.

**The roads** (`src/quest/paths/roadsound.ts`, one table for all 40): the road only says what happened, the table knows the recording.
- *Steps and landing* sound like the ground that is painted there (`groundOf` in `roadart.ts`): stone, wood, grass, earth, snow, metal, water.
- *His hands:* the picture on the action button decides: 🔑 a key turns · 💡 a flame · 🕹️ a lever · 💪 something heavy is dragged · 💥 a blow · 🌀 the wind of the turn · 🐴 a horse · 🍞 a bag · 🪙 a coin · 🎯 a bow · 👋 🤝 🙇 a sleeve, a clap, cloth.
- *What breaks:* the words of the scene decide: iron, stone, wall, treasure, clock, lamp, gate, spikes.
- *Checked by* `scripts/inspect/paths.cjs`: a line SOUNDS for every run, and a warning when no steps are heard or one sound repeats like a machine gun.

**The app's own screens:** every button clicks (`QuestApp.tsx`), a card opens with a turned page (`Card.tsx`), steps on the map (earth) and in the palace (stone), the two lions growl at the gate.

## The music
31 pieces by Kevin MacLeod (incompetech.com), Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/): shortened, one channel, evened out in loudness, a little less between 1.5 and 4 kHz. The credit must stay in the settings page. List: `scripts/music/pieces.txt`; which place plays what and how loud: `src/quest/music.ts`; check: `scripts/inspect/music.cjs`.
