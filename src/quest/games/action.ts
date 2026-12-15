import { line, oval } from "./field";
import { backdrop, card, clamp, emoji, lin, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";
import { dist, rand } from "./kit";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 19 ─ ESCALADA: bounce up the hill — land on the platform with your word ── */
export const escalada: GameDef = {
  id: "escalada", mechanic: "doodle-climb", name: { es: "Sube la Colina", en: "Climb the Hill" }, icon: "⛰️",
  howto: { es: "Guía al peregrino hasta la piedra correcta.", en: "Guide the pilgrim onto the matching stone." },
  goal: 10, theme: "desert",
  make(ctx) {
    type Pl = { x: number; y: number; w?: Word; row: number; gone: number; done: boolean; wide?: boolean };
    const plats: Pl[] = [{ x: 360, y: 900, row: 0, gone: 0, done: true, wide: true }];
    const P = { x: 360, y: 880, vy: -1000, face: 1 };
    let ready=0, keyboard=false, cam = 0, row = 0, rd!: Round, safe = { x: 360, y: 900 }, softMiss = 0;
    const rowY = (k: number) => 900 - k * 210;
    const genRow = () => {
      row++; ready=2.65;
      // Retire labels as soon as their round ends. Keep only the landing ledge.
      for (let j=plats.length-1;j>=0;j--) {
        if(plats[j].row<row-1||!plats[j].done) plats.splice(j,1);
        else plats[j].w=undefined;
      }
      softMiss = 0; // the first stray bounce on a wrong word in each row is free
      rd = ctx.round(3);
      const xs = shuffle([120, 360, 600]);
      rd.options.forEach((w, i) => plats.push({ x: clamp(xs[i] + rand(-30, 30), 90, 630), y: rowY(row), w, row, gone: 0, done: false }));
    };
    genRow();
    return {
      update(dt) {
        if (ctx.over) return;
        dt *= ctx.speed; ready-=dt;
        let tx = keyboard ? P.x : ctx.ptr.x;
        if (ctx.held("left")) tx = P.x - 300;
        if (ctx.held("right")) tx = P.x + 300;
        const dx = clamp(tx - P.x, -950 * dt, 950 * dt);
        P.x = clamp(P.x + dx, 40, 680);
        if (Math.abs(dx) > 1) P.face = dx > 0 ? 1 : -1;
        if(ready>0)return;
        const prev = P.y;
        P.vy += 2010 * dt;
        P.y += P.vy * dt;
        if (P.vy > 0) {
          for (const pl of plats) {
            if (pl.gone > 0) continue;
            if (prev <= pl.y + 2 && P.y >= pl.y && Math.abs(P.x - pl.x) < (pl.wide ? 400 : 82)) {
              P.y = pl.y; P.vy = -1050; ctx.sfx("jump");
              if (pl.w && !pl.done) {
                if (pl.w.id === rd.target.id) { pl.done = true; safe = { x: pl.x, y: pl.y }; ctx.answer(true, pl.x, pl.y - cam - 80); if (!ctx.over) genRow(); }
                else { pl.gone = .001; ctx.answer(false, pl.x, pl.y - cam - 80, undefined, softMiss++ === 0); }
              } else if (pl.done) safe = { x: pl.x, y: pl.y };
              break;
            }
          }
        }
        cam = Math.min(cam, P.y - 600);
        if (P.y - cam > 1120) { ctx.hurt(P.x, 960); P.x = safe.x; P.y = safe.y - 2; P.vy = -1050; }
        for (const pl of plats) if (pl.gone > 0) pl.gone += dt;
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "desert", ctx.t);
        for (const pl of plats) {
          const sy = pl.y - cam;
          if (sy < -120 || sy > 1100 || pl.gone > 0.6) continue;
          g.save(); g.globalAlpha = pl.gone > 0 ? 1 - pl.gone / 0.6 : 1; g.translate(0, pl.gone > 0 ? pl.gone * 80 : 0);
          if (pl.wide) { g.fillStyle = lin(g, 0, sy, 0, sy + 120, [[0, "#c79a58"], [1, "#8a6030"]]); g.fillRect(0, sy, 720, 140); }
          else {
            g.fillStyle = "rgba(60,30,0,.25)"; g.beginPath(); g.ellipse(pl.x, sy + 22, 80, 12, 0, 0, 6.283); g.fill();
            card(g, pl.x - 72, sy, 144, 34, { fill: "#d9b27a", fill2: "#a3763c", border: "#f0d8a8", r: 17, shadow: 6 });
            if (pl.w) ctx.item(g, pl.w, rd.mode, pl.x, sy - 56, 78, { hl: ctx.hintOn && pl.w.id === rd.target.id ? 1 : 0, alpha: pl.done ? 0.5 : 1 });
          }
          g.restore();
        }
        if(ready>0) line(g,220,950,220+280*ready/2.65,950,"#ffd45e",8);
        person(g, P.x, P.y - cam + 4, 0.55, look(), ctx.t, { face: P.face, walk: 0.3 });
      },
      dir(){keyboard=true;}, down(){keyboard=false;},move(){keyboard=false;},
      dbg:()=>({P,cam,row,ready}),
      hint(){ctx.sfx("flip");},
      solve() {
        const t = plats.find((p) => p.w && !p.done && p.gone === 0 && p.row === row && p.w.id === rd.target.id);
        return t ? { x: t.x, y: 700 } : undefined;
      },
    };
  },
};

