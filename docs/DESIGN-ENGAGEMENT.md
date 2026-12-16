# Engagement layer — how the owner's "File 2: The Ecosystem Engine" is built into Palabra

Source: the owner's spec (`A2.md`, "Palabra Engagement — File 2"). Goal: make learning pull the player back voluntarily — more fun, never compulsion.
Everything lives in `src/quest/engage/` (pure logic, tested by `bun scripts/sim-engage.ts`) plus one UI file `src/quest/EngageUI.tsx`. **Games are untouched**: they keep calling `ctx.answer / ctx.round / finish`; the layer listens at `Session.answer()` and `finish` (the "Engine API" of Part H, wired where the games already report).

## The six jobs → where they live
| Job | Module | What the player sees |
|---|---|---|
| 1 Cue | `director.ts` exit hook, `league.ts` rival gap | End screen always names the next almost-reached thing, with a number |
| 2 Uncertainty | `rewards.ts` (drops, chests, golden hour), `surprise.ts` | Card drops (25 %, guaranteed by the 6th), chests, golden hour, visitors |
| 3 Progress | `rewards.ts` miles, `mastery.ts` states | One shared currency ("millas") + camp chest bar; word states only go up |
| 4 Personalisation | `srs.ts` (kept) + warm-up | Words picked by the learning engine; first minute = confidence words only |
| 5 Social proof | `league.ts` ghosts, windowed board | Little pilgrims ahead/behind on the road and in the weekly league |
| 6 Investment | album, showcase, titles, gear | Word album with silhouettes, shelf of 6, titles |

## Decisions where the spec meets what already existed
1. **Scheduler stays our Leitner/priority engine (`srs.ts`), not SM-2.** The spec's own acceptance test ("a missed word returns in an easier mechanic without a quiz") and the owner's rule ("missed words keep returning until passed") are already what `plan()` does, and it was stress-tested (`docs/DESIGN-LEARNING-ENGINE.md`). From the spec we ADD: the 6-state *display* ladder (unseen→seen→learning→known→mastered→golden), the **warm-up rule** (first 60 s of a game session: no trouble/overdue ambush, confidence words first), and confidence/wildcard slots.
2. **"Mastery never decreases."** The *scheduler* may still lower a box after a miss (that is how forgetting is repaired), but what the player *sees* — album state, counts, badges — is the **peak** state ever reached (`pk`), so progress never visibly goes backward.
3. **Streaks — owner's decision (2026-12-16): "semanas seguidas" resets after a missed week.** The spec forbids loss-based streaks; the owner chose one anyway, in its gentlest form: it counts WEEKS (any single day played in a calendar week keeps it alive, so a missed day costs nothing), it resets only after a whole week is missed, a chest comes every 4th week, and nothing else is ever lost (cards, miles, ink, states, days played only grow). The old per-day "días seguidos" counter is gone. The daily gift still scales with words learned this week, not with the streak.
4. **Miles vs. unlocking.** The spec lets miles unlock stops. Palabra's owner rule is that the road opens by *learning the station's words* (`canTravelOn`) — kept. Miles instead fill a **camp chest bar**; the next-stop cue is the learning gate ("N words to go"). Both numbers appear in the exit hook. (Nothing is ever locked that was earned.)
5. **Chest gear** reuses the existing armor forge (`gift()` / `setForge`); the old "perfect game → chest" rule is replaced by the spec's milestones (first clear of a level, personal best, camp bar full) plus the pity-timer drops. Armor still only helps PLAY, never mastery.
6. **Competition = local only.** Spec Phase 3 needs profiles/sync. Built now: weekly league of 10 with **ghost pilgrims**, windowed board (podium + 2 ahead + 1 behind, never last), named rival, daily point cap, tiers Bronce→Celestial, promotion/relegation at week reset, improvement stat, showcase + titles. **Deferred (needs multi-profile + sync):** family league, class groups, helper points, rival races. Tracked in the bible.
7. **Parent layer**: PIN-gated panel: competition on/off, ghosts on/off, session limit (gentle "camp" ending), weekly report listing the actual words, data export/erase. No notifications to the player, ever.
8. **Voice rule.** Every visible Spanish phrase is a fixed string in `spoken.ts` (→ clips). Numbers are shown in separate elements (not speakable), never inside a spoken sentence. New lines need the next Colab batch.
9. **Audience.** The spec says "child"; the owner wants adult-friendly too. All safeguards (no chat, no strangers, no loss, no shaming, no purchases) apply to everyone.

## Hard rules enforced in code (and by `sim-engage.ts`)
No purchases · no streak loss · no stranger contact or free text · no notifications · rewards only from playing/understanding · lowest rank never sees "last" · points capped per day · turning competition off leaves a complete game.

## Phases (spec Part K)
- **Phase 1 (this build):** event log, mastery states, album + silhouettes + ink, miles + camp bar, chest + pity, exit hook, first-60-seconds guaranteed card/chest.
- **Phase 2 (this build):** daily gift, word of the day, featured rotation, surprise visitors, warm-up personalisation, parent report.
- **Phase 3 (partly):** ghost league, windowed board, rival, showcase, podium, titles. Family/class/helper/rival races deferred.
- **Phase 4/5:** golden words, set bonuses, A/B flags (config-only), game-integration checklist for new games.

Tuning lives in ONE file: `src/quest/engage/config.ts`.

## Status (2026-12-15)
Built and tested: event log; mastery ladder (peak-only display); album + silhouettes + ink crafting; drops with pity timer (guaranteed by the 6th); chests (60/25/10/5) with cue-then-reveal; golden hour (~1 in 40 sessions); miles + camp chest bar; first-minute guaranteed card + first-clear chest; exit hook with a number on every end screen; daily gift (days played, no streak loss) + word of the day + featured rotation (×2 miles); five visitors; weekly ghost league with windowed board, rival, daily cap, tiers, improvement stat, titles/shelf; warm-up rule in `plan()`; parent panel (PIN, competition/ghost toggles, daily limit, weekly report with the actual words, data export/erase); local analytics log. Tests: `bun scripts/sim-engage.ts` (33 checks, all pass), `bun scripts/sim-srs.ts`, headless play-through, `scripts/ui-audit.cjs` (extended to open every new screen).
**Not built yet (needs multi-profile/sync, or is later-phase):** family league, class/church groups, helper points & gift words, rival races, cross-game gear effects (F4), A/B flag UI (config override via `localStorage["palabra.quest.cfg"]` works), weekly report emailed to parents (never pushed to the player; export is manual), podium scene on the map, ghost pilgrims walking ON the road map (they exist in the league only), session-limit "camp" ending is a panel after a game (never mid-game).
**Spec tests (Part L) status:** 2 pity ✔ · 3 hook number ✔ · 4 first card/chest + map ✔ · 5 absence loses nothing ✔ · 6 lowest rank sees rival, not last ✔ · 7 daily cap ✔ (cap proven; "25 %" holds only when both players reach ≥ ~80 % of the cap) · 8 competition off = complete game ✔ (UI hides it; nothing depends on it) · 9 parent report lists real words ✔ · 10 analytics questions: words/week ✔, voluntary sessions ✔, retention/bottom-quartile need many players (single-device build logs the raw events only) · 1 missed word re-served in another game ≤2 sessions: guaranteed by `plan()` (failed words return within minutes), not separately asserted per mechanic.
Voice: 110 new UI lines have Kokoro drafts; they need the next small F5 Colab batch with B's lines.
