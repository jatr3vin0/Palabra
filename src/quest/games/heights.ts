import { game, line, oval, ring, runner, slab, type G } from "./field";
import { clamp } from "../draw";
function bird(g: G, x: number, y: number, t: number, coat: string) {
  g.save();
  g.translate(x, y);
  runner(g, 0, -10, 0, coat);
  oval(g, 0, 0, 48, 21, coat);
  oval(g, 31, -18, 20, 21, coat);
  oval(g, 36, -21, 5, 5, "#15264a");
  line(g, 46, -14, 66, -10, "#ffd156", 10);
  g.rotate(Math.sin(t * 9) * 0.52);
  oval(g, -25, -4, 42, 16, "#fff1c5");
  oval(g, -32, -9, 33, 8, "#edab64");
  g.restore();
}
export const justa = game(
  "justa",
  "aerial-joust",
  "Justa del cielo",
  "Sky Tilt",
  "🪶",
  "Toca para aletear. Cae sobre el jinete correcto.",
  "Tap to flap. Land on the matching rider.",
  "sunset",
  3,
  (f, c) => {
    let x = 360,
      y = 840,
      vy = 0,
      aim = 360;
    function flap(X: number) {
      aim = clamp(X, 80, 640);
      vy = -760;
      c.sfx("jump");
    }
    return {
      reset() {
        x = aim = 360;
        y = 840;
        vy = 0;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 120 + 240 * i, 550);
      },
      tap(p) {
        flap(p.x);
      },
      key(d) {
        if (d === "left" || d === "right") aim = clamp(aim + (d === "left" ? -240 : 240), 120, 600);
        else flap(aim);
      },
      act() {
        flap(aim);
      },
      step(dt) {
        x += clamp(aim - x, -490 * dt, 490 * dt);
        vy += 610 * dt;
        y += vy * dt;
        if (y < 290) {
          y = 290;
          vy = 0;
        }
        if (y > 840) {
          y = 840;
          vy = 0;
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          p.x = 120 + 240 * i + 28 * Math.sin(f.age * 1.4 + i);
          p.y = 550 + 22 * Math.sin(f.age * 2 + i);
          if (vy > 0 && Math.abs(x - p.x) < 86 && Math.abs(y - p.y + 58) < 16) f.answer(i);
        }
      },
      paint(g) {
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          bird(g, p.x, p.y + 110, f.age + i, "#514085");
          f.item(g, i);
        }
        line(g, aim, 904, aim, 938, "#ffe374", 9);
        bird(g, x, y, f.age, "#138687");
      },
      auto(i) {
        const p = f.spots[i];
        aim = p.x;
        if (y > 525 && vy >= 0) flap(p.x);
      },
      debug: () => ({ x, y, vy }),
    };
  },
);
function cube(g: G, x: number, y: number, lit: boolean) {
  for (let j = 30; j >= 0; j -= 15) {
    g.fillStyle = j ? (j === 30 ? "#283365" : "#4875a1") : lit ? "#ffd36c" : "#91e4da";
    g.beginPath();
    g.moveTo(x - 96, y + j);
    g.lineTo(x, y - 52 + j);
    g.lineTo(x + 96, y + j);
    g.lineTo(x, y + 52 + j);
    g.fill();
  }
}
export const piramide = game(
  "piramide",
  "cube-hop",
  "Cumbres de jade",
  "Jade Peaks",
  "🔺",
  "Salta por los cubos. Evita las rocas y alcanza la palabra.",
  "Hop across cubes. Dodge rocks and reach the matching word.",
  "night",
  3,
  (f, c) => {
    let row = 0,
      col = 0,
      hop = 0,
      dest = -1,
      rock = 0,
      lane = 0;
    function jump(i: number) {
      if (hop > 0 || row >= 2) return;
      dest = clamp(i, col, col + 1);
      hop = 0.45;
      c.sfx("jump");
    }
    return {
      reset() {
        row = col = hop = 0;
        rock = -1;
        lane = Math.floor(Math.random() * 3);
        for (let i = 0; i < f.spots.length; i++) f.at(i, 140 + 220 * i, 756);
      },
      tap(p) {
        if (row === 1 && p.y < 450) {
          row = col = 0;
          hop = 0;
          return;
        }
        jump(p.x < 360 + (col - row / 2) * 220 ? col : col + 1);
      },
      key(d) {
        jump(col + Number(d === "right" || d === "down"));
      },
      step(dt) {
        rock += dt * 0.64;
        if (rock > 2.8) {
          rock = -1;
          lane = (lane + 1) % 3;
        }
        if (hop > 0) {
          hop = Math.max(0, hop - dt);
          if (!hop) {
            col = dest;
            row++;
            if (row === 2) f.answer(col);
          }
        } else if (row === 1 && Math.abs(rock - 1) < 0.16 && col === Math.round(lane / 2))
          f.hurt(250 + 220 * col, 530);
      },
      paint(g) {
        for (let r = 0; r <= 2; r++)
          for (let k = 0; k <= r; k++) cube(g, 360 + (k - r / 2) * 220, 356 + r * 220, r === row && k === col);
        for (let i = 0; i < f.spots.length; i++) f.item(g, i);
        const a = hop ? 1 - hop / 0.45 : 0;
        runner(
          g,
          360 + (col - row / 2 + a * (dest - col - 0.5)) * 220,
          356 + (row + a) * 220 - 115 * Math.sin(Math.PI * a),
          f.age,
        );
        if (rock > 0) {
          const x = 360 + (Math.round(lane / 2) - 0.5) * 220 * rock,
            y = 320 + 220 * rock - 60 * Math.abs(Math.sin(Math.PI * rock));
          oval(g, x, y, 29, 29, "#fa6855");
          oval(g, x - 9, y - 11, 9, 6, "#ffd8ae");
        }
      },
      auto(i) {
        if (!hop && (row || rock > 1.15 || rock < 0.15)) jump(row ? i : Math.floor(i / 2));
      },
      debug: () => ({ row, col, rock }),
    };
  },
);
export const excava = game(
  "excava",
  "tunnel-pump",
  "Galerías de ámbar",
  "Amber Tunnels",
  "⛏️",
  "Mantén pulsada la criatura correcta para excavar e inflarla.",
  "Hold the matching creature to tunnel and inflate it.",
  "desert",
  3,
  (f, c) => {
    let x = 360,
      y = 315,
      pump = 0,
      held = false,
      rock = 0,
      lane = 0;
    function dig(i: number) {
      if (i < 0) return;
      if (i !== f.selected) pump = 0;
      held = true;
      f.selected = i;
      c.sfx("tick");
    }
    return {
      reset() {
        x = 360;
        y = 315;
        pump = rock = 0;
        held = false;
        lane = Math.floor(Math.random() * 3);
        for (let i = 0; i < f.spots.length; i++) f.at(i, 120 + 240 * i, 720 + (i % 2) * 90);
      },
      tap(p) {
        dig(f.near(p, 116));
      },
      release() {
        held = false;
      },
      step(dt) {
        rock = (rock + dt * 145) % 940;
        if (held && rock > 0 && Math.abs(x - (120 + lane * 240)) < 48 && Math.abs(y - rock) < 44) f.hurt(x, y);
        const q = f.spots[f.selected];
        if (!q) return;
        if (!held && f.cursor < 0) {
          pump = Math.max(0, pump - dt);
          return;
        }
        if (q.x !== x && y > 315) y = Math.max(315, y - dt * 500);
        else if (q.x !== x) x += clamp(q.x - x, -620 * dt, 620 * dt);
        else if (y < q.y - 135) y = Math.min(q.y - 135, y + 450 * dt);
        else {
          pump += dt;
          if (pump >= 0.78) f.answer(f.selected);
        }
      },
      paint(g) {
        slab(g, 0, 350, 720, 650, "#87452e");
        for (let i = 0; i < 48; i++) oval(g, (i * 113) % 720, 362 + i * 13, 14, 6, "#b46a42");
        slab(g, 60, 286, 600, 90, "#352338", 35);
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i],
            r = 68 + (i === f.selected ? pump * 44 : 0);
          if (p.x === x) slab(g, x - 50, 315, 100, y - 245, "#352338", 32);
          oval(g, p.x, p.y, r + 12, r, "#eda242");
          oval(g, p.x - 26, p.y - r, 14, 18, "white");
          oval(g, p.x + 26, p.y - r, 14, 18, "white");
          f.item(g, i);
        }
        if (pump) line(g, x, y, x, y + 90, "#77fbe2", 9);
        runner(g, x, y + 32, f.age);
        const a = 120 + lane * 240;
        ring(g, a, 256, 34, "#ef7844");
        if (rock > 205) oval(g, a, rock, 34, 30, "#394057");
      },
      auto(i) {
        if (rock > 750 || lane !== i) {
          if (!held) dig(i);
        }
      },
      debug: () => ({ x, y, pump, held }),
    };
  },
);
export const hamburguesa = game(
  "hamburguesa",
  "recipe-run",
  "Cocina a contrarreloj",
  "Kitchen Rush",
  "🍔",
  "Cruza la capa indicada y esquiva al cocinero.",
  "Cross the named layer and dodge the chef.",
  "castle",
  3,
  (f, c) => {
    let x = 90,
      y = 880,
      chef = 650,
      jump = 0,
      drop = 0,
      side = 1;
    function go(i: number) {
      if (i >= 0 && !drop) {
        // A second tap on the chosen layer vaults the moving chef.
        if (f.selected === i) {
          if (!jump) {
            jump = 0.72;
            c.sfx("jump");
          }
          return;
        }
        f.selected = i;
        c.sfx("tick");
      }
    }
    return {
      reset() {
        x = 90;
        y = 880;
        chef = 650;
        jump = 0;
        drop = 0;
        side = 1;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 360, 328 + 205 * i);
      },
      tap(p) {
        if (p.x < 190 || p.x > 530) {
          side = p.x < 190 ? 1 : -1;
          return;
        }
        go(f.near(p, 124));
      },
      step(dt) {
        const p = f.spots[f.selected];
        jump = Math.max(0, jump - dt);
        chef -= dt * (p && Math.abs(y - 607) < 60 ? 95 : 67);
        if (chef < 30) chef = 690;
        if (!drop && Math.abs(chef - x) < 42 && Math.abs(y - 610) < 45 && Math.sin((Math.PI * jump) / 0.72) < 0.42)
          f.hurt(x, y);
        if (!p) return;
        if (drop) {
          drop += dt * 670;
          if (drop >= 910 - p.y) f.answer(f.selected);
          return;
        }
        const edge = side === 1 ? 90 : 630;
        if (y !== p.y + 74) {
          if (x !== edge) x += clamp(edge - x, -490 * dt, 490 * dt);
          else y += clamp(p.y + 74 - y, -420 * dt, 420 * dt);
        } else {
          x += side * dt * 340;
          if (side * (x - 360) > 130) {
            drop = 1;
            c.sfx("flip");
          }
        }
      },
      paint(g) {
        for (let a = 90; a <= 630; a += 540) {
          for (let j = 0; j < 15; j++) line(g, a - 23, 400 + j * 35, a + 23, 400 + j * 35, "#d29255");
          for (let k = -23; k <= 23; k += 46) line(g, a + k, 395, a + k, 900, "#ffce78", 9);
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i],
            h = p.y + 74 + (f.selected === i ? drop : 0);
          slab(g, 28, p.y + 76, 664, 17, "#263854");
          slab(g, 212, h - 16, 296, 30, i === 0 ? "#ffb34e" : i === 1 ? "#7ec650" : "#a54432", 15);
          for (let j = 0; j < 7; j++) oval(g, 240 + j * 40, h - 10, 8, 4, "#ffe38a");
          f.item(g, i);
        }
        oval(g, 360, 939, 199, 23, "#fff5dc");
        if (f.selected >= 0 && !drop && !jump && Math.abs(chef - x) < 200 && Math.abs(y - 607) < 100) {
          const q = f.spots[f.selected];
          ring(g, q.x, q.y, 66, "#ffe482");
          line(g, q.x + 80, q.y + 18, q.x + 80, q.y - 22, "#fff", 6);
          for (let k = -1; k <= 1; k += 2) line(g, q.x + 80, q.y - 22, q.x + 80 + k * 14, q.y - 5, "#fff", 6);
        }
        runner(g, x, y - 115 * Math.sin((Math.PI * jump) / 0.72), f.age);
        runner(g, chef, 607, f.age, "#ed5549");
        slab(g, chef - 26, 494, 52, 31, "white");
      },
      auto(i) {
        if (f.selected < 0) go(i);
        else if (!jump && Math.abs(y - 607) < 74 && chef >= x && chef - x < 190) go(i);
      },
      debug: () => ({ x, y, chef, jump }),
    };
  },
);
