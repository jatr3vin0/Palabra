import type { pilot } from "./actionWords";

type G = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = "#213253",
  sky = "#35cbe9",
  red = "#fc5254",
  gold = "#ffbf28",
  leaf = "#28c790",
  white = "#fffef5",
  skin = "#ffc383";
export function ease(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
const shapes = new Map<string, Path2D>();
function path(g: G, d: string, c: Paint = "", w = 2.8, s = ink) {
  let p = shapes.get(d);
  if (!p) {
    p = new Path2D(d);
    shapes.set(d, p);
  }
  if (c) {
    g.fillStyle = c;
    g.fill(p);
  }
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = s;
    g.stroke(p);
  }
}
function line(g: G, x: number, y: number, X: number, Y: number, c = ink, w = 3) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function dot(g: G, x: number, y: number, r: number, c: Paint, h = r, w = 0, s = ink) {
  g.beginPath();
  g.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
  if (c) {
    g.fillStyle = c;
    g.fill();
  }
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = s;
    g.stroke();
  }
}
function at(g: G, x: number, y: number, r: number, k = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(k, k);
}
function shade(g: G, a: string, b: string, y = 10, h = 85) {
  const p = g.createLinearGradient(0, y, 0, h);
  p.addColorStop(0, a);
  p.addColorStop(1, b);
  return p;
}
function glint(g: G, x: number, y: number, k: number) {
  at(g, x, y, 0, k);
  path(g, "M0 -11 L3 -3 11 0 3 3 0 11 -3 3 -11 0 -3 -3 Z", "#ffe357", 1.8, "#e47808");
  g.restore();
}
export function ball(g: G, x: number, y: number, r: number) {
  dot(g, x, y, r, shade(g, "#ff8c6e", "#db214a", y - r, y + r), r, 2.7);
  dot(g, x - r * 0.32, y - r * 0.4, r * 0.27, white, r * 0.18);
}
export function arrow(g: G, x: number, y: number, r: number, k: number) {
  at(g, x + Math.cos(r) * 5 * Math.sin(performance.now() * 0.006), y, r, k);
  path(g, "M-29 -9 H3 V-22 L30 0 3 22 V9 H-29Z", shade(g, "#7de9ff", "#0395df", -15, 20), 3.5);
  line(g, -24, -4, 5, -4, white, 2);
  g.restore();
}
function point(g: G, x: number, y: number, angle: number) {
  at(g, x, y, angle, 0.94);
  path(
    g,
    "M-7 61 L-21 35 Q-22 26 -15 29 L-6 38 V6 C-6 -2 6 -2 6 6 V23 Q13 20 16 27 Q24 24 26 31 Q35 29 35 39 L30 63Z",
    shade(g, "#ffdda4", "#f59757", 2, 62),
  );
  path(g, "M6 23 V32 M16 27 V34 M26 31 V37", "", 2, "#b5623c");
  path(g, "M-9 58 H32 V71 H-9Z", sky);
  dot(g, 24, 64, 2.5, white);
  g.restore();
}
// Downward-facing hand. The gap between the thumb and fingers closes on
// the ball before it rises, and opens before the loose ball falls.
function grasp(g: G, y: number, close: number) {
  at(g, 50, y, 0);
  path(g, "M-13 -41 H13 V-24 Q24 -19 22 -6 L13 3 -15 1 -21 -10 -13 -25Z", skin);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(15, -12);
    g.rotate(0.83 * close - 0.23);
    path(g, "M-5 0 Q8 5 0 21 Q-2 28 6 27 Q20 10 6 -5", skin);
    g.restore();
  }
  path(g, "M-17 -41 H17 V-27 H-17Z", sky);
  g.restore();
}
function bloom(g: G, x: number, y: number, k: number) {
  at(g, x, y, 0, k);
  path(g, "M0 30 V0 M0 26 Q-16 27 -18 14 Q-4 13 0 26 M0 22 Q16 22 18 9 Q4 10 0 22", leaf, 2.4);
  for (let i = 0; i < 5; i++) dot(g, Math.cos(1.26 * i) * 9, Math.sin(1.26 * i) * 9, 7, red, 7, 1.6);
  dot(g, 0, 0, 6, gold, 6, 2);
  g.restore();
}
type Scene = Exclude<(typeof pilot)[number], "esquiva">;
export function scene(g: G, word: Scene, t: number) {
  const u = (t % 2.4) / 2.4,
    k = ease(u, 0.2, 0.73),
    wave = Math.sin(u * Math.PI * 2);
  dot(g, 50, 89, 37, "#172f561d", 5);
  switch (word) {
    case "toca": {
      const v = (u * 2) % 1,
        hit = ease(v, 0.12, 0.37) - ease(v, 0.6, 0.92);
      const travel = ease(u, 0.4, 0.56) - ease(u, 0.9, 1);
      const x = 27 + 46 * travel;
      ball(g, 27, 26, 14);
      at(g, 73, 26, 0, 1);
      path(g, "M0 -16 L5 -6 16 -4 8 4 10 15 0 10 -10 15 -8 4 -16 -4 -5 -6Z", gold);
      g.restore();
      if (hit > 0.9) dot(g, x, 26, 17 + 7 * (v - 0.32) * 3, "", 17 + 7 * (v - 0.32) * 3, 3, "#00afbd");
      point(g, x, 44 - 16 * hit, travel * 0.63 - 0.39);
      break;
    }
    case "escucha": {
      path(
        g,
        "M42 65 C50 50 38 38 46 24 C60 0 95 13 90 41 C88 55 73 60 71 74 C67 96 37 92 42 65Z",
        shade(g, "#ffdb9e", "#f9985d"),
      );
      path(g, "M55 40 C53 15 88 20 79 40 Q75 49 67 51 M55 40 Q74 47 59 59 Q51 62 56 70", "", 5, "#ac4c35");
      for (let i = 0; i < 3; i++) {
        at(g, 8 + i * 10, 48, 0, 0.56 + i * 0.2);
        path(g, "M0 -22 Q16 0 0 22", "", 5, i === Math.floor(9 * u) % 3 ? "#0052ac" : "#79dbf0");
        g.restore();
      }
      break;
    }
    case "mira": {
      const x = 50 + 32 * wave;
      glint(g, x, 17, 1.2);
      path(g, "M6 57 Q46 4 94 57 Q48 107 6 57Z", white, 4);
      dot(g, 50 + 18 * wave, 53, 16, sky, 16, 3);
      dot(g, 50 + 18 * wave, 53, 10, ink);
      dot(g, 46 + 18 * wave, 48, 4.5, white);
      path(g, "M16 42 L11 35 M28 34 L25 26 M83 42 L88 35", "", 3.4);
      break;
    }
    case "abre":
    case "cierra": {
      const open = word === "abre" ? k : 1 - k;
      path(g, "M18 88 V9 H82 V88Z", shade(g, "#33bcff", "#e5ffff"), 4);
      dot(g, 60, 34, 10, gold);
      path(g, "M19 66 Q39 39 60 63 L81 53 V87 H19Z", leaf, 0);
      g.save();
      g.transform(1 - 0.88 * open, 0.142 * open, 0, 1 - 0.075 * open, 18, 10);
      path(g, "M0 0 H64 V77 H0Z", shade(g, "#ffba43", "#ee6233", 0, 78), 3.5);
      path(g, "M10 9 H54 V32 H10Z M10 46 H54 V68 H10Z", "", 3, "#c55123");
      dot(g, 54, 39, 5, "#fff27a", 5, 2);
      g.restore();
      if (word === "cierra" && k > 0.95) glint(g, 74, 49, 0.9);
      if (word === "abre") {
        at(g, 66 - 24 * open, 65, 0, 1);
        path(g, "M11 -4 H0 V-10 L-12 0 0 10 V4 H11Z", white, 2);
        g.restore();
      }
      break;
    }
    case "rompe": {
      const b = ease(u, 0.37, 0.68),
        y = 13 + 28 * ease(u, 0.08, 0.39) + b * 24;
      for (const s of [-1, 1]) {
        at(g, 50 + s * 21 * b, y, s * 0.87 * b, 0.88);
        g.scale(s, 1);
        path(g, "M0 0 H18 L14 12 Q43 29 17 53 H0", shade(g, "#7bf1ee", "#1684cd", 0, 55));
        path(g, "M0 15 H16 M0 34 H25", "", 5, gold);
        if (u > 0.37) path(g, "M0 0 L5 16 -4 22 6 35 -3 45 0 53", "", 3);
        g.restore();
      }
      if (u > 0.37 && u < 0.66) glint(g, 50, 65, 2 * (1 - b));
      if (b > 0.6) path(g, "M45 87 L49 77 56 87 Z M67 86 L70 80 75 87Z", sky, 2);
      break;
    }
    case "une": {
      at(g, 50, 50, 0, 0.95);
      g.save();
      g.translate(-14 * (1 - k), 0);
      path(g, "M-34 -25 H0 V-10 C23 -16 23 16 0 10 V25 H-34Z", shade(g, "#6eeefe", "#1881e3", -25, 25));
      g.restore();
      g.translate(14 * (1 - k), 0);
      path(g, "M34 -25 H0 V-10 C23 -16 23 16 0 10 V25 H34Z", shade(g, "#ffda58", "#ff7c23", -25, 25));
      if (k > 0.95) glint(g, 0, -26, 1.25);
      g.restore();
      break;
    }
    case "atrapa": {
      const c = ease(u, 0.45, 0.63);
      at(g, 51, 65 + 5 * c, 0, 1);
      path(
        g,
        "M-16 22 Q-35 8 -37 -12 Q-38 -30 -27 -24 L-16 -12 L-20 -33 Q-18 -43 -10 -35 L-6 -25 Q-5 -47 5 -39 L8 -22 Q15 -44 21 -30 L20 -15 Q35 -33 35 -14 Q36 8 16 22Z",
        shade(g, "#f6b144", "#a54824", -35, 24),
      );
      dot(g, 1, -4, 19, "#853b23", 17, 2);
      ball(g, 0, -62 + 55 * ease(u, 0.04, 0.48), 14);
      at(g, -23, 0, -0.7 * c, 1);
      path(g, "M-3 9 Q-21 -24 -5 -20 L13 5", skin);
      g.restore();
      path(g, "M-18 13 H19 V25 H-18Z", sky);
      g.restore();
      break;
    }
    case "suelta":
    case "recoge": {
      const drop = word === "suelta",
        close = drop ? 1 - ease(u, 0.23, 0.34) : ease(u, 0.32, 0.44);
      const lift = drop ? 1 : 1 - ease(u, 0.05, 0.31) + ease(u, 0.46, 0.81);
      const by = drop
        ? 35 + 41 * ease(u, 0.34, 0.68) - 7 * Math.max(0, Math.sin((u - 0.68) * 21)) * (u > 0.68 ? 1 : 0)
        : 76 - 37 * ease(u, 0.46, 0.81);
      grasp(g, 76 - lift * (drop ? 41 : 37), close);
      ball(g, 50, by, 12);
      at(g, 86, 57, drop ? Math.PI / 2 : -Math.PI / 2, 0.39);
      path(g, "M-29 -9 H3 V-22 L30 0 3 22 V9 H-29Z", drop ? red : leaf, 4);
      g.restore();
      break;
    }
    case "pisa": {
      const step = ease(u, 0.18, 0.54) - ease(u, 0.72, 0.96);
      dot(g, 58, 83, 21 + step * 11, leaf, 11 - 8 * step, 2);
      at(g, 8, 8 + 25 * step, 0, 0.97);
      path(g, "M6 -10 H39 L40 22 Q48 30 68 30 Q83 31 83 47 H5Z", shade(g, "#ffc441", "#f28019", 0, 42));
      path(g, "M4 41 H85 V49 H4Z", ink);
      path(g, "M7 5 H37 M30 17 L41 15 M32 24 L43 22", "", 4, white);
      g.restore();
      if (step > 0.94) path(g, "M10 80 L3 76 M88 80 L96 73", "", 3, red);
      break;
    }
    case "golpea": {
      const hit = ease(u, 0.24, 0.43),
        y = 57 + 14 * ease(u, 0.42, 0.47);
      path(g, "M9 78 H91 V91 H9Z", "#bc6a30");
      line(g, 31, y, 31, 77, ink, 6);
      line(g, 22, y, 40, y, ink, 6);
      at(g, 87, y - 16, (1 - hit) * 0.36, 1);
      path(g, "M0 -5 H-55 V5 H0 Q6 0 0 -5Z", gold);
      path(g, "M-69 -19 H-44 V14 H-69Z", shade(g, "#bbdbea", "#50729a", -18, 14));
      g.restore();
      if (hit > 0.98 && u < 0.58) glint(g, 31, y - 3, 1.4);
      break;
    }
    case "apunta": {
      for (let i = 0; i < 4; i++) dot(g, 62, 42, 30 - 8 * i, i % 2 ? white : red, 30 - 8 * i, i ? 0 : 2);
      at(g, 23 + 39 * k, 75 - 33 * k, 0, 1);
      dot(g, 0, 0, 17, "", 17, 4);
      path(g, "M0 -23 V-7 M0 23 V7 M-23 0 H-7 M23 0 H7", "", 4);
      dot(g, 0, 0, 3, ink);
      g.restore();
      break;
    }
    case "dispara": {
      const v = ease(u, 0.31, 0.69);
      at(g, 28 - 6 * Math.sin(v * Math.PI), 65, 0, 1);
      g.save();
      g.rotate(-0.57);
      path(g, "M-8 -13 H36 V13 H-8 Q-26 0 -8 -13Z", shade(g, "#72dfee", "#365aa9", -12, 13));
      path(g, "M28 -16 H37 V16 H28Z", gold);
      if (v > 0 && v < 1) {
        glint(g, 42, 0, 1.35 * (1 - v));
        line(g, 43, 0, 46 + 38 * v, 0, red, 5);
        dot(g, 46 + 38 * v, 0, 7, gold, 7, 2);
      }
      g.restore();
      dot(g, 0, 7, 16, ink);
      dot(g, 0, 7, 10, gold);
      dot(g, 0, 7, 4, ink);
      g.restore();
      break;
    }
    case "vuela": {
      for (const i of [0, 1]) {
        at(g, 121 - 150 * ((u + i * 0.5) % 1), i ? 74 : 32, 0, 0.7);
        path(g, "M-26 9 Q-34 -6 -15 -6 C-9 -30 21 -24 21 -5 Q37 -4 30 9Z", white, 2, "#71bbdf");
        g.restore();
      }
      at(g, 49 + wave * 9, 52 - 8 * wave, -0.14, 1);
      path(g, "M-36 2 L-42 -12 -21 -3 Q5 -5 13 -13 Q28 -24 32 -9 L42 -6 32 -2 Q23 22 -15 11Z", sky);
      dot(g, 23, -9, 2.7, ink);
      g.rotate(0.95 * Math.sin(t * 10));
      path(g, "M5 2 Q-5 -20 -35 -21 Q-24 11 5 2Z", "#4280e9");
      g.restore();
      break;
    }
    case "barre": {
      const a = 55 + 15 * wave;
      for (let i = 0; i < 7; i++)
        dot(g, Math.max(a + 10, 39 + i * 7), 79 + Math.sin(i * 3) * 5, 2.4 + (i % 2), "#9c5935");
      at(g, a, 69, -0.18 + 0.28 * wave, 1);
      line(g, 0, -60, 0, 0, ink, 9);
      line(g, 0, -60, 0, 0, "#cf8041", 4);
      path(g, "M-11 -12 H11 L21 17 H-21Z", gold);
      path(g, "M-12 -12 H12 V-5 H-12Z", red, 2);
      path(g, "M-7 6 L-10 16 M0 5 V16 M7 6 L10 16", "", 2, "#b76412");
      g.restore();
      break;
    }
    case "riega": {
      const tip = ease(u, 0.04, 0.26) - ease(u, 0.76, 0.95);
      bloom(g, 26, 66 - 10 * k, 0.68 + 0.36 * k);
      at(g, 70, 29, 0.12 - 0.65 * tip, 0.89);
      dot(g, 19, -2, 12, "", 12, 6, "#1573a3");
      path(g, "M-18 -13 H15 V17 H-18 L-43 -17 -39 -22 -18 -3Z", shade(g, "#6cedfa", "#118acc", -15, 20));
      path(g, "M-50 -13 L-35 -27 -31 -21 -44 -8Z", gold);
      g.restore();
      if (tip > 0.5)
        for (let i = 0; i < 5; i++) {
          const v = (t * 2.2 + i * 0.2) % 1;
          dot(g, 29 + Math.sin(i * 9) * 7 * v, 34 + 26 * v, 2.1, "#078fe2", 3.5);
        }
      break;
    }
    case "enciende":
    case "apaga": {
      const light = word === "enciende",
        fire = light ? ease(u, 0.41, 0.51) : 1 - ease(u, 0.38, 0.53);
      path(g, "M24 44 H55 V86 H24Z", shade(g, "#ffac8b", "#ef3b54", 42, 87));
      path(g, "M24 44 Q28 37 55 44 V59 Q50 65 48 54 Q43 49 39 57 V63 Q34 70 31 61 V55 Q24 55 24 51Z", "#ffd2ae", 2);
      line(g, 39, 45, 39, 35);
      at(g, 39, 38, 0, fire + 0.001);
      path(g, "M0 0 Q-19 -6 2 -32 Q24 -4 0 0Z", "#ff7d18", 2.3, "#c53d0e");
      dot(g, 0, -9, 5, "#fff381", 7);
      g.restore();
      if (light) {
        const x = 83 - 41 * (ease(u, 0.08, 0.43) - ease(u, 0.57, 0.94));
        line(g, x, 34, x + 24, 65, ink, 7);
        line(g, x, 34, x + 24, 65, gold, 3);
        dot(g, x, 34, 5, red, 5, 2);
        glint(g, x, 28, 0.74 + 0.1 * wave);
      } else {
        at(g, 87 - 34 * ease(u, 0.16, 0.52), 23, 0, 1);
        path(g, "M32 0 H0 Q-9 0 -6 -7 Q-2 -12 3 -8 M22 8 H-5 Q-13 11 -6 16", "", 4, "#159ae5");
        g.restore();
        if (fire < 0.1) {
          at(g, 39, 35, 0, ease(u, 0.48, 0.76));
          path(g, "M0 0 C-18 -11 19 -16 -2 -29", "", 4, "#728499");
          g.restore();
        }
      }
      break;
    }
  }
}

// The preview has no player. Keep the dodge legible there without fetching
// any pose sheets. In the game the same trajectory uses the dressed player.
export function standIn(g: G) {
  at(g, 0, -19, 0, 2.65);
  line(g, -6, -9, -10, 5, ink, 8);
  line(g, 6, -9, 10, 5, ink, 8);
  line(g, -9, -26, -21, -16, ink, 8);
  line(g, 9, -26, 21, -16, ink, 8);
  path(g, "M-10 -32 H10 L14 -5 H-14Z", sky);
  dot(g, 0, -41, 14, skin, 14, 2.5);
  dot(g, -5, -40, 2.2, ink);
  dot(g, 5, -40, 2.2, ink);
  path(g, "M-15 -44 Q-17 -61 1 -58 Q15 -58 15 -47 L1 -52 Q-4 -45 -15 -44Z", "#904029", 2);
  g.restore();
}
