/**
 * WHAT AN INSTRUCTION SAYS, IN PICTURES (owner, 26 Dec: "entra por la casa: show a picture of a house and then a picture for entra, but then also say entra, go in").
 * A spoken line is cut into its pieces, "Entra" + "en la casa", and every piece knows its picture and its English (data/gloss.json, made by scripts/link/gloss.py from
 * a list written by hand). The help fades by itself: the first three times a piece comes by, picture + Spanish + English; then picture + Spanish; then Spanish alone.
 * For a beginner a line with too much that is new is not spoken whole: he hears the order ("¡Salta!") and sees the rest as pictures. One rule for the 40 roads and the 55 games.
 */
import { contextualForm } from "./context";
import helps from "./data/frases-help.json";
import raw from "./data/gloss.json";
import { commit, rec, route, S } from "./store";
import { ALL_WORDS, sentenceOf, SPELLED, type Word } from "./words";

type Entry = [en: string, word: string, order?: 1, plain?: string];
const G = (raw as unknown as { w: Record<string, Entry> }).w;
/** Whole lines, cut by hand (scripts/link/lines.txt). */
const LINE = (raw as unknown as { line: Record<string, [es: string, en: string, word?: string][]> }).line;
/** Pieces whose English is not the sum of their words (scripts/link/pieces.txt). */
const PIECE = (raw as unknown as { piece: Record<string, string> }).piece, SHOWN = (raw as unknown as { shown: Record<string, string> }).shown;
/** What a piece means in THIS sentence, where the word list alone would teach something false: "hecho" = made, not fact (scripts/link/frases.txt). */
const HERE = helps as unknown as Record<string, Record<string, string | [en: string, picture: string]>>;
/** Words that mean something else on the roads than in the list (nota: the music, not the grade; arco: the arch, not the bow). */
const ROAD = new Set((raw as unknown as { road: string[] }).road);
/** Example sentence → the word it was written for: there the word means itself and shows its own picture. */
let about: Map<string, Map<string, Word>> | null = null;
function aboutOf(line: string): Map<string, Word> | undefined {
  if (!about) { about = new Map(); for (const w of ALL_WORDS) { const s = sentenceOf(w.id); if (!s) continue; const m = about.get(s.es) ?? new Map<string, Word>(); m.set(key(w.es.replace(/^(el|la|los|las) /i, "")), w); about.set(s.es, m); } }
  return about.get(line);
}
/** The orders a line can begin with; each has a recording of its own. */
export const LEADS = (raw as unknown as { lead: string[] }).lead;
const BY_ES = SPELLED, key = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]/gu, "");
const PHRASES = new Map(ALL_WORDS.filter((w) => / /.test(w.es) && !/^(el|la|los|las) /i.test(w.es)).map((w) => [w.es.toLowerCase().replace(/[¡!¿?.,]/g, ""), w]));
/** Small words that belong to the piece they stand before. */
const JOIN = new Set("el la los las lo un una unos unas y e o u a al de del en por para con sin sobre bajo hasta hacia desde entre ante tras contra que si como su sus tu mi se te le me nos ti no ya más muy cada esta este estos esa otro otra otros primer primera segunda tercer tercera dos tres".split(" "));

