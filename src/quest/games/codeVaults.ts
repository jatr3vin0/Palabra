type Route = {
  name: string;
  rails: readonly number[];
  stone: string;
  light: string;
  beat: number;
  reward: string;
};

const routes: readonly Route[] = [
  { name: "Umbral", rails: [0, 0, 0, 0, 0], stone: "#22284e", light: "#65e8cb", beat: 2.4, reward: "Extra hint coin" },
  { name: "Puente de cobre", rails: [11, 4, -9, 3, 11], stone: "#3a1a22", light: "#ffac6f", beat: 2.3, reward: "Supply cache" },
  { name: "Faro", rails: [10, 6, 1, -5, -11], stone: "#1b2946", light: "#a5d5ff", beat: 2.6, reward: "One free replay" },
  { name: "Horno", rails: [-4, 9, 10, 5, -8], stone: "#481b22", light: "#ff8e4f", beat: 1.9, reward: "Clear the marked trap" },
  { name: "Invernadero", rails: [9, -11, 9, -11, 9], stone: "#123b2b", light: "#97ed9d", beat: 2.7, reward: "Trap ward" },
  { name: "Acueducto", rails: [-7, -7, 12, -7, -7], stone: "#12344a", light: "#5ce4ff", beat: 2.8, reward: "Push the wolf back" },
  { name: "Archivo", rails: [-11, -8, 3, 7, 10], stone: "#322951", light: "#dfafff", beat: 2, reward: "Reveal a letter" },
  { name: "Prisma", rails: [0, -12, 4, 12, 0], stone: "#1c2946", light: "#ffa9d9", beat: 2.5, reward: "Coins and a ward" },
  { name: "Observatorio", rails: [8, 11, 1, -11, -1], stone: "#18214b", light: "#f3d6a1", beat: 2.1, reward: "Bank a clear bonus" },
  { name: "Espejo del Camino", rails: [-11, 6, 12, 3, -12], stone: "#131b3f", light: "#91ffdb", beat: 3, reward: "Turnback and ward" },
];

export function codeVault(level: number) {
  return routes[Math.min(routes.length, Math.max(1, level)) - 1];
}

export function railHeight(route: Route, fraction: number) {
  const t = Math.max(0, Math.min(1, fraction)) * (route.rails.length - 1);
  const i = Math.floor(t);
  return route.rails[i] + ((route.rails[i + 1] ?? route.rails[i]) - route.rails[i]) * (t - i);
}

// The changing wards have separate readable rhythms. Gold is a safe crossing.
export function wardOpen(level: number, clock: number, door: number) {
  const route = codeVault(level);
  const phase = (clock / route.beat + door * 0.11) % 1;
  switch (level) {
    case 1: return phase < 0.65;
    case 2: return phase > 0.19 && phase < 0.66;
    case 3: return phase < 0.27 || phase > 0.63;
    case 4: return phase > 0.58;
    case 5: return phase < 0.36 || (phase > 0.61 && phase < 0.79);
    case 6: return phase > 0.25 && phase < 0.81;
    case 7: return (phase * 2 + (door % 2) * 0.5) % 1 < 0.45;
    case 8: return door % 2 ? phase > 0.5 : phase < 0.5;
    case 9: return (phase * 3) % 1 < 0.44;
    default: return (phase > 0.16 && phase < 0.37) || (phase > 0.79 && phase < 0.94);
  }
}

