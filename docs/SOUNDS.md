# The sounds

144 recordings, one file (`public/sfx/sounds.bin`, 2 MB), one mixer (`src/quest/sound.ts`). The Spanish voice is always on top: while it speaks everything else goes down to a third. Works with the silent switch of an iPhone; the button "Sonidos" in the settings turns them off (the voice stays).

Made by `scripts/sfx/build.py` from `scripts/sfx/sounds.txt` (name, length, loudness, recordings).

**Where they come from:** Kenney (kenney.nl), CC0 · Versilian Community Sample Library (VCSL), CC0 · sfx-kit, CC0 · "Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0, cut and levelled.

Each game's own sounds: `src/quest/games/soundkits.ts` and the `c.sfx("name")` calls in the game.
