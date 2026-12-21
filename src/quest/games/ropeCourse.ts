type Deck = {
  x: number;
  y: number;
  width: number;
  slide: number;
  lift: number;
  beat: number;
};

type Crossing = {
  name: string;
  base: string;
  rock: string;
  light: string;
  shape: number;
  wind: number;
  flight: number;
  decks: readonly Deck[];
  coins: number;
  rope: number;
  ebb: number;
};

const deck = (x: number, y: number, width: number, slide = 0, lift = 0, beat = 0): Deck =>
  ({ x, y, width, slide, lift, beat });

const crossings: readonly Crossing[] = [
  { name: "Vado de Alba", base: "#123d4a", rock: "#426162", light: "#ffe194", shape: 0, wind: 0, flight: 0.47,
    decks: [deck(274, 325, 113), deck(469, 325, 111)], coins: 1, rope: 0, ebb: 0 },
  { name: "Ferry de Socorro", base: "#1a335b", rock: "#3869a1", light: "#b7f1ff", shape: 1, wind: 0, flight: 0.63,
    decks: [deck(266, 342, 88, 48, 7, 2.6), deck(466, 298, 99, 38, 9, 3.2)], coins: 2, rope: 0, ebb: 0 },
  { name: "Escalera de Piedra", base: "#1a3231", rock: "#517759", light: "#d4ffab", shape: 2, wind: 0, flight: 0.53,
    decks: [deck(232, 357, 79), deck(388, 327, 81), deck(529, 289, 87)], coins: 0, rope: 1, ebb: 0 },
  { name: "Molino del Este", base: "#452730", rock: "#88635d", light: "#ffb279", shape: 3, wind: 25, flight: 0.64,
    decks: [deck(253, 286, 93, 26, 19, 2.8), deck(463, 341, 95, 23, 17, 2.3)], coins: 2, rope: 0, ebb: 0 },
  { name: "Péndulo de la Mina", base: "#321d45", rock: "#563b76", light: "#e1beff", shape: 4, wind: 0, flight: 0.59,
    decks: [deck(244, 331, 76, 52, 19, 3.6), deck(441, 299, 80, 48, 22, 3.1)], coins: 1, rope: 1, ebb: 0 },
  { name: "Esclusas Gemelas", base: "#15374d", rock: "#346071", light: "#80f8e9", shape: 5, wind: 0, flight: 0.57,
    decks: [deck(236, 313, 90, 0, 40, 2.9), deck(392, 357, 88, 0, 35, 3.1), deck(532, 309, 78, 0, 35, 2.7)], coins: 1, rope: 0, ebb: 10 },
  { name: "Puente de Ceniza", base: "#4a2530", rock: "#9c5340", light: "#ffca67", shape: 6, wind: -31, flight: 0.52,
    decks: [deck(242, 301, 73, 26, 9, 2), deck(411, 319, 70, -36, 13, 2.6), deck(540, 338, 86, 0, 15, 2.4)], coins: 3, rope: 0, ebb: 0 },
  { name: "Arcos de Hielo", base: "#273756", rock: "#4b799d", light: "#bbfcff", shape: 7, wind: 0, flight: 0.7,
    decks: [deck(280, 288, 68, 45, 0, 2.45), deck(505, 354, 64, -42, 13, 2.5)], coins: 0, rope: 2, ebb: 0 },
  { name: "Campanas del Río", base: "#203036", rock: "#876847", light: "#ffd27d", shape: 8, wind: 31, flight: 0.58,
    decks: [deck(231, 350, 66, 31, 17, 2.5), deck(382, 303, 76, -44, 25, 2.9), deck(528, 278, 82, 21, 17, 2.2)], coins: 2, rope: 0, ebb: 8 },
  { name: "Portal de la Promesa", base: "#192346", rock: "#5e4d96", light: "#ffd2f9", shape: 9, wind: 36, flight: 0.69,
    decks: [deck(224, 303, 73, -33, 28, 2.2), deck(405, 360, 66, 46, 22, 2.95), deck(552, 284, 65, -34, 26, 2.6)], coins: 3, rope: 1, ebb: 0 },
];

