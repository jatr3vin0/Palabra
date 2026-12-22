// CONTRACT fixed: [ladrillos: paddle, ball and brick colors, instructions]   swappable: [four brick labels per rack]
// CONTRACT fixed: [calle: road, pedestrian and traffic, instructions]   swappable: [three door labels per street]
// CONTRACT fixed: [serpiente: snake, walls and body hazards, instructions]   swappable: [three word food pickups]
// CONTRACT fixed: [empuja: warehouse tiles, crate and dock artwork, instructions]   swappable: [engine cargo word and its three dock labels]
// CONTRACT fixed: [laberinto: walls, paths and pilgrim, instructions]   swappable: [three word pickups in the maze]
import { backdrop, card, clamp, easeOut, emoji, lin, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { Dir, GameCtx, GameDef, Round } from "../engine";
import { S } from "../store";
import type { RoundWord as Word } from "./kit";
import { pick, rand, wordImpact } from "./kit";

const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 6 ─ CESTA: slide the basket under the falling word you heard ──────────── */
export const cesta: GameDef = {
  id: "cesta", mechanic: "catch-falling", name: { es: "La Cesta", en: "The Basket" }, icon: "🧺",
  howto: { es: "Mueve la cesta. Atrapa solo lo que escuchas.", en: "Move the basket. Catch only what you hear." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type It = { w: Word; x: number; y: number; vy: number; gone: boolean };
    let rd!: Round, items: It[] = [], bx = 360, wait = 0;
    const BY = 880;
    const spawn = () => {
      rd = ctx.round(4);
      const cols = shuffle([0, 1, 2, 3]);
      items = rd.options.map((w, i) => ({ w, x: 95 + cols[i] * 177, y: 215 - i * 210, vy: (250 + rand(0, 40)) * ctx.speed, gone: false }));
    };
    spawn();
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        let mv = 0;
        if (ctx.held("left")) mv -= 1;
        if (ctx.held("right")) mv += 1;
        if (mv) bx += mv * 640 * dt;
        else bx += clamp(ctx.ptr.x - bx, -1600 * dt, 1600 * dt);
        bx = clamp(bx, 80, 640);
        for (const it of items) {
          if (it.gone) continue;
          it.y += it.vy * dt;
          if (it.y > BY - 40 && it.y < BY + 30 && Math.abs(it.x - bx) < 92) {
            it.gone = true;
            const ok = it.w.id === rd.target.id;
            ctx.answer(ok, it.x, BY);
            if (ok) { items.forEach((o) => (o.gone = true)); wait = 0.7; }
          } else if (it.y > 1060) it.gone = true;
        }
        if (wait <= 0 && !ctx.over && items.every((i) => i.gone)) { ctx.fx.popup(360, 520, "¡Se cayó!", "#fff"); wait = 0.5; }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const it of items) if (!it.gone) ctx.item(g, it.w, rd.mode, it.x, it.y, 84, { hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0 });
        g.save();
        g.translate(bx, BY + 10);
        g.fillStyle = lin(g, 0, -10, 0, 70, [[0, "#e0a85c"], [1, "#a8702f"]]);
        g.beginPath(); g.moveTo(-92, -8); g.lineTo(92, -8); g.lineTo(70, 66); g.quadraticCurveTo(0, 80, -70, 66); g.closePath(); g.fill();
        g.strokeStyle = "rgba(90,50,10,.45)"; g.lineWidth = 3;
        for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 26, -6); g.lineTo(i * 20, 70); g.stroke(); }
        for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(-84 + j * 6, 10 + j * 18); g.lineTo(84 - j * 6, 10 + j * 18); g.stroke(); }
        g.fillStyle = "#c98f45"; rr(g, -100, -20, 200, 20, 10); g.fill();
        g.restore();
      },
      solve() {
        const t = items.find((i) => !i.gone && i.w.id === rd.target.id);
        return t ? { x: t.x, y: 700 } : undefined;
      },
    };
  },
};

