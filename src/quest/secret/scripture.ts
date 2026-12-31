// Keep the printed verse, its reading and the last-blow question together.
// Only these word forms have pictures and occur verbatim in each reading.
type Reading = {
  reference: `${string} (RVR${1960 | 1995})`;
  verse: string;
  recording: `/secret/${string}.mp3`;
  es: string;
  blanks: string[];
};

function scroll(reading: Reading) {
  return { ...reading, missing: reading.verse.replace(reading.es, "___") };
}

export const scrolls = {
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
  if (preview === "mateo" || preview === "salmo") return scrolls[preview];
  return Math.random() < 0.68 ? scrolls.salmo : scrolls.mateo;
}
