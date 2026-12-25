import { scene } from "./paint";
// A painted backdrop and a transparent foreground pass. All gradients, industrial
// details and caustics are baked once per scene, never rebuilt during a frame.
type G = CanvasRenderingContext2D;
const palettes = {
  parejas: ["#052133", "#237c84", "#ffd988"],
  frases: ["#071229", "#274374", "#4afbd9"],
  bandejas: ["#391f30", "#ca6240", "#ffdd87"],
  deletrea: ["#130e25", "#6c3834", "#feb33c"],
  bloques: ["#0c1336", "#32318b", "#4addff"],
  columnas: ["#140f32", "#61205f", "#ff8df6"],
  pildoras: ["#002633", "#08656d", "#66fdf5"],
  gemas: ["#2a152d", "#8d2f45", "#ffbf64"],
  barriles: ["#170e38", "#aa3e49", "#ffc36e"],
  tuberias: ["#041529", "#085260", "#5bffbe"],
  burbujas: ["#031430", "#037eb2", "#5efafa"],
};
type Place = keyof typeof palettes;
/** The painted land of each game (public/hero/bg). */
const LAND: Partial<Record<Place, string>> = { parejas: "g5", bandejas: "g9", deletrea: "g8", bloques: "castle", columnas: "cave", pildoras: "lab", gemas: "mine", barriles: "site", tuberias: "waterworks", burbujas: "deep" };
/** `mood` 0..4 = the light of the two levels it stands for (day, sunset, storm, dusk, night). */
export function setPiece(id: Place, mood = 0) {
  const layer = document.createElement("canvas");
  layer.width = 720;
  layer.height = 1000;
  const g = layer.getContext("2d")!;
  const [night, horizon, accent] = palettes[id];
  let seed = 19371;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const haze = (x: number, y: number, r: number, c: string) => {
    const l = g.createRadialGradient(x, y, 1, x, y, r);
    l.addColorStop(0, c);
    l.addColorStop(1, c.slice(0, 7) + "00");
    g.fillStyle = l;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const bar = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const line = (x: number, y: number, X: number, Y: number, c: string, w = 1) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  };
  const sky = g.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, night);
  sky.addColorStop(0.53, horizon);
  sky.addColorStop(0.75, night);
  sky.addColorStop(1, "#050b21");
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1000);
  haze(440, 490, 363, accent + "95");
  if (id === "burbujas") {
    for (let j = 0; j < 16; j++) {
      const x = random() * 880;
      g.fillStyle = "#9bfff913";
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + random() * 80, 0);
      g.lineTo(x - 200, 850);
      g.fill();
    }
    for (let j = 0; j < 90; j++) {
      const x = random() * 720,
        y = random() * 1000;
      g.strokeStyle = "#80fbff49";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(x, y, random() * 12 + 1, 0, 6.29);
      g.stroke();
    }
    for (let j = 0; j < 3; j++)
      for (let x = 0; x < 740; x += 13) {
        const y = 795 + j * 64 - 105 * Math.sin(x / 83 + j) - random() * 60;
        bar(x, y, 16, 1000 - y, j === 0 ? "#04325e67" : j === 1 ? "#09244799" : "#050e29");
      }
  } else if (id === "deletrea" || id === "tuberias" || id === "bandejas") {
    for (let y = 150; y < 1000; y += 49)
      for (let x = y % 2 ? -53 : 0; x < 720; x += 105) {
        bar(x, y, 103, 47, "#0b082858");
        bar(x, y, 102, 2, "#fedfc022");
        bar(x, y + 44, 102, 3, "#07091755");
      }
    for (const x of [40, 604]) {
      const pipe = g.createLinearGradient(x, 0, x + 76, 0);
      pipe.addColorStop(0, night);
      pipe.addColorStop(0.21, horizon);
      pipe.addColorStop(0.29, accent + "b0");
      pipe.addColorStop(0.6, horizon);
      pipe.addColorStop(1, night);
      g.fillStyle = pipe;
      g.fillRect(x, 0, 76, 1000);
      for (let y = 160; y < 1000; y += 210) {
        bar(x - 12, y, 100, 30, night);
        bar(x - 12, y, 100, 5, accent + "98");
        for (let i = 0; i < 4; i++) {
          bar(x + i * 21, y + 12, 8, 8, horizon);
          bar(x + i * 21, y + 12, 8, 2, accent);
        }
      }
      haze(x + 36, 344, 112, accent + "ba");
      bar(x + 27, 318, 12, 51, accent);
      bar(x + 30, 318, 5, 51, "#fff9eb");
    }
    if (id === "bandejas")
      for (let y = 308; y < 600; y += 74) {
        for (let i = 0; i < 32; i++) {
          const x = i * 24;
          g.fillStyle = i % 3 ? "#ae4839" : "#ffc55e";
          g.beginPath();
          g.arc(x, y - 11, 13, 0, 6.29);
          g.fill();
          bar(x - 1, y - 25, 10, 5, "#5a8734");
        }
        bar(0, y, 720, 18, "#492634");
      }
  } else if (id === "parejas") {
    for (let r = 460; r >= 40; r -= 32) {
      g.strokeStyle = accent + "25";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(360, 580, r, 0, 6.29);
      g.stroke();
    }
    for (let i = 0; i < 80; i++) {
      const a = (i * Math.PI) / 40;
      line(
        360 + 365 * Math.sin(a),
        580 + 365 * Math.cos(a),
        360 + 385 * Math.sin(a),
        580 + 385 * Math.cos(a),
        accent + "55",
        4,
      );
    }
  } else {
    const base = id === "frases" ? 500 : 676;
    for (let i = 0; i < 135; i++) bar(random() * 720, random() * base, 2, 2, "#defaff9a");
    for (let k = 0; k < 3; k++) {
      for (let x = -10; x < 730;) {
        const w = 32 + Math.floor(random() * 55),
          h = Math.floor((0.2 + random()) * (249 - 70 * k)),
          y = base - h;
        bar(x, y, w, h, night + (k === 0 ? "57" : k === 1 ? "ad" : "ed"));
        bar(x, y, w, 2, accent + "50");
        bar(x + 10, y - 13, 6, 13, night + "a0");
        for (let j = x + 6; j < x + w - 5; j += 11)
          for (let z = y + 12; z < base; z += 17) if (random() > 0.6) bar(j, z, 4, 8, accent + "70");
        x += w + 4;
      }
    }
    for (let x = -800; x < 1600; x += 72) line(360, base - 20, x, 1000, accent + "3c", 1.2);
    for (let y = 2; y < 500; y *= 1.36) line(0, base + y, 720, base + y, accent + "4a", 1.5);
  }
  const vignette = g.createRadialGradient(360, 490, 190, 360, 490, 570);
  vignette.addColorStop(0, "#02031900");
  vignette.addColorStop(1, "#020319a8");
  g.fillStyle = vignette;
  g.fillRect(0, 0, 720, 1000);
  return (out: G, t: number) => {
    if (LAND[id] && scene(out, LAND[id]!, mood)) return;
    out.drawImage(layer, 0, 0);
    out.fillStyle = accent + "72";
    for (let i = 0; i < 27; i++) {
      const z = 1 + (i % 4);
      out.fillRect((i * 223 + 13 * Math.sin(t + i)) % 720, 1000 - ((i * 173 + t * z * 5) % 1000), z, z);
    }
  };
}
