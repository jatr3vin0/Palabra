import { key, kid } from "./players";

// The classic route uses a station index. Never put a portal destination there.
export const schemes: string[][] = [
  ["parejas", "empuja", "ladrillos"],
  ["piedras", "barriles", "serpiente"],
  ["honda", "columnas", "carriles"],
  ["campanas", "misiles", "calle"],
  ["pildoras", "frases", "bombas"],
  ["pompas", "gemas", "ciempies"],
  ["conecta", "vuelo", "bloques"],
  ["escalada", "tuberias", "carrera"],
  ["simon", "justa", "invasores"],
  ["meteoros", "defensor", "deletrea"],
  ["buscaminas", "comando", "tunel"],
  ["burbujas", "rayo", "aventura"],
  ["hamburguesa", "selva", "escuadron"],
  ["bandejas", "flipper", "aviones"],
  ["excava", "piramide", "modulo"],
  ["laberinto", "ahorcado", "capsulas"],
  ["nieve", "arcoiris", "zona"],
  ["adivina", "comecocos", "neon"],
  ["crucigrama"],
  [],
];
export type Ticket = { id: string; serial: number };
export const roadNumber = (n: number, back: boolean) => n + (back ? 20 : 0);
export function newTrip(chapter: number) {
  return {
    chapter,
    serial: 0,
    pending: null as Ticket | null,
    discovered: [] as string[],
    done: [] as string[],
    replay: false,
    cleared: false,
    departure: false,
    travelled: false,
    returning: false,
    unlock: 1,
    rewards: 0,
    flags: {} as Record<string, number>,
    snapshot: "",
    town: "",
    warning: "",
  };
}
export type Trip = ReturnType<typeof newTrip>;
export function startRound(t: Trip, id: string) {
  const home = "camino-" + roadNumber(t.chapter, true);
  const out = "camino-" + roadNumber(t.chapter, false);
  if (t.pending) return;
  if (
    id === out
      ? !t.departure
      : id === home
        ? !t.travelled
        : !schemes[t.chapter - 1].includes(id) || !t.discovered.includes(id)
  )
    return;
  return (t.pending = { id, serial: ++t.serial });
}
export function advance(
  t: Trip,
  ticket: Ticket,
  result: "won" | "lost" | "quit",
) {
  if (
    !ticket ||
    t.pending?.serial !== ticket.serial ||
    t.pending?.id !== ticket.id
  )
    return false;
  t.pending = null;
  if (result === "quit") return true;
  if (ticket.id.startsWith("camino-")) {
    if (result === "won") {
      if (ticket.id === "camino-" + t.chapter) {
        t.travelled = true;
        t.unlock = Math.max(t.unlock, Math.min(20, t.chapter + 1));
      } else {
        t.returning = true;
        t.departure = t.travelled = false;
        t.snapshot = t.town;
      }
    }
    return true;
  }
  if (!t.done.includes(ticket.id)) t.done.push(ticket.id);
  t.replay = false;
  t.rewards += result === "won" ? 2 : 1;
  return true;
}
export const tripKey = () => key("immersive.city.1:" + (kid() ?? ""));
export function readTrip() {
  const t = newTrip(1);
  try {
    const s = JSON.parse(localStorage.getItem(tripKey()) || "null");
    if (
      s?.chapter === 1 &&
      Array.isArray(s.discovered) &&
      Array.isArray(s.done) &&
      s.flags
    )
      return Object.assign(t, s) as Trip;
  } catch {}
  return t;
}
export function saveTrip(t: Trip) {
  try {
    localStorage.setItem(tripKey(), JSON.stringify(t));
    return true;
  } catch {
    return false;
  }
}
export function beginRound(t: Trip, id: string) {
  if (!startRound(t, id)) return;
  if (saveTrip(t)) location.reload();
  else {
    t.pending = null;
    t.warning = "No hay espacio para guardar.";
  }
}
export function endRound(ticket: Ticket, result: "won" | "lost" | "quit") {
  const t = readTrip();
  if (advance(t, ticket, result) && saveTrip(t)) location.reload();
}