/* 7 ─ LADRILLOS: bounce the ball into the brick that holds your word ────── */
export const ladrillos: GameDef = {
  id: "ladrillos", mechanic: "breakout", name: { es: "Ladrillos de Palabras", en: "Word Bricks" }, icon: "🧱",
  howto: { es: "Mueve la tabla. Rompe el ladrillo de la palabra que escuchas.", en: "Move the paddle. Break the brick of the word you hear." },
  goal: 8, theme: "castle",
  make(ctx) {
    type Br = { w: Word; x: number; y: number; bw: number; bh: number; alive: boolean; fade: number; col: [string, string] };
    const cols: Array<[string, string]> = [["#ff8fa3", "#e0446a"], ["#ffd166", "#e09b00"], ["#74c0fc", "#2f7fd6"], ["#8ce99a", "#2fa04a"], ["#b197fc", "#6a45d1"], ["#ffa94d", "#d9650d"]];
    const PY = 930, PW = 180, R = 17, TOP = 215;
    let rd!: Round, bricks: Br[] = [], px = 360, wait = 0;
    const ball = { x: 360, y: PY - 40, vx: 0, vy: 0, stuck: true };
    const S0 = () => 540 * ctx.speed;
    const reset = () => { ball.stuck = true; ball.x = px; ball.y = PY - 40; ball.vx = ball.vy = 0; };
    const launch = (to?: { x: number; y: number }) => {
      if (!ball.stuck) return;
      ball.stuck = false;
      const a = to && to.y < ball.y - 40 ? clamp(Math.atan2(to.x - ball.x, ball.y - to.y), -1.0, 1.0) : 0;
      ball.vx = S0() * Math.sin(a); ball.vy = -S0() * Math.cos(a);
    };
    const spawn = () => {
      rd = ctx.round(4);
      bricks = rd.options.map((w, i) => ({ w, x: 97 + i * 175.5, y: 360, bw: 164, bh: 120, alive: true, fade: 0, col: cols[i % 6] }));
      reset();
    };
    spawn();
    const hit = (b: Br) => {
      const ok = b.w.id === rd.target.id;
      b.alive = false; b.fade = 1;
      ctx.say(b.w.es);
      ctx.answer(ok, b.x, b.y, rd.target);
      wordImpact(ctx, b.x, b.y, ok, { prize: b.col[0], failure: "#a15465", good: "pop", bad: "tick", spread: 49 });
      if (ok) { bricks.forEach((o) => { if (o.alive) { o.alive = false; o.fade = 1; } }); wait = 0.9; }
    };
    return {
      update(dt) {
        for (const b of bricks) if (!b.alive && b.fade > 0) b.fade = Math.max(0, b.fade - dt * 2.5);
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        const want = clamp(ctx.ptr.x, PW / 2, 720 - PW / 2);
        if (ctx.held("left")) px -= 700 * dt; else if (ctx.held("right")) px += 700 * dt; else px += clamp(want - px, -2200 * dt, 2200 * dt);
        px = clamp(px, PW / 2, 720 - PW / 2);
        if (ball.stuck) { ball.x = px; return; }
        for (let k = 0; k < 2; k++) {
          const h = dt / 2;
          ball.x += ball.vx * h; ball.y += ball.vy * h;
          if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); }
          if (ball.x > 720 - R) { ball.x = 720 - R; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < TOP) { ball.y = TOP; ball.vy = Math.abs(ball.vy); }
          if (ball.vy > 0 && ball.y + R >= PY - 18 && ball.y - R < PY + 8 && Math.abs(ball.x - px) < PW / 2 + R) {
            const a = clamp(((ball.x - px) / (PW / 2)) * 1.1, -1.1, 1.1);
            ball.vx = S0() * Math.sin(a); ball.vy = -S0() * Math.cos(a); ball.y = PY - 18 - R; ctx.sfx("tick");
          }
          for (const b of bricks) {
            if (!b.alive) continue;
            const cx = clamp(ball.x, b.x - b.bw / 2, b.x + b.bw / 2), cy = clamp(ball.y, b.y - b.bh / 2, b.y + b.bh / 2);
            const dx = ball.x - cx, dy = ball.y - cy;
            if (dx * dx + dy * dy < R * R) {
              if (Math.abs(dx) > Math.abs(dy)) ball.vx = Math.abs(ball.vx) * Math.sign(dx || 1); else ball.vy = Math.abs(ball.vy) * Math.sign(dy || 1);
              hit(b);
              break;
            }
          }
        }
        if (ball.y > 1030) reset();
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        for (const b of bricks) {
          if (!b.alive && b.fade <= 0) continue;
          g.save();
          g.globalAlpha = b.alive ? 1 : b.fade;
          const sc = b.alive ? 1 : 1 + (1 - b.fade) * 0.25;
          g.translate(b.x, b.y); g.scale(sc, sc);
          card(g, -b.bw / 2, -b.bh / 2, b.bw, b.bh, { fill: b.col[0], fill2: b.col[1], r: 20, glow: ctx.hintOn && b.w.id === rd.target.id ? "#ffd93d" : undefined });
          ctx.item(g, b.w, rd.mode, 0, 0, 52);
          g.restore();
        }
        card(g, px - PW / 2, PY - 18, PW, 30, { fill: "#ffffff", fill2: "#9fb4d8", r: 15 });
        g.fillStyle = "#fff"; g.shadowColor = "rgba(255,255,255,.9)"; g.shadowBlur = 16;
        g.beginPath(); g.arc(ball.x, ball.y, R, 0, 6.283); g.fill();
        g.shadowBlur = 0; g.fillStyle = "#ffd93d"; g.beginPath(); g.arc(ball.x - 4, ball.y - 5, 6, 0, 6.283); g.fill();
        if (ball.stuck && !ctx.over) txt(g, "Toca hacia donde quieres lanzar", 360, 790, { size: 26, color: "#fff", stroke: "rgba(20,30,70,.7)", sw: 6 });
      },
      down(p) { if (!ctx.over && wait <= 0) launch(p); },
      dbg: () => ({ ball: { ...ball }, px, target: rd.target.es, bricks: bricks.map((b) => [b.w.es, b.x, b.alive]) }),
      solve() {
        if (ball.stuck) { const t0 = bricks.find((b) => b.alive && b.w.id === rd.target.id); return t0 ? { x: t0.x, y: t0.y } : undefined; }
        const t = bricks.find((b) => b.alive && b.w.id === rd.target.id);
        if (!t) return undefined;
        if (ball.vy <= 0) return { x: clamp(ball.x, 90, 630), y: 900 };
        const tt = (PY - 18 - R - ball.y) / ball.vy;
        const span = 720 - 2 * R;
        let m = (ball.x + ball.vx * tt - R) % (2 * span);
        if (m < 0) m += 2 * span;
        const lx = (m <= span ? m : 2 * span - m) + R;
        const a = clamp(Math.atan2(t.x - lx, PY - 18 - (t.y + t.bh / 2)), -1.1, 1.1);
        return { x: clamp(lx - (a / 1.1) * (PW / 2), 90, 630), y: 900 };
      },
    };
  },
};

