import { line, oval, slab, type G } from "./field";

type Scan = "row" | "column" | "cross" | "frontier";

type SectorFavor = {
  label: string;
  time?: number;
  coins?: number;
  scan?: Scan;
  ward?: boolean;
  clearMist?: boolean;
  freeze?: number;
};

type SectorPlan = {
  name: string;
  origin: number;
  relief: number;
  wall: string;
  cover: string;
  open: string;
  edge: string;
  crest: string;
  contour: string;
  favor: SectorFavor;
};

// Each contour is six rows of six tiles. Higher values bias mine placement.
// Generation still certifies each result from the selected zero opening.
export const surveyRoutes: readonly SectorPlan[] = [
  {
    name: "Orilla del Desánimo",
    origin: 12,
    relief: 0,
    wall: "#173337",
    cover: "#2b716f",
    open: "#244a4c",
    edge: "#67b5a3",
    crest: "#a5efcd",
    contour: "000112000122001122011221112210122100",
    favor: { label: "Reloj del vado", time: 8 },
  },
  {
    name: "Cantera de la Ley",
    origin: 9,
    relief: 1,
    wall: "#332a36",
    cover: "#8d583d",
    open: "#5c3e37",
    edge: "#c08961",
    crest: "#ffd281",
    contour: "221100122110022211002221100222110022",
    favor: { label: "Eco de cantera", scan: "row" },
  },
  {
    name: "Cenador del Vigía",
    origin: 21,
    relief: 2,
    wall: "#25293f",
    cover: "#58678b",
    open: "#343f61",
    edge: "#899dc3",
    crest: "#c1d8ff",
    contour: "210012121121012210012210121121210012",
    favor: { label: "Paga del vigía", coins: 2, time: 3 },
  },
  {
    name: "Valle de las Sombras",
    origin: 31,
    relief: 3,
    wall: "#272039",
    cover: "#5e507c",
    open: "#453853",
    edge: "#9b83b8",
    crest: "#e4bdff",
    contour: "222211110122001022211012220000122110",
    favor: { label: "Lámpara del valle", clearMist: true, time: 4 },
  },
  {
    name: "Muralla del Escudo",
    origin: 17,
    relief: 4,
    wall: "#30283b",
    cover: "#725b7d",
    open: "#4f3d5d",
    edge: "#b386a5",
    crest: "#ffe0b3",
    contour: "220022220022110011110011220022220022",
    favor: { label: "Escudo de la muralla", ward: true },
  },
  {
    name: "Canales de Beula",
    origin: 8,
    relief: 0,
    wall: "#182c42",
    cover: "#306888",
    open: "#264860",
    edge: "#66a9c9",
    crest: "#acebff",
    contour: "002100011210012210022100122000210001",
    favor: { label: "Sonda del canal", scan: "column", time: 2 },
  },
  {
    name: "Laderas de la Dificultad",
    origin: 28,
    relief: 1,
    wall: "#37333e",
    cover: "#6e675e",
    open: "#484745",
    edge: "#ad9f7c",
    crest: "#f8df9b",
    contour: "122100221000210001100122001221012210",
    favor: { label: "Tregua en la ladera", freeze: 7 },
  },
  {
    name: "Atalayas de la Feria",
    origin: 18,
    relief: 2,
    wall: "#39263b",
    cover: "#875b78",
    open: "#543f5b",
    edge: "#c382a7",
    crest: "#ffc8e2",
    contour: "020020121121222222001100222222121121",
    favor: { label: "Barrido de la atalaya", scan: "cross" },
  },
  {
    name: "Galerías de Plata",
    origin: 14,
    relief: 3,
    wall: "#22333f",
    cover: "#56747e",
    open: "#374b5d",
    edge: "#91afb9",
    crest: "#def6ee",
    contour: "222222210012201102201102210012222222",
    favor: { label: "Reserva de plata", coins: 3, freeze: 3 },
  },
  {
    name: "Umbral de la Corona",
    origin: 22,
    relief: 4,
    wall: "#2a263a",
    cover: "#74674a",
    open: "#4b4545",
    edge: "#b39a62",
    crest: "#ffe498",
    contour: "202202020020221122221122020020202202",
    favor: { label: "Sello de la Corona", ward: true, scan: "frontier" },
  },
];

export const surveyRoute = (level: number) =>
  surveyRoutes[(Math.max(1, level) - 1) % surveyRoutes.length];

// The same territory rotates between the three standard fields.
export function sectorCell(index: number, board: number) {
  const row = Math.floor(index / 6);
  const col = index % 6;
  if (board === 1) return col * 6 + 5 - row;
  if (board === 2) return 35 - index;
  return index;
}

export function sectorRelief(
  g: G,
  route: SectorPlan,
  x: number,
  y: number,
  contour: number,
) {
  if (contour === 0) {
    line(g, x - 35, y + 25, x - 20, y + 31, "#f1fcff45", 3);
    line(g, x + 13, y - 26, x + 31, y - 29, "#f1fcff45", 3);
    return;
  }
  if (route.relief === 0) {
    line(g, x - 34, y + 21, x - 24, y + 15, route.edge, 3);
    line(g, x - 23, y + 15, x - 10, y + 20, route.edge, 3);
    line(g, x + 12, y - 23, x + 30, y - 27, route.edge, 3);
  } else if (route.relief === 1) {
    line(g, x - 33, y + 25, x - 20, y + 10, route.edge, 3);
    line(g, x - 20, y + 10, x - 10, y + 23, route.edge, 3);
    line(g, x + 16, y - 23, x + 30, y - 14, route.edge, 3);
  } else if (route.relief === 2) {
    line(g, x - 24, y + 27, x - 24, y + 8, route.edge, 4);
    oval(g, x - 24, y + 9, 11, 10, route.edge);
    oval(g, x + 25, y - 21, 7, 8, route.edge);
  } else if (route.relief === 3) {
    oval(g, x - 27, y + 22, 3, 3, route.edge);
    oval(g, x - 14, y + 23, 2, 2, route.edge);
    oval(g, x + 25, y - 21, 7, 7, route.edge);
    oval(g, x + 29, y - 25, 6, 6, route.cover);
  } else {
    slab(g, x - 34, y + 15, 20, 14, route.edge, 3);
    slab(g, x - 12, y + 9, 15, 14, route.edge, 3);
    line(g, x + 14, y - 21, x + 34, y - 21, route.edge, 3);
  }
}
