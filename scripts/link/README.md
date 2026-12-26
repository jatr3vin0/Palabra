# The phone link (artifact)
`PATHS=<checkout of path-doors> bash scripts/link/build.sh` makes the folder `/home/user/lk` (about 300 files; a page there may hold 512): the game, the tester menu (`link.html`), voices in packs (`voices.json` + `v/`),
pictures in bundles (`pictures.json` + `p/`, made by `packs.py`; the app asks for a picture as always, `link.html` answers from the bundle, `cssUrl()` in pictos.ts for CSS).
Pop-up questions (`confirm`) are blocked in that viewer: never use them. Send in parts of at most 256 files / 64 MB: first the small "new version" page + bundles (mode replace), then voices, `index.html` last. Compare the fingerprints at the end.
