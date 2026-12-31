import * as T from "three";
import { painted, pi, rng, tau } from "./valley";

// The high gallery tells the journey in glass. Draw the lead and panes once,
// then put every window into a single mesh, even in the largest floor plan.
export function windows() {
  const positions: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  return {
    place(x: number, z: number, a: number) {
      const n = positions.length / 3;
      for (const h of [0, 1])
        for (const side of [-1, 1]) {
          positions.push(x + side * 1.17 * Math.cos(a), 0.52 + h * 3.16, z - side * 1.17 * Math.sin(a));
          uv.push(side > 0 ? 1 : 0, h);
        }
      index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    },
    mesh() {
      const pane = painted(512, (c, n) => {
        const r = rng(6445);
        const arch = () => {
          c.beginPath();
          c.moveTo(58, 481);
          c.lineTo(58, 226);
          c.bezierCurveTo(58, 123, 152, 74, 256, 31);
          c.bezierCurveTo(360, 74, 454, 123, 454, 226);
          c.lineTo(454, 481);
          c.closePath();
        };
        c.save();
        arch();
        c.clip();
        c.strokeStyle = "#351f4e";
        c.lineWidth = 4;
        for (let k = 0; k < 32; k++) {
          const b = (k * tau) / 32;
          c.beginPath();
          c.moveTo(256, 272);
          c.arc(256, 272, 410, b, b + tau / 32);
          c.closePath();
          const sky = c.createRadialGradient(256, 272, 22, 256, 272, 257);
          sky.addColorStop(0, "#ffeb8a");
          sky.addColorStop(0.42, k % 2 ? "#ff8240" : "#ffd260");
          sky.addColorStop(0.74, k % 2 ? "#d53486" : "#ff6191");
          sky.addColorStop(1, "#7538ca");
          c.fillStyle = sky;
          c.fill();
          c.stroke();
        }
        for (const radius of [93, 63, 52]) {
          c.beginPath();
          c.arc(256, 272, radius, 0, tau);
          if (radius < 80) {
            c.fillStyle = radius > 60 ? "#ffae37" : "#fff6bc";
            c.fill();
          }
          c.stroke();
        }
        // The hills below the sunrise.
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.moveTo(0, 512);
          for (let k = 0; k < 11; k++) c.lineTo(k * 52, 296 + i * 35 + 35 * Math.sin(k + i * 1.8) - 36 * r());
          c.lineTo(512, 512);
          c.closePath();
          c.fillStyle = ["#ae3990", "#633eae", "#3c4591", "#386bc8", "#122249"][i];
          c.fill();
          c.stroke();
        }
        c.beginPath();
        c.moveTo(244, 293);
        c.bezierCurveTo(82, 368, 460, 344, 164, 493);
        c.lineTo(305, 493);
        c.bezierCurveTo(461, 354, 164, 358, 268, 293);
        c.closePath();
        c.fillStyle = "#ffcb60";
        c.fill();
        c.stroke();
        for (let y = 305; y < 508; y += 35) {
          c.beginPath();
          c.moveTo(0, y);
          c.lineTo(512, y);
          c.stroke();
        }
        for (const x of [118, 172, 340, 394]) c.fillRect(x, 0, 4, 512);
        c.globalAlpha = 0.09;
        for (let i = 0; i < 7000; i++) {
          c.fillStyle = i % 2 ? "#fff" : "#302076";
          c.fillRect(r() * 512, r() * 512, r() * 6, r() * 7);
        }
        c.restore();
        arch();
        for (const [tint, w] of [
          ["#160f2f", 48],
          ["#e3a341", 34],
          ["#532c4b", 24],
          ["#ffd46a", 8],
        ] as const) {
          c.strokeStyle = tint;
          c.lineWidth = w;
          c.stroke();
        }
        for (const x of [71, 441])
          for (let t = 0; t < 7; t++) {
            c.fillStyle = "#ffdc8e";
            c.beginPath();
            c.arc(x, 212 + t * 40, 6, 0, pi * 2);
            c.fill();
          }
      });
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(index);
      return new T.Mesh(geometry, new T.MeshBasicMaterial({ map: pane, side: T.DoubleSide, alphaTest: 0.44 }));
    },
  };
}
