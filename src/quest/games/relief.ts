import { artPic } from "../art";
import { isLight } from "../speed";

type G = CanvasRenderingContext2D;
type Mount = readonly [number, number];
const sockets: Record<string, Mount> = {
  ladrillos: [0, 8],
  serpiente: [2, 18],
  empuja: [3, 8],
  bandejas: [0, 12],
  escalada: [5, 8],
  invasores: [2, 6],
  comecocos: [3, 16],
  vuelo: [5, 16],
  burbujas: [5, 24],
  barriles: [0, 8],
  tuberias: [2, 10],
  rayo: [4, 6],
  campanas: [3, 16],
  modulo: [1, 8],
  ciempies: [2, 14],
  justa: [3, 20],
  piramide: [2, 6],
  excava: [3, 8],
  hamburguesa: [6, 14],
  pompas: [5, 24],
  arcoiris: [4, 10],
  nieve: [5, 12],
  misiles: [1, 8],
  bombas: [0, 8],
};
// Short counters and taps can turn over sooner than climbs and long banks.
const intervals: Record<string, number> = {
  bandejas: 10,
  campanas: 10,
  invasores: 12,
  rayo: 12,
  modulo: 12,
  tuberias: 12,
  ciempies: 12,
  burbujas: 12,
  misiles: 12,
  ladrillos: 15,
  pompas: 15,
  justa: 15,
  bombas: 15,
  vuelo: 15,
};
export const boardBreak = (id: string) => intervals[id] ?? 18;
export const boards = new Set(Object.keys(sockets));
export const mounting = (id: string) => (boards.has(id) ? sockets[id] : undefined);
export const loadCast = () => artPic("art/board-cast-v1");

