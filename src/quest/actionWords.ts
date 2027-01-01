import atlas from "./data/pictos-atlas.json";

// One sense per picture. In particular, "toca el acordeón" and the noun
// "lanza" have their own cells, so they never inherit the command.
export const pilot = [
  "toca",
  "vuela",
  "abre",
  "barre",
  "escucha",
  "recoge",
  "apaga",
  "une",
  "mira",
  "suelta",
  "riega",
  "golpea",
  "cierra",
  "atrapa",
  "apunta",
  "pisa",
  "rompe",
  "enciende",
  "esquiva",
  "dispara",
] as const;
export const original = [
  "derecha",
  "izquierda",
  "salta",
  "corre",
  "agáchate",
  "saluda",
  "empuja",
  "jala",
  "cava",
  "lanza",
  "sube",
  "baja",
  "gira",
] as const;
export type Action = (typeof pilot)[number] | (typeof original)[number];
const ids: Partial<Record<Action, string>> = {
  agáchate: "agachate",
  cierra: "cerrar",
  barre: "barrer",
  riega: "regar",
  enciende: "encender",
  apaga: "apagar",
  lanza: "lanzar",
};
const cells = new Map<string, Action>();
for (const word of [...pilot, ...original]) {
  const cell = (atlas as Record<string, number[]>)[ids[word] ?? word];
  if (cell) cells.set("pic:" + cell.join(":"), word);
}
export const actionFor = (picture: string) => cells.get(picture);
const groups: Action[][] = [
  ["empuja", "jala"],
  ["abre", "cierra"],
  ["sube", "baja"],
  ["enciende", "apaga"],
  ["atrapa", "recoge", "suelta", "lanza", "esquiva"],
  ["apunta", "dispara"],
  ["toca", "recoge", "suelta", "apunta"],
  ["pisa", "golpea", "rompe"],
];
export function similarActions(a: string, b: string) {
  const left = actionFor(a),
    right = actionFor(b);
  return !!left && !!right && (left === right || groups.some((g) => g.includes(left) && g.includes(right)));
}
// Instruction strips can point straight to the infinitive's drawing.
for (const [id, action] of [
  ["volar", "vuela"],
  ["unir", "une"],
] as const)
  cells.set("pic:" + atlas[id].join(":"), action);
