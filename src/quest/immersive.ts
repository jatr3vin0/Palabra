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
export type Ticket = {
  id: string;
  serial: number;
  origin?: number;
  owner?: string;
};
type ChapterRecord = ReturnType<typeof localState>;
function localState(chapter: number) {
  return {
    chapter,
    deck: [] as string[][],
    assigned: schemes[chapter - 1].slice(),
    discovered: [] as string[],
    done: [] as string[],
    replay: false,
    cleared: false,
    departure: false,
    travelled: false,
    returning: false,
    flags: {} as Record<string, number>,
    snapshot: "",
    town: "",
    summit: "",
    warning: "",
    chamber: "",
    room: {} as Record<string, number>,
    supplies: undefined as
      | ReturnType<import("./secret/company").Company["save"]>
      | undefined,
    basin: undefined as import("./secret/slough").Basin | undefined,
  };
}
export const roadNumber = (n: number, back: boolean) => n + (back ? 20 : 0);
export function newTrip(chapter: number) {
  return {
    serial: 0,
    pending: null as Ticket | null,
    ...localState(chapter),
    archive: {} as Record<number, ChapterRecord>,
    unlock: chapter,
    rewards: 0,
  };
}
export type Trip = ReturnType<typeof newTrip>;
export function canVisit(t: Trip, destination: number) {
  return (
    Number.isInteger(destination) &&
    destination > 0 &&
    destination <= 20 &&
    t.departure &&
    (destination === t.chapter ? t.travelled : !!t.archive[destination])
  );
}
function arrive(t: Trip, n: number) {
  const { archive, serial, unlock, pending, rewards, ...current } = t;
  const previous = archive[n];
  if (n !== t.chapter) {
    archive[t.chapter] = current;
    delete archive[n];
    Object.assign(t, localState(n), previous);
  }
  if (t.cleared) {
    t.flags.inner = t.flags.district = 0;
    t.flags.promenade = 0;
    t.snapshot = t.town;
  }
  t.returning = !!previous || n === current.chapter;
  t.departure = t.travelled = false;
  t.warning = "";
}
export function enterNext(t: Trip) {
  if (!t.travelled || t.pending || t.chapter === 20 || t.unlock <= t.chapter)
    return false;
  arrive(t, t.chapter + 1);
  return true;
}
export function startRound(t: Trip, id: string) {
  const destination = Number(id.slice(7)) - 20;
  const out = "camino-" + roadNumber(t.chapter, false);
  if (t.pending) return;
  if (
    id === out
      ? !t.departure || t.travelled
      : id.startsWith("camino-")
        ? id !== "camino-" + (destination + 20) || !canVisit(t, destination)
        : t.departure || !t.assigned.includes(id) || !t.discovered.includes(id)
  )
    return;
  return (t.pending = {
    id,
    serial: ++t.serial,
    origin: t.chapter,
    owner: tripKey(),
  });
}
export function advance(
  t: Trip,
  ticket: Ticket,
  result: "won" | "lost" | "quit",
) {
  if (
    !ticket ||
    t.pending?.serial !== ticket.serial ||
    t.pending?.id !== ticket.id ||
    t.pending?.origin !== ticket.origin ||
    t.pending?.owner !== ticket.owner ||
    (ticket.origin !== undefined && ticket.origin !== t.chapter) ||
    (ticket.owner !== undefined && ticket.owner !== tripKey())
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
        arrive(t, Number(ticket.id.slice(7)) - 20);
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
      Number.isInteger(s?.chapter) &&
      s.chapter >= 1 &&
      s.chapter <= 20 &&
      Array.isArray(s.discovered) &&
      Array.isArray(s.done) &&
      s.flags
    )
      return Object.assign(newTrip(s.chapter), s) as Trip;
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
