import { setPiece } from "./scenery";
import { art } from "./paint";
import { artPic } from "../art";
import { stage as glass } from "../stage";
import { mission, onSurge, tier } from "./review";
import { card, rr, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";

const COL = ["#ff5d73", "#ffcf3f", "#3ec6ff", "#5bd66f", "#b07cff"];
const RAD = 36,
  TOP = 205,
  ROWH = 62,
  LINE = 640,
  MAXR = 7;
export const burbujas: GameDef = mission({
  id: "burbujas",
  mechanic: "bubble-shooter",
  name: { es: "Burbujas de Palabras", en: "Word Bubbles" },
  icon: "🫧",
  howto: {
    es: "Apunta y junta tres burbujas iguales. La palabra correcta potencia el tiro.",
    en: "Aim and match three bubbles. The named bonus powers up your shot.",
  },
  goal: 12,
  theme: "water",
  make(ctx: GameCtx) {
    const scenery = setPiece("burbujas", Math.min(4, Math.floor(((ctx as GameCtx & { level: number }).level - 1) / 2)));
    ctx.manualEnd = true;
    const rank = tier(ctx);
    // Shift the lattice instead of slicing a ten-ball row down to nine.
    let parity = 0;
    const offset = (r: number) => (r + parity) % 2;
    const colsOf = (r: number) => (offset(r) ? 9 : 10);
    const cx = (r: number, c: number) => RAD + c * 72 + offset(r) * RAD;
    const cy = (r: number) => TOP + RAD + r * ROWH;
    const nbrs = (r: number, c: number): Array<[number, number]> => {
      const o = offset(r) ? 1 : 0; // narrow rows are shifted right by half a bubble
      return [
        [r, c - 1],
        [r, c + 1],
        [r - 1, c - 1 + o],
        [r - 1, c + o],
        [r + 1, c - 1 + o],
        [r + 1, c + o],
      ];
    };

    let aiming = false,
      reload = 0,
      queued = false,
      qx = 0,
      qy = 0,
      streak = 0,
      stage = 1;
    let tower = false,
      freeze = 0,
      lock = 0,
      target = 2,
      combo = 0;
    let anchorRow = 0,
      surge = 0,
      recoil = 0,
      miss = 0,
      finale = 0,
      dragLoad = false;
    const reef = Math.min(4, Math.floor(((ctx as GameCtx & { level: number }).level - 1) / 2));
    const ink = ["#72faff", "#ffc06d", "#a4ff92", "#e49fff", "#ff8e9d"][reef];
    const tide = ["#004054", "#55311c", "#064535", "#341563", "#570e38"][reef];
    const ring = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, w = 4) => {
      g.beginPath();
      g.arc(x, y, r, 0, 6.284);
      g.lineWidth = w;
      g.strokeStyle = color;
      g.stroke();
    };
    const dots = [4, 18],
      solid: number[] = [],
      warning = [14, 10];
    let grid: Array<Array<number | null>> = [];
    let rd!: Round,
      phase: "aim" | "fly" = "aim",
      shot = { x: 360, y: 700, vx: 0, vy: 0, k: 0 },
      loaded = 0,
      bank = 0,
      charge = 0,
      shots = 0,
      score = 0,
      hits = 0,
      rescue = true,
      ceiling = 17,
      wind = 0;
    const falling: Array<{ x: number; y: number; vy: number; k: number }> = [];
    const popping: Array<{ x: number; y: number; k: number; t: number }> = [];
    const cardX = (i: number) => 182 + i * 178,
      CY = 807;
    let rail = 1,
      called = 0,
      angle = -Math.PI / 2;
    const load = () => {
      called = ctx.t;
      charge = 0;
      rail = 1;
      rd = ctx.round(3);
    };
    const stamps = COL.map((col) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 144;
      const g = canvas.getContext("2d")!;
      g.scale(2, 2);
      const grad = g.createRadialGradient(22, 16, 2, 39, 41, 39);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, col);
      grad.addColorStop(0.79, col);
      grad.addColorStop(1, "#122649");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(36, 36, 34, 0, 6.284);
      g.fill();
      g.strokeStyle = "#ffffffa8";
      g.lineWidth = 3;
      g.stroke();
      g.beginPath();
      g.arc(37, 36, 26, 0.35, 1.6);
      g.stroke();
      return canvas;
    });
    function bub(g: CanvasRenderingContext2D, x: number, y: number, k: number, a = 1) {
      const ball = `ball${["red", "yellow", "blue", "green", "violet"][k % 5]}`;
      if (art(g, ball, x, y, glass.wide ? 88 : 57, { alpha: a })) return; // sideways the rows lie half a ball apart, so round balls of this size just touch
      g.globalAlpha = a;
      g.drawImage(stamps[k], x - RAD, y - RAD, 72, 72);
      g.globalAlpha = 1;
    }
    const nColors = () => (rank > 1 ? 5 : rank ? 4 : 3);
    const fillRows = (n: number) => {
      // Archways, teeth and diagonal seams change which clusters can be banked off the walls.
      for (let r = 0; r < n; r++)
        grid.push(
          Array.from({ length: colsOf(r) }, (_, x) => {
            const col = x + offset(r) * 0.5;
            // Cut channels down from a continuous roof. Keep the first tier accessible.
            if (
              r > 0 &&
              (reef === 0
                ? r === n - 1 && Math.abs(col - 4.5) < 1.8
                : reef === 1
                  ? Math.floor(col + stage) % 4 === 0
                  : reef === 2
                    ? Math.abs(col - 4.5) < r * 0.55
                    : reef === 3
                      ? (x + Math.floor(r / 2) + stage) % 4 === 1
                      : (r >= 2 && (Math.abs(col - 4.5) < 1 || col < 1.1 || col > 7.9)) ||
                        (r === 1 && Math.abs(col - 4.5) > 1.9))
            )
              return null;
            return Math.random() < 0.48 && r && grid[r - 1]?.[x] != null
              ? grid[r - 1][x]
              : Math.floor(Math.random() * nColors());
          }),
        );
    };
    fillRows(3 + Math.min(2, rank));
    function tether() {
      anchorRow = 0;
      let priority = -Infinity;
      for (let y = 0; y < grid.length; y++)
        for (let x = 0; x < grid[y].length; x++) {
          if (grid[y][x] == null) continue;
          const value = cy(y) - Math.abs(cx(y, x) - (150 + ((shots * 209 + stage * 101) % 420))) * 0.4;
          if (value > priority) {
            priority = value;
            anchorRow = y;
            target = x;
          }
        }
    }
    function spawn() {
      const left = colorsLeft();
      loaded = left.length ? left[Math.floor(Math.random() * left.length)] : 0;
      if (!shots || (charge && shots % 2 === 0 && ctx.progress < ctx.goal)) {
        load();
      }
      tether();
      angle = -Math.PI / 2;
      bank = 0;
      phase = "aim";
      aiming = false;
      wind = rank >= 2 ? (shots % 2 ? -120 : 120) : 0;
    }
    const colorsLeft = () => {
      const s = new Set<number>();
      grid.forEach((row) =>
        row.forEach((k) => {
          if (k != null) s.add(k);
        }),
      );
      return [...s];
    };
    let limit = ctx.goal * 3;
    spawn();
    const descend = () => {
      // one new row appears at the top, everything else moves down a row
      parity ^= 1;
      ctx.sfx("gear", { vol: 0.55 });
      grid.unshift(Array.from({ length: colsOf(0) }, () => Math.floor(Math.random() * nColors())));
    };
    const lowest = () => {
      for (let r = grid.length - 1; r >= 0; r--) if (grid[r].some((k) => k != null)) return r;
      return -1;
    };
    const check = () => {
      if (lowest() >= MAXR) {
        if (rescue) {
          rescue = false;
          ctx.sfx("guard");
          ctx.fx.burst(360, 590, ink, 52);
        } else ctx.hurt(360, LINE);
        grid.splice(Math.max(0, MAXR - 3), grid.length);
      }
      if (lowest() < 0) {
        grid.length = 0;
        stage++;
        ctx.extraCoins += 2;
        ctx.fx.confetti(720);
        ctx.sfx("coins");
        fillRows(3 + Math.min(2, rank));
      }
      while (grid.length && grid[grid.length - 1].every((k) => k == null) && grid.length > 3) grid.pop();
      tether();
    };
    onSurge(ctx, () => {
      const r = lowest();
      if (r < 0) return;
      for (let i = 0; i < grid[r].length; i++) {
        const k = grid[r][i];
        if (k == null) continue;
        falling.push({ x: cx(r, i), y: cy(r), vy: 0, k });
        grid[r][i] = null;
      }
      check();
    });
    function socket(x: number, y: number) {
      let index = -1,
        dist = Infinity;
      for (let r = 0; r <= Math.min(MAXR + 1, grid.length); r++) {
        const dy = cy(r) - y;
        if (dy * dy > dist) continue;
        for (let c = 0; c < colsOf(r); c++) {
          if (grid[r]?.[c] != null) continue;
          const dx = cx(r, c) - x,
            d = dx * dx + dy * dy;
          if (d >= dist) continue;
          const k = c + offset(r);
          if (
            r &&
            grid[r]?.[c - 1] == null &&
            grid[r]?.[c + 1] == null &&
            grid[r - 1]?.[k - 1] == null &&
            grid[r - 1]?.[k] == null &&
            grid[r + 1]?.[k - 1] == null &&
            grid[r + 1]?.[k] == null
          )
            continue;
          index = 10 * r + c;
          dist = d;
        }
      }
      return index;
    }
    const attach = () => {
      // nearest empty cell to where the bubble stopped
      const best = socket(shot.x, shot.y);
      if (best < 0) {
        check();
        return;
      }
      const r = Math.floor(best / 10),
        c = best % 10;
      while (grid.length <= r) grid.push(Array.from({ length: colsOf(grid.length) }, () => null));
      const power = charge ? Math.floor((shots - 1) / 2) % 3 : -1;
      if (power === 2) {
        for (const [a, b] of nbrs(r, c)) {
          const color = grid[a]?.[b];
          if (color != null) {
            shot.k = color;
            break;
          }
        }
      }
      if (power === 1) {
        freeze = 3;
        ctx.sfx("glass", { vol: 0.42 });
      } else if (power === 2) ctx.sfx("magic", { vol: 0.4 });
      grid[r][c] = shot.k;
      const direct = Math.hypot(cx(r, c) - cx(anchorRow, target), cy(r) - cy(anchorRow)) < 84;
      if (direct || bank) {
        combo++;
        ctx.sfx("flip", { vol: 0.5, pitch: Math.min(7, combo) });
        ctx.extraCoins++;
        score += combo * 300;
        surge = 0.62;
        // Break the connecting strand above the hit and let unsupported clusters fall.
        const ax = direct ? target : c,
          ay = direct ? anchorRow : r;
        for (let y = Math.max(0, ay - 1); y >= Math.max(0, ay - 1 - bank); y--) {
          for (let x = 0; x < grid[y].length; x++) {
            const k = grid[y][x];
            if (k == null || (lock && y === 0 && x === 4) || (r === y && c === x)) continue;
            if (Math.abs(cx(y, x) - cx(ay, ax)) < 85 + Math.min(2, bank) * 27) {
              popping.push({ x: cx(y, x), y: cy(y), k, t: 0.35 });
              grid[y][x] = null;
              ctx.fx.burst(cx(y, x), cy(y), ink, 13);
            }
          }
        }
      } else combo = 0;
      // pop a same-colour cluster of 3+
      const seen = new Set<string>(),
        st: Array<[number, number]> = [[r, c]];
      seen.add(r + "," + c);
      while (st.length) {
        const [y, x] = st.pop()!;
        for (const [a, b] of nbrs(y, x))
          if (grid[a]?.[b] === shot.k && !seen.has(a + "," + b)) {
            seen.add(a + "," + b);
            st.push([a, b]);
          }
      }
      if (direct || bank || power === 0 || (charge === 1 && shots % 2 === 0))
        for (const [a, b] of nbrs(r, c)) if (grid[a]?.[b] != null) seen.add(a + "," + b);
      if (direct || bank || seen.size >= (charge ? 2 : 3)) {
        hits++;
        ctx.sfx(seen.size > 4 ? "popbig" : "soft", { pan: shot.x / 360 - 1, vol: 0.65 });
        streak++;
        if (streak % 4 === 0) {
          rescue = true;
          ceiling += 2;
          ctx.extraCoins++;
        }
        score += seen.size * (bank + 1) * 100;
        ctx.fx.burst(shot.x, shot.y, "#6effcb", 32);
        if (bank) {
          ctx.extraCoins += bank;
          ctx.fx.burst(shot.x, shot.y, "#ffd369", 34);
        }
        for (const key of seen) {
          const [y, x] = key.split(",").map(Number);
          if (y === 0 && x === 4 && lock > 0) {
            lock--;
            ctx.sfx(lock ? "metal" : "key");
            score += 400;
            ctx.fx.burst(cx(y, x), cy(y), "#ffaf36", 31);
            continue;
          }
          popping.push({ x: cx(y, x), y: cy(y), k: grid[y][x]!, t: 0.35 });
          grid[y][x] = null;
        }
        const priorFalls = falling.length;
        // whatever is no longer connected to the ceiling falls
        const keep = new Set<string>(),
          q: Array<[number, number]> = [];
        grid[0]?.forEach((k, x) => {
          if (k != null) {
            keep.add("0," + x);
            q.push([0, x]);
          }
        });
        while (q.length) {
          const [y, x] = q.pop()!;
          for (const [a, b] of nbrs(y, x))
            if (grid[a]?.[b] != null && !keep.has(a + "," + b)) {
              keep.add(a + "," + b);
              q.push([a, b]);
            }
        }
        grid.forEach((row, y) =>
          row.forEach((k, x) => {
            if (k != null && !keep.has(y + "," + x)) {
              falling.push({ x: cx(y, x), y: cy(y), vy: 0, k });
              row[x] = null;
            }
          }),
        );
        const detached = falling.length - priorFalls;
        if (detached) ctx.sfx("splash", { vol: Math.min(0.7, 0.3 + detached * 0.05) });
        if (detached >= 3) {
          score += detached * 250;
          ctx.fx.confetti(720);
          ctx.extraCoins++;
        }
      } else {
        streak = 0;
        ctx.sfx("tick");
      }
      check();
    };
    const fire = (to: { x: number; y: number }) => {
      if (!charge || ctx.over || finale > 0) return;
      if (phase === "fly" && shots % 2 === 0) return;
      if (reload > 0 || phase === "fly") {
        queued = true;
        qx = to.x;
        qy = to.y;
        return;
      }
      let dx = to.x - 360,
        dy = to.y - 700;
      if (dy > -60) dy = -60; // always up
      const a = Math.atan2(dy, dx),
        cl = Math.max(-2.95, Math.min(-0.19, a));
      shot = { x: 360, y: 700, vx: Math.cos(cl) * 1500, vy: Math.sin(cl) * 1500, k: loaded };
      queued = false;
      recoil = 0.24;
      shots++;
      phase = "fly";
      ctx.sfx("pop");
    };

    const select = (i: number) => {
      if (phase !== "aim" || charge || ctx.over) return;
      charge = Number(rd.options[i] === rd.target);
      ctx.answer(!!charge, cardX(i), CY, rd.target);
      ctx.fx.burst(cardX(i), CY, charge ? "#5effeb" : "#ff7844", charge ? 38 + ctx.combo * 3 : 63);
      if (charge) ceiling = Math.min(22, ceiling + 3);
      else if (!ctx.over) {
        miss = 0.6;
        load();
      }
    };
    function plan() {
      // aim at the lowest bubble of the loaded colour (else the lowest bubble)
      let best: { x: number; y: number } | null = null;
      grid.forEach((row, r) =>
        row.forEach((k, c) => {
          if (k === loaded && (!best || cy(r) > best.y)) best = { x: cx(r, c), y: cy(r) };
        }),
      );
      if (!best)
        grid.forEach((row, r) =>
          row.forEach((k, c) => {
            if (k != null && (!best || cy(r) > best.y)) best = { x: cx(r, c), y: cy(r) };
          }),
        );
      return best ?? { x: 360, y: 300 };
    }
    const trigger = () =>
      charge ? fire({ x: 360 + 600 * Math.cos(angle), y: 700 + 600 * Math.sin(angle) }) : select(rail);
    return {
      update(dt) {
        for (const p of popping) p.t -= dt;
        while (popping.length && popping[0].t <= 0) popping.shift();
        for (const f of falling) {
          f.vy += 1800 * dt;
          f.y += f.vy * dt;
        }
        while (falling.length && falling[0].y > 1100) falling.shift();
        if (ctx.over) return;
        surge = Math.max(0, surge - dt);
        miss = Math.max(0, miss - dt);
        recoil = Math.max(0, recoil - dt);
        if (finale > 0) {
          if ((finale -= dt) <= 0) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (reload > 0 && (reload -= dt) <= 0 && queued) fire({ x: qx, y: qy });
        if (!charge) return;
        freeze -= dt;
        if (freeze <= 0) {
          const less = dt * ctx.calm;
          if (ceiling < 4 && Math.ceil(ceiling) !== Math.ceil(ceiling - less)) ctx.sfx("clock", { vol: 0.4 });
          ceiling -= less;
        }
        if (ceiling <= 0) {
          ceiling = tower ? Math.max(5, 13 - stage) : 17 - rank * 2;
          descend();
          check();
        }
        if (phase !== "fly") return;
        const steps = 6;
        for (let i = 0; i < steps && phase === "fly"; i++) {
          shot.vx += (wind * dt) / steps;
          shot.x += (shot.vx * dt) / steps;
          shot.y += (shot.vy * dt) / steps;
          if (shot.x < RAD) {
            bank++;
            ctx.sfx("jump", { vol: 0.4, pan: -0.85 });
            shot.x = RAD;
            shot.vx = Math.abs(shot.vx);
          }
          if (shot.x > 720 - RAD) {
            bank++;
            ctx.sfx("jump", { vol: 0.4, pan: 0.85 });
            shot.x = 720 - RAD;
            shot.vx = -Math.abs(shot.vx);
          }
          let hit = shot.y <= TOP + RAD;
          if (!hit)
            for (let r = 0; r < grid.length && !hit; r++)
              for (let c = 0; c < grid[r].length; c++)
                if (grid[r][c] != null && Math.hypot(cx(r, c) - shot.x, cy(r) - shot.y) < RAD * 1.75) {
                  hit = true;
                  break;
                }
          if (hit) {
            reload = 0.79;
            attach();
            if (!ctx.over) {
              if (!tower && shots >= ctx.goal && shots < ctx.goal * 2 && shots % 6 === 0 && lowest() < MAXR - 1) {
                descend();
                check();
              }
              if (tower) {
                if (shots % 6 === 0) {
                  descend();
                  check();
                }
                if (!ctx.over) spawn();
              } else if (shots >= ctx.goal * 2 && hits >= 4 && ctx.progress >= ctx.goal) {
                phase = "aim";
                finale = 1.15;
                ctx.fx.confetti(720);
                ctx.sfx("wave");
                for (let r = 0; r < grid.length; r++)
                  for (let x = 0; x < grid[r].length; x++) {
                    const k = grid[r][x];
                    if (k == null) continue;
                    falling.push({ x: cx(r, x), y: cy(r), vy: -140 - r * 32, k });
                    grid[r][x] = null;
                  }
              } else if (shots >= limit) {
                // Out of bubbles: a heart buys another eight.
                limit = shots + 8;
                ctx.hurt(360, LINE);
                if (!ctx.over) spawn();
              } else spawn();
            }
          }
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        g.fillStyle = tide + "bd";
        const painted = !!artPic("bg/deep");
        for (let i = 0; !painted && i < 14; i++) {
          const x = i * 54;
          g.beginPath();
          g.moveTo(x, 640);
          g.quadraticCurveTo(x + 42, 520, x + 20 * Math.sin(ctx.t + i), 450 + 82 * Math.sin(i * 43));
          g.lineTo(x + 25, 640);
          g.fill();
        }
        g.fillStyle = tide + (painted ? "3a" : "88");
        rr(g, 0, TOP - 6, 720, LINE - TOP + 56, 0);
        g.fill();
        g.strokeStyle = "rgba(255,90,90,.8)";
        g.lineWidth = 4;
        g.setLineDash(warning);
        g.beginPath();
        g.moveTo(0, LINE);
        g.lineTo(720, LINE);
        g.stroke();
        g.setLineDash(solid);
        for (let r = 0; r < grid.length; r++)
          for (let c = 0; c < grid[r].length; c++) {
            const k = grid[r][c];
            if (k != null) bub(g, cx(r, c), cy(r), k);
          }
        if (lock > 0 && grid[0]?.[4] != null) {
          g.beginPath();
          g.arc(cx(0, 4), cy(0), 34, 0, 6.29);
          g.strokeStyle = "#ffe362";
          g.lineWidth = 5;
          g.stroke();
          txt(g, String(lock), cx(0, 4), cy(0), { size: 23, color: "#fff", stroke: "#121939", sw: 5 });
        }
        if (!finale && grid[anchorRow]?.[target] != null) {
          const x = cx(anchorRow, target),
            y = cy(anchorRow);
          ring(g, x, y, 32, "#112041", 9);
          ring(g, x, y, 32, ink, 5);
          ring(g, x, y, 36 + 4 * Math.sin(7 * ctx.t), "#ffffd7", 3);
          txt(g, "✦", x, y, { size: 40, color: "#fffbc2", stroke: "#242148", sw: 5 });
        }
        if (surge > 0) ring(g, shot.x, shot.y, 55 + (0.62 - surge) * 440, ink, 12 * surge);
        if (miss > 0) ring(g, 360, 700, 55 + (0.6 - miss) * 175, "#ff4b37", 16 * miss);
        popping.forEach((p) => bub(g, p.x, p.y, p.k, Math.max(0, p.t / 0.35)));
        falling.forEach((f) => bub(g, f.x, f.y, f.k, 0.9));
        if (finale > 0) return;
        const a = aiming
          ? Math.max(-2.95, Math.min(-0.19, Math.atan2(Math.min(-60, ctx.ptr.y - 700), ctx.ptr.x - 360)))
          : angle;
        g.save();
        g.translate(360, 700 + recoil * 66);
        g.rotate(a + Math.PI / 2);
        if (!art(g, "cannon", 0, 26, 176)) for (const side of [-1, 1]) {
          g.fillStyle = "#102637";
          rr(g, side * 55 - 18, -54, 36, 99, 16);
          g.fill();
          g.fillStyle = charge ? ink : "#818fb1";
          rr(g, side * 55 - 11, -51, 22, 49, 10);
          g.fill();
        }
        g.restore();
        ring(g, 360, 700, 40, charge ? ink : "#263858", 8);
        if (phase === "aim") {
          g.strokeStyle = charge ? ink : "#ffffff66";
          g.lineWidth = 5;
          g.setLineDash(dots);
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(360, 700);
          let x = 360,
            y = 700,
            vx = Math.cos(a) * 14,
            vy = Math.sin(a) * 14;
          path: for (let i = 0; i < 185; i++) {
            vx += wind * (14 / 1500) ** 2;
            x += vx;
            y += vy;
            if (x < RAD || x > 720 - RAD) {
              x = Math.max(RAD, Math.min(720 - RAD, x));
              g.lineTo(x, y);
              vx = -vx;
            }
            if (y <= TOP + RAD) break;
            for (let r = 0; r < grid.length; r++) {
              if (Math.abs(cy(r) - y) > RAD * 2) continue;
              for (let c = 0; c < grid[r].length; c++)
                if (grid[r][c] != null && Math.hypot(cx(r, c) - x, cy(r) - y) < RAD * 1.75) break path;
            }
          }
          const landing = socket(x, y);
          if (landing >= 0) {
            const row = Math.floor(landing / 10);
            x = cx(row, landing % 10);
            y = cy(row);
          }
          g.lineTo(x, y);
          g.stroke();
          g.beginPath();
          g.arc(x, y, RAD - 3, 0, 6.284);
          g.strokeStyle = COL[loaded];
          g.stroke();
          g.setLineDash(solid);
          bub(g, 360, 700, loaded);
          if (charge) {
            ring(g, x, y, 29, "#fff", 3);
            if (rd.target.emoji) ctx.item(g, rd.target, "w2p", 360, 700, 44);
            for (let j = 0; j < 2; j++) ring(g, 446 + j * 39, 697, 10, j < 2 - (shots % 2) ? ink : "#384461", 9);
          }
        }
        if (reload > 0) {
          g.strokeStyle = queued ? "#fff" : "#62ffc9";
          g.lineWidth = 7;
          g.beginPath();
          g.arc(360, 700, 58, -1.57, -1.57 + 6.28 * (1 - reload / 0.79));
          g.stroke();
        }
        if (phase === "fly") bub(g, shot.x, shot.y, shot.k);
        g.fillStyle = freeze > 0 ? "#98eaff" : ceiling < 5 ? "#ff5938" : ink;
        rr(g, 34, 183, 652 * Math.min(1, ceiling / 22), 10, 5);
        g.fill();
        txt(g, "✦ " + score, 584, 697, { size: 26, color: ink, stroke: "#10142a", sw: 4 });
        if (wind) txt(g, wind > 0 ? "→" : "←", 670, 600, { size: 46, color: ink, stroke: "#141f32", sw: 5 });
        if (!shots || tower)
          txt(g, tower && shots >= ctx.goal * 2 && hits >= 4 ? "✓" : "∞", 95, 690, {
            size: 48,
            color: tower ? "#ffda58" : ink,
            stroke: "#10142a",
            sw: 5,
          });
        if (!charge && phase === "aim")
          for (let i = 0; i < 3; i++) {
            const w = rd.options[i],
              x = cardX(i);
            card(g, x - 80, CY - 77, 160, 154, {
              r: 64,
              fill: "#fff",
              fill2: rail === i ? "#ffc148" : "#8cecfa",
              glow: w === rd.target && ctx.hintOn ? "#fb3" : undefined,
            });
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, CY, 108, { box: 155, hl: +(ctx.hintOn && w === rd.target) });
          }
        if (charge) {
          const power = Math.floor((shots - Number(phase === "fly")) / 2) % 3;
          txt(g, power === 0 ? "✹" : power === 1 ? "❄" : "◈", 564, 819, {
            size: 52,
            color: ink,
            stroke: "#141f32",
            sw: 5,
          });
          for (let j = 0; j < 3; j++)
            txt(g, "⌃", 135, 858 - 31 * j - 10 * Math.sin(ctx.t * 6), {
              size: 35,
              color: ink,
              stroke: "#141f32",
              sw: 3,
            });
        }
      },
      down(p) {
        if (ctx.over) return;
        if ((!shots || tower) && p.y > 656 && p.y < 728 && p.x < 178) {
          if (!shots && !tower) {
            tower = true;
            lock = 3;
            ctx.sfx("lock");
          } else if (tower && shots >= ctx.goal * 2 && hits >= 4) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (!charge) {
          if (Math.abs(p.y - CY) <= 77)
            for (let i = 0; i < 3; i++)
              if (Math.abs(p.x - cardX(i)) < 80) {
                select(i);
                dragLoad = !!charge;
                aiming = dragLoad;
              }
          return;
        }
        if (phase === "aim" || shots % 2) aiming = true;
      },
      up(p) {
        if (aiming) {
          aiming = false;
          if (!dragLoad || p.y < 640) fire(p);
          dragLoad = false;
        }
      },
      hint() {
        ctx.sfx("flip");
      },
      dir(d) {
        if (phase !== "aim" && !(shots % 2)) return;
        if (d === "left" || d === "right") {
          const step = d === "left" ? -1 : 1;
          if (charge) angle = Math.max(-2.95, Math.min(-0.19, angle + 0.055 * step));
          else rail = Math.max(0, Math.min(2, rail + step));
        } else trigger();
      },
      act: trigger,
      dbg: () => ({
        plan,
        phase,
        charge,
        rail,
        angle,
        age: ctx.t - called,
        shots,
        stage,
        reload,
        hits,
        rows: grid.length,
        target: rd.target.es,
      }),
      solve() {
        if (phase === "aim" && !charge) {
          if (ctx.t - called >= 4) select(rd.options.indexOf(rd.target));
          return;
        }
        if (phase === "aim" && reload <= 0) {
          fire(plan());
        }
        return undefined;
      },
    };
  },
});
