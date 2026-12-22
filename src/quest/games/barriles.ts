import { horizon } from "./horizons";
import { secondsUntil } from "./coach";
import { timedCue } from "./radio";
import { setPiece } from "./scenery";
import { girderRelief, girderRoute } from "./girderRoutes";
import { stageIndex, mission, onSurge, tier } from "./review";
import { actor, runner, oval, line, slab, ring } from "./field";
import { card, clamp, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";

import { T } from "../spoken";
const rollerLead = 1.6;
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
    const course = stageIndex(ctx),
      rank = tier(ctx);
    const yard = girderRoute(course);
    const backdrop = girderRelief(yard);
    ctx.manualEnd = true;
    const verbs = [T.brUp, T.brRemove, T.brCross, T.brSave],
      kit = [T.brRope, T.brLantern, T.brKey, T.brMap],
      spots = [T.brHere, T.brThere, T.brAbove, T.brBelow];
    const calls = [
      T.brThrow,
      T.brFast,
      T.brSlow,
      T.brZig,
      T.brBounce,
      T.brFire,
      T.brHeavy,
      T.brSlip,
      T.brBomb,
      T.brLadder,
    ];
    const colors = [
      "#e48136",
      "#ed4050",
      "#66c1df",
      "#bd71ff",
      "#21cfba",
      "#f9501b",
      "#8c96b0",
      "#263253",
      "#d52b65",
      "#f5b73a",
    ];
    const steel = ["#f88b38", "#43ccb9", "#74bfff", "#ed687a"];
    const topRollers = [8, 4, 1, 9];
    const P = {
      x: 215,
      L: 0,
      h: 0,
      v: 0,
      face: 1,
      inv: 0,
      rung: -1,
      onMovingRung: false,
      mix: 0,
      ride: -1,
    };
    const floors = yard.floors,
      lad = [0, 0, 0, 0],
      base = lad.slice(),
      loose = lad.slice(),
      oil = floors.map(() => -1),
      hole = oil.slice();
    const bolts = Array.from({ length: 8 }, (_, i) => ({
      x: i % 2 ? 535 : 185,
      L: 1 + (i >> 1),
      out: false,
    }));
    const kitBag = new Set<number>();
    let stage = 0,
      elapsed = 0,
      clock = 95 + ctx.goal * 4,
      score = 0,
      earned = 0,
      used = false,
      clean = true,
      badges = 0,
      tool = 0,
      duration = 0,
      chain = 0,
      combo = 0,
      clears = 0,
      lastJump = 0,
      carrying = false,
      stock = true,
      time = 0,
      quiet = 0,
      label = "",
      labelT = 0,
      queue = "",
      warning = 0,
      wait = 0,
      inter = 0,
      finished = false,
      escape = false,
      collapse = 0,
      limit = 4,
      door = 0,
      claimed = false,
      umbrella = false,
      bonus = false,
      bot = false,
      still = 0,
      thrown = 0,
      wind = 0,
      next = 0,
      throwId = 0,
      announced = 0,
      fake = false,
      lift = 0,
      velocity = 0,
      passed = false,
      beat = -1,
      tip = course % 4,
      landing = 0,
      rhythm = 0,
      lastFloor = 0,
      fallTime = 0,
      transfer = 0,
      transferX = 0,
      switchBonus = false,
      runCue = 0,
      tilt = 1,
      turn = 0,
      returning = false,
      impact = "",
      impactTime = 0,
      warningId = 0,
      prizeGlow = 0,
      brake = 0,
      brace = 0,
      paidReward = false;
    let rd: Round,
      prizes: { x: number; L: number; w: Word; got: boolean }[] = [];
    const drum = () => ({
      on: false,
      x: 0,
      L: 4,
      d: 1,
      kind: 0,
      age: 0,
      near: false,
      y: 0,
      drop: 0,
      aim: 0,
      spent: false,
      fuse: 0,
    });
    const drums = Array.from({ length: 22 }, drum);
    const flames = Array.from({ length: 6 }, (_, i) => ({
      on: false,
      x: 0,
      L: 0,
      climb: 0,
      from: 0,
      target: 0,
      role: i,
      timer: 0,
      loot: 0,
      warning: 0,
      voiceWait: 0,
      alert: 0,
      lunge: 0,
      recover: 0,
      direction: 1,
    }));
    const quota = () => Math.ceil((ctx.goal * (stage + 1)) / 4);
    const liftStage = () => stage >= 2;
    const rivets = () => stage === 1 || stage === 3;
    const belt = (L: number) =>
      stage === 3 && brake <= 0
        ? (L % 2 ? 1 : -1) * (yard.belt + Math.sign(yard.belt) * rank * 6)
        : 0;
    const slope = (L: number) =>
      (L % 2 ? 1 : -1) * (stage + 1) * 0.011 * (L === turn ? tilt : 1);
    const ground = (L: number, x: number) => floors[L] + (x - 360) * slope(L);
    const car = (i: number) => yard.lifts[i];
    const elevation = (i: number) => (i ? 1 - lift : lift);
    const playerY = () =>
      P.ride >= 0
        ? ground(2, P.x) * (1 - elevation(P.ride)) +
          ground(3, P.x) * elevation(P.ride) -
          52 * Math.sin((transfer * Math.PI) / 0.32)
        : P.rung >= 0
          ? ground(P.rung, P.x) * (1 - P.mix) + ground(P.rung + 1, P.x) * P.mix
          : ground(P.L, P.x) - P.h;
    const anchored = () => P.rung < 0 && P.ride < 0 && P.h === 0;
    const sheltered = () =>
      !escape && anchored() && Math.abs(P.x - safeX(P.L)) < 39;
    const safeX = (L: number) =>
      ((yard.coverRight >> L) & 1) !== stage % 2 ? 653 : 67;
    function cue(s: string, urgent = false) {
      label = s;
      labelT = 1.35;
      if (quiet <= 0) {
        ctx.say(s);
        quiet = 1.08 * ctx.speed;
        queue = "";
      } else if (urgent || !queue) queue = s;
    }
    function pay(n: number, x = P.x, y = playerY() - 58) {
      score += n;
      ctx.fx.popup(x, y, "+" + n, "#ffe092");
      ctx.fx.burst(x, y, "#ffcc52", 18);
      ctx.sfx("good");
    }
    function hurt(message: string) {
      if (P.inv > 0 || ctx.over) return;
      P.inv = 3.3;
      impact = message;
      impactTime = 1.42;
      clean = false;
      combo = chain = 0;
      tool = 0;
      duration = 0;
      ctx.hurt(P.x, playerY() - 38);
      ctx.fx.burst(P.x, playerY() - 45, "#fc4131", 56);
    }
    function risk(double = false) {
      chain = Math.min(6, chain + 1);
      combo = 5;
      clock += chain > 1 ? 2 : 1;
      if (chain > 1) ctx.extraCoins++;
      cue(
        double
          ? T.brDouble
          : chain === 1
            ? T.brNear
            : chain === 2
              ? T.brVery
              : T.brAlmost,
      );
      pay((double ? 400 : 200) * chain);
    }
    function jump() {
      // Catch the other cable as the cars cross. Momentum carries into the new ascent.
      if (P.ride >= 0 && !switchBonus && Math.abs(lift - 0.5) < 0.2) {
        transfer = 0.32;
        transferX = P.x;
        P.ride = 1 - P.ride;
        velocity *= -1;
        switchBonus = true;
        ctx.sfx("jump");
        pay(650);
        return;
      }
      if (!anchored() || tool === 1 || carrying || inter || finished) return;
      P.v = tool === 2 ? 610 : 515;
      P.h = 0.1;
      clears = 0;
      lastJump = time;
      ctx.sfx("jump");
    }
    function supply(k: number) {
      tool = k;
      duration = k === 1 ? 3.3 : 5;
      if (k === 1) used = true;
      cue(k === 1 ? T.brHit : T.brJump);
      ctx.fx.burst(P.x, playerY() - 45, "#87feff", 42);
    }
    function nextWord() {
      if (ctx.over || ctx.progress >= quota()) return;
      rd = ctx.round(4);
      quiet = 1.45 * ctx.speed;
      queue = "";
      const row =
        1 +
        Math.floor(
          (2 * (ctx.progress - Math.ceil((stage * ctx.goal) / 4))) /
            (quota() - Math.ceil((stage * ctx.goal) / 4)),
        ) *
          2;
      const offset = Math.floor(Math.random() * 4);
      prizes = rd.options.map((w, i) => {
        const slot = (offset + i) % 4;
        return { w, x: slot % 2 ? 515 : 205, L: row + (slot >> 1), got: false };
      });
    }
    function resetThrow(seconds: number) {
      throwId++;
      wind = seconds;
    }
    function start() {
      time = elapsed = impactTime = prizeGlow = brake = brace = 0;
      paidReward = false;
      resetThrow(4.2);
      rhythm = landing = fallTime = transfer = runCue = 0;
      switchBonus = false;
      thrown = 0;
      next = 0;
      fake = false;
      still = 0;
      lift = velocity = 0;
      passed = false;
      beat = -1;
      tilt = 1;
      turn = 0;
      earned = 0;
      door = 0;
      claimed = umbrella = bonus = carrying = used = returning = false;
      clean = stock = true;
      limit = 4;
      duration = tool = 0;
      combo = chain = 0;
      Object.assign(P, {
        x: 215,
        L: 0,
        h: 0,
        v: 0,
        rung: -1,
        onMovingRung: false,
        ride: -1,
        inv: 2,
        face: 1,
      });
      for (let i = 0; i < 4; i++) {
        const anchor = yard.ladders[i];
        base[i] = lad[i] =
          stage === 1
            ? 720 - anchor
            : stage === 2
              ? clamp(anchor + (i % 2 ? -38 : 38), 124, 596)
              : anchor;
        loose[i] = -1;
      }
      for (const b of bolts) b.out = false;
      for (const b of drums) b.on = false;
      for (const f of flames) f.on = false;
      oil.fill(-1);
      hole.fill(-1);
      prizes = [];
      wait = 1.15 * ctx.speed;
      cue(verbs[stage], true);
    }
    function done() {
      badges =
        (!used ? 1 : 0) +
        (clean ? 2 : 0) +
        (elapsed < 19 + (quota() - Math.ceil((stage * ctx.goal) / 4)) * 3
          ? 4
          : 0);
      const bonusPoints =
        (!used ? 800 : 0) + (clean ? 400 : 0) + (badges & 4 ? 500 : 0);
      pay(bonusPoints + 250);
      ctx.extraCoins += bonusPoints / 100;
      inter = 1.85;
      ctx.fx.confetti(720);
      ctx.sfx("win");
      if (stage === 3) {
        finished = true;
        pay(Math.ceil(clock) * 25, 360, 480);
        ctx.extraCoins += Math.floor(score / 1000);
      }
    }
    function launch(k: number, x: number, L: number, d: number) {
      const b = drums.find((t) => !t.on);
      if (!b) return;
      Object.assign(b, {
        on: true,
        x,
        L,
        d,
        kind: k,
        age: 0,
        near: false,
        y: 0,
        drop: 0,
        aim: clamp(P.x, 85, 635),
        spent: false,
        fuse: 0,
      });
    }
    function kindle(i: number, x: number, L: number) {
      const f = flames[i];
      if (f.on) return;
      Object.assign(f, {
        on: true,
        x,
        L,
        from: L,
        climb: 0,
        target: L,
        timer: 0,
        loot: 0,
        warning: 0,
        voiceWait: 0,
        lunge: 0,
        recover: 0,
      });
    }
    function surge() {
      for (const b of drums)
        if (b.on) {
          ctx.fx.burst(b.x, ground(b.L, b.x) - 20, "#ff9140", 25);
          b.on = false;
        }
      for (const f of flames) if (!f.loot) f.on = false;
      P.inv = 4;
      resetThrow(3);
    }
    onSurge(ctx, surge);
    start();
    const critical = (L: number) => liftStage() && L === 2 && !passed;
    const broken = () => (yard.service + stage) % 4;
    const shortcut = (L: number) => (L === broken() ? 135 : 585);
    function link(L: number, up: boolean) {
      if (L < 0 || L > 3 || critical(L)) return -1;
      if (loose[L] >= 0 && Math.abs(P.x - loose[L]) < 39) return loose[L];
      if (up && L !== broken() && Math.abs(P.x - shortcut(L)) < 33)
        return shortcut(L);
      return Math.abs(P.x - lad[L]) < (stage === 3 ? 52 : 42) ? lad[L] : -1;
    }
    function build() {
      if (!anchored() || P.L === 4 || escape || critical(P.L)) return;
      if (!carrying) {
        if (!stock || tool) return;
        carrying = true;
        cue(spots[tip]);
        return;
      }
      const spot = Math.round((P.x - 90) / 180);
      loose[P.L] = 90 + 180 * spot;
      stock = carrying = false;
      if (spot === tip) pay(500);
      cue(spots[spot]);
      ctx.sfx("flip");
      ctx.fx.burst(loose[P.L], playerY() - 60, "#82ffe7", 30);
    }
    const pace = () =>
      (tool === 1 ? 226 : tool === 2 ? 396 : carrying ? 190 : 315) - kitBag.size * 11;
    function move(dt: number) {
      let x = Number(ctx.held("right")) - Number(ctx.held("left")),
        up = ctx.held("up"),
        down = ctx.held("down");
      if (bot) {
        const target = prizes.find((q) => !q.got && q.w.id === rd.target.id);
        let tx = 590,
          L = 4;
        if (escape) {
          tx = exit(P.L);
          L = P.L;
        } else if (target) {
          tx = target.x;
          L = target.L;
        } else if (wait > 0) {
          tx = P.x;
          L = P.L;
        } else if (rivets() && earned < 8) {
          let distance = Infinity;
          for (const b of bolts)
            if (!b.out) {
              const d = Math.abs(b.L - P.L) * 740 + Math.abs(b.x - P.x);
              if (d < distance) {
                tx = b.x;
                L = b.L;
                distance = d;
              }
            }
        }
        if (!escape && rivets() && P.rung < 0 && P.ride < 0 && P.L < L) {
          const local = bolts.find((b) => !b.out && b.L === P.L);
          if (local) {
            tx = local.x;
            L = P.L;
          }
        }
        if (
          !escape &&
          liftStage() &&
          !passed &&
          !target &&
          wait <= 0 &&
          earned === (rivets() ? 8 : 0) &&
          P.L >= 3
        ) {
          L = 2;
          tx = car(0);
        }
        up = down = false;
        x = 0;
        if (P.ride >= 0) {
          up = true;
        } else if (P.rung >= 0) {
          up = P.rung < L;
          down = !up;
        } else {
          const rising = P.L < L;
          if (P.L !== L)
            tx =
              rising && critical(P.L)
                ? car(lift < 0.5 ? 0 : 1)
                : lad[rising ? P.L : P.L - 1];
          if (Math.abs(tx - P.x) > (L === P.L ? 12 : 16))
            x = Math.sign(tx - P.x);
          else if (P.L !== L) {
            up = rising;
            down = !rising;
          }
          if (escape && P.L > 0 && Math.abs(tx - P.x) < 68) jump();
          if (!up && !down && P.inv < 0.18 && anchored()) {
            for (const b of drums)
              if (b.on && b.L === P.L && !b.drop && !b.fuse) {
                const v = speed(b) - x * pace() - belt(P.L);
                const t = (P.x - b.x) / v;
                if (t >= 0 && t < 0.32) {
                  const y = b.kind === 4 ? Math.abs(Math.sin((b.age + t) * 5.1)) * 122 : 0;
                  if (y < 48) jump();
                }
              }
            if (!escape)
              for (const f of flames)
                if (f.on && !f.loot && f.L === P.L &&
                    (f.lunge > 0 || f.warning > 0 && f.warning < 0.19) &&
                    Math.abs(P.x - f.x) < 123)
                  jump();
          }
        }
      }
      if (x) P.face = x;
      if (liftStage()) {
        if (transfer > 0) {
          transfer = Math.max(0, transfer - dt);
          P.x = car(P.ride) + ((transferX - car(P.ride)) * transfer) / 0.32;
          return;
        }
        let force = 0;
        for (const b of drums)
          if (b.on && b.L === 2 && b.y < 18) {
            if (Math.abs(b.x - car(0)) < 49) force -= 2;
            if (Math.abs(b.x - car(1)) < 49) force += 2;
          }
        if (P.ride >= 0) {
          const sign = P.ride ? -1 : 1;
          force += sign * (up ? 1.7 : down ? -2 : -0.85);
        }
        velocity = clamp(
          velocity + (force * 4 - velocity * 3) * dt,
          -1.36,
          1.36,
        );
        lift = clamp(lift + velocity * dt, 0, 1);
        if ((lift === 0 && velocity < 0) || (lift === 1 && velocity > 0))
          velocity = 0;
        if (P.ride >= 0) {
          if (elevation(P.ride) >= 0.995) {
            P.L = 3;
            landing = 0.12;
            P.ride = -1;
            passed = true;
            P.inv = Math.max(P.inv, 1.6);
            pay(350);
          } else if ((down || x) && elevation(P.ride) < 0.04) {
            P.ride = -1;
            P.L = 2;
          }
          return;
        }
      }
      if (P.rung >= 0) {
        if (P.onMovingRung) P.x = lad[P.rung];
        if (x && !up && !down) P.mix = P.mix < 0.5 ? 0 : 1;
        P.mix += dt * 2.2 * (Number(up) - Number(down));
        if (P.mix >= 1 || P.mix <= 0) {
          P.L = P.rung + Number(P.mix >= 1);
          P.rung = -1;
          landing = 0.12;
          P.inv = Math.max(P.inv, 1.15);
        }
        return;
      }
      if (
        landing <= 0 &&
        !escape &&
        tool !== 1 &&
        !carrying &&
        (anchored() || (P.h <= 14 && P.v < 0))
      ) {
        const L = up ? P.L : P.L - 1;
        if (
          up &&
          critical(P.L) &&
          Math.abs(P.x - car(lift < 0.5 ? 0 : 1)) < 55
        ) {
          P.h = P.v = 0;
          P.ride = lift < 0.5 ? 0 : 1;
          P.x = car(P.ride);
          ctx.sfx("flip");
          cue(T.brUp);
          return;
        }
        if (up || down) {
          const at = link(L, up);
          if (at >= 0) {
            P.x = at;
            P.h = P.v = 0;
            P.rung = L;
            P.onMovingRung = stage === 3 && at === lad[L];
            P.mix = up ? 0.001 : 0.999;
            return;
          }
        }
      }
      if (tool === 2 && anchored()) jump();
      const slip = Math.abs(P.x - oil[P.L]) < 54 && oil[P.L] > 0 && anchored();
      P.x = clamp(
        P.x +
          (x * pace() +
            (slip ? P.face * 175 : 0) +
            (anchored() ? belt(P.L) : 0)) *
            dt,
        35,
        685,
      );
      if (P.h > 0) {
        P.v -= 1540 * dt;
        P.h = Math.max(0, P.h + P.v * dt);
        if (P.h === 0) P.v = 0;
      }
      if (
        hole[P.L] >= 0 &&
        P.L > 0 &&
        anchored() &&
        !escape &&
        Math.abs(P.x - hole[P.L]) < 24
      ) {
        if (down) {
          P.L--;
          P.inv = 1.2;
          pay(100);
        } else if (x) {
          P.x -= x * 33;
          ctx.sfx("tick");
          if (bot) jump();
        }
      }
    }
    const speed = (b: ReturnType<typeof drum>) =>
      b.d *
      ((b.kind === 1 ? 245 : b.kind === 2 ? 114 : 165) +
        stage * 13 +
        rank * 8 +
        (b.L === 4 ? 25 : 0));
    const launcher = () => escape && exit(P.L) > 360 ? 665 : 55;
    function threats(dt: number) {
      wind -= dt;
      if (wind <= 0) {
        if (!fake) {
          const L = escape ? P.L : 4;
          const spawn = launcher();
          // The gate stays lit while the runner crosses the mouth of it.
          if (escape && Math.abs(P.x - spawn) < 115) {
            wind = 0.28;
          } else {
            launch(next, spawn, L, spawn > 360 ? -1 : 1);
            thrown++;
            ctx.sfx("pop");
            if (next === 5) kindle(3 + (thrown % 3), 65, L);
          }
        }
        if (wind <= 0) {
          fake = !escape && !fake && thrown % 5 === 3 && stage !== 0 && P.L < 4;
          next = escape
            ? yard.rollers[P.L]
            : still > 4
              ? 9
              : P.L === 4
                ? topRollers[thrown % topRollers.length]
                : (thrown + course + stage * 2) % 10;
          resetThrow(fake
            ? 1.45
            : Math.max(1.67, 4.35 - stage * 0.48 - rank * 0.18 -
                (still > 4 || P.L === 4 ? 1 : 0)));
        }
      }
      if (wind <= rollerLead && !fake && announced !== throwId) {
        const scheduled = announced = throwId;
        timedCue(ctx, calls[next], () =>
          !ctx.over && !inter && scheduled === throwId ? secondsUntil(ctx, wind) : 0,
        );
      }
      for (const b of drums)
        if (b.on) {
          if (escape && b.L > P.L) {
            b.on = false;
            continue;
          }
          b.age += dt;
          const old = b.x;
          if (b.fuse > 0) {
            b.fuse = Math.max(0, b.fuse - dt);
            if (!b.fuse) {
              launch(1, b.x, b.L, -b.d);
              b.kind = 0;
              ctx.fx.burst(b.x, ground(b.L, b.x) - 28, "#ff595b", 64);
              ctx.sfx("pop");
            }
            continue;
          }
          if (b.drop > 0) {
            b.drop = Math.max(0, b.drop - dt * 360);
            b.y = b.drop;
            continue;
          }
          b.x += speed(b) * dt;
          b.y = b.kind === 4 ? Math.abs(Math.sin(b.age * 5.1)) * 122 : 0;
          if (!b.spent) {
            if (b.kind === 8 && (b.x - (b.d > 0 ? 331 : 389)) * b.d >= 0) {
              b.spent = true;
              b.fuse = 0.52;
              if (P.L === b.L && Math.abs(P.x - b.x) < 180) {
                label = T.brBomb;
                labelT = b.fuse;
              }
              ctx.sfx("tick");
              continue;
            } else if (b.kind === 7 && b.x >= 258) {
              oil[b.L] = b.x;
              b.spent = true;
            } else if (b.kind === 6 && b.x >= 392) {
              hole[b.L] = b.x;
              b.spent = true;
              ctx.fx.burst(b.x, ground(b.L, b.x), "#ffad66", 20);
            }
          }
          const chute =
            b.kind === 9 ? b.aim : b.L > 0 && b.kind === 3 ? lad[b.L - 1] : -1;
          if (
            b.x > 690 ||
            b.x < 30 ||
            (chute >= 0 && (b.x - chute) * (old - chute) <= 0 && old !== chute)
          ) {
            if (b.L === 0 || escape) {
              b.on = false;
              continue;
            }
            b.L--;
            b.d *= -1;
            b.x = clamp(b.x, 31, 689);
            b.drop = ground(b.L, b.x) - ground(b.L + 1, b.x);
            b.y = b.drop;
            b.near = false;
            if (b.kind === 9) b.kind = 0;
            if (b.kind === 5) kindle(3 + (b.L % 3), b.x, b.L);
          }
          // The last supporting girder separates lanes. A drum in flight
          // is handled above and only enters its new lane after landing.
          const sameDeck = b.L === P.L;
          if (!sameDeck && P.rung < 0) continue;
          const dx = Math.abs(P.x - b.x),
            dy = playerY() - ground(b.L, b.x) + b.y;
          if (dx > 63 || Math.abs(dy) > 115) continue;
          if (sameDeck && tool === 1 && Math.abs(dy) < 80) {
            b.on = false;
            pay(350);
            ctx.fx.burst(b.x, playerY() - 24, "#ffaa34", 48);
            continue;
          }
          if (!b.near && dx < 37) {
            if (P.rung >= 0 || dy > 47 || (dy < -33 && P.h > 0)) {
              b.near = true;
              if (P.h > 0) clears++;
              if (
                clears === 2 ||
                P.rung >= 0 ||
                dy > 47 ||
                time - lastJump < 0.24
              )
                risk(clears === 2);
            }
          }
          if (
            sameDeck &&
            dx < 31 &&
            dy >= -29 &&
            dy < 49 &&
            P.rung < 0 &&
            P.ride < 0 &&
            !sheltered() &&
            !P.inv
          ) {
            b.on = false;
            hurt(calls[b.kind]);
          }
        }
    }
    function pursuit(dt: number) {
      if (escape) return;
      if (rivets()) {
        if (time > 3 && Math.abs(P.x - 645) > 110) kindle(0, 645, 4);
        if (time > 7 && Math.abs(P.x - 45) > 110) kindle(1, 45, 1);
        if (time > 5 && (carrying || tool))
          kindle(2, P.x < 360 ? 620 : 90, P.L);
      }
      for (const f of flames)
        if (f.on) {
          f.timer -= dt;
          f.recover = Math.max(0, f.recover - dt);
          if (f.warning > 0) {
            if (f.voiceWait > 0) {
              f.voiceWait = Math.max(0, f.voiceWait - dt);
              continue;
            }
            f.warning = Math.max(0, f.warning - dt);
            if (!f.warning) f.lunge = 0.29;
            continue;
          }
          const striking = f.lunge > 0;
          if (striking) {
            f.lunge = Math.max(0, f.lunge - dt);
            f.x = clamp(f.x + f.direction * 367 * dt, 35, 685);
            if (!f.lunge) f.recover = 0.72;
          }
          if (f.climb) {
            f.climb = Math.min(1, f.climb + dt * 0.96);
            if (f.climb >= 1) {
              f.climb = 0;
              f.L = f.target;
              f.timer = 1;
            }
            continue;
          }
          const seek = f.role < 3,
            thief = f.role === 2,
            guard = f.role === 1;
          const L = f.loot
            ? f.L === 4
              ? 3
              : f.L + 1
            : guard
              ? Math.max(1, P.L - 1)
              : P.L;
          const destination =
            seek && L !== f.L
              ? lad[L > f.L ? f.L : f.L - 1]
              : guard
                ? lad[Math.min(3, f.L)]
                : P.x;
          if (!striking)
            f.x += clamp(destination - f.x, -1, 1) * (f.loot ? 129 : 58 + course * 3) * dt;
          if (
            !striking && seek &&
            L !== f.L &&
            Math.abs(destination - f.x) < 4 &&
            f.timer <= 0
          ) {
            f.from = f.L;
            f.target = f.L + Math.sign(L - f.L);
            f.climb = 0.001;
            if (f.loot) cue(L > f.L ? T.brGoing : T.brLeaving);
            else if (L > f.L && Math.abs(P.x - f.x) < 145) cue(T.brUp);
            continue;
          }
          if (
            !f.loot && !striking && !f.recover && !(thief && (carrying || tool)) &&
            !P.inv && P.L === f.L && P.rung < 0 && P.ride < 0 && P.h < 43 &&
            Math.abs(f.x - P.x) < 108 && !sheltered()
          ) {
            f.direction = P.x < f.x ? -1 : 1;
            f.warning = 0.46;
            f.voiceWait = 0.95;
            const alert = f.alert = ++warningId;
            label = T.brFire;
            labelT = 1.35;
            const release = () => {
              if (f.alert === alert) f.voiceWait = 0;
            };
            // The current word has radio priority. Give it time to finish,
            // with a bounded pause and a visible cue when audio is absent.
            (ctx.say as (text: string, ended: () => void, valid: (duration?: number) => boolean,
              started: undefined, rate: number | undefined, unavailable: () => void) => void)(
              T.brFire,
              release,
              (duration = 0) => f.alert === alert && f.on && f.L === P.L &&
                !ctx.over && !inter && !escape &&
                secondsUntil(ctx, f.voiceWait + f.warning) >= duration + 0.3,
              undefined,
              undefined,
              release,
            );
            ctx.sfx("tick");
          }
          if (
            P.L !== f.L ||
            P.rung >= 0 ||
            P.ride >= 0 ||
            P.h > 36 ||
            Math.abs(f.x - P.x) > 32 ||
            sheltered()
          )
            continue;
          if (f.loot && f.timer <= 0) {
            if (f.loot === 3) carrying = true;
            else supply(f.loot);
            f.on = false;
            pay(500);
            continue;
          }
          if (!f.loot && thief && (carrying || tool)) {
            f.loot = carrying ? 3 : tool;
            carrying = false;
            tool = duration = 0;
            f.timer = 0.6;
            cue(f.L === 4 ? T.brLeaving : T.brGoing);
          } else if (!f.loot && tool === 1) {
            pay(450);
            f.on = false;
          } else if (!f.loot && striking && !P.inv) {
            hurt(T.brFire);
            f.on = false;
          }
        }
    }
    const exit = (L: number) =>
      escape && bonus && L === 2 ? yard.exits[1] : yard.exits[L];
    const collapseTime = () => 3.3 + brace;
    function objectives(dt: number) {
      if (escape) {
        if (runCue > 0 && (runCue -= dt) <= 0) cue(T.brRun, true);
        collapse -= dt;
        if (collapse <= 0) {
          hurt(T.brFall);
          collapse = collapseTime();
          cue(T.brRun, true);
        }
        if (P.L === 0 && Math.abs(P.x - exit(0)) < 35) {
          done();
          return;
        }
        if (P.L && Math.abs(P.x - exit(P.L)) < 46) {
          if (P.h > 20 || bonus) {
            ctx.fx.burst(P.x, playerY(), "#ff9265", 60);
            lastFloor = P.L;
            fallTime = 0.55;
            P.L = Math.max(0, P.L - (bonus ? 2 : 1));
            limit = P.L;
            P.inv = 1;
            P.h = P.v = 0;
            collapse = collapseTime();
            resetThrow(1.23);
            next = yard.rollers[P.L];
            cue(P.L ? T.brJump : T.brRun, true);
            ctx.sfx("pop");
          } else if (anchored() && !bonus) cueOnceJump();
        }
        return;
      }
      if (liftStage()) {
        const pulse = Math.floor(time / 1.08);
        if (pulse !== beat) {
          beat = pulse;
          if ((P.L === 2 && !passed) || (rhythm > 0 && !returning)) {
            ctx.sfx("tick");
            if (!returning) {
              cue([T.brOne, T.brTwo, T.brCross][rhythm++], true);
              if (rhythm === 3) returning = true;
            }
          }
        }
        if (
          P.L === 2 &&
          P.rung < 0 &&
          P.ride < 0 &&
          !P.inv &&
          Math.abs(P.x - springX()) < 27 &&
          Math.abs(P.h - springH()) < 30
        )
          hurt(T.brBounce);
      }
      if (!anchored()) return;
      if (rivets())
        for (const b of bolts)
          if (!b.out && b.L === P.L && Math.abs(P.x - b.x) < 35) {
            b.out = true;
            earned++;
            turn = P.L;
            tilt = -tilt;
            for (const d of drums) if (d.on && d.L === P.L) d.d *= -1;
            pay(200, b.x, playerY() - 35);
            ctx.sfx("flip");
          }
      if (!claimed && P.L === 1 && Math.abs(P.x - kitX()) < 33) {
        claimed = true;
        kitBag.add(stage);
        cue(kit[stage]);
        pay(300);
      }
      if (!umbrella && P.L === 4 && P.x < 149) {
        umbrella = true;
        cue(T.brUmbrella);
        pay(500);
      }
      if (
        P.L === 4 &&
        P.x > 562 &&
        ctx.progress >= quota() &&
        (!rivets() || earned === 8) &&
        (!liftStage() || passed)
      ) {
        if (stage < 3) done();
        else {
          escape = true;
          collapse = 4 + brace;
          runCue = 1.12 * ctx.speed;
          tool = duration = 0;
          carrying = false;
          resetThrow(1.55);
          next = yard.rollers[P.L];
          fake = false;
          cue(T.brFall, true);
          ctx.sfx("pop");
          for (const d of drums) d.on = false;
          for (const f of flames) f.on = false;
          bonus = door === 4;
          ctx.fx.burst(580, 405, "#ff5734", 72);
        }
      }
    }
    let jumpCue = 0;
    function cueOnceJump() {
      if (time > jumpCue) {
        cue(T.brJump, true);
        jumpCue = time + 1.8;
      }
    }
    const kitX = () => (stage % 2 ? 623 : 97);
    const springX = () => 360 + 266 * Math.sin(time * 2.1);
    const springH = () => 100 * Math.abs(Math.sin((time * Math.PI) / 3.24));
    function localReward(x: number, y: number) {
      if (paidReward) return;
      paidReward = true;
      prizeGlow = 2.15;
      switch (yard.reward) {
        case "room":
          clock += 3;
          break;
        case "brake":
          brake = 6;
          break;
        case "clear":
          oil.fill(-1);
          if (wind < 3) resetThrow(3);
          break;
        case "brace":
          brace = 2;
          break;
        case "reverse":
          for (const b of drums) if (b.on && b.L === P.L) b.d *= -1;
          break;
        case "rebuild":
          hole.fill(-1);
          clock += 2;
          break;
        case "bounty":
          ctx.extraCoins += 4;
          break;
        case "ward":
          P.inv += 3;
          break;
        case "jam":
          if (wind < 4) resetThrow(4);
          break;
        case "rescue":
          brace = 2;
          ctx.extraCoins += 3;
          break;
      }
      ctx.fx.burst(x, y, yard.glow, 65);
      ctx.fx.popup(x, y - 18, yard.badge, yard.glow);
    }
    function pickup(x: number, y: number) {
      if (inter || ctx.over || escape) return;
      if (y >= 281 && y < 340) {
        if (x < 171) {
          build();
          return;
        }
        if (x < 351) {
          if (anchored() && !carrying && !tool && !bonus) {
            supply(x < 261 ? 1 : 2);
            bonus = true;
          } else if (tool === 1 && x >= 261) supply(2);
          return;
        }
        const i = Math.floor((x - 353) / 88);
        if (kitBag.has(i)) {
          if (stage === 3 && x - 353 - i * 88 > 62) {
            kitBag.delete(i);
            ctx.sfx("flip");
            return;
          }
          if (stage === 3 && door === i) {
            door++;
            pay(400);
            if (door < 4) cue(kit[door]);
          } else if (stage === 3) {
            cue(kit[door]);
            return;
          } else ctx.sfx("flip");
          kitBag.delete(i);
        }
        return;
      }
      if (wait > 0 || P.rung >= 0 || P.ride >= 0) return;
      let chosen;
      for (const q of prizes)
        if (
          !q.got &&
          q.L === P.L &&
          Math.abs(q.x - P.x) < 116 &&
          (y > 940 ||
            (Math.abs(x - q.x) < 77 &&
              Math.abs(y - ground(q.L, q.x) + 61) < 66))
        )
          chosen = q;
      if (!chosen) return;
      const ok = chosen.w.id === rd.target.id;
      ctx.answer(ok, chosen.x, ground(P.L, chosen.x) - 60, rd.target);
      quiet = 1.75 * ctx.speed;
      queue = "";
      if (!ok) {
        clean = false;
        chain = combo = 0;
        P.inv = 2.25;
        chosen.got = true;
        return;
      }
      prizes = [];
      pay(100);
      clock += 2;
      P.inv = 3.6;
      localReward(chosen.x, ground(chosen.L, chosen.x) - 55);
      wait = 0.93;
      if (ctx.progress >= quota())
        queue = stage === 3 ? T.brHelp : verbs[stage];
    }
    return {
      scaffoldKit: () => ({ brace: paidReward, quick: passed }),
      update(dt) {
        if (ctx.over) return;
        quiet -= dt;
        labelT -= dt;
        if (queue && quiet <= 0) {
          const msg = queue;
          queue = "";
          cue(msg);
        }
        if (inter > 0) {
          inter -= dt;
          if (inter <= 0) {
            inter = 0;
            if (finished) {
              ctx.finish(true);
              return;
            }
            stage++;
            start();
            tip = (stage + course) % 4;
            jumpCue = 0;
          }
          return;
        }
        time += dt;
        landing -= dt;
        fallTime = Math.max(0, fallTime - dt);
        elapsed += dt;
        impactTime -= dt;
        prizeGlow -= dt;
        brake -= dt;
        clock -= dt;
        P.inv = Math.max(0, P.inv - dt);
        if (clock <= 0) {
          ctx.finish(false);
          return;
        }
        if (!warning && clock < 28) {
          warning = 1;
          cue(T.brSoon, true);
        } else if (warning === 1 && clock < 12) {
          warning = 2;
          cue(T.brHurry, true);
        }
        if (stage === 3 && time - dt < 4.8 && time >= 4.8 && kitBag.has(door))
          cue(kit[door]);
        if (
          stage === 3 &&
          !escape &&
          time - dt < 3 * ctx.speed &&
          time >= 3 * ctx.speed
        )
          cue(T.brHelp, true);
        if (stage === 3 && !escape && time - dt < 11 && time >= 11)
          cue(T.brHurry, true);
        if ((combo -= dt) <= 0) chain = 0;
        if (tool && (duration -= dt) <= 0) tool = 0;
        if (wait > 0 && (wait -= dt) <= 0) nextWord();
        if (stage === 3)
          for (let i = 0; i < 4; i++)
            lad[i] = base[i] + Math.sin(time * 1.25 + i) * 55;
        const prev = P.x;
        move(dt);
        still = Math.abs(P.x - prev) < 0.2 && anchored() ? still + dt : 0;
        objectives(dt);
        if (inter > 0 || ctx.over) return;
        threats(dt);
        pursuit(dt);
      },
      down(p) {
        pickup(p.x, p.y);
      },
      act: jump,
      dir(d) {
        if (d === "up" && P.rung < 0 && link(P.L, true) < 0 && !critical(P.L))
          jump();
      },
      hint() {
        if (prizes.length && rd.mode !== "e2w") ctx.say(rd.target.es);
        else cue(escape ? T.brJump : verbs[stage], true);
      },
      solve() {
        bot = true;
        const q = prizes.find((o) => !o.got && o.w.id === rd.target.id);
        return q &&
          P.rung < 0 &&
          P.ride < 0 &&
          P.L === q.L &&
          Math.abs(P.x - q.x) < 65
          ? { x: q.x, y: ground(q.L, q.x) - 60 }
          : undefined;
      },
      dbg: () => ({
        stage,
        impact,
        route: yard.title,
        levels: floors,
        liftsX: yard.lifts,
        escapeX: exit(P.L),
        reward: paidReward,
        brake,
        brace,
        height: P.h,
        grace: P.inv,
        crack: hole[P.L],
        danger: drums
          .filter((b) => b.on && b.L === P.L)
          .map((b) => [b.x, speed(b), b.y])
          .concat(
            flames
              .filter((f) => f.on && f.L === P.L && !f.climb)
              .map((f) => [f.x, 0, 0]),
          ),
        earned,
        clock,
        L: P.L,
        x: P.x,
        y: playerY(),
        rung: P.rung,
        ride: P.ride,
        lift,
        passed,
        tool,
        chain,
        score,
        kit: [...kitBag],
        door,
        escape,
        escapeRoller: yard.rollers[P.L],
        launchX: launcher(),
        fuses: drums.filter((b) => b.on && b.fuse > 0).map((b) => [b.L, b.x, b.fuse]),
        hunters: flames.filter((f) => f.on && (f.warning > 0 || f.lunge > 0))
          .map((f) => [f.L, f.x, f.warning, f.lunge]),
        limit,
        inter,
        lad: [...lad],
        target: rd?.target.es,
        prizes: prizes.map((q) => [q.L, q.x, q.w.es]),
        bolts: bolts.map((b) => b.out),
        badges,
      }),
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        if (backdrop) g.drawImage(backdrop, 0, 340);
        const tint = steel[stage];
        const wide = g.canvas.width > g.canvas.height * 1.35;
        if (fallTime > 0) {
          const t = 1 - fallTime / 0.55;
          for (let j = 0; j < 9; j++) {
            const x = 26 + 74 * j,
              y = ground(lastFloor, x) + t * t * (150 + 20 * (j % 3));
            line(g, x, y, x + 68, y + t * (j % 2 ? 67 : -67), tint, 12);
          }
        }
        if (inter > 0) {
          g.save();
          g.translate(5 * Math.sin(inter * 36), 4 * Math.cos(inter * 49));
        }

        const stamp = (
          s: string,
          x: number,
          y: number,
          size = 20,
          color = "#ffffff",
        ) =>
          txt(g, s, x, y, {
            size: wide ? Math.max(size, y >= 190 && y < 250 ? 22 : 26) : size,
            color,
            stroke: "#10213a",
            sw: 4,
          });
        slab(g, 12, 183, 696, 64, "#10182feb", 18);
        stamp(verbs[stage] + "  " + (stage + 1) + "/4", 110, 201, 23, tint);
        stamp(
          Math.ceil(clock) + " s   " + score,
          336,
          201,
          22,
          clock < 20 ? "#ff8686" : "#ffe2a5",
        );
        stamp(
          escape
            ? Math.ceil(collapse) + " s  ↓"
            : rivets()
              ? earned + "/8  ◆"
              : "×" + chain,
          610,
          202,
          22,
        );
        slab(g, 178, 337, 364, 30, "#102036dc", 8);
        stamp(yard.title, 360, 352, 19, yard.glow);
        if (impactTime > 0 || prizeGlow > 0) {
          const hit = impactTime > 0;
          slab(g, 212, 379, 296, 35, hit ? "#4b1638eb" : "#0b3649ee", 10);
          stamp(
            hit ? "−1  ♥    " + impact : yard.badge,
            360,
            397,
            22,
            hit ? "#ffc394" : yard.glow,
          );
        }
        const task = escape
          ? bonus
            ? "↓  Atajo"
            : T.brJump
          : ctx.progress < quota()
            ? ctx.progress + " / " + quota()
            : rivets() && earned < 8
              ? T.brRemove
              : liftStage() && !passed
                ? T.brCross
                : stage === 3 && door < 4 && kitBag.has(door)
                  ? kit[door]
                  : "↗";
        stamp(task, 565, 229, 19, "#9ffce1");
        stamp(
          labelT > 0
            ? label
            : tool === 1
              ? "Martillo"
              : tool === 2
                ? "Botas"
                : carrying
                  ? spots[tip]
                  : "Apolión",
          216,
          229,
          20,
        );
        if (!escape) {
          g.save();
          g.translate(0, 30);
          slab(g, 17, 252, 147, 55, carrying ? "#4e4d9e" : "#1e525e", 12);
          stamp(carrying ? spots[tip] : stock ? "Escalera" : "✓", 90, 279, 21);
          for (let i = 0; i < 2; i++) {
            const x = 174 + i * 89;
            slab(
              g,
              x,
              252,
              83,
              55,
              tool === i + 1 ? "#964423" : bonus ? "#29314b" : "#1a526d",
              10,
            );
            stamp(i ? "Salta" : "Golpea", x + 41, 279, 18);
            if (tool === i + 1)
              slab(g, x, 300, (83 * duration) / (i ? 5 : 3.3), 6, "#ffdb46", 3);
          }
          for (let i = 0; i < 4; i++) {
            const x = 353 + 88 * i;
            slab(g, x, 252, 83, 55, kitBag.has(i) ? "#21665b" : "#202e4e", 10);
            if (stage === 3 && kitBag.has(i)) stamp("×", x + 71, 263, 17);
            stamp(
              i < door ? "✓" : kit[i].slice(3),
              x + 41,
              280,
              17,
              kitBag.has(i) ? "#ffe7af" : "#96a0ad",
            );
          }
          g.restore();
        }
        for (let L = 0; L <= limit; L++) {
          const a = ground(L, 25),
            b = ground(L, 695);
          line(g, 25, a + 14, 695, b + 14, "#152039", 26);
          line(g, 25, a + 19, 695, b + 19, tint, 5);
          for (let j = 0; j < 22; j++) {
            const x = 30 + 30 * j;
            line(
              g,
              x,
              ground(L, x) + (j % 2 ? 18 : 3),
              x + 30,
              ground(L, x + 30) + (j % 2 ? 3 : 18),
              tint,
              3,
            );
            if (j % 2 === 0) oval(g, x, ground(L, x) + 5, 4, 4, "#ffebcf");
          }
          line(g, 25, a, 695, b, tint, 9);
          line(g, 25, a - 3, 695, b - 3, "#ffefdf", 2);
          if (escape) {
            if (L === limit) {
              const k = clamp(1 - collapse / collapseTime(), 0, 1);
              const rim = exit(L) < 360 ? 695 : 25;
              const x = rim + (720 - 2 * rim) * k;
              line(g, x, ground(L, x), rim, ground(L, rim), "#fc4d33", 9);
              ring(g, exit(L), ground(L, exit(L)) - 18, 33, "#84ffdd");
              stamp("↓", exit(L), ground(L, exit(L)) - 24, 34);
            }
            continue;
          }
          const sx = safeX(L),
            sy = ground(L, sx);
          slab(g, sx - 37, sy - 66, 74, 66, "#0a2438b0", 15);
          slab(g, sx - 39, sy - 78, 78, 13, "#7dd8bd", 6);
          // The thumb controls cover the two corners. Keep this cue at the inner edge.
          if (course === 0 && L === 0) {
            const left = sx < 360;
            stamp(
              left ? "← " + T.brSafe : T.brSafe + " →",
              left ? 245 : 475,
              977,
              21,
              "#99ffde",
            );
          }
          if (oil[L] > 0) oval(g, oil[L], ground(L, oil[L]), 54, 7, "#0c1734");
          if (hole[L] >= 0) {
            slab(g, hole[L] - 24, ground(L, hole[L]) - 6, 48, 30, "#171631", 4);
            stamp("↓", hole[L], ground(L, hole[L]), 23, "#ff825b");
          }
          if (L === 4) continue;
          for (let j = 0; j < 3; j++) {
            const x = j === 0 ? lad[L] : j === 1 ? shortcut(L) : loose[L];
            if (x < 0 || critical(L)) continue;
            const bottom = ground(L, x),
              top = ground(L + 1, x) + 19,
              bar = j === 1 && L === broken() ? bottom - 49 : top;
            const color = j === 2 ? "#78f8f5" : j ? "#ff9858" : "#ffe5a4";
            for (let d = -1; d <= 1; d += 2)
              line(g, x + 19 * d, bottom, x + 19 * d, bar, color, 6);
            for (let y = bottom - 14; y > bar; y -= 18)
              line(g, x - 18, y, x + 18, y, color, 4);
            if (j === 1)
              stamp(L === broken() ? "×" : "solo subir", x, bottom - 58, 16);
          }
          if (carrying && P.L === L)
            for (let j = 0; j < 4; j++)
              stamp(
                spots[j],
                90 + 180 * j,
                ground(L, 90 + 180 * j) - 18,
                18,
                "#b6fff7",
              );
        }
        if (liftStage() && !escape) {
          for (let i = 0; i < 2; i++) {
            const x = car(i),
              y =
                ground(2, x) * (1 - elevation(i)) + ground(3, x) * elevation(i);
            line(g, x, 493, x, y, "#acbedf", 5);
            ring(g, x, 493, 14, tint);
            if (i === 0) line(g, car(0), 479, car(1), 479, "#a1bfe5", 4);
            slab(g, x - 53, y - 6, 106, 24, "#234873", 6);
            line(g, x - 51, y - 5, x + 51, y - 5, "#81feff", 6);
            stamp(
              (i ? -velocity : velocity) > 0 ||
                (!velocity && elevation(i) < 0.5)
                ? T.brUp
                : T.brDown,
              x,
              y + 12,
              17,
            );
          }
          const x = springX(),
            y = ground(2, x) - springH() - 15;
          for (let k = -2; k <= 2; k++) ring(g, x + k * 6, y, 13, "#ff6960");
        }
        if (rivets() && !escape)
          for (const b of bolts)
            if (!b.out) {
              const y = ground(b.L, b.x) + 10;
              actor(g, b.x);
              oval(g, b.x, y, 15, 15, "#2b2440");
              ring(g, b.x, y, 12, "#fff190");
              line(g, b.x - 6, y + 4, b.x + 6, y - 4, "#ffe176", 5);
              g.restore();
            }
        if (!claimed && !escape) {
          const x = kitX(),
            y = ground(1, x);
          slab(g, x - 29, y - 45, 58, 41, "#985036");
          line(g, x - 26, y - 33, x + 26, y - 33, "#ffe05c", 5);
          stamp(kit[stage], x, y - 60, 17);
        }
        if (!umbrella && !escape) {
          actor(g, 128);
          oval(g, 128, 365, 32, 14, "#ff7978");
          line(g, 128, 365, 128, 395, "#ffdc79", 5);
          g.restore();
        }
        const gx =
            55 + Math.sin(time * (P.L === 4 ? 19 : 4)) * (P.L === 4 ? 10 : 5),
          gy =
            ground(escape ? P.L : 4, gx) -
            25 -
            (inter > 0 ? (1.85 - inter) * 70 : 0);
        actor(g, gx);
        for (let side = -1; side <= 1; side += 2) {
          const spread = side * (42 + 8 * Math.sin(5 * time));
          for (let j = 0; j < 4; j++)
            line(
              g,
              gx + side * 21,
              gy - 12,
              gx + spread + side * (21 - 5 * j),
              gy - 34 + j * 15 + (wind <= rollerLead ? -10 : 0),
              "#81364a",
              11 - j,
            );
        }
        oval(g, gx, gy, 37, 42, "#461f42");
        for (let j = 0; j < 3; j++)
          line(
            g,
            gx - 21 + j * 3,
            gy + 8 + j * 8,
            gx + 22 - j * 3,
            gy + 8 + j * 8,
            "#be6a43",
            5,
          );
        oval(g, gx, gy + 13, 7, 8, "#ffe29a");
        oval(g, gx, gy - 19, 31, 24, "#9e3e3b");
        for (let i = -1; i <= 1; i += 2) {
          line(g, gx + i * 16, gy - 31, gx + i * 31, gy - 51, "#ffb84b", 10);
          line(g, gx + i * 6, gy - 18, gx + i * 20, gy - 22, "#fff3a4", 6);
        }
        const arm = wind <= rollerLead ? Math.sin(wind * 2) : 0;
        line(g, gx + 18, gy, gx + 54, gy - 40 * arm, "#b64b42", 17);
        if (wind <= rollerLead) {
          oval(g, gx + 59, gy - 40 * arm, 20, 20, colors[next]);
        }
        g.restore();
        if (wind <= rollerLead) {
          slab(g, 214, 382, 292, 45, "#201626e8", 12);
          stamp(fake ? "?" : calls[next], 360, 405, 22, "#ffdc8d");
        }
        if (stage === 3)
          runner(
            g,
            escape ? P.x - 38 * P.face : 615,
            escape ? playerY() : ground(4, 615),
            ctx.t,
            "#66ffd4",
          );
        else stamp("↑", 595, 365, 42, "#8df4d6");
        for (const q of prizes)
          if (!q.got) {
            const x = q.x,
              y = ground(q.L, x) - 59;
            const near = q.L === P.L && P.rung < 0 && Math.abs(P.x - x) < 116;
            card(g, x - 47, y - 46, 94, 93, {
              fill: "#ffffff",
              fill2: "#ffe5b5",
              r: 18,
              glow:
                ctx.hintOn && q.w.id === rd.target.id ? "#ffdf35" : undefined,
            });
            ctx.item(g, q.w, rd.mode, x, y, 42);
            if (near) ring(g, x, y, 54, "#6efcd8");
          }
        if (escape && wind <= rollerLead) {
          const x = launcher(), y = ground(P.L, x) - 36;
          const glow = 29 + (rollerLead - wind) * 11;
          ring(g, x, y, glow, "#ffbc64", 5);
          const direction = x > 360 ? -1 : 1;
          line(g, x, y, x + direction * 88, y, "#ffac72", 4);
          stamp(direction < 0 ? "←" : "→", x + direction * 64, y - 6, 27, "#ffeac1");
          stamp(calls[next], x + direction * 97, y - 40, 20, "#ffd396");
        }
        if (P.rung < 0 && P.ride < 0 && P.inv < 0.35) {
          for (const b of drums) {
            if (!b.on || b.L !== P.L || b.drop > 0 || b.fuse > 0) continue;
            const ahead = (P.x - b.x) * b.d;
            if (ahead < 47 || ahead > 152) continue;
            const x = P.x - b.d * 52;
            const y = ground(P.L, x) - 15;
            ring(g, x, y, 18 + 5 * Math.sin(time * 16), "#ffca71");
            stamp("↟", x, y - 3, 25, "#fff1b6");
            break;
          }
        }
        for (const b of drums)
          if (b.on) {
            const y = ground(b.L, b.x) - 21 - b.y;
            actor(g, b.x);
            g.translate(b.x, y);
            g.rotate(b.age * b.d * 6);
            oval(g, 0, 0, 24, 24, "#221830");
            oval(g, 0, 0, 21, 21, colors[b.kind]);
            for (let k = -1; k <= 1; k++)
              line(g, -16, k * 10, 16, k * 10, "#442033", 3);
            ring(g, 0, 0, 20, "#ffd299");
            line(g, -9, -16, -9, 16, "#ffe598", 4);
            line(g, 9, -16, 9, 16, "#ffda88", 4);
            g.restore();
            if (b.kind === 8) stamp("!", b.x, y, 21);
            if (b.fuse > 0) {
              const edge = 30 + (0.52 - b.fuse) * 55;
              ring(g, b.x, y, edge, "#ff725e", 5);
              line(g, b.x - edge, y + 15, b.x + edge, y + 15, "#ffaf62", 4);
            }
            if (b.kind === 5 || b.kind === 1)
              for (let i = 0; i < 5; i++)
                oval(
                  g,
                  b.x - b.d * (20 + i * 6),
                  y +
                    6 * Math.sin(9 * time + i * 1.2) -
                    (b.kind === 5 ? i * 5 : 0),
                  9 - i,
                  7 - i,
                  b.kind === 1 ? "#ffd7b98f" : "#ffad36cc",
                );
            if (b.kind === 9)
              line(
                g,
                b.aim,
                ground(b.L, b.aim) - 24,
                b.aim,
                ground(b.L, b.aim) + 27,
                "#ff517b",
                4,
              );
            if (b.kind === 4)
              oval(g, b.x, ground(b.L, b.x), 17, 5, "#201733af");
          }
        for (const f of flames)
          if (f.on) {
            const y =
              ground(f.L, f.x) * (1 - f.climb) +
              ground(f.target, f.x) * f.climb -
              23;
            actor(g, f.x);
            oval(g, f.x, y, 22, 23, f.role === 2 ? "#ab69f8" : "#fb452e");
            for (let j = -1; j <= 1; j++)
              oval(
                g,
                f.x + j * 10,
                y - 15,
                8,
                13 + Math.sin(time * 15 + j) * 7,
                "#ff8123",
              );
            oval(g, f.x, y, 15, 13, "#ffe37c");
            oval(g, f.x - 6, y, 3, 5, "#182238");
            oval(g, f.x + 6, y, 3, 5, "#182238");
            if (f.role === 1)
              line(g, f.x - 18, y - 9, f.x + 18, y - 9, "#93412f", 7);
            g.restore();
            if (f.warning > 0 || f.lunge > 0) {
              const hot = f.lunge > 0;
              ring(g, f.x, y, hot ? 30 : 30 + (0.46 - f.warning) * 30, hot ? "#ff584f" : "#ffd284", 4);
              line(g, f.x, y + 18, f.x + f.direction * (hot ? f.lunge * 367 : 107), y + 18, "#ffa058", 5);
            }
            if (f.loot)
              stamp(
                f.loot === 3 ? "Escalera" : f.loot === 1 ? "Martillo" : "Botas",
                f.x,
                y - 44,
                18,
              );
          }
        const y = playerY();
        if (P.ride >= 0 && !switchBonus && Math.abs(lift - 0.5) < 0.2)
          stamp(T.brJump, 360, y - 40, 26, "#ffde81");
        if (P.inv > 0)
          ring(g, P.x, y - 30, 40 + Math.sin(time * 12) * 3, "#7cffe5");
        runner(g, P.x, y, ctx.t, "#ef9948");
        actor(g, P.x);
        if (tool === 1) {
          const h = y - 77 + 24 * Math.sin(time * 15);
          line(g, P.x, y - 36, P.x + 44 * P.face, h, "#ffcb59", 9);
          slab(g, P.x + 44 * P.face - 23, h - 12, 46, 24, "#adf1ff", 6);
        }
        if (tool === 2) line(g, P.x - 19, y - 4, P.x + 19, y - 4, "#67d9ff", 9);
        if (carrying) {
          line(g, P.x - 49, y - 74, P.x + 49, y - 74, "#fcd896", 6);
          line(g, P.x - 49, y - 92, P.x + 49, y - 92, "#fcd896", 6);
          for (let k = -2; k <= 2; k++)
            line(g, P.x + k * 20, y - 92, P.x + k * 20, y - 74, "#fcd896", 4);
        }
        g.restore();
        if (inter > 0) g.restore();
        if (inter > 0 || time < 1.05) {
          slab(g, 72, 429, 576, 142, "#0b1c39e8", 23);
          stamp(
            verbs[stage] + (inter ? "   ✓   " + score : ""),
            360,
            473,
            36,
            tint,
          );
          for (let i = 0; i < 3; i++)
            stamp(
              [T.brNoHammer, T.brPerfect, T.brFast][i],
              188 + 172 * i,
              532,
              21,
              !inter || badges & (1 << i) ? "#ffe59c" : "#8a8f9c",
            );
        }
      },
    };
  },
});
