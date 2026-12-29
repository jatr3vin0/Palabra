import { SPELLED, sentenceOf } from "./words";
import { clash } from "./clash";
import exams from "./data/exams.json";

export type Item = {
  type: "hear-choose" | "hear-act" | "gap-fill" | "verse-complete" | "reading-item";
  es?: string; en?: string; say?: string; options?: string[]; choices?: string[]; sentence?: string;
  meanings?: string[];
  passage?: string; question?: string; answer?: string; captionSplit?: string[]; reference?: string; unit?: string;
};
export type Exam = { title: string; pass: number; of: number; floors: Record<string, number>; items: Item[] };
export const EXAMS = exams as unknown as Record<string, Exam>;

// A parallel listening form drawn from reviewed examples already recorded
// for this band. Same count, sentence modality and scoring for each skill.
// First list = recognize Spanish in context, second = choose its meaning.
const alternate: Record<string, string[]> = {
  A2: [
    "expresión interno universo ingeniero definir agencia común actitud imposible método profundo líder temperatura espíritu agente increíble visión tecnología",
    "riesgo colegio disfrutar premio sorpresa invitar algo sonido reina juego caminar triste piel silbato niña suficiente respuesta costa casi necesidad cumpleaños traducir",
  ],
  B1: [
    "intercambio decoración asociar constante experimento medalla colección corrección filosofía cazar invitación atmósfera pulso volcán imaginación privilegio",
    "harina pintar cabra pato reemplazar veterinario humo rodilla paisaje batidora gerente balsa estrecho cerdo despierto cuaderno esquina pelota quejarse vacío engrapadora conductor jubilación robo",
  ],
  B2: [
    "satélite innecesario alterar ópera tesis rutina exclusivo predecir negociar ingrediente domesticar magnitud envidiar empatía ético mezquita triángulo",
    "leñador impresora calvo deprisa lema herradura lápiz papalote picante cartero tubo calabaza estanque muela tina quemadura gorra acero ruidoso levadura equipaje vinagre frijol",
  ],
};
// Short instructions familiar from the road, already in the narrator bank.
const starterLines: Record<string,string> = {
  hola: "Salta para decir hola.", gracias: "Gracias por la ayuda.", luz: "Busca la luz.",
  pan: "Yo tengo pan", puerta: "Abre la puerta.", adiós: "Di adiós con la mano.",
  "buenas noches": "Di buenas noches con dos saltos.", árbol: "Espera bajo el árbol.",
  queso: "Toma el queso.", piedra: "Pisa la piedra.", "hasta mañana": "Cierra la ventana hasta mañana.",
};
const starterExamples = new Set("casa agua cielo familia hermano izquierda corazón camisa abuelo mercado pueblo nunca temprano cuerpo".split(" "));
const wordsOf = (s: string) => s.toLowerCase().match(/\p{L}+/gu)?.join(" ") ?? "";
const contains = (s: string, key: string) => (" " + wordsOf(s) + " ").includes(" " + wordsOf(key) + " ");

function parallel(band: string, items: Item[]) {
  const lists = alternate[band]?.map(s => s.split(" "));
  return items.map(it => {
    if (it.type !== "hear-choose") return it;
    const es = lists ? lists[Number(!!it.meanings)].shift() : it.es;
    if (band==="A0" && es && starterLines[es]) return {...it,say:starterLines[es]};
    if (!es || (!lists && !starterExamples.has(es))) return it;
    const w = SPELLED.get(es), say = w && sentenceOf(w.id)?.es;
    if (!w || !say || !contains(say, es)) return it;
    if (!lists) return { ...it, say };
    return { type: it.type, es, en: w.en, say, options: [es], meanings: it.meanings ? [w.en] : undefined };
  });
}

const label = (it: Item) => it.meanings?.[it.options!.indexOf(it.es!)] ?? it.es!;
function compatible(a: Item, b: Item) {
  const wa = SPELLED.get(a.es!), wb = SPELLED.get(b.es!);
  return label(a) !== label(b) && !contains(a.say!,b.es!) && !contains(b.say!,a.es!)
    && !(wa && wb && clash(wa, wb));
}

/** Every listening label must work as both an answer and a distractor.
 * A circular order supplies exactly two appearances as foil. The order
 * is drawn once per start, independently of the learner’s answers.
 * Resume reuses it, so reopening a question cannot eliminate a foil. */
export function examForm(band: string, attempt: number, seed: number): Item[] {
  const bank = EXAMS[band].items;
  const items = attempt % 2 === 0 ? parallel(band, bank) : [...bank];
  const groups = new Map<string, number[]>();
  items.forEach((it,i) => {
    if (it.type !== "hear-choose" && it.type !== "hear-act") return;
    const k = it.type + (it.meanings ? "-meaning" : "");
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k)!.push(i);
  });
  let state = seed;
  const next = (n: number) => Math.floor(((state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296)*n);
  for (const ids of groups.values()) {
    const source = ids.map(i=>items[i]);
    let found = false;
    for (let trial=0;trial<256 && !found;trial++) {
      for (let k=source.length-1;k>0;k--) {
        const j=next(k+1);
        [source[k],source[j]]=[source[j],source[k]];
      }
      found = source.every((a,i) => [1,2].every(d=>compatible(a,source[(i+d)%source.length])));
    }
    if (!found) return [...bank]; // future content with insufficient compatible peers
    for (const i of ids) {
      const it = items[i], j = source.indexOf(it);
      const choices = [0,1,2].map(d=>source[(j+d)%source.length]);
      items[i] = { ...it, options: choices.map(t=>t.es!), meanings: it.meanings ? choices.map(label) : undefined };
    }
  }
  return items;
}
