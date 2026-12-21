import type { LessonId } from "./lessons";

const region = {
  threshold: 0,
  ditch: 1,
  canyon: 2,
  bridge: 3,
  garden: 4,
  crypt: 5,
  market: 6,
  spires: 7,
  storm: 8,
  throne: 9,
} as const;
const power = {
  reach: 0,
  opener: 1,
  repel: 2,
  slow: 3,
  chain: 4,
  mirror: 5,
  block: 6,
  warp: 7,
  heal: 8,
  speed: 9,
} as const;

// The last guardian fights in terrain suited to its campaign. The gift
// rewards a movement or timing skill the player has already practiced there.
export const finales = {
  deletrea: [region.threshold, power.slow],
  frases: [region.threshold, power.repel],
  carriles: [region.threshold, power.warp],
  comando: [region.threshold, power.block],
  modulo: [region.threshold, power.mirror],

  ladrillos: [region.ditch, power.chain],
  calle: [region.ditch, power.heal],
  barriles: [region.ditch, power.block],
  empuja: [region.ditch, power.opener],
  buscaminas: [region.ditch, power.slow],
  tuberias: [region.ditch, power.speed],

  escalada: [region.canyon, power.warp],
  honda: [region.canyon, power.reach],
  aviones: [region.canyon, power.block],
  selva: [region.canyon, power.heal],
  carrera: [region.canyon, power.speed],
  justa: [region.canyon, power.opener],

  defensor: [region.bridge, power.block],
  vuelo: [region.bridge, power.warp],
  aventura: [region.bridge, power.heal],
  piedras: [region.bridge, power.opener],
  conecta: [region.bridge, power.repel],

  serpiente: [region.garden, power.warp],
  parejas: [region.garden, power.mirror],
  bandejas: [region.garden, power.speed],
  hamburguesa: [region.garden, power.heal],
  pompas: [region.garden, power.slow],
  arcoiris: [region.garden, power.chain],

  laberinto: [region.crypt, power.warp],
  adivina: [region.crypt, power.slow],
  ahorcado: [region.crypt, power.block],
  crucigrama: [region.crypt, power.repel],
  excava: [region.crypt, power.reach],
  piramide: [region.crypt, power.mirror],

  bloques: [region.market, power.chain],
  columnas: [region.market, power.repel],
  pildoras: [region.market, power.heal],
  gemas: [region.market, power.mirror],
  comecocos: [region.market, power.warp],

  simon: [region.spires, power.slow],
  rayo: [region.spires, power.opener],
  campanas: [region.spires, power.chain],
  capsulas: [region.spires, power.speed],
  meteoros: [region.spires, power.block],
  nieve: [region.spires, power.heal],

  escuadron: [region.storm, power.repel],
  invasores: [region.storm, power.reach],
  flipper: [region.storm, power.warp],
  burbujas: [region.storm, power.slow],
  tunel: [region.storm, power.speed],

  neon: [region.throne, power.mirror],
  zona: [region.throne, power.block],
  misiles: [region.throne, power.repel],
  bombas: [region.throne, power.opener],
  ciempies: [region.throne, power.chain],
} as const satisfies Record<LessonId, readonly [number, number]>;
