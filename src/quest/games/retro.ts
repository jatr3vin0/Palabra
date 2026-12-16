import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { runner, oval, line, slab, ring } from "./field";
import { backdrop, card, clamp, txt } from "../draw";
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
export const comando: GameDef = mission({
  id: "comando",
  mechanic: "run-and-gun",
  name: { es: "Comando Palabra", en: "Word Commando" },
  icon: "🚀",
  howto: {
    es: "Dispara al robot correcto. Rescata viajeros y destruye torres y núcleo.",
    en: "Shoot the named robot. Rescue travelers and destroy the towers and core.",
  },
  goal: 7,
  theme: "desert",
  dpad: true,
  make(ctx: GameCtx) {
    ctx.manualEnd = true;
    const zones = ["selva", "pueblo", "río", "fortaleza"];
    let escort = 0,
      rescueWave = 0,
      escapeJump = false,
      bridge = 0;
    let sentry = 960,
      drone = 0,
      windup = 0,
      bolt = -20,
      boltY = 800,
      runaway = 0,
      precision = 0;
    const warnings = ["¡salta!", "¡arriba!", "¡cuidado!"];
    let distance = 0,
      elapsed = 0,
      rescues = 0,
      shield = 0,
      vehicle = 0,
      ammo = 0,
      gun = 0,
      food = 0,
      grenades = 3,
      used = 0,
      shots = 0,
      hit = 0,
      checkpoint = 0,
      burst = 0;
    let crate = 490,
      crateType = 0,
      boss = 0,
      warning = 0,
      laser = 0,
      aimY = 0,
      fin = 0,
      rankText = "",
      intro = 0;
    const modules = [3, 3, 5];
    const names = ["pulso", "ráfaga", "onda", "plasma"];
    const GROUND = 930;
    const course=stageIndex(ctx), rank = tier(ctx);
    type Rb = { w: Word; x: number; y: number; vx: number; fly: boolean; dead: number; delay: number };
    const P = { x: 160, y: GROUND, vy: 0, inv: 0 };
    const bullets: Array<{ x: number; y: number; vx: number; vy: number; life: number; lock?: Rb }> = [];
    let rd!: Round,
      rb: Rb[] = [],
      wait = 0,
      cool = 0,
      scroll = 0,
      aim = { x: 500, y: 800 },
      botOn = false;
    const spawn = () => {
      if (ctx.over || ctx.progress >= ctx.goal) return;
      rd = ctx.round(4);
      rb = rd.options.map((w: Word, i: number) => ({
        w,
        x: 760,
        y: (i+course) % 2 ? 690 : GROUND,
        vx: -(70 + (i % 3) * 14 + rank * 9),
        fly: (i+course) % 2 === 1,
        dead: 0,
        delay: i * (1.9 - 0.2 * rank),
      }));
    };
    spawn();
    const jump = () => {
      if (P.y >= GROUND - 0.5 && P.vy === 0) {
        P.vy = -700;
        ctx.sfx("jump");
      }
    };
    onSurge(ctx, () => {
      P.inv = 6;
      cool = 0;
    });
    const shoot = (to: { x: number; y: number }) => {
      if (ctx.over || wait > 0 || cool > 0) return;
      if (fin) return;
      const mx = P.x + 40,
        my = P.y - 52;
      // A touch on either the machine or its placard selects that machine.
      // Resolve by proximity only. The word never influences selection.
      let lock: Rb | undefined,
        best = Infinity;
      for (const e of rb) {
        if (e.dead || e.delay > 0 || Math.abs(to.x - e.x) > 60 || to.y < e.y - 164 || to.y > e.y + 8) continue;
        const score = Math.abs(to.x - e.x) + Math.min(Math.abs(to.y - e.y + 40), Math.abs(to.y - e.y + 118));
        if (score < best) {
          best = score;
          lock = e;
        }
      }
      let dx = (lock ? lock.x : to.x) - mx,
        dy = (lock ? lock.y - 40 : to.y) - my;
      if (dx < 40) dx = 40;
      const L = Math.hypot(dx, dy);
      bullets.push({ x: mx, y: my, vx: (dx / L) * 1400, vy: (dy / L) * 1400, life: 1, lock });
      shots++;
      if (ammo > 0 && --ammo === 0) gun = 0;
      cool = vehicle > 0 ? 0.09 : gun === 1 ? 0.08 : 0.18;
      aim = to;
      ctx.sfx("pop");
    };
    function damage() {
      if (P.inv > 0) return;
      P.inv = 1.75;
      if (vehicle > 0) {
        vehicle--;
        ctx.fx.popup(P.x, 735, vehicle ? "dañado" : "¡salta!", "#ffad74");
        ctx.fx.burst(P.x, P.y - 50, "#ff7525", 40);
        return;
      }
      if (shield > 0) {
        shield--;
        ctx.fx.popup(P.x, 740, shield ? "dañado" : "roto", "#fff");
        return;
      }
      ctx.hurt(P.x, P.y - 50);
      ammo = gun = food = 0;
      P.x = 108;
      distance = checkpoint;
    }
    function reward() {
      if (crateType % 2 === 0) {
        rescues++;
        escort = 5;
        rescueWave = 1.2;
        gun = 1 + (rescues % 3);
        ammo = 14;
        shield = 2;
      } else {
        food++;
        ctx.extraCoins += food;
        grenades++;
      }
      ctx.fx.popup(crate, 673, crateType % 2 ? ["pan", "queso", "pastel"][Math.min(2, food - 1)] : names[gun], "#fff");
      ctx.sfx("good");
      ctx.fx.burst(crate, 790, "#ffa24f", 48);
      crate = 1080;
      crateType++;
    }
    function pulse() {
      if (!grenades || fin || burst > 0) return;
      grenades--;
      used++;
      burst = 0.6;
      ctx.fx.burst(480, 697, "#ff9138", 68);
      ctx.sfx("pop");
      if (boss && modules[0] + modules[1] > 0) {
        const k = modules[0] > 0 ? 0 : 1;
        modules[k] = Math.max(0, modules[k] - 2);
      } else if (crate < 710) reward();
      P.inv = 1.4;
    }
    return {
      update(dt) {
        if (fin > 0) {
          if ((botOn || ctx.held("up")) && fin < 1.55 && fin > 0.65) jump();
          if (P.vy !== 0 || P.y < GROUND) {
            P.vy += 1800 * dt;
            P.y += P.vy * dt;
            if (P.y >= GROUND) {
              P.y = GROUND;
              P.vy = 0;
            }
          }
          if (fin < 1.25 && fin > 0.55 && P.y < GROUND - 42 && !escapeJump) {
            escapeJump = true;
            ctx.extraCoins += 4;
            ctx.fx.burst(P.x, P.y, "#5dffdc", 48);
            ctx.sfx("win");
          }
          if ((fin -= dt) <= 0) ctx.finish(true);
          return;
        }
        elapsed += dt;
        burst -= dt;
        intro -= dt;
        if (!boss) {
          distance += dt * (ctx.held("right") ? 146 : 100);
          if (distance >= checkpoint + 900 && checkpoint < 2700) {
            checkpoint += 900;
            intro = 1.2;
            ctx.sfx("tick");
            if (checkpoint === 1800) vehicle = 3;
          }
          scroll = distance;
          escort -= dt;
          rescueWave -= dt;
          bridge -= dt;
          if (escort > 0 && rescueWave <= 0 && sentry > 240 && sentry < 630) {
            ctx.fx.burst(sentry, 868, "#77f9ff", 48);
            sentry = -60;
            bolt = -120;
            ctx.sfx("good");
            rescueWave = 3;
          }
          if (checkpoint === 900 && bridge <= 0 && distance > 1200) {
            bridge = 9;
            ctx.fx.popup(360, 507, "¡puente!", "#ffea61");
            ctx.sfx("tick");
          }
          if (bridge > 6 && P.y === GROUND && P.x < 260) P.x += dt * 28;
          sentry -= dt * (drone === 2 && sentry < 405 ? 360 : 142);
          if (sentry < -50) {
            sentry = 1050;
            drone = (drone + 1) % 3;
            windup = 0;
          }
          if (sentry < 615 && windup === 0 && drone !== 2) {
            windup = 1.4;
            ctx.sfx("tick");
          }
          if (windup > 0 && (windup -= dt) <= 0) {
            windup = -1;
            bolt = sentry;
            boltY = drone === 0 ? 901 : 800;
          }
          bolt -= dt * 308;
          if (botOn && crateType % 2 === 0 && crate > P.x && crate - P.x < 55 && !P.vy) jump();
          if (
            botOn &&
            P.vy === 0 &&
            ((boltY > 850 && bolt > P.x && bolt - P.x < 130) || (sentry > P.x && sentry - P.x < 111))
          )
            jump();
          if (Math.abs(bolt - P.x) < 28 && Math.abs(P.y - 40 - boltY) < 47) {
            damage();
            bolt = -110;
          }
          if (Math.abs(sentry - P.x) < 47 && P.y > 875) {
            ctx.fx.burst(P.x + 23, P.y - 34, "#fff3a1", 30);
            if (drone === 2 && !vehicle) damage();
            else {
              ctx.extraCoins++;
              ctx.fx.popup(P.x, 810, "¡cerca!", "#fff");
            }
            sentry = -60;
          }
          if (distance > 2140 && distance < 2480) {
            runaway += dt;
            if (P.x < 105 && runaway > 1.6) {
              damage();
              runaway = 0;
            }
          }
          crate -= dt * 135;
          if (crate < 0) {
            crate = 990;
            crateType++;
          }
          if (Math.abs(P.x - crate) < 60 && (crateType % 2 ? P.y > 870 : P.y < 857)) reward();
          if ((ctx.progress >= ctx.goal && distance >= 3100) || distance >= Math.max(8000, ctx.goal * 960)) {
            boss = 1;
            if (ctx.progress < ctx.goal) modules[2] += ctx.goal - ctx.progress;
            rb = [];
            wait = 0;
            bullets.length = 0;
            warning = 2;
            laser = 0;
            intro = 2;
            ctx.sfx("tick");
          }
        }
        cool -= dt;
        P.inv = Math.max(0, P.inv - dt);
        for (const e of rb) if (e.dead > 0) e.dead += dt;
        if (ctx.over) return;
        if (wait > 0 && (wait -= dt) <= 0) spawn();
        const ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        if (
          botOn &&
          P.vy === 0 &&
          rb.some((e) => !e.fly && e.dead <= 0 && e.delay <= 0 && e.x > P.x && e.x - P.x < 150)
        )
          jump(); // bot: hop over the wrong robots
        P.x = clamp(P.x + ax * 250 * dt, 60, 380);
        if (P.vy !== 0 || P.y < GROUND) {
          P.vy += 1800 * dt;
          P.y += P.vy * dt;
          if (P.y >= GROUND) {
            P.y = GROUND;
            P.vy = 0;
          }
        }
        for (const b of bullets) {
          if (b.lock) {
            if (b.lock.dead || b.lock.delay > 0) {
              b.life = 0;
              continue;
            }
            const dx = b.lock.x - b.x,
              dy = b.lock.y - 40 - b.y,
              speed = 1400 / Math.max(1, Math.hypot(dx, dy));
            b.vx = dx * speed;
            b.vy = dy * speed;
          }
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;
        }
        for (let i = bullets.length - 1; i >= 0; i--)
          if (bullets[i].life <= 0 || bullets[i].x > 760 || bullets[i].y < 150 || bullets[i].y > 1000)
            bullets.splice(i, 1);
        if (boss) {
          warning -= dt;
          laser -= dt;
          if (warning <= 0) {
            warning = 2.65;
            laser = 0.23;
            aimY = GROUND - 39;
            ctx.sfx("pop");
          }
          if (botOn && warning < 0.42 && P.y === GROUND) jump();
          if (laser > 0 && P.y > GROUND - 51) damage();
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.x < 514) continue;
            for (let k = 0; k < 3; k++)
              if (modules[k] && Math.abs(b.y - (k === 0 ? 520 : k === 1 ? 818 : 662)) < 74) {
                if (k < 2 || (!modules[0] && !modules[1] && warning > 1)) {
                  modules[k]--;
                  hit++;
                  ctx.fx.burst(557, b.y, "#ff953c", modules[k] ? 20 : 65);
                  ctx.sfx("pop");
                }
                bullets.splice(i, 1);
                break;
              }
          }
          if (!modules[2]) {
            fin = 2;
            rankText =
              rescues && precision > 0 && hit / Math.max(1, shots) > 0.45
                ? "¡excelente!"
                : elapsed < 75
                  ? "muy bien"
                  : "bien";
            ctx.extraCoins += rescues * 2;
            ctx.fx.confetti(720);
            ctx.sfx("win");
          }
          return;
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          if (Math.abs(b.x - sentry) < 38 && Math.abs(b.y - 887) < 54) {
            hit++;
            bullets.splice(i, 1);
            ctx.fx.burst(sentry, 875, "#ff9547", 46);
            sentry = -60;
            ctx.sfx("pop");
          }
        }
        for (const e of rb) {
          if (e.dead > 0) continue;
          if (e.delay > 0) {
            e.delay -= dt;
            continue;
          }
          e.x += e.vx * dt;
          if (e.fly) e.y = 690 + Math.sin(scroll / (40+course*2) + e.x * (0.01+course*.0008)) * (22 + rank * 12);
          // shot?
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.lock && b.lock !== e) continue;
            if (Math.abs(b.x - e.x) < (gun === 3 ? 66 : 48) && Math.abs(b.y - (e.y - 40)) < (gun === 2 ? 78 : 56)) {
              bullets.splice(i, 1);
              hit++;
              precision += Number(e.x > 490);
              ctx.fx.burst(e.x, e.y - 40, "#ff8d40", 44);
              e.dead = 0.001;
              const ok = e.w.id === rd.target.id;
              ctx.answer(ok, e.x, e.y - 40, rd.target);
              if (!ok) {
                P.inv = 2.5;
                bullets.length = 0;
              }
              if (ok) {
                bullets.length = 0;
                P.inv = 2.8;
                if (ctx.progress % 3 === 0 && shield < 2) {
                  shield++;
                  ctx.fx.popup(P.x, P.y - 145, "escudo +1", "#68ffef");
                  ctx.fx.burst(P.x, P.y - 55, "#68ffef", 32);
                }
                rb.forEach((o) => {
                  if (!o.dead) o.dead = 0.001;
                });
                wait = 1;
              }
              break;
            }
          }
          if (e.dead > 0) continue;
          // reached the pilgrim
          if (e.x < -50) {
            e.x = 780;
            e.delay = 0.8;
            continue;
          }
          if (Math.abs(e.x - P.x) < 46 && (e.fly ? P.y < 800 : P.y > GROUND - 60)) {
            damage();
            e.x = 780;
            e.delay = 0.8; // it walks back in again; never marked wrong
          }
        }
      },
      draw(g) {
        const zone = Math.min(3, Math.floor(distance / 900));
        backdrop(
          g,
          ctx.W,
          ctx.H,
          zone === 0 ? "meadow" : zone === 1 ? "sunset" : zone === 2 ? "water" : "castle",
          ctx.t,
        );
        horizon(g, ctx);
        for (let i = 0; i < 8; i++) {
          const x = i * 147 - ((scroll * 0.48) % 147) - 110,
            h = 180 + 80 * Math.sin(i * 2);
          slab(g, x, GROUND - h, 130, h, "#15283f77", 13);
          if (!zone) oval(g, x + 55, GROUND - h, 90, 60, "#317058");
          else for (let j = 0; j < 4; j++) slab(g, x + 17 + j * 26, GROUND - h + 22, 13, 27, "#ffc35b", 5);
        }
        slab(g, 29, 191, 662, 54, "#102341", 18);
        txt(
          g,
          zones[zone] + "   " + names[gun] + " " + (ammo || "∞") + "    ◈ " + shield + "    rescate " + rescues,
          360,
          217,
          { size: 24, color: "#fff" },
        );
        if (!boss && crate < 795) {
          const y = crateType % 2 ? 890 : 784;
          if (!(crateType % 2)) runner(g, crate, y + 30, ctx.t, "#7dffca");
          else slab(g, crate - 45, y - 40, 90, 78, "#875031", 8);
          for (let i = -2; i <= 2; i++) line(g, crate + i * 20, y - 54, crate + i * 20, y + 37, "#37334e", 6);
          txt(g, crateType % 2 ? "tesoro" : "¡ayúdame!", crate, y - 80, {
            size: 22,
            color: "#fff",
            stroke: "#123",
            sw: 6,
          });
        }
        if (boss) {
          slab(g, 533, 373, 199, 566, "#21304b", 28);
          for (let k = 0; k < 3; k++)
            if (modules[k]) {
              const y = k === 0 ? 520 : k === 1 ? 818 : 662;
              oval(g, 573, y, 83, 73, "#384e6a");
              oval(g, 573, y, 59, 54, k === 2 && (modules[0] || modules[1] || warning <= 1) ? "#101a34" : "#ff6337");
              oval(g, 561, y - 18, 28, 18, "#ffffff76");
              txt(g, String(modules[k]), 573, y, { size: 35, color: "#fff" });
            }
          if (warning < 1) txt(g, "¡salta!", 360, 395, { size: 35, color: "#fff", stroke: "#ad3045", sw: 7 });
          if (laser > 0) line(g, 0, aimY, 548, aimY, "#ff5834", 29);
        }
        if (intro > 0)
          txt(g, boss ? "torres → núcleo" : "¡adelante!", 360, 318, {
            size: 32,
            color: "#fff",
            stroke: "#172340",
            sw: 6,
          });
        if (escort > 0 && !boss) runner(g, Math.min(655, P.x + 110 + (5 - escort) * 74), GROUND, ctx.t, "#6feaff");
        if (bridge > 6 && !boss)
          for (let j = 0; j < 9; j++)
            slab(g, j * 90 - (scroll % 90), GROUND - 6 + Math.sin(j + ctx.t * 6) * 6, 86, 21, "#a76f3e", 4);
        if (fin) {
          const wallX = P.x + (fin - 0.95) * 420;
          slab(g, wallX - 44, GROUND - 53, 88, 59, "#ce5027", 8);
          txt(g, escapeJump ? "¡escape! +4" : "¡salta!", 360, 518, {
            size: 39,
            color: "#ffdb69",
            stroke: "#26193c",
            sw: 5,
          });
        }
        if (fin)
          txt(g, rankText + "  " + hit + "/" + shots + "   " + Math.floor(elapsed) + " s", 360, 445, {
            size: 34,
            color: "#fff",
            stroke: "#162543",
            sw: 7,
          });
        slab(g, 32, 353, 147, 74, "#16253c", 18);
        txt(g, "pulso " + grenades, 105, 389, { size: 24, color: "#8ef4ff" });
        if (vehicle > 0) {
          slab(g, P.x - 78, P.y - 60, 169, 53, "#35768d", 15);
          for (let j = -1; j <= 1; j++) oval(g, P.x + j * 53, P.y - 15, 24, 24, "#21314a");
          txt(g, "carro " + vehicle, P.x, P.y - 133, { size: 22, color: "#fff", stroke: "#192343", sw: 5 });
        }
        g.fillStyle = "#cf9144";
        g.fillRect(0, GROUND, 720, 80);
        g.fillStyle = "#e3b062";
        g.fillRect(0, GROUND, 720, 8);
        g.fillStyle = "rgba(90,50,10,.35)";
        for (let x = -((scroll * 3) % 120); x < 720; x += 120) g.fillRect(x, GROUND + 30, 60, 6);
        if (!boss) {
          if (zone === 2) {
            g.fillStyle = "#126990";
            g.fillRect(0, 930, 720, 70);
            for (let i = 0; i < 11; i++) slab(g, P.x - 101 + i * 19, 930, 18, 31, "#bf7a3b", 6);
            if (distance > 2140 && distance < 2480)
              txt(g, "¡corre! →", 360, 463, { size: 28, color: "#fff", stroke: "#a1292f", sw: 6 });
          }
          if (sentry > 0 && sentry < 765) {
            oval(g, sentry, 909, 45, 18, "#101725");
            slab(g, sentry - 35, 856, 70, 55, drone === 2 ? "#e35433" : "#8d3945", 15);
            slab(g, sentry - 32, 867, 64, 18, "#271329", 6);
            oval(g, sentry - 14, 875, 8, 7, "#ffbc47");
            if (windup > 0 || drone === 2)
              txt(g, warnings[drone], sentry, 829, { size: 21, color: "#fff", stroke: "#ab242c", sw: 5 });
          }
          if (bolt > 0) oval(g, bolt, boltY, 17, 9, "#ff5927");
        }
        for (const e of rb) {
          if (e.delay > 0 || e.dead > 0.5) continue;
          g.save();
          g.globalAlpha = e.dead > 0 ? 1 - e.dead * 2 : 1;
          const X = e.x,
            Y = e.y - 39;
          if (e.fly) {
            oval(g, X, Y + 14, 51, 12, "#102640");
            oval(g, X, Y + 25, 32, 5 + 4 * Math.sin(scroll * 0.15), "#6de9ff");
          } else {
            for (let j = -1; j <= 1; j += 2)
              slab(g, X + j * 19 - 10, Y + 10 + j * 4 * Math.sin(scroll * 0.17), 21, 28, "#273354", 7);
          }
          slab(g, X - 34, Y - 30, 68, 55, "#1b3047", 13);
          slab(g, X - 29, Y - 26, 58, 43, e.fly ? "#519ebd" : "#b57645", 10);
          slab(g, X - 30, Y - 16, 50, 17, "#081e38", 7);
          oval(g, X - 16, Y - 8, 8, 6, "#ff754d");
          line(g, X - 17, Y + 9, X + 12, Y + 9, "#d2f2ff", 3);
          card(g, e.x - 48, e.y - 160, 96, 84, {
            fill: "#fff",
            fill2: "#e6f0ff",
            r: 14,
            glow: ctx.hintOn && e.w.id === rd.target.id ? "#ffd93d" : undefined,
          });
          ctx.item(g, e.w, rd.mode, e.x, e.y - 118, 38);
          g.restore();
        }
        for (const b of bullets) {
          if (b.lock) ring(g, b.lock.x, b.lock.y - 40, 52, "#68ffef");
          g.fillStyle = "#fff59d";
          g.shadowColor = "#ffb300";
          g.shadowBlur = 14;
          g.beginPath();
          g.arc(b.x, b.y, 9, 0, 6.283);
          g.fill();
          g.shadowBlur = 0;
        }
        if (P.inv <= 0 || Math.floor(ctx.t * 12) % 2 === 0) runner(g, P.x, P.y, ctx.t, "#e69845");
        if (P.inv > 0) ring(g, P.x, P.y - 44, 58, "#8ffcff");
        if (ctx.t < 6)
          txt(g, "Toca para disparar", 360, 270, { size: 30, color: "#fff", stroke: "rgba(60,30,0,.7)", sw: 7 });
        void aim;
      },
      down(p) {
        if (p.x < 190 && p.y > 336 && p.y < 443) pulse();
        else shoot(p);
      },
      dir(d) {
        if (d === "up") jump();
      },
      act: jump,
      dbg: () => ({
        used,
        precision,
        modules,
        distance,
        target: rd.target.es,
        rb: rb.map((e) => [e.w.es, Math.round(e.x), e.dead > 0]),
      }),
      solve() {
        botOn = true;
        if (boss) {
          if (cool > 0 || fin) return;
          const y = modules[0] ? 520 : modules[1] ? 818 : 662;
          return { x: 531, y };
        }
        const t = rb.find((e) => e.w.id === rd.target.id && e.dead <= 0 && e.delay <= 0 && e.x < 700 && e.x > P.x + 60);
        if (!t || cool > 0 || wait > 0) return undefined;
        const tt = Math.max(0, (t.x - P.x) / 1400);
        const tx = t.x + t.vx * tt,
          ty = t.y - 40,
          mx = P.x + 40,
          my = P.y - 52;
        // bot: hold fire while another robot stands on the line of the shot
        const L = Math.hypot(tx - mx, ty - my) || 1;
        const blocked = rb.some(
          (e) =>
            e !== t &&
            e.dead <= 0 &&
            e.delay <= 0 &&
            e.x > mx &&
            e.x < tx + 20 &&
            Math.abs((e.x - mx) * (ty - my) - (e.y - 40 - my) * (tx - mx)) / L < 70,
        );
        return blocked ? undefined : { x: tx, y: ty };
      },
    };
  },
});
