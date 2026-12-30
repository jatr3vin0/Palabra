// Whoever gave us something is named in the settings (ⓘ), because their licence asks for it. Found on 30 Dec 2026, the day of the release: music and sounds were named, sentences, word list and voice were not.
// Each line: whose work, the words that must stand there, and the proof in the project that we use it (when the proof is gone, the line may go too).   node scripts/inspect/credits.mjs
import { readFileSync as read } from "node:fs";
const app = read("src/quest/QuestApp.tsx", "utf8"), shown = app.match(/\{credits \? \(\s*<div data-en[^>]*>([^<]+)<\/div>/)?.[1] ?? "", sheets = Object.values(JSON.parse(read("src/quest/data/pictos-atlas.json", "utf8"))).map((x) => x[0]);
const need = [
  ["music", ["Kevin MacLeod", "incompetech.com", "CC BY 4.0"], () => /MacLeod/.test(read("scripts/music/pieces.txt", "utf8"))],
  ["sounds", ["Kenney (CC0)", "VCSL (CC0)", "Oculus VR, LLC (CC BY 4.0)"], () => /Oculus/.test(read("scripts/sfx/sounds.txt", "utf8"))],
  ["example sentences", ["Tatoeba", "tatoeba.org", "CC BY 2.0 FR"], () => Object.keys(JSON.parse(read("src/quest/data/sentences-best.json", "utf8"))).length > 1000],
  ["word list", ["wordfreq", "CC BY-SA 4.0"], () => /wordfreq/.test(read("scripts/vocab/build_candidates.py", "utf8"))],
  ["voice", ["F5-Spanish", "jpgallegoar", "CC BY-NC 4.0"], () => /F5-Spanish/.test(read("scripts/voice-f5/f5_clips.py", "utf8"))],
];
let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", text); };
for (const [what, words, used] of need) { const miss = words.filter((w) => !shown.includes(w)); say(used() && !miss.length, `${what}: ${miss.length ? "not named in the settings: " + miss.join(", ") : used() ? "named" : "the proof that we use it is gone, look again"}`); }
say(sheets.length > 3000 && Math.min(...sheets) >= 1000, `word pictures: ${sheets.length}, all our own paintings (a sheet below 1000 would be of ARASAAC, which must be named and may never earn money)`);
console.log(`credits: ${need.length + 1}, ${bad} faults`); process.exit(bad ? 1 : 0);
