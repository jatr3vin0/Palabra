/**
 * 90s-classic mechanics, rebuilt for Spanish: a Mario-style platformer (a new "world" every time you play)
 * and a Pac-Man-style maze chase. Vector art only; every question is still a word the child must find.
 */
import { backdrop, card, clamp, cloud, emoji, hills, lin, person, pilgrimLook, rng, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { PAL } from "../draw";
import { S } from "../store";
import type { Word } from "../words";
import { dist } from "./kit";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 24 ─ AVENTURA: run, jump and bump the “?” block that holds your word ─────── */
const WORLDS = ["meadow", "desert", "water", "sunset", "castle", "night", "snow", "cave"] as const;
const WORLD_NAMES = ["La Pradera", "El Desierto", "El Lago", "El Atardecer", "El Castillo", "La Noche", "La Nieve", "La Cueva"];

export const aventura: GameDef = {
  id: "aventura", mechanic: "platformer", name: { es: "Aventura del Peregrino", en: "Pilgrim's Adventure" }, icon: "🍄",
  howto: { es: "Corre y salta. Golpea desde abajo el bloque con la palabra correcta. Salta sobre los bichos.", en: "Run and jump. Bump the block with the right word from below. Jump on the critters." },
  goal: 6, theme: "meadow", dpad: true, repeat: false,
  make(ctx) {
    // one NEW level per play: world and difficulty climb with every game played
    const lv = Math.min(24, 1 + (S().plays["aventura"] ?? 0));
    const wi = Math.floor((lv - 1) / 3) % WORLDS.length, sub = ((lv - 1) % 3) + 1;
    const GY = 700, PW = 40, PH = 86, SX = 340, JV = 1010, GRAV = 2650, RUN = 340;
    const rnd = rng(lv * 7919 + 13);
    const QSP = 760;
    type Blk = { x: number; w?: Word; hit: number; used: boolean };
    type Gap = { x0: number; x1: number };
    type En = { x: number; x0: number; x1: number; dir: number; dead: number };
    const qx = (i: number) => 900 + i * QSP;
    const gaps: Gap[] = [];
    const ens: En[] = [];
    const gapW = 120 + Math.min(lv, 10) * 8;
    for (let i = 0; i < ctx.goal; i++) {
      const base = qx(i);
      if (lv >= 2 && i >= 1 && rnd() < 0.45 + lv * 0.03) gaps.push({ x0: base - 420, x1: base - 420 + gapW });
      const ne = Math.min(1 + Math.floor(lv / 3), 3);
      for (let k = 0; k < ne; k++) if (rnd() < 0.5 + lv * 0.03) { const ex = base - 330 + k * 150 + rnd() * 40; ens.push({ x: ex, x0: ex - 70, x1: ex + 70, dir: rnd() < 0.5 ? -1 : 1, dead: 0 }); }
    }
    const overGap = (x: number) => gaps.some((g) => x > g.x0 + 6 && x < g.x1 - 6);
    const solid = (x: number) => !gaps.some((g) => x > g.x0 + 18 && x < g.x1 - 18);
    for (const e of ens) if (!solid(e.x) || gaps.some((g) => e.x1 > g.x0 - 20 && e.x0 < g.x1 + 20)) e.dead = -1; // enemies stay on safe ground
    const P = { x: 200, y: GY, vx: 0, vy: 0, on: true, face: 1, inv: 0, run: 0 };
    let cam = 0, qi = 0, blocks: Blk[] = [], rd!: Round, check = 200, wait = 0;
    const openCluster = () => {
      rd = ctx.round(3);
      const cx = qx(qi);
      blocks = rd.options.map((w, k) => ({ x: cx + (k - 1) * 150, w, hit: 0, used: false }));
    };
    openCluster();
    const jump = () => { if (P.on && !ctx.over) { P.vy = -JV; P.on = false; ctx.sfx("jump"); } };
    const respawn = () => { P.x = check; P.y = GY; P.vy = 0; P.vx = 0; P.on = true; P.inv = 1.4; };
    return {
      update(dt) {
        if (ctx.over) return;
        const sp = RUN * ctx.speed;
        const ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        P.vx = ax * sp;
        if (ax) P.face = ax;
        P.run += dt * (ax ? 1 : 0);
        const px0 = P.x, py0 = P.y;
        P.x = clamp(P.x + P.vx * dt, 60, qx(Math.min(qi, ctx.goal - 1)) + 260); // the level opens as you answer: no running past the blocks
        P.vy += GRAV * dt;
        P.y += P.vy * dt;
        // ground (with gaps)
        const solidHere = !overGap(P.x);
        if (solidHere && P.y >= GY && py0 <= GY + 4 && P.vy >= 0) { P.y = GY; P.vy = 0; P.on = true; if (solid(P.x)) check = Math.max(check, P.x - 40); }
        else if (P.y < GY || !solidHere) P.on = false;
        // blocks: bump from below, land on top
        for (const b of blocks) {
          const bx0 = b.x - 52, bx1 = b.x + 52, top = GY - 330, bot = GY - 225;
          const overlapX = P.x + PW / 2 > bx0 && P.x - PW / 2 < bx1;
          if (!overlapX) continue;
          const head = P.y - PH, head0 = py0 - PH;
          if (P.vy < 0 && head0 >= bot && head < bot && !b.used) {
            P.vy = 140; P.y = bot + PH; b.hit = 0.001; b.used = true;
            if (b.w && b.w.id === rd.target.id) {
              ctx.answer(true, b.x - cam, bot - 40);
              if (!ctx.over) { blocks.forEach((o) => (o.used = true)); wait = 0.9; qi++; check = Math.max(check, b.x - 60); }
            } else if (b.w) ctx.answer(false, b.x - cam, bot - 40);
          } else if (P.vy >= 0 && py0 <= top + 4 && P.y >= top && P.y < bot) { P.y = top; P.vy = 0; P.on = true; }
        }
        if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) openCluster(); }
        // critters
        P.inv = Math.max(0, P.inv - dt);
        for (const e of ens) {
          if (e.dead < 0) continue;
          if (e.dead > 0) { e.dead += dt; continue; }
          e.x += e.dir * 62 * ctx.speed * dt;
          if (e.x < e.x0 || e.x > e.x1) e.dir *= -1;
          if (Math.abs(P.x - e.x) < 44 && P.y > GY - 62 && P.y - PH < GY) {
            if (P.vy > 120 && py0 <= GY - 38) { e.dead = 0.001; P.vy = -640; P.on = false; ctx.sfx("pop"); ctx.fx.burst(e.x - cam, GY - 30, "#c9a46a", 14); }
            else if (P.inv <= 0) { ctx.hurt(P.x - cam, GY - 60); P.inv = 1.3; P.vy = -520; P.on = false; P.x += (P.x < e.x ? -1 : 1) * 70; }
          }
        }
        // fell in a hole
        if (P.y > GY + 420) { ctx.hurt(P.x - cam, 900); respawn(); }
        cam += (Math.max(0, P.x - SX) - cam) * Math.min(1, dt * 7);
        void px0;
      },
      draw(g) {
        const kind = WORLDS[wi];
        backdrop(g, ctx.W, ctx.H, kind, ctx.t);
        const pal = PAL[kind];
        hills(g, 720, 560, 50, pal.h1, 4, cam * 0.15);
        hills(g, 720, 660, 60, pal.h2, 9, cam * 0.3);
        for (let i = 0; i < 5; i++) cloud(g, ((i * 330 - cam * 0.2) % 1700 + 1700) % 1700 - 200, 280 + (i % 3) * 70, 0.9 + (i % 2) * 0.3, 0.8);
        // ground strip (holes are true gaps)
        const segs: Array<[number, number]> = [];
        let from = -200;
        for (const gp of gaps) { segs.push([from, gp.x0]); from = gp.x1; }
        segs.push([from, qx(ctx.goal) + 1400]);
        for (const [a, b] of segs) {
          const x0 = a - cam, x1 = b - cam;
          if (x1 < -20 || x0 > 740) continue;
          g.fillStyle = lin(g, 0, GY, 0, 1000, [[0, "#6b4a2b"], [1, "#4a3018"]]); g.fillRect(x0, GY, x1 - x0, 200);
          g.fillStyle = pal.ground; g.fillRect(x0, GY - 4, x1 - x0, 22);
          g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x0, GY - 4, x1 - x0, 5);
          g.fillStyle = "rgba(0,0,0,.18)";
          for (let x = Math.floor((x0 + cam) / 80) * 80; x < x1 + cam; x += 80) g.fillRect(x - cam + 20, GY + 50 + ((x / 80) % 3) * 40, 18, 8);
        }
        // finish flag after the last cluster
        const fx = qx(ctx.goal) + 200 - cam;
        if (fx > -60 && fx < 780) { g.fillStyle = "#e8e8f0"; g.fillRect(fx, GY - 240, 8, 240); g.fillStyle = "#ff6b6b"; g.beginPath(); g.moveTo(fx + 8, GY - 240); g.lineTo(fx + 90, GY - 210); g.lineTo(fx + 8, GY - 180); g.fill(); }
        // blocks
        for (const b of blocks) {
          const sx = b.x - cam;
          if (sx < -140 || sx > 860) continue;
          const bump = b.hit > 0 ? Math.sin(Math.min(1, b.hit) * Math.PI) * 22 : 0;
          if (b.hit > 0) b.hit = Math.min(1.2, b.hit + 0.04);
          const by = GY - 330 - bump;
          card(g, sx - 52, by, 104, 104, { fill: b.used ? "#b9a98a" : "#ffe27a", fill2: b.used ? "#8a7a5c" : "#f0a41c", border: "#fff3b0", r: 16, glow: ctx.hintOn && !b.used && b.w?.id === rd.target.id ? "#fff" : undefined });
          if (!b.used) txt(g, "?", sx, by + 54, { size: 66, color: "#fff7d6", stroke: "#a86d00", sw: 7 });
          if (b.w) ctx.item(g, b.w, rd.mode, sx, by - 62, 74, { alpha: b.used ? 0.55 : 1 });
        }
        // critters: little brown “bichos”
        for (const e of ens) {
          if (e.dead < 0 || e.dead > 0.6) continue;
          const sx = e.x - cam, sq = e.dead > 0 ? 0.3 : 1;
          if (sx < -60 || sx > 780) continue;
          g.save(); g.translate(sx, GY); g.scale(1, sq);
          g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(0, 2, 34, 8, 0, 0, 6.283); g.fill();
          g.fillStyle = lin(g, 0, -56, 0, 0, [[0, "#b6783a"], [1, "#7a4a1e"]]); g.beginPath(); g.ellipse(0, -28, 34, 30, 0, 0, 6.283); g.fill();
          g.fillStyle = "#fff"; g.beginPath(); g.arc(-12, -34, 9, 0, 6.283); g.arc(12, -34, 9, 0, 6.283); g.fill();
          g.fillStyle = "#222"; g.beginPath(); g.arc(-10 + e.dir * 3, -33, 4, 0, 6.283); g.arc(14 + e.dir * 3, -33, 4, 0, 6.283); g.fill();
          g.strokeStyle = "#3a200c"; g.lineWidth = 4; g.beginPath(); g.moveTo(-22, -48); g.lineTo(-4, -42); g.moveTo(22, -48); g.lineTo(4, -42); g.stroke();
          g.restore();
        }
        // pilgrim
        if (P.inv <= 0 || Math.floor(ctx.t * 14) % 2 === 0) person(g, P.x - cam, P.y + 6, 0.6, look(), ctx.t, { walk: P.on && P.vx ? 1 : 0, face: P.face });
        // world sign (first seconds)
        if (ctx.t < 3.5) txt(g, `Mundo ${wi + 1}-${sub} · ${WORLD_NAMES[wi]}`, 360, 290, { size: 34, color: "#fff", stroke: "rgba(20,30,70,.8)", sw: 8, alpha: clamp(3.5 - ctx.t, 0, 1) });
        void emoji; void shuffle; void dist;
      },
      act: jump,
      dir(d) { if (d === "up") jump(); },
      down(p) { if (p.y < 700) jump(); },
      hint() {},
      dbg: () => ({ x: Math.round(P.x), y: Math.round(P.y), on: P.on, qi, lv }),
      solve() {
        // QA autopilot: walk to the target block and bump it
        if (wait > 0) return;
        const t = blocks.find((b) => b.w && b.w.id === rd.target.id && !b.used);
        if (!t) return;
        if (!P.on) return;
        P.x = t.x; P.y = GY; P.vy = 0; P.vx = 0;
        jump();
      },
    };
  },
};

