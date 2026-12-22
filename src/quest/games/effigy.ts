import { line, oval, ring, tau, type G } from "./field";
import { drawRam } from "./ramAssault";
import { drawColossus } from "./colossusAssault";
import { drawAccuser } from "./accuserAssault";
import { drawComet } from "./cometAssault";
import { drawFalseLight } from "./falseLightAssault";
import { drawIdol } from "./idolAssault";
import { drawPlague } from "./plagueAssault";
import { drawDemas } from "./demasAssault";
import { drawLeviathan } from "./leviathanAssault";
import { drawDrain } from "./drainAssault";
import { drawTyrant } from "./tyrantAssault";
import { drawRaptor } from "./raptorAssault";
import { drawScribe } from "./scribeAssault";
import { drawMessenger } from "./messengerAssault";
import type { journey } from "./pilgrimage";
type Visit = ReturnType<typeof journey>;
const { sin, cos } = Math;
const masks = [
  [0, -56, 89, -107, 72, -13, 102, 3, 34, 68, 0, 87],
  [0, -78, 55, -39, 158, -92, 124, -16, 52, 35, 0, 102],
  [0, -53, 75, -42, 129, -101, 117, -17, 66, 8, 56, 85, 0, 78],
  [
    0, -97, 39, -69, 88, -85, 86, -40, 115, -15, 88, 11, 104, 63, 40, 53, 0,
    102,
  ],
  [0, -62, 35, -30, 114, -95, 155, -26, 53, 25, 0, 97],
  [0, -95, 29, -45, 69, -104, 60, -36, 110, -53, 62, 24, 29, 61, 0, 104],
  [0, -51, 87, -69, 133, 5, 121, 43, 44, 66, 0, 53],
  [0, -39, 110, -91, 80, 3, 129, -14, 79, 63, 0, 78],
  [0, -113, 78, -43, 63, 12, 121, 91, 32, 61, 0, 90],
  [0, -87, 113, -48, 58, 26, 38, 97, 0, 64],
  [0, -94, 69, -67, 98, 0, 69, 67, 0, 94],
  [0, -56, 46, -56, 46, -90, 107, -90, 107, 57, 0, 90],
  [0, -110, 73, -36, 91, 33, 0, 67],
  [0, -94, 63, -63, 103, 90, 48, 50, 0, 103],
  [0, -78, 69, -92, 111, -13, 48, 51, 26, 97, 0, 48],
];
// The fault changes the silhouette as well as the moving limbs. Each crest
// joins the forehead of a different animal or machine below it.
const crests = [
  [0, -27, 12, -44, 24, -15, 40, -33, 48, -4], // orgullo: crown
  [0, -4, 18, -8, 40, 1, 59, 13], // pereza: heavy brow
  [0, 2, 13, -28, 25, -8, 37, -21, 55, 11], // duda: split crest
  [0, 7, 9, -16, 29, -28, 33, -10, 53, 14], // temor: recoiling horns
  [0, -31, 12, -13, 31, -37, 35, -7, 58, -16], // ira: ragged spikes
  [0, -37, 20, -35, 42, -15, 43, 2], // vanidad: mirror arch
  [0, 4, 23, -8, 30, -30, 49, -19, 61, 1], // engaño: hooked hood
  [0, -17, 11, -25, 24, -25, 37, -12, 37, 7], // avaricia: coin crest
  [0, -7, 23, -18, 43, -17, 56, 4, 66, 16], // oscuridad: cowl
  [0, -14, 17, -32, 28, -16, 39, -27, 51, -11, 61, 11], // envidia: quills
];
// Width at the shoulders and jaw, height, motion tempo, lift and roll.
const dispositions = [
  [1.03, 0.85, 1.02, 2.7, 5, 0.025],
  [1.12, 1.09, 0.75, 1.65, 9, 0.045],
  [0.87, 1.02, 0.94, 4.25, 4, 0.105],
  [0.74, 1.08, 0.88, 3.1, 13, 0.06],
  [1.06, 0.93, 0.98, 6.8, 6, 0.095],
  [0.94, 0.77, 1.08, 2.45, 9, 0.08],
  [1.08, 0.76, 0.91, 4.6, 8, 0.125],
  [1, 1.15, 0.87, 3.9, 4, 0.04],
  [1.07, 0.99, 1, 2.1, 14, 0.055],
  [0.85, 1.1, 1.04, 5.35, 7, 0.075],
];
const bodies = masks.map((mask) =>
  crests.map((crest, organ) => {
    const [shoulder, jaw, height] = dispositions[organ];
    const brow = mask[1] * height;
    const body: number[] = [];
    for (let i = 0; i < crest.length; i += 2)
      body.push(crest[i], Math.max(-139, brow + crest[i + 1]));
    for (let i = 2; i < mask.length; i += 2) {
      const y = mask[i + 1];
      const width =
        shoulder + (jaw - shoulder) * Math.max(0, Math.min(1, (y + 27) / 86));
      body.push(mask[i] * width, y * height);
    }
    return body;
  }),
);
export function outline(v: Visit) {
  return v.slot >= 150 ? v.profile : bodies[v.family][v.organ];
}
export function effigy(v: Visit, sky: string, light: string, night: string) {
  if (v.id === "invasores" && v.slot >= 150) return drawRam;
  if (v.id === "honda" && v.slot >= 150) return drawColossus;
  if (v.id === "escuadron" && v.slot >= 150) return drawAccuser;
  if (v.id === "meteoros" && v.slot >= 150) return drawComet;
  if (v.id === "neon" && v.slot >= 150) return drawFalseLight;
  if (v.id === "columnas" && v.slot >= 150) return drawIdol;
  if (v.id === "pildoras" && v.slot >= 150) return drawPlague;
  if (v.id === "gemas" && v.slot >= 150) return drawDemas;
  if (v.id === "burbujas" && v.slot >= 150) return drawLeviathan;
  if (v.id === "tuberias" && v.slot >= 150) return drawDrain;
  if (v.id === "comando" && v.slot >= 150) return drawTyrant;
  if (v.id === "defensor" && v.slot >= 150) return drawRaptor;
  if (v.id === "deletrea" && v.slot >= 150) return drawScribe;
  if (v.id === "frases" && v.slot >= 150) return drawMessenger;
  const final = v.slot >= 150,
    shape = outline(v),
    n = final ? v.slot - 150 : v.organ;
  const glyph = final ? n % 11 : v.family;
  const [, , , tempo, lift, roll] = dispositions[v.organ];
  // Cache bevels and enamel facets. Moving members stay separate from the mask.
  let shell: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    shell = document.createElement("canvas");
    shell.width = 760;
    shell.height = 600;
    const g = shell.getContext("2d")!;
    g.scale(2, 2);
    g.translate(190, 150);
    const metal = g.createLinearGradient(0, -107, 10, 97);
    metal.addColorStop(0, "#ffffe1");
    metal.addColorStop(0.19, light);
    metal.addColorStop(0.49, sky);
    metal.addColorStop(1, night);
    g.lineJoin = "round";
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      g.scale(side, 1);
      g.beginPath();
      for (let j = 0; j < shape.length; j += 2)
        g.lineTo(shape[j], shape[j + 1]);
      g.closePath();
      g.strokeStyle = "#070b23";
      g.lineWidth = 13;
      g.stroke();
      g.fillStyle = metal;
      g.fill();
      g.strokeStyle = light;
      g.lineWidth = 3;
      g.stroke();
      for (let i = 0; i < shape.length - 2; i += 2) {
        g.beginPath();
        g.moveTo(0, 22);
        g.lineTo(shape[i], shape[i + 1]);
        g.lineTo(shape[i + 2], shape[i + 3]);
        g.closePath();
        g.fillStyle =
          (i % 4 === 0) === (side === 1) ? "#ffffff36" : "#010a344b";
        g.fill();
        oval(g, shape[i] * 0.86, shape[i + 1] * 0.86, 3, 3, "#fff4b9");
      }
      g.restore();
    }
  }
  return function draw(
    g: G,
    t: number,
    phase: number,
    hit: number,
    wind: number,
  ) {
    const f = sin(3 * t + n),
      p = sin(t * 6),
      span = final ? phase * 18 : 0;
    const mode = final ? (n * 7 + Math.floor(n / 11) + phase * 3) % 10 : n;
    g.save();
    const stride = sin(t * tempo + n);
    if (!final) g.translate(0, lift * stride);
    g.rotate(final ? 0.065 * f : roll * stride);
    g.scale(1 + hit * 0.13, 1 - hit * 0.17);
    if (final) {
      g.save();
      g.rotate(t * 0.36);
      for (let i = 0; i < 12 + phase * 4; i++) {
        g.rotate(tau / (12 + phase * 4));
        line(g, 0, 91, 0, 114 + span + (i % 3) * 9, light + "8a", 4);
        oval(g, 0, 118 + span, 4, 4, light);
      }
      ring(g, 0, 0, 110 + span, light + "89");
      g.restore();
    }
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      g.scale(side, 1);
      const count = mode === 0 ? 5 : mode === 2 ? 4 : mode === 7 ? 6 : 3;
      for (let j = 0; j < count; j++) {
        const a = j / (count - 1),
          q = sin(t * 4 + j),
          r = 111 + span + wind * 24;
        let x = r + 24 * q,
          y = 120 * a - 60;
        switch (mode) {
          case 0:
            x = r + 55 * a;
            y = -100 + 146 * a + f * 29;
            break;
          case 1:
            x = 104 + 39 * sin(t + j);
            y = 48 + 47 * cos(t + j);
            break;
          case 2:
            x = 81 + 33 * j;
            y = 50 + 42 * q;
            break;
          case 3:
            x = r + 32 * cos(t + a * 3);
            y = -52 + 65 * sin(t + a * 3);
            break;
          case 4:
            x = r + 57 * q;
            y = 124 * a - 100;
            break;
          case 5:
            x = r + 37 * cos(t + a);
            y = -104 + 184 * a + f * 11;
            break;
          case 6:
            x = 65 + a * 84;
            y = -87 + f * 25 + j * 12;
            break;
          case 7:
            x = r + 53 * sin(t + j);
            y = 72 * cos(t + j);
            break;
          case 8:
            x = 93 + j * 26;
            y = 68 + 30 * q;
            break;
          case 9:
            x = 122 + 40 * cos(t * 3 + j);
            y = -33 + 56 * q;
            break;
        }
        const elbow = x * 0.73,
          ey = y * 0.56 + (mode % 2 ? 35 : -27);
        if (mode === 0 || mode === 3 || mode === 6) {
          g.fillStyle = j % 2 ? sky : light;
          g.beginPath();
          g.moveTo(31, -30);
          g.quadraticCurveTo(elbow, ey - 44, x + 24, y);
          g.lineTo(elbow, ey + 28);
          g.lineTo(30, 30);
          g.fill();
          line(g, 40, 1, x + 18, y, night, 3);
          continue;
        }
        if (mode === 7 || mode === 1) {
          ring(g, x, y, 17 + wind * 4, light);
          oval(g, x, y, 12, 12, sky);
          oval(g, x - 3, y - 5, 5, 5, "#fff3af");
          continue;
        }
        if (mode === 4 || mode === 8) {
          g.strokeStyle = sky;
          g.lineWidth = 13;
          g.beginPath();
          g.moveTo(26, 4);
          g.bezierCurveTo(90, ey - 70, elbow, ey + 61, x, y);
          g.stroke();
          oval(g, x, y, 12, 18, light);
          continue;
        }
        line(g, 39, 8, elbow, ey, night, 19);
        line(g, elbow, ey, x, y, night, 15);
        line(g, elbow, ey, x, y, light, 5);
        oval(g, x, y, mode === 0 ? 25 : 12, mode === 5 ? 37 : 10, sky);
        ring(g, x, y, 9 + wind * 5, light);
        oval(g, x, y, 4 + wind * 3, 4, "white");
      }
      g.restore();
    }
    if (shell) g.drawImage(shell, -190, -150, 380, 300);
    g.save();
    g.scale(0.78 + 0.04 * p, 0.8);
    // Distinct masks, jaws, antennae, locking gates and pendulums.
    if (glyph === 10 || glyph === 8) {
      ring(g, 0, 0, 57, light);
      line(g, 0, 0, 53 * cos(t * 3), 53 * sin(t * 3), night, 9);
    }
    if (glyph === 11 || glyph === 3)
      for (let j = -2; j <= 2; j++)
        line(g, 15 * j, 5, 15 * j, 60 + 8 * f, night, 9);
    for (let i = -1; i <= 1; i += 2) {
      if (glyph === 2 || glyph === 7 || glyph === 0) {
        line(g, i * 40, 42, i * 77, 20 + 19 * f, "#fff4d5", 12);
        line(g, i * 77, 20 + 19 * f, i * 80, -7 + 19 * f, "white", 6);
      }
      if (glyph === 4 || glyph === 9 || glyph === 6) {
        line(g, i * 22, -42, i * (53 + qwave(t)), -117, night, 7);
        oval(g, i * (53 + qwave(t)), -117, 8, 8, light);
      }
      if (glyph === 12 || glyph === 13)
        for (let j = 0; j < 3; j++)
          line(
            g,
            i * j * 24,
            29,
            i * (j * 30 + 16 * sin(t * 4 + j)),
            111 - j * 8,
            sky,
            16,
          );
      if (glyph === 14 || glyph === 5)
        line(g, 30 * i, 24, 20 * i, 67 + 12 * f, "white", 8);
      if (glyph === 1) line(g, 26 * i, 0, 0, 70 + 9 * p, "#ffba4b", 19);
    }
    const eyes = glyph === 8 || glyph === 10 || glyph === 12 ? 1 : 2;
    for (let j = 0; j < eyes; j++) {
      const x = eyes === 1 ? 0 : j ? 31 : -31;
      oval(g, x, -9, eyes === 1 ? 41 : 29, 25, night);
      oval(
        g,
        x,
        -10,
        eyes === 1 ? 26 : 18,
        13 + 5 * p,
        hit ? "white" : "#ffcb70",
      );
      oval(g, x + f * 6, -9, 6, 11, night);
    }
    g.restore();
    g.restore();
  };
}
function qwave(t: number) {
  return 17 * sin(t * 3);
}