// Orthographic pieces from scripts/boards/cast.py. Keep circles circular even
// on the wide boards where the engine stretches only the playfield.
export function token(g: G, model: number, x: number, y: number, size: number, angle = 0, opacity = 1): boolean {
  const im = loadCast();
  if (!im) return false;
  if (size <= 0) return true;
  const m = g.getTransform(),
    sx = Math.hypot(m.a, m.b),
    sy = Math.hypot(m.c, m.d);
  if (!sx || !sy) return true;
  // A rotated launcher has already been aimed in board coordinates.
  // Preserve its on-screen barrel direction and replace the shear with
  // a perpendicular axis. A second aspect correction would change its aim.
  const hand = m.a * m.d - m.b * m.c < 0 ? -1 : 1;
  const cell = im.naturalWidth / 8,
    d = size * Math.min(1, (1.16 * sx) / sy);
  g.save();
  g.setTransform(m.d * hand, -m.c * hand, m.c, m.d, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
  if (opacity !== 1) g.globalAlpha *= opacity;
  // Ground the pieces without scaling their contact areas or rotating the shadow
  // with the barrel. Cache the penumbra rather than invoking shadowBlur on iOS.
  if (d >= 40 && opacity >= 0.7 && model !== 55) {
    const s = (contactShade ??= bakeShade());
    g.drawImage(s, -0.39 * d, 0.18 * d, 0.85 * d, 0.31 * d);
  }
  if (angle) g.rotate(angle);
  g.drawImage(
    im,
    cell * (model % 8) + 1,
    cell * Math.floor(model / 8) + 1,
    cell - 2,
    cell - 2,
    -d / 2,
    -d / 2,
    d,
    d,
  );
  g.restore();
  return true;
}

let contactShade: HTMLCanvasElement | undefined;
function bakeShade() {
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const g = el.getContext("2d")!,
    ink = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  ink.addColorStop(0, "#110c29b5");
  ink.addColorStop(0.46, "#110c296a");
  ink.addColorStop(1, "#110c2900");
  g.fillStyle = ink;
  g.fillRect(0, 0, 64, 64);
  return el;
}
// Rim, sunlit face, occluded face, base. Project down from the collision
// surface so the visible edge and the actual landing point always agree.
const surfaces = [
  ["#ffe3a5", "#cd7140", "#8e422d", "#462136"],
  ["#dcf7ff", "#5987b3", "#335785", "#162645"],
  ["#dcffdf", "#38ad91", "#177470", "#113651"],
  ["#fff7b6", "#f8ae35", "#c46b2b", "#733138"],
  ["#eee0ff", "#9a75dc", "#694bad", "#35255e"],
  ["#efffff", "#72d8ec", "#358fca", "#1f457e"],
  ["#ffecd5", "#ed605d", "#b03252", "#541f4b"],
];
const textures = new Map<string, HTMLCanvasElement>();
function cast(w: number, h: number, z: number, k: number, light: boolean) {
  const tex = document.createElement("canvas");
  tex.width = 2 * (w + z + 2);
  tex.height = 2 * (h + z + 2);
  const c = tex.getContext("2d")!;
  c.scale(2, 2);
  const [rim, day, shade, base] = surfaces[k],
    b = Math.min(w * 0.13, h * 0.2, 6);
  const points = [
    [b, 0],
    [w - b, 0],
    [w, b],
    [w, h - b],
    [w - b, h],
    [b, h],
    [0, h - b],
    [0, b],
  ];
  const face = (i: number, t: number) => {
    const [u, v] = points[i % 8];
    c.lineTo(u + 0.39 * t, v + t);
  };
  for (let i = 1; i <= 5; i++) {
    c.beginPath();
    face(i, 0);
    face(i + 1, 0);
    face(i + 1, z);
    face(i, z);
    c.closePath();
    c.fillStyle = i < 4 ? base : shade;
    c.strokeStyle = base;
    c.lineWidth = 1.1;
    c.stroke();
    c.fill();
  }
  c.beginPath();
  for (let i = 0; i < 8; i++) face(i, 0);
  c.closePath();
  const sky = c.createLinearGradient(0, 0, w * 0.16, h);
  sky.addColorStop(0, rim);
  sky.addColorStop(0.24, day);
  sky.addColorStop(1, shade);
  c.fillStyle = sky;
  c.fill();
  c.strokeStyle = rim;
  c.lineWidth = 1.35;
  c.stroke();
  if (!light && h > 12) {
    // Inset top, polished rail, corner joins and a shaded underside.
    const inset = c.createLinearGradient(0, 2, 0, h - 2);
    inset.addColorStop(0, shade);
    inset.addColorStop(0.12, day);
    inset.addColorStop(0.92, shade);
    inset.addColorStop(1, rim);
    c.fillStyle = inset;
    c.fillRect(4, 3, w - 8, h - 6);
    c.fillStyle = base;
    c.fillRect(5, h + z * 0.5, w - 4, 1.7);
    c.fillStyle = rim;
    c.fillRect(6, 1, w - 12, 1.3);
    c.fillStyle = "#ffffff32";
    c.fillRect(b, 2, w - 2 * b, h * 0.33);
    c.fillStyle = base;
    c.globalAlpha = 0.46;
    c.fillRect(b, h - 3, w - 2 * b, 1.5);
    if (w > 72)
      for (const a of [b + 1, w - b - 1]) {
        c.beginPath();
        c.arc(a, h * 0.55, 2.1, 0, Math.PI * 2);
        c.fill();
      }
  }
  return tex;
}
export function plinth(g: G, x: number, y: number, w: number, h: number, k = 0, depth = 9, turn = 0) {
  if (w <= 0 || h <= 0) return;
  const light = isLight(),
    a = w / h;
  // Only a few shapes. Never cache a new surface for every moving frame.
  const W = a > 4 ? 144 : a > 1.8 ? 96 : 52,
    H = a > 4 ? 18 : a > 1.8 ? 32 : a < 0.66 ? 96 : 52;
  const key = k + ":" + W + ":" + H + ":" + light;
  let tex = textures.get(key);
  if (!tex) {
    tex = cast(W, H, 10, k, light);
    textures.set(key, tex);
  }
  const z = Math.max(0, depth);
  const paint = () => g.drawImage(tex, 0, 0, tex.width, tex.height, x, y, w + 0.4 * z, h + z);
  if (!turn) {
    paint();
    return;
  }
  g.save();
  g.translate(x + w / 2, y + h / 2);
  // Project the front/back and side of the turning block about its
  // vertical axis. When the face is edge-on the thickness is still visible.
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const side = Math.abs(s) * z;
  const shift = s * (c < 0 ? -1 : 1) * z * 0.5;
  g.rotate(turn * 0.24);
  const edge = ((shift > 0 ? -1 : 1) * Math.abs(c) * w) / 2;
  g.fillStyle = surfaces[k][c * s > 0 ? 3 : 2];
  g.fillRect(edge - side / 2, -h / 2, side + 0.4, h + z);
  g.fillStyle = surfaces[k][1];
  g.fillRect(edge - side / 2, -h / 2, side + 0.4, Math.min(h * 0.15, 3));
  if (Math.abs(c) > 0.005) {
    g.translate(shift, 0);
    g.scale(c, 1);
    g.translate(-x - w / 2, -y - h / 2);
    paint();
  }
  g.restore();
}

// A miniature socket is a solid ring around an illustrated face. Its bevel,
// rear edge and animated light are projected independently of the flat word.
// No answer index, prompt, score or random number enters this renderer.
const rims = new Map<string, HTMLCanvasElement>();

function mint([color, sides]: Mount, light: boolean) {
  const img = document.createElement("canvas");
  img.width = img.height = light ? 96 : 192;
  const g = img.getContext("2d")!;
  const [shine, day, shade, base] = surfaces[color];
  g.translate(img.width / 2, img.height / 2);
  g.scale(img.width / 120, img.width / 120);
  const point = (i: number, r: number, z: number) => {
    const a = ((i + 0.5) * Math.PI * 2) / sides;
    g.lineTo(Math.cos(a) * r + z * 0.15, Math.sin(a) * r * 0.975 + z * 0.92);
  };
  const face = (r: number, z: number, paint: string | CanvasGradient) => {
    g.beginPath();
    for (let i = 0; i < sides; i++) point(i, r, z);
    g.closePath();
    g.fillStyle = paint;
    g.fill();
  };
  face(56, 7, "#0b122ba8");
  face(54, 7, base);
  face(54, 5, base);
  for (let i = 0; i < sides / 2; i++) {
    g.beginPath();
    point(i, 53, 5);
    point(i + 1, 53, 5);
    point(i + 1, 53, -3);
    point(i, 53, -3);
    g.fillStyle = i < sides * 0.27 ? base : shade;
    g.fill();
  }
  face(54, -3, shine);
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 1) * Math.PI * 2) / sides;
    const reflection = 0.5 - 0.5 * Math.cos(angle - 0.84);
    g.beginPath();
    point(i, 53, -3);
    point(i + 1, 53, -3);
    point(i + 1, 47, -5);
    point(i, 47, -5);
    g.fillStyle = reflection > 0.88 ? "#fffde8" : reflection > 0.56 ? shine : reflection > 0.25 ? day : shade;
    g.fill();
  }
  const metal = g.createLinearGradient(-10, -43, 8, 50);
  metal.addColorStop(0, base);
  metal.addColorStop(0.55, shade);
  metal.addColorStop(1, day);
  face(47, -5, metal);
  face(43, -3, "#162441");
  return img;
}

