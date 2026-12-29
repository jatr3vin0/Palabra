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

// Only the language compatibility of candidate pairs is static. Which
// pairs appear together depends on the saved order and seed of this sitting.
type Pair = { a: number; b: number; key: number };
const tables = new Map<string, Map<number, Pair[]>>();
function pairTable(key: string, items: Item[], groups: Map<string, number[]>) {
  const cached = tables.get(key);
  if (cached) return cached;
  const table = new Map<number, Pair[]>(), n = items.length;
  for (const ids of groups.values()) {
    const ok = new Map(ids.map(i => [i,new Set(ids.filter(j => j !== i && compatible(items[i],items[j])))]));
    for (const i of ids) {
      const pairs: Pair[] = [];
      for (const a of ok.get(i)!) for (const b of ok.get(i)!) {
        if (a >= b || !ok.get(a)!.has(b)) continue;
        const [x,y,z] = [i,a,b].sort((l,r) => l-r);
        pairs.push({a,b,key:(x*n+y)*n+z});
      }
      table.set(i,pairs);
    }
  }
  tables.set(key,table);
  return table;
}

/** Two consecutive neighbours in a ring let a child identify the answer
 * from earlier feedback. Draw unrelated compatible pairs instead. Restrict
 * foils to labels that are also correct in this very skill and sitting, so
 * remembering the previous form's green labels cannot isolate the answer.
 * Keep the old draw only for resuming a saved version-two sitting. */
export function examForm(band: string, attempt: number, seed: number, version = 3, order?: readonly number[]): Item[] {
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
  if (version >= 3) {
    const table = pairTable(band + "/" + (attempt % 2), items, groups);
    const used = new Set<number>(), shown = new Set<number>(), count = items.map(()=>0);
    const original = [...items];
    for (const i of order ?? table.keys()) {
      const pairs = table.get(i);
      if (!pairs) continue;
      // The correction shows a green label even after a miss. Prefer
      // foils whose answers have yet to be revealed. Keep the whole group
      // possible, without a predictable last appearance or repeated board.
      let total = 0, selected: Pair | undefined;
      const weight = (j: number) => (shown.has(j) ? 1 : 5) * (count[j] < 4 ? 1 : 0);
      for (const pair of pairs) {
        if (used.has(pair.key)) continue;
        const w = weight(pair.a) * weight(pair.b);
        if (!w) continue;
        total += w;
        if (next(total) < w) selected = pair;
      }
      // If every compatible peer reached the limit, keep the recorded
      // question and its peers. Never replace the rest of a parallel form.
      selected ??= pairs.find(pair => !used.has(pair.key)) ?? pairs[0];
      if (!selected) return [...bank];
      const {a,b,key} = selected, it = original[i], row = [it,original[a],original[b]];
      used.add(key);
      shown.add(i);
      count[a]++;
      count[b]++;
      items[i] = { ...it, options: row.map(t=>t.es!), meanings: it.meanings ? row.map(label) : undefined };
    }
    return items;
  }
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
