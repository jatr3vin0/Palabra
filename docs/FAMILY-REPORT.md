# A family on three phones

Field evidence in progress. The independent journeys started on `01af6d6ba`, static build `599f6c1e99`. Once profiles arrived I merged `origin/path-link` at `c7ee29290` into `codex-family` as `ab38eee2e` and built `c05c8185b1` separately. Results below distinguish the two. Only tests, evidence and this report are mine. No game repairs.

## Confirmed failures on the build with profiles

Each row in the sheet reads from left to right. Each case was repeated at normal speed with a real browser clock in three new, disposable contexts. The tests fill only unrelated keys in localStorage on the test origin. They never write a hero, a result or a word. These are origin quota tests. They do not establish what happens when an iPhone's entire disk is full.

![Before, action and return for four normal-time failures](../scripts/inspect/family/evidence/pressure.jpg)

1. **The first session silently vanishes.** Row 1, `prove.cjs full`, 3/3. Before a first visit fill this origin to quota (5,242,408 test characters). Start the girl, complete right, left, jump and open, then reload on *gira*. The character chooser returns. No saved hero, controls flag or mastery record survived. The reserve never fit. `src/quest/keep.ts:37–42` returns false after fallback writes fail. `src/quest/store.ts:71,494–495` discards the result. Existing full-year save loss is unproven.
2. **Parents are told nothing when a new PIN fails to save.** Row 2, `prove.cjs full-pin`, 3/3. Complete the opening controls, exit the lesson, tap Ajustes → Padres, answer the multiplication and enter three digits. Fill storage, enter the fourth digit and observe the weekly report. Close, reopen and return to Padres. The initial arithmetic setup appears again. No phone PIN survived. `src/quest/players.ts:16,65` discards a failed write and `src/quest/EngageUI.tsx:393` immediately opens the parent panel. The arithmetic check still protects it.
3. **A second child can get a dead button.** Row 3, `prove.cjs full-sign`, 3/3. From the first player's map tap Ajustes → ¿Quién juega? → +. Fill storage with the animal choices open (5,174,664–5,174,688 characters). Tap the cat. After 2.4 seconds the same grid remains, without an error. Reload and only the original hero is available. `src/quest/players.ts:50–53` returns zero on the failed sign write and `src/quest/WhoPlays.tsx:55` has no response for zero.
4. **An offline nonreader loses the picture.** [All three phones](../scripts/inspect/family/evidence/network.jpg), 3/3. Row 4, `network.cjs`. Delay art responses by 1.75 seconds. Complete the controls, leave on the next word, close, cut the connection on the server and reopen. Follow the arrow to resume. The game opened on all three phones. An uncached house became the word *casa* twice plus *house* ([detail from the baseline](../scripts/inspect/family/evidence/house.jpg)). The worker caches only fetched art (`scripts/pwa/sw.js:18–19,36–37`). After failed retries `src/quest/pictos.ts:94–103` rejects the cell and `src/quest/Meet.tsx:388,404,409` uses the word for both image and caption.

## What changed during the test

![A real reward survived reopening before an old tab wrote on the initial build](../scripts/inspect/family/evidence/old-tab.jpg)

**Baseline data loss, 3/3.** In `earned.cjs` leave the lesson after the controls, open another copy of the map and leave it idle. In the first tab finish path 1, double-tap the chest, close and reopen. Accept the pending reward and close. In the original idle tab change Ajustes → Voz lenta, close and open the game again. Top to bottom, Android lost 74 coins, SE lost 76 and Pro Max lost 74. Each lost one star and returned from stop 1 to 0. Android also lost seven recorded correct answers and the chest counter. The initial control reopen kept the win. At `01af6d6ba`, `src/quest/store.ts:483–494` wrote the stale save wholesale. `src/quest/store.ts:79–90` and `src/quest/engage/state.ts:74–90,96–97` could flush stale word and reward caches on page hide. A valid older save did not trigger corruption recovery.

**Retest with the new guard, 3/3 wins preserved.** Repeat the same steps. The old tab reloads before a settings change. Reopen settings, change voice speed and close it. The final map kept 74, 74 and 76 coins respectively, one star, one chest and the recorded answers. Double-tapping the chest never created a second reward in these trials.

![Same steps on the merged build](../scripts/inspect/family/evidence/current-tab.jpg)

![The new build kept the PIN and both sound switches](../scripts/inspect/family/evidence/kept.jpg)

**Two earlier failures no longer reproduced, 3/3 controls each.** [Baseline pictures](../scripts/inspect/family/evidence/normal.jpg), rows 2–3. With two map tabs, set a PIN in the first, close it before navigating away from the older tab, then reopen Padres. The old build asked for a new PIN (old `EngageUI.tsx:388` and engagement flush above). Reverse close order kept it. The merged version asked for the saved PIN. Also switch off effects in one tab, turn off music in the other, close the first and reload the second. Originally effects came back (`QuestApp.tsx:1022–1029`, cached save above). Both stayed off after the merge. The builder moved the PIN to phone storage and added a stale-tab guard in `src/quest/keep.ts:154–158`.

**Not proven.** A second character screen replacing completed controls in three attempts. Normal reload preserved controls three times. Playwright offline navigation failed internally in two WebKit runs, but disconnecting the actual server allowed all three to resume. No confirmed offline startup failure.

## Shared phone controls

**Separate heroes on both phones at normal speed.** Complete the two-tab win above. In Settings add the cat, choose the boy and play his four opening controls. Open the lion in another tab, switch to the boy's tab and toggle effects, then close both and reopen the cat. Each phone kept exactly 74 coins, one star and path 1 for the girl and zero coins, zero stars and the start for the boy. All four comparisons per phone matched the saved word records, hero, coins, route, stars, stops and gear. The word records were different between children. No one had earned armor. The pictures show the boy, the returning girl and the boy again.

![Android and Pro Max profile changes](../scripts/inspect/family/evidence/transfer.jpg)

**Not proven.** Whether two stale player pickers can create identical animal signs. After correcting the test's duplicated control selector, two runs timed out at character creation and one during navigation to the picker. No duplicate sign was observed. The test stops after the three attempts.

## Repeat

Serve each static build on its own localhost port. Set QUEST_URL to its root URL with trailing slash. From the matching repo root with Playwright installed, use a fresh evidence directory per run. The network case serves its own copy of dist-quest, optionally selected with BUILD. Review the recorded states, including unsuccessful attempts, rather than just process exit codes.

```sh
f=scripts/inspect/family
node "$f/prove.cjs" /tmp/proofs full full-pin full-sign shutdown settings
node "$f/network.cjs" /tmp/proofs
node "$f/earned.cjs" /tmp/proofs
node "$f/sheets.cjs" /tmp/proofs pressure kept earned net
TRANSFER=1 node "$f/earned.cjs" /tmp/transfer
node "$f/sheets.cjs" /tmp/transfer transfer
node "$f/twins.cjs" /tmp/proofs
node "$f/palm.cjs" /tmp/proofs
```
