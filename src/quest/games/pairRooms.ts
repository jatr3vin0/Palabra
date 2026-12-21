import { line, oval, slab, type G } from "./field";

type RoomFavor = {
  name: string;
  coins?: number;
  look?: number;
  freeze?: number;
  treasure?: number;
  relief?: number;
  light?: number;
  scout?: number;
};

type PairRoom = {
  name: string;
  rows: readonly number[];
  seal: number;
  wall: string;
  trim: string;
  crest: string;
  arch: number;
  favor: RoomFavor;
};

export const pairRooms: readonly PairRoom[] = [
  {
    name: "Mesa del Peregrino",
    rows: [3, 3],
    seal: 2,
    wall: "#482c4c",
    trim: "#8f5f7c",
    crest: "#ffd491",
    arch: 0,
    favor: { name: "Prima de bienvenida", coins: 2 },
  },
  {
    name: "Patio de los Espejos",
    rows: [2, 4, 2],
    seal: 4,
    wall: "#263c56",
    trim: "#577b99",
    crest: "#b4f8fc",
    arch: 1,
    favor: { name: "Reflejo del patio", scout: 2 },
  },
  {
    name: "Cenador de las Velas",
    rows: [1, 2, 2, 1],
    seal: 3,
    wall: "#4c323e",
    trim: "#987159",
    crest: "#ffe0a4",
    arch: 2,
    favor: { name: "La llama guarda el tesoro", treasure: 12 },
  },
  {
    name: "Rincón del Intérprete",
    rows: [3, 2, 3],
    seal: 0,
    wall: "#33335b",
    trim: "#8175a8",
    crest: "#e2c6ff",
    arch: 3,
    favor: { name: "Mirada del Intérprete", look: 1 },
  },
  {
    name: "Bóveda de la Paciencia",
    rows: [2, 3, 3, 2],
    seal: 5,
    wall: "#303c48",
    trim: "#658d8e",
    crest: "#b2efe2",
    arch: 1,
    favor: { name: "Tregua en la bóveda", relief: 0.3 },
  },
  {
    name: "Taller de las Campanas",
    rows: [4, 4],
    seal: 5,
    wall: "#503746",
    trim: "#aa776f",
    crest: "#ffbd87",
    arch: 2,
    favor: { name: "Pausa de la campana", freeze: 10 },
  },
  {
    name: "Galería de los Susurros",
    rows: [2, 4, 3],
    seal: 7,
    wall: "#36335f",
    trim: "#787bb5",
    crest: "#c5d9ff",
    arch: 3,
    favor: { name: "Memoria del eco", scout: 3 },
  },
  {
    name: "Palacio de las Linternas",
    rows: [3, 3, 3, 3],
    seal: 4,
    wall: "#653953",
    trim: "#ab6d91",
    crest: "#ffe5ae",
    arch: 0,
    favor: { name: "Luz del palacio", light: 13 },
  },
  {
    name: "Jardín de Beula",
    rows: [1, 4, 3, 1],
    seal: 6,
    wall: "#254446",
    trim: "#668969",
    crest: "#daf1a0",
    arch: 2,
    favor: { name: "Aliento de Beula", relief: 0.2, scout: 2 },
  },
  {
    name: "Salón de la Corona",
    rows: [4, 3, 3, 2],
    seal: 9,
    wall: "#4c365f",
    trim: "#a480b0",
    crest: "#ffdb91",
    arch: 1,
    favor: { name: "Memoria de la Corona", look: 1, light: 10, freeze: 6 },
  },
];

export function pairRoomBoard(
  room: PairRoom,
  count: number,
  deal: number,
  reserveFooter: boolean,
) {
  let remaining = count;
  const rows: number[] = [];
  for (const width of room.rows) {
    if (!remaining) break;
    const row = Math.min(width, remaining);
    rows.push(row);
    remaining -= row;
  }
  while (remaining > 0) {
    rows.push(Math.min(3, remaining));
    remaining -= rows[rows.length - 1];
  }
  if (deal % 2 === 0) rows.reverse();
  const maxCols = Math.max(...rows);
  const width = maxCols > 3 ? 150 : 190;
  const gap = maxCols > 3 ? 15 : 25;
  const available = reserveFooter ? 498 : 590;
  const height = Math.min(
    150,
    Math.floor((available - 15 * (rows.length - 1)) / rows.length),
  );
  const totalHeight = rows.length * height + (rows.length - 1) * 15;
  const top = 289 + Math.floor((available - totalHeight) * 0.23);
  const positions = rows.flatMap((columns, row) => {
    const left = Math.floor(
      (720 - (columns * width + (columns - 1) * gap)) / 2,
    );
    return Array.from({ length: columns }, (_, i) => ({
      x: left + i * (width + gap),
      y: top + row * (height + 15),
    }));
  });
  const index = room.seal % count;
  const seal = positions[deal % 2 === 0 ? count - index - 1 : index];
  return {
    width,
    height,
    positions,
    seal,
    mistY: positions[Math.floor(count / 2)].y,
  };
}

export function drawPairRoom(g: G, room: PairRoom) {
  slab(g, 14, 286, 692, 619, room.wall + "db", 22);
  for (let x = 45; x < 700; x += 126) {
    line(g, x, 318, x, 884, room.trim + "98", 4);
    if (room.arch === 0) {
      oval(g, x + 58, 451, 46, 110, room.trim + "62");
      oval(g, x + 58, 686, 46, 110, room.trim + "62");
    } else if (room.arch === 1) {
      slab(g, x + 14, 340, 91, 206, room.trim + "57", 17);
      slab(g, x + 14, 591, 91, 206, room.trim + "57", 17);
    } else if (room.arch === 2) {
      line(g, x + 12, 405, x + 106, 518, room.trim + "79", 12);
      line(g, x + 12, 625, x + 106, 738, room.trim + "79", 12);
    } else {
      oval(g, x + 58, 424, 32, 32, room.trim + "87");
      oval(g, x + 58, 599, 32, 32, room.trim + "87");
      oval(g, x + 58, 774, 32, 32, room.trim + "87");
    }
  }
}
