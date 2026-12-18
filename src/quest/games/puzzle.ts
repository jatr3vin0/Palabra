import { prism } from "./columnas";
import { crystalDuel } from "./crystalDuel";
import { clinic } from "./clinic";
import { tower } from "./bloques";
import { mission } from "./review";

export const bloques = mission({
  id: "bloques",
  mechanic: "row-stack",
  name: { es: "Bloques de Palabras", en: "Word Blocks" },
  icon: "🧱",
  howto: {
    es: "Completa líneas. Usa la palabra que oyes para frenar la caída.",
    en: "Clear lines. Use the named bonus to slow the fall.",
  },
  theme: "night",
  goal: 10,
  dpad: false,
  make: tower,
});
export const columnas = mission({
  id: "columnas",
  mechanic: "jewel-cycle",
  name: { es: "Columnas de Gemas", en: "Gem Columns" },
  icon: "💎",
  howto: {
    es: "Junta tres gemas iguales. La palabra correcta frena la caída.",
    en: "Match three gems. The named bonus slows the fall.",
  },
  theme: "cave",
  goal: 10,
  dpad: false,
  make: prism,
});
export const pildoras = mission({
  id: "pildoras",
  mechanic: "linked-capsules",
  name: { es: "Pastillas y Virus", en: "Pills & Germs" },
  icon: "💊",
  howto: {
    es: "Junta cuatro colores iguales. Elimina los virus antes de quedarte sin dosis.",
    en: "Match four of one color. Cure all viruses before doses run out.",
  },
  theme: "meadow",
  goal: 10,
  dpad: false,
  make: clinic,
});
export const gemas = mission({
  id: "gemas",
  mechanic: "crystal-chain",
  name: { es: "Gemas Rompedoras", en: "Crash Gems" },
  icon: "🔮",
  howto: {
    es: "Revienta grupos con gemas brillantes para atacar al rival.",
    en: "Burst matching groups with bright gems to attack your rival.",
  },
  theme: "sunset",
  goal: 10,
  dpad: false,
  make: crystalDuel,
});
