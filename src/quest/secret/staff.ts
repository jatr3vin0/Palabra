import * as T from "three";
import { painted, rng, tau } from "./valley";

// One well-used ash walking stick, held around y=0. The portal and the view
// from the pilgrim's eyes use the same continuous wood and cut ends.
export function walkingStick() {
  const wood = painted(512, (ctx, n) => {
    const rand = rng(7792);
    ctx.fillStyle = "#93552d";
    ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 520; i++) {
      const x = rand() * n,
        y = rand() * n,
        d = 15 + rand() * 220;
      ctx.strokeStyle = ["#53291242", "#32190d67", "#f5b66b55", "#ffcc8440"][i % 4];
      ctx.lineWidth = rand() ** 3 * 9 + 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 4 + Math.sin(x * 0.19) * 7, y - d * 0.5, x - 5 + rand() * 10, y - d);
      ctx.stroke();
    }
    for (const [x, y] of [
      [113, 43],
      [258, 119],
      [399, 165],
      [80, 368],
      [301, 482],
    ]) {
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i % 2 ? "#3d1b0c99" : "#f4b16b99";
        ctx.lineWidth = i ? 2 : 6;
        ctx.beginPath();
        ctx.ellipse(x, y, 3 + i * 3, 0.78 + i * 1.7, 0.04, 0, tau);
        ctx.stroke();
      }
    }
  });
  const points: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    color: number[] = [];
  const sides = 16;
  const rings = [
    [-0.97, 0.021],
    [-0.95, 0.023],
    [-0.62, 0.023],
    [-0.39, 0.027],
    [-0.21, 0.026],
    [-0.11, 0.024],
    [0.11, 0.024],
    [0.19, 0.027],
    [0.34, 0.029],
    [0.38, 0.036],
    [0.42, 0.031],
    [0.62, 0.029],
    [0.71, 0.034],
    [0.79, 0.033],
    [0.818, 0.031],
    [0.83, 0.021],
  ];
  for (let j = 0; j < rings.length; j++) {
    const [y, r] = rings[j];
    const bend = Math.max(0, Math.abs(y) - 0.11);
    for (let i = 0; i <= sides; i++) {
      const a = (i * tau) / sides,
        w = r * (1 + 0.046 * Math.sin(5 * a + 2 * y) + 0.023 * Math.cos(3 * a - 7 * y));
      const node = Math.exp(-(((y - 0.38) / 0.034) ** 2)) * Math.max(0, Math.cos(a)) ** 4;
      points.push(
        w * Math.cos(a) + bend * 0.041 * Math.sin(y * 10) + 0.009 * node,
        y,
        w * Math.sin(a) + bend * 0.015 * Math.sin(y * 14),
      );
      uv.push(i / sides, (y + 0.97) / 1.8);
      const shade = j === rings.length - 1 ? 1.48 : Math.abs(y) < 0.13 ? 0.77 : 0.96 + Math.sin(3 * a) * 0.093;
      color.push(shade, shade, shade);
      if (j && i) {
        const k = j * (sides + 1) + i;
        idx.push(k - sides - 2, k - 1, k, k, k - sides - 1, k - sides - 2);
      }
    }
  }
  const top = (rings.length - 1) * (sides + 1);
  for (let i = 1; i < sides - 1; i++) idx.push(0, i, i + 1, top, top + i + 1, top + i);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const staff = new T.Mesh(geo, new T.MeshStandardMaterial({ map: wood, roughness: 0.86, vertexColors: true }));
  staff.name = "staff";
  return staff;
}
