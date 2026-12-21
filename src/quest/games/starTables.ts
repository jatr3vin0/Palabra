import { line, oval, slab, ring, type G } from "./field";

type Point = readonly [number, number];
export type Guide = readonly [x: number, y: number, endX: number, endY: number, spring: boolean];

type StarTable = {
  name: string;
  art: number;
  ink: string;
  rim: string;
  shine: string;
  bumpers: readonly [Point, Point, Point];
  guides: readonly Guide[];
  lanes: readonly [number, number, number];
  order: readonly [number, number, number];
  favor: string;
};

export const starTables: readonly StarTable[] = [
  { name: "Puerta del Camino", art: 0, ink: "#172b42", rim: "#3c83a5", shine: "#71edf2",
    bumpers: [[202,377],[518,377],[360,519]], lanes: [180,360,540], order: [1,2,0],
    guides: [], favor: "Portillo · +4 s" },
  { name: "Pantano del Desaliento", art: 1, ink: "#273428", rim: "#687f40", shine: "#dcf491",
    bumpers: [[213,415],[477,343],[355,503]], lanes: [177,348,517], order: [2,0,1],
    guides: [[98,403,133,472,false],[622,444,583,508,false]], favor: "Cuerda de rescate" },
  { name: "Casa del Intérprete", art: 2, ink: "#3c2548", rim: "#9668b0", shine: "#ecd0ff",
    bumpers: [[249,348],[515,415],[376,529]], lanes: [228,388,548], order: [0,2,1],
    guides: [[99,416,147,374,true],[620,518,565,503,true]], favor: "Lámpara · +900" },
  { name: "Colina de la Dificultad", art: 3, ink: "#43302b", rim: "#986748", shine: "#ffc984",
    bumpers: [[204,458],[525,380],[365,328]], lanes: [174,360,537], order: [2,1,0],
    guides: [[137,299,166,335,false],[585,313,620,367,true]], favor: "Atajo a la cima · +1 estrella" },
  { name: "Palacio Hermoso", art: 4, ink: "#302945", rim: "#8a6eb8", shine: "#dfc2f6",
    bumpers: [[219,404],[470,396],[353,535]], lanes: [199,382,527], order: [1,0,2],
    guides: [[98,494,142,508,false],[618,489,563,529,false]], favor: "Armería · Escudo y agarre" },
  { name: "Valle de Humillación", art: 5, ink: "#213f44", rim: "#467f80", shine: "#a1fff1",
    bumpers: [[240,477],[497,463],[352,350]], lanes: [186,350,548], order: [0,2,1],
    guides: [[98,380,144,429,true],[622,369,576,396,true]], favor: "Manantial · 1 rescate" },
  { name: "Feria de Vanidades", art: 6, ink: "#4f2535", rim: "#b2647c", shine: "#ffadcf",
    bumpers: [[228,360],[472,446],[302,516]], lanes: [185,360,501], order: [2,0,1],
    guides: [[98,448,141,478,true],[620,364,552,338,false]], favor: "Cofre de la feria · +3" },
  { name: "Castillo de la Duda", art: 7, ink: "#252937", rim: "#657389", shine: "#b7dbea",
    bumpers: [[215,444],[506,433],[358,341]], lanes: [161,338,559], order: [1,2,0],
    guides: [[98,342,148,369,false],[621,448,604,513,true]], favor: "Llave de Promesa · Multibola" },
  { name: "Jardín de Beula", art: 8, ink: "#263f32", rim: "#57936e", shine: "#c0ffae",
    bumpers: [[246,362],[519,402],[324,513]], lanes: [217,380,559], order: [1,0,2],
    guides: [[99,496,135,460,true],[588,298,620,344,false]], favor: "Fruto de Beula · ×1 más" },
  { name: "Umbral de la Ciudad Celestial", art: 9, ink: "#343045", rim: "#95714b", shine: "#ffe79f",
    bumpers: [[221,427],[500,411],[362,328]], lanes: [182,357,545], order: [2,1,0],
    guides: [[99,342,165,316,true],[619,344,556,315,true]], favor: "Corona · +6 s y +600" },
];

