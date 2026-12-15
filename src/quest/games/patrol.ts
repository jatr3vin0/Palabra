import { game, line, oval, ring, runner, slab, type G } from "./field";
function jet(g: G, x: number, y: number, hue: string) {
  g.fillStyle = hue;
  g.beginPath();
  g.moveTo(x, y - 58);
  g.lineTo(x + 58, y + 37);
  g.lineTo(x, y + 14);
  g.lineTo(x - 58, y + 37);
  g.fill();
  oval(g, x, y - 8, 13, 27, "#152846");
  oval(g, x - 4, y - 16, 6, 12, "#9afcff");
  line(g, x, y + 18, x, y + 48, "#ffae53", 12);
}
export const selva = game(
  "selva",
  "canopy-dash",
  "Vigías de la selva",
  "Canopy Watch",
  "🌿",
  "Salta o agáchate. Toca el blanco correcto para disparar.",
  "Jump or duck. Tap the matching target to shoot.",
  "meadow",
  3,
  (f, c) => {
    let height = 0,
      vy = 0,
      duck = 0,
      bolt = 0,
      low = false,
      shot = 0;
    function dodge(jump: boolean) {
      if (height > 0) return;
      if (jump) {
        vy = 690;
        duck = 0;
      } else duck = 0.85;
      c.sfx("jump");
    }
    function fire(i: number) {
      if (i >= 0 && !shot) {
        shot = 0.001;
        f.selected = i;
        c.sfx("pop");
      }
    }
    return {
      reset() {
        height = vy = duck = shot = 0;
        bolt = 960;
        low = Math.random() < 0.5;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 545, 300 + 201 * i);
      },
      tap(p) {
        if (p.x < 280) dodge(p.y < 720);
        else fire(f.near(p, 107));
      },
      key(d) {
        if (d === "up" || d === "down") dodge(d === "up");
        else f.cursor = (f.cursor + (d === "right" ? 1 : 2) + 3) % 3;
      },
      step(dt) {
        height = Math.max(0, height + vy * dt);
        vy = height ? vy - 1560 * dt : 0;
        duck = Math.max(0, duck - dt);
        bolt -= dt * 206;
        if (bolt < -50) {
          bolt = 880;
          low = !low;
        }
        if (Math.abs(bolt - 115) < 30 && (low ? height < 50 : !duck && height < 100)) f.hurt(115, 804);
        for (let i = 0; i < f.spots.length; i++) f.spots[i].x = 510 + 90 * Math.cos(f.age * 1.6 + i);
        if (shot && (shot += dt * 2.8) >= 1) f.answer(f.selected);
      },
      paint(g) {
        for (let j = 0; j < 6; j++) {
          const x = 820 - ((j * 180 + f.age * 80) % 1080);
          slab(g, x - 22, 180, 44, 680, "#14554599");
          oval(g, x, 240, 135, 78, "#126053bd");
        }
        slab(g, 0, 854, 720, 146, "#123e40");
        for (let j = 0; j < 10; j++) slab(g, 760 - ((j * 90 + f.age * 260) % 900), 860, 53, 12, "#82c269");
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          oval(g, p.x, p.y, 78, 68, "#1b3444");
          ring(g, p.x, p.y, 66, "#ff9264");
          f.item(g, i);
        }
        const y = 854 - height;
        g.save();
        g.translate(115, y);
        if (duck > 0) g.scale(1.6, 0.38);
        runner(g, 0, 0, f.age);
        g.restore();
        const a = low ? 832 : 775;
        line(g, bolt, a, bolt + 78, a, "#ef694e", 15);
        oval(g, bolt, a, 14, 14, "#ffdb86");
        if (shot) {
          const p = f.spots[f.selected];
          line(g, 115, y - 40, 115 + shot * (p.x - 115), y - 40 + shot * (p.y - y + 40), "#ffec91", 9);
        }
        for (let k = -1; k <= 1; k += 2) {
          const b = 715 + k * 122;
          line(g, 210, b - k * 28, 210, b + k * 28, "white");
          for (let h = -1; h <= 1; h += 2) line(g, 210, b + k * 28, 210 + h * 21, b, "white");
        }
      },
      auto: fire,
      debug: () => ({ height, duck, bolt }),
    };
  },
);
export const zona = game(
  "zona",
  "air-and-ground",
  "Zona celeste",
  "Azure Zone",
  "🛩️",
  "Derriba los drones y bombardea el objetivo terrestre correcto.",
  "Clear the drones and bomb the matching ground target.",
  "water",
  3,
  (f, c) => {
    let x = 360,
      bomb = 0,
      beam = 0;
    const drones = [0, 0, 0];
    function attack(i: number) {
      if (i < 0 || bomb) return;
      x = f.spots[i].x;
      f.selected = i;
      if (drones[i]) {
        drones[i] = 0;
        beam = 0.24;
        c.sfx("pop");
      } else if (!beam) {
        bomb = 0.001;
        c.sfx("flip");
      }
    }
    return {
      reset() {
        x = 360;
        beam = bomb = 0;
        drones.fill(1);
        for (let i = 0; i < f.spots.length; i++) f.at(i, 125 + i * 235, 285);
      },
      tap(p) {
        attack(Math.max(0, Math.min(2, Math.floor(p.x / 240))));
      },
      step(dt) {
        beam = Math.max(0, beam - dt);
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          p.y = 285 + f.age * 56 + 30 * (i % 2);
          if (drones[i] && p.y > 675) {
            drones[i] = 0;
            if (Math.abs(p.x - x) < 90) f.hurt(x, 862);
          }
        }
        if (bomb && (bomb += dt * 1.9) >= 1) f.answer(f.selected);
        if (f.spots[0].y > 850) f.hurt(x, 880);
      },
      paint(g) {
        for (let k = 0; k < 12; k++) {
          const a = (k * 273) % 720,
            b = 170 + ((k * 163 + f.age * 56) % 880);
          oval(g, a, b, 105, 74, "#88be7b");
          oval(g, a, b, 86, 58, "#378670");
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          slab(g, p.x - 86, p.y - 66, 172, 132, "#354662", 20);
          ring(g, p.x, p.y, 63, "#ffae55");
          f.item(g, i);
          if (drones[i]) {
            jet(g, p.x, p.y + 156, "#ed6963");
            line(g, p.x - 54, p.y + 98, p.x + 54, p.y + 98, "#feea99");
          }
        }
        jet(g, x, 884, "#edfaff");
        if (beam) line(g, x, 840, x, f.spots[f.selected].y + 153, "#fff49a", 11);
        if (bomb) {
          const p = f.spots[f.selected];
          oval(g, x, 841 + (p.y - 841) * bomb, 18, 26, "#ff9944");
          ring(g, x, p.y, 80 * Math.max(0, 1 - bomb), "white");
        }
      },
      auto: attack,
      debug: () => ({ drones, bomb }),
    };
  },
);
export const misiles = game(
  "misiles",
  "sky-interception",
  "Escudo de la ciudad",
  "City Shield",
  "🌠",
  "Intercepta solo el misil que lleva la palabra indicada.",
  "Intercept only the missile carrying the matching word.",
  "night",
  3,
  (f, c) => {
    let shot = 0;
    const gone = [false, false, false];
    function launch(i: number) {
      if (i < 0 || gone[i] || shot) return;
      f.selected = i;
      shot = 0.001;
      c.sfx("jump");
    }
    return {
      reset() {
        shot = 0;
        gone.fill(false);
        for (let i = 0; i < f.spots.length; i++) f.at(i, 120 + i * 240, 275);
      },
      tap(p) {
        launch(f.near(p, 113));
      },
      step(dt) {
        if (shot && (shot += dt * 2) >= 1) {
          gone[f.selected] = true;
          f.answer(f.selected);
          return;
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          p.y += dt * (73 + 12 * i);
          p.x = 120 + 240 * i + 38 * Math.sin(f.age + i);
          if (!gone[i] && p.y >= 850) {
            gone[i] = true;
            if (f.correct === i) f.hurt(p.x, 879);
            else c.fx.burst(p.x, 870, "#82deff", 8);
          }
        }
      },
      paint(g) {
        for (let j = 0; j < 25; j++) {
          const x = j * 30,
            h = 57 + ((j * 43) % 87);
          slab(g, x, 1000 - h, 29, h, "#183151", 4);
          for (let k = 0; k < 3; k++) slab(g, x + 8, 1012 - h + k * 18, 9, 7, "#ffd590", 2);
        }
        for (let i = 0; i < f.spots.length; i++) {
          if (gone[i]) continue;
          const p = f.spots[i];
          line(g, 120 + 240 * i, 185, p.x, p.y, "#eb7863", 4);
          oval(g, p.x, p.y, 39, 74, "#e4545c");
          oval(g, p.x, p.y - 68, 14, 33, "#ffd45a");
          f.item(g, i);
        }
        oval(g, 360, 949, 61, 44, "#6ccacf");
        if (shot) {
          const p = f.spots[f.selected];
          line(g, 360, 912, 360 + (p.x - 360) * shot, 912 + (p.y - 912) * shot, "#68fff0", 8);
          ring(g, p.x, p.y, 95 * shot, "white");
        }
      },
      auto: launch,
      debug: () => ({ gone, shot }),
    };
  },
);
