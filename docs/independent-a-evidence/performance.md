# Repeated-session observations

One separate Chromium context per build on the same host and port, 393×750. Run `node scripts/inspect/independent-a/profile.mjs` against each production build with QUEST_URL set. Seed 74. Twelve cycles of practice, Conecta, blur, reward card, hub and an awaited backup. Four cycles per sample. Service workers blocked to isolate app behavior. Forced collection before heap and DOM counters. These are diagnostic samples, not a phone benchmark.

| Measurement | Original 3dc5ed898a | First 424d9934eb | Final a86f251abc |
|---|---|---|---|
| Heap MB after 4 / 8 / 12 cycles | 16.5 / 18.5 / 18.8 | 16.5 / 18.4 / 18.8 | 16.5 / 18.1 / 18.7 |
| Documents / nodes / JS listeners at all three samples | 1 / 552 / 245 | 1 / 552 / 245 | 1 / 552 / 245 |
| Frame interval 95th percentile in ms by block | 150 / 17 / 17 | 50 / 17 / 17 | 67 / 17 / 17 |
| Longest interval in ms by block | 483 / 33 / 33 | 283 / 33 / 50 | 233 / 67 / 50 |
| Median / slowest backup in ms, 12 observations | 2 / 10 | 3 / 38 | 3 / 22 |
| Requests per block | 104 / 6 / 4 | 102 / 5 / 5 | 104 / 9 / 6 |
| Final serialized local characters | 77,442 | 77,520 | 77,455 |
| Outstanding deadline timers after 60 finished reads | 60 | 0 | 0 |

Storage held the same preallocated reserve in the three profiles. The first block includes loading and populated caches. Frame spikes and backup times varied under CPU load. There is no measured basis here to promise an FPS or save-speed improvement. Request counts dropped after warmup, heap growth slowed and there was no growing DOM or listener count. The timer reduction is deterministic. It removes retained closures and unnecessary wakeups without changing the timeout for a real stall. The timer probe also passed in WebKit.

The delivery tests use a separate 308 MB production reference. A long-lived developer checkout could otherwise retain every past build. The runner now marks reused references and prunes its old generated copies after two days without use on the next build. The disposable delivery probe covers expiration alongside current, stale and mixed builds. No gameplay rendering, art, voice quality, effects or level difficulty was reduced.
