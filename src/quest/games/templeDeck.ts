import { T, TEMPLE_CHAMBER_LINES } from "../spoken";
import type { GameCtx } from "../engine";
import type { Word } from "../words";

const alphabet = "abcdefghijklmnñopqrstuvwxyzáéíóúü";
const names = Array.from(
  alphabet,
  (_, i) => T[("temple" + i) as keyof typeof T],
);
export function letterName(ch: string) {
  return names[alphabet.indexOf(ch)];
}
export const vowel = (ch: string) => "aeiouáéíóúü".includes(ch);
export const letters = (w: Word) =>
  w.es
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^a-záéíóúüñ]/g, "");
const syllables: Record<string, string[]> = {
  estrella: [T.templeSylEs, T.templeSylTre, T.templeSylLla],
  serpiente: [T.templeSylSer, T.templeSylPien, T.templeSylTe],
  santuario: [T.templeSylSan, T.templeSylTua, T.templeSylRio],
  amarillo: [T.templeSylA, T.templeSylMa, T.templeSylRi, T.templeSylLlo],
  ventana: [T.templeSylVen, T.templeSylTa, T.templeSylNa],
  castillo: [T.templeSylCas, T.templeSylTi, T.templeSylLlo],
  desierto: [T.templeSylDe, T.templeSylSier, T.templeSylTo],
  montaña: [T.templeSylMon, T.templeSylTa, T.templeSylEnyea],
  pantano: [T.templeSylPan, T.templeSylTa, T.templeSylNo],
  caballo: [T.templeSylCa, T.templeSylBa, T.templeSylLlo],
  mariposa: [T.templeSylMa, T.templeSylRi, T.templeSylPo, T.templeSylSa],
  puente: [T.templeSylPuen, T.templeSylTe],
};
// Compute boundaries once on entering the word, never on the frame path.
// Keep digraphs and consonant onsets together. Silent u in que/gui is
// part of the onset, but ü in pingüino belongs to the vowel group.
const onsets = new Set(
  "ch ll rr bl br cl cr dr fl fr gl gr pl pr tr tl".split(" "),
);
const strong = (ch: string) => "aáeéoó".includes(ch);
const weak = (ch: string) => "iuüy".includes(ch);
const recordings = new Set([
  ...TEMPLE_CHAMBER_LINES,
  ...Object.values(syllables).flat(),
  ...names,
  T.templeClipDa,
  T.templeClipCon,
  T.templeClipMi,
  T.templeClipSi,
  T.templeClipEn,
  T.templeClipVa,
  T.templeClipVe,
  T.templeClipTu,
  T.templeClipSu,
  T.templeClipDar,
  T.templeClipMar,
  T.templeClipVer,
  T.templeClipAl,
  T.templeClipPar,
  T.templeClipPor,
  T.templeClipTan,
  T.templeClipBar,
  T.templeClipCien,
  T.templeClipSal,
  T.templeClipVio,
  T.templeClipBol,
  T.templeClipMis,
  T.templeClipQue,
  T.templeClipTos,
  T.templeClipYo,
  T.templeClipSus,
  T.templeClipGran,
  T.templeClipPues,
  T.templeClipSol,
  T.templeClipCol,
  T.templeClipPlan,
  T.templeClipMal,
  T.templeClipPie,
  T.templeClipYa,
  T.templeClipVan,
  T.templeClipMas,
  T.templeClipGas,
  T.templeClipGol,
  T.templeClipMasAccent,
  T.templeClipSin,
  T.templeClipMes,
  T.templeClipDon,
  T.templeClipPaz,
  T.pairGood,
  T.templeClipSur,
  T.templeClipVoz,
  T.templeClipTuAccent,
  T.templeClipRed,
  T.templeClipMil,
  T.templeClipGel,
  T.templeClipFluir,
  T.templeClipClip,
  T.pairCount2,
  T.pairCount3,
  T.templeClipTus,
  T.templeClipFin,
]);
export function chambers(word: string) {
  if (word.length <= 4) return [word];
  if (syllables[word]) return syllables[word];
  const parts: string[] = [];
  let start = 0,
    last = -1,
    nucleus = "";
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (!vowel(ch) && !(ch === "y" && i === word.length - 1)) continue;
    if (
      ch === "u" &&
      i > 0 &&
      "qg".includes(word[i - 1]) &&
      i + 1 < word.length &&
      "eéií".includes(word[i + 1])
    )
      continue;
    if (last >= 0) {
      const gap = word.slice(last + 1, i),
        prev = word[last];
      const pair =
        (weak(prev) && strong(ch)) ||
        (strong(prev) && weak(ch)) ||
        (!strong(prev) && !strong(ch) && prev !== ch);
      const triple =
        nucleus.length === 2 && weak(nucleus[0]) && strong(prev) && weak(ch);
      if (
        (gap === "" || gap === "h") &&
        ((nucleus.length === 1 && pair) || triple)
      ) {
        nucleus += ch;
        last = i;
        continue;
      }
      const cut = i - (onsets.has(gap.slice(-2)) ? 2 : gap.length ? 1 : 0);
      parts.push(word.slice(start, cut));
      start = cut;
    }
    last = i;
    nucleus = ch;
  }
  parts.push(word.slice(start));
  // Imported abbreviations and borrowed clusters can exceed six platforms.
  // Break those at capacity and never announce an artificial cut.
  return parts.flatMap((p) => (p.length <= 6 ? [p] : p.match(/.{1,6}/g) || []));
}
export function chamberCall(part: string) {
  const clip = part === "trón" ? "tron" : part;
  return recordings.has(clip) ? clip : undefined;
}
export const countNames = Array.from(
  { length: 20 },
  (_, i) => T[("pairCount" + (i + 1)) as keyof typeof T],
);
export const powerWords = [
  "agua",
  "puente",
  "luz",
  "fuego",
  "hielo",
  "viento",
  "llave",
  "roca",
  "sol",
  "luna",
];
export function templeDeck(c: GameCtx, level: number) {
  const day = Math.floor(Date.now() / 86400000);
  const all = c
    .pool()
    .filter(
      (w) => w.es.length <= 22 && w.en.length <= 26 && letters(w).length >= 1,
    );
  const single = all.filter(
    (w) => !w.es.includes(" ") && letters(w).length >= 3,
  );
  const bank = single.length ? single : all;
  const longest = Math.max(...bank.map((w) => letters(w).length));
  const short = bank.filter(
    (w) => letters(w).length <= Math.min(7, 4 + Math.floor((level - 1) / 3)),
  );
  const regular = short.length ? short : bank;
  const long = bank.filter(
    (w) =>
      letters(w).length >= Math.min(7, longest) &&
      letters(w).length <= Math.max(10, Math.min(11, longest)),
  );
  const vault = long.length
    ? long
    : bank.filter((w) => letters(w).length === longest);
  const spoken = vault.filter((w) => syllables[letters(w)]);
  const puzzle = vault.filter(
    (w) => letters(w).length === 9 && syllables[letters(w)],
  );
  const route = regular
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let seed = day * 479 + level * 31;
  function roll(n: number) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed % n;
  }
  for (let i = route.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    const w = route[i];
    route[i] = route[j];
    route[j] = w;
  }
  const list = Array.from(
    { length: c.goal },
    (_, i) => route[i % route.length],
  );
  const signature = list.map((w) => w.id).join("|");
  const key = "pal.temple." + level;
  type Ghost = {
    day: number;
    signature: string;
    points: number[];
    score: number;
  };
  let old: Ghost | undefined,
    blue = false;
  try {
    const x = JSON.parse(localStorage.getItem(key) || "null");
    blue = localStorage.getItem("pal.temple.azure") === "1";
    if (
      x?.day === day &&
      x.signature === signature &&
      Array.isArray(x.points) &&
      x.points.every(Number.isFinite) &&
      Number.isFinite(x.score)
    )
      old = x;
  } catch {
    /* storage is optional */
  }
  let daily = false,
    elapsed = 0,
    best = false;
  const samples: number[] = [];
  const recent: string[] = [];
  function select(i: number, hard: boolean) {
    const featured =
      powerWords[(level - 1 + Math.floor(i / 3)) % powerWords.length];
    const spell = bank.find((w) => letters(w) === featured);
    const from = daily
      ? [list[i]]
      : hard
        ? spoken.length
          ? spoken
          : vault
        : (i === 2 || i === c.goal - 1) && level >= 4 && puzzle.length
          ? puzzle
          : i % 3 === 0 && spell
            ? [spell]
            : regular;
    const fresh = from.filter((w) => !recent.includes(w.es));
    const target = c.round(1, {
      from: fresh.length ? fresh : from,
      speak: false,
      mode: "w2e",
    }).target;
    recent.push(target.es);
    if (recent.length > 6) recent.shift();
    return target;
  }
  function record(room: number, x: number, y: number, dt: number) {
    if (!daily) return;
    elapsed += dt;
    if (samples.length < 7200 && Math.floor(elapsed * 5) * 3 >= samples.length)
      samples.push(room, Math.round(x), Math.round(y));
  }
  function finish() {
    if (!daily) return;
    best = !!old && elapsed < old.score;
    try {
      if (!old || best)
        localStorage.setItem(
          key,
          JSON.stringify({ day, signature, points: samples, score: elapsed }),
        );
      if (best) {
        blue = true;
        localStorage.setItem("pal.temple.azure", "1");
      }
    } catch {
      /* play remains available offline */
    }
  }
  return {
    select,
    record,
    finish,
    list,
    day,
    signature,
    old,
    blue: () => blue,
    best: () => best,
    daily: () => daily,
    enable() {
      daily = true;
      seed = day * 293 + level;
    },
    time: () => elapsed,
    random(n: number) {
      return daily ? roll(n) : Math.floor(Math.random() * n);
    },
  };
}
