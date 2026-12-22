import { C, tile, type Well } from "./crystalWell";

type Stacks = readonly [string, string, string, string, string, string];
type Favor =
  | "shield"
  | "charge"
  | "pause"
  | "thaw"
  | "steal"
  | "fire"
  | "clear"
  | "rescue"
  | "delay"
  | "final";
type Arena = {
  name: string;
  player: Stacks;
  rival: Stacks;
  lane: number;
  stone: string;
  light: string;
  crest: number;
  favor: Favor;
  reward: string;
  badge: string;
  ice?: readonly number[];
};

const arenas: readonly Arena[] = [
  {
    name: "Puerta del Intérprete",
    player: ["00", "00", "11", "122", "2", "33"],
    rival: ["11", "12", "1", "22", "222", "3"],
    lane: 0,
    stone: "#53374e",
    light: "#ffce91",
    crest: 0,
    favor: "shield",
    reward: "Barrier +3",
    badge: "◇  +3",
  },
  {
    name: "Mercado de la Vanidad",
    player: ["111", "12", "2", "330", "33", "0"],
    rival: ["0", "111", "22", "221", "3", "300"],
    lane: 4,
    stone: "#503d77",
    light: "#ebb9ff",
    crest: 1,
    favor: "charge",
    reward: "Charge +4",
    badge: "⚡  +4",
  },
  {
    name: "Atalaya del Vigía",
    player: ["12", "220", "222", "31", "1", "0"],
    rival: ["113", "11", "200", "23", "01", "002"],
    lane: 2,
    stone: "#354481",
    light: "#a6d4ff",
    crest: 2,
    favor: "pause",
    reward: "Rival paused · 2.4 s",
    badge: "◦  2.4 s",
  },
  {
    name: "Bóveda de la Desesperación",
    player: ["00", "01", "222", "222", "210", "1"],
    rival: ["331", "331", "2", "122", "12", "0"],
    lane: 3,
    stone: "#365b76",
    light: "#a5f8ff",
    crest: 3,
    favor: "thaw",
    reward: "Double thaw",
    badge: "❄  −2",
    ice: [0, 5],
  },
  {
    name: "Mesa del Tahúr",
    player: ["122", "12", "000", "1", "33", "333"],
    rival: ["303", "3", "110", "110", "2", "022"],
    lane: 5,
    stone: "#703b6f",
    light: "#ffabd4",
    crest: 4,
    favor: "steal",
    reward: "Steal rival charge",
    badge: "⚡  ⇠",
  },
  {
    name: "Forja de Apolión",
    player: ["012", "333", "333", "2100", "10", "1"],
    rival: ["22", "123", "1233", "011", "011", "2"],
    lane: 1,
    stone: "#6f3b35",
    light: "#ffd188",
    crest: 5,
    favor: "fire",
    reward: "Fire volley",
    badge: "♨  ↗",
    ice: [5],
  },
  {
    name: "Claustro de la Sombra",
    player: ["20", "2000", "112", "1", "222", "222"],
    rival: ["333", "332", "31", "00", "00", "1"],
    lane: 4,
    stone: "#38345e",
    light: "#debdff",
    crest: 6,
    favor: "clear",
    reward: "Incoming shot cleared",
    badge: "↘  ×",
  },
  {
    name: "Círculo del Encantador",
    player: ["330", "330", "22", "221", "10", "112"],
    rival: ["1111", "12", "3", "200", "00", "23"],
    lane: 0,
    stone: "#694b49",
    light: "#ffdda3",
    crest: 7,
    favor: "rescue",
    reward: "Rescue charge +1",
    badge: "✧  +1",
    ice: [2],
  },
  {
    name: "Foso del Gigante",
    player: ["123", "0", "1111", "1111", "220", "221"],
    rival: ["0233", "022", "332", "3", "110", "011"],
    lane: 2,
    stone: "#315967",
    light: "#9effdc",
    crest: 8,
    favor: "delay",
    reward: "Rival delayed · 2 s",
    badge: "◦  +2 s",
  },
  {
    name: "Sala del Acusador",
    player: ["3300", "3300", "1122", "112", "2222", "21"],
    rival: ["1200", "113", "01", "3302", "330", "233"],
    lane: 4,
    stone: "#632e48",
    light: "#ffdcb0",
    crest: 9,
    favor: "final",
    reward: "Barrier +3 · Charge +3",
    badge: "◇  +3   ⚡ +3",
    ice: [1, 5],
  },
];

export function crystalArena(level: number) {
  return arenas[level];
}

export function seedArena(well: Well, arena: Arena, rival = false) {
  const stacks = rival ? arena.rival : arena.player;
  for (let x = 0; x < C; x++) {
    const stack = stacks[x];
    for (let y = 0; y < stack.length; y++) {
      const gem = tile(Number(stack[y]));
      if (!rival && y === stack.length - 1 && arena.ice?.includes(x)) {
        gem.ttl = 2;
        gem.slab = ++well.serial;
      }
      well.a[y * C + x] = gem;
    }
  }
  well.fuse();
}

export function arenaRelief(arena: Arena) {
  if (typeof document === "undefined") return;
  const art = document.createElement("canvas");
  art.width = 720;
  art.height = 580;
  const context = art.getContext("2d");
  if (!context) return;
  const g: CanvasRenderingContext2D = context;
  const shade = g.createLinearGradient(0, 0, 0, 580);
  shade.addColorStop(0, arena.stone + "18");
  shade.addColorStop(0.46, arena.stone + "ee");
  shade.addColorStop(1, "#0b1127bc");
  g.fillStyle = shade;
  g.fillRect(0, 0, 720, 580);
  const count = [3, 5, 3, 6, 4, 5, 3, 5, 2, 4][arena.crest];
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * 720) / count;
    const rise = 68 + ((i * 44 + arena.crest * 51) % 108);
    g.save();
    g.translate(x, rise);
    g.strokeStyle = arena.light + "88";
    g.fillStyle = arena.stone;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-66, 447);
    g.lineTo(-66, 87);
    switch (arena.crest) {
      case 0:
      case 6:
        g.quadraticCurveTo(-66, -13, 0, -44);
        g.quadraticCurveTo(66, -13, 66, 87);
        break;
      case 1:
      case 4:
        g.lineTo(-88, 44);
        g.lineTo(0, -28);
        g.lineTo(88, 44);
        g.lineTo(66, 87);
        break;
      case 2:
      case 8:
        g.lineTo(-44, 26);
        g.lineTo(0, -64);
        g.lineTo(44, 26);
        g.lineTo(66, 87);
        break;
      case 3:
      case 7:
        g.bezierCurveTo(-122, 21, -36, -104, 4, -48);
        g.bezierCurveTo(74, -70, 83, 44, 66, 87);
        break;
      default:
        g.lineTo(-82, 36);
        g.lineTo(-38, 9);
        g.lineTo(-19, -45);
        g.lineTo(18, -26);
        g.lineTo(39, 16);
        g.lineTo(71, 46);
        g.lineTo(66, 87);
        break;
    }
    g.lineTo(66, 447);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = arena.light + "63";
    for (let y = 24; y < 385; y += 61) {
      g.beginPath();
      g.moveTo(-54, y + 23);
      g.lineTo(0, y - 3);
      g.lineTo(54, y + 23);
      g.stroke();
    }
    g.restore();
  }
  return art;
}