// Prepaint the architecture once per run. The tiles and both moving pawns
// are drawn by the scene above this relief.
export function paintVault(level: number, route: Route) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 345;
  const g = canvas.getContext("2d");
  if (!g) return;
  const terrain = g.createLinearGradient(0, 0, 0, 345);
  terrain.addColorStop(0, route.stone + "46");
  terrain.addColorStop(0.31, route.stone + "aa");
  terrain.addColorStop(1, route.stone);
  g.fillStyle = terrain;
  g.fillRect(0, 0, 720, 345);
  const archCount = [3, 6, 1, 5, 7, 4, 9, 3, 2, 1][level - 1] ?? 1;
  const archWidth = 720 / archCount;
  g.strokeStyle = route.light + "64";
  g.fillStyle = route.light + "28";
  const center = 360 + (level % 3 - 1) * 78;
  for (let i = 0; i < archCount; i++) {
    const x = (i + 0.5) * archWidth;
    const h = 50 + ((i * 83 + level * 44) % 118);
    g.beginPath();
    switch (level) {
      case 2:
      case 8:
        g.moveTo(x - archWidth * 0.49, 245);
        g.lineTo(x, 247 - h);
        g.lineTo(x + archWidth * 0.49, 245);
        g.lineTo(x, 245 + h * 0.43);
        g.closePath();
        break;
      case 3:
      case 9:
      case 10:
        g.ellipse(x, 136 + h * 0.24, Math.min(archWidth * 0.41, 210), 50 + h * 0.5, level === 9 ? -0.33 : 0, 0, Math.PI * 2);
        break;
      case 7:
        g.rect(x - archWidth * 0.46, 199 - h, archWidth * 0.92, h + 55);
        break;
      default:
        g.moveTo(x - archWidth * 0.4, 257);
        g.lineTo(x - archWidth * 0.4, 233 - h * 0.4);
        g.quadraticCurveTo(x, 168 - h, x + archWidth * 0.4, 233 - h * 0.4);
        g.lineTo(x + archWidth * 0.4, 257);
        g.closePath();
    }
    g.lineWidth = level === 10 ? 11 : 4;
    g.fill();
    g.stroke();
  }
  g.strokeStyle = route.light + "9c";
  g.fillStyle = route.light + "4a";
  g.lineWidth = 3;
  // Landmarks sit behind the lock and rise above its tiles.
  switch (level) {
    case 1:
      for (const x of [70, 604]) {
        g.fillRect(x, 79, 46, 163);
        for (let y = 90; y < 231; y += 19) g.strokeRect(x + 5, y, 36, 11);
      }
      break;
    case 2:
      g.beginPath();
      g.moveTo(15, 226);
      g.bezierCurveTo(248, 75, 467, 75, 705, 226);
      g.stroke();
      for (let i = 0; i < 8; i++) {
        const x = (i + 1) * 80;
        g.fillRect(x, 141 + (i - 3.5) ** 2 * 6, 4, 124 - (i - 3.5) ** 2 * 6);
      }
      break;
    case 3:
      for (const far of [14, 702]) {
        g.beginPath();
        g.moveTo(360, 98);
        g.lineTo(far, 16);
        g.lineTo(far, 162);
        g.closePath();
        g.fill();
      }
      g.fillRect(326, 112, 68, 124);
      break;
    case 4:
      for (const x of [52, 197, 341, 484, 617]) {
        g.beginPath();
        g.moveTo(x - 30, 240);
        g.quadraticCurveTo(x - 44, 190, x + 6, 123);
        g.quadraticCurveTo(x - 3, 170, x + 28, 180);
        g.quadraticCurveTo(x + 57, 210, x + 31, 240);
        g.closePath();
        g.fill();
        g.stroke();
      }
      break;
    case 5:
      for (let i = 0; i < 10; i++) {
        const x = i * 82 + 13;
        g.beginPath();
        g.moveTo(x - 38, 2);
        g.bezierCurveTo(x + 70, 80, x - 92, 111, x, 245);
        g.stroke();
        for (let j = 0; j < 6; j++) {
          g.beginPath();
          g.ellipse(x + (j % 2 ? 8 : -16), 61 + j * 26, 21, 8, j % 2 ? -0.6 : 0.58, 0, Math.PI * 2);
          g.fill();
        }
      }
      break;
    case 6:
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(0, 113 + 24 * i);
        for (let x = 0; x <= 720; x += 8) g.lineTo(x, 113 + 24 * i + 11 * Math.sin(x / 46 + i));
        g.stroke();
      }
      break;
    case 7:
      for (let i = 0; i < 18; i++) {
        const h = 35 + (37 * i) % 69;
        g.strokeRect(40 * i + 4, 187 - h, 31, h);
        g.fillRect(40 * i + 9, 193 - h, 20, 7);
        g.fillRect(40 * i + 11, 171, 15, 5);
      }
      g.fillRect(0, 194, 720, 10);
      break;
    case 8:
      for (let i = 0; i < 3; i++) {
        const x = 118 + i * 240;
        g.beginPath();
        g.moveTo(x, 49 + 17 * i);
        g.lineTo(x + 92, 151);
        g.lineTo(x, 239 - i * 9);
        g.lineTo(x - 92, 151);
        g.closePath();
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(x - 92, 151);
        g.lineTo(x + 92, 151);
        g.stroke();
      }
      break;
    case 9:
      for (let i = 0; i < 80; i++) g.fillRect((i * 123) % 720, 17 + (i * 143) % 208, 2 + i % 3, 2 + i % 3);
      g.beginPath();
      g.ellipse(416, 116, 190, 44, -0.35, 0, Math.PI * 2);
      g.stroke();
      break;
    case 10:
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(360, 18);
        g.lineTo(360 + side * 265, 112);
        g.lineTo(360 + side * 104, 147);
        g.lineTo(360 + side * 206, 226);
        g.lineTo(360, 269);
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.fillRect(355, 18, 10, 251);
      break;
  }
  g.strokeStyle = route.light + "38";
  g.lineWidth = 2;
  for (let i = 0; i <= 9; i++) {
    g.beginPath();
    g.moveTo(center, 190);
    g.lineTo(i * 103 - 94, 345);
    g.stroke();
  }
  return canvas;
}