/* 8 ─ CALLE: hop across the traffic to the door with your word ──────────── */
export const calle: GameDef = {
  id: "calle", mechanic: "lane-crossing", name: { es: "¡Cruza la Calle!", en: "Cross the Road!" }, icon: "🚗",
  howto: { es: "Desliza o usa las flechas. Cruza la calle hasta la puerta correcta.", en: "Swipe or use the arrows. Cross the road to the right door." },
  goal: 8, theme: "meadow", dpad: true, swipe: true, repeat: true,
  make(ctx) {
    const C = 90, Y0 = 212, COLS = 8, ROWS = 7, DOORS = [1, 4, 6];
    type Car = { x: number; col: string };
    type Lane = { dir: number; v: number; cars: Car[] };
    const colsC = ["#ff6b6b", "#4dabf7", "#ffd43b", "#9775fa", "#51cf66", "#ff922b"];
    const lanes: Lane[] = [];
    for (let r = 1; r <= 5; r++) {
      const dir = r % 2 ? 1 : -1, v = rand(80, 135);
      const n = 2, gap = 960 / n, off = rand(0, 300);
      lanes[r] = { dir, v, cars: Array.from({ length: n }, (_, i) => ({ x: ((off + i * gap) % 960) - 120, col: colsC[(r * 2 + i) % 6] })) };
    }
    const CW = 130;
    let rd!: Round, doors: Word[] = [];
    const me = { c: 3, r: 6, hop: 0, fx: 0, fy: 0, tx: 0, ty: 0 };
    const cx = (c: number) => C / 2 + c * C, cy = (r: number) => Y0 + r * C + C / 2;
    const place = () => { me.c = 3; me.r = 6; me.fx = me.tx = cx(3); me.fy = me.ty = cy(6); me.hop = 0; };
    const spawn = () => { rd = ctx.round(3); doors = rd.options; place(); };
    spawn();
    const step = (d: Dir) => {
      if (ctx.over || me.hop > 0) return;
      const [dx, dy] = DV[d];
      const nc = me.c + dx, nr = me.r + dy;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
      if (nr === 0 && !DOORS.includes(nc)) return;
      me.fx = cx(me.c); me.fy = cy(me.r);
      me.c = nc; me.r = nr; me.tx = cx(nc); me.ty = cy(nr); me.hop = 0.001;
      ctx.sfx("tick");
    };
    const safe = (r: number, c: number, within = 0.7) => {
      if (r < 1 || r > 5) return true;
      const L = lanes[r], px = cx(c);
      for (const car of L.cars) for (let t = 0; t <= within; t += 0.1) {
        let x = car.x + L.dir * L.v * t;
        x = ((x + 120) % 960 + 960) % 960 - 120;
        if (Math.abs(x - px) < CW / 2 + 36) return false;
      }
      return true;
    };
    return {
      update(dt) {
        for (let r = 1; r <= 5; r++) {
          const L = lanes[r];
          for (const car of L.cars) car.x = ((car.x + 120 + L.dir * L.v * ctx.speed * dt) % 960 + 960) % 960 - 120;
        }
        if (ctx.over) return;
        if (me.hop > 0) {
          me.hop += dt / 0.12;
          if (me.hop >= 1) {
            me.hop = 0; me.fx = me.tx; me.fy = me.ty;
            if (me.r === 0) {
              const d = DOORS.indexOf(me.c);
              const w = doors[d];
              const ok = w.id === rd.target.id;
              ctx.say(w.es);
              ctx.answer(ok, me.tx, me.ty, rd.target);
              wordImpact(ctx, me.tx, me.ty, ok, { prize: "#ffcd90", failure: "#717384", good: "jump", bad: "flip", spread: 27 });
              if (ok) spawn(); else place();
            }
          }
        }
        if (me.r >= 1 && me.r <= 5 && me.hop === 0) {
          const px = me.tx;
          for (const car of lanes[me.r].cars) if (Math.abs(car.x - px) < CW / 2 + 10) { ctx.hurt(px, me.ty); place(); break; }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        g.fillStyle = "#79c96a"; g.fillRect(0, Y0, 720, C);
        g.fillStyle = "#79c96a"; g.fillRect(0, Y0 + 6 * C, 720, C);
        for (let r = 1; r <= 5; r++) {
          g.fillStyle = "#4b5160"; g.fillRect(0, Y0 + r * C, 720, C);
          g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 4; g.setLineDash([26, 22]);
          g.beginPath(); g.moveTo(0, Y0 + r * C + C); g.lineTo(720, Y0 + r * C + C); g.stroke(); g.setLineDash([]);
        }
        DOORS.forEach((c, i) => {
          const hl = ctx.hintOn && doors[i].id === rd.target.id ? 1 : 0;
          const dw = rd.mode === "w2p" ? 78 : 150;
          card(g, cx(c) - dw / 2, Y0 + 6, dw, 78, { fill: "#fff6d6", fill2: "#f0cf7a", r: 22, glow: hl ? "#ffd93d" : undefined });
          ctx.item(g, doors[i], rd.mode, cx(c), Y0 + 47, 54);
        });
        for (let r = 1; r <= 5; r++) for (const car of lanes[r].cars) {
          const y = cy(r);
          g.save(); g.translate(car.x, y); g.scale(lanes[r].dir, 1);
          g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(0, 28, 64, 9, 0, 0, 6.283); g.fill();
          g.fillStyle = lin(g, 0, -28, 0, 28, [[0, car.col], [1, "rgba(0,0,0,.4)"]]);
          rr(g, -62, -24, 124, 50, 16); g.fill();
          g.fillStyle = car.col; rr(g, -34, -40, 68, 30, 12); g.fill();
          g.fillStyle = "#cfeaff"; rr(g, -26, -36, 24, 20, 6); g.fill(); rr(g, 4, -36, 24, 20, 6); g.fill();
          g.fillStyle = "#ffe27a"; g.beginPath(); g.arc(58, -4, 6, 0, 6.283); g.fill();
          g.fillStyle = "#222"; g.beginPath(); g.arc(-34, 26, 13, 0, 6.283); g.arc(34, 26, 13, 0, 6.283); g.fill();
          g.restore();
        }
        const k = me.hop > 0 ? easeOut(me.hop) : 1;
        const x = me.hop > 0 ? me.fx + (me.tx - me.fx) * k : me.tx, y = (me.hop > 0 ? me.fy + (me.ty - me.fy) * k : me.ty) + 36 - (me.hop > 0 ? Math.sin(k * Math.PI) * 22 : 0);
        person(g, x, y, 0.56, look(), ctx.t, { walk: me.hop > 0 ? 1 : 0 });
      },
      dir: step,
      dbg: () => ({ me: { ...me }, lanes: lanes.map((l) => l && l.cars.map((c) => Math.round(c.x))), doors: doors.map((d) => d.es), target: rd.target.es }),
      solve() {
        if (me.hop > 0 || ctx.over) return;
        const dc = DOORS[doors.findIndex((w) => w.id === rd.target.id)];
        if (me.r === 6) {
          if (me.c !== dc) return void step(me.c < dc ? "right" : "left");
          if (safe(5, me.c, 0.55)) step("up");
          return;
        }
        const toward = me.c < dc ? 1 : -1;
        if (me.r === 1 && me.c === dc) return void step("up");
        if (me.c === dc && safe(me.r - 1, me.c, 0.55)) return void step("up");
        const now = safe(me.r, me.c, 0.4);
        if (!now) {
          if (safe(me.r + 1, me.c, 0.55)) return void step("down");
          for (const dx of [toward, -toward]) if (me.c + dx >= 0 && me.c + dx < COLS && safe(me.r, me.c + dx, 0.4)) return void step(dx > 0 ? "right" : "left");
          return;
        }
        if (me.c !== dc && safe(me.r, me.c + toward, 0.45)) return void step(toward > 0 ? "right" : "left");
      },
    };
  },
};

/* 9 ─ SERPIENTE: guide the snake to the right word ─────────────────────── */
export const serpiente: GameDef = {
  id: "serpiente", mechanic: "snake", name: { es: "La Serpiente Hambrienta", en: "The Hungry Snake" }, icon: "🐍",
  howto: { es: "Guía a la serpiente. Come solo la palabra que escuchas.", en: "Steer the snake. Eat only the word you hear." },
  goal: 8, theme: "desert", dpad: true, swipe: true,
  make(ctx) {
    const G = 12, CS = 46, X0 = 84, Y0 = 200;
    type Cell = { c: number; r: number };
    let snake: Cell[] = [], dir: Dir = "right", queue: Dir[] = [], acc = 0, grow = 0;
    let rd!: Round, items: Array<Cell & { w: Word }> = [];
    const resetSnake = () => { snake = [{ c: 6, r: 6 }, { c: 5, r: 6 }, { c: 4, r: 6 }]; dir = "right"; queue = []; grow = 0; };
    const free = (c: number, r: number) => !snake.some((s) => s.c === c && s.r === r) && !items.some((i) => i.c === c && i.r === r);
    const spawn = () => {
      rd = ctx.round(3);
      items = [];
      for (const w of rd.options) {
        let c = 0, r = 0, n = 0;
        do { c = Math.floor(rand(0, G)); r = Math.floor(rand(0, G)); n++; } while ((!free(c, r) || Math.abs(c - snake[0].c) + Math.abs(r - snake[0].r) < 3) && n < 200);
        items.push({ c, r, w });
      }
    };
    resetSnake(); spawn();
    const opp: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
    const nextHead = (d: Dir) => ({ c: (snake[0].c + DV[d][0] + G) % G, r: (snake[0].r + DV[d][1] + G) % G });
    return {
      update(dt) {
        if (ctx.over) return;
        acc += dt;
        const iv = 0.26 / ctx.speed;
        if (acc < iv) return;
        acc = 0;
        while (queue.length) { const q = queue.shift()!; if (q !== opp[dir] && q !== dir) { dir = q; break; } }
        const h = nextHead(dir);
        const tailGoes = grow <= 0;
        if (snake.some((s, i) => s.c === h.c && s.r === h.r && !(tailGoes && i === snake.length - 1))) {
          ctx.hurt(X0 + h.c * CS + CS / 2, Y0 + h.r * CS + CS / 2); resetSnake(); return;
        }
        snake.unshift(h);
        if (grow > 0) grow--; else snake.pop();
        const k = items.findIndex((i) => i.c === h.c && i.r === h.r);
        if (k >= 0) {
          const it = items[k], x = X0 + h.c * CS + CS / 2, y = Y0 + h.r * CS + CS / 2;
          const ok = it.w.id === rd.target.id;
          ctx.say(it.w.es);
          ctx.answer(ok, x, y, rd.target);
          wordImpact(ctx, x, y, ok, { prize: "#b5fca5", failure: "#8753ab", good: "pop", bad: "jump", spread: 38 });
          if (ok) { grow += 2; spawn(); } else { items.splice(k, 1); if (snake.length > 3) snake.pop(); }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "desert", ctx.t);
        card(g, X0 - 10, Y0 - 10, G * CS + 20, G * CS + 20, { fill: "#fff3cf", fill2: "#f4d98f", r: 26 });
        for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) if ((r + c) % 2) { g.fillStyle = "rgba(200,150,60,.16)"; g.fillRect(X0 + c * CS, Y0 + r * CS, CS, CS); }
        for (const it of items) ctx.item(g, it.w, rd.mode, X0 + it.c * CS + CS / 2, Y0 + it.r * CS + CS / 2, 44, { hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0 });
        snake.forEach((s, i) => {
          const x = X0 + s.c * CS + CS / 2, y = Y0 + s.r * CS + CS / 2, rad = i === 0 ? 22 : 19.5 - Math.min(i, 8) * 0.3;
          g.fillStyle = i % 2 ? "#3aa655" : "#4cc26a";
          g.shadowColor = "rgba(0,60,20,.35)"; g.shadowBlur = 8;
          g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
          g.shadowBlur = 0;
          if (i === 0) {
            const [dx, dy] = DV[dir];
            g.fillStyle = "#fff";
            for (const s2 of [-1, 1]) { g.beginPath(); g.arc(x + dx * 7 - dy * s2 * 9, y + dy * 7 + dx * s2 * 9, 6.5, 0, 6.283); g.fill(); }
            g.fillStyle = "#1d2a1d";
            for (const s2 of [-1, 1]) { g.beginPath(); g.arc(x + dx * 9 - dy * s2 * 9, y + dy * 9 + dx * s2 * 9, 3.2, 0, 6.283); g.fill(); }
          }
        });
      },
      dir(d) { if (queue.length < 2) queue.push(d); },
      solve() {
        const t = items.find((i) => i.w.id === rd.target.id);
        if (!t || ctx.over) return;
        const h = snake[0];
        const dist = (a: Cell, b: Cell) => { const dx = Math.abs(a.c - b.c), dy = Math.abs(a.r - b.r); return Math.min(dx, G - dx) + Math.min(dy, G - dy); };
        const cand = (["up", "down", "left", "right"] as Dir[]).filter((d) => d !== opp[dir]).map((d) => ({ d, h: nextHead(d) })).filter((o) => !snake.slice(0, -1).some((s) => s.c === o.h.c && s.r === o.h.r) && !items.some((i) => i.w.id !== rd.target.id && i.c === o.h.c && i.r === o.h.r));
        cand.sort((a, b) => dist(a.h, t) - dist(b.h, t));
        if (cand[0] && cand[0].d !== dir && dist(cand[0].h, t) < dist(h, t) + 1) queue = [cand[0].d];
      },
    };
  },
};

