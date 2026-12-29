/** A day without signal: does the phone fetch EXACTLY what the child will be asked? For every stop: whatever he knows by then, the voice and the painting of every word that the road, the next road and
 *  the games of both stops can bring must be on the list of src/quest/ahead.ts. (29 Dec 2026: a road ordered "cierra", the backpack before it asked for "cerrar", and only "cierra" was fetched: a question without a voice.)
 *  bun scripts/inspect/ahead-complete.ts */
import { readFileSync } from "node:fs";
let clock = Date.UTC(2026, 11, 29, 18); Date.now = () => clock;
const storage = new Map<string, string>(), manifest = readFileSync("public/voice-clips/manifest.json", "utf8"), nothing = () => {};
Object.assign(globalThis, { localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) }, window: globalThis, addEventListener: nothing, document: { addEventListener: nothing, visibilityState: "visible" }, BroadcastChannel: undefined,
  fetch: async (u: string) => /manifest\.json/.test(String(u)) ? new Response(manifest) : new Response("", { status: 404 }) });
const L = await import("../../src/quest/lesson"), st = await import("../../src/quest/store"), { STATIONS, STATION_COUNT, stationWords } = await import("../../src/quest/stations");
const { needs, old } = await import("../../src/quest/ahead"), voice = await import("../../src/lib/voice"), { picAddresses } = await import("../../src/quest/pictos"), { stationGames } = await import("../../src/quest/kits");
try { voice.primeVoice(); } catch { /* no voice of the device here: only the list of recordings matters */ }
for (let i = 0; !voice.clipAddress("derecha") && i < 200; i++) await new Promise((r) => setTimeout(r, 10));
if (!voice.clipAddress("derecha")) { console.log("FAULT the list of recordings did not load"); process.exit(1); }
const S = st.S(); Object.assign(S, { gender: "boy", basics: 1 }); let bad = 0, asked = 0; const MIN = 60e3, DAY = 86400e3;
for (let stop = 0; stop < STATION_COUNT; stop++) {
  S.route = stop; const lost = new Set<string>(); let here = 0;
  // he played a minute ago, yesterday, or two weeks ago; then he looks at the map, the phone fetches, and he goes on without signal
  for (const pause of [2 * MIN, DAY, 14 * DAY]) {
    const back = clock; clock += pause; const phone = new Set([...needs(stop), ...old(stop), ...needs(stop + 1), ...old(stop + 1)]); clock += 5 * MIN;
    for (const k of [stop, stop + 1].filter((k) => k < STATION_COUNT)) {
      const packs = [...(k < STATION_COUNT - 1 ? [L.lessonFor("camino", { road: k })] : []), ...stationGames(STATIONS[k]).flatMap((g) => [1, 2].map((level) => L.lessonFor(g, { focus: stationWords(k), level })))];
      for (const { line } of packs.flatMap((l) => l?.pack?.sentences ?? [])) { here++; const u = voice.clipAddress(line.es); if (u && !phone.has(u)) lost.add(line.es); }
      for (const w of packs.flatMap((l) => l?.pack?.words ?? [])) { here++; for (const u of [voice.clipAddress(w.es), ...picAddresses(w.emoji)]) if (u && !phone.has(u)) lost.add(w.es + (u.endsWith(".mp3") ? " (voice)" : " (picture)")); }
    }
    clock = back;
  }
  asked += here; if (lost.size) bad++; console.log(lost.size || !here ? "FAULT" : "ok   ", "stop", stop + 1, "|", here, "words asked", lost.size ? "| not fetched: " + [...lost].slice(0, 12).join(", ") : "");
  stationWords(stop).forEach((w, i) => { st.record(w.id, true); clock += 1000; st.record(w.id, i % 7 !== 3); clock += 1000; }); // some he gets wrong
}
console.log(STATION_COUNT, "stops,", asked, "words asked,", bad, "faults"); process.exit(bad ? 1 : 0);
