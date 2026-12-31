// The course, terrain and adversary are authored independently. Each column
// is a mission. A–O refer to the field rule, skyline and guardian respectively.
export const maps = {
  aviones: ["ABCDEFGHIJKLMNO", "ABCDEFGHIJKLMNO", "ABCDEFGHIJKLMNO", "⟳", "✈️"],
  carrera: ["BHDAJEFCIKMGLNO", "MDOHABKCLNIFEJG", "JBHNFDLKACGIOEM", "⚡", "🏁"],
  carriles: ["DMABHCJKIFELGNO", "JHMAIOBEFKCLGND", "DHGLKMEOINACBFJ", "↑", "🌊"],
  defensor: ["JACGEBKIMHLDNFO", "CEBIAFOHDJNGMLK", "ONGFMEBKJIHALDC", "⌖", "🚁"],
  tunel: ["FCADEBIGNHJMKLO", "EGONCHLABDKFMJI", "FGDCMKBJHAOILEN", "✦", "🌀"],
  calle: ["ABMDCHJEGIFNLKO", "IGKHMJBCLEONFAD", "NCDJMEFLGKOIHAB", "↑", "🚦"],
  aventura: ["MBHDEACFLIGJNKO", "KOEABICJMNFLDGH", "KHEGADNBMILOJCF", "↑", "🥾"],
  laberinto: ["NEADICBHLKMGFJO", "GEDKOBICHMAFJLN", "GJAIBNFKMHOCDEL", "✦", "🗝️"],
  piedras: ["ACHBIMEDFGJLNKO", "NOKIHEFMBLCGDAJ", "MBEOHFNILCJGADK", "↗", "🌱"],
  honda: ["GCENAHFJMDBILKO", "BNFHOGEAJLKCIDM", "HCOJNMLGIABKEDF", "➶", "☄️"],
  escuadron: ["EANFCJHIBDGKLMO", "DLNICBEAOKFJMHG", "EMODJICNKGALBFH", "↔", "🛰️"],
  meteoros: ["HFBDCIAMGJLKENO", "OCMFBJLHNGKDEAI", "IFCADBHOKJLGMNE", "◉", "🪐"],
  neon: ["KAFICGEMNDJBLHO", "HGIENCDFKMABJOL", "LAICHEGBMFDJNKO", "✹", "💠"],
  capsulas: ["BLHACMFIGENKDJO", "LMCOIHKNBAEJDGF", "OLCIFAEMJNKDGHB", "➠", "🧬"],
  comando: ["CGJNDKAEIBFMLHO", "FOGEKLCMDJIAHBN", "DJGAHEBIFNCLKOM", "▥", "🛡️"],
  zona: ["JNBEGDCLAMIFHKO", "HBODNMEFKGJCILA", "MJDKNCEGFAOIBHL", "◎", "🎯"],
  flipper: ["AGFCMEBDHNLJIKO", "GMFJOIDNACLKBHE", "GBEJONHDKMFLACI", "↖", "⭐"],
  selva: ["HMBFKDICAEJNGLO", "BAHJOCIMEDNGLFK", "KJFLINGEHCBDMOA", "↝", "🌿"],
} as const;
export type Id = keyof typeof maps;
export const ids = Object.keys(maps) as Id[];
// The adventure album has 32 independent scores and a 15-course rotation.
export function journeyWorld(game: string, level: number) {
  if (!Object.prototype.hasOwnProperty.call(maps, game)) return;
  return { id: game as Id, level: 1 + ((level - 1) % 15), original: level };
}
export const scenes = [
  "reef",
  "needles",
  "glacier",
  "harbour",
  "temple",
  "basalt",
  "arcology",
  "bridge",
  "crystal",
  "lagoon",
  "forest",
  "foundry",
  "mesa",
  "fortress",
  "eclipse",
];
export const bosses = [
  "manta",
  "hammerhead",
  "owl",
  "crane",
  "twins",
  "scorpion",
  "orbiter",
  "hornet",
  "orca",
  "crab",
  "serpent",
  "dragon",
  "falcon",
  "bastion",
  "crown",
];
export const trials = [
  "intercept",
  "wind",
  "pulse",
  "slalom",
  "alternate",
  "orbit",
  "charge",
  "chase",
  "mines",
  "escort",
  "parry",
  "coolant",
  "jump",
  "sequence",
  "gauntlet",
];
export function chart(id: Id, level: number) {
  const key = maps[id],
    index = ids.indexOf(id);
  const read = (i: number) => key[i].charCodeAt(level - 1) - 65;
  return {
    id,
    index,
    level,
    rule: read(0),
    land: read(1),
    boss: read(2),
    tool: key[3],
    icon: key[4],
    final: level === 15,
  };
}

export type Launch = { id: Id; level: number; stop: number };
// The ten short games at a stop have their own stars. Never use those
// as a cursor in the fifteen mission campaign.
export function nextMission(id: Id, cleared?: Record<string, number>) {
  for (let level = 1; level < 15; level++) if (!cleared?.[stamp(id, level)]) return level;
  return 15;
}
export const stamp = (id: string, n: number) => "worlds|" + id + "|" + n;
