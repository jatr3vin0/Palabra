import { line, oval, ring, slab, type G } from "./field";

const districts = [
  { name: "River ward", sky: ["#151a35", "#365072", "#7ed7d1"], land: ["#35485f", "#63848b"], ends: [0, 1, 2, 2, 1, 0, 1, 2, 0], start: [138, 590, 386, 192, 500, 298, 624, 75, 430], bonus: "Extra rounds", gift: 0 },
  { name: "Clay roofs", sky: ["#291a2e", "#785155", "#ffc88b"], land: ["#69485f", "#d4947c"], ends: [1, 0, 1, 2, 0, 2, 1, 2, 0], start: [565, 479, 106, 575, 297, 653, 185, 394, 478], bonus: "Priority repair", gift: 1 },
  { name: "Frost terraces", sky: ["#1b2d53", "#4e6c9c", "#d2eeff"], land: ["#405c84", "#8eb5cb"], ends: [2, 0, 2, 1, 0, 1, 2, 1, 0], start: [364, 98, 551, 242, 622, 331, 149, 524, 435], bonus: "Wider cloud", gift: 2 },
  { name: "Garden towers", sky: ["#182735", "#42655a", "#caf1ae"], land: ["#385952", "#75af83"], ends: [0, 2, 0, 1, 2, 1, 0, 2, 1], start: [95, 581, 180, 492, 310, 145, 599, 371, 478], bonus: "District supply", gift: 3 },
  { name: "Hill market", sky: ["#352a49", "#784d71", "#f4bbba"], land: ["#544463", "#b280a7"], ends: [2, 1, 2, 0, 1, 0, 1, 0, 2], start: [630, 470, 531, 139, 303, 566, 99, 345, 631], bonus: "Repair and wider cloud", gift: 4 },
  { name: "Blue observatories", sky: ["#101a3b", "#325c88", "#aabaff"], land: ["#2c4c75", "#86a7de"], ends: [1, 2, 1, 0, 2, 0, 2, 0, 1], start: [212, 505, 319, 637, 298, 80, 585, 204, 401], bonus: "Rounds and wider cloud", gift: 5 },
  { name: "Red quarry", sky: ["#301b36", "#7c425a", "#ffad7a"], land: ["#654155", "#c87671"], ends: [0, 0, 2, 1, 0, 2, 1, 0, 2], start: [98, 150, 584, 460, 215, 549, 320, 96, 290], bonus: "Repair and extra rounds", gift: 6 },
  { name: "Flooded gates", sky: ["#142e45", "#305971", "#a1eadf"], land: ["#3d6075", "#88baad"], ends: [2, 2, 0, 1, 2, 0, 1, 2, 0], start: [609, 550, 107, 421, 623, 172, 365, 531, 88], bonus: "Convoy reserves", gift: 7 },
  { name: "Gilded spires", sky: ["#302837", "#705d48", "#ffd890"], land: ["#65594d", "#b39c74"], ends: [1, 1, 2, 0, 2, 0, 1, 0, 2], start: [348, 381, 516, 92, 643, 167, 396, 89, 495], bonus: "Longest cloud", gift: 8 },
  { name: "Last bastion", sky: ["#251b38", "#683d64", "#f7a6c3"], land: ["#494268", "#ad7da2"], ends: [0, 2, 1, 0, 2, 1, 2, 0, 1], start: [114, 651, 332, 205, 526, 92, 563, 191, 443], bonus: "Whole-city relief", gift: 9 },
] as const;

export const skylineRoute = (level: number) => districts[(Math.max(1, level) - 1) % districts.length];

export function cityScenery(level: number) {
  const district = skylineRoute(level);
  let skyline: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const tile = document.createElement("canvas");
    tile.width = 720;
    tile.height = 1000;
    const g = tile.getContext("2d");
    if (g) {
      skyline = tile;
      const [eclipse, haze, star] = district.sky, [shadow, rim] = district.land;
      const tint = g.createLinearGradient(0, 0, 0, 830);
      tint.addColorStop(0, eclipse); tint.addColorStop(.65, haze); tint.addColorStop(1, eclipse);
      g.fillStyle = tint;
      g.fillRect(0, 0, 720, 1000);
      for (let i = 0; i < 92; i++) {
        const x = (i * 819 + district.gift * 67) % 720, y = 225 + (i * 173) % 509;
        oval(g, x, y, i % 11 === 0 ? 2.7 : 1.2, i % 10 === 0 ? 2.5 : 1.2, star);
      }
      const moon = 140 + district.gift * 42;
      oval(g, moon, 364, 45 + district.gift * 1.8, 45 + district.gift * 1.8, star + "88");
      if (district.gift % 2) oval(g, moon - 18, 344, 47 + district.gift, 46 + district.gift, haze);
      if (district.gift === 5 || district.gift === 9) ring(g, moon, 364, 82, star + "50");
      for (let x = -29; x < 752; x += 58) {
        const y = 795 - (71 + 55 * Math.sin(x / 95 + district.gift));
        if (district.gift === 0 || district.gift === 3 || district.gift === 7) {
          oval(g, x, y + 17, 71, 45, shadow);
          if (district.gift === 7) {
            slab(g, x - 19, y - 36, 42, 66, eclipse, 4);
            line(g, x + 2, y - 60, x + 2, y + 6, rim, 5);
          } else oval(g, x + 12, y - 4, 44, 28, rim);
        } else if (district.gift === 2 || district.gift === 4 || district.gift === 6) {
          g.beginPath(); g.moveTo(x - 98, 825); g.lineTo(x + 7, y - 73);
          g.lineTo(x + 97, 825); g.fillStyle = shadow; g.fill();
          line(g, x + 7, y - 73, x + 44, y + 6, rim, 4);
        } else {
          slab(g, x - 32, y - 14, 52, 195, shadow, 2);
          slab(g, x - 18, y - 49, 24, 46, shadow, 2);
          line(g, x - 20, y - 43, x + 6, y - 43, rim, 6);
        }
      }
    }
  }
  return (g: G) => {
    if (skyline) g.drawImage(skyline, 0, 0);
    else {
      g.fillStyle = district.sky[0];
      g.fillRect(0, 0, 720, 1000);
    }
  };
}