/* 10 ─ EMPUJA: push each word-box onto its picture ─────────────────────── */
export const empuja: GameDef = {
  id: "empuja", mechanic: "sokoban", name: { es: "Empuja la Palabra", en: "Push the Word" }, icon: "📦",
  howto: { es: "Empuja cada caja con palabra hasta su dibujo.", en: "Push each word box onto its picture." },
  goal: 8, theme: "castle", dpad: true, swipe: true, repeat: true,
  make(ctx) {
    const G = 7, CS = 80, X0 = 80, Y0 = 200;
    type Cr = { w: Word; c: number; r: number; placed: boolean };
    type Pd = { w: Word; c: number; r: number; done: boolean };
    let crates: Cr[] = [], pads: Pd[] = [], me = { c: 3, r: 6 }, wait = 0, streak = 0;
    let padMode: Parameters<GameCtx["item"]>[2] = "w2p";
    const inB = (c: number, r: number) => c >= 0 && c < G && r >= 0 && r < G;
    const spawn = () => {
      const rd = ctx.round(3);
      padMode = rd.mode;
      const used = new Set<string>(), key = (c: number, r: number) => `${c},${r}`;
      const take = (lo: number, hi: number) => { let c = 0, r = 0; do { c = Math.floor(rand(lo, hi + 1)); r = Math.floor(rand(lo, hi + 1)); } while (used.has(key(c, r))); used.add(key(c, r)); return { c, r }; };
      const position = take(2, 4);
      crates = [{ w: rd.target, ...position, placed: false }];
      pads = rd.options.map((w) => ({ w, ...take(1, G - 2), done: false }));
      const m = take(0, G - 1); me = { c: m.c, r: m.r };
    };
    spawn();
    const dead = (cr: { c: number; r: number }, pad: { c: number; r: number }) =>
      (cr.c === 0 && pad.c !== 0) || (cr.c === G - 1 && pad.c !== G - 1) || (cr.r === 0 && pad.r !== 0) || (cr.r === G - 1 && pad.r !== G - 1);
    const send = (d: Dir) => {
      if (ctx.over || wait > 0) return;
      const [dx, dy] = DV[d];
      const nc = me.c + dx, nr = me.r + dy;
      if (!inB(nc, nr)) return;
      const cr = crates.find((k) => !k.placed && k.c === nc && k.r === nr);
      if (cr) {
        const tc = nc + dx, tr = nr + dy;
        if (!inB(tc, tr) || crates.some((k) => k !== cr && !k.placed && k.c === tc && k.r === tr)) return;
        const pad = pads.find((p) => !p.done && p.c === tc && p.r === tr);
        const x = X0 + tc * CS + CS / 2, y = Y0 + tr * CS + CS / 2;
        if (pad) {
          const ok = pad.w.id === cr.w.id;
          ctx.say(pad.w.es);
          ctx.answer(ok, x, y, cr.w);
          streak = ok ? streak + 1 : 0;
          cr.placed = true;
          pad.done = ok;
          ctx.fx.burst(x, y, ok ? "#ffd061" : "#d48553", 40);
          ctx.fx.burst(x, y, ok ? "#e7ffc1" : "#723e24", 24);
          ctx.sfx(ok ? "pop" : "flip");
          if (ok && [3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
        } else {
          cr.c = tc; cr.r = tr;
          const mine = pads.find((p) => p.w.id === cr.w.id)!;
          if (dead(cr, mine)) {
            streak = 0; ctx.hurt(x, y); ctx.fx.burst(x, y, "#876045", 38);
            cr.placed = true;
          }
        }
      }
      me.c = nc; me.r = nr;
      ctx.sfx("tick");
      if (crates.every((k) => k.placed)) wait = 0.9;
    };
    // tiny BFS: one crate to its pad, other crates are walls (planning for QA)
    const plan = (): Dir | null => {
      const cr = crates.find((k) => !k.placed);
      if (!cr) return null;
      const goal = pads.find((p) => p.w.id === cr.w.id)!;
      const others = crates.filter((k) => k !== cr && !k.placed);
      const wrongPad = (c: number, r: number) => pads.some((p) => p.w.id !== cr.w.id && !p.done && p.c === c && p.r === r);
      type St = { pc: number; pr: number; cc: number; cr: number; first: Dir | null };
      const seen = new Set<string>();
      const q: St[] = [{ pc: me.c, pr: me.r, cc: cr.c, cr: cr.r, first: null }];
      seen.add(`${me.c},${me.r},${cr.c},${cr.r}`);
      while (q.length) {
        const s = q.shift()!;
        if (s.cc === goal.c && s.cr === goal.r) return s.first;
        for (const d of ["up", "down", "left", "right"] as Dir[]) {
          const [dx, dy] = DV[d];
          const nc = s.pc + dx, nr = s.pr + dy;
          if (!inB(nc, nr) || others.some((o) => o.c === nc && o.r === nr)) continue;
          let ncc = s.cc, ncr = s.cr;
          if (nc === s.cc && nr === s.cr) {
            ncc += dx; ncr += dy;
            if (!inB(ncc, ncr) || others.some((o) => o.c === ncc && o.r === ncr) || wrongPad(ncc, ncr)) continue;
            if (!(ncc === goal.c && ncr === goal.r) && dead({ c: ncc, r: ncr }, goal)) continue;
          }
          const k = `${nc},${nr},${ncc},${ncr}`;
          if (seen.has(k)) continue;
          seen.add(k);
          q.push({ pc: nc, pr: nr, cc: ncc, cr: ncr, first: s.first ?? d });
        }
      }
      return null;
    };
    return {
      update(dt) {
        if (wait > 0 && !ctx.over) { wait -= dt * ctx.speed; if (wait <= 0) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        card(g, X0 - 12, Y0 - 12, G * CS + 24, G * CS + 24, { fill: "#8a6a4a", fill2: "#5f452c", r: 28 });
        for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) { g.fillStyle = (r + c) % 2 ? "#e6c48c" : "#efd3a0"; g.fillRect(X0 + c * CS, Y0 + r * CS, CS, CS); }
        for (const p of pads) {
          const x = X0 + p.c * CS + CS / 2, y = Y0 + p.r * CS + CS / 2;
          g.strokeStyle = p.done ? "#2fa04a" : ctx.hintOn && crates.some((k) => k.w.id === p.w.id && !k.placed) ? "#ffd93d" : "#c0872d";
          g.lineWidth = 6; g.setLineDash(p.done ? [] : [10, 8]); rr(g, x - 34, y - 34, 68, 68, 14); g.stroke(); g.setLineDash([]);
          ctx.item(g, p.w, padMode, x, y, 32, { alpha: p.done ? 0.55 : 1 });
          if (p.done) txt(g, "✔", x + 22, y - 22, { size: 30, color: "#2fa04a", stroke: "#fff", sw: 6 });
        }
        for (const k of crates) {
          if (k.placed) continue;
          const x = X0 + k.c * CS + CS / 2, y = Y0 + k.r * CS + CS / 2;
          g.save();
          card(g, x - 35, y - 35, 70, 70, { fill: "#d29a55", fill2: "#9a6531", border: "#6b4420", r: 14 });
          g.strokeStyle = "rgba(90,50,10,.5)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 27, y - 27); g.lineTo(x + 27, y + 27); g.moveTo(x + 27, y - 27); g.lineTo(x - 27, y + 27); g.stroke();
          g.restore();
          ctx.item(g, k.w, padMode === "w2p" ? "p2w" : k.w.emoji ? "w2p" : "w2e", x, y, 30);
        }
        person(g, X0 + me.c * CS + CS / 2, Y0 + me.r * CS + CS / 2 + 36, 0.52, look(), ctx.t);
      },
      dir: send,
      hint() {},
      solve() { const d = plan(); if (d) send(d); },
    };
  },
};

/* 11 ─ LABERINTO: find the picture of your word inside the hedge maze ───── */
export const laberinto: GameDef = {
  id: "laberinto", mechanic: "maze", name: { es: "El Laberinto", en: "The Maze" }, icon: "🌿",
  howto: { es: "Camina por el laberinto. Busca el dibujo de la palabra.", en: "Walk through the maze. Find the picture of the word." },
  goal: 8, theme: "meadow", dpad: true, swipe: true, repeat: true,
  make(ctx) {
    const COLS = 9, ROWS = 9, CS = 62, X0 = 81, Y0 = 200;
    let open: boolean[][][] = []; // [r][c][dirIndex]  0 up 1 right 2 down 3 left
    const DI: Dir[] = ["up", "right", "down", "left"];
    let me = { c: 0, r: ROWS - 1, x: 0, y: 0 };
    let rd!: Round, items: Array<{ c: number; r: number; w: Word }> = [];
    const gen = () => {
      open = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => [false, false, false, false]));
      const vis = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
      const st: Array<[number, number]> = [[0, ROWS - 1]];
      vis[ROWS - 1][0] = true;
      while (st.length) {
        const [c, r] = st[st.length - 1];
        const nb = shuffle([0, 1, 2, 3]).filter((i) => { const nc = c + DV[DI[i]][0], nr = r + DV[DI[i]][1]; return nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && !vis[nr][nc]; });
        if (!nb.length) { st.pop(); continue; }
        const i = nb[0], nc = c + DV[DI[i]][0], nr = r + DV[DI[i]][1];
        open[r][c][i] = true; open[nr][nc][(i + 2) % 4] = true; vis[nr][nc] = true; st.push([nc, nr]);
      }
    };
    const bfs = (sc: number, sr: number) => {
      const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(-1) as number[]);
      const prev: Record<string, [number, number, Dir]> = {};
      dist[sr][sc] = 0;
      const q: Array<[number, number]> = [[sc, sr]];
      while (q.length) {
        const [c, r] = q.shift()!;
        for (let i = 0; i < 4; i++) if (open[r][c][i]) {
          const nc = c + DV[DI[i]][0], nr = r + DV[DI[i]][1];
          if (dist[nr][nc] < 0) { dist[nr][nc] = dist[r][c] + 1; prev[`${nc},${nr}`] = [c, r, DI[i]]; q.push([nc, nr]); }
        }
      }
      return { dist, prev };
    };
    const spawn = () => {
      gen();
      me.c = Math.floor(rand(0, COLS)); me.r = ROWS - 1;
      if (!open[me.r][me.c]) me.c = 0;
      me.x = X0 + me.c * CS + CS / 2; me.y = Y0 + me.r * CS + CS / 2;
      rd = ctx.round(3);
      const { dist } = bfs(me.c, me.r);
      const cells: Array<[number, number]> = [];
      const leaf = (c: number, r: number) => open[r][c].filter(Boolean).length === 1;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (dist[r][c] >= 6 && leaf(c, r)) cells.push([c, r]);
      const ch = shuffle(cells);
      items = [];
      for (const w of rd.options) {
        const k = ch.findIndex(([c, r]) => items.every((i) => Math.abs(i.c - c) + Math.abs(i.r - r) > 3));
        const [c, r] = ch.splice(k >= 0 ? k : 0, 1)[0] ?? [Math.floor(rand(0, COLS)), Math.floor(rand(0, ROWS))];
        items.push({ c, r, w });
      }
    };
    spawn();
    const move = (d: Dir) => {
      if (ctx.over) return;
      const i = DI.indexOf(d);
      if (!open[me.r][me.c][i]) return;
      me.c += DV[d][0]; me.r += DV[d][1];
      const k = items.findIndex((it) => it.c === me.c && it.r === me.r);
      if (k >= 0) {
        const it = items[k], ok = it.w.id === rd.target.id;
        const x = X0 + me.c * CS + CS / 2, y = Y0 + me.r * CS + CS / 2;
        ctx.say(it.w.es);
        ctx.answer(ok, x, y, rd.target);
        ctx.fx.burst(x, y, ok ? "#c3f675" : "#714722", 43);
        ctx.fx.burst(x, y, ok ? "#fff3a8" : "#c18956", 28);
        ctx.sfx(ok ? "jump" : "flip");
        if (ok && [3, 5, 10].includes(ctx.progress)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
        if (!ctx.over) spawn();
      }
    };
    return {
      update(dt) {
        const tx = X0 + me.c * CS + CS / 2, ty = Y0 + me.r * CS + CS / 2;
        const step = 620 * dt * ctx.speed;
        me.x += clamp(tx - me.x, -step, step); me.y += clamp(ty - me.y, -step, step);
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        card(g, X0 - 14, Y0 - 14, COLS * CS + 28, ROWS * CS + 28, { fill: "#fff9df", fill2: "#f1e3b0", r: 24 });
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { g.fillStyle = (r + c) % 2 ? "rgba(190,160,80,.14)" : "rgba(255,255,255,.2)"; g.fillRect(X0 + c * CS, Y0 + r * CS, CS, CS); }
        g.lineCap = "round";
        for (const [w, col] of [[16, "#1f6b3a"], [9, "#3fae5f"]] as const) {
          g.strokeStyle = col; g.lineWidth = w; g.beginPath();
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            const x = X0 + c * CS, y = Y0 + r * CS;
            if (!open[r][c][0] && true) { g.moveTo(x, y); g.lineTo(x + CS, y); }
            if (!open[r][c][3]) { g.moveTo(x, y); g.lineTo(x, y + CS); }
            if (r === ROWS - 1) { g.moveTo(x, y + CS); g.lineTo(x + CS, y + CS); }
            if (c === COLS - 1) { g.moveTo(x + CS, y); g.lineTo(x + CS, y + CS); }
          }
          g.stroke();
        }
        for (const it of items) ctx.item(g, it.w, rd.mode, X0 + it.c * CS + CS / 2, Y0 + it.r * CS + CS / 2, 35, { hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0 });
        person(g, me.x, me.y + 28, 0.42, look(), ctx.t, { walk: Math.abs(X0 + me.c * CS + CS / 2 - me.x) + Math.abs(Y0 + me.r * CS + CS / 2 - me.y) > 3 ? 1 : 0 });
      },
      dir: move,
      solve() {
        const t = items.find((i) => i.w.id === rd.target.id);
        if (!t) return;
        const { prev } = bfs(me.c, me.r);
        let cur: [number, number] = [t.c, t.r], first: Dir | null = null;
        while (!(cur[0] === me.c && cur[1] === me.r)) {
          const p = prev[`${cur[0]},${cur[1]}`];
          if (!p) return;
          first = p[2]; cur = [p[0], p[1]];
        }
        if (first) move(first);
      },
    };
  },
};

export type { GameCtx };
void pick; void emoji;
