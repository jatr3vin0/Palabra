// Whole performances, with start and duration in seconds. Keep the captions with the cuts.
export const womenUrl = "/secret/peregrinas-19482587.mp3";
export const performances = [
  ["esperanza", "Sigue las huellas de luz.", 0.0000, 2.5700],
  ["esperanza", "Encontré agua.", 2.6700, 1.6700],
  ["esperanza", "Toma la luz.", 4.4400, 1.3600],
  ["esperanza", "¡Despierta!", 5.9000, 1.3500],
  ["esperanza", "El Castillo de la Duda", 7.3500, 2.6000],
  ["esperanza", "No me dejes dormir. Camina conmigo.", 10.0500, 3.6000],
  ["esperanza", "Hablemos. Si me oyes, todavía hay tiempo.", 13.7500, 4.2700],
  ["esperanza", "Dame una moneda y lo distraigo.", 18.1200, 3.3600],
  ["esperanza", "¡Sigue adelante!", 21.5800, 2.3800],
  ["discrecion", "Soy Discreción. Escucha y elige.", 24.0600, 3.5200],
  ["discrecion", "Escucha y elige el dibujo.", 27.6800, 2.7800],
  ["prudencia", "Soy Prudencia. Escucha la hora.", 30.5600, 3.5400],
  ["caridad", "Soy Caridad. Necesitamos luz para las familias.", 34.2000, 4.1200],
  ["caridad", "Guardé un escudo para ti. ¿Lo aceptas?", 38.4200, 3.6600],
  ["caridad", "Tu escudo es más fuerte.", 42.1800, 2.5000],
  ["piedad", "Soy Piedad. Recoge lo bueno y deja lo malo.", 44.7800, 3.7700],
  ["piedad", "Muestra compasión. Toma pan.", 48.6500, 3.3200],
  ["paciencia", "Practica la paciencia. Espera bajo la palma.", 52.0700, 3.9000],
  ["paciencia", "¡Gracias!", 56.0700, 1.2700],
  ["cristiana", "¡Vamos a liberar a los prisioneros!", 57.4400, 3.2200],
  ["cristiana", "Tengo pan. ¿Me das una moneda para los cautivos?", 60.7600, 4.2700],
  ["cristiana", "Mis hijos casi se duermen. Toma un poco de agua.", 65.1300, 4.2500],
  ["cristiana", "¡Un corazón para ti!", 69.4800, 2.3800],
  ["desconfianza", "Mi esposo duerme. Por tres monedas te muestro un atajo.", 71.9600, 4.5600],
  ["desconfianza", "¡Ja, ja! Ahora sí te va a encontrar.", 76.6200, 3.4100],
] as const;

// These short responses have a narrator or a male counterpart, too.
// Only use the women's recording when the scene supplies a female speaker.
const shared = new Set(["¡Gracias!", "Escucha y elige el dibujo.", "¡Sigue adelante!",
  "Tu escudo es más fuerte.", "¡Un corazón para ti!"]);
const names = new Set<string>(performances.map(([role]) => role));
export const isWoman = (actor: string) => names.has(actor) || actor === "burbuja";
export const visitorVoice = (face: string, dream = false) =>
  face === "mama" ? "cristiana" : face === "mujer" ? (dream ? "burbuja" : "desconfianza") : face;

function takeFor(text: string, actor: string) {
  if (actor === "burbuja" || (actor ? !names.has(actor) : shared.has(text))) return;
  return performances.find(([role, line]) =>
    line === text && (!actor || actor === role || shared.has(line)));
}

export function womanCut(text: string, actor = "") {
  const take = takeFor(text, actor);
  if (take) return [take[2], take[3]] as const;
}

// The nearest person can be standing beside a word, hazard or puzzle.
// Only show a female portrait when the character is the one speaking.
export function dialoguePortrait(text: string, actor: string, nearby: string) {
  if (actor === "burbuja") return "mujer";
  const take = takeFor(text, actor);
  if (take) {
    const role = actor || take[0];
    return role === "cristiana" ? "mama" : role === "desconfianza" ? "mujer" : role;
  }
  return isWoman(visitorVoice(nearby)) ? "" : nearby;
}