/* 25 ─ COMECOCOS: Pac-Man-style maze chase — eat the right word, dodge the ghosts ── */
export const comecocos: GameDef = {
  id: "comecocos", mechanic: "maze-chase", name: { es: "Comecocos de Palabras", en: "Word Chomp" }, icon: "👻",
  howto: { es: "Recorre el laberinto. Come solo la palabra correcta y escapa de los fantasmas.", en: "Run the maze. Eat only the right word and escape the ghosts." },
  goal: 6, theme: "night", dpad: true, swipe: true, repeat: false,
  make(ctx) {
    const N = 11, CS = 50, X0 = 85, Y0 = 215;
    type Dir4 = [number, number];
    const DIRS: Dir4[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const open: boolean[][] = [];
    const gen = () => {
      for (let r = 0; r < N; r++) open[r] = Array(N).fill(false);
      const seen = new Set<string>();
      const stack: Array<[number, number]> = [[1, 1]];
      open[1][1] = true; seen.add("1,1");
      while (stack.length) {
        const [c, r] = stack[stack.length - 1];
        const nb = DIRS.map(([dx, dy]) => [c + dx * 2, r + dy * 2, dx, dy] as const).filter(([x, y]) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && !seen.has(`${x},${y}`));
        if (!nb.length) { stack.pop(); continue; }
        const [x, y, dx, dy] = nb[Math.floor(Math.random() * nb.length)];
        open[r + dy][c + dx] = true; open[y][x] = true; seen.add(`${x},${y}`); stack.push([x, y]);
      }
      // knock out walls so the maze has loops to run around
      for (let k = 0; k < 14; k++) { const c = 1 + Math.floor(Math.random() * (N - 2)), r = 1 + Math.floor(Math.random() * (N - 2)); if (!open[r][c] && ((open[r][c - 1] && open[r][c + 1]) || (open[r - 1][c] && open[r + 1][c]))) open[r][c] = true; }
    };
    gen();
    type Ent = { c: number; r: number; nc: number; nr: number; t: number; dir: Dir4 };
    const ok = (c: number, r: number) => r >= 0 && r < N && c >= 0 && c < N && open[r][c];
    const mk = (c: number, r: number): Ent => ({ c, r, nc: c, nr: r, t: 0, dir: [0, 0] });
    const home = { c: 1, r: N - 2 };
    const P = mk(home.c, home.r);
    let want: Dir4 = [0, 0], inv = 0;
    const ghostHomes: Array<[number, number]> = [[N - 2, 1], [N - 2, N - 2], [1, 1]];
    const cols = ["#ff6b6b", "#ff9ff3", "#48dbfb"];
    let ghosts: Ent[] = [];
    let rd!: Round, items: Array<{ w: Word; c: number; r: number; gone: boolean }> = [], pellets = new Set<string>(), wait = 0, freeze = 2.5, ghostFree = true;
    const bfs = (sc: number, sr: number, avoid: (c: number, r: number) => boolean = () => false) => {
      const d: number[][] = Array.from({ length: N }, () => Array(N).fill(-1)), from = new Map<string, [number, number]>();
      d[sr][sc] = 0; const q: Array<[number, number]> = [[sc, sr]];
      for (let i = 0; i < q.length; i++) { const [c, r] = q[i]; for (const [dx, dy] of DIRS) { const x = c + dx, y = r + dy; if (ok(x, y) && d[y][x] < 0 && !avoid(x, y)) { d[y][x] = d[r][c] + 1; from.set(`${x},${y}`, [c, r]); q.push([x, y]); } } }
      return { d, from };
    };
    const spawn = () => {
      rd = ctx.round(3);
      const { d } = bfs(P.c, P.r);
      const deg = (c: number, r: number) => DIRS.filter(([dx, dy]) => ok(c + dx, r + dy)).length;
      const far: Array<[number, number]> = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (d[r][c] >= 6) far.push([c, r]);
      // junctions and dead ends first; and EVERY word must stay reachable without stepping on another word
      for (let attempt = 0; attempt < 60; attempt++) {
        const preferred = far.filter(([c, r]) => deg(c, r) !== 2);
        const src = shuffle(attempt < 40 && preferred.length >= 4 ? preferred : far);
        const pick: Array<[number, number]> = [];
        for (const [c, r] of src) { if (pick.every(([a, b]) => Math.abs(a - c) + Math.abs(b - r) > 3)) pick.push([c, r]); if (pick.length === rd.options.length) break; }
        if (pick.length < rd.options.length) continue;
        const blocked = (c: number, r: number) => pick.some(([a, b]) => a === c && b === r);
        const good = pick.every(([c, r]) => {
          const dd = bfs(P.c, P.r, (x, y) => blocked(x, y) && !(x === c && y === r)).d;
          return dd[r][c] >= 0;
        });
        if (!good && attempt < 59) continue;
        items = rd.options.map((w, i) => ({ w, c: pick[i][0], r: pick[i][1], gone: false }));
        break;
      }
      pellets = new Set();
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (open[r][c] && !(c === P.c && r === P.r) && !items.some((i) => i.c === c && i.r === r) && Math.random() < 0.7) pellets.add(`${c},${r}`);
      const n = ctx.progress >= 4 ? 3 : ctx.progress >= 2 ? 2 : 1;
      freeze = 2.5; ghostFree = true;
      ghosts = ghostHomes.slice(0, n).map(([c, r]) => mk(c, r));
    };
    spawn();
    const pos = (e: Ent) => ({ x: X0 + (e.c + (e.nc - e.c) * e.t) * CS + CS / 2, y: Y0 + (e.r + (e.nr - e.r) * e.t) * CS + CS / 2 });
    const stepEnt = (e: Ent, dist: number, pick: (e: Ent) => Dir4) => {
      let left = dist;
      while (left > 0) {
        if (e.nc === e.c && e.nr === e.r) {
          const d = pick(e);
          if (!ok(e.c + d[0], e.r + d[1]) || (d[0] === 0 && d[1] === 0)) return;
          e.nc = e.c + d[0]; e.nr = e.r + d[1]; e.t = 0; e.dir = d;
        }
        const adv = Math.min(left, 1 - e.t);
        e.t += adv; left -= adv;
        if (e.t >= 1 - 1e-9) { e.c = e.nc; e.r = e.nr; e.t = 0; if (left <= 0) return; }
      }
    };
    return {
      update(dt) {
        if (ctx.over) return;
        const hx = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0), hy = (ctx.held("down") ? 1 : 0) - (ctx.held("up") ? 1 : 0);
        if (hx || hy) want = hx ? [hx, 0] : [0, hy];
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        inv = Math.max(0, inv - dt);
        // reversing mid-corridor is allowed (like the arcade original)
        if ((P.nc !== P.c || P.nr !== P.r) && want[0] === -P.dir[0] && want[1] === -P.dir[1] && (want[0] || want[1])) { [P.c, P.nc] = [P.nc, P.c]; [P.r, P.nr] = [P.nr, P.r]; P.t = 1 - P.t; P.dir = want; }
        stepEnt(P, 4.2 * ctx.speed * dt, (e) => (ok(e.c + want[0], e.r + want[1]) && (want[0] || want[1]) ? want : ok(e.c + e.dir[0], e.r + e.dir[1]) ? e.dir : [0, 0]));
        const pp = pos(P);
        pellets.delete(`${Math.round((pp.x - X0 - CS / 2) / CS)},${Math.round((pp.y - Y0 - CS / 2) / CS)}`);
        for (const it of items) {
          const ix = X0 + it.c * CS + CS / 2, iy = Y0 + it.r * CS + CS / 2;
          if (it.gone || Math.hypot(pp.x - ix, pp.y - iy) > CS * 0.55) continue;
          it.gone = true;
          const good = it.w.id === rd.target.id;
          ctx.answer(good, ix, iy);
          if (good && !ctx.over) { items.forEach((o) => (o.gone = true)); wait = 0.9; }
        }
        freeze = Math.max(0, freeze - dt);
        for (const gh of ghosts) {
          if (freeze <= 0) stepEnt(gh, 1.7 * ctx.speed * dt, (e) => {
            const opts = DIRS.filter(([dx, dy]) => ok(e.c + dx, e.r + dy) && !(dx === -e.dir[0] && dy === -e.dir[1] && DIRS.filter(([x, y]) => ok(e.c + x, e.r + y)).length > 1));
            if (!opts.length) return [-e.dir[0], -e.dir[1]] as Dir4;
            if (Math.random() < 0.35) { const { d } = bfs(e.c, e.r); return opts.reduce((a, b) => (d[P.r][P.c] >= 0 && Math.hypot(e.c + b[0] - P.c, e.r + b[1] - P.r) < Math.hypot(e.c + a[0] - P.c, e.r + a[1] - P.r) ? b : a)); }
            return opts[Math.floor(Math.random() * opts.length)];
          });
          const gp = pos(gh);
          if (inv <= 0 && Math.hypot(gp.x - pp.x, gp.y - pp.y) < CS * 0.62) {
            if (ghostFree) { ghostFree = false; ctx.fx.popup(pp.x, pp.y - 30, "¡Cuidado!", "#ffd1a1"); ctx.sfx("bad"); } // the first catch in a round is a warning
            else ctx.hurt(pp.x, pp.y);
            Object.assign(P, mk(home.c, home.r)); want = [0, 0]; inv = 3; freeze = 2.2;
            ghosts.forEach((q, i) => Object.assign(q, mk(ghostHomes[i][0], ghostHomes[i][1])));
            break;
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        rr(g, X0 - 14, Y0 - 14, N * CS + 28, N * CS + 28, 26); g.fillStyle = "#100e30"; g.fill(); g.strokeStyle = "#6a5acd"; g.lineWidth = 4; g.stroke();
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const x = X0 + c * CS, y = Y0 + r * CS;
          if (!open[r][c]) { g.fillStyle = lin(g, x, y, x, y + CS, [[0, "#3b3a8c"], [1, "#24235f"]]); g.beginPath(); g.roundRect(x + 2, y + 2, CS - 4, CS - 4, 10); g.fill(); }
        }
        g.fillStyle = "#ffe9a8";
        for (const k of pellets) { const [c, r] = k.split(",").map(Number); g.beginPath(); g.arc(X0 + c * CS + CS / 2, Y0 + r * CS + CS / 2, 4.5, 0, 6.283); g.fill(); }
        for (const gh of ghosts) {
          const { x, y } = pos(gh), col = cols[ghosts.indexOf(gh) % 3];
          g.save(); g.translate(x, y + 2);
          g.fillStyle = col; g.beginPath(); g.arc(0, -4, 19, Math.PI, 0); g.lineTo(19, 18);
          for (let i = 0; i < 4; i++) g.lineTo(19 - (i + 0.5) * 9.5, 12 + (i % 2 ? 0 : 7)), g.lineTo(19 - (i + 1) * 9.5, 18);
          g.closePath(); g.fill();
          g.fillStyle = "#fff"; g.beginPath(); g.arc(-7, -5, 6, 0, 6.283); g.arc(7, -5, 6, 0, 6.283); g.fill();
          g.fillStyle = "#1d2a6b"; g.beginPath(); g.arc(-6 + gh.dir[0] * 2, -4 + gh.dir[1] * 2, 3, 0, 6.283); g.arc(8 + gh.dir[0] * 2, -4 + gh.dir[1] * 2, 3, 0, 6.283); g.fill();
          g.restore();
        }
        for (const it of items) if (!it.gone) ctx.item(g, it.w, rd.mode, X0 + it.c * CS + CS / 2, Y0 + it.r * CS + CS / 2, 58, { hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0 });
        const pp = pos(P);
        if (inv <= 0 || Math.floor(ctx.t * 12) % 2 === 0) person(g, pp.x, pp.y + 24, 0.4, look(), ctx.t, { walk: P.nc !== P.c || P.nr !== P.r ? 1 : 0, face: P.dir[0] || 1 });
      },
      dir(d) { want = d === "up" ? [0, -1] : d === "down" ? [0, 1] : d === "left" ? [-1, 0] : [1, 0]; },
      dbg: () => ({ c: P.c, r: P.r, nc: P.nc, nr: P.nr, t: +P.t.toFixed(2), want, target: rd.target.es, items: items.filter((i) => !i.gone).map((i) => [i.c, i.r, i.w.es]), ghosts: ghosts.map((q) => [q.c, q.r]) }),
      solve() {
        if (wait > 0) return;
        const t = items.find((i) => i.w.id === rd.target.id && !i.gone);
        if (!t) return;
        const danger = (c: number, r: number) => ghosts.some((gh) => Math.abs(gh.c - c) + Math.abs(gh.r - r) <= 2 || Math.abs(gh.nc - c) + Math.abs(gh.nr - r) <= 1);
        const wrong = (c: number, r: number) => items.some((i) => !i.gone && i.w.id !== rd.target.id && i.c === c && i.r === r);
        let { d, from } = bfs(P.nc, P.nr, (c, r) => danger(c, r) || wrong(c, r));
        if (d[t.r][t.c] < 0) ({ d, from } = bfs(P.nc, P.nr, wrong));
        if (d[t.r][t.c] < 0) ({ d, from } = bfs(P.nc, P.nr));
        if (d[t.r][t.c] <= 0) return;
        let cur: [number, number] = [t.c, t.r];
        for (;;) { const f = from.get(`${cur[0]},${cur[1]}`); if (!f) break; if (f[0] === P.nc && f[1] === P.nr) break; cur = f; }
        want = [Math.sign(cur[0] - P.nc), Math.sign(cur[1] - P.nr)] as Dir4;
      },
    };
  },
};
