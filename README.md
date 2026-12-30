# Palabra: El Camino del Peregrino

A free, family-friendly GAME that teaches Mexican Spanish, on the road of *The Pilgrim's Progress*. The child walks from the City of Destruction to the Celestial City: 40 roads to walk, 55 arcade games of 10 levels each, a village, a market, an armory. Every spoken line is one of 13,000 checked recordings. No ads, no purchases, no account, no server: progress stays in the browser of the phone.

It works on phones and tablets, upright and sideways, can be put on the home screen and then also plays without signal.

## Try it on a computer

Needs [bun](https://bun.sh) 1.4 or newer and node 22.

```bash
bun install --frozen-lockfile
bash scripts/build-static.sh                              # makes the folder dist-quest: the whole game, nothing else is needed
cd dist-quest && python3 -m http.server 8080              # http://127.0.0.1:8080
```

## Before a change

1. [`docs/PALABRA-BIBLE.md`](docs/PALABRA-BIBLE.md): the rules, how the learning engine works, where everything is, what is decided and what is open. The only source of truth.
2. [`CLAUDE.md`](CLAUDE.md): the short form for whoever (or whatever) writes code here.

## After a change

```bash
npm run check:quick     # what your change can have broken
npm run check:full      # everything a release needs; GitHub runs it by itself at every push to master
```

What the checks are, why green can be believed, and what they cannot see: [`quality/README.md`](quality/README.md). What a person has to look at: [`quality/HUMAN.md`](quality/HUMAN.md).

## Where it runs

On Cloudflare Pages, from the branch `master`: [`docs/DEPLOY-CLOUDFLARE.md`](docs/DEPLOY-CLOUDFLARE.md).

## Whose work is in it

- Pictures: painted for Palabra.
- Voice: recorded with F5-Spanish by jpgallegoar (CC BY-NC 4.0: only as long as the game earns no money).
- Example sentences: many from [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR), some changed. Word list: wordfreq by Robyn Speer (CC BY-SA 4.0).
- Music: Kevin MacLeod, [incompetech.com](https://incompetech.com) (CC BY 4.0), shortened and evened out.
- Sounds: Kenney (CC0), VCSL (CC0), sfx-kit (CC0), Oculus Audio Pack 1 by Oculus VR, LLC (CC BY 4.0).

The same names stand in the game: settings, ⓘ.

`src/routes`, `src/components`, `public/eldoria`, `serve.ts`, `go-live.sh`, `publish.sh` and `SITE.md` belong to an earlier attempt. They are not part of the game and are never put on the web address.
