import { actor, oval, line, slab, type G } from "./field";
export function beast(
  g: G,
  kind: number,
  x: number,
  y: number,
  t: number,
  v: number,
  red: boolean,
  armor: boolean,
  faint: boolean,
  stun: number,
  rolling: boolean,
  dark = false,
) {
  actor(g, x);
  g.translate(x, y);
  g.scale(v < 0 ? -1 : 1, 1);
  if (faint) g.globalAlpha *= 0.44;
  if (rolling) g.rotate(t * 17);
  if (stun > 0)
    g.rotate(
      Math.PI +
        Math.sin(t * (13 + 17 / (stun + 0.3))) * (0.12 + 0.18 / (stun + 0.6)),
    );
  const ink = "#10162e",
    light = red
      ? "#ff7850"
      : kind === 0
        ? "#8bdf75"
        : kind === 1
          ? "#ff985d"
          : kind === 2
            ? "#ca94ff"
            : kind === 3
              ? "#edb343"
              : "#95d6ff",
    shade = red
      ? "#ab2135"
      : kind === 0
        ? "#158573"
        : kind === 1
          ? "#c23a57"
          : kind === 2
            ? "#6646aa"
            : kind === 3
              ? "#805134"
              : "#3984b9";
  const beat = Math.sin(t * 14 + x * 0.01);
  if (!dark) {
    if (kind === 2)
      for (let i = -1; i <= 1; i += 2) {
        g.save();
        g.rotate(i * (0.6 + beat * 0.47));
        oval(g, 0, -21, 11, 24, "#daf9ffcb");
        line(g, 0, 0, 0, -39, "#99daee", 2);
        g.restore();
      }
    for (let d = -1; d <= 1; d += 2) {
      if (kind === 1) {
        line(g, d * 14, 3, d * 33, -7 + d * beat * 6, shade, 9);
        oval(g, d * 35, -10 + d * beat * 6, 11, 13, light);
        line(g, d * 35, -25 + d * beat * 6, d * 36, -12 + d * beat * 6, ink, 4);
      }
      if (kind !== 4)
        for (let i = 0; i < 2; i++) {
          const a = 14 + i * 7;
          line(g, d * a, 6, d * (a + 7), 19 + d * beat * 4, shade, 6);
          oval(g, d * (a + 7), 19 + d * beat * 4, 7, 5, light);
        }
    }
    if (kind === 3)
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.51;
        line(
          g,
          Math.sin(a) * 18,
          -Math.cos(a) * 15,
          Math.sin(a) * 37,
          -Math.cos(a) * 37,
          "#ffdac5",
          8,
        );
        oval(g, Math.sin(a) * 37, -Math.cos(a) * 37, 4, 4, "#ff6336");
      }
    if (kind === 4)
      for (let i = -2; i <= 2; i++)
        oval(g, 11 * i, 12 + Math.sin(t * 7 + i) * 5, 8, 15, shade);
    oval(g, 0, 0, 30, 23, ink);
    oval(g, 0, -2, 27, 20, shade);
    oval(g, -2, -9, 23, 12, light);
    oval(g, -12, -13, 7, 3, "#fff8c5");
    if (kind === 0) {
      for (let i = -1; i <= 1; i++)
        line(g, i * 13 - 5, -17, i * 13 + 5, 8, shade, 4);
      line(g, -27, 7, 25, 7, "#ffe58d", 6);
      oval(g, 23, 2, 15, 14, light);
    }
    if (armor) {
      slab(g, -29, -11, 58, 22, "#9eb4d2", 8);
      line(g, -22, -6, 22, -6, "#f0fdff", 4);
    }
    if (kind === 4) oval(g, 3, 5, 10, 4 + 3 * Math.sin(t * 17), ink);
  }
  for (let d = -1; d <= 1; d += 2) {
    const ex = kind === 0 ? 24 + d * 6 : d * 10,
      ey = kind === 1 ? -18 : kind === 0 ? -4 : -8;
    oval(g, ex, ey, 6, 8, red ? "#ffe751" : "#fff");
    oval(g, ex + 2, ey, 3, 5, ink);
    if (red) line(g, ex - 5 * d, ey - 6, ex + 5 * d, ey - 11, ink, 3);
  }
  g.restore();
}
