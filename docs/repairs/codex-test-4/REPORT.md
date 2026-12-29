# STATUS: READY FOR CLAUDE

**Worker 4 · reliability, saving, updates, faults · branch `codex-test-4`**

| | |
|---|---|
| Starting code commit | `cb5114313fc8811db2dae185b7e0b58c53b890fd` (path-link) |
| Final code commit | [`823adbbf9cfaa7ab9bd541693921d932a737ab5b`](https://github.com/jatr3vin0/Palabra/commit/823adbbf9cfaa7ab9bd541693921d932a737ab5b). Production code last changed in `9c0155890` |
| Findings | 29: 25 numbered, 4 secondary (S1–S4). Counted separately: 11 misleading existing checks |
| Repaired and verified | 28 in full, 1 in part (18: needs this version to be installed once) |
| Outstanding critical problems | None known. All three critical findings (1, 2, 3) are repaired and were verified in three conditions |
| Not provable here | Real iPhone/Safari, real flat battery (see "What remains") |

## ARTWORK AND RECORDINGS REQUIRED

None. No picture and no recording was changed, added or removed; no new spoken line exists. New texts are only on the screen.

## ACTION REQUIRED FROM CLAUDE

1. **Merge conflicts, all small, solutions tested.** Alone, Worker 2 merges without a conflict, Worker 1 conflicts in `Meet.tsx` and `pictos.ts`, Worker 3 in `Meet.tsx` and `EngageUI.tsx`. Workers 1 and 3 also conflict with each other in `games/exam.ts` (not mine: I took Worker 3's line with `passed()`, which uses Worker 1's rule). I built all four together in a throwaway clone and ran my checks on it: see "The four branches together". The solved places are in [`trial-merge.diff`](https://github.com/jatr3vin0/Palabra/blob/codex-test-4/docs/test-evidence-4/repairs/trial-merge.diff).
2. **Owner's decisions** (nothing was changed here):
   - After the daily limit "Descansar" closes the rest page and he can still start a game. The page now comes back at every return to the map. Should it lock instead?
   - The "?" on the PIN page sets a new PIN after one multiplication. It is the only way for a parent who forgot the PIN. It now has the same pause as wrong PINs. Is that enough?
   - The limit counts the minutes of each child, not of the phone.
3. **Upload order.** Upload `assets/` first and `index.html` and `sw.js` last. The program now survives the wrong order, but the page of a first-time visitor cannot fall back on anything.
4. **Bible.** I did not edit `docs/PALABRA-BIBLE.md`, because four workers share it. The text to add is at the end of this page.
5. **Real iPhone**, five minutes: play, close the app, open it in flight mode, play, open it again. Two players. Look that words and coins are there.

---

## Every finding

"Sev." is the original severity. Every defect was reproduced on the starting build first (evidence: [`docs/test-evidence-4/before/`](https://github.com/jatr3vin0/Palabra/tree/codex-test-4/docs/test-evidence-4/before) and [`docs/TEST-REPORT-4.md`](https://github.com/jatr3vin0/Palabra/blob/codex-test-4/docs/TEST-REPORT-4.md), which holds the exact steps). Commits: **A** `921a643e3` · **C** `0298c97e8` · **D** `42011e7b2` · **E** `ddcad7e09` · **F** `5ca7b4431`, `b65e8918b`, `4d66acc90` · **G** `9c0155890`.

| # | Sev. | Defect | Root cause | Repair, and where else the same cause was | Commit | Check | Status |
|---|---|---|---|---|---|---|---|
| 1 | critical | Second store answers late once: 400 words become 1 | "Not answered yet" was treated as "nothing there" | Three answers (there, not there, not known) in `box.ts`; a game that began blind is compared at the next start, the richer one wins. Same for rewards, save, PIN, all four players | A | `storage` latewords, latealbum, slowonce | verified ×3 |
| 2 | critical | Advanced child treated as new; copies overwritten by the empty game | As 1; copies were replaced without a look at what they held | A page "your progress is saved, the phone does not answer yet" instead of the title page; a much richer copy moves aside, it is never overwritten | A | `storage` fullslow, wipeslow, conflict | verified ×3 |
| 3 | critical | One damaged field: dark page at every start | Entries were used without looking at them; no safety net around the page | `heal.ts` checks every field of save, words, rewards and diary and takes only the bad part from the copy; `Wait.tsx` `Safe` around the app | A, F | `heal.ts` (6,026 cases), `damaged` | verified ×3 |
| 4 | high | Update half uploaded or half loaded: dark page | Page and program were cached separately | `sw.js` never shows or keeps a page whose program is missing; `quest.html` shows a sign with a button and goes on trying | C, F | `updates` half, halfway, noprogram; `dark-page.cjs` | verified ×3 |
| 5 | high | Old program runs again without signal, over the newer save | All caches were searched, the oldest first | Own build first, then the newest | C | `updates` oldagain (from two older versions and from this one) | verified ×3 |
| 6 | high | Two windows on a full phone: coins and sword lost | The protection relied on an event that the second store does not send | Each window looks before every write whether another one has written (`familia.win…`); covers rewards too | A | `storage` twotabsfull, engagetabs; `players.cjs` | verified ×3 |
| 7 | high | Unlimited daily gifts by turning the clock | Forgiving a wrong clock made the same days new again | Each date has one gift (`visits`) | D | `clock-rewards` ratchet, twodays; `clock.cjs` | verified ×3 |
| 8 | high | Eight evenings with a wrong clock push out all real copies | Copies were sorted by date only | Future dates are counted for themselves | A | `clock-rewards` copies | verified ×3 |
| 9 | high | Daily limit avoided by "new player", an older window, or never closing the app | The rule belonged to a player | Rules belong to the phone like the PIN; the limit is looked at on every return to the map; games he left count too; a limit set in another window counts at once | D, F | `players` limit, limitother, minutes | verified ×3 |
| 10 | high | The list of recordings fails once: silent for the whole visit | A failure was final | Asked again after 1, 3, 10, 30 s, on reconnecting and at the next word | E | `network` manifest | verified ×3 |
| 11 | medium | Question by ear without its recording: no way to know the word | The question did not know whether anything had sounded | After 3 s the word is written under the loudspeaker; not counted as hearing, no extra questions | E | `network` written, lostlesson, lostguess; `first-ten` nosoundhangs | verified |
| 12 | medium | Armor from the 7th day or a full set never arrives | Only one of three sources handed armor over | One account for all sources (`gearDue`/`gearGot`) | D | `transactions` dailygear, setgear | verified |
| 13 | medium | Camp chest lost when he leaves the game | The miles were written, the chest only remembered | The chest is owed in the same write | D | `transactions` camp (3 endings) | verified |
| 14 | medium | Former child's copies offered to the new child as his own | Copies knew the place, not the child | Every game has a name of its own; former copies are marked with that child's animal | A | `players` erased | verified |
| 15 | medium | Erased progress returns | Erasing did not survive a slow store | A mark is written first and honoured at the next start | A | `storage` eraseslow, eraseall | verified |
| 16 | medium | Up to 12 s without any sign while pictures load | Two tries of 6 s, page empty meanwhile | At most 6 s; a waiting sign and ✕ after 0.5 s; a late picture still replaces the word | E | `network` waiting, waitsign | verified |
| 17 | medium | Four players with 5,000 words do not fit | Leads to 1 and 2 | With 1 repaired the overflow is safe | A | `players` quota | verified |
| 18 | medium | No room for the new cache: old program at every start | A refused write threw the good answer away | Answer first, store on the side; oldest pictures make room | C | `updates` fullcache | verified **from this version on** |
| 19 | medium | Golden hour lasts a year; weeks in a row lost | Dates from a wrong clock were believed | Never longer than one golden hour; weeks come back with the real day | D | `clock-rewards` golden, streak | verified |
| 20 | medium | Damaged rewards or armor: pages do not open | As 3; a loop of 90 at a time | As 3; the miles are divided | A, D | `heal.ts`, `damaged` | verified |
| 21 | low | A reward is written in steps; death in between gives half or double | Several entries, no bracket | `atomic()` in `keep.ts`: a note first, carried out at the next start | D | `prefix` (death after every single write of 7 transactions) | verified |
| 22 | low | Bread is gone although nothing was played | Eaten when the game opened | Eaten with the first answer | D | `transactions` food | verified |
| 23 | low | Older window shows old numbers; two new children share a place | No notice; no check when a place is taken | The older window loads itself again; the place is taken only if still free | A | `storage` keyboard; `players` twonew | verified |
| 24 | low | Paintings of every game stay in memory | A cache without a limit | Above 150 MB, paintings not used since the last map are given back | E | `performance` long | verified |
| 25 | low | PIN: no pause after wrong tries | None existed | Five wrong: one minute, also after closing the game | D | `players` pinpause, pins | verified; "?" is the owner's decision |
| S1 | low | Owed chests were replaced instead of added | One list written twice | One owner of the list | D | `transactions` camp, chest | verified |
| S2 | low | Death between the move into the second store and the removal lets the older entry win | No order between the two | A note says what lay there at the move | A | `storage` | verified |
| S3 | low | A picture sheet that failed twice was given up for the visit | Final failure, as in 10 | Asked again with a growing pause | E | `network` pictures, random | verified |
| S4 | low | Armory opened sideways over a running road drew nothing (test hook only) | Negative size | Smallest size | G | `turned` overroad | verified |

The same defects in the report of `codex-test-4b` are repaired here: 4B-02 (= 7), 4B-05 (= 13), 4B-06 (= 12), 4B-07 and 4B-08 (= 23), 4B-09 (= 6). **Not touched by me: 4B-01, 4B-03, 4B-04** (`engine.ts`, `games/exam.mts`, `engage/mastery.ts`). They need an owner, unless Worker 1's changes to `engine.ts` and the exam already cover them.

### Existing checks that said "all right" when it was not

Each one was run against a program broken on purpose (`mislead.cjs`). Before: code 0. Now: code 1. On the healthy program all still pass.

| Check | Was blind to | Now |
|---|---|---|
| `clock.cjs` | unlimited gifts | four turns of the clock, one gift at most |
| `players.cjs` | foreign armor in a save | compares armor too |
| `helping-hand.cjs`, `dark-page.cjs` | everything: always code 0 | code 1 |
| `memory.cjs` | endless growth, games that never started | a limit; games start the way a child starts them |
| `pwa.cjs` | everything: always code 0. It had 3 failures nobody saw: 2 from the test hook, 1 from random words | code 1; same words both times |
| `silent-lesson.cjs` | a game without any voice; a case name that does not exist | "sound as usual" must really sound |
| `full-phone.cjs` | a browser that is not installed | says "NOT CHECKED" and fails; `ENGINES=chromium` for one browser |
| `sim-engine.ts` | everything: it stopped at its first line | runs; see "What remains" |
| `family/network.cjs`, `family/earned.cjs` | no pass or fail | code 1 when something is lost or not proven |

---

## Verification on the final commit

Built app, three conditions. Upright and sideways ran on the final production code (`9c0155890`); later commits change only checks and reports. Logs: [`upright`](https://github.com/jatr3vin0/Palabra/tree/codex-test-4/docs/test-evidence-4/repairs/upright), [`sideways`](https://github.com/jatr3vin0/Palabra/tree/codex-test-4/docs/test-evidence-4/repairs/sideways), [`together`](https://github.com/jatr3vin0/Palabra/tree/codex-test-4/docs/test-evidence-4/repairs/together).

| Group | Upright 393×750 | Sideways 741×323 | Small 360×640, all four branches |
|---|---|---|---|
| storage | 28 ok | 28 ok | 28 ok |
| damaged | 66 ok, 1 known ¹ | 66 ok, 1 known ¹ | 66 ok, 1 known ¹ |
| players | 25 ok | 25 ok | 25 ok |
| updates (from two older versions and to the next one) | 58 ok | 58 ok | 58 ok |
| clock-rewards | 19 ok | 19 ok | 19 ok |
| transactions | 41 ok | 41 ok | 41 ok |
| prefix | 7 ok | 7 ok | 7 ok |
| network | 33 ok ² | 33 ok ² | 33 ok |
| combined faults, seeds 27–40 and 50–57 | 91 ok | 85 ok | not run |
| first-ten | 17 ok ² | not run | 17 ok |
| more, turned, fewwords, performance | 15 ok, 35 ok, 7 ok, 11 ok | not run | not run |

¹ `save-cut`: a save cut off in the middle, with no copy anywhere, leads to the title page. I made it by hand; a browser writes an entry completely or not at all.
² In the first final round two scenarios failed, both through faults of my own checks. `lostguess` allowed 100 s; it now counts the questions really asked: 25 for a child who only guesses, 24 for one who hears everything. `againr` waited for a page that the first lesson does not have (it failed the same way before the repairs); it now interrupts the recap. Both groups were then run again completely in the final form shown here.

Existing checks on the final build, all code 0: `keep`, `players`, `clock`, `dark-page`, `helping-hand`, `full-phone` (Chromium), `silent-lesson`, `no-signal`, `memory`, `pwa`; `sim-srs`, `sim-engage`, `sim-family`, `sim-guess`, `sim-journey`, `sim-scenarios`, `after-the-end`; `heal.ts` 6,026 cases; type check without an error. `app-league` and `app-rewards`: Chromium part passed, WebKit is missing here, so they end with code 1.

**Looked at by hand**, built app, upright and sideways: page for a store that does not answer, page for an error, sign for a missing program (I found and removed a stray white frame there), waiting sign, written word in the lesson (also 320 px wide), PIN pause, armor from a full set, armory over a road. Pictures: [`docs/test-evidence-4/`](https://github.com/jatr3vin0/Palabra/tree/codex-test-4/docs/test-evidence-4).

### The four branches together

Codex-test-4 with 2 (`dffa82c07`; his newer `30864a403` changes only games and merges without a conflict), 1 (`29023fe16`) and 3 (`eaab8ba42`), conflicts solved as described below, built and checked in the third column above. It was never pushed as a branch: merging is yours. It showed:

- **Worker 3's eye button is almost invisible.** The program replaces 👁️ by its own drawing of "ojo", a dark head, on a dark button ([picture](https://github.com/jatr3vin0/Palabra/blob/codex-test-4/docs/test-evidence-4/repairs/together-eye-button-side.png)). It is so on his branch too. Suggestion: a white button (`bg-white` instead of `glass`) in both places in `Meet.tsx`.
- **Worker 1 plays the recording "¡Derecha!" for "derecha".** Checks that compare the played word letter by letter must allow for it; mine now do.
- `sim-engine.ts` stops at line 151 there: Worker 1's new rule wants more proof before a word counts as learned than this old check expects. The check needs his new numbers.

### My own repairs, challenged

Reading the whole production diff again found four things, all repaired before the final commit: a cached copy of the parents' rules kept the old limit in a window that was already open (check `limitother` failed, now passes); the stray frame above; Worker 1's new fields (`examDrafts`, `firstSuccessAt`, `recoveryDue`) would not have been checked for damage; the armory (S4) was only documented, not repaired.

---

## What remains

- **18, from the version before this one:** if a phone has not one free byte for its cache, the *old* service worker still decides, and it cannot be changed from outside. Once this version has been installed the fault is gone.
- **A save cut off in the middle with no copy anywhere** is not brought back (words and rewards stay). Every copy is tried first.
- **Safari and a real iPhone.** WebKit is not in this container and cannot be loaded here. `app-league.cjs`, `app-rewards.cjs`, `full-phone.cjs` and `family/*.cjs` ran only their Chromium part.
- **`sim-engine.ts`** now runs through its first part and stops at line 171: a missed word should lead the next recap, but `lessonFor` puts overdue words first. That was so at the starting commit too, only nobody saw it. It is a rule of the learning engine (Worker 1's area), so I did not change either side. On Worker 1's branch the check still stops at its first line; my two added lines must be merged for it to run.
- **`family/ledger.cjs`** reads only the small store; on a full phone it shows zeros. It serves other workers' scripts, so I left it. `test-4/kit.cjs` `ledger()` reads both.

## Production files changed

`src/quest/heal.ts` (new), `src/quest/Wait.tsx` (new), `src/quest/`: `box.ts`, `keep.ts`, `players.ts`, `store.ts`, `Start.tsx`, `KeepPanel.tsx`, `QuestApp.tsx`, `EngageUI.tsx`, `Meet.tsx`, `pictos.ts`, `art.ts`, `bag.ts`, `armoryStage.ts`; `src/quest/engage/`: `state.ts`, `league.ts`, `daily.ts`, `director.ts`, `rewards.ts`, `bridge.ts`; `src/quest-main.tsx`, `src/lib/voice.ts`, `quest.html`, `scripts/pwa/sw.js`, `scripts/pwa/add.sh`.

**Dependencies:** none added. **Saved data:** only new, optional fields and new small entries (`familia.kids`, `win…`, `best…`, `both…`, `blind`, `rules`, `tries`; `over|`, `was|`, `kept|`, `…|last` in the second store). Saves from two older versions open unchanged, and an older version can still read a save written by this one.

## How to solve the conflicts

- **`Meet.tsx`, Workers 1 and 3.** A round has two states side by side: `visual`/`guided` (Worker 3: he tapped the eye) and `silent`/`written` (mine: nothing sounded). Both mean "not proven by ear" and both call `pack.shown.add(word.es)`. Otherwise keep Worker 1's `pack.practice(word, hit, seats.filter(t => line.includes(t, step)).length)`. A miss while `written` is not asked again. The written word goes under the loudspeaker and the eye, on a line of its own when upright.
- **`pictos.ts`, Worker 1.** Take his loop with `layouts … sources`, and my `catch (e) { if (e === SLOW) sheet.retried = true; }`.
- **`EngageUI.tsx`, Worker 3.** Keep `rightPin()`/`wrongPin()` and use his message `✕ a × b ≠ p`; keep both the `role="alert"` line and `data-pin-wait`.
- **Erase dialog, Worker 3.** His text says that the copies of the last days stay. That is true with my storage, unless "copies too" is chosen.

## Commands

```bash
bash scripts/build-static.sh && node_modules/.bin/tsc --noEmit -p .
bun scripts/inspect/test-4/heal.ts && bun scripts/sim-srs.ts && bun scripts/sim-engage.ts
cd scripts/inspect/test-4            # own server on port 8214, one runner at a time
for f in storage damaged players clock-rewards transactions prefix network first-ten more turned fewwords performance; do node $f.cjs || echo "FAILED $f"; done
SIZE=741x323 node storage.cjs        # the same sideways; ONLY=name for one scenario, WIDTH=n for pages side by side
SEEDS=27-40 LEN=40 node combined.cjs
./next.sh ../../../dist-quest /tmp/next    # the same program as "the next version"
OLD=<folder with older builds> PWA=<folder with older builds + add.sh> NEXT=/tmp/next node updates.cjs    # heads of the file say which
# existing checks: serve dist-quest, then
QUEST_URL=http://127.0.0.1:PORT/ node scripts/inspect/clock.cjs      # keep, players, full-phone, dark-page, silent-lesson, no-signal, helping-hand, memory
node scripts/inspect/pwa.cjs dist-quest 8216
```

## Text for the Bible

> **Safe keeping (29 Dec 2026).** `keep.ts` is the only place that writes. The second store has three answers: there, not there, *not known yet*; "not known" is never treated as "nothing". Every entry goes through `heal.ts` before it is used: **a new field in the save, the words or the rewards needs its line there.** What belongs to one event is written inside `atomic()`. Before a write a window checks that no other window has written since.
> **Rewards.** What he has earned but not yet received stands in the rewards entry (`pendingChests`, `gearDue`, `coinsDue`) in the same write as its reason. Each date has one gift.
> **Parents.** Limit, league and rivals belong to the phone (`familia.rules`), minutes to each child. Five wrong PINs: one minute of rest.
> **Updates.** A page and its program belong together (`sw.js`). Upload `index.html` and `sw.js` last.
> **Sound.** `lineHeard()` tells whether something really sounded. A question by ear without sound shows the written word and does not count as hearing.
> **Checks.** `scripts/inspect/test-4/`. A check must end with code 1 when something is wrong; prove it with `mislead.cjs`.
