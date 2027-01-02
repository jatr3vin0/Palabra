// Keep the printed verse, its reading and the last-blow question together.
// Only these word forms have pictures and occur verbatim in each reading.
type Reading = {
  reference: `${string} (RVR1960)`;
  verse: string;
  recording: `/secret/${string}.mp3`;
  es: string;
  blanks: string[];
};

function scroll(reading: Reading) {
  return { ...reading, missing: reading.verse.replace(reading.es, "___") };
}

export const scrolls = {
  efesios: scroll({
    reference: "Efesios 6:16 (RVR1960)",
    verse: "Sobre todo, tomad el escudo de la fe, con que podáis apagar todos los dardos de fuego del maligno.",
    recording: "/secret/efesios-f743cf84.mp3",
    es: "escudo",
    blanks: ["escudo", "fuego"],
  }),
  mateo: scroll({
    reference: "Mateo 6:11 (RVR1960)",
    verse: "El pan nuestro de cada día, dánoslo hoy.",
    recording: "/secret/mateo-472512da.mp3",
    es: "pan",
    blanks: ["pan", "día", "hoy"],
  }),
  salmo: scroll({
    reference: "Salmo 119:105 (RVR1960)",
    verse: "Lámpara es a mis pies tu palabra, Y lumbrera a mi camino.",
    recording: "/secret/salmo-816a1a55.mp3",
    es: "camino",
    blanks: ["camino", "la lámpara", "palabra"],
  }),
};

export function chooseScroll(preview: string | null) {
  if (preview === "efesios" || preview === "mateo" || preview === "salmo") return scrolls[preview];
  return Math.random() < 0.68 ? scrolls.salmo : scrolls.mateo;
}

// Chapter links, lesson planning and resume must agree on the reading.
// The first four chapters still allow the preview's choice of reading.
export function fixedVerse(level: number): keyof typeof scrolls | null {
  if (level < 5) return null;
  if (level === 5 || level === 9 || level === 12) return "efesios";
  return level === 8 ? "mateo" : "salmo";
}

export function chapterVerse(level: number, requested: string | null) {
  return fixedVerse(level) ?? requested ?? (level === 2 ? "mateo" : level >= 3 ? "salmo" : null);
}
