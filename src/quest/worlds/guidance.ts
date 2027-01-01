import type { Id } from "./chart";
import type { Run } from "./run";

// Each part is a shipped narrator recording. Keep instructions short, even offline.
export const opening: Record<Id, string> = {
  aviones: "mueve apunta esquiva",
  escuadron: "apunta esquiva dispara",
  carrera: "esquiva toca para velocidad",
  carriles: "cambia salta",
  defensor: "apunta protege",
  tunel: "gira dispara",
  calle: "espera cruza",
  aventura: "mueve salta",
  laberinto: "busca recoge",
  piedras: "apunta salta",
  honda: "apunta suelta",
  meteoros: "gira apunta dispara",
  neon: "mueve esquiva",
  capsulas: "sube baja dispara",
  comando: "apunta dispara",
  zona: "mueve dispara",
  flipper: "espera toca en verde",
  selva: "espera salta en verde",
};
export const powers = "elige escudo protección fuerza potencia".split(" ");
export const tasks = [
  ["Recoge al piloto", "recoge al piloto"],
  ["Sigue el círculo", "sigue el círculo"],
  ["Apunta y dispara", "apunta dispara"],
  ["Cruza en verde", "cruza en verde"],
  ["Toca cada círculo", "toca el círculo"],
  ["Gira con el círculo", "sigue el círculo"],
  ["Espera dentro", "espera dentro"],
  ["Sigue y carga", "sigue el círculo carga"],
  ["Toca en verde", "toca en verde"],
  ["Mantén el escudo", "mantener escudo"],
  ["Toca el círculo", "toca el círculo"],
  ["Cambia de lado", "cambia de lado"],
  ["Sube o baja y dispara", "sube baja dispara"],
  ["Carga los dos lados", "carga cambia de lado"],
];
export function directive(s: Run) {
  const d = s.duel;
  let cue = s.course?.action ? ["Toca en verde", "toca en verde"] : ["Sigue el círculo", "sigue el círculo"];
  if(s.id==="carrera"&&!d.active)cue=["Mantén el acelerador en verde","toca en verde"];
  if (d.active) {
    const g=d.target;
    cue = tasks[d.mode];
    if (d.blocking && d.armed) cue = ["¡Escudo listo!", "escudo"];
    if (d.mode === 0 && d.part) cue = ["Llévalo al barco", "lleva al barco"];
    if (d.mode === 7 && g?.action) cue = ["¡Toca ahora!", "toca ahora"];
    if ((d.mode === 13 || d.mode === 4) && d.part === 2) cue = ["Dispara en el centro", "centro dispara"];
    if (g?.action && g.open && g.inside && d.mode !== 9 && !d.blocking) cue = ["¡Toca ahora!", "toca ahora"];
  }
  return { line: "◎ · " + cue[0], sounds: cue[1].split(" ") };
}
