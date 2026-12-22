// Roof, anchor level, and the two ledges beneath. The moving ring also
// keeps its own circular construction in the physics scene.
export const bubbleWells = [
  { title: "Pozo del Intérprete", rows: ["#########", ".#....#.", "###...###", "##....##"], shot: "bank", prize: "+4 s" },
  { title: "Galería de la Mecha", rows: ["#########", ".#....#.", "##.....##", ".##...##"], shot: "cut", prize: "Explosión" },
  { title: "Péndulo del Vigía", rows: ["#########", ".##..#..", "###...###", "..#...##"], shot: "ring", prize: "Imán" },
  { title: "Jaula de la Esperanza", rows: ["#########", ".#....##", "###..####", "##....##"], shot: "cut", prize: "Rescate" },
  { title: "Corriente de la Feria", rows: ["#########", ".#....#.", "###...###", "##....#."], shot: "bank", prize: "Hielo" },
  { title: "Senda de la Serpiente", rows: ["###...###", ".#....#.", "###...###", "##....#."], shot: "ring", prize: "Peso" },
  { title: "Cámara de los Anclajes", rows: ["#########", ".##..##.", "###...###", ".#....#."], shot: "cut", prize: "Sube el techo" },
  { title: "Anillo del Encantador", rows: [], shot: "bank", prize: "Comodín" },
  { title: "Vendaval de Beula", rows: ["#########", ".#....#.", "####.####", "##....##"], shot: "ring", prize: "Cambia el color" },
  { title: "Puerta de Agua Viva", rows: ["#########", ".##...#.", "###...###", "###...##"], shot: "bank", prize: "Dos tiros de poder" },
] as const;

export const wellOrders = {
  bank: "Carga y rebota",
  cut: "Carga y corta un anclaje",
  ring: "Carga y cruza el aro",
} as const;

const wallColors = [
  "#9c5d46", "#c38146", "#506bb9", "#82799d", "#3fa88f",
  "#658149", "#7b8b9f", "#ad76b6", "#60abbf", "#bea882",
];

export function paintWell(level: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 530;
  const g = canvas.getContext("2d")!;
  const ink = wallColors[level];
  const light = g.createRadialGradient(360, 46, 5, 363, 118, 492);
  light.addColorStop(0, ink + "77");
  light.addColorStop(.64, ink + "28");
  light.addColorStop(1, "#09193212");
  g.fillStyle = light;
  g.fillRect(0, 0, 720, 530);
  g.lineWidth = 7;
  g.strokeStyle = ink + "60";
  g.fillStyle = "#080f2e63";
  if (level === 3 || level === 6) {
    const spacing = level === 3 ? 73 : 158;
    for (let x = 38; x < 740; x += spacing) {
      g.fillRect(x, 10, 21, 460);
      g.strokeRect(x, 10, 21, 460);
    }
    for (let y = 135; y < 500; y += 116) {
      g.fillRect(18, y, 685, 12);
      g.strokeRect(18, y, 685, 12);
    }
  } else if (level === 2 || level === 7 || level === 9) {
    const center = level === 2 ? 70 : level === 7 ? 198 : 280;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(360, center, 102 + 58 * i, 86 + 35 * i, 0, 0, 2 * Math.PI);
      g.stroke();
      if (i === 0) g.fill();
    }
  } else if (level === 4 || level === 5 || level === 8) {
    const stride = level === 5 ? 67 : 54;
    for (let y = 20; y < 485; y += stride) {
      g.beginPath();
      g.moveTo(-20, y);
      g.bezierCurveTo(135, y + 185, 594, y - 185, 734, y + 18);
      g.stroke();
    }
  } else {
    const n = level === 0 ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * 720 / n;
      const h = level === 0 ? 195 : 100 + (i % 2) * 93;
      g.beginPath();
      g.moveTo(x - 42, 436);
      g.lineTo(x - 42, h);
      g.quadraticCurveTo(x - 37, h - 79, x, h - 94);
      g.quadraticCurveTo(x + 37, h - 79, x + 42, h);
      g.lineTo(x + 42, 436);
      g.fill();
      g.stroke();
    }
  }
  return canvas;
}
