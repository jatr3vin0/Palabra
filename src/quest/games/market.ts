import { actor, line, oval, slab, ring, type G } from "./field";
import type { Word } from "../words";
import { T } from "../spoken";

const key = "pal.bandejas.stall.1";
type Stall = { credit: number; tools: number; stars: number[]; seals: number };
export function loadStall(): Stall {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      s &&
      [s.credit, s.tools, s.seals].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ) &&
      s.tools < 32 &&
      s.seals < 1024 &&
      Array.isArray(s.stars) &&
      s.stars.length === 10 &&
      s.stars.every((n: number) => Number.isInteger(n) && n >= 0 && n <= 3)
    )
      return s;
  } catch {}
  return { credit: 0, tools: 0, stars: Array(10).fill(0), seals: 0 };
}
export function saveStall(s: Stall) {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export const theme = [
  ["Plaza", "Emerald", "#1e8377", "#ffc87a"],
  ["Lluvia", "Rain", "#315583", "#8fe5ff"],
  ["Puerto", "Harbor", "#1d748d", "#ffe394"],
  ["Huerta", "Orchard", "#38754b", "#ffb783"],
  ["Hielo", "Ice", "#2962a5", "#bdffff"],
  ["Boda", "Wedding", "#965068", "#ffde97"],
  ["Molino", "Mill", "#a64f30", "#ffe2a5"],
  ["Marea", "Tide", "#335087", "#91ffd2"],
  ["Feria", "Fair", "#83368b", "#ffe472"],
  ["Banquete", "Banquet", "#802533", "#ffd366"],
];
const fruit = new Set(
  "uva fruta manzana pera plátano banana cereza sandía fresa limón melón piña durazno ciruela mango frambuesa".split(
    " ",
  ),
);
const red = new Set(["manzana", "fresa", "cereza", "frambuesa"]);
const foods = new Set(
  "agua pan huevo queso sal maíz miel trigo leche pescado pez hielo carne arroz azúcar tomate lechuga mantequilla zanahoria papa yogur aceite".split(
    " ",
  ),
);
const shapes = new Set(
  "naranja tomate huevo manzana moneda pelota rueda sol luna reloj melón uva queso".split(
    " ",
  ),
);
export const roundGoods = (w: Word) => shapes.has(w.es);
export const fragile = (w: Word) =>
  /^(leche|agua|huevo|botella|vaso|plato|jarra)$/.test(w.es);
export const frozen = (w: Word) => /^(hielo|helado)$/.test(w.es);
export const fish = (w: Word) => /^(pez|pescado|salmón|atún)$/.test(w.es);
export function category(w: Word) {
  if (fruit.has(w.es)) return T.bdFruit;
  if (fish(w)) return T.bdFish;
  if (/^(pan|trigo|tostada|bollo)$/.test(w.es)) return T.bdBread;
  if (w.es === "hielo" || w.es === "helado") return "Frío";
  if (w.es === "queso" || w.es === "leche") return "Lácteos";
  if (w.es === "agua") return "Bebidas";
  if (w.es === "miel") return "Dulces";
  if (foods.has(w.es)) return "Alimentos";
  return w.cat && w.cat.length < 13 ? w.cat : "A–Z · " + w.es[0].toUpperCase();
}
export function flavor(w: Word) {
  if (red.has(w.es)) return T.bdRed;
  return category(w);
}
// A menu only narrows a draw when the player's current pack actually contains its ingredients.
const lists = [
  ["pan", "leche", "huevo"],
  ["uva", "queso", "agua"],
  ["hielo", "pez", "agua"],
  ["huevo", "sal", "queso"],
  ["pan", "miel", "trigo"],
  ["maíz", "leche", "queso"],
  ["fresa", "manzana", "pera"],
  ["tomate", "lechuga", "sal"],
  ["pescado", "pan", "hielo"],
];
export function selection(pool: Word[], chapter: number, wave: number) {
  const eligible = pool.filter((w) => w.es.length <= 22 && w.en.length <= 26);
  if (wave === 0 && chapter === 0) return eligible;
  const preferred = [0, 1, 2, 6, 8, 3, 4, 7, 5, 3][chapter];
  for (let i = 0; i < lists.length; i++) {
    const list =
      lists[(preferred + wave - 1 + i + lists.length) % lists.length];
    const pick = eligible.filter((w) => list.includes(w.es));
    if (
      pick.length === 3 &&
      new Set(pick.map((w) => w.emoji || w.en)).size === 3
    )
      return pick;
  }
  const food = eligible.filter((w) => fruit.has(w.es) || foods.has(w.es));
  return food.length >= 4 ? food : eligible;
}
export function recipe(goods: Word[]) {
  const has = (s: string) => goods.some((w) => w.es === s);
  if ((has("tomate") && has("lechuga")) || goods.every((w) => fruit.has(w.es)))
    return T.bdSalad;
  if (has("huevo") && has("queso")) return T.bdOmelet;
  if (has("pan") && (has("huevo") || has("miel"))) return T.bdBreakfast;
  if (
    goods.every((w) => fruit.has(w.es) || foods.has(w.es)) &&
    !has("pez") &&
    !has("hielo")
  )
    return T.bdLunch;
  return "Cesta";
}
export function customer(
  g: G,
  x: number,
  y: number,
  type: string,
  t: number,
  angry: boolean,
  variant = 0,
  singing = false,
) {
  actor(g, x);
  g.translate(x, y + Math.sin(t * 3 + x) * 2);
  const chef = type === T.bdChef,
    grand = type === T.bdGrand,
    child = type === "Color",
    inspector = type === T.bdInspection;
  if (child) g.scale(0.84, 0.84);
  const skin = grand
    ? "#8f5039"
    : chef
      ? "#d48450"
      : child
        ? "#ffca92"
        : "#b97450";
  oval(g, 0, 27, 37, 8, "#0a112c55");
  slab(
    g,
    -30,
    -8,
    60,
    34,
    chef
      ? "#fff8ea"
      : grand
        ? "#98457c"
        : inspector
          ? "#243668"
          : variant === 1
            ? "#a94825"
            : variant === 2
              ? "#5242a0"
              : "#12736d",
    17,
  );
  line(g, -10, -5, 0, 13, "#ffd583", 6);
  line(g, 10, -5, 0, 13, "#ffe8b8", 6);
  oval(g, 0, -23, 28, 30, grand ? "#e2d2c9" : "#402338");
  oval(g, 0, -20, 24, 24, skin);
  for (let i = -1; i <= 1; i += 2) {
    oval(g, 9 * i, -22, 3, 4, "#2c1820");
    if (angry) line(g, i * 5, -27, i * 16, -32, "#46213e", 4);
    if (grand) ring(g, i * 10, -22, 8, "#ffe4ac");
  }
  line(g, -6, -11, 0, angry ? -14 : -8, "#7e3236", 3);
  line(g, 0, angry ? -14 : -8, 6, -11, "#7e3236", 3);
  if (singing) oval(g, 0, -10, 6, 4 + Math.sin(t * 13 + x) * 2, "#551825");
  if (chef) {
    slab(g, -24, -55, 48, 23, "#dfecff", 6);
    for (let i = -1; i <= 1; i++) oval(g, i * 17, -53, 16, 15, "#ffffff");
  } else if (!grand) {
    slab(
      g,
      -30,
      -51,
      60,
      16,
      inspector
        ? "#16284c"
        : variant === 1
          ? "#247586"
          : variant === 2
            ? "#923980"
            : "#b44327",
      10,
    );
    slab(g, -34, -38, 68, 6, "#ffcd6c", 3);
  } else oval(g, -19, -48, 14, 12, "#ffede0");
  g.restore();
}

// Animate the whole vehicle from its axle positions, then unload separate boxes.
export function truckArt(g: G, x: number, phase: number, pile: number) {
  const shift = Math.max(0, 1 - phase * 1.45);
  g.save();
  g.translate(x + 450 * shift * shift, 325 - 3 * Math.sin(phase * 18) * shift);
  slab(g, -103, 15, 205, 67, "#402c36", 12);
  slab(g, -103, 19, 54, 57, "#d05231", 9);
  slab(g, -97, 23, 42, 23, "#9ae0df", 6);
  line(g, -95, 42, -80, 24, "#dffffd", 5);
  oval(g, -99, 64, 6, 5, "#fff993");
  for (let i = 0; i < 2; i++) {
    const axle = i ? 74 : -74;
    oval(g, axle, 83, 16, 16, "#11172d");
    oval(g, axle, 83, 8, 8, "#b6c2d9");
    line(
      g,
      axle,
      83,
      axle + 6 * Math.sin(phase * 9),
      83 + 6 * Math.cos(phase * 9),
      "#66758b",
      4,
    );
  }
  for (let k = 0; k < pile; k++) {
    const cx = -44 + k * 48,
      y = 14 - Math.max(0, 1 - phase * 3 + k * 0.36) * 36;
    slab(g, cx, y, 46, 51, "#cd8a46", 6);
    line(g, cx + 8, y + 6, cx + 39, y + 42, "#ffe594", 5);
  }
  g.restore();
}
export function machinery(
  g: G,
  x: number,
  y: number,
  t: number,
  extended: boolean,
) {
  actor(g, x);
  const arm = extended ? 26 : 7 + 6 * Math.sin(t * 5);
  line(g, x, y - 28, x - 18, y - 12, "#ffc965", 9);
  line(g, x - 18, y - 12, x, y + arm, "#9cafc4", 9);
  oval(g, x - 18, y - 12, 7, 7, "#202b40");
  for (let d = -1; d <= 1; d += 2)
    line(g, x, y + arm, x + 13 * d, y + arm + 9, "#ffe6c2", 5);
  g.restore();
}
