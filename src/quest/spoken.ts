/**
 * Every line the quest speaks, in ONE place. Call sites build their text with these helpers and
 * `questLines()` (corpus.ts) lists every possible output, so scripts/gen-voice-clips.ts can pre-generate a clip
 * for each (the owner's device has no usable Spanish device voice — clips are what it can hear).
 * Add a new spoken string here, never inline, or it will be silent on such devices.
 */
export const T = {
  welcome: "Bienvenido, peregrino. Tu camino empieza aquí.",
  boy: "Soy un niño.",
  girl: "Soy una niña.",
  path: "Mi camino.",
  armor: "Tu armadura.",
  cross: "Al pie de la Cruz, tu carga cayó. Ahora llevas un manto blanco.",
  celeste: "¡Llegaste a la Ciudad Celestial! Muy bien, peregrino.",
  lose: "¡Casi! Inténtalo otra vez.",
  pairs: "Encuentra las parejas",
  match: "Une cada palabra con su pareja",
  watch: "Mira y escucha",
  yourTurn: "Tu turno",
  numbersInOrder: "Toca los números en orden",
  push: "Empuja cada caja a su dibujo",
  villageDone: "¡Encontraste todas las palabras de la aldea! Muy bien.",
  missions: "Misiones.",
  chestCoins: "¡Un cofre del tesoro! Ganaste quince monedas más.",
  examPass: "¡Aprobaste el examen! Muy bien, peregrino.",
  examFail: "Casi. Practica un poco más y vuelve a intentarlo.",
  villageLeave: "Volvemos al camino.",
  roadClosed: "El camino está cerrado. Juega primero con la gente de aquí.",
  roadReady: "El camino sigue. ¡Corre y salta hasta la bandera!",
  roadOpen: "¡El camino está abierto! Sigue adelante, peregrino.",
  stationLocked: "Todavía no llegaste aquí. Sigue el camino.",
  daily: "¡Qué bueno verte otra vez! Aquí tienes un regalo.",
  roadFail: "Casi llegas. ¡Inténtalo otra vez!",
  goldenHour: "¡Hora dorada!",
  chestFound: "¡Ganaste un cofre!",
  restTime: "Es hora de descansar.",
  chestOpen: "¡Mira lo que hay dentro!",
  album: "Mi álbum.",
  league: "Liga.",
} as const;

export const npcLine = (name: string, greet: string) => `${name}. ${greet}`;
export const howLine = (howto: string) => `¿Cómo se juega? ${howto}`;
export const winLine = (coins: number) => `¡Muy bien! Ganaste ${coins} monedas.`;
export const pieceLine = (es: string, mat: string) => `${es}, ${mat}.`;
export const upgradeLine = (es: string, mat: string) => `¡Mejora! ${es}, ${mat}.`;
export const chestLine = (es: string, mat: string) => `¡Un cofre del tesoro! ${es}, ${mat}.`;
export const missionLine = (title: string) => title;
export const touchLine = (es: string, say: string) => `${es}. ${say}`;

