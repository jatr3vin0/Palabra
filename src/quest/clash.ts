import { similarActions } from "./actionWords";
/**
 * Two words that must never be answers to the same question: whoever knows the right one must never have to guess.
 * One place for the 55 games and the 40 roads (`pickWords` in store.ts, the portals). Checked by scripts/inspect/pictures.ts.
 *  1. the same word, or a shared meaning (hablar "to speak, to talk" / charlar "to chat, to talk")
 *  2. the same picture, or one that looks the same (data/lookalikes.json is measured from the drawings; emoji share a sign)
 *  3. one picture that is also a right answer for the other word (fruta / manzana, animal / perro)
 */
import type { Word } from "./words";
import same from "./data/lookalikes.json";
import seen from "./data/clash-seen.json"; // pairs that looked alike to the eye of a reviewer (all 5,183 pictures, docs/WORD-CHECK.md)

const SAME = new Set(Object.entries(same as Record<string, string[]>).flatMap(([a, bs]) => bs.flatMap((b) => [a + "|" + b, b + "|" + a])));
const bare = (t: string): string => t.toLowerCase().replace(/^(el|la|los|las|the|a|an|to) /, "").replace(/\s*\(.*?\)/g, "").trim();
const senses = (w: Word): string[] => (w.enLong ?? w.en).split(/[,;/]/).map(bare).filter((s) => s.length > 1);
/** Signs that say nothing alone: numbers, calendars, clocks, arrows, question marks. */
const FRAME = new Set([..."❓❗⏪⏩➡⬅⬆⬇↩↪➕✅❌🚫📅📆🗓0123456789🔟"]);
const signs = (e: string): Set<string> => new Set([...e.replace(/[\u{1F3FB}-\u{1F3FF}\uFE0F\u20E3\u200D♀♂]/gu, "")].filter((c) => !FRAME.has(c)));
/** Whole → parts: the picture of a part is a right answer for the whole. */
const COVERS: Record<string, string[]> = {
  "dar la mano": ["conocer","mucho gusto","saludar","saludo"],
  "castaño": ["pelo","cabello","rubio","morena","moreno"],
  paga: ["salario","pago","pagar","calendario","dinero"],
  docena: ["huevo","doce"], quinto: ["quinta","niño","cinco"], quinta: ["niña","cinco"],
  duplicar: ["doble","helado"], doble: ["helado"], terrible: ["horrible"],
  gracias: ["muchas gracias"], perdón: ["lo siento", "disculpe", "pedir perdón"], "lo siento": ["disculpe"], adiós: ["hasta luego", "hasta mañana"], "hasta luego": ["hasta mañana"],
  // Silent h and Mexican seseo. A sound-only cue cannot pick between these.
  hola: ["ola", "buenos días", "buenas tardes", "buenas noches", "mucho gusto"], hoy: ["día"], techo: ["cielo", "suelo"], // (the two rooms with an arrow look alike when small)
 
  ganó: ["ganador", "primero", "podio", "victoria", "premio", "campeón"],
  hermano: ["niño", "niños", "amigos", "amigo", "hermana", "hermanos"],
  toca: ["tambor", "batería", "tocar"], luego: ["mariposa", "oruga"],
  barato: ["coche", "carro", "auto", "automóvil", "juguete", "moneda"], // its picture is a red car for one coin (found by Codex in Escalada)
  sucio: ["barro"], mojado: ["agua", "lluvia", "llueve"], hijo: ["hermano", "familia"], hija: ["hermana", "familia"],
  fruta: ["manzana", "uva", "naranja", "plátano", "pera", "fresa", "limón", "sandía", "melón", "piña", "cereza", "durazno", "fruto", "mandarina", "ciruela", "coco", "higo"],
  comida: ["pan", "queso", "huevo", "carne", "sopa", "fruta", "pescado", "desayuno", "almuerzo", "cena", "arroz", "ensalada", "alimento", "banquete", "plato"],
  alimento: ["pan", "queso", "huevo", "carne", "manzana", "pollo", "fruta"],
  bebida: ["agua", "leche", "vino", "café", "jugo", "limonada", "licuado", "refresco", "té"],
  animal: ["perro", "gato", "caballo", "vaca", "oveja", "león", "pez", "pájaro", "burro", "camello", "conejo", "elefante", "mono", "ganado", "cerdo", "cabra"],
  ave: ["pájaro", "paloma", "gallina", "gallo", "pollo", "águila", "pato", "canario", "loro"], pájaro: ["paloma", "águila", "canario", "loro", "gaviota", "golondrina", "cuervo"],
  ropa: ["camisa", "vestido", "pantalón", "abrigo", "falda", "zapato", "zapatos", "sombrero", "playera", "prenda", "chamarra", "traje", "túnica", "manto"],
  gente: ["familia", "grupo", "amigos", "amigo", "amiga", "comunidad", "multitud", "vecindario", "pueblo"], familia: ["madre", "padre", "hijo", "hija", "mamá", "papá", "hermano", "hermana", "padres"],
  persona: ["hombre", "mujer", "niño", "niña", "gente", "señor", "señora", "joven", "adulto"], hombre: ["padre", "abuelo", "señor", "rey", "hijo", "hermano", "tío", "amigo", "vecino"], mujer: ["madre", "abuela", "señora", "reina", "hija", "hermana", "tía", "amiga", "vecina"],
  niño: ["hijo", "hermano", "chico", "bebé", "muchacho"], niña: ["hija", "hermana", "chica", "muchacha"],
  casa: ["caza", "edificio", "habitación", "cabaña", "pueblo", "vivo", "vive", "piso", "condominio", "techo"], edificio: ["casa", "iglesia", "hotel", "escuela", "hospital", "piso", "universidad", "palacio", "castillo"], ciudad: ["edificio", "calle", "pueblo", "barrio"], pueblo: ["aldea", "barrio", "ciudad"],
  lámpara: ["linterna", "foco"], /* half of Mexico says lámpara for the flashlight too */
  agua: ["río", "mar", "lago", "lluvia", "llueve", "gota", "fuente", "ola", "sudor", "arroyo", "mojado"], río: ["arroyo", "puente", "canal"], mar: ["ola", "playa", "costa", "océano", "isla", "barco", "puerto"], playa: ["mar", "verano", "costa", "isla", "arena"],
  árbol: ["bosque", "pino", "olivo", "planta", "rama", "palmera"], bosque: ["árbol", "selva", "pino"], planta: ["hierba", "flor", "árbol", "hoja", "sembrar", "crece", "crecer"], flor: ["jardín", "rosa", "girasol", "primavera", "bonita", "margarita", "ramo"], campo: ["hierba", "trigo", "granja", "pasto", "cultivo"],
  montaña: ["colina", "cumbre", "cima", "monte", "volcán", "valle", "cordillera"], colina: ["monte", "cima", "cumbre"], piedra: ["roca", "rocas"], mano: ["semilla", "palma", "dedo", "la mano", "toca"], camino: ["calle", "sendero", "carretera", "senda", "vía", "ruta", "avenida"], calle: ["carretera", "avenida"],
  cielo: ["nube", "sol", "estrella", "luna", "nublado", "tiempo"], noche: ["luna", "estrella", "oscuro", "tinieblas", "oscuridad", "buenas noches"], día: ["sol", "mañana", "buenos días", "hace sol", "amanecer"], sol: ["verano", "calor", "caliente", "hace sol", "hace calor"], nieve: ["invierno", "frío", "hielo", "hace frío"], "buenos días": ["sol", "amanecer", "mañana"], "buenas noches": ["luna", "dormir", "duermo", "me acuesto"],
  cuerpo: ["brazo", "pierna", "mano", "pie", "cabeza", "espalda", "hombre", "persona"], cara: ["ojo", "boca", "nariz", "feliz", "contento", "cabeza"], cama: ["dormir", "duermo", "habitación", "recámara", "me acuesto", "descansar"],
  libro: ["leer", "lee", "biblioteca", "página", "biblia", "cuento", "estudiar"], tienda: ["mercado", "compro", "comprar", "vende", "vender", "supermercado"], dinero: ["moneda", "rico", "precio", "pagar", "compro", "billete", "gastar"], feliz: ["alegría", "reír", "contento", "alegre", "sonrisa", "sano", "alegrarse"], triste: ["llorar", "tristeza"], enojado: ["enojo", "furioso", "ira"], barco: ["mar", "bote", "buque", "barca", "navegar", "puerto"], coche: ["carro", "conducir", "auto", "taxi", "vehículo", "automóvil"], música: ["canción", "cantar", "piano", "violín", "guitarra", "tambor"], fuego: ["llama", "incendio", "calor", "caliente", "fogata", "quemar"], enfermo: ["fiebre", "dolor", "medicina", "gripe"], médico: ["hospital", "enfermo", "doctor", "enfermero", "curar"],
};
const COV = new Set([...Object.entries(COVERS), ...(seen as [string, string][]).map(([a, b]): [string, string[]] => [bare(a), [bare(b)]])].flatMap(([a, bs]) => bs.flatMap((b) => [a + "|" + b, b + "|" + a])));

// One learning card can have different spoken forms. The result for
// lanzar / lanza (spear) cannot decide lanza! / lanza on another board.
const memo = new WeakMap<Word, WeakMap<Word, boolean>>();
export function clash(a: Word, b: Word): boolean {
  if (a.id === b.id) return true;
  if (a.id > b.id) [a,b] = [b,a];
  let row = memo.get(a);
  if (!row) memo.set(a, row = new WeakMap());
  let v = row.get(b);
  if (v === undefined) row.set(b, v = test(a, b));
  return v;
}
function test(a: Word, b: Word): boolean {
  if (similarActions(a.emoji, b.emoji)) return true;
  const x = bare(a.es), y = bare(b.es);
  if (x === y || COV.has(x + "|" + y) || SAME.has(a.emoji.slice(4) + "|" + b.emoji.slice(4))) return true;
  const sa = senses(a); if (senses(b).some((s) => sa.includes(s))) return true;
  if (!a.emoji || !b.emoji) return false;
  if (a.emoji === b.emoji) return true;
  if (a.emoji.startsWith("pic:") || b.emoji.startsWith("pic:")) return false;
  const ea = signs(a.emoji); for (const c of signs(b.emoji)) if (ea.has(c)) return true;
  return false;
}