/* 20 ─ CARRILES: run down the road and pick the lane with your word ─────── */
export const carriles: GameDef = {
  id: "carriles", mechanic: "lane-runner", name: { es: "Corre por el Carril", en: "Lane Runner" }, icon: "🏃",
  howto: { es: "Toca o desliza para cambiar de carril. Cruza la puerta correcta.", en: "Tap or swipe to change lanes. Run through the right gate." },
  goal: 8, theme: "cave", swipe: true,
  make(ctx) {
    const LX = [150, 360, 570], PY = 800;
    let lane = 1, px = 360, scroll = 0, wait = 0.5;
    let gate: { y: number; rd: Round; done: boolean } | null = null;
    return {
      update(dt) {
        dt *= ctx.speed; px += (LX[lane] - px) * Math.min(1, dt * 14);
        scroll += 330 * dt;
        if (ctx.over) return;
        if (!gate) { wait -= dt; if (wait <= 0) gate = { y: 210, rd: ctx.round(3), done: false }; return; }
        gate.y += 194 * dt;
        if (!gate.done && gate.y >= PY - 30) {
          gate.done = true;
          const ok = gate.rd.options[lane].id === gate.rd.target.id;
          ctx.answer(ok, LX[lane], PY - 60);
        }
        if (gate.y > 1010) { gate = null; wait = 0.4; }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "cave", ctx.t);
        g.fillStyle = lin(g, 0, 200, 0, 1000, [[0, "#3a3050"], [1, "#2a2140"]]);
        g.fillRect(40, 200, 640, 800);
        g.fillStyle = lin(g, 0, 200, 0, 1000, [[0, "#6b5a86"], [1, "#4b3c66"]]);
        g.beginPath(); g.moveTo(250, 200); g.lineTo(470, 200); g.lineTo(700, 1000); g.lineTo(20, 1000); g.closePath(); g.fill();
        g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 5; g.setLineDash([34, 30]); g.lineDashOffset = -scroll;
        for (const x of [255, 465]) { g.beginPath(); g.moveTo(x - (x - 360) * 0.0, 200); g.lineTo(x + (x - 360) * 0.9, 1000); g.stroke(); }
        g.setLineDash([]);
        if (gate) {
          const gy = gate.y, big = Math.min(1.05, 0.45 + gate.y / 1400);
          g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(40, gy - 70 * big, 640, 8);
          gate.rd.options.forEach((w, i) => {
            const x = 360 + (LX[i] - 360) * (0.45 + gy / 1000 * 0.55);
            const hl = ctx.hintOn && w.id === gate!.rd.target.id ? 1 : 0;
            card(g, x - 92 * big, gy - 80 * big, 184 * big, 130 * big, { fill: "#fff6d6", fill2: "#f0cf7a", r: 26 * big, glow: hl ? "#ffd93d" : undefined });
            ctx.item(g, w, gate!.rd.mode, x, gy - 14 * big, 78 * big);
          });
        }
        oval(g,px,PY+32,72,16,"#7cffff88");
        person(g, px, PY + 30, 0.9, look(), ctx.t, { walk: 1, face: 1 });
      },
      down(p) { if (!ctx.over) ctx.sfx("tick"); if (!ctx.over) lane = LX.reduce((b, x, i) => (Math.abs(x - p.x) < Math.abs(LX[b] - p.x) ? i : b), 0); },
      dir(d) { ctx.sfx("tick"); if (d === "left") lane = Math.max(0, lane - 1); if (d === "right") lane = Math.min(2, lane + 1); },
      dbg:()=>({gate,lane}),
      hint(){ctx.sfx("flip");},
      solve() {
        if (!gate || gate.done) return;
        const t = gate.rd.options.findIndex((w) => w.id === gate!.rd.target.id);
        if(lane!==t)this.down?.({ x: LX[t], y: 600 });
      },
    };
  },
};

