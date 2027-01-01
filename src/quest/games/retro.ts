import { curb, token } from "./relief";
import { pace } from "./playHelp";
import { climbing } from "../hero";
import { art, caged, fill, floor, scene, who } from "./paint";
import { first, stage } from "../stage";
import { effect } from "./coach";
import { navigate, reading, chosen } from "./listening";
import { setPiece } from "./scenery";
import { mission, onSurge, tier } from "./review";
import { runner, oval, line, slab, ring } from "./field";
import { backdrop, clamp, isSide, placed, shuffle, sidedSpots, txt } from "../draw";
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
  goal: 8,
  theme: "sunset",
  dpad: true,
  make(ctx: GameCtx) {
    const scenery = setPiece("barriles", Math.min(4, Math.floor((ctx.level - 1) / 2)));
    const rank = tier(ctx), level = ctx.level;
    const [land, beam, load, guard] = [
      ["site","platsteel","barrel",""],
      ["jungle","platwood","shell","r-turtle"],
      ["snow","platsnow","snowball","snowman"],
      ["mine","platstone","boulder","robot1"],
      ["waterworks","platwood","barrel","dragonblue"],
      ["lab","platsteel","r-sparkbomb","robotguard"],
      ["volcano","platlava","redrock","dragonred"],
      ["space","platcloud","ironball","alien2a"],
      ["castle","platstone","r-ironbox",""],
      ["station","platbrass","r-sparkbomb","bossalien"],
    ][level - 1];
    const conveyor = level === 4 || level === 6 || level === 9;
    const drop = level === 2 || level === 4 || level >= 6;
    const paired = level >= 3;
    let cables = 3, streak = 0, recoil = 0, shake = 0, stop = 0, finish = 0;
    let strike = 0, bufferedStrike = false, powered = false, hitX = 0, hitY = 0, launchTime = 0;
    let jumpBuffer = 0, liftBuffer = 0, liftDir = 0;
    function counter() {
      if (strike <= 0 || powered) return;
      // A thumb can beat the hammer animation. Keep that swing until release.
      if (strike > .88) { bufferedStrike = true; return; }
      bufferedStrike = false;
      powered = true;
      points += 350;
      clock += 2;
      cue("guard", hitX);
      ctx.fx.burst(hitX, hitY, "#ffda6a", 20);
    }
    ctx.manualEnd = true;
    let steps = 0;
    const heard = new Map<string, number>();
    function cue(name: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.45) {
      const now = performance.now();
      if (now - (heard.get(name) ?? -Infinity) < 135) return;
      heard.set(name, now);
      ctx.sfx(name, { vol, pan: clamp((x - 360) / 410, -1, 1) });
    }
    let read = 0,
      collapsed = -1,
      spark = 0;
    const spring = (b: { style: number; ph: number }) =>
      (level === 7 || level === 9 || level === 10) && b.style === 1 ? Math.abs(Math.sin(b.ph * 0.65)) * 63 : 0;
    let clock = 90 + ctx.goal * 5,
      hammer = 0,
      points = 0,
      smash = 0,
      serial = 0,
      saved = false,
      rescue = 0,
      flawless = true;
    const tierIndex = Math.min(4, Math.floor((ctx.level - 1) / 2));
    const beams = ["#c2542d", "#866141", "#4355aa", "#0c8088", "#a62d6a"];
    let hook: { x: number; L: number; w?: Word } | undefined;
    let startX = 0,
      startY = 0,
      flight = 0,
      span = 0,
      returning = 0;
    const pull = (q: { x: number; L: number; w?: Word }) => {
      if (hook || wait > 0 || saved) return;
      read = reading(ctx, 0);
      hook = q;
      startX = P.x;
      startY = P.y;
      span = .48 + Math.hypot(q.x - P.x, GY[q.L] - P.y) / 705;
      jumpBuffer = liftBuffer = 0;
      flight = 0;
      P.climbing = false;
      P.vy = 0;
      if (q.x !== P.x) P.face = Math.sign(q.x - P.x);
      cue("chain", q.x);
    };
    const GY = [786, 674, 562, 450, 338];
    const LAD = [
      [343, 216, 385, 259], [450, 264, 435, 192],
      [278, 479, 215, 477], [462, 168, 385, 257],
      [226, 338, 499, 298], [486, 304, 179, 389],
      [260, 489, 263, 475], [453, 221, 348, 505],
      [512, 226, 446, 186], [180, 489, 195, 512],
    ][level - 1];
    onSurge(ctx, () => {
      cue("field", P.x);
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
    const barrels: Array<{
      x: number;
      L: number;
      dir: number;
      ph: number;
      style: number;
      scored: boolean;
      back?: boolean;
    }> = [];
    let lastWinch = 0;
    const spawn = () => {
      if (ctx.over) return;
      if (ctx.progress >= ctx.goal) return;
      rd = ctx.round(level === 1 ? 3 : 4);
      jumpBuffer = liftBuffer = 0;
      // A ladder can fill with barrels during free play. Allow time to step off.
      P.inv = Math.max(P.inv, 2.6);
      read = 4;
      const words = rd.options.map((w: Word) => w.es), target = rd.options.indexOf(rd.target), sides = words.map((es) => isSide(es));
      // Where on its floor a word may stand: never where he stands now, and nothing further to the right than "derecha", nothing further to the left than "izquierda".
      const spots = (i: number, l: number) => [174, 342, 530].filter((x) => (Math.abs(x - P.x) > 85 || l !== P.L) && (l !== 4 || x < 490) &&
        (sides[i] > 0 ? x === 530 : x < 530 || !sides.includes(1)) && (sides[i] < 0 ? x === 174 : x > 174 || !sides.includes(-1)));
      let lv: number[] = [];
      for (let time = 0; time < 60; time++) {
        lv = shuffle(level === 1 ? [1, 2, 3] : [1, 2, 3, 4]);
        // Once a winch has fired, another floor must drive the return cable.
        if (lv[target] === lastWinch) {
          const other = (target + 1 + Math.floor(Math.random() * (lv.length - 1))) % lv.length;
          [lv[target], lv[other]] = [lv[other], lv[target]];
        }
        lv = sidedSpots(lv, (l) => GY[l], words, true); // "sube" and "arriba" on the highest floor
        if (words.every((_: string, i: number) => spots(i, lv[i]).length)) break;
      }
      prizes = rd.options.map((w: Word, i: number) => ({
        w,
        L: lv[i],
        x:
          spots(i, lv[i])
            .sort((a, b) => Math.abs(b - (LAD[lv[i] - 1] ?? 360)) - Math.abs(a - (LAD[lv[i] - 1] ?? 360)))[0] ?? 350,
        got: false,
      }));
    };
    spawn();
    const jump = () => {
      if (!P.climbing && P.y >= GY[P.L] - 0.5 && P.vy === 0) {
        jumpBuffer = 0;
        P.vy = -560;
        ctx.sfx("jump");
      }
    };
    const nearUp = () => P.L < 4 && Math.abs(P.x - LAD[P.L]) < 30;
    const nearDown = () => P.L > 0 && Math.abs(P.x - LAD[P.L - 1]) < 30;
    const capacity = () => {
      const hud = (ctx as GameCtx & {hud?: () => {shield:number;revive:number}}).hud?.();
      return ctx.lives + (hud?.shield ?? 0) + (hud?.revive ?? 0);
    };
    const winch = (word: Word) => {
      const q = prizes.find((o) => o.w === word && !o.got);
      if (q) pull(q);
    };
    function claim(q: (typeof prizes)[number]) {
      if (ctx.over || q.got || wait > 0) return;
      q.got = true;
      const ok = q.w.id === rd.target.id;
      const before = capacity();
      ctx.answer(ok, q.x, GY[q.L] - 50, rd.target);
      ctx.setPrompt({ say: "", sub: ok ? "↑" : "↶" });
      stop = .055;
      shake = .24;
      jumpBuffer = liftBuffer = 0;
      if (!ok) {
        flawless = false;
        streak = hammer = 0;
        // A free first encounter cannot break a cable.
        if (capacity() < before && --cables === 0 && !ctx.over) {
          cue("plank", 623, .75);
          ctx.fx.burst(623, 294, "#ff7940", 60);
          ctx.finish(false);
        }
        ctx.fx.burst(q.x, GY[q.L] - 50, "#ff6530", 42);
        for (const o of prizes) o.got = true;
        barrels.push({ x: P.x > 360 ? 40 : 675, L: P.L, dir: P.x > 360 ? 1 : -1, ph: 0, style: 2, scored: false });
        P.inv = 2.6;
        wait = 1.55;
      }
      if (ok) {
        if (++streak % 3 === 0) {
          if (cables < 3) cables++;
          if (ctx.lives < 3) ctx.lives++;
          cue("power", 623);
          ctx.fx.burst(623, 303, "#ffe265", 24);
        }
        if (ctx.progress % 2 === 0 || ctx.progress === ctx.goal) hammer = ctx.progress === ctx.goal ? 8 : 4;
        lastWinch = q.L;
        returning = 1.8;
        strike = 1.2;
        bufferedStrike = powered = false;
        hitX = q.x;
        hitY = GY[q.L] - 48;
        launchTime = ctx.t;
        for (const b of barrels)
          if (!b.back) {
            b.back = true;
            b.dir = b.L % 2 ? 1 : -1;
          }
        barrels.push({ x: q.x, L: q.L, dir: q.L % 2 ? 1 : -1, ph: 0, style: 0, scored: false, back: true });
        ctx.fx.burst(q.x, GY[q.L] - 46, "#75faff", 32);
        points += 100;
        clock += 2;
        P.inv = 4.4;
        prizes.forEach((o) => {
          o.got = true;
        });
        wait = 1.82;
      }
    }
    navigate(ctx, winch, winch);
    return {
      update(dt) {
        if (ctx.over) return;
        if (stop > 0) { stop -= dt / ctx.speed; return; }
        shake = Math.max(0, shake - dt);
        recoil = Math.max(0, recoil - dt);
        if (strike > 0) {
          strike = Math.max(0, strike - dt);
          if (bufferedStrike) counter();
          if (!strike) {
            recoil = .58;
            shake = .18;
            stop = .05;
            const last = ctx.progress >= ctx.goal;
            cue(last ? "boombig" : powered ? "anvil" : "ratchet", 65, .65);
            ctx.fx.burst(67, 285, powered ? "#ffdf47" : "#70faff", last ? 72 : powered ? 43 : 22);
            if (powered) {
              hammer = Math.max(hammer, 5);
              ctx.extraCoins++;
            }
            if (last) {
              finish = 1;
              barrels.length = 0;
              cue("key", 623);
              ctx.fx.burst(623, 285, "#ffdc57", 58);
            }
          }
        }
        if (finish) finish += dt;
        if (read > 0) {
          read = reading(ctx, read - dt);
          return;
        }
        P.inv = Math.max(0, P.inv - dt);
        if (saved) {
          if ((rescue += dt) > 1.4) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (!ctx.cruising && (clock -= dt) <= 0) {
          // Out of time costs a heart and buys another stretch. It never ends a run that still has hearts.
          clock = 40;
          P.inv = 2;
          ctx.hurt(P.x, P.y - 40);
          return;
        }
        if (finish && P.L === 4 && !P.climbing && P.x >= 574) {
          saved = true;
          ctx.fx.confetti(720);
          ctx.extraCoins += Math.floor(points / 500) + (flawless ? 4 : 0);
          cue("open", 623);
          return;
        }
        returning -= dt;
        if (hook) {
          flight += dt;
          const u = Math.min(1, flight / span),
            f = u * u * (3 - 2 * u);
          P.x = startX + (hook.x - startX) * f;
          P.y = startY + (GY[hook.L] - startY) * f - 52 * Math.sin(u * Math.PI);
          P.inv = 0.45;
          if (u >= 1) {
            const q = hook;
            P.L = q.L;
            P.y = GY[q.L];
            hook = undefined;
            const prize = prizes.find((o) => o.w === q.w);
            if (prize) claim(prize);
            return;
          }
        }
        if (hammer > 0) hammer = Math.max(0, hammer - dt);
        if (finish && level >= 9 && P.L > collapsed + 1) {
          collapsed = P.L - 1;
          cue("plank", 360);
          ctx.fx.burst(360, GY[collapsed], "#fa783c", 48);
        }
        if (rank >= 2 && ctx.progress < ctx.goal) {
          spark = (spark + dt * 0.46) % 6;
          const wall = LAD[Math.floor(spark)];
          if (wall && spark % 1 < dt * 0.46) cue("sizzle", wall, 0.35);
          if (
            wall &&
            Math.abs(P.x - wall) < 33 &&
            Math.abs(P.y - (786 - spark * 112)) < 40 &&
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
        if (bt <= 0 && !finish && (level > 1 || ctx.t >= 5)) {
          cue("ogre", 50, 0.38);
          barrels.push({ x: 50, L: 4, dir: 1, ph: 0, style: serial++ % 3, scored: false });
          if (paired && serial % (level === 5 ? 2 : 3) === 0)
            barrels.push({ x: 687, L: 3, dir: -1, ph: 0, style: 2, scored: false });
          bt = 5.2 - rank * 0.4 + Math.random() * 1.5;
        }
        for (const b of barrels) {
          if (b.back) {
            b.x += b.dir * 638 * dt;
            b.ph += dt * 17;
            if (b.x > 690 || b.x < 30) {
              b.x = clamp(b.x, 30, 690);
              if (b.L === 4) {
                b.L = -1;
                smash++;
                points += 250;
                clock += 1;
                cue("pop", b.x);
                ctx.fx.burst(b.x, 300, "#66fff8", 32);
              } else {
                cue("metal", b.x);
                b.L++;
                b.dir *= -1;
              }
            }
            continue;
          }
          b.x += b.dir * (125 + rank * 10 + b.style * 13) * dt;
          b.ph += dt * 8;
          if (drop && b.style === 1 && b.L > 0 &&
              (b.x - LAD[b.L - 1]) * b.dir >= 0 &&
              (b.x - LAD[b.L - 1]) * b.dir < (125 + rank * 10 + b.style * 13) * dt) {
            cue("landwood", b.x, 0.38);
            b.L--;
            b.dir *= -1;
          }
          if ((b.dir > 0 && b.x > 690) || (b.dir < 0 && b.x < 30)) {
            cue("landwood", b.x, 0.38);
            b.L--;
            b.dir = -b.dir;
            b.x = clamp(b.x, 31, 689);
          }
        }
        for (let i = barrels.length - 1; i >= 0; i--) if (barrels[i].L < 0) barrels.splice(i, 1);
        if (wait > 0) {
          wait = ctx.cruising ? Math.max(.001, wait - dt) : wait - dt;
          if (wait <= 0) {
            spawn();
            return;
          }
        }
        if (hook) return;
        // input (human or bot)
        let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
          up = ctx.held("up"),
          down = ctx.held("down");
        if ((botOn || chosen(ctx)) && wait <= 0) {
          ax = 0;
          up = false;
          down = false;
          const t = prizes.find((q) => q.w === (chosen(ctx) ?? rd.target) && !q.got);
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
            const speed = b.dir * (125 + rank * 10 + b.style * 13) - ax * 240;
            const contact = (P.x - b.x) / speed;
            return b.L === P.L && contact > 0 && contact < 0.38;
          });
          if (!P.climbing && P.vy === 0 && danger) jump();
          // Let a barrel pass before stepping onto a ladder.
          if (!P.climbing && (up || down)) {
            const far = up ? P.L + 1 : P.L - 1;
            const busy = barrels.some((b) => {
              if (b.back || (b.L !== far && b.L !== P.L)) return false;
              const eta = ((P.x - b.x) * b.dir) / (125 + rank * 10 + b.style * 13);
              return eta > -0.3 && eta < 1.15;
            });
            if (busy) up = down = false;
          }
        }
        const fromX = P.x, fromY = P.y;
        if (jumpBuffer > 0 && !P.climbing) jump();
        if (liftBuffer > 0) {
          if (liftDir < 0 && (nearUp() || P.climbing)) up = true;
          if (liftDir > 0 && (nearDown() || P.climbing)) down = true;
        }
        jumpBuffer -= dt;
        liftBuffer -= dt;
        if (ax) P.face = ax;
        if (P.climbing) {
          const dy = (down ? 1 : 0) - (up ? 1 : 0);
          P.y += dy * 170 * dt;
          if (P.y <= GY[P.lad + 1]) {
            P.L = P.lad + 1;
            P.y = GY[P.L];
            P.climbing = false;
            liftBuffer = 0;
            P.inv = Math.max(0.6, P.inv);
          } else if (P.y >= GY[P.lad]) {
            P.L = P.lad;
            P.y = GY[P.L];
            P.climbing = false;
            liftBuffer = 0;
            P.inv = Math.max(0.6, P.inv);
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
              P.x + (ax * (hammer > 0 ? 200 : 240) + (conveyor && P.vy === 0 ? (P.L % 2 ? 30 : -30) : 0)) * dt,
              30,
              690,
            );
            if (P.vy !== 0 || P.y < GY[P.L]) {
              P.vy += 1500 * dt;
              P.y += P.vy * dt;
              if (P.y >= GY[P.L]) {
                P.y = GY[P.L];
                cue("land", P.x);
                P.vy = 0;
              }
            }
          }
        }
        if (P.climbing || (ax && !P.vy)) {
          steps += Math.abs(P.x - fromX) + Math.abs(P.y - fromY);
          if (steps >= 54) {
            steps %= 54;
            cue(P.climbing ? "climb" : level === 3 ? "stepsnow" : beam === "platwood" ? "stepwood" : beam === "platstone" ? "stepstone" : "stepmetal", P.x, 0.35);
          }
        }
        // collisions
        for (let i = barrels.length - 1; i >= 0; i--) {
          const b = barrels[i];
          if (b.back) continue;
          if (P.L === b.L && !P.climbing && Math.abs(P.x - b.x) < 62) {
            if (hammer > 0) {
              smash++;
              points += 250;
              barrels.splice(i, 1);
              cue("anvil", b.x);
              ctx.fx.burst(b.x, P.y - 30, "#ffbd56", 45);
              continue;
            }
            if (!b.scored && P.y < GY[b.L] - 32) {
              if (streak && b.style===streak%3){
                points+=300;hammer=Math.max(hammer,2.5);ctx.fx.burst(P.x,P.y-75,"#79f6fc",10);
              }
              points += 200;
              b.scored = true;
              clock += 1;
              cue("coin", P.x);
              ctx.fx.burst(P.x, P.y, "#ffe484", 12);
            }
          }
          // A barrel rolling past a ladder knocks a climber off it too.
          if (P.inv > 0) continue;
          if (
            Math.abs(b.x - P.x) < (P.climbing ? 22 : 30) &&
            P.y > GY[b.L] - 28 - spring(b) &&
            P.y < GY[b.L] + 30 - spring(b) &&
            (P.climbing ? b.L === P.lad || b.L === P.lad + 1 : b.L === P.L)
          ) {
            barrels.splice(i, 1);
            flawless = false;
            P.inv = 1.6;
            ctx.hurt(P.x, P.y - 40);
          }
        }
      },
      draw(g) {
        g.save();
        if (shake > 0) g.translate(16 * shake * Math.sin(ctx.t * 72), 12 * shake * Math.cos(ctx.t * 81));
        if (!scene(g, land, 0, {rise: (GY[0] - P.y) / 520})) scenery(g, ctx.t);
        if (returning <= 0 && wait <= 0) {
          slab(g, 92, 806, 270, 63, "#10213a", 16);
          txt(g, "◷ " + Math.ceil(clock) + "   ✦ " + points, 227, 839, {
            size: 29,
            color: clock < 15 ? "#ff8052" : "#ffd972",
          });
        }
        if (!finish) caged(g, 556, 222, 134, 124, () => runner(g, 623, 338, 0, "#65fff0", { friend: true }));
        else runner(g, 623, 338, 0, "#65fff0", { friend: true });
        if (finish) ring(g, 623, 302, 54 + Math.sin(ctx.t * 7) * 7, "#78ffdb");
        if (!finish || finish < 1.6) {
          const away = Math.max(0, finish - 1);
          const bx = 73 - 350 * away + 14 * recoil * Math.sin(ctx.t * 46);
          const by = 338 - 40 * recoil - 300 * away;
          if (guard) art(g, guard, bx, by, 102, { at: 1, rot: -.45 * recoil - away });
          else who(g, recoil ? "ogro-12" : bt < 1.7 ? "ogro-7" : "ogro-1", bx, by, 132, ctx.t);
        }
        if (finish && !saved) {
          const f = (ctx.t * .95) % 1;
          art(g, "key", P.x + (623 - P.x) * f, P.y - 44 + (338 - P.y) * f - 75 * Math.sin(f * Math.PI), 50);
        }
        if (returning > 0) line(g, 58, 326, 660, 326, "#59f5ec", 6);
        GY.forEach((y, L) => {
          if (L <= collapsed) return;
          let steel = true;
          for (let x = first(180); x < stage.r + 180 && steel; x += 180) steel = fill(g, beam, x - 181, y - 3, 184, 34);
          curb(g,stage.l,y,stage.r-stage.l,1+level%5,10);
          if (!steel) {
          g.fillStyle = beams[tierIndex];
          g.fillRect(0, y, 720, 22);
          g.fillStyle = "#e07a4c";
          g.fillRect(0, y, 720, 6);
          }
          g.strokeStyle = "rgba(60,20,10,.55)";
          g.lineWidth = 3;
          if (!steel) for (let x = first(60, 20); x < stage.r; x += 60) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + 30, y + 22);
            g.stroke();
          }
          if (conveyor)
            for (let x = first(80); x < stage.r + 40; x += 80)
              txt(g, L % 2 ? "→" : "←", x + (L % 2 ? 1 : -1) * ((ctx.t * 60) % 80), y + 11, {
                size: 22,
                color: "#fff",
              });
          if (rank === 3) for (let x = first(130, 30); x < stage.r; x += 130) oval(g, x, y + 10, 8, 8, P.L > L ? "#3e2941" : "#ffc371");
        });
        LAD.forEach((x, L) => {
          if (L <= collapsed) return;
          if (fill(g, "ladder", x - 28, GY[L + 1] - 6, 56, GY[L] - GY[L + 1] + 8)) return;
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
            Y = 786 - spark * 112 - 26;
          if (!art(g, "campfire", X, Y + 28, 78, { at: 1 })) oval(g, X, Y, 23, 29, "#ff5c27");
        }
        for (const b of barrels) {
          if (b.L <= collapsed) continue;
          const y = GY[b.L] - 20 - spring(b);
          g.save();
          g.translate(b.x, y);
          g.rotate(b.ph * b.dir);
          if (token(g,b.back?14:[2,0,39][b.style],0,0,65)||art(g, b.back ? "ironball" : load, 0, 0, 58)) { g.restore(); if (b.style === 2) ring(g, b.x, y, 31, "#ff5a3c"); continue; }
          oval(g, 0, 0, 26, 26, "#263957");
          ring(g, 0, 0, 26, b.back ? "#6cffee" : "#ffbc72");
          g.fillStyle = b.back ? "#26b7ba" : b.style === 2 ? "#ed4738" : b.style === 1 ? "#ac8351" : "#b56330";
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
        if (hook) {
          const anchor = GY[hook.L] - 97;
          line(g, P.x, P.y - 64, hook.x, anchor, "#14243a", 10);
          line(g, P.x, P.y - 64, hook.x, anchor, "#82ffef", 5);
          ring(g, hook.x, anchor, 17, "#73ffee");
        }
        runner(g, P.x, P.y, ctx.t, "#ee9748", { at: P.x + P.y, vy: P.vy, face: P.face, pose: P.climbing ? climbing(P.y) : undefined });
        if(streak)token(g,[2,0,39][streak%3],P.x-43*P.face,P.y-78,39);
        if (hammer > 0 && !token(g,50,P.x+35*P.face,P.y-86,77)) art(g, "mkhammer", P.x + 35 * P.face, P.y - 86, 78, { flip: P.face < 0 });
        if (strike > 0) {
          const f = 1 - strike / 1.2;
          const x = hitX + (67 - hitX) * f, y = hitY + (285 - hitY) * f - 44 * Math.sin(f * Math.PI);
          line(g, hitX, hitY, x, y, powered ? "#ffd440" : "#61fff4", powered ? 12 : 6);
          art(g, powered ? "r-sparkbomb" : "ironball", x, y, powered ? 95 : 71, { rot: ctx.t * 7 });
          if (!powered && strike <= .88) art(g, "mkhammer", x + 37, y - 30, 66, { rot: Math.sin((ctx.t - launchTime) * 8) * .65 });
        }
        if (!finish) {
          for (let i = 0; i < 3; i++) {
            ring(g, 589 + i * 34, 324, 13, i < cables ? "#ffd465" : "#572032");
          }
          ring(g, 623, 279, 63, "#5ff9ef", ctx.progress / ctx.goal);
        }
        g.restore();
        for (const q of prizes) {
          if (q.got) continue;
          ctx.item(g, q.w, rd.mode, q.x, GY[q.L] - 60, 99, { box: 100, hl: +(ctx.hintOn && q.w.id === rd.target.id) });
        }
        for (const q of prizes)
          if (!q.got && q.L === P.L && !P.climbing && Math.abs(q.x - P.x) < 120)
            ring(g, q.x, GY[q.L] - 60, 61, "#66ffd1");
      },
      down(p) {
        if (ctx.over || hook) return;
        if (wait > 0 && !finish) { counter(); return; }
        if (ctx.progress >= ctx.goal) {
          if (p.y < 440 && p.x > 450) pull({ x: 623, L: 4 });
          else jump();
          return;
        }
        if (p.y < 930) {
          const item = prizes.find((q) => !q.got && Math.abs(q.x - p.x) < 64 && Math.abs(GY[q.L] - 60 - p.y) < 54);
          if (item) {
            pull(item);
            return;
          }
          read = reading(ctx, 0);
        }
        const q = prizes.find(
          (o) =>
            !o.got &&
            o.L === P.L &&
            !P.climbing &&
            Math.abs(o.x - P.x) < 120 &&
            (p.y > 940 || (Math.abs(p.x - o.x) < 74 && Math.abs(p.y - (GY[o.L] - 60)) < 72)),
        );
        if (!q) {
          jump();
          return;
        }
        claim(q);
      },
      dir(d) {
        if (read || hook) return;
        if (d === "up" || d === "down") {
          if (P.climbing || (d === "up" ? nearUp() : nearDown())) {
            liftDir = d === "up" ? -1 : 1;
            liftBuffer = .78;
          } else if (d === "up") {
            jumpBuffer = .12;
            jump();
          } else this.act?.();
        }
      },
      act() {
        if (hook) return;
        if (strike > 0) { counter(); return; }
        const q = prizes.find((o) => !o.got && o.L === P.L && !P.climbing && Math.abs(o.x - P.x) < 120);
        if (q) claim(q);
        else jump();
      },
      dbg: () => ({
        read,
        cables, strike, powered,
        wait,
        prizes,
        LAD,
        lad: P.lad,
        spark,
        rank,
        barrels,
        hammer,
        inv: P.inv,
        saved,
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
        if (t && !read && wait <= 0 && t.L === P.L && !P.climbing && Math.abs(t.x - P.x) < 60) this.act?.();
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
  goal: 8,
  theme: "cave",
  dpad: true,
  make(ctx: GameCtx) {
    const level=ctx.level;
    const [land, deck, rock, sentinel] = [
      ["waterworks","platbrass","dungeon","r-valve"],
      ["lagoon","platwood","water","crab"],
      ["mine","platstone","earth","robot1"],
      ["cave","platstone","cave","bat"],
      ["deep","platcloud","river","jellyfish"],
      ["snow","platsnow","snow","penguin"],
      ["jungle","platgrass","meadow","e-lizard"],
      ["lab","platsteel","metal","robotguard"],
      ["volcano","platlava","lava","dragonred"],
      ["castle","platbrass","castle","dragonviolet"],
    ][level-1];
    let lastPipe=-1, repeated=0, combo=0, repairs=0, punch=0, crown=0;
    const split=level>=3;
    const pads=[140,360,580];
    const pump=(lane:number)=>T1+(split ? (lane===1?-1:1)*(level%2?16:-16):0);
    ctx.manualEnd = true;
    const room = Math.min(4, Math.floor((ctx.level - 1) / 2));
    const GROUND = 776,
      T1 = [615,610,608,615,612,620,610,608,617,610][level-1],
      T2 = 391,
      SX0 = 70,
      SX1 = 650;
    const rank = tier(ctx);
    let read = 0,
      restoreAt = 10000,
      charges = 3,
      phase = 0,
      kick = -100,
      roll = 0,
      score = 0,
      heat = 0,
      v = 0,
      flame = -200,
      nextFire = 8;
    const tints = ["#36c496", "#6fbdf8", "#ec9955", "#ad83ff", "#f85578"];
    let jet = 0,
      jetX = 0,
      jetEnd = 0,
      drain = 0,
      jetTarget = 0,
      catchCoin = false;
    let pulseOnly = false,
      steering = 0;
    const last = { landstone: 0, splash: 0, block: 0, clock: 0, stepmetal: 0, coin: 0, boing: 0, metal: 0 };
    function cue(name: keyof typeof last, x: number, vol = 0.46) {
      const now = performance.now();
      if (now < last[name]) return;
      last[name] = now + (name === "stepmetal" ? 290 : 155);
      ctx.sfx(name, { pan: (x - 360) / 410, vol });
    }
    const lineBurst = (x: number, y: number) => {
      ctx.fx.burst(x, y, "#ff9d46", 31);
      ctx.fx.burst(x, kickY(), "#84ffeb", 18);
    };
    const kickY = () => GROUND - 32 - Math.sin(Math.PI * jet) * 300;
    type En = {
      w: Word;
      lane:number;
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
      angry?: number;
    };
    const P = { x: 360, y: GROUND, vy: 0, inv: 0, face: 1 };
    let rd!: Round,
      en: En[] = [],
      wait = 0,
      botOn = false;
    const spawn = () => {
      if (ctx.over) return;
      pulseOnly = false;
      steering = 0;
      pursuit = undefined;
      rd = ctx.round(3);
      // Two successful discharges close that outlet for the next delivery.
      // Change the physical lanes, preserving the engine option order.
      const lanes=[0,1,2];
      const correct=rd.options.indexOf(rd.target);
      if(!rd.sides && repeated>=2 && correct===lastPipe){
        const other=(correct+1+(phase%2))%3;
        lanes[correct]=other;
        lanes[other]=correct;
      }
      const offset=[0,23,0,20,18,24,14,25,18,12][level-1]*(phase%2?1:-1);
      for(let i=0;i<3;i++) pads[i]=140+i*220+offset;
      if(level>=5 && phase%3===0) nextFire=2.8;
      read = 3.2;
      if (phase && phase % 5 === 0) charges = 3;
      phase++;
      en = rd.options.map((w: Word, i: number) => {
        const left = (i + phase + ctx.level) % 2 === 0,
          lane=lanes[i],
          tier = 1,
          sp = 75 + rank * 9;
        const species = level===1?0:level<=4 ? Number(lane===(phase%3)) : (phase+lane-1)%3;
        return {
          w, lane,
          species,
          armor: species === 1 ? 1 : 0,
          x: pads[lane],
          y: pump(lane) - 40,
          vx: (left ? 1 : -1) * sp,
          vy: 0,
          tier,
          stun: 0,
          gone: 0,
          flip: 0,
          delay: 0,
        };
      });
    };
    let buffered=0;
    const jump = () => {
      if (P.y >= GROUND - 0.5 && P.vy === 0) {
        buffered=0;
        P.vy = -805;
        ctx.sfx("jump");
      }
    };
    onSurge(ctx, () => {
      if (!pursuit) pulseOnly = true;
      for (const e of en)
        if (!e.gone) {
          e.delay = 0;
          e.flip = 1;
          e.stun = e.w.id===rd.target.id?6.5:5;
          e.vy = 0;
          e.tier = 1;
        }
      P.inv = 1.2;
    });
    function shock() {
      if (!charges || wait > 0 || bonusTime > 0) {
        ctx.sfx("tick");
        return;
      }
      read = reading(ctx, 0);
      pulseOnly = !pursuit && !botOn;
      flame = -200;
      charges--;
      P.inv = 1;
      ctx.sfx("pop");
      ctx.fx.burst(360, 350, "#fff260", 50);
      for (const e of en)
        if (!e.gone && e.delay <= 0) {
          e.flip = 1;
          e.stun = e.w.id===rd.target.id?6.5:5;
          e.vy = 0;
          e.tier = 1;
        }
    }
    let bonusTime = 0,
      coins = 0,
      companion = false,
      partner = 30,
      lonely = false;
    const surface = (e: En) => (e.tier === 2 ? T2 : e.tier === 1 ? pump(e.lane) : GROUND);
    let pursuit: En | undefined;
    spawn();
    const track = (word: Word) => {
      pursuit = en.find((e) => e.w === word);
      pulseOnly = false;
      read = reading(ctx, 0);
    };
    navigate(ctx, track, track);
    return {
      update(dt) {
        if (ctx.over) return;
        if(punch>0){punch-=dt/ctx.speed;return;}
        // mission() has already applied ctx.speed.
        P.inv = Math.max(0, P.inv - dt);
        if (read > 0) {
          read = reading(ctx, read - dt);
          return;
        }
        if (bonusTime > 0) {
          bonusTime -= dt;
          const dx = botOn ? (coins & 1 ? 1 : -1) : Number(ctx.held("right")) - Number(ctx.held("left"));
          const travel = dx ? dx * 370 * dt : steering ? clamp(steering - P.x, -370 * dt, 370 * dt) : 0;
          v = travel;
          if (travel) {
            P.face = Math.sign(travel);
            cue("stepmetal", P.x, 0.3);
          }
          P.x = clamp(P.x + travel, 30, 690);
          for (let j = 0; j < 8; j++)
            if (!(coins & (1 << j)) && Math.abs(P.x - (65 + j * 84)) < 26) {
              coins |= 1 << j;
              score += 250;
              ctx.extraCoins++;
              cue("coin", P.x);
            }
          if (ctx.cruising) {
            bonusTime = ctx.playLeft * ctx.speed * pace();
            if (coins === 255) coins = 0;
          } else if (bonusTime <= 0 || coins === 255) {
            bonusTime = 0;
            P.inv = 2;
            spawn();
          }
          return;
        }
        if (score >= restoreAt) {
          restoreAt += 10000;
          charges = Math.min(3, charges + 1);
          ctx.sfx("power");
          ctx.fx.popup(360, 395, "+1 ✦", "#ffc644");
        }
        if (wait > 0) {
          for (const e of en) if (e.gone) e.gone += dt;
          if (jet > 0) {
            jet = Math.max(0.001, jet - dt / 1.55);
            const input = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
            if (input) steering = input > 0 ? 660 : 60;
            const lastX = P.x;
            if (steering) P.x += clamp(steering - P.x, -dt * 1040, dt * 1040);
            else P.x = jetX + (jetEnd - jetX) * (1 - jet);
            if (Math.abs(P.x - lastX) > 0.1) P.face = Math.sign(P.x - lastX);
            P.y = kickY() + 32;
            kick += roll * dt;
            if (kick > 678 || kick < 42) {
              kick = clamp(kick, 42, 678);
              roll *= -1;
              cue("block", kick);
              ctx.fx.burst(kick, kickY(), "#83ffff", 22);

            }
            if(level===7 || level>=9) jetTarget=360+184*Math.sin((1-jet)*3.2+phase);
            if (!catchCoin && Math.abs(P.x - jetTarget) < 50 && Math.abs(P.y - 476) < 55) {
              catchCoin = true;
              ctx.extraCoins += 3;
              charges = Math.min(3, charges + 1);
              heat = 10;
              ctx.fx.burst(jetTarget, 446, "#ffdf58", 34);
              ctx.sfx("coins");
            }
          } else kick += roll * dt;
          for (const o of en)
            if (jet && !o.gone && o.delay <= 0 && Math.abs(o.x - kick) < 43 && o.tier === 0) {
              o.gone = 1;
              score += 500;
              lineBurst(o.x, o.y);
              cue("splash", o.x);
            }
          if ((wait -= dt) <= 0) {
            P.y = GROUND;
            P.vy = 0;
            v = 0;
            jet = 0;
            steering = 0;
            kick = -100;
            roll = 0;
            if (ctx.progress >= ctx.goal) {
              ctx.fx.confetti(720);
              ctx.finish(true);
              return;
            }
            if (ctx.cruising || phase % 5 === 0) {
              bonusTime = ctx.cruising ? ctx.playLeft * ctx.speed * pace() : 6;
              coins = 0;
              P.y = GROUND;
              P.vy = 0;
              ctx.sfx("bell");
            } else spawn();
          }
          return;
        }
        if (buffered>0) {buffered-=dt;jump();}
        let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        if (ax) pulseOnly = false;
        if (botOn || pursuit) {
          ax = 0;
          const t = pursuit ?? en.find((e) => e.w === rd.target);
          if (t && !t.gone && t.delay <= 0) {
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
                e !== t &&
                Math.abs(e.x - P.x) < 80 &&
                Math.sign(P.x - e.x) === Math.sign(e.vx),
            )
          )
            jump();
        }
        if (ax) P.face = ax;
        v += (ax * 260 - v) * Math.min(1, dt * (rank >= 2 ? 11 : 42));
        P.x = clamp(P.x + v * dt, 30, 690);
        heat -= dt;
        kick += roll * dt;
        {
          if (!pulseOnly) {
            if (nextFire > 1.5 && nextFire - dt <= 1.5) ctx.sfx("sizzle", { vol: 0.48, pan: 0.7 });
            nextFire -= dt*ctx.calm;
          }
          if (nextFire <= 0) {
            ctx.sfx("fire", { vol: 0.5 });
            nextFire = level>=8 ? 6.4 : rank ? 11 : 17;
            flame = 720;
          }
          flame -= dt * 198 * ctx.calm;
          if ((botOn || pursuit) && flame > P.x && flame - P.x < Math.max(56, (198 + v) * 0.31)) jump();
          // A jump vents a nearby fireball into the ceiling. A grounded hit still burns.
          if (flame > 0 && P.y < GROUND - 18 && Math.abs(flame - P.x) < 123) {
            ctx.fx.burst(flame, GROUND - 37, "#ffe486", 26);
            flame = -200;
            ctx.sfx("whoosh");
          }
          if (!pulseOnly && Math.abs(flame - P.x) < 33 && P.inv <= 0 && P.y > GROUND - 40) {
            ctx.hurt(P.x, GROUND - 25);
            P.inv = 2;
          }
        }
        const prevY = P.y;
        if (P.vy !== 0 || P.y < GROUND) {
          P.vy += 1900 * dt;
          P.y += P.vy * dt;
          // head bump under a floor slab
          const head = P.y - 62;
          const lane=P.x<pads[1]-110?0:P.x>pads[1]+110?2:1;
          const ledge=pump(lane);
          if (P.vy < 0 && P.x > SX0 - 10 && P.x < SX1 + 10 && head < ledge + 28 && prevY - 62 >= ledge + 28 - 1) {
            cue("metal", P.x);
            P.vy = 120;
            P.y = ledge + 28 + 62;
            for (const e of en)
              if (
                !e.gone &&
                e.delay <= 0 &&
                (e.tier === 1 || (heat > 0 && e.tier === 2)) &&
                e.stun <= 0 &&
                (!split || e.lane===lane) && Math.abs(e.x - P.x) < 80
              ) {
                if (e.armor > 0 && heat <= 0) {
                  e.armor--;
                  e.vx *= -1;
                  ctx.sfx("tick");
                  continue;
                }
                if (e.species === 2 && e.flip===0 && Math.sin(ctx.t * 6) > 0.6) {
                  e.flip=1;
                  cue("block",e.x);
                  continue;
                }
                e.stun = 5.2 - rank * 0.4 + (e.w.id===rd.target.id?1.45:0);
                e.vy = 0;
                e.tier = 1;
                e.flip = 1;
                cue("boing", e.x);
              }
          }
          if (P.y >= GROUND) {
            cue("landstone", P.x);
            P.y = GROUND;
            P.vy = 0;
          }
        } else if (Math.abs(v) > 45) cue("stepmetal", P.x, 0.3);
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
            if (Math.ceil(e.stun) !== Math.ceil(e.stun - dt) && e.stun < 3.1) cue("clock", e.x, 0.32);
            e.stun -= dt;
            // a bumped turtle drops through the floor hatch to the ground, then lies still
            if (e.tier === 1) {
              e.vy += 1800 * dt;
              e.y += e.vy * dt;
              if (e.y >= GROUND - 40) {
                e.y = GROUND - 40;
                cue("splash", e.x);
                e.tier = 0;
                e.vy = 0;
              }
            } else {
              e.y = GROUND - 40;
            }
            if (e.stun <= 0) {
              e.flip = 0;
              // It wakes up angry on the ground: touching it costs a heart, jumping on it flips it again.
              e.vx = (Math.random() < 0.5 ? -1 : 1) * (95 + rank * 14);
              e.angry = 6;
            }
            continue;
          }
          if (e.tier === 0 && e.angry) {
            e.angry = Math.max(0, e.angry - dt);
            if (!e.angry) {
              e.tier = 1;
              e.y = pump(e.lane) - 40;
            }
          }
          const pulse=level===6 || level>=8 ? 1+0.36*Math.sin(ctx.t*4+e.lane) : 1;
          e.x += e.vx * dt * ctx.calm * pulse;
          // Each pipe has its own patrol. Jumping through a seam never flips two labels.
          const center = pads[e.lane],
            radius = level===1?34:42 + ((level*7+phase)%8);
          if (Math.abs(e.x - center) > radius) {
            e.x = clamp(e.x, center - radius, center + radius);
            e.vx = Math.abs(e.vx) * Math.sign(center - e.x);
          }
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
          if (!pulseOnly && e.tier === 0 && Math.abs(e.x - P.x) < 46 && P.y > e.y - 30) {
            // stomp: the pilgrim comes down on top
            if (P.vy > 0 && P.y - 62 < e.y - 10) {
              e.stun = 5.2 - rank * 0.4 + (e.w.id===rd.target.id?1.45:0);
              e.flip = 1;
              P.vy = -420;
              cue("boing", e.x);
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
            if (companion) partner += clamp(P.x - partner, -dt * 185, dt * 185);
          }
        // kick a stunned one that is on the floor
        for (const e of en) {
          if (
            pulseOnly ||
            (pursuit && pursuit !== e) ||
            e.gone ||
            e.delay > 0 ||
            e.stun <= 0 ||
            e.tier !== 0 ||
            (!(companion && pursuit===e && Math.abs(partner - e.x) < 36) &&
              (Math.abs(e.x - P.x) > 52 || Math.abs(e.y - (P.y - 40)) > 50))
          )
            continue;
          kick = e.x;
          roll = P.face * 615;
          e.gone = 0.001;
          const ok = e.w.id === rd.target.id;
          ctx.answer(ok,e.x,e.y,rd.target);
          pursuit=undefined;
          punch=0.055;
          buffered=0;
          combo=ok?combo+1:0;
          if (!ok) {
            P.inv = 2.5;
            flame = 720;
            wait = 0.8;
          }
          if (ok) {
            repeated=lastPipe===e.lane ? repeated+1 : 1;
            lastPipe=e.lane;
            if(combo>=3 && repairs<2 && ctx.lives<((ctx as GameCtx & {maxLives?:number}).maxLives ?? 3)){
              repairs++;combo=0;ctx.lives++;
              ctx.sfx("power");
              ctx.fx.burst(P.x,GROUND-72,"#fa959c",15);
            }
            if(ctx.progress>=ctx.goal) {
              crown=1;
              ctx.sfx("boombig");
              ctx.fx.burst(180,318,"#84fff5",46);
            }
            flame = -200;
            ctx.sfx("wave", { vol: 0.52 });
            jet = 1;
            jetX = P.x;
            jetEnd = 720 - P.x;
            jetTarget = pads[(phase+room)%3];
            if(level===7 || level>=9) jetTarget=360;
            catchCoin = false;
            drain++;
            score += 1000;
            for (const o of en)
              if (o !== e) {
                o.tier = 0;
                o.stun = 0;
                o.y = GROUND - 40;
              }
            ctx.fx.burst(e.x, e.y, "#8efeff", 38);
            P.inv = 4.8;
            if (phase % 3 === 0) heat = 15;
            wait = 1.55;
          }
          break;
        }
      },
      draw(g) {
        scene(g,land,room);
        if(crown) {
          for(let i=0;i<7;i++) art(g,"e-bubble",90+90*i,740-(1-jet)*545+23*Math.sin(ctx.t*4+i),95);
        }
        const water = (1 - drain / ctx.goal) * 150;
        g.fillStyle = "#009ed43b";
        g.fillRect(0, GROUND - water, 720, water);
        for (let x = first(24); x < stage.r + 12; x += 24)
          oval(g, x, GROUND - water + 4 * Math.sin(x * 0.05 + ctx.t * 4), 14, 4, "#75f4ff86");
        if (!jet) {
          art(g,sentinel,183,315,118,{rot:0.13*Math.sin(ctx.t*3)});
          art(g,"r-valve",352,313,96,{rot:phase*0.72+0.12*Math.sin(ctx.t*4)});
          txt(g,String(charges),419,332,{size:34,color:"#fff",stroke:"#19234a",sw:5});
          runner(g, 536, 372, 0, "#62fce4", { friend: true });
          txt(g, companion ? "✓" : "+", 600, 327, { size: 37, color: "#fff" });
        }
        if (bonusTime > 0) {
          txt(g, "◷ " + Math.ceil(bonusTime), 360, 475, {
            size: 36,
            color: "#ffdb64",
            stroke: "#0b1425",
            sw: 6,
          });
          for (let j = 0; j < 8; j++) if (!(coins & (1 << j)) && !art(g, "coin", 65 + j * 84, GROUND - 50, 46)) oval(g, 65 + j * 84, GROUND - 50, 17, 24, "#ffce32");
          runner(g, P.x, GROUND, v ? ctx.t : 0, "#18bbb6", { at: P.x, face: P.face });
          return;
        }

        if (companion) runner(g, partner, GROUND, ctx.t, "#61ffcc", { friend: true, at: partner });

        if (nextFire < 1.5) art(g, "campfire", 662, GROUND, 55 + 10 * Math.sin(ctx.t * 10), { at: 1 });
        if (flame > 0 && !art(g, "campfire", flame, GROUND + 4, 74, { at: 1 })) oval(g, flame, GROUND - 28, 29, 18, "#ff6024");

        for (const [y, x0, x1] of [
          [T2, 150, 570],
          [T1, SX0, SX1],
        ]) {
          const parts = Math.max(1, Math.round((x1 - x0) / 150)), w = (x1 - x0) / parts;
          if (split && y===T1) {
            for(let i=0;i<3;i++){fill(g,deck,pads[i]-99,pump(i)-2,198,40);curb(g,pads[i]-99,pump(i),198,2);}
            continue;
          }
          let full=true;
          for(let i=0;i<parts;i++) if(!fill(g,deck,x0+i*w-1,y-2,w+2,38)) full=false;
          curb(g,x0,y,x1-x0,2);
          if(full) continue;
          g.fillStyle = tints[room];
          g.fillRect(x0, y, x1 - x0, 28);
          g.fillStyle = "#86a1ee";
          g.fillRect(x0, y, x1 - x0, 7);
          g.fillStyle = "rgba(0,0,40,.25)";
          for (let x = x0; x < x1; x += 58) g.fillRect(x, y + 10, 4, 18);
        }
        if (floor(g, rock, stage.l - 20, GROUND, stage.r - stage.l + 40, 260, { size: 300 })) { g.fillStyle = "#7fae5c"; g.fillRect(stage.l - 20, GROUND, stage.r - stage.l + 40, 9); }
        else {
        g.fillStyle = "#3d4f8e";
        g.fillRect(0, GROUND, 720, 70);
        g.fillStyle = "#4fb866";
        g.fillRect(0, GROUND, 720, 8);
        }
        for (const x of [90, 570]) {
          if (art(g, "pipeup", x < 300 ? 48 : 672, T2 - 98, 104, { rot: x < 300 ? Math.PI / 2 : -Math.PI / 2 })) {
            token(g,37,x<300?44:676,T2-98,63,ctx.t*.84); continue;
          }
          g.fillStyle = "#3fa05a";
          g.fillRect(x, T2 - 120, 60, 40);
          g.fillStyle = "#5fd07a";
          g.fillRect(x - 6, T2 - 90, 72, 14);
        }
        for (const e of en) {
          if (e.delay > 0 || e.gone > 0.6) continue;
          g.save();
          g.globalAlpha = e.gone > 0 ? 1 - e.gone / 0.6 : 1;
          g.translate(e.x, e.y);
          if (e.stun > 0) {
            g.rotate(Math.PI + Math.sin(ctx.t * 22) * 0.15);
            g.translate(0, -8);
          }
          g.scale(e.vx < 0 ? -1 : 1, 1);
          if (art(g, "w-tortuga", 0, 24, 62, { at: 1 })) {
            if(e.species===2 && !e.stun) art(g,"e-bubble",0,-3,78);
            if (e.armor || e.angry) ring(g, 0, -2, 38, "#ff6a3c");
            if (e.stun > 0) ring(g, 0, 0, 44, "#ffce51", Math.min(1, e.stun / 5));
          } else {
          oval(g, 28, 3, 14, 14, "#acd372");
          oval(g, 33, 0, 4, 5, "#152d39");
          for (let j = -1; j <= 1; j += 2) oval(g, j * 18, 18 + Math.sin(ctx.t * 11) * j * 4, 10, 7, "#a4c56a");
          oval(g, 0, -2, 32, 22, "#173844");
          oval(g, 0, -6, 29, 19, e.armor || e.angry ? "#ce5327" : e.species === 2 ? "#9f6cce" : "#1e987b");
          line(g, -23, -4, 22, -4, "#a3daa5", 3);
          line(g, -9, -19, 5, 9, "#a3daa5", 3);
          if (e.stun > 0) ring(g, 0, 0, 40, "#ffce51", Math.min(1, e.stun / 5));
          }
          g.restore();
          if (wait > 0) continue;
          ctx.item(g, e.w, rd.mode, e.x, e.y - 98, 92, {
            box: 94, alpha: e.gone > 0 ? 0.5 : 1, hl: +(ctx.hintOn && e.w.id === rd.target.id),
          });
          if (e.stun > 0)
            txt(g, String(Math.ceil(e.stun)), e.x, e.y, { size: 22, color: "#fff", stroke: "#173844", sw: 5 });
          if (ctx.hintOn && e.w === rd.target) ring(g, e.x, e.y, 46, "#9cffe1", 0.55);
        }
        if (jet) {
          for (let i = -3; i <= 3; i++) {
            const dx = i * 7;
            line(
              g,
              P.x + dx,
              P.y,
              P.x + dx * 2 + Math.sin(ctx.t * 9 + i) * 19,
              GROUND,
              i % 2 ? "#82fff9" : "#10b5fa",
              8,
            );
          }
          line(g, kick, kickY(), kick, GROUND - 32, "#b8fffa", 6);
          ring(g, kick, kickY(), 34, "#c8ffec");
          if (!token(g,10,kick,kickY(),62,ctx.t*9) && !art(g, "shell", kick, kickY(), 60, { rot: ctx.t * 9 })) oval(g, kick, kickY(), 29, 21, "#25df96");
          if(crown) art(g,sentinel,183+180*(1-jet),318-280*(1-jet),120,{rot:5*(1-jet)});
          if (!catchCoin) {
            ring(g, jetTarget, 440, 39 + 4 * Math.sin(ctx.t * 9), "#ffde57");
            txt(g, "✦", jetTarget, 440, { size: 49, color: "#fff681", stroke: "#b35c04", sw: 4 });
          }
        }
        if (P.inv > 0) ring(g, P.x, P.y - 42, 51, "#6bffde");
        runner(g, P.x, P.y, !read && !wait && Math.abs(v) > 12 ? ctx.t : 0, "#18bbb6", { size: stage.wide ? 1 : 1.21, at: P.x, vy: P.vy, face: P.face });
      },
      down(p) {
        if (jet) {
          steering = clamp(p.x, 60, 660);
          ctx.sfx("tick");
          return;
        }
        if (bonusTime) {
          steering = p.x;
          return;
        }
        if(wait>0)return;
        // The sign and its carrier are one target, even during a fall.
        const turtle=en.find(e=>!e.gone && Math.abs(p.x-e.x)<60 && p.y>=e.y-151 && p.y<=e.y+44);
        if(turtle){track(turtle.w);return;}
        if (p.y > 270 && p.y < 388 && p.x > 455) {
          companion = !companion;
          ctx.sfx("flip");
          return;
        }
        if (p.y > 270 && p.y < 389 && Math.abs(p.x - 360) < 96) shock();
        else {
          read = reading(ctx, 0);
          pulseOnly = false;
          jump();
        }
      },
      dir(d) {
        if (read) return;
        if (d === "up") {
          buffered=0.14;
          pulseOnly = false;
          jump();
        }
        if (d === "down") shock();
      },
      act() {
        if (!read) {
          buffered=0.14;
          pulseOnly = false;
          jump();
        }
      },
      dbg: () => ({
        read,
        wait,
        flame,
        vy: P.vy,
        v,
        bonusTime,
        coins,
        foes: en,
        charges,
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
  goal: 8,
  theme: "desert",
  dpad: true,
  make(ctx: GameCtx) {
    ctx.manualEnd = true;
    const level = ctx.level;
    const [land, terrain, air, ground, battery, step] = ([
      ["camp","meadow","hoverer","robot2","robotguard","stepgrass"],
      ["desert","earth","beeplane","truck","cannon","stepdirt"],
      ["peaks","snow","jetwhite","robot1","robotguard","stepsnow"],
      ["mine","wood","hoverer","truck","cannon","stepwood"],
      ["lagoon","wood","biplane","robot1","warship","stepwood"],
      ["jungle","meadow","beeplane","robotguard","tank","stepgrass"],
      ["volcano","brick","jetred","tank","cannon","stepstone"],
      ["lab","metal","jetblue","robot1","robotguard","stepmetal"],
      ["planet","dungeon","alien1a","alien3a","mothship1","stepstone"],
      ["station","metal","shipviolet","alien2a","bossalien","stepmetal"],
    ] as const)[level-1];
    const front = Math.min(4, Math.floor((ctx.level - 1) / 2));
    let cover = 0,
      tracer = 0,
      impactX = 0,
      sweep = 0;
    const cellX = 152,
      cellY = 595;
    let sentry = 696,
      drone = front % 3,
      windup = 0,
      bolt = -20,
      boltY = 800,
      runaway = 0,
      precision = 0;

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
      checkpoint = 0,
      burst = 0;
    let crate = 990,
      crateType = 1,
      boss = 0,
      warning = 0,
      laser = 0,
      aimY = 0,
      fin = 0,
      breach = false,
      recoil = 0, stop = 0, wave = 0, footsteps = 0, jumpBuffer = 0,
      volley = 0, volleyY = 0, lastSlot = -1, repeats = 0, shift = 0,
      repairs = 0, chain = 0, heart = 0, queued = false,
      pulsePending = false;
    let read = 0,
      focus = 0;
    let aiming = false, missed = false;
    const fullLives = ctx.lives;
    const modules = [2 + Math.floor(level/3), 2 + Math.floor(level/2), 4 + Math.floor(level/2)];
    const outpost = () => boss || breach;

    const GROUND = 930;
    // Reserve the thumb strip without changing jump physics or projectile ranges.
    const camera = 136;
    const rank = tier(ctx);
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
    const soundAt = new Map<string, number>();
    function cue(key: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.45, gap = 145) {
      const now = performance.now();
      if (now - (soundAt.get(key) ?? -Infinity) < gap) return;
      soundAt.set(key, now);
      ctx.sfx(key, { pan: clamp((x - 360) / 510, -1, 1), vol });
    }
    const spawn = () => {
      if (ctx.over || ctx.progress >= ctx.goal || boss) return;
      bullets.length = 0;
      missed = false;
      rd = ctx.round(level === 1 ? 3 : 4);
      // Change the physical patrol order, leaving the engine round intact.
      shift = !rd.sides && repeats >= 2 && rd.options.indexOf(rd.target) === lastSlot
        ? 1 + Math.floor(Math.random() * (rd.options.length - 1)) : 0;
      queued = false;
      read = 3.2;
      focus = 0;
      aiming = false;
      rb = rd.options.map((_, i) => {
        const right = i >= 2, fly = i % 2 === 1;
        const stagger = level === 1 ? -5 : [0, 0, -40, 38, -32, 0, 42, -40, 34, -41, 45][level];
        const y = fly ? 622 : 830;
        return {
          w:rd.options[(i + rd.options.length - shift) % rd.options.length],
          x: level === 1 && fly ? 492 : (right ? 595 : 365) + (fly ? stagger : -stagger),
          y: y - (level >= 4 && right ? 24 : 0),
          vx:(level > 2 && fly ? 1 : -1) * (70 + rank * 9),
          fly, dead:0, delay:0,
        };
      });
      if (rd.sides) { // "derecha" on the right, "arriba" up in the air
        const at = placed(rb.map((_, i) => i), (i) => rb[i].x, (i) => rb[i].y, rd.options.map((w) => w.es));
        rd.options.slice().forEach((w, i) => { rb[at[i]].w = rd.options[at[i]] = w; });
      }
    };
    spawn();
    const jump = () => {
      if (P.y >= GROUND - 0.5 && P.vy === 0) {
        jumpBuffer = 0;
        P.vy = -700;
        ctx.sfx("jump");
      }
    };
    onSurge(ctx, () => {
      P.inv = 6;
      cool = 0;
    });
    const shoot = (to: { x: number; y: number }) => {
      if (ctx.over || read || bullets.some((b) => b.lock)) return;
      if (cool > 0) { aim = to; queued = true; return; }
      queued = false;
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
      if (ammo > 0 && --ammo === 0) gun = 0;
      cool = vehicle > 0 ? 0.09 : gun === 1 ? 0.08 : 0.18;
      aim = to;
      cue(vehicle ? "fire" : gun === 1 ? "zapbig" : "pop", P.x, 0.41);
    };
    function damage() {
      if (elapsed < 5 || breach || (!boss && rb.some(e=>!e.dead))) return;
      if (P.inv > 0 || bullets.some((b) => b.lock)) return;
      P.inv = 1.75;
      if (vehicle > 0) {
        vehicle--;
        effect(ctx, "guard", P.x, P.y - camera - 50);
        cue("metal", P.x);

        ctx.fx.burst(P.x, P.y - camera - 50, "#ff7525", 40);
        return;
      }
      if (shield > 0) {
        shield--;
        effect(ctx, "guard", P.x, P.y - camera - 50);
        cue("guard", P.x);
        ctx.fx.burst(P.x, 690, "#7afcff", 24);
        return;
      }
      ctx.hurt(P.x, P.y - camera - 50);
      ammo = gun = food = 0;
      P.x = 108;
      distance = checkpoint;
    }
    function reward() {
      food++;
      ctx.extraCoins += food;
      grenades++;
      cue("coins", crate);
      ctx.fx.burst(crate, 790, "#ffa24f", 48);
      crate = 1080;
      crateType += 2;
    }
    function pulse() {
      if (burst > 0 && grenades && !fin) {
        pulsePending = true;
        return;
      }
      if (!grenades || fin) {
        cue("tick", P.x);
        return;
      }
      grenades--;
      used++;
      burst = 0.6;
      cue("boombig", 480, 0.85);
      ctx.fx.burst(480, 697, "#ff9138", 68);
      if (boss && modules[0] + modules[1] > 0) {
        const k = modules[0] > 0 ? 0 : 1;
        modules[k] = Math.max(0, modules[k] - 2);
      } else {
        bolt = -100;
        sentry = -60;
        if (crate < 710) reward();
      }
      P.inv = 1.4;
    }
    const fireLock = (word: Word) => {
      const e = rb.find((o) => o.w === word);
      if (!e || e.dead || e.delay > 0) return;
      read = reading(ctx, 0);
      if (!bullets.some((b) => b.lock)) {
        focus = rb.indexOf(e);
        shoot({ x: e.x, y: e.y - 40 });
      }
    };
    navigate(ctx, fireLock, fireLock);
    return {
      update(dt) {
        if (stop > 0) { stop -= dt / ctx.speed; return; }
        recoil = Math.max(0,recoil-dt);
        heart = Math.max(0,heart-dt);
        wave = Math.max(0,wave-dt);
        if (fin > 0) {
          P.inv = Math.max(0,P.inv-dt);
          if ((fin -= dt) <= 0) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (read) {
          // Stationary guard while the patrol is being identified.
          read = reading(ctx, read - dt);
          return;
        }
        elapsed += dt;
        cover -= dt;
        tracer -= dt;
        if (!outpost() && cover > 0 && sentry > 225 && sentry < 640 && windup > 0 && windup < 0.85) {
          impactX = sentry;
          tracer = 0.3;
          cue("boom", sentry);
          ctx.fx.burst(sentry, 741, "#68fff1", 35);
          sentry = -70;
          windup = 0;
        }
        burst -= dt;
        if (pulsePending && burst <= 0) {
          pulsePending = false;
          pulse();
        }
        if (!outpost()) {
          if (P.y === GROUND && !vehicle && (footsteps -= dt) <= 0) {
            cue(distance >= 1800 && distance < 2700 ? "stepwood" : step, P.x,0.31);
            footsteps = 0.31;
          }
          distance += dt * (ctx.held("right") ? 175 : 134);
          if (distance >= checkpoint + 900 && checkpoint < 2700) {
            checkpoint += 900;
            cue(checkpoint === 1800 ? "engine" : "bell", P.x);
            if (checkpoint === 1800) vehicle = 3;
          }
          scroll = distance;
          sentry -= dt * (drone === 2 && sentry < 405 ? 360 : 142);
          if (sentry < -50) {
            sentry = 1050;
            drone = (drone + 1) % 3;
            windup = 0;
          }
          if (level > 1 && sentry < 615 && windup === 0 && drone !== 2) {
            windup = front === 4 ? 0.92 : 1.4;
            cue("ratchet", sentry);
          }
          if (windup > 0 && (windup -= dt) <= 0) {
            windup = -1;
            cue("swoop", sentry);
            bolt = sentry;
            boltY = drone === 0 ? 901 : 800;
          }
          bolt -= dt * 308;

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
            ctx.fx.burst(P.x + 23, P.y - camera - 34, "#fff3a1", 30);
            damage();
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
            crateType += 2;
          }
          if (Math.abs(P.x - crate) < 60 && P.y > 870 && !rb.some((e) => !e.dead)) reward();
          if (ctx.progress === ctx.goal - 1 && distance >= 3100 && wait <= dt) {
            // Dismount before the siege. Carry the remaining hull as armor.
            boss = 1;
            P.x = 270;
            P.vy = 0;
            P.y = GROUND;
            shield += vehicle;
            vehicle = 0;
            pulsePending = false;
            queued = false;
            volley = 1.25;
            cover = 0;
            sentry = bolt = -100;

            rb = [];
            wait = 0;
            bullets.length = 0;
            warning = 2;
            laser = 0;
            cue("gate", 560, 0.7);
          }
        }
        cool -= dt;
        if (queued && cool <= 0) shoot(aim);
        if (jumpBuffer > 0) {
          jumpBuffer -= dt;
          if (!P.vy) jump();
        }
        P.inv = Math.max(0, P.inv - dt);
        for (const e of rb) if (e.dead > 0) e.dead += dt;
        if (ctx.over) return;
        if (ctx.cruising && wait > 0) wait = Math.max(wait, dt + .001);
        if (wait > 0 && (wait -= dt) <= 0 && (breach || ctx.progress < ctx.goal-1)) spawn();
        const ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        if (
          botOn &&
          P.vy === 0 &&
          rb.some((e) => !e.fly && e.dead <= 0 && e.delay <= 0 && e.x > P.x && e.x - P.x < 150)
        )
          jump(); // bot: hop over the wrong robots
        P.x = clamp(P.x + ax * 250 * dt, boss ? 240 : 90, rb.some(e=>!e.dead) ? 210 : 380);
        if (P.vy !== 0 || P.y < GROUND) {
          P.vy += 1800 * dt;
          P.y += P.vy * dt;
          if (P.y >= GROUND) {
            cue(distance >= 1800 && distance < 2700 ? "landwood" : "land", P.x);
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
              speed = Math.min(1 / Math.max(dt, 0.0001), 1400 / Math.max(1, Math.hypot(dx, dy)));
            b.vx = dx * speed;
            b.vy = dy * speed;
          }
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;
        }
        for (let i = bullets.length - 1; i >= 0; i--)
          if (bullets[i].life <= 0 || bullets[i].x > stage.r + 40 || bullets[i].y < 150 || bullets[i].y > 1000)
            bullets.splice(i, 1);
        if (boss) {
          // The rear guard fires only on exposed metal, never at a word.
          if ((volley -= dt) <= 0 && rescues) {
            volley = 1.6;
            const k = modules[0] ? 0 : modules[1] ? 1 : 2;
            if (k !== 2 || modules[2] > 1) {
              volleyY = k === 0 ? 520 : k === 1 ? 818 : 662;
              modules[k]--;
              tracer = 0.26;
              cue("zapbig",100);
              ctx.fx.burst(557,volleyY-camera,"#68fff1",20);
            }
          }
          warning -= dt;
          laser -= dt;
          if (warning <= 0) {
            warning = front >= 2 && ++sweep % 2 === 0 ? 1.92 : 2.65;
            laser = level === 1 ? 0 : 0.23;
            aimY = GROUND - 39;
            if (level > 1) cue("field", 550, 0.61);
          }
          if (level > 1 && botOn && warning < 0.42 && P.y === GROUND) jump();
          if (laser > 0 && P.y > GROUND - 51) damage();
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.x < 514) continue;
            for (let k = 0; k < 3; k++)
              if (modules[k] && Math.abs(b.y - (k === 0 ? 520 : k === 1 ? 818 : 662)) < 74) {
                if (k < 2 || (!modules[0] && !modules[1] && (level === 1 || warning > 1))) {
                  modules[k]--;
                  recoil = 0.16;
                  cue(modules[k] ? "anvil" : "boombig", 557, modules[k] ? 0.46 : 0.85);
                  ctx.fx.burst(557, b.y - camera, "#ff953c", modules[k] ? 20 : 65);
                } else cue("metalsmall", 557);
                bullets.splice(i, 1);
                break;
              }
          }
          if (!modules[2]) {
            boss = 0;
            breach = true;
            pulsePending = false;
            jumpBuffer = 0;
            queued = false;
            cover = tracer = 0;
            stop = 0.06;
            laser = warning = 0;
            P.x = 160;
            P.vy = 0;
            P.y = GROUND;
            cue("lock",550);
            if (ctx.cruising) wait = .01; else spawn(); // the gate waits for the end of the free play
          }
          return;
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          if (!b.lock && Math.abs(b.x - sentry) < 38 && Math.abs(b.y - 887) < 54) {
            bullets.splice(i, 1);
            cue("boom", sentry);
            ctx.fx.burst(sentry, 875 - camera, "#ff9547", 46);
            sentry = -60;
          }
        }
        for (const e of rb) {
          if (e.dead > 0) continue;
          if (e.delay > 0) {
            e.delay -= dt;
            continue;
          }
          // Patrol separately so neither row can cross the captive or obscure its neighbour.
          e.x += e.vx * dt;
          const right = rb.indexOf(e) >= 2;
          const lone = level === 1 && e.fly;
          const leftEdge = lone ? 410 : right ? 518 : 295;
          const rightEdge = lone ? 550 : right ? 660 : 417;
          if (e.x < leftEdge || e.x > rightEdge) {
            e.x = clamp(e.x,leftEdge,rightEdge);
            e.vx = -e.vx;
          }
          if (e.fly) e.y = 622 - (level >= 4 && right ? 24 : 0) + Math.sin(elapsed * 2.8 + e.x * 0.01) * (10 + rank * 5);
          // shot?
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.lock !== e) continue;
            if (Math.abs(b.x - e.x) < (gun === 3 ? 66 : 48) && Math.abs(b.y - (e.y - 40)) < (gun === 2 ? 78 : 56)) {
              bullets.splice(i, 1);
              precision += Number(e.x > 490);

              e.dead = 0.001;
              const ok = e.w.id === rd.target.id;
              ctx.answer(ok, e.x, e.y - camera - 40, rd.target);
              ctx.fx.burst(e.x, e.y - camera - 40, ok ? "#68ffef" : "#ff8d40", 44);
              queued = false;
              if (!ok) {
                chain = 0;
                cover = 0;
                sentry = 690;
                drone = 2;
                windup = 0;
                missed = true;
                wait = 1.25;
                for (const o of rb) o.dead = 0.001;
              }
              if (!ok) {
                P.inv = 2.5;
                bullets.length = 0;
              }
              if (ok) {
                bullets.length = 0;
                P.inv = 1.5;
                cover = 3.6;
                rescues++;
                const slot = rb.indexOf(e);
                repeats = lastSlot === slot ? repeats+1 : 1;
                lastSlot = slot;
                if (++chain === 3 && repairs < 2 && ctx.lives < fullLives) {
                  repairs++;
                  ctx.lives++;
                  heart = 1.2;
                }
                if (breach && ctx.progress >= ctx.goal) {
                  stop = 0.06;
                  fin = 2.3;
                  P.x = 270;
                  P.y = GROUND;
                  P.vy = 0;
                  cover = 0;
                  burst = 0;
                  rb.length = 0;
                  wave = 1;
                  ctx.extraCoins += rescues * 2;
                  ctx.fx.confetti(720);
                  ctx.fx.burst(530,545,"#ffb52e",65);
                  cue("confetti",360);
                }
                gun = 1 + (rescues % 3);
                ammo = 14;
                ctx.fx.burst(cellX, cellY - camera, "#66ffe2", 38);
                if (!breach && front >= 1) {
                  sentry = 713;
                  drone = (rescues + front) % 3;
                  windup = 0;
                }
                if (ctx.progress % 3 === 0 && shield < 2) {
                  shield++;

                  ctx.fx.burst(P.x, P.y - camera - 55, "#68ffef", 32);
                }
                rb.forEach((o) => {
                  if (!o.dead) o.dead = 0.001;
                });
                wait = 2.4;
              }
              break;
            }
          }
          if (e.dead > 0) continue;
          // reached the pilgrim

          if (Math.abs(e.x - P.x) < 46 && Math.abs(P.y - e.y) < 85) {
            damage();
            e.vx = Math.abs(e.vx);
          }
        }
      },
      draw(g) {
        const zone = outpost() ? 3 : (Math.floor(distance / 900) + front) % 4;
        const painted = scene(g, outpost() ? (level >= 9 ? "space" : level >= 5 ? "volcano" : "castle") : land, 0, { scroll: -scroll * 0.4 });
        if (!painted) backdrop(
          g,
          ctx.W,
          ctx.H,
          zone === 0 ? "meadow" : zone === 1 ? "sunset" : zone === 2 ? "water" : "castle",
          ctx.t,
        );
        for (let i = 0; !painted && i < 8; i++) {
          const x = i * 147 - ((scroll * 0.48) % 147) - 110,
            h = 180 + 80 * Math.sin(i * 2);
          slab(g, x, GROUND - h, 130, h, "#15283f77", 13);
          if (!zone) oval(g, x + 55, GROUND - h, 90, 60, "#317058");
          else for (let j = 0; j < 4; j++) slab(g, x + 17 + j * 26, GROUND - h + 22, 13, 27, "#ffc35b", 5);
        }
        if (front === 4 && !painted) {
          g.fillStyle = "#49123366";
          g.fillRect(0, 150, 720, 650);
        }
        slab(g, 65, 235, 590, 12, "#152a41", 6);
        slab(g, 65, 235, 590 * Math.min(1, distance / 3100), 12, "#69ffee", 6);
        for (let i = 0; i < 4; i++) oval(g, 65 + i * 195, 241, 10, 10, distance >= i * 900 ? "#ffde64" : "#34506c");
        g.save();
        g.translate(0, -camera);
        if (!boss && rb.some((e) => !e.dead)) {
          caged(g, cellX - 74, cellY - 76, 148, 152, () => runner(g, cellX, cellY + 60, 0, "#7dffca", { friend: true }));
        }
        if (!outpost() && crate < 735 && !rb.some((e) => !e.dead)) {
          if (!art(g, "crate", crate, 930, 76, { at: 1 })) slab(g, crate - 31, 863, 62, 64, "#955036", 8);
        }
        if (boss) {
          for (let i=0; i<Math.min(3,rescues);i++) {
            const x = 48 + i*54;
            runner(g,x,GROUND-8,0,"#7dffcb",{friend:true,size:0.78});
            if (tracer > 0) line(g,x,GROUND-52,550,volleyY,"#65f9ff",4);
          }
          if (!fill(g, "keep", 471, 330, 242, 612)) slab(g, 533, 373, 199, 566, "#21304b", 28);
          for (let k = 0; k < 3; k++)
            if (modules[k]) {
              const y = k === 0 ? 520 : k === 1 ? 818 : 662;
              if (art(g, k === 2 ? battery : "robotguard", 573 + 30*recoil, y, 134)) { if (k === 2 && (modules[0] || modules[1] || (level > 1 && warning <= 1))) ring(g, 573, y, 74, "#5c6b8a"); else ring(g, 573, y, 74, "#ff8a4a"); slab(g, 550, y + 40, 46, 38, "#101a34", 10); txt(g, String(modules[k]), 573, y + 59, { size: 30, color: "#fff" }); continue; }
              oval(g, 573, y, 83, 73, "#384e6a");
              oval(g, 573, y, 59, 54, k === 2 && (modules[0] || modules[1] || (level > 1 && warning <= 1)) ? "#101a34" : "#ff6337");
              oval(g, 561, y - 18, 28, 18, "#ffffff76");
              txt(g, String(modules[k]), 573, y, { size: 35, color: "#fff" });
            }
          if (level > 1 && warning < 1.15) {
            line(g, 0, GROUND-39, 548, GROUND-39, "#ff58348c", 6);
            art(g,"r-jumpramp",P.x+98,GROUND-70-36*(1-warning),98);
          }
          if (laser > 0) line(g, 0, aimY, 548, aimY, "#ff5834", 29);
        }
        if (fin) {
          for (let i=0; i<3; i++) {
            const x=64+i*54;
            runner(g,x,GROUND - 82*Math.abs(Math.sin((2.3-fin)*4+i)),ctx.t,"#7dffcb",{friend:true,size:0.8});
            if (wave>0) line(g,x,GROUND-55,550,640,"#68fff1",4*wave);
          }
          if (wave>0) ring(g,550,640,38+360*(1-wave),"#ffe160");
          art(g,"r-hillflag",536,GROUND,226,{at:1});
        }
        if (heart>0) art(g,"pwheart",P.x,700+65*heart,65);
        slab(g, 39, 296 + camera, 167, 64, "#152642", 18);
        art(g,"bomb",83,328+camera,47);
        txt(g, "×" + grenades, 146, 328 + camera, { size: 32, color: "#8fffea" });
        if (vehicle > 0) {
          if (!art(g, "tank", P.x + 6, P.y + 6, 132, { wide: true, flip: true, at: 1 })) slab(g, P.x - 78, P.y - 60, 169, 53, "#35768d", 15);
        }
        const soil = floor(g, terrain, stage.l - 20, GROUND, stage.r - stage.l + 40, 240 + camera, { size: 330, ox: -scroll * 3 });
        if (soil) { floor(g, terrain, stage.l - 20, GROUND, stage.r - stage.l + 40, 22, { size: 330, ox: -scroll * 3 }); g.fillStyle = "#00000038"; g.fillRect(stage.l - 20, GROUND + 20, stage.r - stage.l + 40, 7); }
        else {
        g.fillStyle = "#cf9144";
        g.fillRect(0, GROUND, 720, 80 + camera);
        g.fillStyle = "#e3b062";
        g.fillRect(0, GROUND, 720, 8);
        }
        g.fillStyle = "rgba(90,50,10,.35)";
        if (!soil) for (let x = first(120) - ((scroll * 3) % 120); x < stage.r; x += 120) g.fillRect(x, GROUND + 30, 60, 6);
        if (!outpost()) {
          if (distance >= 1800 && distance < 2700) {
            if (!floor(g, "river", stage.l - 20, 930, stage.r - stage.l + 40, 230 + camera, { size: 330, ox: -scroll * 3 })) { g.fillStyle = "#126990"; g.fillRect(0, 930, 720, 70 + camera); }
            if (!fill(g, "bridge", P.x - 120, 912, 240, 74)) for (let i = 0; i < 11; i++) slab(g, P.x - 101 + i * 19, 930, 18, 31, "#bf7a3b", 6);
            if (distance > 2140 && distance < 2480)
              art(g,"r-jumpramp",195,GROUND-35,65);
          }
          if (sentry > 0 && sentry < 765) {
            if (!art(g, level >= 7 ? ground : "tank", sentry, 932, 136, { wide: true, at: 1 })) slab(g, sentry - 35, 856, 70, 55, drone === 2 ? "#e35433" : "#8d3945", 15);
            if (windup > 0 || drone === 2) ring(g, sentry, 880, 48 + 8 * Math.sin(ctx.t * 10), "#ff6438");
          }
          if (bolt > 0 && !art(g, "missile", bolt, boltY, 58, { wide: true, flip: true })) oval(g, bolt, boltY, 17, 9, "#ff5927");
        }
        for (const e of rb) {
          if (e.delay > 0 || e.dead > 0.5) continue;
          g.save();
          g.globalAlpha = e.dead > 0 ? 1 - e.dead * 2 : 1;
          const X = e.x,
            Y = e.y - 39;
          const bot = art(g, e.fly ? air : ground, X, e.fly ? Y + 10 + 4 * Math.sin(scroll * 0.15) : e.y + 3, e.fly ? 70 : 76, { at: e.fly ? 0.5 : 1, flip: !e.fly });
          if (bot) {
            // painted
          } else if (e.fly) {
            oval(g, X, Y + 14, 51, 12, "#102640");
            oval(g, X, Y + 25, 32, 5 + 4 * Math.sin(scroll * 0.15), "#6de9ff");
          } else {
            for (let j = -1; j <= 1; j += 2)
              slab(g, X + j * 19 - 10, Y + 10 + j * 4 * Math.sin(scroll * 0.17), 21, 28, "#273354", 7);
          }
          if (!bot) {
          slab(g, X - 34, Y - 30, 68, 55, "#1b3047", 13);
          slab(g, X - 29, Y - 26, 58, 43, e.fly ? "#519ebd" : "#b57645", 10);
          slab(g, X - 30, Y - 16, 50, 17, "#081e38", 7);
          oval(g, X - 16, Y - 8, 8, 6, "#ff754d");
          line(g, X - 17, Y + 9, X + 12, Y + 9, "#d2f2ff", 3);
          }
          g.restore();
        }
        for (const b of bullets) {
          if (b.lock) ring(g, b.lock.x, b.lock.y - 40, 52, "#68ffef");
          oval(g, b.x, b.y, 16, 16, "#ffb30066");
          g.fillStyle = "#fff59d";
          g.beginPath();
          g.arc(b.x, b.y, 9, 0, 6.283);
          g.fill();

        }
        if (cover > 0 && !boss) {
          const t = Math.min(1, (3.6 - cover) * 1.45);
          const x = cellX + (Math.max(33, P.x - 85) - cellX) * t;
          const y = cellY + 58 + (GROUND - cellY - 58) * t * t;
          runner(g, x, y, ctx.t, "#7dffcb", { friend: true });
          if (tracer > 0) line(g, x, y - 51, impactX, 877, "#8cffff", 9);
        }
        if (burst > 0) ring(g, P.x, P.y - 55, 650 * (0.61 - burst), "#fff584");
        runner(g, P.x, P.y - (vehicle ? 80 : 0), ctx.t, "#e69845", { size: stage.wide || vehicle ? 1 : 1.31, at: P.x + (vehicle ? 0 : scroll), vy: P.vy, face: 1 });
        if (P.inv > 0) ring(g, P.x, P.y - 44 - (vehicle ? 80 : 0), 58, "#8ffcff");
        if (boss && shield) for (let i=0;i<shield;i++) art(g,"pwguard",P.x+(i-(shield-1)/2)*27,P.y-148,29);
        // The near robot, jumper and projectiles can all cross the far placard.
        for (const e of rb) {
          if (e.delay > 0 || (e.dead > 0 && !(missed && e.w === rd.target))) continue;
          const y = e.y - 132;
          // The robot projects its own weak point. The reticle follows the robot.
          g.fillStyle = "#60efff65";
          g.beginPath(); g.moveTo(e.x, y + 98);
          g.lineTo(e.x - 32, y + 21); g.lineTo(e.x + 32, y + 21); g.fill();
          ctx.item(g, e.w, rd.mode, e.x, y, 101, { box: 104, hl: +((ctx.hintOn || missed) && e.w.id === rd.target.id) });
          if (aiming && rb[focus] === e) ring(g, e.x, y, 65, "#ffe270");
        }
        g.restore();

      },
      down(p) {
        if (p.x < 209 && p.y > 290 && p.y < 366) {
          read = reading(ctx, 0);
          pulse();
        } else {
          read = reading(ctx, 0);
          shoot({ x: p.x, y: p.y + camera });
        }
      },
      dir(d) {
        if (fin) return;
        if (d === "up") { jumpBuffer = 0.12 * ctx.speed; jump(); }
        else if (d === "down") this.act?.();
        else {
          aiming = true;
          if (rb.length) focus = (focus + (d === "left" ? rb.length - 1 : 1)) % rb.length;
        }
      },
      act() {
        const e = rb[focus];
        aiming = true;
        if (boss) shoot({ x: 531, y: modules[0] ? 520 : modules[1] ? 818 : 662 });
        else if (e && !e.dead && e.delay <= 0) shoot({ x: e.x, y: e.y - 40 });
        else shoot({ x: 720, y: 878 });
      },
      dbg: () => ({
        read,
        focus, shift, breach,
        boss,
        warning,
        wait,
        cool,
        fin,
        bolt,
        boltY,
        sentry,
        vy: P.vy,
        x: P.x,
        crate,
        crateType,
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
          shoot({ x: 531, y });
          return { x: 531, y: y - camera };
        }
        // Aim at the current placard. A lock follows its own robot across both rows.
        const t = rb.find((e) => e.w === rd.target && !e.dead && e.delay <= 0);
        if (t && !read && cool <= 0 && wait <= 0 && !bullets.length) {
          shoot({ x: t.x, y: t.y - 132 });
          return { x: t.x, y: t.y - 132 - camera };
        }
      },
    };
  },
});