export const leftBank = deck(91, 325, 88);
export const rightBank = deck(637, 325, 86);
export const ropeCourse = (level: number) => crossings[(Math.max(1, level) - 1) % crossings.length];
export const platformX = (deck: Deck, t: number) => deck.x + deck.slide * Math.sin(t * deck.beat);
export const platformY = (deck: Deck, t: number) => deck.y + deck.lift * Math.cos(t * deck.beat);

export function paintCrossing(course: Crossing) {
  if (typeof document === "undefined") return;
  const art = document.createElement("canvas");
  art.width = 720;
  art.height = 178;
  const g = art.getContext("2d");
  if (!g) return;
  const fade = g.createLinearGradient(0, 0, 0, 178);
  fade.addColorStop(0, course.base + "28");
  fade.addColorStop(0.55, course.base + "e0");
  fade.addColorStop(1, course.base);
  g.fillStyle = fade;
  g.fillRect(0, 0, 720, 178);
  g.strokeStyle = course.light + "84";
  g.fillStyle = course.rock + "cb";
  g.lineWidth = 3;
  g.lineJoin = "round";
  for (let i = 0; i < 5; i++) {
    const x = 85 + i * 135, size = 28 + (i * 43 + course.shape * 21) % 59;
    g.beginPath();
    switch (course.shape) {
      case 0:
        g.moveTo(x - 88, 178);
        g.quadraticCurveTo(x - 22, 118 - size, x + 93, 178);
        break;
      case 1:
        g.moveTo(x - 65, 169);
        g.lineTo(x, 130 - size);
        g.lineTo(x + 47, 159);
        g.lineTo(x, 175);
        break;
      case 2:
        for (let j = 0; j <= 4; j++) {
          g.lineTo(x - 46 + j * 23, 157 - j * 20);
          g.lineTo(x - 25 + j * 23, 157 - j * 20);
        }
        g.lineTo(x + 67, 178);
        break;
      case 3:
        g.rect(x - 8, 73, 16, 88);
        g.rect(x - size, 40 + i * 9, size * 2, 10);
        g.rect(x - 6, 40 + i * 9 - size / 2, 12, size);
        break;
      case 4:
        g.moveTo(x, 19);
        g.lineTo(x + size * 0.55, 79);
        g.lineTo(x + size * 0.1, 113);
        g.lineTo(x - size * 0.4, 83);
        break;
      case 5:
        g.rect(x - 47, 111 - size, 94, 86);
        for (let j = 0; j < 5; j++) g.rect(x - 43 + j * 20, 119 - size, 5, 82);
        break;
      case 6:
        g.moveTo(x - 56, 173);
        g.bezierCurveTo(x - 57, 131, x - 2, 125, x + 8, 132 - size);
        g.bezierCurveTo(x + 11, 123, x + 61, 147, x + 50, 173);
        break;
      case 7:
        g.moveTo(x - 70, 174);
        g.quadraticCurveTo(x - 55, 7 + i * 8, x + 11, 10 + size * 0.7);
        g.quadraticCurveTo(x + 58, 38, x + 71, 174);
        g.lineTo(x + 48, 172);
        g.quadraticCurveTo(x + 24, 62, x, 36 + size * 0.8);
        g.quadraticCurveTo(x - 41, 71, x - 49, 173);
        break;
      case 8:
        g.moveTo(x - 9, 22);
        g.lineTo(x + 9, 22);
        g.bezierCurveTo(x + 21, 69, x + 5, 77, x + 43, 112 + size * 0.3);
        g.lineTo(x - 43, 112 + size * 0.3);
        g.bezierCurveTo(x - 5, 77, x - 21, 69, x - 9, 22);
        break;
      default:
        g.moveTo(x - 65, 157);
        g.lineTo(x - 12, 26 + i * 2);
        g.lineTo(x + 58, 100 - i * 12);
        g.lineTo(x + 58, 157);
    }
    g.closePath();
    g.fill();
    g.stroke();
  }
  return art;
}