/* 21 ─ PLINKO: drop the coin so it lands in the bucket with your word ───── */
export const plinko: GameDef = {
  id: "plinko", mechanic: "plinko-drop", name: { es: "Monedas y Cestas", en: "Coin Drop" }, icon: "🪙",
  howto: { es: "Toca arriba para soltar la moneda. Mueve el dedo para guiarla a la cesta correcta.", en: "Tap the top to drop the coin. Move your finger to steer it into the right bucket." },
  goal: 7, theme: "sunset",
  make(ctx) {
    let rd!: Round, coin: { x: number; y: number; vx: number; vy: number } | null = null, wait = 0;
    const pegs: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < 4; r++) for (let j = 0; j < (r % 2 ? 5 : 6); j++) pegs.push({ x: (r % 2 ? 120 : 60) + j * 120, y: 400 + r * 100 });
    const spawn = () => { rd = ctx.round(3); coin = null; };
    spawn();
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        if (!coin) return;
        for (let k = 0; k < 3; k++) {
          const h = dt / 3;
          coin.vy += 1500 * ctx.speed * h;
          // steer: the coin leans toward the finger, so aiming is a skill, not luck
          coin.vx += clamp(ctx.ptr.x - coin.x, -260, 260) * 3.2 * h;
          coin.vx *= 1 - 0.9 * h;
          coin.x += coin.vx * h; coin.y += coin.vy * h;
          if (coin.x < 30) { coin.x = 30; coin.vx = Math.abs(coin.vx) * 0.6; }
          if (coin.x > 690) { coin.x = 690; coin.vx = -Math.abs(coin.vx) * 0.6; }
          for (const p of pegs) {
            const dx = coin.x - p.x, dy = coin.y - p.y, d = Math.hypot(dx, dy), rr2 = 12 + 18;
            if (d < rr2 && d > 0.01) {
              const nx = dx / d, ny = dy / d, vn = coin.vx * nx + coin.vy * ny;
              if (vn < 0) { coin.vx -= 1.45 * vn * nx; coin.vy -= 1.45 * vn * ny; coin.vx += rand(-7, 7); ctx.sfx("tick"); }
              coin.x = p.x + nx * rr2; coin.y = p.y + ny * rr2;
            }
          }
        }
        if (coin.y > 850) {
          const idx = clamp(Math.floor(coin.x / 240), 0, 2), ok = rd.options[idx].id === rd.target.id;
          ctx.answer(ok, coin.x, 850);
          coin = null; wait = 0.9;
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        card(g, 14, 230, 692, 770, { fill: "rgba(255,255,255,.18)", fill2: "rgba(255,255,255,.06)", border: "rgba(255,255,255,.35)", r: 34 });
        for (const p of pegs) { g.fillStyle = "#fff"; g.shadowColor = "rgba(255,255,255,.7)"; g.shadowBlur = 10; g.beginPath(); g.arc(p.x, p.y, 12, 0, 6.283); g.fill(); }
        g.shadowBlur = 0;
        rd.options.forEach((w, i) => {
          const x = i * 240 + 120, hl = ctx.hintOn && w.id === rd.target.id;
          card(g, x - 112, 840, 224, 150, { fill: hl ? "#fff3b0" : "#ffe0b8", fill2: hl ? "#ffd24d" : "#e0904a", border: "#fff", r: 28, glow: hl ? "#ffd93d" : undefined });
          ctx.item(g, w, rd.mode, x, 925, 78);
        });
        if (!coin && !ctx.over && wait <= 0) { g.globalAlpha = 0.6; g.fillStyle = "#ffd93d"; g.beginPath(); g.arc(clamp(ctx.ptr.x, 40, 680), 270, 18, 0, 6.283); g.fill(); g.globalAlpha = 1; txt(g, "Toca para soltar", 360, 300, { size: 24, color: "#fff", stroke: "rgba(40,20,70,.6)", sw: 6 }); }
        if (coin) { g.fillStyle = lin(g, coin.x - 18, coin.y - 18, coin.x + 18, coin.y + 18, [[0, "#fff3a0"], [1, "#e0a020"]]); g.strokeStyle = "#a86f00"; g.lineWidth = 3; g.beginPath(); g.arc(coin.x, coin.y, 18, 0, 6.283); g.fill(); g.stroke(); }
      },
      down(p) { if (!ctx.over && !coin && wait <= 0) { coin = { x: clamp(p.x, 40, 680), y: 270, vx: 0, vy: 0 }; ctx.sfx("pop"); } },
      solve() {
        if (coin || wait > 0) return;
        const i = rd.options.findIndex((w) => w.id === rd.target.id);
        return { x: i * 240 + 120, y: 300 };
      },
    };
  },
};

