import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { runner, oval, line, slab, ring } from "./field";
import { card, clamp, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";

export { barriles } from "./barriles";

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
