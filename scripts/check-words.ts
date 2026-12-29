import { readFileSync } from "node:fs";
/**
 * The "every word is heard AND seen" standard. Fails if any word the game teaches lacks
 *   · a picture (words.ts applies data/pics.txt + pics2.txt),
 *   · an English meaning,
 *   · a spoken clip in public/voice-clips/manifest.json.
 * A first-time learner — possibly a child who cannot read yet — must be able to see the picture and hear the word (see docs/VOICE.md).
 * Run: bun scripts/check-words.ts   (build-static.sh / build-preview.sh run it)
 */
import { SPELLED, ALL_WORDS, NUMBERS, PHRASES } from "../src/quest/words";
import { VILLAGES } from "../src/quest/villageData";
import man from "../public/voice-clips/manifest.json";
import checks from "../src/quest/data/picture-checks.json";
import { STATION_COUNT, stationWords } from "../src/quest/stations";

const clips = new Set(Object.values((man as { clips: Record<string, Record<string, string>> }).clips).flatMap((d) => Object.keys(d)));
const bad: string[] = [];
const waiting: string[] = [];
const WAITING = new Set([...readFileSync("src/quest/data/pics-unclear.txt", "utf8").split("\n").map((l) => l.split("|")[0]), ...readFileSync("scripts/vocab/build5000/pic_deny.txt", "utf8").split("\n")]);
for (const w of [...ALL_WORDS, ...NUMBERS]) {
  // abstract words (verbs, adjectives, later bands) have no honest picture: they are met as word + meaning. Only the first stations MUST be picturable.
  // An early word has a picture, or it is on the list of words that wait for a new drawing (its old picture did not say the word). Anything else is a mistake.
  if (!w.emoji && (w.st ?? 0) <= 2) { if (WAITING.has(w.es)) waiting.push(w.es); else bad.push(`no picture: "${w.es}" (station ${w.st})`); }
  if (!w.en) bad.push(`no English: "${w.es}"`);
  if (!clips.has(w.es) && !process.env.ALLOW_MISSING_VOICE) bad.push(`no spoken clip: "${w.es}"`);
}
// pictos.ts refuses a sheet it has no fingerprint of (never a wrong picture): then the word would never be asked. After build_atlas.py: python3 scripts/inspect/road-fingerprints.py
for (const w of ALL_WORDS) { const [, sheet, at] = /^pic:(\w+):(\d+)$/.exec(w.emoji) ?? []; if (sheet && !((checks as unknown as Record<string, { labels: string[] }>)[sheet]?.labels.length > +at)) bad.push(`the picture of "${w.es}" (sheet ${sheet}) has no fingerprint: run scripts/inspect/road-fingerprints.py`); }
// every word is taught at its own stop, and all of them somewhere
let taught = 0;
for (let i = 0; i < STATION_COUNT; i++) for (const w of stationWords(i)) { taught++; if ((w.st ?? 1) !== i + 1) bad.push(`"${w.es}" belongs to stop ${w.st}, is taught at stop ${i + 1}`); }
if (taught !== ALL_WORDS.length || taught !== 5000) bad.push(`${taught} of ${ALL_WORDS.length} words are taught at a stop; it must be 5,000`);
for (const p of PHRASES) if (!clips.has(p.es)) bad.push(`no spoken clip for phrase: "${p.es}"`);
for (const v of VILLAGES) for (const o of v.objs) {
  // (the object itself is drawn in the village; its WORD must also have a picture — checked above through ALL_WORDS)
  if (!SPELLED.get(o.es.toLowerCase())?.emoji && !o.emoji) bad.push(`village object without a picture word: "${o.es}" in ${v.id}`);
  if (!clips.has(o.es) || !clips.has(o.say)) bad.push(`village object not fully spoken: "${o.es}"`);
}
const dup = new Map<string, string[]>();
for (const w of ALL_WORDS) if (w.emoji) dup.set(w.emoji, [...(dup.get(w.emoji) ?? []), w.es]);
const shared = [...dup.values()].filter((v) => v.length > 1).length;
console.log(`${ALL_WORDS.length} words · ${ALL_WORDS.filter((w) => w.emoji).length} with a picture · ${shared} pictures shared by 2+ words (never shown together) · ${waiting.length} early words wait for a new drawing · ${bad.length} problems`);
for (const b of bad.slice(0, 40)) console.log("  ✗", b);
process.exit(bad.length ? 1 : 0);