/* 22 ─ INVASORES: tap under the alien that carries your word ────────────── */
export const invasores: GameDef = {
  id: "invasores", mechanic: "invaders", name: { es: "Invasores de Palabras", en: "Word Invaders" }, icon: "👾",
  howto: { es: "Toca debajo del invasor con la palabra correcta. La nave dispara.", en: "Tap under the invader with the right word. Your ship fires." },
  goal: 9, theme: "night",
  make(ctx) {
    type Al = { w: Word; x0: number; y: number; dead: number; ph: number };
    let elapsed=0, cursor=-1;
    let rd!: Round, al: Al[] = [], ship = 360, want: number | null = null, bullet: { x: number; y: number } | null = null, wait = 0;
    const ax = (a: Al) => a.x0 + (Math.abs(Math.floor(elapsed*3)%8-4)-2)*17;
    const spawn = () => {
      rd = ctx.round(4); elapsed=0; cursor=-1; want=null; bullet=null;
      al = rd.options.map((w, i) => ({ w, x0: 110 + i * 167, y: 290 + (i % 2) * 123, dead: 0, ph: i * 0.8 }));
    };
    spawn();
    return {
      update(dt) {
        if (ctx.over) return; dt*=ctx.speed; elapsed+=dt;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        const tx = want ?? clamp(ctx.ptr.x, 50, 670);
        ship += clamp(tx - ship, -1900 * dt, 1900 * dt);
        if (want != null && Math.abs(ship - want) < 18 && !bullet) { bullet = { x: ship, y: 880 }; want = null; ctx.sfx("pop"); }
        for (const a of al) { if (a.dead > 0) a.dead += dt; else a.y += 27 * dt; }
        if (bullet) {
          bullet.y -= 1500 * dt;
          for (const a of al) if (!a.dead && Math.abs(bullet.x - ax(a)) < 62 && Math.abs(bullet.y - a.y) < 52) {
            a.dead = 0.001; bullet = null;
            const ok = a.w.id === rd.target.id;
            ctx.answer(ok, ax(a), a.y);
            if (ok) { al.forEach((o) => { if (!o.dead) o.dead = 0.001; }); wait = 0.9; }
            break;
          }
          if (bullet && bullet.y < 200) bullet = null;
        }
        const t = al.find((a) => a.w.id === rd.target.id && !a.dead);
        if (t && t.y > 780) { ctx.hurt(ax(t), t.y); al.forEach((o) => (o.dead = 0.001)); wait = 0.7; }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        for (const a of al) {
          if (a.dead > 0.5) continue;
          const x = ax(a);
          g.save(); g.globalAlpha = a.dead > 0 ? 1 - a.dead * 2 : 1; g.translate(x, a.y);
          g.fillStyle = "rgba(160,120,255,.25)"; g.beginPath(); g.ellipse(0, 6, 82, 26, 0, 0, 6.283); g.fill();
          g.fillStyle = lin(g, 0, -20, 0, 30, [[0, "#c9b8ff"], [1, "#7a5ad6"]]); g.beginPath(); g.ellipse(0, 6, 76, 26, 0, 0, 6.283); g.fill();
          g.fillStyle = "rgba(180,240,255,.55)"; g.beginPath(); g.ellipse(0, -8, 44, 34, 0, Math.PI, 0); g.fill();
          g.fillStyle = "#ffe27a"; for (const dx of [-48, -16, 16, 48]) { g.beginPath(); g.arc(dx, 12, 5, 0, 6.283); g.fill(); }
          g.restore();
          ctx.item(g, a.w, rd.mode, x, a.y - 12, 62, { hl: ctx.hintOn && a.w.id === rd.target.id ? 1 : 0, alpha: a.dead > 0 ? 1 - a.dead * 2 : 1 });
        }
        if (bullet) { g.fillStyle = "#ffe27a"; g.shadowColor = "#ffe27a"; g.shadowBlur = 16; rr(g, bullet.x - 5, bullet.y - 22, 10, 36, 5); g.fill(); g.shadowBlur = 0; }
        g.save(); g.translate(ship, 920);
        g.fillStyle = lin(g, 0, -40, 0, 30, [[0, "#ffffff"], [1, "#8ea4d8"]]);
        g.beginPath(); g.moveTo(0, -50); g.lineTo(34, 24); g.lineTo(0, 10); g.lineTo(-34, 24); g.closePath(); g.fill();
        g.fillStyle = "#ff6b6b"; g.beginPath(); g.moveTo(0, 14); g.lineTo(10, 38 + Math.sin(ctx.t * 30) * 4); g.lineTo(-10, 38 + Math.sin(ctx.t * 30) * 4); g.fill();
        g.restore();
        if(cursor>=0) line(g,ax(al[cursor]),al[cursor].y+52,ax(al[cursor]),848,"#69eafc88",5);
      },
      down(p) { if (!ctx.over && wait <= 0 && !bullet) want = clamp(p.x, 50, 670); },
      dir(d){cursor=(cursor+(d==="left"?3:1)+4)%4;ctx.sfx("tick");},
      act(){if(cursor>=0)this.down?.({x:ax(al[cursor]),y:800});},
      dbg:()=>({al,ship,bullet}),
      hint(){ctx.sfx("flip");},
      solve() {
        const t = al.find((a) => a.w.id === rd.target.id && !a.dead);
        if (t && elapsed>2.3 && !bullet && wait<=0 && want===null)this.down?.({x:ax(t),y:700});
      },
    };
  },
};