/** A word of the 5,000 that no instruction uses (example sentences). */
const BARE = new Map(ALL_WORDS.map((w) => [w.es.toLowerCase().replace(/^(el|la|los|las) /, ""), w])), own = (k: string): Entry | undefined => { const w = BARE.get(k); return w && [w.en.split(/[;,/(]/)[0].replace(/^the /, "").trim(), w.es]; };
const JOINS = new Set(["frente a", "frente al", "por encima", "por debajo", "dado que", "lo que", "hay que"]);
const SALT: Entry = ["salt", "sal"], FOLLOW: Entry = ["follow", "sigue", 1], FOR: Entry = ["for", ""];
/** The same letters, another meaning: "añade sal" / "sal por la puerta", "sigue recto" / "sigue la senda", "para tomar" / "para el ojo". */
function sense(k: string, before: string, after: string): Entry | undefined {
  if (k === "sal" && /^(añade|la|de|con|más|menos|poca|mucha|sin)$/.test(before)) return SALT;
  if (k === "nada" && (/^(hay|significa|pierde|soy|sé|para|a|hace)$/.test(before) || /^(es |más |hemos )/.test(after))) return ["nothing", "nada"];
  if (k === "vino" && /^(ayer|anoche|hoy)( |$)/.test(after)) return ["came","venir"];
  if (k === "llama" && before === "la" && /^(come|camina|escupe|pasta)( |$)/.test(after)) return ["llama",""];
  if (k === "banco" && /^(presta|cobra|paga)( |$)/.test(after)) return ["bank",""];
  if (k === "sobre" && /^(el|un|ese|mi)$/.test(before)) return ["envelope",""];
  if (k === "sobre" && /^(la mesa|la cama|la pared)( |$)/.test(after)) return ["on",""];
  if (k === "sigue" && after && !/^(adelante|recto|hasta|hacia|por|a la (izquierda|derecha))\b/.test(after)) return FOLLOW;
  if (k === "para" && !(G[after.split(" ")[0]]?.[0] ?? "").startsWith("to ")) return FOR;
  if (k === "baja" && /\b(globo|palanca|palancas|segundo)\b/.test(after)) return ["lower", "baja", 1];
  if (k === "sube" && /^(la|el) (agua|cadena|mano)\b/.test(after)) return ["raise", "sube", 1];
  if (k === "llega" && /^(a|al)\b/.test(after)) return ["get", G.llega?.[1] ?? "", 1];
  if (k === "gira" && /^(el|la) /.test(after)) return ["turn", "gira", 1];
  if (k === "pasa" && /^(la|el) /.test(after)) return ["go past", "pasar", 1];
  const g = G[k] ?? own(k);
  return g?.[2] && /^(el|la|los|las|un|una|su|tu|mi|a|al|de|del|con|por|sin)$/.test(before) ? [g[0], own(k)?.[1] ?? g[1]] : g; // "la planta" is no order, "la lanza" is the spear
}
/** One lands, bounces and climbs ON a thing. */
const ON = /^(aterriza|rebota|salta|sube|súbete|pon|ponla|ponlo|cae|monta|pisa|camina|apoya|coloca|colócala)$/;
/** "Ayuda al vecino" = help THE neighbour: Spanish says "a" before a person, English does not. */
const WHOM = /^(sigue|rescata|ayuda|reta|cura|acompaña|persigue|escucha|protege|despierta|espera|distrae|mira|busca|vence|derriba|detén|deja|evita|imita|alimenta|libera|engaña|atrae|salva|visita|llama|cuida|abriga|guía|espanta|engaña|despiertan|despiertes|escolta|esquiva|pisa|soltó|obedece|consolar|perder|apoyar|temer|reúne|paga|alivia|abraza|libera|defiende|perdona|cubre|vigila|une)$/;
/** One runs away FROM a thing and fills WITH it. */
const FROM = /^(huye|escapa|sal|sale|sales|aléjate|vuelve|regresa|apártate|saca|baja|cúbrela|cúbrelo|cubre|protégela|protégelo)$/, WITH = /^(llena|llénalo|llénala)$/, /** "Tira de la palanca" = pull the lever */ PULL = /^(tira|jala|tiran|disfruta)$/, HANG = /^(cuelga|cuélgala|cuélgalo)$/;
const prep = (k: string, before: string): string | undefined =>
  (k === "de" || k === "del") && PULL.test(before) ? (k === "del" ? "the" : "") : (k === "de" || k === "del") && HANG.test(before) ? (k === "del" ? "on the" : "on") :
  (k === "de" || k === "del") && (FROM.test(before) || WITH.test(before)) ? (FROM.test(before) ? "from" : "with") + (k === "del" ? " the" : "") :
  k === "en" && ON.test(before) || k === "sobre" && /^(quédate|déjala|deja|pon|ponla|ponlo|cuelga|coloca|rebota|aterriza|cae)$/.test(before) ? "on" : WHOM.test(before) ? (k === "a" ? "" : k === "al" ? "the" : undefined) : undefined;

export type Piece = { /** as it is written in the line */ es: string; en: string; pic: string; word?: Word; order: boolean; key: string };
/** jump → jumping, ride → riding, run → running */
const ing = (v: string): string => { const [a, ...rest] = v.split(" "); const g = /ie$/.test(a) ? a.slice(0, -2) + "ying" : /[^eyo]e$/.test(a) ? a.slice(0, -1) + "ing" : /^[^aeiou]*[aeiou][bdgklmnprt]$/.test(a) ? a + a[a.length - 1] + "ing" : a + "ing"; return [g, ...rest].join(" "); };
/** Word by word is not yet English: "sin saltar" = without jumping, "al salir" = when leaving, "con ella" = with her. */
const HIM: Record<string, string> = { he: "him", she: "her", I: "me", they: "them", we: "us" };
const english = (t: string): string => t.replace(/\bto to\b/g, "to").replace(/must to /, "must ").replace(/\bto the to (dawn|dusk)\b/, "at $1").replace(/\b(without|before of|after of|of) to ([a-z]+(?: [a-z]+)*)/, (_, p, v) => `${p.replace(/ of$/, "")} ${ing(v)}`)
  .replace(/\bto the to ([a-z]+(?: [a-z]+)*)/, (_, v) => `when ${ing(v)}`).replace(/\b(with|for|to|of|at|without|on|behind) (he|she|I|they|we)$/, (_, p, w) => `${p} ${HIM[w]}`).replace(/\bin house\b/, "at home").replace(/\bfrom down\b/, "from below").replace(/\bfrom up\b/, "from above")
  .replace(/\ba ([aeiou])/g, "an $1").replace(/\ban (uni|use|one)/g, "a $1").trim();
/** The word a piece stands for and its picture; "pic:…" = only a picture (scripts/pics/orders.txt). */
const look = (w: string | undefined): [Word | undefined, string] => { if (w?.startsWith("pic:")) return [undefined, w]; const word = w ? BY_ES.get(w.toLowerCase()) : undefined; return [word, word?.emoji ?? ""]; };
// The order haz keeps the learning record of hacer, even though the
// general verb has no picture. Borrow the painting of building something.
// Commands that borrow a noun's painting keep the original static fallback,
// while the noun (e.g. abrigo) remains a still picture everywhere.
const borrowed = new Set(["abriga", "derrota", "enfría", "moja", "retrocede", "levántate", "reúnete", "prepárate", "frena", "enfríala", "levantamos"]);
function orderPicture(k:string, pic:string) {
  if (pic && borrowed.has(k)) return pic + ":order";
  if (!pic && k==="arrastra") return BY_ES.get("arrastrar")?.emoji ?? "";
  if (!pic && k==="haz") return BY_ES.get("construir")?.emoji ?? "";
  if (!pic && k==="dobla") return BY_ES.get(k)?.emoji ?? "";
  return pic;
}
/** An order as it is spoken: the word of the list when that is what it means ("salta" = jump!), else a word of its own: "lanza" is throw here and never the spear, "come" is eat, not eats. */
export function orderWord(f: string): Word | undefined {
  const g = G[f], w = BY_ES.get(f); if (!g?.[2] || (w && /!/.test(w.en))) return w;
  const [action, original] = look(g[1]);
  const pic = orderPicture(f, original);
  // Reuse the card only when a recorded infinitive really is the same
  // action. A noun that happens to illustrate the instruction is not one.
  if (action && /(?:ar|er|ir)(?:se)?$/.test(action.es) &&
      action.en.split(/[,;]/).some(s => s.trim().replace(/^to /, "") === g[0])) {
    return { ...action, emoji:pic, es: f, en: `${g[0]}!`, cat: "orden" };
  }
  return pic ? { id: `ord-${f}`, es: f, en: `${g[0]}!`, emoji: pic, cat: "orden" } : w;
}
// Sentence-only forms that lack their own picture. Borrow just the image,
// never a different recording or the dictionary word's learning history.
// Restrict ambiguous verbs to their reviewed constructions.
const forms: Record<string, [card: string, gloss: string, where?: RegExp]> = {
  abrazaste: ["abrazar", "you hugged"],
  almuerza: ["almorzar", "has lunch"],
  desayunaremos: ["desayunar", "we will have breakfast"],
  escondieron: ["esconder", "hid", /se escondieron/],
  escondernos: ["esconder", "hide", /podemos escondernos/],
  gritaron: ["gritar", "shouted"],
  sonrió: ["sonreír", "smiled"],
  susurró: ["susurrar", "whispered"],
  aceleró: ["acelerar", "accelerated", /conductor/],
  acabó: ["terminar", "finished", /maratón/],
  arregla: ["reparar", "fixes", /plomero/],
  asustó: ["asustar", "scared"],
  avanzaron: ["avanzar", "advanced"],
  ayudó: ["ayudar", "helped"],
  bailaba: ["bailar", "was dancing"],
  bailaron: ["bailar", "danced"],
  beben: ["beber", "drink"], bebiendo: ["beber", "drinking"],
  busco: ["buscar", "I look for"], buscó: ["buscar", "looked for"],
  caminaba: ["caminar", "was walking"],
  cantaba: ["cantar", "sang"],
  celebrando: ["celebrar", "celebrating"],
  cerró: ["cerrar", "closed", /puerta/],
  comiendo: ["comer", "eating", /comida|pepino/],
  compró: ["comprar", "bought"],
  contesta: ["contestar", "answers", /contesta la pregunta/],
  corren: ["correr", "run", /corredores/],
  corta: ["cortar", "cut", /jitomate/], cortó: ["cortar", "cut", /manzana|pavo/],
  curó: ["curar", "healed", /doctor/],
  entraron: ["entrar", "went in"],
  entrevistaron: ["entrevistar", "interviewed"],
  escribo: ["escribir", "I write"],
  esperando: ["esperar", "waiting", /chofer|llamada/],
  esperó: ["esperar", "waited", /dos horas/],
  florecen: ["florecer", "bloom"],
  ganaron: ["ganar", "won", /medalla/],
  guardo: ["guardar", "I put away", /monedas/],
  guió: ["guiar", "guided", /palacio/],
  hablan: ["hablar", "speak"], hablando: ["hablar", "talking"], hablo: ["hablar", "I speak"],
  intercambió: ["cambiar", "traded", /por dos caballos/],
  lea: ["leer", "read", /etiqueta/],
  llevo: ["llevar", "I carry", /lonchera|cámara|morral/],
  llevó: ["llevar", "carried", /manteles/],
  miro: ["mirar", "I look"],
  nadó: ["nadar", "swam"],
  nevó: ["nevar", "it snowed"],
  oliendo: ["oler", "smelling", /flores/],
  pagaron: ["pagar", "paid"],
  pinto: ["pintar", "I paint"],
  plantó: ["plantar", "planted", /rosas/],
  prende: ["encender", "light", /vela/],
  reparó: ["reparar", "repaired"],
  reposaba: ["reposar", "was resting"],
  rescataron: ["rescatar", "rescued"],
  rezó: ["orar", "prayed"],
  saludó: ["saluda", "greeted"],
  sembró: ["sembrar", "sowed"],
  soñó: ["soñar", "dreamed"],
  sudan: ["sudar", "sweat"],
  tocó: ["tocar", "touched", /tocó el hombro/],
  toman: ["beber", "drink", /café/],
  tomo: ["beber", "I drink", /café|atole/],
  venden: ["vender", "sell"], vendiendo: ["vender", "selling"],
};

// A shared picture is only valid for the meaning being taught. Keep
// the recording and progress key when an illustrated order changes sense.
function contextualPictures(line: string, parts: Piece[]) {
  for (const p of parts) {
    const other =
      (p.key === "arrastra" && /le arrastra el abrigo/i.test(line)) ||
      (p.key === "baja" && p.en.endsWith("lower")) ||
      (p.key === "sube" && /sube el agua|(?:humo|globo) sube/i.test(line)) ||
      (p.key === "subiendo" && /marea|nivel del mar/i.test(line)) ||
      (p.key === "cuenta" && /cuenta una historia/i.test(line)) ||
      (p.key === "llama" && /llama (a la barca|al (animal|barco|carro|pescador|tren))|puerta y llama/i.test(line)) ||
      (p.key === "llamó" && /campanadas|muchas cosas|los llamó/i.test(line)) ||
      (p.key === "llamar" && /testigo/i.test(line)) ||
      (p.key === "llamada" && /de los discípulos/i.test(line));
    if (!other) {
      const form = forms[p.key];
      if (!p.pic && !p.word && Array.isArray(form) && (!form[2] || form[2].test(line.toLowerCase()))) {
        p.pic = BY_ES.get(form[0])?.emoji ?? "";
        const phrase = p.es.toLowerCase().replace(/[.!?,¿¡]/g, "");
        const joined: Record<string,string> = {
          "me sonrió": "smiled at me", "me lo susurró": "whispered it to me",
          "le tocó": "touched", "lo esperó": "waited for him", "lo curó": "healed him",
          "lo rescataron": "they rescued him", "lo compró": "bought it", "me ayudó": "helped me",
          "me saludó": "greeted me", "me entrevistaron": "they interviewed me",
          "no acabó": "did not finish", "no miro": "I don't look",
        };
        p.en = joined[phrase] ?? form[1];
      }
      continue;
    }
    if (p.key === "cuenta") p.en = "tells";
    if (p.key === "sube" && /humo|globo/i.test(line)) p.en = "rises";
    p.pic = "";
    if (p.word) p.word = { ...p.word, emoji: "" };
  }
  if (cache.size > 400) cache.clear();
  cache.set(line, parts);
  return parts;
}
const cache = new Map<string, Piece[]>();
export function pieces(line: string): Piece[] {
  const have = cache.get(line); if (have) return have;
  if (LINE[line]) { const ps = LINE[line].map(([es, en, w]): Piece => { const [word, pic] = look(w), k = key(es); return { es, en, pic, word, order: !!G[k]?.[2], key: k }; }); return contextualPictures(line, ps); }
  const out: Piece[] = [], toks = line.split(/\s+/).filter(Boolean), mine = aboutOf(line);
  const meant = (k: string, i: number, after: string): Entry | undefined => {
    if (k === "sé" && (key(toks[i-1] ?? "") === "no" || after.startsWith("que "))) return ["I know", ""];
    if (k === "sobre" && /^(eso|vampiros|el ballet|su nuevo)( |$)/.test(after)) return ["about",""];
    const me = mine?.get(k); if (me && !/!/.test(me.en)) return [me.en.split(/[;,/(]/)[0].replace(/^(the|a|an) /, "").trim(), me.es];
    return mine && ROAD.has(k) ? own(k) ?? G[k] : sense(k, i ? key(toks[i - 1]) : "", after);
  };
  let es: string[] = [], en: string[] = [];
  const close = (k: string, [word, pic]: [Word | undefined, string], order: boolean, next = "") => {
    const said = es.join(" ").toLowerCase().replace(/[^\p{L}\d ]/gu, "").trim(); if (SHOWN[said]) [word, pic] = look(SHOWN[said]);
    if (order) pic = orderPicture(k, pic);
    const form = contextualForm(line,k);
    if (form) {
      const meaning = said === "en carro" && form.en === "cart" ? "by cart" : [...en.slice(0,-1),form.en].join(" ").trim();
      const command = order && form.en.endsWith("!");
      out.push({ es:es.join(" "), en:meaning, pic:form.emoji, word:form, order:command, key:command ? k : form.id });
      es=[]; en=[]; return;
    }
    const idiom = said === "la llama" && /la llama (come|camina|escupe|pasta)/i.test(line) ? "the llama" :
      said === "me siento" && /me siento en /i.test(line) ? "I sit" :
      said === "que entre en pánico" ? "to panic" :
      said === "por el este" ? "in the east" :
      said === "no sé" ? "I don't know" : said === "se llama" ? "is called" :
      said === "de nada" && /sirve de nada/i.test(line) ? "at all" :
      said === "no sirve" && /sirve de nada/i.test(line) ? "is no use" :
      said === "no hay" ? (next === "nada" ? "there is" : "there is no") : said === "sobre eso" ? "about that" :
      said === "sobre vampiros" ? "about vampires" : said === "sobre su nuevo" ? "about their new" : "";
    if (idiom) { word=undefined; pic=""; order=false; }
    const e = idiom || (said === "nada" && /no sé nada/i.test(line) ? "anything" : PIECE[said]?.replace(next && !JOIN.has(next) && !G[next]?.[2] ? / one$/ : /$^/, "") ?? english(en.filter(Boolean).join(" ")));
    out.push({ es: es.join(" "), en: e, pic, word, order, key: k }); es = []; en = [];
  };
  for (let i = 0; i < toks.length; i++) {
    let hit = 0;
    for (const n of [3, 2]) { const w = PHRASES.get(toks.slice(i, i + n).map(key).join(" ")); if (w && i + n <= toks.length) { es.push(...toks.slice(i, i + n)); en.push(w.en.split(/[;,/(]/)[0].trim()); close(key(w.es), [w, w.emoji ?? ""], false); hit = n; break; } }
    const two = `${key(toks[i])} ${key(toks[i + 1] ?? "")}`;
    if (!hit && G[two] && !/[.!?,…]$/.test(toks[i])) { es.push(toks[i], toks[i + 1]); en.push(G[two][0]); hit = 2; if (!JOINS.has(two) || /[.!?,…]$/.test(toks[i + 1])) close(two, look(G[two][1]), false); }
    if (hit) { i += hit - 1; continue; }
    const t = toks[i], k = key(t), stop = /[.!?,…]$/.test(t), after = stop ? "" : `${key(toks[i + 1] ?? "")} ${key(toks[i + 2] ?? "")} ${key(toks[i + 3] ?? "")}`.trim(), g = meant(k, i, after);
    es.push(t); if (g) en.push(prep(k, out[out.length - 1]?.key ?? "") ?? g[0]);
    if (JOIN.has(k) && !stop && i < toks.length - 1) continue;
    close(k, look(g?.[1]), !!g?.[2], after.split(" ")[0]);
  }
  if (es.length) close(key(es[es.length - 1]), [undefined, ""], false);
  const here = HERE[line]; if (here) for (const p of out) {
    const h = here[p.es.toLowerCase().replace(/[^\p{L}\d ]/gu, "").trim()]; if (!h) continue;
    if (typeof h === "string") p.en = h; else { p.en = h[0]; p.word = h[1] ? BY_ES.get(h[1]) : undefined; p.pic = p.word?.emoji ?? ""; }
  }
  return contextualPictures(line, out);
}

/** How often a piece has come by: kept with the save, up to 9. */
const met = (): Record<string, number> => (S().heard ??= {});
/** 2 = picture + Spanish + English, 1 = picture + Spanish, 0 = Spanish alone. */
export function help(p: Piece): 0 | 1 | 2 {
  if (!G[p.key] && !p.word && !p.en) return 0;
  const c = p.word ? rec(p.word.id) : null, n = met()[p.key] ?? 0;
  if (c && c.box >= 4) return 0;
  return n < 3 && !(c && c.box >= 2) ? 2 : n < 9 ? 1 : 0;
}
/** The line has been spoken: every piece of it comes one step nearer to standing alone. */
export function heardLine(ps: Piece[]): void {
  const m = met(); let changed = false;
  for (const p of ps) if (G[p.key] || p.word || p.en) { const n = m[p.key] ?? 0; if (n < 9) { m[p.key] = n + 1; changed = true; } }
  if (changed) commit();
}
/** How much that is new one spoken line may bring: one thing at the first two stops, two up to the fifth, three up to the tenth, then everything. */
export const budget = (at = route()): number => (at < 2 ? 1 : at < 5 ? 2 : at < 10 ? 3 : 99);
export type Told = { /** what the voice says */ say: string; /** everything of the line, in pieces; the ones that are not spoken are only pictures */ show: (Piece & { silent?: boolean })[]; whole: boolean };
/** What a line becomes for this player. `voiced` = is there a recording of it. `whole` = he asked for all of it (a tap). */
export function ladder(line: string, voiced: (t: string) => boolean, whole = false): Told {
  const ps = pieces(line), fresh = ps.filter((p) => help(p) === 2).length;
  if (whole || fresh <= budget() || ps.length < 2) return { say: line, show: ps, whole: true };
  const at = ps.findIndex((p) => p.order), g = at < 0 ? undefined : G[ps[at].key], say = g?.[3] ?? ps[at]?.key;
  if (!say || !voiced(say)) return { say: line, show: ps, whole: true };
  // Reuse the resolved part, including borrowed paintings, direct cells
  // and intentional text-only readings. A different recording (e.g.
  // guárdalas → guarda) needs its own command picture.
  const source = ps[at], same = say === source.key;
  const w = same ? source.word : orderWord(say);
  const lead: Piece = {
    es: `¡${say[0].toUpperCase()}${say.slice(1)}!`, en: same ? source.en : G[say]?.[0] ?? source.en,
    pic: same ? source.pic : w?.emoji ?? "", word: w, order: true, key: say,
  };
  return { say, show: ps.flatMap((p, i): Told["show"] => (i === at ? [lead] : p.pic && p.pic !== lead.pic ? [{ ...p, silent: true }] : [])), whole: false };
}
