// The pieces live in the real breakables. Their done bits are also the inventory.
// A return trip can never pay twice, including after a checkpoint.
export const workshops = {
  0: {
    title: "El torno de la celda",
    needs: "VH",
    kind: "wheel",
    pieces: ["Media rueda", "La otra mitad"],
    values: [1, 2],
  },
  3: {
    title: "El elevador de cadenas",
    needs: "HR",
    kind: "scale",
    pieces: ["Pesas de hierro", "Contrapeso"],
    values: [2, 1, 3, 4],
  },
  6: {
    title: "La vidriera rota",
    needs: "VRL",
    kind: "wheel",
    pieces: ["Cristal azul", "Disco de cobre", "La llama"],
    values: [3, 2, 1],
  },
  10: {
    title: "La señal de los cautivos",
    needs: "VJ",
    kind: "echo",
    pieces: ["Campana", "Martillo"],
    values: [0, 2, 1, 2],
  },
  13: {
    title: "La puerta falsa",
    needs: "WRH",
    kind: "scale",
    pieces: ["Cadena", "Pesas de cobre", "Pesas de hierro"],
    values: [2, 5, 3, 4, 6],
  },
  15: {
    title: "El último mensaje",
    needs: "HJL",
    kind: "echo",
    pieces: ["Campana", "Martillo", "La llama"],
    values: [2, 0, 1, 0, 2, 1],
  },
} as const;
export const benchFor = (i: number) =>
  (workshops as Partial<Record<number, (typeof workshops)[keyof typeof workshops]>>)[i];
export type Bench = NonNullable<ReturnType<typeof benchFor>>;
export const strikes = ["Gira la rueda.", "Equilibra la balanza en el centro.", "Repite la melodía."];
export function signalFor(b: Bench) {
  return strikes[b.kind === "wheel" ? 0 : b.kind === "scale" ? 1 : 2];
}
// Wheel turns occupy two bits each. Scale bits move individual weights from
// the left pan to the right. Echo counts the knocks answered in order.
export function angleOf(b: Bench, code: number, i: number) {
  return (b.values[i] + (code >> (2 * i))) & 3;
}
export function loadOn(b: Bench, code: number, right: boolean) {
  let weight = 0;
  b.values.forEach((mass, i) => {
    if (Boolean(code & (1 << i)) === right) weight += mass;
  });
  return weight;
}
export function fitsBench(b: Bench, code: number) {
  if (b.kind === "echo") return code === b.values.length;
  if (b.kind === "scale") return loadOn(b, code, true) === loadOn(b, code, false);
  return b.values.every((_, i) => angleOf(b, code, i) === 0);
}
export function adjust(b: Bench, code: number, i: number) {
  if (b.kind === "echo") return b.values[code] === i ? code + 1 : 0;
  if (b.kind === "scale") return code ^ (1 << i);
  const shift = 2 * i;
  return (code & ~(3 << shift)) | ((((code >> shift) + 1) & 3) << shift);
}
export function nextPart(b: Bench, code: number) {
  if (b.kind === "echo") return b.values[code];
  if (b.kind === "wheel") return b.values.findIndex((_, i) => angleOf(b, code, i) !== 0);
  // Recommend only one move on a shortest path from the current weighing.
  let best = Infinity,
    choice = -1;
  for (let end = 0; end < 1 << b.values.length; end++) {
    if (!fitsBench(b, end)) continue;
    let delta = end ^ code,
      steps = 0;
    for (let n = delta; n; n &= n - 1) steps++;
    if (steps < best) {
      best = steps;
      choice = Math.log2(delta & -delta);
    }
  }
  return choice;
}
