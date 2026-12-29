# Test report 4: reliability, saving, updates, faults

**Repaired.** Sections 1 to 6 describe the program as it was at the starting commit, before the repairs. What was done about each finding, with commits, checks and conflicts, is in the repair report: branch `codex-repair-reports`, [`docs/repairs/codex-test-4/REPORT.md`](https://github.com/jatr3vin0/Palabra/blob/codex-repair-reports/docs/repairs/codex-test-4/REPORT.md). All 25 findings and the four secondary ones are repaired; 18 only from this version on. The checks of section 4 now fail when something is wrong. Logs of the final runs: `docs/test-evidence-4/repairs/`.

| | |
|---|---|
| Branch / start | `codex-test-4`, from `origin/path-link` at `cb5114313fc8811db2dae185b7e0b58c53b890fd` |
| Program under test | `bash scripts/build-static.sh` of that commit, served by the kit's own server on port 8214 |
| Place | An isolated Linux cloud container (4 cores, 15 GB), **not the owner's Mac**. No real account, real save, clock, disk or network was touched. |
| Browser | Chromium (Playwright 1.63), touch, 393×750 unless a size is given. **No Safari/WebKit and no real phone**: see "Not tested". |
| Players | Synthetic. Words, coins and armor differ for each player, so nothing can be mixed up unnoticed. |

**How the evidence was made.** Each scenario has its own origin (`http://<name>.localhost:8214`), so its own storage, cache and faults. After every fault the page is closed and the storage is read by a page of the same origin that does *not* load the game: both stores, all copies, every player. A scenario that did not finish counts as UNDONE, never as passed. "The phone dies" means that the browser process of the page is crashed: no `pagehide`, no last save.

**What the player does.** `child.cjs` touches only visible, uncovered controls and answers only with the recording that really played. Later stages are reached by the program's test hook with a prepared save. Where the hook also gave the answers, the finding says so.

Run: `cd scripts/inspect/test-4 && node <file>.cjs` (`ONLY=name`, `WIDTH=n`); updates also need `OLD=` and `PWA=` (built older versions, see the head of `updates.cjs`).

---

## 1. The findings in one table

Severity: **critical** = progress or the whole game is lost; **high** = wrong player, permanent block, or protection bypassed; **medium** = a reward or a function is lost; **low** = small or rare.

| # | Severity | What happens | Scenario |
|---|---|---|---|
| 1 | critical | Second store answers late once: 400 words become 1, or miles, album and days start again | `storage: latewords, latealbum` |
| 2 | critical | Second store late: an advanced child is asked "who are you?" as if new; starting again overwrites his save and today's copies | `storage: fullslow, wipeslow, conflict` |
| 3 | critical | One damaged entry: dark page at every start, although a whole copy is there | `damaged` |
| 4 | high | An update missing for 25 s, or half loaded: dark page for good, or no road opens | `updates: half, halfway` |
| 5 | high | After a slow update the OLD program runs again without signal, over the newer save | `updates: oldagain` |
| 6 | high | Two windows on a full phone: coins 9000 → 4321, sword gone | `storage: twotabsfull` |
| 7 | high | Clock 3 days on and back: a new daily gift each time, without limit | `clock-rewards: ratchet` |
| 8 | high | A few evenings with a wrong clock push out all real copies | `clock-rewards: copies` |
| 9 | high | The parents' time limit does not hold: "new player", or an older window | `players: limit; storage: engagetabs` |
| 10 | high | The list of recordings fails once: no voice in the whole visit, though the line is good again | `network: manifest` |
| 11 | medium | A question by ear without its recording: only a loudspeaker, the word is never written, each wrong guess adds a question | `first-ten: nosoundhangs; network: lostlesson` |
| 12 | medium | Armor promised by the 7th day or a completed set never arrives | `transactions: dailygear, setgear` |
| 13 | medium | Camp bar fills during a game, he leaves: the chest is gone, the bar is empty | `transactions: camp` |
| 14 | medium | A new child in an erased place is offered the former child's copy | `players: erased` |
| 15 | medium | Erased progress comes back when the second store is slow | `storage: eraseslow` |
| 16 | medium | Slow pictures: up to 12 s of map without any button or sign of waiting | `network: waiting` |
| 17 | medium | Four players with 5,000 words do not fit into the browser's store: finding 1 and 2 without any other cause | `players: quota` |
| 18 | medium | No room for the new cache: the old program at every start although the line is good | `updates: fullcache` |
| 19 | medium | Golden hour for a year; the weeks in a row lost by one wrong date | `clock-rewards: golden, streak` |
| 20 | medium | Damaged rewards or armor: the page opens, but games, album, league or armory do not | `damaged` |
| 21 | low | A reward is written in several steps; death between two leaves half or double | `prefix` |
| 22 | low | Bread is gone when the phone dies half a second after the game opened | `transactions: food` |
| 23 | low | An older window shows old numbers without any notice; two new children in two windows share a place | `storage: keyboard; players: twonew` |
| 24 | low | Pictures of every game seen stay held for the whole visit | `performance: long` |
| 25 | low | The question mark on the PIN page resets the PIN by one multiplication; no pause after wrong PINs | read, `players: pins` |

---

## 2. Findings in detail

Unless another size is given: Chromium, 393×750, touch. "Every run" means each time the scenario ran (at least the two complete final rounds in section 5).

### 1. One late answer of the second store wipes the words or the rewards (critical, data loss)

- **A real child:** he has 400 words. One evening the phone is slow for two seconds. He plays one game. From then on the program thinks he knows 1 word; or his album, miles and days begin again. Nothing is said.
- **Start:** a full small store (localStorage), so the words (or the rewards) had moved to IndexedDB, as the program intends.
- **Steps:** make IndexedDB answer after 2 s once → open the game → win one game → close → open again normally.
- **Before → after:** words 400 → 1. In the second scenario: total miles 5000 → 12, album 60 → 1, days 3 → 1.
- **Frequency:** every run. If nothing is changed during the late visit, the progress comes back from the `now` copy (`slowonce`: ok).
- **Evidence:** `latewords-game-after.png`, `latealbum-game-after.png`, `storage.json`.
- **Where:** `src/quest/box.ts`, `open()` (gives up after 1500 ms and keeps `null` for the whole visit) and `fill()`; `src/quest/keep.ts`, `recoverOne()`.
- **Cause:** "no answer yet" is treated like "nothing is there". `fill()` then even writes `familia.more = "0"`, so later starts do not look in the second store at all. The game starts empty, and its first save puts a new, almost empty entry into the small store. That entry wins from then on, and the real one in the second store is deleted. `recoverOne()` never asks whether the rewards entry (ENGAGE) is missing.
- **Repair at the root:** three separate answers: found, nothing there, *not known*. While `familia.more` is "1" and the answer is not known, wait and show that it is loading, and never write a new entry for a name that may exist. Set "0" only after a complete, successful reading. Never delete `over|x` because a small entry exists; compare their age first (each entry needs a time or counter). Let `recoverOne()` cover ENGAGE too.
- **Good news for children already hit:** right after the loss the old entry still lies untouched in the second store (`palabra-keep` → `copies` → `over|…`), only nobody looks there any more. A repair can find it and take the richer of the two. It must come before the next full phone: then `fill()` deletes it.
- **Also affected:** 2, 15 and 17; every name that `lay()` can move: save, words, rewards, all four players, PIN.
- **Permanent test:** second store with real progress in it, answering after 0/1/2/4 s and never; play one game; everything must be there after the next quick start.

### 2. The advanced child is treated as new, and starting again overwrites his copies (critical, data loss)

- **A real child:** the title page asks "boy or girl". He taps, as any child would. His old game is replaced.
- **Steps (`fullslow`):** save in the second store, answer after 2 s → title page → choose → play → quick start again. **After:** coins 0, road 0; the copies `now` and today's hold the new, empty game. `wipeslow`: the same after the browser cleared the small store. `conflict`: the save lies only in the second store but `familia.more` is "0" (which finding 1 leaves behind) → coins 0.
- **Frequency:** every run. **Evidence:** `fullslow-1-title.png`, `fullslow-2-after.png`.
- **Where:** `box.ts` `fill()`, `keep.ts` `copyNow()`/`recover()`, `QuestApp.tsx` Title `onStart` (sets `stage = 0`).
- **Repair:** as in 1. In addition a copy of an almost empty game must never replace a much richer `now`/today copy; keep the richer one under its own name and offer it on the title page ("Continue as …?").
- **Permanent test:** the same matrix, plus: after "new game" by mistake the old copy is still in the list.

### 3. One damaged entry gives a dark page for good (critical, blocked)

- **A real child:** he opens the game and sees nothing but dark blue, every day, although his whole progress lies in yesterday's copy.
- **Steps:** one of these in an otherwise whole save: a word card `null`; `last: null`; an owed chest `null`; the weeks or days of the rewards `null`; a road number that is not whole (9.5). Open.
- **Result:** the page stays empty, also at the next starts (`copyhelps`: 0 of 3 starts recover although a whole copy exists).
- **Frequency:** every run, for each of these values. I damaged the entries on purpose; how often a phone does this by itself is not known. **Evidence:** `null-card-dark-page.png`, `damaged-null-card.png`, `damaged-last-null.png`, `damaged-engage-pending2.png`, `damaged-engage-days.png`.
- **Where:** `src/quest/store.ts` `M()` (`c.last` of a null card), `loop.ts:35`, `map.ts`, `hub.ts`; `keep.ts` `recoverOne()` calls an entry whole when it parses and is an object. There is no error boundary anywhere in `src`.
- **Repair:** one function per entry that checks and repairs the shape when it is read (drop a null card, numbers that are numbers, known tiers 0–8, lists that are lists); if it cannot be repaired, take the newest whole copy. Around the app an error boundary with two large pictures: "try again" and "open yesterday's copy".
- **Permanent test:** the table in `damaged.cjs` (about 65 damaged saves): the page is never empty, and a game can be played.

### 4. An update that arrives in pieces (high, blocked)

- **A real child:** he opens the game while the new version is being uploaded, or in a train. Dark page. It stays dark when everything is fine again, until somebody loads the page anew.
- **Steps and results:** program file missing for 25 s (`half`) → after 3 automatic reloads a dark page without text for good; missing for 3 s → recovers. Half of the update loaded, then no signal (`halfway`) → the game opens, but a road shows a turning circle for 25 s and does not open; with the browser's own cache cleared as well → dark page, although the complete old version is in the cache.
- **Frequency:** every run. **Evidence:** `half-upload.png`, `half-update-cache.png`, `half-update-nocache.png`.
- **Where:** `quest.html` lines 6–9 (three tries, then nothing), `scripts/pwa/sw.js` `first()` (stores a new "/" although its files are not all there).
- **Repair:** keep the new page in the cache only together with all its files (it already happens in `install`; `first()` must not write "/" of another build). When the three tries are used up, show a picture with a large "again" button and go on trying slowly. Upload the files first and the page last.
- **Permanent test:** program file missing for 3, 25 and 60 s: afterwards the game opens by itself.

### 5. The old program comes back without signal (high, wrong player possible)

- **A real child:** today he plays the new version at home. In the car, without signal, the version of last week opens and writes over his save. With a version from before several players, the second child even plays as the first (boy with 5555 coins instead of his own 77).
- **Steps:** installed old version → update on a line slower than 2.5 s → play online (new program) → no signal → open.
- **Frequency:** every run, from both older versions tried. **Evidence:** `old-program-again-v06.png`, `old-program-again-v07.png`.
- **Where:** `scripts/pwa/sw.js` `first()`: `caches.match(url)` searches all caches, the oldest first; the previous shell is kept on purpose.
- **Repair:** look for "/" in this build's own cache first, then in the newest other one. Write the version number of the save format into the save; an older program that sees a newer number must not write.
- **Permanent test:** as in the steps; the build number shown without signal must be the newest one that was ever complete.

### 6. Two windows on a full phone (high, data loss)

- **Steps:** full small store; window A buys and wins (coins 9000, sword); window B, opened earlier, saves. **After:** coins 9000 → 4321, sword gone. With room in the small store: ok.
- **Frequency:** every run. **Where:** `store.ts`/`keep.ts`: the protection listens to the `storage` event, which does not exist for IndexedDB, and covers only the save and the words, not the rewards (`engagetabs`, finding 9).
- **Related, not repairable afterwards:** a window still open from the version before several players (v06) next to today's program: coins 8888 → 1008, road 14 → 13 (`updates: twotabs`). That old program has no protection. With v07 it is ok.
- **Repair:** a counter in every entry, compared before writing, plus a `BroadcastChannel` message for both stores; or one writing window at a time (`navigator.locks`).
- **Permanent test:** `players.cjs`-like, with a full store and with rewards.

### 7. Unlimited daily gifts by the clock (high, exploitable)

- **Steps:** clock 3 days on → open → gift; clock back → open; repeat. **Ten rounds in 65 s:** 10 gifts, coins 1007 → 1107, days 5 → 15, chests 1 → 3. No end.
- **Frequency:** every run. **Where:** `engage/daily.ts` `visit()`: when the stored day is more than 2 days ahead it is set back to today, which makes the next jump count again.
- **Repair:** keep the highest day that ever brought a gift, and forgive a wrong clock without re-arming: after setting back, gifts begin again only when a day is *really* new (for example at most one more gift than days passed since the first visit).
- **Also affected:** chests of every 7th day, the word of the day, weeks in a row. **Permanent test:** ten jumps give at most one gift. The existing `clock.cjs` tries one jump of one day and passes.

### 8. A wrong clock pushes out all real copies (high, protection lost)

- **Steps:** eight evenings with the clock in 2037, then the right date. **After:** all 8 places hold dates of 2037; new real days are deleted at once because they sort first. 0 real days kept.
- **Frequency:** every run. **Where:** `keep.ts` `copyNow()`: `sort().slice(0, -DAYS)`.
- **Repair:** number the copies in the order they were made (or drop those with a date in the future first). **Permanent test:** as in the steps; the last 8 *made* copies stay.

### 9. The parents' limit does not hold (high, protection bypassed)

- **Steps A:** limit 20 min reached → "¿Quién juega?" → new player → no limit at all. **Steps B:** a second window opened before the limit was set saves its rewards → the limit is gone. **C:** the rest page can be closed with "Descansar" and a game started at once.
- **Frequency:** every run. **Evidence:** `parents-limit.png`, `limit-reached.png`.
- **Where:** `engage/state.ts` (`parent.limitMin` belongs to a player, only the PIN to the phone), `EngageUI.tsx` `limitReached()`.
- **Repair:** limit and league switch belong to the phone, like the PIN, in an entry of their own; count the minutes of all players of that day, or ask for the PIN when a new player is made after the limit. Whether C is intended is the owner's decision.
- **Permanent test:** limit set → new player → limit is still there.

### 10. One failed request silences the whole visit (high)

- **A real child:** he opens the game in a lift. The line is back two seconds later. No word is spoken the whole evening; in the first lesson there are questions that can only be answered by ear.
- **Steps:** `/voice-clips/manifest.json` answers 503 once, or is cut off once; everything else is fine. First lesson. **Result:** 0 recordings played; after loading the page again they play.
- **Frequency:** every run, both kinds. **Where:** `src/lib/voice.ts` `loadClips()` (line 213): `clipManifestState = "failed"` is final. The later request in `ahead.ts` succeeds but nobody uses it.
- **Repair:** after a failure go back to "idle" and try again (1, 3, 10 s, on `online`, and at the next word). Keep the last good list. **Permanent test:** the list fails once: at least one recording in the first lesson.

### 11. A question by ear without its recording has no way out except luck (medium)

- **A real child:** five pictures and a loudspeaker. He taps the loudspeaker: silence. The asked word is written nowhere. He guesses; each wrong guess adds a question.
- **Steps:** first lesson with recordings that hang, or opened for one second with signal and then none. **Result:** the first lesson not finished after 150 s; a later lesson not finished after 100 s. With recordings that *fail* at once: finished after 63 s by luck. No wrong answers are stored against the child (checked: 0).
- **Frequency:** depends on the guesses; the missing word was there every time. **Evidence:** `nosound-hangs.png`, `offline-lesson-1s.png`.
- **Where:** `src/quest/Meet.tsx`, phase "find".
- **Repair:** if no recording really started within about 3 s, or the loudspeaker was tapped twice without sound, write the word under the loudspeaker (the owner's teaching order is kept as soon as there is sound). Do not add questions for answers given without sound. **Permanent test:** all recordings hang: the word is written, and the lesson ends in under 60 s.

### 12. Promised armor never arrives (medium, reward lost)

- **Steps:** (a) the chest of the 7th day contains armor (about 1 in 10); (b) the last word of a stop's set is learned in a game, whose reward is armor. **Result:** the page shows the gift ("+1"), the armor stays as it was, also after the next start.
- **Frequency:** every run with a fixed draw. **Evidence:** `daily-chest-armor.png`.
- **Where:** `QuestApp.tsx`: `giveGear()` (559) is called only when a chest page is closed (856); `goHub`/`visit` look only at `chest.length`; `settle` (268) keeps only rewards of the type "chest". `director.ts` `checkSet` returns the armor to nobody.
- **Repair:** one function that carries out *every* kind of reward, used by all sources; what was not yet handed over is stored as owed. **Permanent test:** for each source and each kind: owned before + 1 = after.

### 13. The camp chest disappears (medium, reward lost)

- **Steps:** bar at 88.5 of 90 → answers in a game fill it (answers given by the hook) → leave with the visible X, or the phone dies. **After:** miles 2.5, no chest, none owed.
- **Frequency:** every run. **Where:** `director.ts` keeps `ctx.grants` only in memory; `rewards.ts:104` has already taken the 90 miles away.
- **Repair:** write the owed chest together with the miles. **Permanent test:** leave and kill right after the bar fills: a chest is owed.

### 14. The former child's copy is offered to the new one (medium, privacy and mix-up)

- **Steps:** erase player 2 → a new child takes place 2 → parents' page, "open a copy": the list shows the former child (60 words, 2014 coins). One tap gives his game to the new child.
- **Frequency:** every run. **Evidence:** `copies-of-the-former-player.png`. **Where:** `keep.ts` `erase()`, copies carry only the number of the place. **Repair:** an id for each child, not for each place; offer only his own. **Permanent test:** new child in an erased place: empty list.

### 15. Erased progress returns (medium)

- **Steps:** second store answers after 2 s; erase; open again. **After:** the erased game is back. **Frequency:** every run. **Where:** `keep.ts` `erase()`, `box.ts` `drop()`. **Repair:** first write a small mark "erased at …" and honour it in `fill()`/`recover()`. **Permanent test:** erase with a slow and a silent second store.

### 16. A page without a way out while pictures load (medium)

- **Steps:** each picture takes 1 / 3 / 8 / 20 s; start the lesson of a stop. **Result:** the first word after 2.4 / 9.4 / 12.3 / 12.2 s. During that time the map is shown without any button, circle or word. Nothing reacts.
- **Frequency:** every run. **Evidence:** `waiting-for-pictures.png`. **Where:** the lesson waits for its sheets, `src/quest/pictos.ts` (two tries of 6 s). **Repair:** open the lesson at once with its X and a moving picture; show the word as text after about 2 s (that way already exists for missing pictures). **Permanent test:** pictures of 8 s: a button or a waiting sign after 1 s.

### 17. Four finished players do not fit (medium, leads to 1 and 2)

- **Measured:** a player with 5,000 words needs about 1,673 KB. With four of them Chromium refused two entries of the fourth; they went to the second store. No foreign data, no full phone needed. **Frequency:** every run. **Where:** the shape of the word cards in `store.ts` and of the word diary in `engage/state.ts`. **Repair:** 1 first; then a shorter form for cards. **Permanent test:** four players with 5,000 words.

### 18. No room for the new cache: the old program for ever (medium)

- **Steps:** the caches of the phone are full (writing refused), a new version is out, the line is good. **After:** old program at 4 of 4 starts. **Where:** `sw.js` `first()`: `await c.put` stands inside the `try`; when it fails, the good answer is thrown away and the old copy served. **Repair:** answer with `r`, store on the side and ignore a refusal. **Permanent test:** `cache.put` refused: the new build number runs.

### 19. Golden hour for a year, weeks in a row lost (medium)

- **Golden:** clock a year ahead, golden hour won, clock back → twice the reward for a year (the counter shows 31536175 s, `golden-year.png`). `rewards.ts` 28, 77, 89: accept at most the length of one golden hour from now.
- **Weeks:** one visit 30 days ahead, back again → 9 weeks in a row become 1 and stay 1. `daily.ts` `visit()`: when the date is forgiven, the weeks must be put back as well.
- **Frequency:** every run. **Permanent test:** both.

### 20. Damaged rewards or armor: parts do not open (medium)

The page opens, but: `stars: null` → error; armor tier 99, −1 or 2.5 → armory page empty; `album: null` or a null in it → album empty and answers fail; league without rivals → no game can be started; badges or records `null` → answers fail; miles of 1e9 → stack overflow in `addMiles` (`rewards.ts:104`, a `while` that takes 90 at a time). A save without its pilgrim (gender) leads to the title page of a new player. 50 checks of damaged saves are fine, 17 are not (3 and 20 together; one of them, a save cut off with no copy anywhere, cannot be helped). **Evidence:** `damaged-*.png`. Repair and test as in 3.

### 21. Rewards are written in several steps (low)

`prefix.cjs` ends the phone after *every single write* of seven transactions. Purchase of armor and of bread: one write, always all or nothing. The others:

| Transaction | Writes | Dies after write | Result instead of all or nothing |
|---|---|---|---|
| Daily gift | 6 | 3 | gift twice (coins 920 instead of 910) |
| Exam | 5 | 2 | 9 coins, but the passed exam is not stored |
| Game won | 6 | 1–2 | coins, but the chest is not owed |
| Road won | 5 | 2–4 | 952 instead of 967 coins |
| Chest | 8 | 3–4 | one tier of armor too many |

These writes lie 1–20 ms apart (measured), so this is rare in life. Ordinary kills at 0–900 ms never hit it. **Repair:** collect all changes of one event and write each entry once, the owed reward first; or give each reward a number that is taken only once. **Permanent test:** `prefix.cjs`.

### 22.–25. Low

- **22 Bread:** eaten when the game opens; the phone dies 0.5 s later → bread gone, nothing gained. Perhaps intended. `bag.ts`; count it when the first answer is given.
- **23 Older window:** after a change in window B, window A shows 169 words and 1507 coins although 50 and 2000 are stored, with no notice until it is touched. Two windows with "new player" both take place 2, the animal of the first is replaced (`players.ts` `newPlayer`, which reads and writes without a check).
- **24 Pictures held:** in one visit of 40 games and roads the picture objects held grow 318 → 579 (decoded size at most 231 → 468 MB), listeners 876 → 1399, heap 21 → 27 MB. Frame times on the map stay the same (17 ms). It is a cache without a limit rather than a leak of pages; on a phone with 2–3 GB it could make the browser throw the page away. Not proven on a phone.
- **25 PIN:** the "?" on the PIN page sets a new PIN after one multiplication: a child who can multiply gets in. 25 wrong PINs in a row stay outside, but there is no pause.

---

## 3. What held

- **First ten minutes:** two fingers on both pilgrims, five taps on "begin", death at 0/250/1200 ms; death twice in each phase of the first lesson; five wrong answers, two fingers on two answers; turning and hiding all the time; finger held through a step; lesson left 20 times at different moments; death 0/300/1200 ms after the first road was won and again after the first reward. Undisturbed: 19 s with a child who hears well.
- **Accounts:** daily gift, armor, games, roads, exam, one and two owed chests: right after death at 0–900 ms (see 21 for the rest). Up to 0.6 s of answers can be lost.
- **Players:** 12 changes; sleeping players keep every byte. Four different suits of armor. Chest owed across a change. Purchase and change at once with a slow store. Two players at once. Erase stopped halfway. PINs of three players.
- **Storage:** nearly full, full, both stores refused (the player is told), one of three entries refused, a write taken back at the end of the transaction, `localStorage` forbidden altogether, room again afterwards.
- **Old saves:** real saves from six older programs (14 December on), partly, nearly and fully finished journeys: no word, coin, stop or armor lost. Update during lesson, game, armory, exam, road and settings: ok.
- **Line:** all pictures missing, cut off or replaced by a web page: the lesson goes on and no card gives the asked word away. A third of all files failing (two seeds), 1.5 s delay, both together. Signal lost before a purchase, a road and an exam, in a game, in the palace and in the Celestial City (524–642 files were in the caches; each scenario prints what was asked for in vain).
- **Faults together:** 65 combinations that contain every pair of 7 conditions, 12 three-way cases of the assignment, random chains of 25 actions with a check after each one. No new loss beyond the findings above.
- **Speed:** processor slowed 4 times, two rounds each: fresh, advanced, 5,000 words, full armor. Start 0.65–0.8 s, no standstill above 133 ms in a game, touch to picture 50–290 ms, no error. 5,000 words cost a little (16 instead of 3 slow frames in 5 s). 30 changes of player: always right, not slower. No conclusion about real phones: this container draws without a graphics card.

---

## 4. The existing tests, tested

`mislead.cjs` runs the existing checks **unchanged** against a program that is broken on purpose (only in the answers of its own server) or whose fault is proven above. A check misleads if it still ends with code 0.

| Check | What was broken or is known to be wrong | Result |
|---|---|---|
| `silent-lesson.cjs` | No list of recordings: **the whole game has no voice** | Says "ok, sound as usual" in every case |
| `clock.cjs` | Unlimited gifts (finding 7) | code 0; tries one jump of one day |
| `keep.cjs` | Words lost by a late second store (finding 1) | code 0, "0 with something to look at" |
| `players.cjs` | Player 2 always gets foreign armor written into his save | code 0, "0 bad" |
| `helping-hand.cjs` | The extra heart after a loss never comes | prints "55 games, 55 without the help", code 0 |
| `memory.cjs` | 8 MB more every second, never given back | prints the numbers, no limit, code 0 |
| `dark-page.cjs` | The program file is missing for good, the page stays dark | prints "game there: false", code 0 |

Two more things seen while running them:

- `silent-lesson.cjs` with an `ONLY=` that fits no case checks nothing and ends with 0.
- `memory.cjs` starts games with the hook `play()` straight after a road. Some of them then throw (`reading 'id'` in `round`, `engine.ts:584`) and never start; the check prints that and passes, so it measures fewer games than it seems to. A child cannot get there: after leaving or winning a road, exam, games and adventure start normally with the visible controls (looked at for each).

By reading, not run:

- `pwa.cjs`: ends with `process.exit(0)` also when `bad > 0`. Its server sends `no-cache` for everything, so stale files cannot appear, and it never makes the line slow (finding 5).
- `full-phone.cjs`: leaves out a browser that is not installed and still ends with 0. The second store is either quick or absent, never late (findings 1, 2); the same holds for `keep.cjs`.
- `players.cjs`: "gets back his own" compares only pilgrim and coins.
- `family-year.cjs`, `road-walk.cjs`: replace clock and audio. `silent-lesson.cjs`, `no-signal.cjs` and `family/phone.cjs` read the answer from the page (`data-now`); a child without sound cannot (finding 11).
- `family/ledger.cjs`: repeats the program's own arithmetic and reads only localStorage; what lies in the second store looks like zero.
- `family/network.cjs`, `family/earned.cjs`: print numbers but have no pass or fail.

---

## 5. The runs

Before the repairs: one whole round, and a second one of clock-rewards, damaged, players, storage, transactions and updates with the same result (`docs/test-evidence-4/before/`). After the repairs: upright (393×750), sideways (741×323) and on a small phone (360×640) together with the changes of the other three workers; see the repair report.

---

## 6. Not tested, or open

- **Safari/WebKit, iPhone, Android, a real installed app.** The store of Safari is smaller and its IndexedDB is known for late answers; findings 1, 2 and 17 matter most there. This needs a real iPhone.
- **Sudden end** was a crash of the page's process, not a flat battery: the browser itself stayed alive and could still hand its last writes to the disk.
- **Service worker** only on `localhost`, with pages made from real older builds.
- **First three stops only in part by hand:** lesson and first steps of the first road used visible controls; roads were then finished by the test hook, because walking and winning whole roads was already done in the family year. The lost camp chest (13) was shown with answers from the hook.
- **Read, not run:** `settle` replaces the list of owed chests (`QuestApp.tsx:271`) instead of adding to it; death between the copy into the second store and the removal of the small entry lets the older small entry win (`box.ts` `move`/`fill`); a picture sheet is given up for the visit after two failures (until the phone reports "online").
- **Only by the test hook:** the armory opened over a running road, held sideways, draws nothing (negative radius, `armoryStage.ts:62`). No visible way leads there.
- Intermittent: the first version of my child answered late questions with the previous word, which made the lesson look up to 144 s long. That was the test's fault and is repaired; no unexplained case is left.
