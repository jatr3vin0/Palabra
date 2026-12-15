import { game, oval, ring, line, runner, slab, tau, type G } from "./field";
import { glass } from "./kit";
function wisp(g: G, x: number, y: number, t: number, color: string) {
  const sway = 7 * Math.sin(t * 6);
  for (let k = -1; k <= 1; k += 2) {
    oval(g, x + k * 52, y + sway, 21, 38, "#d9fff0");
    oval(g, x + k * 29, y + 42 + k * sway, 16, 12, "#302554");
  }
  oval(g, x, y, 56, 52, color);
  oval(g, x, y + 30, 32, 16, "#251d46");
  for (let k = -1; k <= 1; k += 2) oval(g, x + k * 13, y + 28, 6, 7, "#fffde8");
}
export const pompas = game(
  "pompas",
  "bubble-capture",
  "Pompas de luna",
  "Moon Bubbles",
  "🌀",
  "Toca para atrapar. Revienta la burbuja correcta.",
  "Tap to trap. Pop the matching bubble.",
  "night",
  3,
  (f, c) => {
    const bubbles = [0, 0, 0];
    let shot = -1,
      t = 0;
    function blow(i: number) {
      if (i < 0 || shot >= 0) return;
      if (bubbles[i]) {
        c.sfx("pop");
        f.answer(i);
        return;
      }
      shot = i;
      t = 0;
      c.sfx("flip");
    }
    return {
      reset() {
        bubbles.fill(0);
        shot = -1;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 130 + 230 * i, 610);
      },
      tap(p) {
        blow(f.near(p, 110));
      },
      step(dt) {
        if (shot >= 0 && (t += dt * 1.8) >= 1) {
          bubbles[shot] = 0.01;
          shot = -1;
          c.sfx("tick");
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          p.x = 130 + 230 * i + 30 * Math.sin(f.age * 1.6 + i);
          if (bubbles[i]) {
            bubbles[i] += dt;
            p.y -= dt * 76;
            if (p.y < 270) {
              bubbles[i] = 0;
              p.y = 620;
            }
          } else p.y = 615 + 92 * Math.sin(f.age * 1.9 + i * 3);
        }
      },
      paint(g) {
        for (let k = 0; k < 17; k++)
          ring(g, (k * 173) % 720, 990 - ((k * 122 + f.age * 55) % 800), 7 + k, "#bdeeff35");
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          wisp(g, p.x, p.y + 34, f.age + i, "#ee6287");
          if (bubbles[i]) {
            glass(g, p.x, p.y + 16, 96, "#88e2ff", 0.42);
            ring(g, p.x, p.y + 16, 97, "#7fffea");
          }
          f.item(g, i);
        }
        runner(g, 360, 930, f.age);
        if (shot >= 0) {
          const p = f.spots[shot];
          glass(g, 360 + (p.x - 360) * t, 850 + (p.y - 850) * t, 24 + t * 65);
        }
      },
      auto: blow,
      debug: () => ({ bubbles, shot }),
    };
  },
);
const colors = ["#ff6e78", "#ffb555", "#ffe681", "#50dbb2", "#638bff", "#ae73ea"];
export const arcoiris = game(
  "arcoiris",
  "bridge-climb",
  "Puentes de luz",
  "Bridges of Light",
  "🌈",
  "Construye puentes hasta la gema correcta antes de la inundación.",
  "Build bridges to the matching gem before the flood.",
  "water",
  3,
  (f, c) => {
    let x = 360,
      y = 905,
      fromX = 360,
      fromY = 905,
      toX = 360,
      toY = 905,
      travel = 0,
      flood = 1000,
      tier = 0;
    const pads = [
      { x: 205, y: 680 },
      { x: 515, y: 680 },
    ];
    function bridge(i: number) {
      if (travel || i < 0) return;
      const p = tier ? f.spots[i] : pads[i];
      if (!p || Math.abs(p.x - x) > 360) return;
      fromX = x;
      fromY = y;
      toX = p.x;
      toY = tier ? p.y + 87 : p.y;
      travel = 0.001;
      f.selected = i;
      c.sfx("jump");
    }
    return {
      reset() {
        tier = travel = 0;
        x = 360;
        y = 905;
        flood = 1010;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 130 + 230 * i, 339);
      },
      tap(p) {
        bridge(!tier ? Number(p.x > 360) : f.near(p, 120));
      },
      act() {
        bridge(tier ? Math.max(0, f.cursor) : Number(f.cursor > 0));
      },
      step(dt) {
        flood -= dt * 25;
        if (flood < y - 40) f.hurt(x, y);
        if (!travel) return;
        travel = Math.min(1, travel + dt * 1.12);
        x = fromX + (toX - fromX) * travel;
        y = fromY + (toY - fromY) * travel - 95 * Math.sin(Math.PI * travel);
        if (travel === 1) {
          travel = 0;
          tier++;
          if (tier === 2) f.answer(f.selected);
        }
      },
      paint(g) {
        for (let j = 0; j < 6; j++) {
          const a = j === 0 ? 360 : j < 3 ? pads[j - 1].x : 130 + 230 * (j - 3),
            b = j === 0 ? 905 : j < 3 ? 680 : 426;
          oval(g, a, b + 18, 93, 38, "#854862");
          oval(g, a, b, 99, 22, "#39a688");
          oval(g, a, b - 5, 82, 12, "#b1ef84");
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          g.save();
          g.translate(p.x, p.y);
          g.rotate(tau / 8);
          slab(g, -55, -55, 110, 110, "#765ddd", 18);
          g.restore();
          f.item(g, i);
        }
        if (travel || tier)
          for (let j = 0; j < 6; j++) {
            g.strokeStyle = colors[j];
            g.lineWidth = 8;
            g.beginPath();
            g.moveTo(fromX, fromY + j * 7);
            g.quadraticCurveTo((toX + fromX) / 2, (toY + fromY) / 2 - 185 + j * 7, toX, toY + j * 7);
            g.stroke();
          }
        runner(g, x, y, f.age);
        g.fillStyle = "#007abfd9";
        g.fillRect(0, flood, 720, 1000 - flood);
        for (let i = 0; i < 13; i++) oval(g, i * 60, flood + Math.sin(i + f.age * 3) * 7, 41, 13, "#49ddfc");
      },
      auto(i) {
        bridge(tier ? i : Number(i === 2));
      },
      debug: () => ({ tier, flood }),
    };
  },
);
export const nieve = game(
  "nieve",
  "snow-roll",
  "Alud de palabras",
  "Word Avalanche",
  "❄️",
  "Cubre de nieve al rival correcto. Toca otra vez para rodar.",
  "Snow over the matching rival. Tap again to roll.",
  "night",
  3,
  (f, c) => {
    const snow = [0, 0, 0];
    let ball = -1,
      speed = 0,
      angle = 0,
      hit = 0,
      cool = 0;
    function throwSnow(i: number) {
      if (i < 0 || ball >= 0 || cool > 0) return;
      cool = 0.24;
      if (snow[i] < 2) {
        snow[i]++;
        c.sfx("pop");
        c.fx.burst(f.spots[i].x, 620, "#fff", 9);
        return;
      }
      ball = i;
      speed = i === 2 ? -550 : 550;
      c.sfx("jump");
    }
    return {
      reset() {
        snow.fill(0);
        ball = -1;
        angle = cool = hit = 0;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 130 + 230 * i, 615);
      },
      tap(p) {
        throwSnow(f.near(p, 116));
      },
      step(dt) {
        cool -= dt;
        if (ball < 0) {
          for (let i = 0; i < f.spots.length; i++)
            if (!snow[i]) f.spots[i].x = 130 + i * 230 + 31 * Math.sin(i + 2 * f.age);
          return;
        }
        const q = f.spots[ball];
        q.x += speed * dt;
        angle += (speed / 80) * dt;
        for (let i = 0; i < f.spots.length; i++)
          if (i !== ball && !(hit & (1 << i)) && Math.abs(q.x - f.spots[i].x) < 118) {
            hit |= 1 << i;
            c.sfx("pop");
            c.fx.burst(f.spots[i].x, 610, "#acf4ff", 14);
          }
        if (q.x < 64 || q.x > 656) f.answer(ball);
      },
      paint(g) {
        for (let j = 0; j < 38; j++)
          oval(g, (j * 137) % 720, 225 + ((j * 153 + f.age * 93) % 730), 4, 4, "#defbff");
        slab(g, 0, 693, 720, 65, "#b4d9f4");
        slab(g, 0, 684, 720, 28, "white");
        runner(g, 360, 929, f.age);
        for (let i = 0; i < f.spots.length; i++) {
          if (hit & (1 << i)) continue;
          const p = f.spots[i];
          wisp(g, p.x, p.y + 18, f.age, "#7a67cf");
          if (snow[i]) {
            oval(g, p.x, p.y + 32 - snow[i] * 16, 79, 42 + snow[i] * 20, "#ecffff");
            ring(g, p.x, p.y, 84, "#81d5ff", snow[i] / 2);
          }
          if (i === ball) line(g, p.x, p.y, p.x + 75 * Math.cos(angle), p.y + 75 * Math.sin(angle), "#82b2e0", 12);
          f.item(g, i);
        }
      },
      auto: throwSnow,
      debug: () => ({ snow, ball, hit }),
    };
  },
);
