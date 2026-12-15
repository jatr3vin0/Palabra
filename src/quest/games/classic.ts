/**
 * 90s-classic mechanics, rebuilt for Spanish: a Mario-style platformer (a new "world" every time you play)
 * and a Pac-Man-style maze chase. Vector art only; every question is still a word the child must find.
 */
import { backdrop, lin, person, pilgrimLook, rr, shuffle } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 25 ─ COMECOCOS: Pac-Man-style maze chase — eat the right word, dodge the ghosts ── */
export const comecocos: GameDef = {
  id: "comecocos",
  mechanic: "maze-chase",
  name: { es: "Comecocos de Palabras", en: "Word Chomp" },
  icon: "👻",
  howto: {
    es: "Come la palabra correcta y escapa de los fantasmas.",
    en: "Run the maze. Eat only the right word and escape the ghosts.",
  },
  goal: 8,
  theme: "night",
  dpad: true,
  swipe: true,
  repeat: false,
  make(ctx) {
    const N = 11,
      CS = 50,
      X0 = 85,
      Y0 = 215;
    type Dir4 = [number, number];
    const DIRS: Dir4[] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    const open: boolean[][] = [];
    const gen = () => {
      for (let r = 0; r < N; r++) open[r] = Array(N).fill(false);
      const seen = new Set<string>();
      const stack: Array<[number, number]> = [[1, 1]];
      open[1][1] = true;
      seen.add("1,1");
      while (stack.length) {
        const [c, r] = stack[stack.length - 1];
        const nb = DIRS.map(([dx, dy]) => [c + dx * 2, r + dy * 2, dx, dy] as const).filter(
          ([x, y]) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && !seen.has(`${x},${y}`),
        );
        if (!nb.length) {
          stack.pop();
          continue;
        }
        const [x, y, dx, dy] = nb[Math.floor(Math.random() * nb.length)];
        open[r + dy][c + dx] = true;
        open[y][x] = true;
        seen.add(`${x},${y}`);
        stack.push([x, y]);
      }
      // knock out walls so the maze has loops to run around
      for (let k = 0; k < 14; k++) {
        const c = 1 + Math.floor(Math.random() * (N - 2)),
          r = 1 + Math.floor(Math.random() * (N - 2));
        if (!open[r][c] && ((open[r][c - 1] && open[r][c + 1]) || (open[r - 1][c] && open[r + 1][c])))
          open[r][c] = true;
      }
    };
    gen();
    type Ent = { c: number; r: number; nc: number; nr: number; t: number; dir: Dir4 };
    const ok = (c: number, r: number) => r >= 0 && r < N && c >= 0 && c < N && open[r][c];
    const mk = (c: number, r: number): Ent => ({ c, r, nc: c, nr: r, t: 0, dir: [0, 0] });
    const home = { c: 1, r: N - 2 };
    const P = mk(home.c, home.r);
    let want: Dir4 = [0, 0],
      inv = 0,
      reverse = false;
    const ghostHomes: Array<[number, number]> = [
      [N - 2, 1],
      [N - 2, N - 2],
      [1, 1],
    ];
    const cols = ["#ff6b6b", "#ff9ff3", "#48dbfb"];
    let ghosts: Ent[] = [];
    let rd!: Round,
      items: Array<{ w: Word; c: number; r: number; gone: boolean }> = [],
      pellets = new Set<number>(),
      wait = 0,
      freeze = 2.5,
      ghostFree = true;
    const bfs = (sc: number, sr: number, avoid: (c: number, r: number) => boolean = () => false) => {
      const d: number[][] = Array.from({ length: N }, () => Array(N).fill(-1)),
        from = new Map<string, [number, number]>();
      d[sr][sc] = 0;
      const q: Array<[number, number]> = [[sc, sr]];
      for (let i = 0; i < q.length; i++) {
        const [c, r] = q[i];
        for (const [dx, dy] of DIRS) {
          const x = c + dx,
            y = r + dy;
          if (ok(x, y) && d[y][x] < 0 && !avoid(x, y)) {
            d[y][x] = d[r][c] + 1;
            from.set(`${x},${y}`, [c, r]);
            q.push([x, y]);
          }
        }
      }
      return { d, from };
    };
    const spawn = () => {
      rd = ctx.round(3);
      // Resume at a cell centre. Carrying the previous heading into a
      // fresh prompt could force an unwanted turn before the next input.
      Object.assign(P, mk(P.c, P.r));
      want = [0, 0];
      const { d } = bfs(P.c, P.r);
      const deg = (c: number, r: number) => DIRS.filter(([dx, dy]) => ok(c + dx, r + dy)).length;
      const far: Array<[number, number]> = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (d[r][c] >= 6) far.push([c, r]);
      items = [];
      // junctions and dead ends first; and EVERY word must stay reachable without stepping on another word
      for (let attempt = 0; attempt < 60; attempt++) {
        const preferred = far.filter(([c, r]) => deg(c, r) !== 2);
        const src = shuffle(attempt < 40 && preferred.length >= 4 ? preferred : far);
        const pick: Array<[number, number]> = [];
        for (const [c, r] of src) {
          if (pick.every(([a, b]) => Math.abs(a - c) + Math.abs(b - r) > 3)) pick.push([c, r]);
          if (pick.length === rd.options.length) break;
        }
        if (pick.length < rd.options.length) continue;
        const blocked = (c: number, r: number) => pick.some(([a, b]) => a === c && b === r);
        const good = pick.every(([c, r]) => {
          const dd = bfs(P.c, P.r, (x, y) => blocked(x, y) && !(x === c && y === r)).d;
          return dd[r][c] >= 0;
        });
        if (!good) continue;
        items = rd.options.map((w, i) => ({ w, c: pick[i][0], r: pick[i][1], gone: false }));
        break;
      }
      if (!items.length) {
        // In a long corridor, leave the named tile nearest the entrance.
        far.sort(([x, y], [u, v]) => d[y][x] - d[v][u]);
        let j = 1;
        items = rd.options.map((w) => {
          const [c, r] = far[w.id === rd.target.id ? 0 : Math.min(far.length - 1, 3 * j++)];
          return { w, c, r, gone: false };
        });
      }
      pellets = new Set();
      for (let r = 0; r < N; r++)
        for (let c = 0; c < N; c++)
          if (
            open[r][c] &&
            !(c === P.c && r === P.r) &&
            !items.some((i) => i.c === c && i.r === r) &&
            Math.random() < 0.7
          )
            pellets.add(r * N + c);
      // Keep the entry and every word clear at spawn, even after a corner finish.
      const n = Math.min(3, 1 + Math.floor((ctx.progress + ctx.goal - 8) / 5));
      freeze = 3.1 - 0.07 * (ctx.goal - 8);
      ghostFree = true;
      ghosts = ghostHomes
        .filter(([c, r]) => d[r][c] > 5 && items.every((it) => Math.abs(it.c - c) + Math.abs(it.r - r) > 2))
        .slice(0, n)
        .map(([c, r]) => mk(c, r));
    };
    spawn();
    const pos = (e: Ent) => ({
      x: X0 + (e.c + (e.nc - e.c) * e.t) * CS + CS / 2,
      y: Y0 + (e.r + (e.nr - e.r) * e.t) * CS + CS / 2,
    });
    const stepEnt = (e: Ent, dist: number, pick: (e: Ent) => Dir4) => {
      let left = dist;
      while (left > 0) {
        if (e.nc === e.c && e.nr === e.r) {
          const d = pick(e);
          if (!ok(e.c + d[0], e.r + d[1]) || (d[0] === 0 && d[1] === 0)) return;
          e.nc = e.c + d[0];
          e.nr = e.r + d[1];
          e.t = 0;
          e.dir = d;
        }
        const adv = Math.min(left, 1 - e.t);
        e.t += adv;
        left -= adv;
        if (e.t >= 1 - 1e-9) {
          e.c = e.nc;
          e.r = e.nr;
          e.t = 0;
          if (left <= 0) return;
        }
      }
    };
    return {
      update(dt) {
        if (ctx.over) return;
        dt *= ctx.speed;
        const hx = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
          hy = (ctx.held("down") ? 1 : 0) - (ctx.held("up") ? 1 : 0);
        if (hx || hy) want = hx ? [hx, 0] : [0, hy];
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) spawn();
          return;
        }
        inv = Math.max(0, inv - dt);
        // reversing mid-corridor is allowed (like the arcade original)
        if (
          (reverse || hx || hy) &&
          (P.nc !== P.c || P.nr !== P.r) &&
          want[0] === -P.dir[0] &&
          want[1] === -P.dir[1] &&
          (want[0] || want[1])
        ) {
          [P.c, P.nc] = [P.nc, P.c];
          [P.r, P.nr] = [P.nr, P.r];
          P.t = 1 - P.t;
          P.dir = want;
        }
        reverse = false;
        stepEnt(P, 4.2 * dt, (e) =>
          ok(e.c + want[0], e.r + want[1]) && (want[0] || want[1])
            ? want
            : ok(e.c + e.dir[0], e.r + e.dir[1])
              ? e.dir
              : [0, 0],
        );
        const pp = pos(P);
        if (pellets.delete(Math.round((pp.y - Y0 - CS / 2) / CS) * N + Math.round((pp.x - X0 - CS / 2) / CS))) {
          ctx.sfx("tick");
          ctx.fx.burst(pp.x, pp.y, "#92f4ff", 3);
        }
        for (const it of items) {
          const ix = X0 + it.c * CS + CS / 2,
            iy = Y0 + it.r * CS + CS / 2;
          if (it.gone || Math.hypot(pp.x - ix, pp.y - iy) > CS * 0.55) continue;
          it.gone = true;
          const good = it.w.id === rd.target.id;
          ctx.answer(good, ix, iy);
          if (good && !ctx.over) {
            items.forEach((o) => (o.gone = true));
            wait = 1.78;
            return;
          }
        }
        freeze = Math.max(0, freeze - dt);
        for (const gh of ghosts) {
          if (freeze <= 0)
            stepEnt(gh, 1.52 * dt, (e) => {
              const opts = DIRS.filter(
                ([dx, dy]) =>
                  ok(e.c + dx, e.r + dy) &&
                  !(
                    dx === -e.dir[0] &&
                    dy === -e.dir[1] &&
                    DIRS.filter(([x, y]) => ok(e.c + x, e.r + y)).length > 1
                  ),
              );
              if (!opts.length) return [-e.dir[0], -e.dir[1]] as Dir4;
              if (Math.random() < 0.35) {
                return opts.reduce((a, b) =>
                  Math.hypot(e.c + b[0] - P.c, e.r + b[1] - P.r) < Math.hypot(e.c + a[0] - P.c, e.r + a[1] - P.r)
                    ? b
                    : a,
                );
              }
              return opts[Math.floor(Math.random() * opts.length)];
            });
          const gp = pos(gh);
          if (freeze <= 0 && inv <= 0 && Math.hypot(gp.x - pp.x, gp.y - pp.y) < CS * 0.62) {
            if (ghostFree) {
              ghostFree = false;
              ctx.fx.burst(pp.x, pp.y, "#ffb55e", 16);
              ctx.sfx("bad");
            } // the first catch in a round is a warning
            else ctx.hurt(pp.x, pp.y);
            inv = 3;
            freeze = 1.8;
            ghosts.splice(ghosts.indexOf(gh), 1);
            break;
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        rr(g, X0 - 14, Y0 - 14, N * CS + 28, N * CS + 28, 26);
        g.fillStyle = "#100e30";
        g.fill();
        g.strokeStyle = "#6a5acd";
        g.lineWidth = 4;
        g.stroke();
        for (let r = 0; r < N; r++)
          for (let c = 0; c < N; c++) {
            const x = X0 + c * CS,
              y = Y0 + r * CS;
            if (!open[r][c]) {
              g.fillStyle = lin(g, x, y, x, y + CS, [
                [0, "#3b3a8c"],
                [1, "#24235f"],
              ]);
              g.beginPath();
              g.roundRect(x + 2, y + 2, CS - 4, CS - 4, 10);
              g.fill();
            }
          }
        g.fillStyle = "#ffe9a8";
        for (const k of pellets) {
          const c = k % N,
            r = Math.floor(k / N);
          g.beginPath();
          g.arc(X0 + c * CS + CS / 2, Y0 + r * CS + CS / 2, 4.5, 0, 6.283);
          g.fill();
        }
        for (const gh of ghosts) {
          const { x, y } = pos(gh),
            col = cols[ghosts.indexOf(gh) % 3];
          g.save();
          g.translate(x, y + 2);
          g.fillStyle = col;
          g.beginPath();
          g.arc(0, -4, 19, Math.PI, 0);
          g.lineTo(19, 18);
          for (let i = 0; i < 4; i++)
            (g.lineTo(19 - (i + 0.5) * 9.5, 12 + (i % 2 ? 0 : 7)), g.lineTo(19 - (i + 1) * 9.5, 18));
          g.closePath();
          g.fill();
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(-7, -5, 6, 0, 6.283);
          g.arc(7, -5, 6, 0, 6.283);
          g.fill();
          g.fillStyle = "#1d2a6b";
          g.beginPath();
          g.arc(-6 + gh.dir[0] * 2, -4 + gh.dir[1] * 2, 3, 0, 6.283);
          g.arc(8 + gh.dir[0] * 2, -4 + gh.dir[1] * 2, 3, 0, 6.283);
          g.fill();
          g.restore();
        }
        for (const it of items)
          if (!it.gone)
            ctx.item(g, it.w, rd.mode, X0 + it.c * CS + CS / 2, Y0 + it.r * CS + CS / 2, 58, {
              hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0,
            });
        const pp = pos(P);
        if (inv <= 0 || Math.floor(ctx.t * 12) % 2 === 0)
          person(g, pp.x, pp.y + 24, 0.4, look(), ctx.t, {
            walk: P.nc !== P.c || P.nr !== P.r ? 1 : 0,
            face: P.dir[0] || 1,
          });
      },
      hint() {
        ctx.sfx("flip");
      },
      dir(d) {
        reverse = true;
        want = d === "up" ? [0, -1] : d === "down" ? [0, 1] : d === "left" ? [-1, 0] : [1, 0];
      },
      dbg: () => ({
        c: P.c,
        r: P.r,
        nc: P.nc,
        nr: P.nr,
        t: +P.t.toFixed(2),
        want,
        target: rd.target.es,
        items: items.filter((i) => !i.gone).map((i) => [i.c, i.r, i.w.es]),
        ghosts: ghosts.map((q) => [q.c, q.r]),
      }),
      solve() {
        if (wait > 0) return;
        const t = items.find((i) => i.w.id === rd.target.id && !i.gone);
        if (!t) return;
        // Commit to a junction once a turn has been queued. Reversing each
        // frame when danger moves can leave the runner bouncing in one cell.
        const danger = (c: number, r: number) =>
          ghosts.some(
            (gh) => Math.abs(gh.c - c) + Math.abs(gh.r - r) <= 2 || Math.abs(gh.nc - c) + Math.abs(gh.nr - r) <= 1,
          );
        const wrong = (c: number, r: number) =>
          items.some((i) => !i.gone && i.w.id !== rd.target.id && i.c === c && i.r === r);
        let { d, from } = bfs(P.nc, P.nr, (c, r) => danger(c, r) || wrong(c, r));
        if (d[t.r][t.c] < 0) ({ d, from } = bfs(P.nc, P.nr, wrong));
        if (d[t.r][t.c] < 0) ({ d, from } = bfs(P.nc, P.nr));
        if (d[t.r][t.c] <= 0) return;
        let cur: [number, number] = [t.c, t.r];
        for (;;) {
          const f = from.get(`${cur[0]},${cur[1]}`);
          if (!f) break;
          if (f[0] === P.nc && f[1] === P.nr) break;
          cur = f;
        }
        if (cur[0] === P.c && cur[1] === P.r && P.t > 0) {
          const back = bfs(P.c, P.r, wrong).d[t.r][t.c];
          if (back < 0 || back >= d[t.r][t.c]) return;
        }
        want = [Math.sign(cur[0] - P.nc), Math.sign(cur[1] - P.nr)] as Dir4;
      },
    };
  },
};
