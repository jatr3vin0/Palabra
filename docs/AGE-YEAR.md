# Five players on separate devices

This variant of the family-year runner follows one new save per screen from the opening lesson through day 365. It supplements the weekly shared-device family. The players are synthetic stress profiles. Their ages label assumptions about attention, mistakes and controls. These are not developmental norms.

| Profile | CSS viewport | Usual visit budget | Behaviour |
|---|---|---|---|
| 5 | 375 × 548 | 4–9 min | Nonreader, frequent slips, wandering and sudden exits |
| 7 | 1024 × 1366 | 7–14 min | Emerging reader, rotation, double taps and shop visits |
| 10 | 360 × 640 | 9–18 min | Reads most labels and often retries |
| 15 | 430 × 790 | 10–28 min | Less frequent visits, three scheduled breaks of 22, 34 and 21 days |
| Adult | 1366 × 768 | 12–20 min | Frequent, more precise play on a landscape touch viewport |

The visit budget is checked between activities. The last game can run over. Chromium accelerates the clock. It uses a voice timeline, real lessons and saves, and an assisted controller that can see the requested answer and game solution. It introduces mistakes using prior answers, days away and a separate error profile. It follows the suggested route and can select a station directly when no next button appears. It does not measure hearing, reading, understanding, enjoyment or device speed. No personal player history is needed.

## Reproduce

Serve an isolated quality build at a local URL ending in a slash. Keep the server and build unchanged for each player. Install the dependencies in quality/README.md. With the server running, use a fresh output folder.

```sh
export QUEST_URL=http://127.0.0.1:8160/
export OUT="$(mktemp -d)"
for who in D E F G H
do
  node -r ./quality/direct.cjs scripts/inspect/ages.cjs "$who" 365 >"$OUT/$who.log" 2>&1 || exit 1
done
bun scripts/inspect/ages-report.ts "$OUT"/[D-H].jsonl >"$OUT/report.json"
```

The five runs can also use separate processes. Only summarize after each log ends with END and each checkpoint has reached day 364 on its zero-based clock. Keep any reported faults and interrupted runs for diagnosis. The structured report checks completion separately against the saved 41 stops with three wins each and route index 40. Report first arrival at that threshold in one-based days. Winning the main route leaves optional levels, 3D campaigns and vocabulary practice available.

- Count encountered, learned and strong cards using the game's word bank, learned predicate and mastery threshold. Use the final stored cards. The report reads the local or IndexedDB entry and stops on conflicting copies. The older console summary includes partially prepared words and box counts.
- A clean delayed return is one word in one visit with a recorded success and no recorded miss after at least seven or thirty days since the last recorded answer. It requires a prior success. The two windows overlap. Corrections and multiple answers in one visit cannot establish first-try recall.
- A loss streak counts finished losses for the same road or game and level until a win there. Leaving early is tracked separately. Check whether a later win actually cleared the obstacle.
- Compare unexpected exits and reopens with ordinary visits. Check blur, hidden, page restoration, rotation and held input in the separate return-to-play, return-roads, worlds-flight and worlds-hold checks. These use browser events. A powered-off phone that discards a tab can only recover saved progress.
- Keep a real play check. With a new nonreader, watch whether the child can start without pointing, replay a clipped word, choose the picture after a pause, recover after a miss and find the same word later in a different context. Check the speaker, audio, controls and frame pacing on the target phones.
