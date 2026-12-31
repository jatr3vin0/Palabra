// CHANCE NEVER WRITES A RUDE WORD (31 Dec 2026, F-78: the wheels of Adivina stood on a vulgar one when the game began; seen by eye in a photo of the game).
// Every word of the game is laid out many times the way the four letter games do it, and whatever the wheels can be turned to is tried.   bun scripts/inspect/decent.ts [--red]   (--red leaves the helper out and must find some)
import fs from "node:fs"; import { decent, decentWheels, rude, strays } from "../../src/quest/games/decent";
const words = [...new Set((JSON.parse(fs.readFileSync("src/quest/data/vocab5000.json", "utf8")) as { es: string }[]).map((w) => w.es.toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)]).replace(/[^A-ZÑ]/g, "")))].filter(Boolean), red = process.argv.includes("--red"), bad: string[] = [];
const shuffle = <T,>(l: T[]): T[] => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
let turned = 0, laid = 0, thin = 9;
for (const w of words) for (const size of [4, 5, 6]) for (let r = 0; r < 2; r++) { // the wheels: one wrong letter in a row of four can be turned to, so every way to turn them counts
  const live = new Set(shuffle([...Array(w.length).keys()]).slice(0, size < 5 ? 3 : 4)), raw = [...w].map((k, i) => (live.has(i) ? [k, ...shuffle([...("AEIOU".includes(k) ? "AEIOU" : "RSNTLCDMPBGVFJ")].filter((x) => x !== k)).slice(0, size - 1)] : [k])), near = (k: string) => shuffle([...("AEIOU".includes(k) ? "AEIOU" : "RSNTLCDMPBGVFJ")].filter((x) => x !== k)).join(""), W = red ? raw : decentWheels(raw, w, near); turned++;
  W.forEach((o, i) => { if (!o.includes(w[i])) bad.push(`${w}: the right letter is missing on wheel ${i + 1}`); if (live.has(i)) thin = Math.min(thin, o.length); });
  for (let at = 0; at < W.length && bad.length < 40; at++) for (let n = 3; n <= 4 && at + n <= W.length; n++) { const go = (j: number, s: string): void => { if (j === n) { if (rude(s) && !rude(w.slice(at, at + n))) bad.push(`${w}: the wheels can write ${s}`); return; } for (const k of W[at + j]) go(j + 1, s + k); }; if (W.slice(at, at + n).reduce((p, o) => p * o.length, 1) > 1) go(0, ""); }
}
for (const w of words) for (const [abc, ring] of [["AEOSRNLTIMDCPB", true], ["AEIOURSNTLCDMPBGVFH", false], ["", false]] as const) for (let r = 0; r < 4; r++) { // the circle, the balloons, the tiles
  const need = [...w], more = [...abc].filter((k) => !w.includes(k)), deal = () => shuffle([...need, ...shuffle([...more]).slice(0, Math.max(3, 10 - need.length))]).join(""), row = red ? deal() : decent(deal, (s) => s, ring); laid++;
  if (rude(row, ring) && new Set(w).size > 2) bad.push(`${w}: the letters lie as ${row}`);
}
// The wrong tiles of Deletrea do not give themselves away: no capital, no sign, no accented twin of a letter of the word.
const real = [...new Set((JSON.parse(fs.readFileSync("src/quest/data/vocab5000.json", "utf8")) as { es: string }[]).map((w) => w.es))], plain = (k: string) => k.toLowerCase().normalize("NFD").replace(/[\u0300\u0301\u0308]/g, ""); let tiles = 0;
for (const w of real) { const word = Array.from(w.replace(/\s/g, "")), others = shuffle([...real]).slice(0, 5).filter((o) => o !== w), more = red ? others.map((o) => Array.from(o).find((k) => !word.includes(k) && k.trim())).filter((k): k is string => !!k) : strays(word, others, 5), own = new Set(word.map(plain)); tiles += more.length;
  for (const k of more) if (!/^[a-zñáéíóúü]$/.test(k) || own.has(plain(k))) bad.push(`${w}: the wrong tile "${k}" gives itself away`); }
if (tiles < real.length) bad.push(`only ${tiles} wrong tiles for ${real.length} words`);
// Nobody lays out loose letters without asking.
for (const f of fs.readdirSync("src/quest/games")) { const t = fs.readFileSync("src/quest/games/" + f, "utf8"); if (/Array\.from\(\s*"[A-ZÑ]{10,}"|shuffle\(keys\.map\(\(ch/.test(t) && !/from "\.\/decent"/.test(t)) bad.push(`${f} lays out letters and never asks decent.ts`); }
for (const f of ["codes", "crossings", "rope", "brain"]) if (!/decent(Wheels)?\(/.test(fs.readFileSync(`src/quest/games/${f}.ts`, "utf8").replace(/import .*/g, ""))) bad.push(`${f}.ts does not ask decent.ts any more`);
if (thin < 2) bad.push(`a wheel with only ${thin} letter`);
console.log(bad.slice(0, 12).join("\n")); console.log(`decent letters: ${words.length} words, ${turned} sets of wheels, ${laid} rows, ${tiles} wrong tiles, ${bad.length} faults`); process.exit(bad.length ? 1 : 0);
