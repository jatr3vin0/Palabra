# 14 · La Hondonada de los Tres Durmientes

## Findings and changes
- Give 25 Spanish targets priority over ambient speech. Add 70 short action prompts and feedback for incorrect choices.
- Signal when the clock accepts input.
- Display seconds of invisibility and restore mask pickup when it expires before either bed or the guard.
- Explain which control avoids swinging chains and add impact feedback on contact.
- Separate the quiet approach, box and key directions. Display key lift progress.
- Shorten the sleeper reset and keep repeated taps from resetting the countdown. Explain the return to grass.
- Show the captured acorn instead of a rock. Confirm the pickup and explain a missed catch.
- Stop drawing fallen acorns underground. Show the optional handoff and clear the item if the player skips delivery.
- Distinguish the climb, hook, release and landing prompts. Explain grip loss, an early release and a missed landing.
- Protect the quiet completion bonus from an unset hint count.

## Tests and limits
Regressions exercised mask expiry at all three targets and reacquisition, noise recovery, acorn delivery and bypass, an early release, clock timing and the main route. The contact suite covered 19 pendulums, two burrows, 236 coins, three shards, a ladder and chest. Both 25-seed suites, ten scripted profiles with guided recovery, passage, both replay orders, mobile controls, rotation, fallback rendering and type checks passed.

The 218 frames provide contact sheets and sampled challenge views. Audio capture uses separate Chromium utterances. It does not verify pronunciation by a native speaker, physical iPhone behavior or all possible timings.
