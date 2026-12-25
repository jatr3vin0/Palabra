/**
 * MISSIONS: every mechanic is offered with several word packs, so the same game plays differently:
 * "Globos · Animales", "Cañón · La Feria de la Vanidad", "Pesca · El mercado del pueblo"… plus a level
 * EXAM for each band (the quiz race over every word of the band; 70% passes and earns a badge).
 * Packs ignore the unlock gate on purpose (a village you walked is yours to practise), but picture-only games
 * only get packs that have enough pictures.
 */
import { GAMES } from "./games";
import { VILLAGES } from "./villageData";
import { ALL_WORDS, BANDS, CATS, UNITS, UNIT_BY_ID, wordsForVillage, type Word } from "./words";

export type Pack = { id: string; es: string; en: string; icon: string; words: Word[]; pics: number };
export type Mission = { id: string; game: string; pack: Pack | null; exam?: string; official?: boolean; es: string; en: string };

const mk = (id: string, es: string, en: string, icon: string, words: Word[]): Pack => ({ id, es, en, icon, words, pics: words.filter((w) => w.emoji).length });

export const PACKS: Pack[] = [
  ...Object.entries(CATS).map(([k, c]) => mk("cat-" + k, c.es, c.en, c.emoji, ALL_WORDS.filter((w) => w.cat === k))),
  ...VILLAGES.map((v) => mk("v-" + v.id, v.title.es, v.title.en, "🏘️", wordsForVillage(v.id))),
  ...UNITS.filter((u) => u.id !== "a0-mundo" && u.id !== "a0-aldeas").map((u) => mk("u-" + u.id, u.title, u.title, u.cefr === "A0" ? "🌱" : u.cefr === "A1" ? "🌿" : u.cefr === "A2" ? "🌳" : "🏔️", ALL_WORDS.filter((w) => w.u === u.id))),
].filter((p) => p.words.length >= 8);

/** Games that draw pictures themselves (need pictured packs) / need mixed categories (no pack at all). */
const PIC_ONLY = new Set(["escondidas", "empuja", "laberinto", "simon"]);
const NO_PACK = new Set(["bandejas"]);

export const MISSIONS: Mission[] = [];
GAMES.forEach((g, i) => {
  MISSIONS.push({ id: `${g.id}:libre`, game: g.id, pack: null, es: `${g.name.es}: todo`, en: `${g.name.en}: everything` });
  if (NO_PACK.has(g.id)) return;
  const usable = PACKS.filter((p) => (PIC_ONLY.has(g.id) ? p.pics >= 7 : true));
  for (const k of [0, 1, 2]) {
    const p = usable[(i * 5 + k * 7) % usable.length];
    if (p && !MISSIONS.some((m) => m.game === g.id && m.pack?.id === p.id)) MISSIONS.push({ id: `${g.id}:${p.id}`, game: g.id, pack: p, es: `${g.name.es}: ${p.es}`, en: `${g.name.en}: ${p.en}` });
  }
});

/** One exam per band that has words: a quiz race over everything in the band. */
export const EXAMS: Mission[] = BANDS.map((b) => {
  const words = ALL_WORDS.filter((w) => UNIT_BY_ID[w.u ?? ""]?.cefr === b);
  return { b, words };
}).filter((x) => x.words.length >= 20).map(({ b, words }) => ({
  id: `repaso:${b}`, game: "carrera", exam: b, es: `Repaso ${b}`, en: `${b} review`,
  pack: mk(`repaso-${b}`, `Repaso ${b}`, `${b} review`, "📝", words),
}));
/** The official exams (A0, A1 team-authored; A2, B1, B2 generated). Pass = their total AND per-type floors; the badge is only ever earned here. */
export const OFFICIAL: Mission[] = (["A0", "A1", "A2", "B1", "B2"] as const).map((b) => ({ id: `oficial:${b}`, game: `examen_${b.toLowerCase()}`, exam: b, official: true, pack: null, es: `Examen oficial ${b}`, en: `Official ${b} exam` }));
export const ALL_MISSIONS: Mission[] = [...OFFICIAL, ...EXAMS, ...MISSIONS];
export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(ALL_MISSIONS.map((m) => [m.id, m]));
/** What the voice says for a mission: the game's name, then its topic. Two recordings, so any game goes with any topic. */
const NAME_OF: Record<string, string> = Object.fromEntries(GAMES.map((g) => [g.id, g.name.es]));
export const missionLines = (m: Mission): string[] =>
  m.exam ? [m.es] : [NAME_OF[m.game], m.pack ? m.pack.es[0].toUpperCase() + m.pack.es.slice(1) : "todo"];
