import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { runner, oval, line, slab, ring } from "./field";
import { card, clamp, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";

/* ───────────────────────────── BARRILES ───────────────────────────── */
export const barriles: GameDef = mission({
  id: "barriles",
  mechanic: "girders",
  name: { es: "Vigas y Barriles", en: "Girders & Barrels" },
  icon: "🛢️",
  howto: {
    es: "Recoge los premios que oyes y sube al rescate. Salta los barriles.",
    en: "Grab the named prizes and climb to the rescue. Jump the barrels.",
  },
  goal: 7,
  theme: "sunset",
  dpad: true,
  make(ctx: GameCtx) {
    const scenery = setPiece("barriles");
    const course=stageIndex(ctx), rank = tier(ctx);
    ctx.manualEnd = true;
    let ladderKit = true;
    let iron = false,
      collapsed = -1,
      spark = 0;
    const spring = (b: { style: number; ph: number }) =>
      rank === 2 && b.style === 1 ? Math.abs(Math.sin(b.ph * 0.65)) * 63 : 0;
    let closeChain = 0,
      windowTime = 0,
      haste = 0,
      angry = 0;
    let clock = 78 + ctx.goal * 3,
      hammer = 0,
      points = 0,
      smash = 0,
      serial = 0,
      saved = false,
      rescue = 0,
      flawless = true;
    const stages = ["vigas", "cintas", "muelles", "remaches"];
    const GY = [930, 788, 646, 504, 362];
    const LAD = [500 + rank * 28, 220 - rank * 28, 500 + rank * 28, 220 - rank * 28].map((x,i)=>x+Math.round(53*Math.sin(course*(1+i*.6))));
    onSurge(ctx, () => {
      for (const b of barrels) ctx.fx.burst(b.x, GY[b.L] - 30, "#ff8a42", 14);
      barrels.length = 0;
      P.inv = 4;
      bt = 3;
    });
    const P = { x: 236, y: GY[0], L: 0, vy: 0, climbing: false, lad: 0, inv: 0, face: 1 };
    let rd!: Round,
      prizes: Array<{ w: Word; x: number; L: number; got: boolean }> = [],
      wait = 0,
      bt = 1,
      botOn = false;
    const barrels: Array<{ x: number; L: number; dir: number; ph: number; style: number; scored: boolean }> = [];
    const spawn = () => {
      if (ctx.over) return;
      if (ctx.progress >= ctx.goal) return;
      rd = ctx.round(4);
      const lv = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
      prizes = rd.options.map((w: Word, i: number) => ({ w, L: lv[i], x: lv[i] === 4 ? 510 : 100 + Math.random() * 520, got: false }));
    };
    spawn();
    const jump = () => {
      if (!P.climbing && P.y >= GY[P.L] - 0.5 && P.vy === 0) {
        P.vy = -560;
        ctx.sfx("jump");
      }
    };
    const nearUp = () => P.L < 4 && Math.abs(P.x - LAD[P.L]) < 30;
    const nearDown = () => P.L > 0 && Math.abs(P.x - LAD[P.L - 1]) < 30;
    return {
      update(dt) {
        if (ctx.over) return;
        P.inv = Math.max(0, P.inv - dt);
        if (saved) {
          if ((rescue += dt) > 1.4) ctx.finish(true);
          return;
        }
        if ((clock -= dt) <= 0) {
          ctx.finish(false);
          return;
        }
        if (ctx.progress >= ctx.goal && P.L === 4 && !P.climbing && P.x >= 574) {
          saved = true;
          ctx.fx.confetti(720);
          ctx.extraCoins += (iron ? 8 : 0) + Math.floor(points / 500) + (flawless ? 4 : 0);
          ctx.sfx("win");
        }
        windowTime -= dt;
        haste -= dt;
        angry -= dt;
        if (windowTime <= 0) closeChain = 0;
        if (hammer > 0) hammer = Math.max(0, hammer - dt);
        if (ctx.progress >= ctx.goal && rank === 3 && P.L > collapsed + 1) {
          collapsed = P.L - 1;
          ctx.fx.burst(360, GY[collapsed], "#fa783c", 48);
          ctx.sfx("pop");
        }
        if (rank >= 2 && ctx.progress < ctx.goal) {
          spark = (spark + dt * 0.46) % 6;
          const wall = LAD[Math.floor(spark)];
          if (
            wall &&
            Math.abs(P.x - wall) < 33 &&
            Math.abs(P.y - (930 - spark * 142)) < 40 &&
            !P.inv &&
            !hammer &&
            !P.climbing
          ) {
            P.inv = 2.2;
            flawless = false;
            ctx.hurt(P.x, P.y - 30);
          }
        }
        // barrels
        bt -= dt;
        if (bt <= 0) {
          barrels.push({ x: 50, L: 4, dir: 1, ph: 0, style: serial++ % 3, scored: false });
          if (serial % 4 === 0) {
            angry = 4;
            ctx.fx.popup(245, 340, "¡furia!", "#ff915a");
            ctx.sfx("tick");
          }
          bt = (angry > 0 ? 3.8 : 5.2) - rank * 0.4 + Math.random() * 1.5;
        }
        for (const b of barrels) {
          b.x += b.dir * (125 + rank * 10 + b.style * 13) * dt;
          b.ph += dt * (b.style === 2 ? 12 : 8);
          if (b.style === 2 && angry > 0) b.x += b.dir * 36 * dt;
          if (rank > 0 && b.style === 1 && b.L > 0 && Math.abs(b.x - LAD[b.L - 1]) < 2) {
            b.L--;
            b.dir *= -1;
          }
          if ((b.dir > 0 && b.x > 690) || (b.dir < 0 && b.x < 30)) {
            b.L--;
            b.dir = -b.dir;
            b.x = clamp(b.x, 31, 689);
          }
        }
        for (let i = barrels.length - 1; i >= 0; i--) if (barrels[i].L < 0) barrels.splice(i, 1);
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) spawn();
        }
        // input (human or bot)
        let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
          up = ctx.held("up"),
          down = ctx.held("down");
        if (botOn && wait <= 0) {
          ax = 0;
          up = false;
          down = false;
          const t = prizes.find((q) => q.w.id === rd.target.id && !q.got);
          if (ctx.progress >= ctx.goal) {
            if (P.climbing) up = true;
            else if (P.L < 4) {
              if (nearUp()) up = true;
              else ax = Math.sign(LAD[P.L] - P.x);
            } else ax = 1;
          } else if (t) {
            if (P.climbing) {
              if (P.lad < t.L) up = true;
              else down = true;
            } else if (P.L < t.L) {
              const lx = LAD[P.L];
              if (Math.abs(P.x - lx) > 6) ax = Math.sign(lx - P.x);
              else up = true;
            } else if (P.L > t.L) {
              const lx = LAD[P.L - 1];
              if (Math.abs(P.x - lx) > 6) ax = Math.sign(lx - P.x);
              else down = true;
            } else if (Math.abs(P.x - t.x) > 30) ax = Math.sign(t.x - P.x);
          }
          const danger = barrels.some((b) => {
            const speed =
              b.dir * (125 + rank * 10 + b.style * 13 + (angry > 0 && b.style === 2 ? 36 : 0)) -
              ax * (hammer > 0 ? 200 : haste > 0 ? 295 : 240);
            const contact = (P.x - b.x) / speed;
            return b.L === P.L && contact > 0 && contact < 0.38;
          });
          if (!P.climbing && P.vy === 0 && danger) jump();
        }
        if (ax) P.face = ax;
        if (P.climbing) {
          const dy = (down ? 1 : 0) - (up ? 1 : 0);
          P.y += dy * 170 * dt;
          if (P.y <= GY[P.lad + 1]) {
            P.L = P.lad + 1;
            P.y = GY[P.L];
            P.climbing = false;
            P.inv = Math.max(1.05, P.inv);
          } else if (P.y >= GY[P.lad]) {
            P.L = P.lad;
            P.y = GY[P.L];
            P.climbing = false;
            P.inv = Math.max(1.05, P.inv);
          }
        } else {
          if (P.vy === 0 && P.y >= GY[P.L] - 0.5) {
            if (up && nearUp()) {
              P.climbing = true;
              P.lad = P.L;
              P.x = LAD[P.L];
            } else if (down && nearDown() && P.L > collapsed + 1) {
              P.climbing = true;
              P.lad = P.L - 1;
              P.x = LAD[P.L - 1];
              P.y = GY[P.L] + 1;
            }
          }
          if (!P.climbing) {
            P.x = clamp(
              P.x +
                (ax * (hammer > 0 ? 200 : haste > 0 ? 295 : 240) +
                  (rank === 1 && P.vy === 0 ? (P.L % 2 ? 30 : -30) : 0)) *
                  dt,
              30,
              690,
            );
            if (P.vy !== 0 || P.y < GY[P.L]) {
              P.vy += 1500 * dt;
              P.y += P.vy * dt;
              if (P.y >= GY[P.L]) {
                P.y = GY[P.L];
                P.vy = 0;
              }
            }
          }
        }
        // collisions
        for (let i = barrels.length - 1; i >= 0; i--) {
          const b = barrels[i];
          if (P.L === b.L && !P.climbing && Math.abs(P.x - b.x) < 62) {
            if (hammer > 0) {
              smash++;
              points += 250;
              barrels.splice(i, 1);
              ctx.fx.burst(b.x, P.y - 30, "#ffbd56", 45);
              ctx.sfx("pop");
              continue;
            }
            if (!b.scored && P.y < GY[b.L] - 32) {
              closeChain++;
              windowTime = 9;
              points += 200 * closeChain;
              if (closeChain >= 2) {
                haste = 5;
                clock += 2;
                ctx.extraCoins++;
                ctx.fx.burst(P.x, P.y - 30, "#56eaff", 30);
              }
              b.scored = true;
              clock += 1;
              ctx.fx.popup(P.x, P.y - 80, "¡casi! ×" + closeChain, "#fff");
            }
          }
          if (P.inv > 0 || P.climbing) continue;
          if (
            Math.abs(b.x - P.x) < 30 &&
            P.y > GY[b.L] - 28 - spring(b) &&
            P.y < GY[b.L] + 30 - spring(b) &&
            b.L === P.L
          ) {
            barrels.splice(i, 1);
            flawless = false;
            P.inv = 1.6;
            ctx.hurt(P.x, P.y - 40);
          }
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        slab(g, 20, 188, 680, 57, "#172340", 18);
        txt(
          g,
          stages[rank] +
            "    " +
            Math.ceil(clock) +
            " s    " +
            points +
            "   " +
            (haste > 0
              ? "¡rápido!"
              : angry > 0
                ? "¡furia!"
                : hammer > 0
                  ? "martillo " + Math.ceil(hammer)
                  : smash
                    ? "×" + smash
                    : ""),
          360,
          215,
          { size: 24, color: "#ffda86" },
        );
        if (P.L < 4 && !P.climbing) {
          if (ladderKit) {
            slab(g, 110, 267, 110, 54, "#19485e", 14);
            txt(g, "escalera", 165, 294, { size: 21, color: "#adffef" });
          }
          if (hammer > 0) {
            slab(g, 232, 267, 152, 54, "#55345c", 14);
            txt(g, "→ botas", 308, 294, { size: 23, color: "#ffe49a" });
          }
        }
        runner(g, 623, 355, ctx.t, "#65fff0");
        if (!saved && ctx.progress < ctx.goal)
          for (let i = 0; i < 5; i++) line(g, 568 + i * 26, 265, 568 + i * 26, 360, "#405169", 7);
        else txt(g, saved ? "¡rescate!" : "→ rescate", 488, 287, { size: 28, color: "#fff", stroke: "#192340", sw: 5 });
        slab(g, 14, 271, 91, 85, "#41253c", 20);
        slab(g, 21, 285, 75, 24, "#0c1325", 10);
        oval(g, 44, 299, 9, 6, "#ff833c");
        oval(g, 78, 299, 9, 6, "#ff833c");
        if (bt < 1.7)
          txt(g, serial % 3 === 2 ? "¡rápido!" : "¡barril!", 159, 257, {
            size: 22,
            color: "#fff",
            stroke: "#152243",
            sw: 5,
          });
        GY.forEach((y, L) => {
          if (L <= collapsed) return;
          g.fillStyle = "#c2542d";
          g.fillRect(0, y, 720, 22);
          g.fillStyle = "#e07a4c";
          g.fillRect(0, y, 720, 6);
          g.strokeStyle = "rgba(60,20,10,.55)";
          g.lineWidth = 3;
          for (let x = 20; x < 720; x += 60) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + 30, y + 22);
            g.stroke();
          }
          if (rank === 1)
            for (let x = 0; x < 760; x += 80)
              txt(g, L % 2 ? "→" : "←", x + (L % 2 ? 1 : -1) * ((ctx.t * 60) % 80), y + 11, {
                size: 22,
                color: "#fff",
              });
          if (rank === 3) for (let x = 30; x < 720; x += 130) oval(g, x, y + 10, 8, 8, P.L > L ? "#3e2941" : "#ffc371");
        });
        LAD.forEach((x, L) => {
          if (L <= collapsed) return;
          g.strokeStyle = "#ffe08a";
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x - 20, GY[L]);
          g.lineTo(x - 20, GY[L + 1] + 22);
          g.moveTo(x + 20, GY[L]);
          g.lineTo(x + 20, GY[L + 1] + 22);
          g.stroke();
          for (let y = GY[L] - 18; y > GY[L + 1] + 22; y -= 24) {
            g.beginPath();
            g.moveTo(x - 20, y);
            g.lineTo(x + 20, y);
            g.stroke();
          }
        });
        if (rank >= 2 && spark < 4 && ctx.progress < ctx.goal) {
          const X = LAD[Math.floor(spark)],
            Y = 930 - spark * 142 - 26;
          oval(g, X, Y, 23, 29, "#ff5c27");
          oval(g, X, Y + 2, 12, 18, "#ffda54");
        }
        if (!ctx.progress && P.L === 0)
          txt(g, iron ? "sin martillo +8" : "reto · sin martillo", 337, 294, {
            size: 20,
            color: "#ffe791",
            stroke: "#13223f",
            sw: 4,
          });
        for (const q of prizes) {
          if (q.got) continue;
          card(g, q.x - 52, GY[q.L] - 112, 104, 104, {
            fill: "#fff",
            fill2: "#ffe9b0",
            r: 16,
            glow: ctx.hintOn && q.w.id === rd.target.id ? "#ffd93d" : undefined,
          });
          ctx.item(g, q.w, rd.mode, q.x, GY[q.L] - 60, 46);
        }
        for (const b of barrels) {
          if (b.L <= collapsed) continue;
          const y = GY[b.L] - 20 - spring(b);
          g.save();
          g.translate(b.x, y);
          g.rotate(b.ph * b.dir);
          oval(g, 0, 0, 26, 26, "#263957");
          ring(g, 0, 0, 24, "#ffbc72");
          g.fillStyle = b.style === 2 ? "#ed4738" : b.style === 1 ? "#ac8351" : "#b56330";
          g.beginPath();
          g.arc(0, 0, 22, 0, 6.283);
          g.fill();
          g.strokeStyle = "#3d2a14";
          g.lineWidth = 4;
          g.stroke();
          g.beginPath();
          g.moveTo(-22, 0);
          g.lineTo(22, 0);
          g.moveTo(0, -22);
          g.lineTo(0, 22);
          g.stroke();
          oval(g, 0, 0, 7, 7, "#eee2ca");
          line(g, -12, -12, 11, -12, "#ffc474", 3);
          g.restore();
        }
        if (P.inv <= 0 || Math.floor(ctx.t * 12) % 2 === 0)
          runner(g, P.x, P.y, ctx.t, 0.01 < P.inv ? "#58ffff" : "#ee9748");
        if (hammer > 0) {
          line(g, P.x, P.y - 48, P.x + 45, P.y - 105, "#ffde79", 11);
          slab(g, P.x + 13, P.y - 124, 67, 31, "#88eeff", 7);
        }
        for (const q of prizes)
          if (!q.got && q.L === P.L && !P.climbing && Math.abs(q.x - P.x) < 120)
            ring(g, q.x, GY[q.L] - 60, 61, "#66ffd1");
      },
      down(p) {
        if (ctx.over || wait > 0) return;
        if (P.L < 4 && !P.climbing && p.y >= 267 && p.y <= 321) {
          if (ladderKit && p.x >= 110 && p.x <= 220) {
            LAD[P.L] = Math.max(90, Math.min(630, P.x));
            ladderKit = false;
            ctx.fx.burst(LAD[P.L], GY[P.L] - 55, "#70ffe1", 28);
            ctx.sfx("flip");
            return;
          }
          if (hammer > 0 && p.x >= 232 && p.x <= 384) {
            haste += hammer * 1.5;
            hammer = 0;
            ctx.sfx("jump");
            return;
          }
        }
        if (!ctx.progress && P.L === 0 && p.y < 315 && Math.abs(p.x - 337) < 116) {
          iron = !iron;
          ctx.sfx("flip");
          return;
        }
        const q = prizes.find(
          (o) =>
            !o.got &&
            o.L === P.L &&
            !P.climbing &&
            Math.abs(o.x - P.x) < 120 &&
            (p.y > 940 || (Math.abs(p.x - o.x) < 74 && Math.abs(p.y - (GY[o.L] - 60)) < 72)),
        );
        if (!q) return;
        q.got = true;
        const ok = q.w.id === rd.target.id;
        if (!ok) {
          flawless = false;
          closeChain = 0;
          P.inv = 2;
        }
        ctx.answer(ok, q.x, GY[q.L] - 50, rd.target);
        if (ok) {
          if (!iron && (ctx.progress % 2 === 0 || ctx.progress === ctx.goal))
            hammer = ctx.progress === ctx.goal ? 8 : 4;
          points += 100;
          clock += 2;
          P.inv = 3.6;
          prizes.forEach((o) => {
            o.got = true;
          });
          wait = 0.9;
        }
      },
      dir(d) {
        if (d === "up" && !P.climbing && !nearUp()) jump();
      },
      act: jump,
      dbg: () => ({
        L: P.L,
        x: Math.round(P.x),
        y: Math.round(P.y),
        vy: Math.round(P.vy),
        clim: P.climbing,
        target: rd.target.es,
        b: barrels.filter((b) => Math.abs(b.x - P.x) < 200).map((b) => [b.L, Math.round(b.x), b.dir]),
      }),
      solve() {
        botOn = true;
        const t = prizes.find((q) => q.w.id === rd.target.id && !q.got);
        return t && wait <= 0 && t.L === P.L && !P.climbing && Math.abs(t.x - P.x) < 60
          ? { x: t.x, y: GY[t.L] - 60 }
          : undefined;
      },
    };
  },
});

