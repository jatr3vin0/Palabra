import type { Run } from "./run";

// Each group of three is a section. Keep the first teaching wave simple,
// introduce combinations, then recall an earlier move out of order.
const rounds = [
  "012 103 210 321 023",
  "021 203 130 213 102",
  "031 210 312 021 302",
  "102 310 123 201 320",
  "120 321 031 302 013",
  "130 201 320 103 212",
  "201 023 102 312 031",
  "213 012 310 231 203",
  "230 132 013 201 312",
  "301 210 123 031 203",
  "312 031 202 130 213",
  "320 123 021 302 130",
  "023 132 310 213 102",
  "132 013 210 321 032",
  "231 302 123 010 321",
].map((line) => line.replace(/ /g, ""));
export function task(s: Run) {
  const n = s.map.level - 1,
    turn = s.stage * 3 + s.phase;
  // A different permutation for each sport keeps the campaigns independent.
  return Number(rounds[(n * (s.map.index % 2 ? 7 : 11)) % 15][turn]);
}

const instructions: Partial<Record<Run["id"], string[]>> = {
  aviones: ["Intercepta la patrulla", "Rescata al piloto", "Rompe el convoy", "Esquiva al caza"],
  escuadron: ["Abre las alas", "Junta las alas", "Cambia de flanco", "Protege la nave"],
  defensor: ["Busca al piloto", "Llena el depósito", "Recoge las cajas", "Busca al náufrago"],
  tunel: ["Dispara al núcleo", "Atrapa la cápsula", "Rompe las placas", "Devuelve el cometa"],
  calle: ["Mira el tráfico", "Espera el verde", "Cruza las vías", "Sube a la balsa"],
  aventura: ["Salta la grieta", "Cruza el puente", "Esquiva las rocas", "Salta la barrera"],
  piedras: ["Elige una piedra", "Rebota en las hojas", "Cruza la corriente", "Evita las grietas"],
  honda: ["Derriba la torre", "Rompe la base", "Enciende la mecha", "Pasa el escudo"],
  meteoros: ["Recoge el mineral", "Llévalo al puerto", "Rompe el asteroide", "Frena en el remolino"],
  neon: ["Pulsa cerca del rival", "Carga el cristal", "Atrae al rival", "Une los polos"],
  capsulas: ["Atrapa las cápsulas", "Llévalas al puerto", "Embiste las minas", "Busca la pareja"],
  comando: ["Apunta y dispara", "Rompe los escudos", "Captura la base", "Busca cobertura"],
  zona: ["Apunta al convoy", "Cruza la escolta", "Sigue el sonar", "Intercepta al veloz"],
  flipper: ["Enciende las luces", "Rompe los bloques", "Busca la rampa", "Enciende dos seguros"],
  carriles: ["Pasa entre banderas", "Salta los troncos", "Pasa por debajo", "Elige la rampa"],
};
export function missionCue(s: Run) {
  if (s.id === "laberinto" && s.room?.plates?.length) return "Pisa la baldosa";
  const text = instructions[s.id]?.[s.task] ?? "";
  if (s.course) return "";
  if (s.dogfight && s.boss) return "Apunta al punto débil";
  if (s.id === "defensor" && s.task === 2 && s.cargo === 1) return "Busca la otra caja";
  if (s.id === "defensor" && s.carrying)
    return ["Llévalo al barco", "Apaga el fuego", "Entrega las cajas", "Vuelve al faro"][s.task];
  if (s.id === "capsulas" && s.task === 3 && s.cargo) return "¡Falta una!";
  if (s.id === "capsulas" && s.carrying) return "Suelta en el puerto";
  if (s.id === "meteoros" && s.carrying) return "Frena en el puerto";
  if (s.id === "neon" && s.carrying) return s.task === 3 ? "Toca el otro polo" : "¡Descarga!";
  if (s.id === "piedras" && s.active) return "";
  if (s.id === "aventura" && s.fallTime) return "¡A la cornisa!";
  if (s.id === "tunel" && s.task === 3 && s.lock) return "¡Dispara!";
  if (s.id === "comando" && s.task === 3 && s.lock) return "¡Sal y dispara!";
  if (s.id === "comando" && s.task === 3 && !s.lock) return "Cúbrete detrás del muro";
  if (s.id === "flipper" && s.flipCue) return "¡Toca ahora!";
  if (s.id === "calle" && s.task === 1) return signal(s) ? "¡Cruza!" : "Espera el verde";
  return text;
}
export const signal = (s: Run) => s.age % 6 > 2.25;
export function laneKind(s: Run, i: number) {
  return [
    [1, 1, 2, 1],
    [2, 0, 2, 1],
    [3, 1, 3, 2],
    [4, 1, 0, 4],
  ][s.task][i % 4];
}
export function bank(s: Run) {
  const phase = (s.map.level + s.stage + s.hits) % 3;
  return { x: phase === 0 ? 0 : phase === 1 ? -3.5 : 3.5, z: 10.43 };
}
export const ferry = (s: Run) => s.crossing + 1.65 * Math.sin(s.t * 1.95);
export const ford = (s: Run) => s.refuge + 1.6;
export function sideStone(s: Run) {
  const q = s.target;
  return { x: q.x > 0 ? q.x - 3.6 : q.x + 3.6, z: q.z + 0.38 };
}
export const cover = (s: Run) => (s.target.x < 0 ? -3.1 : 3.1);
export const wallOpen = (s: Run) => s.t % 3.4 > 1.25;
export const bay = (s: Run) => 2.3 + ((s.hits + 3 * s.stage + s.map.level) % 3) * 3.56;
export function pulsePoint(s: Run) {
  const i = (s.hits + s.map.level + s.stage) % 4;
  return { x: [-3, 3.3, -2.95, 3][i], z: [3.5, 8.8, 9.2, 3][i] };
}
export function nextRelay(s: Run) {
  const p = pulsePoint(s);
  return s.carrying ? { x: -p.x, z: 12 - p.z } : p;
}
export function pass(s: Run) {
  const x = ((s.hits + s.map.level + s.stage) % 2 ? 1 : -1) * 2.38;
  return { x, z: 5.92 };
}
export const slingReady = (s: Run) => s.task !== 3 || (s.t + 0.56) % 3.4 > 1.4;
export const half = (s: Run) => s.stage * 3 + s.phase;