/* 23 ─ HONDA: pull back the sling and hit the crate that holds your word ── */
export const honda: GameDef = {
  id: "honda", mechanic: "slingshot", name: { es: "La Honda de David", en: "David's Sling" }, icon: "🪨",
  howto: { es: "Jala la honda hacia atrás y suelta. Golpea la caja correcta.", en: "Pull the sling back and let go. Hit the right crate." },
  goal: 9, theme: "meadow",
  make(ctx) {
    type Cr = { w: Word; x: number; y: number; dead: number };
    const A = { x: 130, y: 790 }, G = 1300, K = 6.2, MAXP = 170;
    let remainder=0, elapsed=0, index=0;
    let rd!: Round, crates: Cr[] = [], pull: { x: number; y: number } | null = null, rock: { x: number; y: number; vx: number; vy: number } | null = null, wait = 0;
    const sim = (vx: number, vy: number): Cr | null => {
      let x = A.x, y = A.y;
      for (let t = 0; t < 3.5; t += 1 / 60) {
        vy += G / 60; x += vx / 60; y += vy / 60;
        for (const c of crates) if (!c.dead && Math.abs(x - c.x) < 74 && Math.abs(y - c.y) < 74) return c;
        if (y > 930 || x > 760) return null;
      }
      return null;
    };
    const vel = (p: { x: number; y: number }) => ({ vx: (A.x - p.x) * K, vy: (A.y - p.y) * K });
    const findShot = (t: Cr | undefined): { x: number; y: number } | undefined => {
      if (!t) return undefined;
      for (let L = 90; L <= MAXP; L += 10) for (let th = 0.15; th < 1.3; th += 0.025) {
        const p = { x: A.x - L * Math.cos(th), y: A.y + L * Math.sin(th) };
        if (p.y > 955 || p.x<2) continue;
        const { vx, vy } = vel(p);
        if (sim(vx, vy) === t) return p;
      }
      return undefined;
    };
    const spawn = () => {
      rd=ctx.round(3);elapsed=0;index=0;
      for (let attempt = 0; attempt < 40; attempt++) {
        crates = [];
        let t = 0;
        while (crates.length < 3 && t++ < 400) {
          const x = rand(430, 640), y = rand(540, 780);
          if (crates.every((c) => Math.abs(c.x - x) > 135 || Math.abs(c.y - y) > 135)) crates.push({ w: rd.options[crates.length], x, y, dead: 0 });
        }
        if (crates.length === 3 && findShot(crates.find((c) => c.w.id === rd.target.id))) break; // always a hittable target
      }
      if(crates.length!==3||!findShot(crates.find(c=>c.w.id===rd.target.id))) {
        crates=rd.options.map((w,i)=>({w,x:460+(i%2)*155,y:490+145*i,dead:0}));
      }
      rock = null; pull = null;
    };
    spawn();
    return {
      update(dt) {
        dt*=ctx.speed; elapsed+=dt;
        for (const c of crates) if (c.dead > 0) c.dead += dt;
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        if (!rock) return;
        // Match the preview integrator at every armor speed and refresh rate.
        remainder+=dt;
        while(rock && remainder>=1/60){
          remainder-=1/60;
          rock.vy += G / 60; rock.x += rock.vx / 60; rock.y += rock.vy / 60;
          for (const c of crates) if (!c.dead && Math.abs(rock.x - c.x) < 74 && Math.abs(rock.y - c.y) < 74) {
            c.dead = 0.001; rock = null; ctx.sfx("pop");
            const ok = c.w.id === rd.target.id;
            ctx.answer(ok, c.x, c.y);
            if (ok) { crates.forEach((o) => { if (!o.dead) o.dead = 0.001; }); wait = 0.9; }
            return;
          }
          if (rock.y > 935 || rock.x > 760 || rock.x < -40) rock = null;
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        g.fillStyle = "#5aa84a"; g.fillRect(0, 930, 720, 100);
        for (const c of crates) {
          if (c.dead > 0.6) continue;
          g.save(); g.globalAlpha = c.dead > 0 ? 1 - c.dead / 0.6 : 1; g.translate(c.x, c.y); g.rotate(c.dead * 2);
          card(g, -62, -62, 124, 124, { fill: "#d9a35b", fill2: "#a06a30", border: "#6b4420", r: 16, glow: ctx.hintOn && c.w.id === rd.target.id ? "#ffd93d" : undefined });
          g.restore();
          if (!c.dead) ctx.item(g, c.w, rd.mode, c.x, c.y, 62);
        }
        // sling
        g.strokeStyle = "#7a4a22"; g.lineWidth = 16; g.lineCap = "round";
        g.beginPath(); g.moveTo(A.x, 930); g.lineTo(A.x, A.y + 30); g.moveTo(A.x, A.y + 30); g.lineTo(A.x - 30, A.y - 20); g.moveTo(A.x, A.y + 30); g.lineTo(A.x + 30, A.y - 20); g.stroke();
        const rp = pull ?? (rock ? null : { x: A.x, y: A.y });
        if (rp) {
          g.strokeStyle = "#3a2410"; g.lineWidth = 7;
          g.beginPath(); g.moveTo(A.x - 30, A.y - 20); g.lineTo(rp.x, rp.y); g.lineTo(A.x + 30, A.y - 20); g.stroke();
          g.fillStyle = "#8a8f9c"; g.beginPath(); g.arc(rp.x, rp.y, 20, 0, 6.283); g.fill(); g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.arc(rp.x - 6, rp.y - 6, 7, 0, 6.283); g.fill();
          if (pull) {
            const { vx, vy } = vel(pull);
            g.fillStyle = "rgba(255,255,255,.85)";
            let x = A.x, y = A.y, v = vy;
            for (let i = 1; i <= 9; i++) { const t = i * 0.07; x = A.x + vx * t; y = A.y + vy * t + 0.5 * G * t * t; void v; g.beginPath(); g.arc(x, y, 6 - i * 0.3, 0, 6.283); g.fill(); }
          }
        }
        if (rock) { g.fillStyle = "#8a8f9c"; g.beginPath(); g.arc(rock.x, rock.y, 20, 0, 6.283); g.fill(); }
        if(rock)oval(g,rock.x-5,rock.y-6,7,5,"#fff9");
        person(g, A.x - 80, 928, 0.55, look(), ctx.t);
      },
      down(p) { if (!ctx.over && !rock && wait <= 0 && dist(p.x, p.y, A.x, A.y) < 150) pull = { x: p.x, y: p.y }; },
      move(p) {
        if (!pull) return;
        const dx = p.x - A.x, dy = p.y - A.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, MAXP / d);
        pull = { x: A.x + dx * k, y: Math.min(A.y + dy * k, 960) };
      },
      up() {
        if (!pull) return;
        const d = dist(pull.x, pull.y, A.x, A.y);
        if (d > 25) { const { vx, vy } = vel(pull); remainder=0; rock = { x: A.x, y: A.y, vx, vy }; ctx.sfx("pop"); }
        pull = null;
      },
      dir(d){if(rock||wait>0)return;index=(index+(d==="left"||d==="up"?2:1))%3;pull=findShot(crates[index])??null;ctx.sfx("tick");},
      act(){this.up?.(A);},dbg:()=>({rock,pull,crates}),
      hint(){ctx.sfx("flip");},
      solve() {
        if (rock || wait > 0 || elapsed<2.15) return;
        const p = findShot(crates.find((c) => c.w.id === rd.target.id && !c.dead));
        if(p){this.down?.(A);this.move?.(p);this.up?.(p);}
      },
    };
  },
};
void emoji;
