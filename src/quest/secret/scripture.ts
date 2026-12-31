// Keep the printed verse, its reading and the last-blow question together.
// Only the vocabulary distractors come from the shared word list.
type Reading = {
  reference: `${string} (RVR${1960 | 1995})`;
  verse: string;
  recording: `/secret/${string}.mp3`;
  es: string;
  distractors: string[];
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
    distractors: ["queso", "agua", "sal"],
  }),
  salmo: scroll({
    reference: "Salmo 119:105 (RVR1960)",
    verse: "Lámpara es a mis pies tu palabra, Y lumbrera a mi camino.",
    recording: "/secret/salmo-816a1a55.mp3",
    es: "camino",
    distractors: ["río", "campo", "norte"],
  }),
};

export function chooseScroll(preview: string | null) {
  if (preview === "mateo" || preview === "salmo") return scrolls[preview];
  return Math.random() < 0.68 ? scrolls.salmo : scrolls.mateo;
}
