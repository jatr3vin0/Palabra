import { game, slab, line, oval, runner, ring } from "./field";
import { txt, clamp } from "../draw";
const X = (v: number) => 98 + v * 131,
  Y = (v: number) => 302 + v * 141;
export const bombas = game(
  "bombas",
  "crate-maze",
  "Galería de chispas",
  "Spark Vault",
  "💣",
  "Abre cajas con bombas. Recoge la palabra correcta sin tocar guardianes.",
  "Blast crates. Collect the matching word and avoid the guards.",
  "castle",
  3,
  (f, c) => {
    const crates = [0, 2, 4],
      open = [false, false, false];
    let x = 2,
      y = 4,
      step = 0,
      fuse = 0,
      guard = 0,
      goalX = 2,
      goalY = 4;
    function walk(a: number, b: number) {
      if (b % 2 && a % 2) return;
      goalX = a;
      goalY = b;
    }
    function pick(i: number) {
      if (i < 0 || fuse) return;
      f.selected = i;
      if (!open[i]) {
        fuse = 0.65;
        c.sfx("tick");
      } else walk(crates[i], 0);
    }
    return {
      reset() {
        open.fill(false);
        x = goalX = 2;
        y = goalY = 4;
        step = fuse = 0;
        guard = 0;
        for (let i = 0; i < f.spots.length; i++) f.at(i, X(crates[i]), Y(0));
      },
      tap(p) {
        const i = f.near(p, 107);
        if (i >= 0) {
          pick(i);
          return;
        }
        walk(clamp(Math.round((p.x - 98) / 131), 0, 4), clamp(Math.round((p.y - 302) / 141), 1, 4));
      },
      step(dt) {
        guard = 2 + 2 * Math.sin(f.age * 1.35);
        if (fuse > 0) {
          fuse = Math.max(0, fuse - dt);
          if (!fuse) {
            const j = f.selected;
            open[j] = true;
            c.sfx("pop");
            c.fx.burst(X(crates[j]), Y(0), "#ffb04a", 16);
            if (y <= 1 && x === crates[j]) f.hurt(X(x), Y(y));
          }
        }
        if (y === 2 && Math.abs(x - guard) < 0.49) f.hurt(X(x), Y(y));
        if ((step -= dt) > 0) return;
        step = 0.21;
        // Turn onto a clear corridor before changing rows.
        if (x !== goalX && y % 2 === 0) x += Math.sign(goalX - x);
        else if (y !== goalY && x % 2 === 0) y += Math.sign(goalY - y);
        else if (x !== goalX) y += y === 1 ? 1 : -1;
        else if (y !== goalY) x += x === 1 ? 1 : -1;
        if (!y && x % 2 === 0) {
          const i = crates.indexOf(x);
          if (open[i]) f.answer(i);
          else y = goalY = 1;
        }
      },
      paint(g) {
        for (let r = 0; r < 5; r++)
          for (let j = 0; j < 5; j++) {
            const wall = r % 2 && j % 2;
            slab(g, X(j) - 63, Y(r) - 68, 126, 135, wall ? "#526285" : "#1c2944");
            if (wall) slab(g, X(j) - 57, Y(r) - 62, 114, 94, "#8498b3");
          }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          if (open[i]) f.item(g, i, 70);
          else {
            slab(g, p.x - 60, p.y - 58, 120, 116, "#b96c33");
            for (let k = -1; k <= 1; k += 2)
              line(g, p.x - k * 48, p.y - 48, p.x + k * 48, p.y + 48, "#f5bd74", 14);
            if (f.cursor === i || (c.hintOn && f.correct === i)) ring(g, p.x, p.y, 68, "#ffd755");
            if (fuse && f.selected === i) {
              oval(g, p.x, p.y, 37, 37, "#192139");
              ring(g, p.x, p.y, 45, "#ff8848", fuse / 0.65);
            }
          }
        }
        runner(g, X(guard), Y(2) + 50, f.age, "#e95467");
        runner(g, X(x), Y(y) + 48, f.age);
      },
      auto(i) {
        for (let j = 0; j < f.spots.length; j++)
          if (!open[j]) {
            pick(j);
            return;
          }
        if (goalY === 0) return;
        const arrive = f.age + 0.21 * (Math.abs(crates[i] - x) + 1.5);
        if (Math.abs(crates[i] - (2 + 2 * Math.sin(arrive * 1.35))) > 1.1) pick(i);
      },
      debug: () => ({ x, y, guard, fuse, open }),
    };
  },
);
export const buscaminas = game(
  "buscaminas",
  "sonar-flags",
  "Campo de pistas",
  "Clue Field",
  "🚩",
  "Descubre pistas. Marca la palabra correcta con otro toque.",
  "Reveal clues. Tap the matching word again to flag it.",
  "night",
  4,
  (f, c) => {
    const revealed = [false, false, false, false];
    const clue = new Array<string>(16);
    function reveal(i: number) {
      if (i < 0) return;
      if (revealed[i]) {
        f.selected = i;
        f.answer(i);
        return;
      }
      revealed[i] = true;
      c.sfx("flip");
    }
    return {
      reset() {
        revealed.fill(false);
        for (let i = 0; i < f.spots.length; i++) f.at(i, 171 + 378 * (i % 2), 390 + 378 * Math.floor(i / 2));
        const q = f.spots[f.correct];
        for (let i = 0; i < 16; i++)
          clue[i] = String(
            Math.round(
              (Math.abs(171 + (i % 4) * 126 - q.x) + Math.abs(390 + Math.floor(i / 4) * 126 - q.y)) / 126,
            ),
          );
      },
      tap(p) {
        reveal(f.near(p, 100));
      },
      step() {},
      paint(g) {
        for (let i = 0; i < 16; i++) {
          const x = 171 + (i % 4) * 126,
            y = 390 + Math.floor(i / 4) * 126;
          if ((i % 4 === 0 || i % 4 === 3) && (i < 4 || i >= 12)) continue;
          slab(g, x - 59, y - 59, 118, 118, "#273855");
          txt(g, clue[i], x, y, { size: 42, color: clue[i] === "1" ? "#ffce71" : "#9abbd9" });
        }
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          slab(g, p.x - 61, p.y - 61, 122, 122, revealed[i] ? "#20766f" : "#4879ab");
          if (revealed[i]) f.item(g, i, 73);
          else {
            ring(g, p.x, p.y, 40, "#9eebff");
            line(g, p.x, p.y, p.x + 39 * Math.sin(f.age * 3), p.y + 39 * Math.cos(f.age * 3), "#cff", 5);
          }
          if (f.cursor === i || (c.hintOn && i === f.correct)) ring(g, p.x, p.y, 61, "#ffcf5b");
          if (f.selected === i) {
            line(g, p.x - 52, p.y - 35, p.x - 52, p.y - 121, "white");
            slab(g, p.x - 51, p.y - 122, 67, 38, "#fb5b65");
          }
        }
      },
      auto(i) {
        const hidden = revealed.indexOf(false);
        reveal(hidden >= 0 && hidden < f.spots.length ? hidden : i);
      },
      debug: () => ({ revealed, clue }),
    };
  },
);
