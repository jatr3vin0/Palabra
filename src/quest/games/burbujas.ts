// CONTRACT fixed: [burbujas: bubble colors and grid, cannon and launch rules, instructions]   swappable: [four word cards that load the cannon]
/**
 * BURBUJAS (Puzzle Bobble style). A cluster of coloured bubbles hangs from the ceiling. The prompt names a word; the right card loads
 * your cannon with a bubble, aim and shoot to pop 3+ of a colour (anything left hanging loose falls). A WRONG card costs a life AND the
 * ceiling drops one row. If the cluster reaches the line, you lose a life (never a word) and the lowest rows are swept away.
 */
import { backdrop, card, rr, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import { wordImpact, type RoundWord as Word } from "./kit";

const COL = ["#ff5d73", "#ffcf3f", "#3ec6ff", "#5bd66f", "#b07cff"];
const RAD = 36, TOP = 205, ROWH = 62, LINE = 640, MAXR = 7;
const colsOf = (r: number) => (r % 2 ? 9 : 10);
const cx = (r: number, c: number) => RAD + c * 72 + (r % 2) * RAD;
const cy = (r: number) => TOP + RAD + r * ROWH;
const nbrs = (r: number, c: number): Array<[number, number]> => {
  const o = r % 2 ? 1 : 0; // odd rows are shifted right by half a bubble
  return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]];
};

