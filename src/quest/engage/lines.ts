/** Fixed Spanish phrases of the engagement layer, shared by the UI and the voice corpus (so every one gets a clip). Numbers are never inside them. */
import type { Hook } from "./director";
import type { VisitorId } from "./surprise";
export const HOOK: Record<Hook["type"], [string, string, string]> = {
  chest_almost: ["🎁", "millas para el cofre del campamento", "miles to the camp chest"],
  chest_bar: ["🎁", "millas para el próximo cofre", "miles to the next chest"],
  almost_set: ["🎴", "cartas para completar la colección", "cards to finish the collection"],
  rival_close: ["🏁", "puntos para pasar a tu rival", "points to pass your rival"],
  next_stop: ["🛤️", "palabras para abrir el camino", "words to open the road"],
};

export const VIS: Record<VisitorId, { icon: string; es: string; line: string; en: string; go: string }> = {
  mercader: { icon: "🧳", es: "El Mercader", line: "Cambio tinta por cartas.", en: "I trade ink for cards.", go: "Ver mi álbum" },
  tormenta: { icon: "⛈️", es: "La Tormenta", line: "¡Corre y refúgiate!", en: "Run and take shelter!", go: "¡Vamos!" },
  perdido: { icon: "🧭", es: "El Peregrino Perdido", line: "¿Por dónde se va?", en: "Which way do I go?", go: "¡Vamos!" },
  dorada: { icon: "🌟", es: "La Palabra Dorada", line: "Hoy hay una palabra dorada escondida.", en: "A golden word is hidden today.", go: "¡A buscarla!" },
  mensajero: { icon: "✉️", es: "El Mensajero", line: "Traigo una carta para ti.", en: "I bring you a letter.", go: "Leer la carta" },
};
export const RAR_ES = { common: "Común", rare: "Rara", golden: "Dorada" } as const;
export const STATE_ES = ["Sin ver", "Vista", "Aprendiendo", "Conocida", "Dominada", "Dorada"];
