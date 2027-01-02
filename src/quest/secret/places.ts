// These are physical stations. Coordinates are in Vault tiles, never pixels.
export type Point = [number, number];
type Place = {
  name: string;
  sky: number;
  stone: number;
  light: number;
  lake: number;
  // Each string traces a continuous walk. Lowercase letters are usable objects.
  points: Record<string, Point>;
  paths: string[];
  rooms: string;
  labels: Record<string, string>;
  lesson: string;
  refuge: string;
};
export const places: Record<number, Place> = {
  5: {
    name: "El fuego detrás del muro",
    sky: 0x5a3231,
    stone: 0x794336,
    light: 0xffb540,
    lake: 0x80212a,
    points: {
      S: [12, 23],
      g: [12, 20],
      h: [10, 18],
      a: [12, 15],
      b: [4, 17],
      c: [20, 15],
      d: [4, 7],
      e: [12, 8],
      f: [20, 6],
      p: [6, 12],
      q: [19, 20],
      r: [18, 10],
      D: [12, 2],
    },
    paths: ["Sga", "ghbpdDe", "acrfD", "bhd", "gqc", "def", "pa"],
    rooms: "ahdbcf",
    labels: {
      g: "El aguamanil",
      h: "Intérprete",
      a: "El polvo del salón",
      b: "La llave del agua",
      c: "La chimenea",
      d: "El aceite",
      e: "La pared hueca",
      f: "La puerta del patio",
      p: "Paciencia",
      q: "Pasión",
      r: "El depósito",
    },
    lesson: "El polvo tapa la salida. El fuego tiene dos caras.",
    refuge: "El patio de Paciencia",
  },
  6: {
    name: "Los baños de la corona",
    sky: 0x7cdad3,
    stone: 0xdef0d1,
    light: 0xffdc68,
    lake: 0x098688,
    points: {
      S: [12, 23],
      g: [12, 20],
      h: [16, 19],
      a: [5, 16],
      b: [19, 16],
      c: [12, 13],
      d: [5, 8],
      e: [19, 8],
      f: [12, 5],
      p: [3, 12],
      q: [21, 12],
      r: [12, 17],
      D: [12, 2],
    },
    paths: ["SgrcfD", "gahb", "apdf", "bqef", "arb", "dce", "acb"],
    rooms: "cgfdab",
    labels: {
      g: "Inocencia",
      h: "El rastrillo",
      a: "El desagüe",
      b: "La cascada",
      c: "El fondo de la fuente",
      d: "El vivero",
      e: "La claraboya",
      f: "El trono",
      p: "Los brotes",
      q: "El espejo de agua",
      r: "La maceta rota",
    },
    lesson: "Cuando deja de caer el agua, el fondo guarda una sorpresa.",
    refuge: "El vivero secreto",
  },
  7: {
    name: "Las dos sendas",
    sky: 0xe99365,
    stone: 0xa46243,
    light: 0xffeeac,
    lake: 0x743134,
    points: {
      S: [12, 23],
      g: [12, 20],
      h: [10, 17],
      a: [7, 15],
      b: [7, 9],
      c: [12, 5],
      d: [17, 9],
      e: [17, 15],
      f: [20, 18],
      p: [3, 7],
      q: [21, 6],
      r: [17, 4],
      D: [12, 2],
    },
    paths: ["SghabcD", "apb", "gfe", "cqrD", "rded", "gh", "bd", "eh", "gc"],
    rooms: "cgfe",
    labels: {
      g: "El puente hundido",
      h: "Evangelista",
      a: "La piedra con huellas",
      b: "El camino interior",
      c: "La cruz",
      d: "El puente de cuerda",
      e: "El durmiente",
      f: "La ventana del muro",
      p: "El manantial",
      q: "La túnica",
      r: "El rollo sellado",
    },
    lesson: "Una carga hunde las tablas. Más allá de la cruz alguien espera.",
    refuge: "El mirador de la cruz",
  },
  9: {
    name: "El paso de los leones",
    sky: 0x452e68,
    stone: 0x8f6f77,
    light: 0xffcb65,
    lake: 0x241532,
    points: {
      S: [12, 23],
      g: [12, 21],
      h: [14, 20],
      a: [10, 16],
      b: [14, 13],
      c: [12, 10],
      d: [5, 6],
      e: [19, 6],
      f: [12, 5],
      p: [5, 11],
      q: [19, 11],
      r: [12, 8],
      D: [12, 2],
    },
    paths: ["SgcrfD", "gh", "ac", "bc", "cpdf", "cqef", "dfed"],
    rooms: "crfdepq",
    labels: {
      g: "Vigilante",
      h: "Gran Corazón",
      a: "La argolla izquierda",
      b: "La argolla derecha",
      c: "La campana de paso",
      d: "La armería",
      e: "La sala de retratos",
      f: "Discreción",
      p: "La coraza",
      q: "Caridad",
      r: "La puerta del palacio",
    },
    lesson:
      "Las cadenas dejan libre el centro. Espera a que los leones retrocedan.",
    refuge: "El refugio de Caridad",
  },
  13: {
    name: "Un lugar en la mesa",
    sky: 0xecab77,
    stone: 0x905443,
    light: 0xffcd77,
    lake: 0x373039,
    points: {
      S: [12, 23],
      g: [12, 19],
      h: [9, 18],
      a: [5, 18],
      b: [5, 10],
      c: [19, 10],
      d: [19, 18],
      e: [12, 7],
      f: [12, 13],
      p: [3, 14],
      q: [21, 14],
      r: [16, 5],
      D: [12, 2],
    },
    paths: ["Sgfa", "ghapbeD", "gdqcerD", "bfc", "hd", "ef"],
    rooms: "ghafbedc",
    labels: {
      g: "La silla vacía",
      h: "Gayo",
      a: "La panadería",
      b: "La bodega",
      c: "El establo",
      d: "Fiel",
      e: "El prisionero",
      f: "La mesa grande",
      p: "Los costales",
      q: "El tapanco",
      r: "El segundo corral",
    },
    lesson: "El huésped que falta dejó migajas. El establo tiene otra entrada.",
    refuge: "La mesa compartida",
  },
  15: {
    name: "El pozo de Demas",
    sky: 0x192242,
    stone: 0x4a465e,
    light: 0x7ee3ff,
    lake: 0x101329,
    points: {
      S: [12, 23],
      g: [12, 21],
      h: [10, 20],
      a: [4, 19],
      b: [20, 19],
      c: [4, 12],
      d: [20, 12],
      e: [12, 6],
      f: [12, 17],
      p: [7, 5],
      q: [18, 5],
      r: [4, 4],
      D: [12, 2],
    },
    paths: ["Sgf", "ghacrpDe", "gbdqD", "afbd", "cp", "eq", "ed", "pc"],
    rooms: "abdcpe",
    labels: {
      g: "Demas",
      h: "Esperanza",
      a: "La veta de plata",
      b: "La báscula",
      c: "La vagoneta",
      d: "El contrapeso",
      e: "La jaula",
      f: "El brocal del pozo",
      p: "La pared de sal",
      q: "El minero",
      r: "La estatua de sal",
    },
    lesson: "El peso hace bajar la jaula. La cubeta del otro lado la levanta.",
    refuge: "La galería de sal",
  },
  17: {
    name: "Los tres riscos",
    sky: 0xa3daef,
    stone: 0x99b2c4,
    light: 0xffefac,
    lake: 0x607eac,
    points: {
      S: [12, 23],
      g: [12, 20],
      h: [15, 18],
      a: [4, 18],
      b: [12, 13],
      c: [20, 9],
      d: [4, 9],
      e: [12, 6],
      f: [20, 16],
      p: [3, 5],
      q: [20, 4],
      r: [8, 14],
      D: [12, 2],
    },
    paths: ["SgbeD", "gadpe", "ghfcqD", "arbc", "db", "ec", "fr"],
    rooms: "agcedb",
    labels: {
      g: "Conocimiento",
      h: "Vigilante",
      a: "El risco de Error",
      b: "El risco de Cautela",
      c: "El mirador",
      d: "El jardín de piedra",
      e: "El anteojo",
      f: "El rebaño perdido",
      p: "Sincero",
      q: "Experiencia",
      r: "La roca de cristal",
    },
    lesson: "Una señal va de cerro en cerro. El otro reflejo apunta al jardín.",
    refuge: "La pradera de los pastores",
  },
  18: {
    name: "Los patios del engaño",
    sky: 0x543675,
    stone: 0x673b6f,
    light: 0x63ffd7,
    lake: 0x291945,
    points: {
      S: [12, 23],
      g: [12, 20],
      h: [14, 18],
      a: [6, 18],
      b: [18, 18],
      c: [6, 6],
      d: [18, 6],
      e: [12, 12],
      f: [12, 5],
      p: [6, 12],
      q: [18, 12],
      r: [12, 16],
      D: [12, 2],
    },
    paths: ["SgrefD", "ga", "apcf", "ghbqd", "cfd", "peq", "ab"],
    rooms: "abcde",
    labels: {
      g: "Adulador",
      h: "La advertencia",
      a: "El nido",
      b: "El arco roto",
      c: "La piedra blanca",
      d: "El árbol seco",
      e: "El pozo sin agua",
      f: "El nudo de la red",
      p: "El Resplandeciente",
      q: "El otro prisionero",
      r: "La brújula",
    },
    lesson: "Las flechas cambian. Las marcas de piedra no se mueven.",
    refuge: "El sendero verdadero",
  },
};
export function districtMap(n: number) {
  const place = places[n],
    grid: string[][] = Array.from({ length: 25 }, () => Array(25).fill("#"));
  function clear(x: number, z: number, r = 0) {
    for (let i = x - r; i <= x + r; i++)
      for (let j = z - r; j <= z + r; j++)
        if (i > 0 && i < 24 && j > 0 && j < 24) grid[j][i] = ".";
  }
  for (const line of place.paths) {
    let [x, z] = place.points[line[0]];
    for (const k of line.slice(1)) {
      const [a, b] = place.points[k];
      while (x !== a) {
        x += Math.sign(a - x);
        clear(x, z);
      }
      while (z !== b) {
        z += Math.sign(b - z);
        clear(x, z);
      }
    }
  }
  for (const k of place.rooms) clear(...place.points[k], 2);
  for (const [k, pt] of Object.entries(place.points)) {
    clear(...pt, 1);
    grid[pt[1]][pt[0]] = k;
  }
  // Reapply stations after widening adjacent corners.
  for (const [k, [x, z]] of Object.entries(place.points)) grid[z][x] = k;
  const spots: Point[] = [];
  for (let z = 3; z < 20; z++)
    for (let x = 2; x <= 22; x++)
      if (
        grid[z][x] === "." &&
        !(n === 9 && z >= 12) &&
        !(n === 7 && z <= 9) &&
        !(n === 13 && z >= 16) &&
        !(n === 15 && z === 14)
      )
        spots.push([x, z]);
  let seed = n * 2161;
  for (let i = spots.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  for (let i = 0; i < 20; i++) {
    const [x, z] = spots[i];
    grid[z][x] = "XGMBGB"[(i + n) % 6];
  }
  return {
    map: grid.map((l) => l.join("")),
    caches: spots.slice(20, 46),
    doors: [],
  };
}
