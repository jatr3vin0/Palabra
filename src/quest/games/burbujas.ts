import { setPiece } from "./scenery";
import { mission, onSurge, tier } from "./review";
import { card, rr, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";

const COL = ["#ff5d73", "#ffcf3f", "#3ec6ff", "#5bd66f", "#b07cff"];
const RAD = 36,
  TOP = 205,
  ROWH = 62,
  LINE = 640,
  MAXR = 7;
const colsOf = (r: number) => (r % 2 ? 9 : 10);
const cx = (r: number, c: number) => RAD + c * 72 + (r % 2) * RAD;
const cy = (r: number) => TOP + RAD + r * ROWH;
const nbrs = (r: number, c: number): Array<[number, number]> => {
  const o = r % 2 ? 1 : 0; // odd rows are shifted right by half a bubble
  return [
    [r, c - 1],
    [r, c + 1],
    [r - 1, c - 1 + o],
    [r - 1, c + o],
    [r + 1, c - 1 + o],
    [r + 1, c + o],
  ];
};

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
    const scenery = setPiece("burbujas");
    ctx.manualEnd = true;
    const rank = tier(ctx);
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
    const actions = ["explota", "congela", "cambia"];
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
    const level = (ctx as GameCtx & { level: number }).level;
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
            const gap =
              level % 3 === 1 ? Math.abs(x - 4) < 2 : level % 3 === 2 ? x % 3 === 0 : (x + r + level) % 4 === 0;
            return r === n - 1 && gap ? null : Math.floor(Math.random() * nColors());
          }),
        );
    };
    const reindex = () => {
      grid = grid.map((row, r) => {
        const want = colsOf(r);
        const out = row.slice(0, want);
        while (out.length < want) out.push(null);
        return out;
      });
    };
    fillRows(3 + Math.min(2, rank));
    function spawn() {
      const left = colorsLeft();
      loaded = left.length ? left[Math.floor(Math.random() * left.length)] : 0;
      if (!shots || (charge && shots % 2 === 0 && ctx.progress < ctx.goal)) {
        load();
      }
      target = (shots * 3 + stage) % 10;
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
    spawn();
    const descend = () => {
      // one new row appears at the top, everything else moves down a row
      grid.unshift(Array.from({ length: 10 }, () => Math.floor(Math.random() * nColors())));
      reindex();
    };
    const lowest = () => {
      for (let r = grid.length - 1; r >= 0; r--) if (grid[r].some((k) => k != null)) return r;
      return -1;
    };
    const check = () => {
      if (lowest() >= MAXR) {
        if (rescue) {
          rescue = false;
          ctx.fx.popup(360, 590, "¡rescate!", "#fff");
          ctx.sfx("good");
        } else ctx.hurt(360, LINE);
        grid.splice(Math.max(0, MAXR - 3), grid.length);
      }
      if (lowest() < 0) {
        grid.length = 0;
        stage++;
        ctx.extraCoins += 2;
        ctx.fx.confetti(720);
        ctx.sfx("win");
        fillRows(3 + Math.min(2, rank));
      }
      while (grid.length && grid[grid.length - 1].every((k) => k == null) && grid.length > 3) grid.pop();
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
    const attach = () => {
      // nearest empty cell to where the bubble stopped
      let best: [number, number] | null = null,
        bd = 1e9;
      for (let r = 0; r <= Math.min(MAXR + 1, grid.length); r++) {
        for (let c = 0; c < colsOf(r); c++) {
          if (grid[r]?.[c] != null) continue;
          const ok = r === 0 || nbrs(r, c).some(([a, b]) => grid[a]?.[b] != null);
          if (!ok) continue;
          const d = Math.hypot(cx(r, c) - shot.x, cy(r) - shot.y);
          if (d < bd) {
            bd = d;
            best = [r, c];
          }
        }
      }
      if (!best) return;
      const [r, c] = best;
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
      if (power === 1) freeze = 3;
      grid[r][c] = shot.k;
      if (c === target) {
        combo++;
        ctx.extraCoins++;
        score += combo * 300;
        ctx.fx.popup(360, 539, "¡precisión! ×" + combo, "#fff");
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
      if (power === 0 || (charge === 1 && shots % 2 === 0))
        for (const [a, b] of nbrs(r, c)) if (grid[a]?.[b] != null) seen.add(a + "," + b);
      if (seen.size >= (charge ? 2 : 3)) {
        hits++;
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
          ctx.fx.popup(360, 474, "rebote ×" + (bank + 1), "#fff");
        }
        for (const key of seen) {
          const [y, x] = key.split(",").map(Number);
          if (y === 0 && x === 4 && lock > 0) {
            lock--;
            score += 400;
            ctx.fx.burst(cx(y, x), cy(y), "#ffaf36", 31);
            continue;
          }
          popping.push({ x: cx(y, x), y: cy(y), k: grid[y][x]!, t: 0.35 });
          grid[y][x] = null;
        }
        ctx.sfx("pop");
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
        if (falling.length >= 3) {
          score += falling.length * 250;
          ctx.fx.popup(360, 540, "lluvia ×" + falling.length, "#fff");
          ctx.extraCoins++;
        }
      } else {
        streak = 0;
        ctx.sfx("tick");
      }
      check();
    };
    const fire = (to: { x: number; y: number }) => {
      if (!charge || phase !== "aim" || ctx.over) return;
      if (reload > 0) {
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
      shots++;
      phase = "fly";
      ctx.sfx("pop");
    };

    const select = (i: number) => {
      if (phase !== "aim" || charge || ctx.over || ctx.t - called < 0.45) return;
      charge = Number(rd.options[i] === rd.target);
      ctx.answer(!!charge, cardX(i), CY, rd.target);
      ctx.fx.burst(cardX(i), CY, charge ? "#5effeb" : "#ff7844", charge ? 38 + ctx.combo * 3 : 63);
      if (charge) ceiling = Math.min(22, ceiling + 3);
      else if (!ctx.over) load();
    };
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
        if (reload > 0 && (reload -= dt) <= 0 && queued) fire({ x: qx, y: qy });
        if (!charge && ctx.t - called < 4) return;
        freeze -= dt;
        if (freeze <= 0) {
          if (ceiling < 4 && Math.ceil(ceiling) !== Math.ceil(ceiling - dt)) ctx.sfx("tick");
          ceiling -= dt;
        }
        if (ceiling <= 0) {
          ceiling = tower ? Math.max(5, 13 - stage) : 17 - rank * 2;
          descend();
          check();
          ctx.sfx("tick");
        }
        if (phase !== "fly") return;
        const steps = 6;
        for (let i = 0; i < steps && phase === "fly"; i++) {
          shot.vx += (wind * dt) / steps;
          shot.x += (shot.vx * dt) / steps;
          shot.y += (shot.vy * dt) / steps;
          if (shot.x < RAD) {
            bank++;
            shot.x = RAD;
            shot.vx = Math.abs(shot.vx);
          }
          if (shot.x > 720 - RAD) {
            bank++;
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
              if (tower) {
                if (shots % 6 === 0) {
                  descend();
                  check();
                }
                if (!ctx.over) spawn();
              } else if (shots >= ctx.goal * 2 && hits >= 4) ctx.finish(ctx.progress >= ctx.goal);
              else if (shots >= ctx.goal * 3) ctx.finish(false);
              else spawn();
            }
          }
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        g.fillStyle = "rgba(10,40,90,.35)";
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
        g.beginPath();
        g.arc(cx(0, target), LINE - 22, 19, 0, 6.29);
        g.strokeStyle = "#fff8ac";
        g.lineWidth = 4;
        g.stroke();
        popping.forEach((p) => bub(g, p.x, p.y, p.k, Math.max(0, p.t / 0.35)));
        falling.forEach((f) => bub(g, f.x, f.y, f.k, 0.9));
        // cannon
        g.fillStyle = "#37425e";
        g.beginPath();
        g.arc(360, 720, 46, 0, 6.283);
        g.fill();
        if (phase === "aim") {
          const a = aiming
            ? Math.max(-2.95, Math.min(-0.19, Math.atan2(Math.min(-60, ctx.ptr.y - 700), ctx.ptr.x - 360)))
            : angle;
          g.strokeStyle = "rgba(255,255,255,.75)";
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
          g.lineTo(x, y);
          g.stroke();
          g.beginPath();
          g.arc(x, y, RAD - 3, 0, 6.284);
          g.strokeStyle = COL[loaded];
          g.stroke();
          g.setLineDash(solid);
          bub(g, 360, 700, loaded);
        }
        if (reload > 0) {
          g.strokeStyle = queued ? "#fff" : "#62ffc9";
          g.lineWidth = 7;
          g.beginPath();
          g.arc(360, 700, 58, -1.57, -1.57 + 6.28 * (1 - reload / 0.79));
          g.stroke();
        }
        if (phase === "fly") bub(g, shot.x, shot.y, shot.k);
        txt(
          g,
          "T" +
            stage +
            "   " +
            shots +
            "/" +
            ctx.goal * 2 +
            "   " +
            score +
            " pts   ↓" +
            Math.ceil(ceiling) +
            (wind ? (wind > 0 ? "   viento →" : "   ← viento") : ""),
          360,
          200,
          { size: 22, color: "#fff", stroke: "#10142a", sw: 5 },
        );
        if (!shots || tower)
          txt(g, tower ? (shots >= ctx.goal * 2 && hits >= 4 ? "salir ✓" : "torre ∞") : "torre ∞", 100, 693, {
            size: 26,
            color: "#ffdf7b",
            stroke: "#141f32",
            sw: 4,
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
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, CY, 96);
          }
        if (charge)
          txt(g, actions[Math.floor(shots / 2) % 3], 360, CY, {
            size: 25,
            color: "#fff",
            stroke: "#10142a",
            sw: 5,
          });
      },
      down(p) {
        if (ctx.over) return;
        if (p.y > 656 && p.y < 728 && p.x < 178) {
          if (!shots && !tower) {
            tower = true;
            lock = 3;
            ctx.sfx("win");
          } else if (tower && shots >= ctx.goal * 2 && hits >= 4) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (!charge) {
          if (Math.abs(p.y - CY) <= 77) for (let i = 0; i < 3; i++) if (Math.abs(p.x - cardX(i)) < 80) select(i);
          return;
        }
        if (phase === "aim") aiming = true;
      },
      up(p) {
        if (aiming) {
          aiming = false;
          fire(p);
        }
      },
      hint() {
        ctx.sfx("flip");
      },
      dir(d) {
        if (phase !== "aim") return;
        if (d === "left" || d === "right") {
          const step = d === "left" ? -1 : 1;
          if (charge) angle = Math.max(-2.95, Math.min(-0.19, angle + 0.055 * step));
          else rail = Math.max(0, Math.min(2, rail + step));
        } else trigger();
      },
      act: trigger,
      dbg: () => ({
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
        if (phase === "aim" && !charge)
          return ctx.t - called >= 4 ? { x: cardX(rd.options.indexOf(rd.target)), y: CY } : undefined;
        if (phase === "aim" && reload <= 0) {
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
        return undefined;
      },
    };
  },
});
