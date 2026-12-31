// Local performances by the adventure guide. Picture words come from Palabra.
// Each Bible reading is paired with the printed verse in scripture.ts.
export const promptUrl = "/secret/prompts-e4da069d.mp3";
export const prompts = {
  chest: "Toca el mapa para ir al cofre.",
  bring: "Trae esta ficha.",
  red: "Lleva la ficha a la llave roja.",
  blue: "Lleva la ficha a la llave azul.",
  lamp: "Lleva la ficha a un farol.",
  one: "Lleva la ficha al número uno.",
  quiz: "Para ganar la llave, ¿qué dibujo va con esta palabra?",
  earned: "¡Ya tienes la llave!",
  seek: "Busca el pergamino en la última caja.",
  found: "¡Encontraste el pergamino!",
  remember: "Escucha el versículo. Te ayudará a vencer al dragón.",
  missing: "Usa tu pergamino. ¿Qué palabra falta?",
} as const;
const timing = {
  chest: [0.0, 2.44],
  bring: [2.54, 1.47],
  red: [4.11, 2.69],
  blue: [6.9, 2.69],
  lamp: [9.69, 2.15],
  one: [11.94, 2.48],
  quiz: [14.52, 3.1],
  earned: [17.72, 1.94],
  seek: [19.76, 2.94],
  found: [22.8, 2.21],
  remember: [25.11, 3.05],
  missing: [28.26, 2.74],
} as const;
export const narration = new Map<string, readonly [number, number]>();
for (const key of Object.keys(timing) as (keyof typeof timing)[]) narration.set(prompts[key], timing[key]);
