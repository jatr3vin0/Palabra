type Valley = {
  readonly name: string;
  readonly west: number;
  readonly east: number;
  readonly summit: readonly [center: number, width: number, height: number];
  readonly westRidge: readonly [center: number, width: number, height: number];
  readonly sky: readonly [string, string, string];
  readonly hills: readonly [string, string, string];
  readonly relief: readonly [bearing: -1 | 1, raise: number, award: string];
};

export const valleyRoutes: readonly Valley[] = [
  {
    name: "Senda del Evangelista", west: 383, east: 383,
    summit: [697, 190, 114], westRidge: [697, 190, 114],
    sky: ["#14163a", "#744578", "#ffac69"], hills: ["#6d3963", "#432853", "#241e45"],
    relief: [1, 256, "+4 monedas"],
  },
  {
    name: "Barrancos de la Carga", west: 423, east: 360,
    summit: [645, 163, 158], westRidge: [781, 189, 119],
    sky: ["#1f2435", "#843d44", "#e18d5d"], hills: ["#73454b", "#552c44", "#372232"],
    relief: [-1, 272, "Blindaje completo"],
  },
  {
    name: "Turberas del Desánimo", west: 429, east: 456,
    summit: [740, 220, 124], westRidge: [654, 184, 108],
    sky: ["#132732", "#3d7468", "#b8c185"], hills: ["#416d64", "#285448", "#193c3d"],
    relief: [1, 226, "Salto listo"],
  },
  {
    name: "Almenas de la Ley", west: 395, east: 412,
    summit: [705, 202, 177], westRidge: [771, 220, 137],
    sky: ["#122147", "#4a55a0", "#e3b9a9"], hills: ["#48477a", "#292e5d", "#1b234e"],
    relief: [-1, 297, "+1 Pulso"],
  },
  {
    name: "Hondonada de los Cautivos", west: 383, east: 383,
    summit: [745, 190, 138], westRidge: [745, 190, 138],
    sky: ["#272235", "#814437", "#ffb286"], hills: ["#86483a", "#5c313b", "#392839"],
    relief: [1, 266, "+20 segundos"],
  },
  {
    name: "Laderas del Intérprete", west: 469, east: 391,
    summit: [688, 188, 150], westRidge: [832, 227, 162],
    sky: ["#14293d", "#426c8d", "#afdccb"], hills: ["#4c7990", "#325573", "#24354e"],
    relief: [-1, 282, "8 s de escolta"],
  },
  {
    name: "Riscos de la Paciencia", west: 393, east: 470,
    summit: [792, 205, 173], westRidge: [690, 180, 166],
    sky: ["#23344c", "#5f7d92", "#f0f0da"], hills: ["#6f8c9f", "#416378", "#293e58"],
    relief: [1, 293, "Propulsión"],
  },
  {
    name: "Farallones de Beula", west: 453, east: 415,
    summit: [730, 228, 149], westRidge: [792, 211, 180],
    sky: ["#38203c", "#b06d71", "#f6ca86"], hills: ["#97686e", "#754852", "#4c3249"],
    relief: [-1, 309, "Disparo doble"],
  },
  {
    name: "Gargantas del Temor", west: 416, east: 479,
    summit: [829, 213, 195], westRidge: [709, 184, 172],
    sky: ["#141928", "#465162", "#9eb5b4"], hills: ["#465967", "#2b4354", "#1b293f"],
    relief: [1, 340, "Pulso aéreo"],
  },
  {
    name: "Puertas de los Peregrinos", west: 476, east: 432,
    summit: [769, 234, 198], westRidge: [854, 215, 206],
    sky: ["#251834", "#573a67", "#f29c68"], hills: ["#77505a", "#4c3457", "#301e42"],
    relief: [-1, 316, "+1 vida o blindaje"],
  },
];