export function socket(g: G, style: Mount, x: number, y: number, size: number, t: number) {
  const light = isLight(),
    key = style[0] + "/" + style[1] + "/" + Number(light);
  let rim = rims.get(key);
  if (!rim) {
    rim = mint(style, light);
    rims.set(key, rim);
  }
  const d = size * 1.15;
  g.drawImage(rim, x - d / 2, y - d / 2, d, d);
  if (!light && size > 62) {
    const a = t * 1.24;
    g.beginPath();
    g.arc(
      x + size * 0.495 * Math.cos(a),
      y - size * 0.026 + size * 0.49 * Math.sin(a),
      size * 0.021,
      0,
      Math.PI * 2,
    );
    g.fillStyle = "#fffbce";
    g.fill();
  }
}

// A correct answer tosses two tiny, tumbling cut jewels. Orthographic
// projection of a six-sided double pyramid with back-face culling. The
// illustration, collider and target selection all stay in their own plane.
export function jewel(g: G, r: number, t: number) {
  if (isLight()) {
    if (token(g, 43, 0, 0, r * 2.4, t)) return;
    g.fillStyle = "#ffdf59";
    g.fillRect(-r * 0.6, -r * 0.6, 1.2 * r, 1.2 * r);
    return;
  }
  const pitch = 0.65 * Math.sin(5 * t),
    rise = Math.cos(pitch) * r * 1.18,
    tilt = Math.sin(pitch);
  let u = r * Math.cos(t * 8),
    v = r * tilt * Math.sin(t * 8);
  for (let i = 1; i <= 6; i++) {
    const a = t * 8 + (i * Math.PI) / 3;
    const x = r * Math.cos(a),
      y = r * tilt * Math.sin(a);
    for (let sign = -1; sign <= 1; sign += 2) {
      if (sign * ((x - u) * (sign * rise - v) + (y - v) * u) >= 0) continue;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(x, y);
      g.lineTo(0, sign * rise);
      g.closePath();
      const light = (x + u) / r + 0.72 * sign;
      g.fillStyle =
        light < -1.6
          ? "#ffffe3"
          : light < -0.5
            ? "#fff690"
            : light < 0.4
              ? "#ffc935"
              : light < 1.3
                ? "#fd9425"
                : "#a95118";
      g.fill();
    }
    u = x;
    v = y;
  }
}

// Palette for each board's ten destinations. Keep material clues consistent
// within a stage, including in the low-power path.
export function curb(g: G, x: number, y: number, w: number, k: number, height = 12) {
  plinth(g, x, y, w, height, k, 5);
  if (!isLight() && w > 84) {
    g.fillStyle = surfaces[k][3];
    g.fillRect(x + 3, y + height, w - 6, 2);
    g.fillStyle = surfaces[k][0];
    g.fillRect(x + 7, y + height * 0.28, Math.min(38, w * 0.22), 1.6);
  }
}
