// Local performances by the adventure guide. Picture words come from Palabra.
// Each Bible reading is paired with the printed verse in scripture.ts.
export const promptUrl = "/secret/prompts-7f0115fd.mp3";
export const prompts = {
  chest: "Toca el mapa para ir al cofre.",
  bring: "Trae esta ficha.",
  red: "Lleva la ficha a la llave roja.",
  blue: "Lleva la ficha a la llave azul.",
  lamp: "Lleva la ficha a una lámpara.",
  twoLamps: "Prende las otras dos lámparas.",
  lastLamp: "Prende la última lámpara.",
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
  lamp: [9.69, 2.16],
  twoLamps: [11.95, 2.214],
  lastLamp: [14.264, 1.99],
  one: [16.354, 2.48],
  quiz: [18.934, 3.1],
  earned: [22.134, 1.94],
  seek: [24.174, 2.94],
  found: [27.214, 2.21],
  remember: [29.524, 3.05],
  missing: [32.674, 2.74],
} as const;
export const narration = new Map<string, readonly [number, number]>();
for (const key of Object.keys(timing) as (keyof typeof timing)[]) narration.set(prompts[key], timing[key]);

export const harborLines = {
  carry:"lleva", at:"a", toward:"al", mill:"molino", bells:"la campana", water:"agua", fountain:"la fuente",
  turn:"gira", cross:"¡Cruza el puente!", rise:"¡Sube el agua!", snake:"Serpiente",
  touch:"toca", to:"para", rotate:"girar", treasure:"El cofre de oro",
} as const;