export function paintStarTable(g: G, table: StarTable, clock: number, lift: number) {
  slab(g, 38, 237, 644, 595, table.ink, 43);
  const bright = table.rim;
  const dark = table.ink;
  const crest = table.shine;
  if (table.art === 0 || table.art === 4 || table.art === 9) {
    const pillars = table.art === 4 ? 6 : 4;
    for (let i = 0; i < pillars; i++) {
      const x = 78 + i * (556 / (pillars - 1));
      line(g, x, 273, x, 610, bright, 10);
      line(g, x, 282, x, 600, dark, 4);
    }
    if (table.art === 9) {
      for (let j = 0; j < 7; j++) {
        const x = 140 + j * 73;
        line(g, x, 260, 360, 535, bright, 6);
      }
      ring(g, 360, 370, 114 + Math.sin(clock * 1.3) * 8, crest, 0.8);
    } else {
      for (let k = 0; k < 3; k++) ring(g, 360, 416, 95 + 55 * k, bright);
    }
  } else if (table.art === 1 || table.art === 5 || table.art === 8) {
    for (let i = 0; i < 5; i++) {
      const x = 138 + i * 111;
      const y = 330 + ((table.art * i) % 4) * 83;
      if (table.art === 1) {
        oval(g, x, y, 80, 36, bright);
        oval(g, x + 7, y - 6, 61, 24, dark);
      } else if (table.art === 5) {
        line(g, x - 73, 572, x, 275, bright, 5);
        line(g, x + 55, 572, x, 388, bright, 9);
      } else {
        line(g, x - 30, 562, x, 291, bright, 5);
        for (let t = 0; t < 3; t++)
          oval(g, x + (t % 2 ? -17 : 13), 335 + t * 60, 30, 13, bright);
      }
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const y = 308 + i * 54;
      const x = table.art === 3 ? 94 + i * 46 : 90 + (i % 2) * 42;
      if (table.art === 3 || table.art === 7) {
        line(g, x, y, 720 - x, y, bright, table.art === 7 ? 13 : 8);
        line(g, x, y, x, y + 43, bright, 6);
      } else if (table.art === 2) {
        ring(g, 360, 454, 35 + i * 37, bright, 0.74);
        line(g, 96, y, 172, y + 38, bright, 7);
      } else {
        line(g, x, y, 360, 285, bright, 4);
        line(g, 720 - x, y, 360, 285, bright, 4);
      }
    }
  }
  for (let i = 0; i < table.guides.length; i++) {
    const [x, lower, u, upper, spring] = table.guides[i];
    const offset = i === 0 ? lift : 0;
    const y = lower + offset, v = upper + offset;
    line(g, x + 2, y + 6, u + 2, v + 6, "#0e142e", 22);
    line(g, x, y, u, v, bright, 17);
    line(g, x, y - 3, u, v - 3, spring ? "#ffce82" : crest, 5);
    oval(g, x, y, 5, 5, "#e6efff");
    oval(g, u, v, 5, 5, "#e6efff");
  }
}

export function paintCrownWard(g: G, x: number, y: number, u: number, v: number, pulse: number) {
  const centerX = (x + u) / 2, centerY = (y + v) / 2;
  line(g, x, y + 5, u, v + 5, "#191329", 21);
  line(g, x, y, u, v, "#ac602b", 19);
  line(g, x, y - 3, u, v - 3, "#ffe08d", 7);
  for (let k = 0; k < 3; k++) {
    const p = (k + 1) / 4;
    const jewel = x + (u - x) * p;
    const height = y + (v - y) * p;
    const tip = height - (k === 1 ? 25 : 14);
    line(g, jewel - 5, height - 3, jewel, tip, "#ffd485", 8);
    oval(g, jewel, tip, 4, 4, "#fff2aa");
  }
  ring(g, centerX, centerY - 5, 10 + 3 * pulse, "#ff9b74");
  oval(g, centerX, centerY - 6, 6, 5, "#f7a6db");
}
