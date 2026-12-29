// What the program really has today, as one JSON: games, levels, roads, stops, words, pictures, sentences, spoken lines, recordings, exams.
//   bun quality/inventory.ts > now.json
// It is compared with the lists in quality/expected/, which are written by hand (node quality/run.mjs accept inventory) and never made out of the program by a test: a game that falls out of the program must be missed.
import { ALL_WORDS, NUMBERS, PHRASES, sentenceOf } from "../src/quest/words";
import { GAMES, EXAM_GAMES } from "../src/quest/games/index";
import { STATIONS, STRETCHES } from "../src/quest/stations";
import { questLines } from "../src/quest/corpus";
import { layouts } from "../src/quest/pictureLayouts";
import man from "../public/voice-clips/manifest.json";
const clips = (man as { clips: Record<string, Record<string, string>> }).clips;
const words = [...ALL_WORDS, ...NUMBERS].map((w) => { const s = sentenceOf(w.id); return { id: w.id, es: w.es, en: w.enLong ?? w.en, st: w.st ?? 0, pic: w.emoji ?? "", drawn: layouts[w.es]?.sources ?? null, sentence: s ? `${s.es} | ${s.en}` : "" }; });
console.log(JSON.stringify({
  games: GAMES.map((g) => g.id), levels: 10, exams: EXAM_GAMES.map((g) => g.id), stops: STATIONS.map((s) => s.id), roads: STRETCHES, words, phrases: PHRASES.map((p) => p.es),
  lines: [...new Set(questLines())], recordings: Object.entries(clips).flatMap(([v, d]) => Object.keys(d).map((t) => `${v}|${t}`)),
}));