/* ───────────────────────────── TUBERIAS ───────────────────────────── */
export const tuberias: GameDef = mission({
  id: "tuberias",
  mechanic: "bump-floor",
  name: { es: "Tuberías y Tortugas", en: "Pipes & Turtles" },
  icon: "🐢",
  howto: {
    es: "Golpea la plataforma por debajo. Patea la tortuga que oyes.",
    en: "Bump the platform from below. Kick the named turtle.",
  },
  goal: 6,
  theme: "cave",
  dpad: true,
  make(ctx: GameCtx) {
    const scenery = setPiece("tuberias");
    const GROUND = 930,
      T1 = 770,
      T2 = 610,
      SX0 = 70,
      SX1 = 650;
    const course=stageIndex(ctx), rank = tier(ctx);
    let restoreAt = 10000,
      charges = 3,
      phase = 0,
      kick = -100,
      roll = 0,
      score = 0,
      heat = 0,
      v = 0,
      flame = -200,
      nextFire = 8;
    const kinds = ["tortuga", "cangrejo", "mosca"];
    type En = {
      w: Word;
      x: number;
      y: number;
      vx: number;
      vy: number;
      tier: number;
      stun: number;
      gone: number;
      flip: number;
      delay: number;
      species: number;
      armor: number;
    };
    const P = { x: 360, y: GROUND, vy: 0, inv: 0, face: 1 };
    let rd!: Round,
      en: En[] = [],
      wait = 0,
      botOn = false;
    const spawn = () => {
      if (ctx.over) return;
      rd = ctx.round(4);
      if (phase && phase % 5 === 0) charges = 3;
      phase++;
      en = rd.options.map((w: Word, i: number) => {
        const left = i % 2 === 0,
          low = w.id === rd.target.id || i === 1;
        const tier = low ? 1 : 2,
          sp = 120 + rank * 9;
        const species = (phase + i - 1) % (rank + 1 > 3 ? 3 : rank + 1);
        return {
          w,
          species,
          armor: species === 1 ? 1 : 0,
          x: tier === 1 ? (left ? 110 : 610) : left ? 190 : 530,
          y: (tier === 1 ? T1 : T2) - 40,
          vx: (left ? 1 : -1) * sp,
          vy: 0,
          tier,
          stun: 0,
          gone: 0,
          flip: 0,
          delay: i * (1.6 - rank * 0.23),
        };
      });
    };
    spawn();
    const jump = () => {
      if (P.y >= GROUND - 0.5 && P.vy === 0) {
        P.vy = -760;
        ctx.sfx("jump");
      }
    };
    onSurge(ctx, () => {
      for (const e of en)
        if (!e.gone) {
          e.delay = 0;
          e.flip = 1;
          e.stun = 5;
          e.vy = 0;
          e.tier = 1;
        }
      // A rescue cannot shorten protection from the previous correct kick.
      P.inv = Math.max(P.inv, 1.2);
    });
    function shock() {
      if (!charges || wait > 0) return;
      charges--;
      P.inv = Math.max(P.inv, 1);
      ctx.sfx("pop");
      ctx.fx.burst(360, 350, "#fff260", 50);
      for (const e of en)
        if (!e.gone && e.delay <= 0) {
          e.flip = 1;
          e.stun = 5;
          e.vy = 0;
          e.tier = 1;
        }
    }
    let rewardPick = false;
    const floodPhase = () => (phase + course) % 6 === 3;
    const blackout = () => (phase + course) % 6 === 5;
    let rebounds = 0,
      comboKicks = 0;
    let bonusTime = 0,
      coins = 0,
      companion = false,
      partner = 30,
      lonely = false;
    const surface = (e: En) => (e.tier === 2 ? T2 : e.tier === 1 ? T1 : GROUND);
    return {
      update(dt) {
        if (ctx.over) return;
        P.inv = Math.max(0, P.inv - dt);
        if (bonusTime > 0) {
          bonusTime -= dt;
          const dx = botOn ? (coins & 1 ? 1 : -1) : Number(ctx.held("right")) - Number(ctx.held("left"));
          P.x = clamp(P.x + dx * 310 * dt, 30, 690);
          for (let j = 0; j < 8; j++)
            if (!(coins & (1 << j)) && Math.abs(P.x - (65 + j * 84)) < 26) {
              coins |= 1 << j;
              score += 250;
              ctx.extraCoins++;
              ctx.sfx("good");
            }
          if (bonusTime <= 0 || coins === 255) {
            bonusTime = 0;
            P.inv = 2;
            spawn();
          }
          return;
        }
        if (score >= restoreAt) {
          restoreAt += 10000;
          charges = Math.min(3, charges + 1);
          ctx.sfx("win");
          ctx.fx.popup(360, 395, "+1 POW", "#ffc644");
        }
        if (wait > 0) {
          kick += roll * dt;
          if (rebounds > 0 && (kick < 25 || kick > 695)) {
            kick = clamp(kick, 25, 695);
            roll *= -0.9;
            rebounds--;
            ctx.sfx("tick");
            ctx.fx.burst(kick, GROUND - 30, "#ffd057", 18);
          }
          for (const o of en)
            if (!o.gone && o.delay <= 0 && Math.abs(o.x - kick) < 43 && o.tier === 0) {
              o.gone = 1;
              score += 500 * ++comboKicks;
              if (comboKicks === 2) {
                charges = Math.min(3, charges + 1);
                ctx.fx.popup(360, 400, "+1 POW", "#fc6");
              }
              ctx.fx.burst(o.x, o.y, "#ff9d46", 31);
              ctx.fx.popup(o.x, o.y, "¡cadena!", "#fff");
            }
          if ((wait -= dt) <= 0 && ctx.progress < ctx.goal) {
            if (phase % 5 === 0) {
              bonusTime = 20;
              coins = 0;
              P.y = GROUND;
              P.vy = 0;
              ctx.sfx("win");
            } else spawn();
          }
          return;
        }
        let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        if (botOn) {
          ax = 0;
          const t = en.find((e) => e.w.id === rd.target.id && !e.gone && e.delay <= 0);
          if (t) {
            if (charges && t.stun <= 0 && (t.armor > 0 || t.tier === 0 || t.species === 2) && Math.abs(t.x - P.x) < 145)
              shock();
            let gx = t.x;
            if (t.stun > 0) gx = t.x;
            else if (t.tier === 1) gx = t.x + t.vx * 0.09;
            else if (t.tier === 0) gx = t.x + t.vx * 0.3;
            else gx = 360;
            const d = gx - P.x;
            if (Math.abs(d) > 12) ax = Math.sign(d);
            if (t.stun <= 0 && t.tier === 1 && Math.abs(t.x - P.x) < 70 && t.x > SX0 && t.x < SX1) jump();
            if (t.stun <= 0 && t.tier === 0 && Math.abs(t.x - P.x) < 60 && P.vy === 0) jump();
          }
          // hop over unstunned pests on the floor
          if (
            P.vy === 0 &&
            en.some(
              (e) =>
                !e.gone &&
                e.delay <= 0 &&
                e.tier === 0 &&
                e.stun <= 0 &&
                e.w.id !== rd.target.id &&
                Math.abs(e.x - P.x) < 80 &&
                Math.sign(P.x - e.x) === Math.sign(e.vx),
            )
          )
            jump();
        }
        if (ax) P.face = ax;
        v += (ax * (floodPhase() ? 230 : 260) - v) * Math.min(1, dt * (rank >= 2 ? 11 : 42));
        P.x = clamp(P.x + v * dt, 30, 690);
        heat -= dt;
        kick += roll * dt;
        if (rank > 0) {
          nextFire -= dt;
          if (nextFire <= 0) {
            nextFire = 12;
            flame = 720;
          }
          flame -= dt * (floodPhase() ? 125 : 198);
          if (botOn && flame > P.x && flame - P.x < Math.max(56, (198 + v) * 0.31)) jump();
          if (Math.abs(flame - P.x) < 33 && P.inv <= 0 && P.y > GROUND - 40) {
            ctx.hurt(P.x, GROUND - 25);
            P.inv = 2;
          }
        }
        const prevY = P.y;
        if (P.vy !== 0 || P.y < GROUND) {
          P.vy += ((phase + course) % 4 === 0 ? 1640 : 1900) * dt;
          P.y += P.vy * dt;
          // head bump under a floor slab
          const head = P.y - 62;
          if (
            P.vy < 0 &&
            !(flame > 0 && Math.abs(flame - P.x) < 165) &&
            P.x > SX0 - 10 &&
            P.x < SX1 + 10 &&
            head < T1 + 28 &&
            prevY - 62 >= T1 + 28 - 1
          ) {
            P.vy = 120;
            P.y = T1 + 28 + 62;
            for (const e of en)
              if (
                !e.gone &&
                e.delay <= 0 &&
                (e.tier === 1 || (heat > 0 && e.tier === 2)) &&
                e.stun <= 0 &&
                Math.abs(e.x - P.x) < (heat > 0 ? 260 : 80)
              ) {
                if (e.armor > 0) {
                  e.armor--;
                  e.vx *= -1;
                  ctx.sfx("tick");
                  continue;
                }
                if (e.species === 2 && Math.sin(ctx.t * 6) > 0.6) continue;
                e.stun = 5.2 - rank * 0.4;
                e.vy = 0;
                e.tier = 1;
                e.flip = 1;
                ctx.sfx("pop");
              }
          }
          if (P.y >= GROUND) {
            P.y = GROUND;
            P.vy = 0;
          }
        }
        for (const e of en) {
          if (e.gone > 0) {
            e.gone += dt;
            continue;
          }
          if (e.delay > 0) {
            e.delay -= dt;
            continue;
          }
          if (e.stun > 0) {
            if (Math.ceil(e.stun) !== Math.ceil(e.stun - dt) && e.stun < 3.1) ctx.sfx("tick");
            e.stun -= dt;
            // a bumped turtle drops through the floor hatch to the ground, then lies still
            if (e.tier === 1) {
              e.vy += 1800 * dt;
              e.y += e.vy * dt;
              if (e.y >= GROUND - 40) {
                e.y = GROUND - 40;
                e.tier = 0;
                e.vy = 0;
              }
            } else {
              e.y = GROUND - 40;
            }
            if (e.stun <= 0) {
              e.flip = 0;
              e.vx = (Math.random() < 0.5 ? -1 : 1) * (175 + rank * 9);
            }
            continue;
          }
          e.x += e.vx * dt;
          const s = surface(e);
          {
            const lo = e.tier === 2 ? 150 : SX0,
              hi = e.tier === 2 ? 570 : SX1;
            if (e.tier > 0 && (e.x < lo - 20 || e.x > hi + 20)) {
              e.tier--;
              e.vy = 0;
            }
          }
          if (e.y < s - 40) {
            e.vy += 1800 * dt;
            e.y += e.vy * dt;
            if (e.y >= surface(e) - 40) {
              e.y = surface(e) - 40;
              e.vy = 0;
            }
          } else e.y = Math.max(e.y, s - 40);
          if (e.tier === 0 && (e.x < 20 || e.x > 700)) {
            e.x = e.vx > 0 ? 190 : 530;
            e.y = T2 - 40;
            e.tier = 2;
            e.vx = Math.abs(e.vx) * (e.vx > 0 ? 1 : -1);
          }
          if (e.tier === 0 && Math.abs(e.x - P.x) < 46 && P.y > e.y - 30) {
            // stomp: the pilgrim comes down on top
            if (P.vy > 0 && P.y - 62 < e.y - 10) {
              e.stun = 5.2 - rank * 0.4;
              e.flip = 1;
              P.vy = -420;
              ctx.sfx("pop");
            } else if (P.inv <= 0) {
              P.inv = 2.5;
              ctx.hurt(P.x, P.y - 40);
              P.vy = -485;
            }
          }
        }
        let remaining = 0;
        for (const o of en) if (!o.gone) remaining++;
        lonely = remaining === 1;
        for (const o of en)
          if (!o.gone && o.w === rd.target) {
            if (lonely && Math.abs(o.vx) < 200) o.vx *= 2;
            if (companion && o.stun > 0 && o.tier === 0) partner += clamp(o.x - partner, -dt * 185, dt * 185);
          }
        // kick a stunned one that is on the floor
        for (const e of en) {
          if (
            !e.gone &&
            e.stun > 0 &&
            e.w !== rd.target &&
            en.some((t) => t.w === rd.target && t.stun > 0 && t.tier === 0 && Math.abs(t.x - P.x) < 54)
          )
            continue;
          if (
            e.gone ||
            e.delay > 0 ||
            e.stun <= 0 ||
            e.tier !== 0 ||
            (!(companion && e.w === rd.target && Math.abs(partner - e.x) < 36) &&
              (Math.abs(e.x - P.x) > 52 || Math.abs(e.y - (P.y - 40)) > 50))
          )
            continue;
          kick = e.x;
          rebounds = 2;
          comboKicks = 0;
          roll = P.face * 675;
          e.gone = 0.001;
          const ok = e.w.id === rd.target.id;
          ctx.answer(ok, e.x, e.y, rd.target);
          if (!ok) P.inv = Math.max(P.inv, 2.5);
          if (ok) {
            rewardPick = phase % 3 === 0;
            score += 1000;
            P.inv = 4.8;
            if (phase % 3 === 0) heat = 15;
            wait = 1.55;
          }
          break;
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        txt(
          g,
          ((phase + course) % 4 === 0 ? "gravedad baja " : "fase ") +
            phase +
            "    " +
            score +
            "   " +
            (heat > 0 ? "fuerza " + Math.ceil(heat) : rank >= 2 ? "hielo" : ""),
          360,
          236,
          { size: 26, color: "#fff", stroke: "#162548", sw: 6 },
        );
        slab(g, 285, 297, 150, 81, charges ? "#ff9144" : "#455274", 19);
        txt(g, "POW " + charges, 360, 339, { size: 27, color: "#fff", stroke: "#492a28", sw: 5 });
        if (bonusTime > 0) {
          txt(g, "monedas · " + Math.ceil(bonusTime), 360, 475, {
            size: 36,
            color: "#ffdb64",
            stroke: "#0b1425",
            sw: 6,
          });
          for (let j = 0; j < 8; j++) if (!(coins & (1 << j))) oval(g, 65 + j * 84, 873, 17, 24, "#ffce32");
          runner(g, P.x, GROUND, ctx.t);
          return;
        }
        txt(g, companion ? "tú + yo" : "+ aliado", 535, 335, { size: 23, color: "#fff", stroke: "#124", sw: 5 });
        if (rewardPick && wait > 0) {
          slab(g, 186, 394, 348, 62, "#11294e", 14);
          txt(g, "+1 POW     |     +3 monedas", 360, 426, { size: 22, color: "#ffe069" });
        }
        if (blackout()) {
          g.fillStyle = "#03091ac9";
          g.fillRect(0, 456, 720, 480);
          txt(g, "noche", 355, 472, { size: 23, color: "#c8fcff" });
        }
        if (floodPhase()) {
          g.fillStyle = "#34c4ff77";
          g.fillRect(0, 875, 720, 70);
          for (let x = 0; x < 720; x += 38) oval(g, x, 878 + Math.sin(ctx.t * 6 + x) * 6, 23, 12, "#65efff");
          txt(g, "agua", 360, 858, { size: 22, color: "#fff", stroke: "#215276", sw: 5 });
        }
        if (companion) runner(g, partner, GROUND, ctx.t, "#61ffcc");
        if (lonely) txt(g, "¡el último!", 360, 415, { size: 23, color: "#fff" });
        if (nextFire < 1.5 && rank > 0) txt(g, "¡fuego!", 596, 694, { size: 27, color: "#fff", stroke: "#f42", sw: 5 });
        if (flame > 0) oval(g, flame, GROUND - 28, 29, 18, "#ff6024");
        if (kick > 0 && kick < 720) oval(g, kick, GROUND - 30, 32, 24, "#79ffb6");
        for (const [y, x0, x1] of [
          [T2, 150, 570],
          [T1, SX0, SX1],
        ]) {
          g.fillStyle = "#5a76c9";
          g.fillRect(x0, y, x1 - x0, 28);
          g.fillStyle = "#86a1ee";
          g.fillRect(x0, y, x1 - x0, 7);
          g.fillStyle = "rgba(0,0,40,.25)";
          for (let x = x0; x < x1; x += 58) g.fillRect(x, y + 10, 4, 18);
        }
        g.fillStyle = "#3d4f8e";
        g.fillRect(0, GROUND, 720, 70);
        g.fillStyle = "#4fb866";
        g.fillRect(0, GROUND, 720, 8);
        for (const x of [90, 570]) {
          g.fillStyle = "#3fa05a";
          g.fillRect(x, T2 - 120, 60, 40);
          g.fillStyle = "#5fd07a";
          g.fillRect(x - 6, T2 - 90, 72, 14);
        }
        for (const e of en) {
          if (e.delay > 0 && e.delay < 1) txt(g, kinds[e.species], e.x, 426, { size: 20, color: "#fff" });
          if (e.delay > 0 || e.gone > 0.6) continue;
          g.save();
          g.globalAlpha = e.gone > 0 ? 1 - e.gone / 0.6 : 1;
          g.translate(e.x, e.y);
          if (e.stun > 0) {
            g.rotate(Math.PI + Math.sin(ctx.t * 22) * 0.15);
            g.translate(0, -8);
          }
          g.scale(e.vx < 0 ? -1 : 1, 1);
          oval(g, 28, 3, 14, 14, "#acd372");
          oval(g, 33, 0, 4, 5, "#152d39");
          for (let j = -1; j <= 1; j += 2) oval(g, j * 18, 18 + Math.sin(ctx.t * 11) * j * 4, 10, 7, "#a4c56a");
          oval(g, 0, -2, 32, 22, "#173844");
          oval(g, 0, -6, 29, 19, e.armor ? "#ce5327" : e.species === 2 ? "#9f6cce" : "#1e987b");
          line(g, -23, -4, 22, -4, "#a3daa5", 3);
          line(g, -9, -19, 5, 9, "#a3daa5", 3);
          if (e.stun > 0) ring(g, 0, 0, 40, "#ffce51", Math.min(1, e.stun / 5));
          g.restore();
          card(g, e.x - 48, e.y - 140, 96, 84, {
            fill: "#fff",
            fill2: "#e6f0ff",
            r: 14,
            alpha: e.gone > 0 ? 0.5 : 1,
            glow: ctx.hintOn && e.w.id === rd.target.id ? "#ffd93d" : undefined,
          });
          ctx.item(g, e.w, rd.mode, e.x, e.y - 98, 38);
          if (e.stun > 0 && e.stun < 1.2) ring(g, e.x, e.y, 46, "#ff6943");
          if (e.stun > 0)
            txt(g, String(Math.ceil(e.stun)), e.x, e.y, { size: 22, color: "#fff", stroke: "#173844", sw: 5 });
          if (e.w === rd.target) ring(g, e.x, e.y, 46, "#9cffe1", 0.55);
        }
        if (P.inv <= 0 || Math.floor(ctx.t * 12) % 2 === 0) runner(g, P.x, P.y, ctx.t);
      },
      down(p) {
        if (rewardPick && wait > 0 && p.y >= 395 && p.y < 460 && p.x > 180 && p.x < 540) {
          rewardPick = false;
          if (p.x < 360 && charges < 3) charges++;
          else ctx.extraCoins += 3;
          ctx.fx.burst(p.x, 420, "#ffbb43", 24);
          ctx.sfx("good");
          return;
        }
        if (p.y > 270 && p.y < 399 && p.x > 455) {
          companion = !companion;
          ctx.sfx("flip");
          return;
        }
        if (p.y > 270 && p.y < 399 && Math.abs(p.x - 360) < 96) shock();
      },
      dir(d) {
        if (d === "up") jump();
        if (d === "down") shock();
      },
      act: jump,
      dbg: () => ({
        x: P.x,
        y: P.y,
        target: rd.target.es,
        en: en.map((e) => [e.w.es, e.tier, Math.round(e.x), Math.round(e.y), e.delay > 0 ? "d" : "", e.gone]),
      }),
      solve() {
        botOn = true;
        return undefined;
      },
    };
  },
});

/* ───────────────────────────── COMANDO ───────────────────────────── */
export {comando} from "./comando";
