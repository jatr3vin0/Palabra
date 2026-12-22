# After the merge: profiles, sync, rival races, and the TrimUI Smart Pro S (owner's requests, 2026-12-16)

Owner decisions: do these ONLY after the 55 games + 40 paths are merged. Nothing here is started. The weeks-in-a-row streak is already built (see DESIGN-ENGAGEMENT.md §3).

## 1. Multiple profiles (prerequisite for family league, rival races, helper points)
Today the whole state is one device = one player (`palabra.quest.save/mastery/engage` in localStorage). Needed: a profile id prefixed onto each key, a profile picker, and per-profile parent permissions. Easy part. The hard part is SYNC.

## 2. Sync — the problem to solve before building profiles
Players will be on: phones (Wi-Fi/internet), and the TrimUI handheld (Wi-Fi/LAN/hotspot, no guaranteed internet). A family may be on ONE hotspot with no internet at all. So the design must work **offline-first, LAN-first**, internet optional.

| Option | How | Pros | Cons |
|---|---|---|---|
| A. Export/import file ("save code") | Profile → a small JSON file or QR/short code; import on another device (SD card for the handheld) | Works everywhere, no network, no server, no privacy risk; matches FAT32 SD card | Manual; not live; rival races only "asynchronous by hand" |
| B. Local peer sync on the same Wi-Fi/hotspot | One device (phone or handheld) acts as a tiny local host; others connect by a 6-digit code on the same network (WebRTC data channel or WebSocket) | Live league/rival races on a hotspot with no internet; no account | Browsers need a secure origin for some APIs; handheld support unknown; more engineering |
| C. Cloud account (internet) | Small backend, per-family account, sync deltas | Works across homes | Costs money to run, accounts + child privacy law (COPPA/GDPR-K), the opposite of the spec's "no account" rule |
| D. Hybrid (recommended to test first) | State is already an **append-only event log** (`engage/state.ts` `track()`); merge two devices by exchanging events (CRDT-style: last-write-wins per word, max for peak states, sum for miles/days). Transport = A first (file/QR), B later, C only if the owner wants cross-home | One merge rule serves all transports; nothing is ever lost (peak-only ladder merges by max) | Needs the event log extended to cover all state |

Rival races (async, same featured game, compare scores) fit A/D immediately: each device exports its best score for today's featured game; the other imports it as a ghost. Live races need B.
Merge rules already friendly to sync: mastery peak = max; cards collected = union; ink/miles = per-device counters summed via events; league points = per-device then summed under the daily cap; streak = union of played weeks.
Open questions for the owner: (1) same family only, or friends in other homes? (2) is internet allowed on the handheld? (3) who is the "host" when no internet (the parent's phone?).

## 3. TrimUI Smart Pro S (handheld) — what is known and not
Researched facts (public sources, not tested on a device): runs Linux; ships with a stock launcher that reads an `Apps` folder on the SD card; custom firmwares (CrossMixOS, KNULLI, muOS, ArkOS, ROCKNIX) and **PortMaster** can run native Linux ports; the Smart Pro manual says to format the SD card FAT32. **Not found:** any official way to run a web/HTML5 app, or how the Smart Pro S maps its buttons for apps.
Palabra today is a web app (canvas + React). Ways to run it on the handheld, none verified: (a) a native wrapper (SDL2/LÖVE-style launcher embedding a web view or re-implementing the renderer), (b) a PortMaster-style package with an embedded browser engine, (c) a browser if the firmware has one. **First step is a 1-hour feasibility test on the real device** (copy `dist-quest` to the SD card — 207 MB, ~9.6k files, FAT32 is fine, no file near 4 GB — and see what launches).
**What the game builders CAN do now, whatever wrapper wins:** an input layer so every game works with a controller: D-pad = move, A = act/confirm, B = back, X = hint, Y = power-up, L/R = switch, Start = pause. The engine already abstracts input (`ctx.held(dir)`, `ctx.act`, `ctx.hint`, `ctx.solve`), so this is one mapping file + making every menu/panel focusable by D-pad, not per-game work. (Browsers also expose a standard Gamepad API, so the same layer works with Bluetooth controllers on phones.) Recommendation: tell the builders ONLY to (1) keep all controls going through the engine's input functions (no game reading raw pointer events for essential actions), and (2) make every button reachable by D-pad focus. Do NOT ask them to package for the handheld yet.
