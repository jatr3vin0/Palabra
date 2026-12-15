import { game, line, oval, ring, slab } from "./field";
import { clamp } from "../draw";
// Two return lanes feed the paddles. Compute the outgoing arc from the
// chosen point; only an actual bumper contact counts.
export const flipper = game(
  "flipper",
  "bumper-table",
  "Mesa de estrellas",
  "Star Table",
  "🎱",
  "Apunta al parachoques correcto y toca para activar las paletas.",
  "Aim at the matching bumper and tap to flip.",
  "night",
  3,
  (f, c) => {
    let x = 285,
      y = 540,
      vx = 0,
      vy = 0,
      side = -1,
      lift = 0,
      aim = 360,
      queued = false,
      bounces = 0;
    function flip(a: number) {
      aim = clamp(a, 95, 625);
      queued = true;
    }
    return {
      reset() {
        side = c.progress % 2 ? 1 : -1;
        x = 360 + side * 85;
        y = 525;
        vx = vy = lift = bounces = 0;
        queued = false;
        aim = 360;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 133 + 227 * i, 345 + (i % 2) * 72);
      },
      tap(p) {
        flip(p.x);
      },
      step(dt) {
        lift = Math.max(0, lift - dt * 4);
        for (let j = 0; j < 4; j++) {
          const h = dt / 4;
          vy += 1150 * h;
          x += vx * h;
          y += vy * h;
          if (x < 69 || x > 651) {
            x = clamp(x, 69, 651);
            vx = -vx * 0.93;
            c.sfx("tick");
          }
          if (y < 254) {
            y = 254;
            vy = Math.abs(vy) * 0.88;
          }
          if (y >= 808 && vy >= 0) {
            if (Math.abs(x - 360) < 38) {
              f.hurt(x, 865);
              return;
            }
            side = x < 360 ? -1 : 1;
            y = 808;
            vy = vx = 0;
            if (queued) {
              const time = 0.62;
              vx = (aim - x) / time;
              vy = (342 - y) / time - 575 * time;
              lift = 1;
              queued = false;
              c.sfx("jump");
            }
          }
          for (let i = 0; i < f.spots.length; i++) {
            const q = f.spots[i];
            if (Math.hypot(x - q.x, y - q.y) < 84) {
              f.answer(i);
              return;
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            const dx = x - 360 - k * 224,
              dy = y - 596,
              r = Math.hypot(dx, dy);
            if (r >= 49 || !r) continue;
            const v = (dx * vx + dy * vy) / r;
            if (v < 0) {
              vx -= (2 * dx * v) / r;
              vy -= (2 * dy * v) / r;
              bounces++;
              c.sfx("pop");
            }
          }
        }
      },
      paint(g) {
        slab(g, 29, 210, 662, 758, "#35508a", 80);
        slab(g, 46, 227, 628, 722, "#10213b", 65);
        for (let k = -1; k <= 1; k += 2) {
          const a = 360 + k * 224;
          oval(g, a, 596, 36, 36, "#ac66d6");
          ring(g, a, 596, 27, "#ffc8ff");
          line(g, 360 + k * 295, 670, 360 + k * 195, 779, "#6dfde1", 12);
          const b = 360 + k * 184,
            z = 360 + k * 45,
            H = 844 - (k === side ? lift : 0) * 111;
          line(g, b, 803, z, H, "#ffaf4c", 35);
          line(g, b, 796, z, H - 7, "#ffed92", 10);
          oval(g, b, 804, 12, 12, "#413354");
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          oval(g, p.x, p.y, 79, 79, "#255685");
          ring(g, p.x, p.y, 74, "#51ebdc");
          ring(g, p.x, p.y, 63, "#fdce63");
          f.item(g, i, 78);
        }
        if (queued) line(g, x, y, aim, 342, "#ffed9280", 4);
        oval(g, x, y, 19, 19, "#98afc9");
        oval(g, x - 5, y - 6, 9, 9, "white");
      },
      auto(i) {
        flip(f.spots[i].x);
      },
      debug: () => ({ x, y, vx, vy, bounces }),
    };
  },
);