export const burbujas: GameDef = {
  id: "burbujas", mechanic: "bubble-shooter", name: { es: "Burbujas de Palabras", en: "Word Bubbles" }, icon: "🫧",
  howto: { es: "Elige la palabra correcta para cargar el cañón. Apunta y dispara: junta 3 burbujas del mismo color.", en: "Pick the right word to load the cannon. Aim and shoot: match 3 bubbles of a colour." },
  goal: 8, theme: "water", dpad: true,
  make(ctx: GameCtx) {
    ctx.manualEnd = true;
    let grid: Array<Array<number | null>> = [];
    let rd!: Round, phase: "ask" | "aim" | "fly" | "wait" = "ask", shot = { x: 360, y: 700, vx: 0, vy: 0, k: 0 }, loaded = 0, wait = 0, selected = -1, aimX = 360, charged = false;
    const falling: Array<{ x: number; y: number; vy: number; k: number }> = [];
    const popping: Array<{ x: number; y: number; k: number; t: number }> = [];
    const cardX = (i: number) => 99 + i * 174, CY = 726;
    const nColors = () => (ctx.speed > 1.3 ? 5 : 4);
    const fillRows = (n: number) => { for (let r = 0; r < n; r++) grid.push(Array.from({ length: colsOf(r) }, () => Math.floor(Math.random() * nColors()))); };
    const reindex = () => { grid = grid.map((row, r) => { const want = colsOf(r); const out = row.slice(0, want); while (out.length < want) out.push(null); return out; }); };
    fillRows(3);
    const spawn = () => { if (ctx.over) return; rd = ctx.round(4); selected = -1; phase = "ask"; };
    spawn();

    const colorsLeft = () => { const s = new Set<number>(); grid.forEach((row) => row.forEach((k) => { if (k != null) s.add(k); })); return [...s]; };
    const descend = () => {
      // one new row appears at the top, everything else moves down a row
      grid.unshift(Array.from({ length: 10 }, () => Math.floor(Math.random() * nColors())));
      reindex();
    };
    const lowest = () => { for (let r = grid.length - 1; r >= 0; r--) if (grid[r].some((k) => k != null)) return r; return -1; };
    const check = () => {
      if (lowest() >= MAXR) {
        ctx.hurt(360, LINE);
        grid.splice(Math.max(0, MAXR - 3), grid.length);
      }
      if (lowest() < 0) fillRows(3);
      while (grid.length && grid[grid.length - 1].every((k) => k == null) && grid.length > 3) grid.pop();
    };
    const attach = () => {
      // nearest empty cell to where the bubble stopped
      let best: [number, number] | null = null, bd = 1e9;
      for (let r = 0; r <= Math.min(MAXR + 1, grid.length); r++) {
        for (let c = 0; c < colsOf(r); c++) {
          if (grid[r]?.[c] != null) continue;
          const ok = r === 0 || nbrs(r, c).some(([a, b]) => grid[a]?.[b] != null);
          if (!ok) continue;
          const d = Math.hypot(cx(r, c) - shot.x, cy(r) - shot.y);
          if (d < bd) { bd = d; best = [r, c]; }
        }
      }
      if (!best) return;
      const [r, c] = best;
      while (grid.length <= r) grid.push(Array.from({ length: colsOf(grid.length) }, () => null));
      grid[r][c] = shot.k;
      // pop a same-colour cluster of 3+
      const seen = new Set<string>(), st: Array<[number, number]> = [[r, c]];
      seen.add(r + "," + c);
      while (st.length) {
        const [y, x] = st.pop()!;
        for (const [a, b] of nbrs(y, x)) if (grid[a]?.[b] === shot.k && !seen.has(a + "," + b)) { seen.add(a + "," + b); st.push([a, b]); }
      }
      if (seen.size >= 3) {
        for (const key of seen) { const [y, x] = key.split(",").map(Number); popping.push({ x: cx(y, x), y: cy(y), k: grid[y][x]!, t: 0.35 }); grid[y][x] = null; }
        ctx.sfx("pop");
        // whatever is no longer connected to the ceiling falls
        const keep = new Set<string>(), q: Array<[number, number]> = [];
        grid[0]?.forEach((k, x) => { if (k != null) { keep.add("0," + x); q.push([0, x]); } });
        while (q.length) { const [y, x] = q.pop()!; for (const [a, b] of nbrs(y, x)) if (grid[a]?.[b] != null && !keep.has(a + "," + b)) { keep.add(a + "," + b); q.push([a, b]); } }
        grid.forEach((row, y) => row.forEach((k, x) => { if (k != null && !keep.has(y + "," + x)) { falling.push({ x: cx(y, x), y: cy(y), vy: 0, k }); row[x] = null; } }));
      } else ctx.sfx("tick");
      check();
    };
    const fire = (to: { x: number; y: number }) => {
      if (phase !== "aim" || ctx.over) return;
      let dx = to.x - 360, dy = to.y - 700;
      if (dy > -60) dy = -60; // always up
      const a = Math.atan2(dy, dx), cl = Math.max(-2.95, Math.min(-0.19, a));
      shot = { x: 360, y: 700, vx: Math.cos(cl) * 1500, vy: Math.sin(cl) * 1500, k: loaded };
      phase = "fly";
      ctx.sfx("pop");
    };
    const chooseCard = (i: number) => {
      const word = rd.options[i];
      if (!word || phase !== "ask" || ctx.over) return;
      charged = word.id === rd.target.id;
      ctx.say(word.es);
      ctx.answer(charged, cardX(i), CY, rd.target);
      wordImpact(ctx, cardX(i), CY, charged, { prize: "#8cf7ff", failure: "#4555bd", good: "pop", bad: "jump", spread: 44 });
      if (!charged && !ctx.over) { descend(); check(); }
      phase = "wait";
      wait = .45;
    };

    return {
      update(dt) {
        dt *= ctx.speed;
        for (const p of popping) p.t -= dt;
        while (popping.length && popping[0].t <= 0) popping.shift();
        for (const f of falling) { f.vy += 1800 * dt; f.y += f.vy * dt; }
        while (falling.length && falling[0].y > 1100) falling.shift();
        if (ctx.over) return;
        if (phase === "wait") {
          wait -= dt;
          if (wait <= 0) {
            if (!charged) spawn();
            else {
              const cs = colorsLeft();
              loaded = cs.length ? cs[Math.floor(Math.random() * cs.length)] : 0;
              aimX = 360;
              phase = "aim";
            }
          }
          return;
        }
        if (phase !== "fly") return;
        const steps = 6;
        for (let i = 0; i < steps && phase === "fly"; i++) {
          shot.x += (shot.vx * dt) / steps; shot.y += (shot.vy * dt) / steps;
          if (shot.x < RAD) { shot.x = RAD; shot.vx = Math.abs(shot.vx); }
          if (shot.x > 720 - RAD) { shot.x = 720 - RAD; shot.vx = -Math.abs(shot.vx); }
          let hit = shot.y <= TOP + RAD;
          if (!hit) for (let r = 0; r < grid.length && !hit; r++) for (let c = 0; c < grid[r].length; c++) if (grid[r][c] != null && Math.hypot(cx(r, c) - shot.x, cy(r) - shot.y) < RAD * 1.75) { hit = true; break; }
          if (hit) {
            attach();
            if (!ctx.over) {
              if (ctx.progress >= ctx.goal) ctx.finish(true);
              else spawn();
            }
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "water", ctx.t);
        g.fillStyle = "rgba(10,40,90,.35)"; rr(g, 0, TOP - 6, 720, LINE - TOP + 56, 0); g.fill();
        g.strokeStyle = "rgba(255,90,90,.8)"; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(0, LINE); g.lineTo(720, LINE); g.stroke(); g.setLineDash([]);
        const bub = (x: number, y: number, k: number, a = 1) => {
          g.save(); g.globalAlpha = a;
          const gr = g.createRadialGradient(x - 10, y - 12, 4, x, y, RAD);
          gr.addColorStop(0, "#fff"); gr.addColorStop(0.25, COL[k]); gr.addColorStop(1, COL[k]);
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, RAD - 2, 0, 6.283); g.fill();
          g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2.5; g.stroke();
          g.fillStyle = "rgba(255,255,255,.65)"; g.beginPath(); g.ellipse(x - 11, y - 14, 9, 5, -0.6, 0, 6.283); g.fill();
          g.restore();
        };
        grid.forEach((row, r) => row.forEach((k, c) => { if (k != null) bub(cx(r, c), cy(r), k); }));
        popping.forEach((p) => bub(p.x, p.y, p.k, Math.max(0, p.t / 0.35)));
        falling.forEach((f) => bub(f.x, f.y, f.k, 0.9));
        // cannon
        g.fillStyle = "#37425e"; g.beginPath(); g.arc(360, 720, 46, 0, 6.283); g.fill();
        if (phase === "aim") {
          const x = selected < 0 ? aimX : ctx.ptr.x;
          const y = selected < 0 ? 360 : ctx.ptr.y;
          const a = Math.max(-2.95, Math.min(-0.19, Math.atan2(Math.min(-60, y - 700), x - 360)));
          g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 5; g.setLineDash([4, 18]); g.lineCap = "round";
          g.beginPath(); g.moveTo(360, 700); g.lineTo(360 + Math.cos(a) * 420, 700 + Math.sin(a) * 420); g.stroke(); g.setLineDash([]);
          bub(360, 700, loaded);
        }
        if (phase === "fly") bub(shot.x, shot.y, shot.k);
        if (phase === "ask") {
          rd.options.forEach((w: Word, i: number) => {
            const x = cardX(i), isT = w.id === rd.target.id;
            card(g, x - 82, CY - 96, 164, 192, { fill: "#ffffff", fill2: "#dce8ff", r: 20, glow: i === selected || ctx.hintOn && isT ? "#ffd93d" : undefined });
            ctx.item(g, w, rd.mode, x, CY, 62);
          });
        } else if (phase === "aim") {
          txt(g, "◀   ↑   ▶", 360, 860, { size: 38, color: "#fff", stroke: "rgba(20,30,70,.7)", sw: 5 });
        }
      },
      down(p) {
        if (ctx.over) return;
        if (phase === "ask") {
          chooseCard(rd.options.findIndex((_, k) => Math.abs(p.x - cardX(k)) < 82 && Math.abs(p.y - CY) < 96));
          return;
        }
        if (phase === "aim") fire(p);
      },
      move() { if (phase === "aim") selected = 0; },
      dir(d) {
        if (phase === "ask") {
          const count = rd.options.length;
          if (count) selected = selected < 0 ? 0 : (selected + (d === "left" || d === "up" ? count - 1 : 1)) % count;
        } else if (phase === "aim") {
          selected = -1;
          aimX = Math.max(-650, Math.min(1370, aimX + (d === "left" ? -45 : d === "right" ? 45 : 0)));
        }
      },
      act() { if (phase === "ask") chooseCard(selected); else fire({ x: aimX, y: 360 }); },
      hint() { if (phase === "ask") selected = rd.options.findIndex(w => w.id === rd.target.id); },
      dbg: () => ({ phase, rows: grid.length, target: rd.target.es }),
      solve() {
        if (phase === "ask") { const i = rd.options.findIndex((w: Word) => w.id === rd.target.id); return i >= 0 ? { x: cardX(i), y: CY } : undefined; }
        if (phase === "aim") {
          // aim at the lowest bubble of the loaded colour (else the lowest bubble)
          let best: { x: number; y: number } | null = null;
          grid.forEach((row, r) => row.forEach((k, c) => { if (k === loaded && (!best || cy(r) > best.y)) best = { x: cx(r, c), y: cy(r) }; }));
          if (!best) grid.forEach((row, r) => row.forEach((k, c) => { if (k != null && (!best || cy(r) > best.y)) best = { x: cx(r, c), y: cy(r) }; }));
          return best ?? { x: 360, y: 300 };
        }
        return undefined;
      },
    };
  },
};
