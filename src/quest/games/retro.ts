import { T } from "../spoken";
import { beast } from "./pipeArt";
import { pipeFrame, pipeRoute, returnValves } from "./pipeRoutes";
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
    ctx.manualEnd = true;
    const rank = tier(ctx),
      course = stageIndex(ctx),
      ground = 914,
      ledge = 752,
      high = 590;
    const layout = pipeRoute(course);
    const valve = returnValves[course],
      valveX = valve.side < 0 ? 24 : 696,
      valveCall = valve.side < 0 ? T.colTiltL : T.colTiltR,
      valveHint = (valve.side < 0 ? "← Válvula · " : "Válvula → · ") + valve.prize;
    const backdrop = pipeFrame(layout);
    const groundLane = [[0, 720]] as const;
    const coinLanes = [groundLane, [[93, 661]], [[255, 591]]] as const;
    const waveLanes = [groundLane, layout.mid, layout.high] as const;
    const count = [
        "",
        T.tbOne,
        T.tbTwo,
        T.tbThree,
        T.tbFour,
        T.tbFive,
        T.tbSix,
        T.tbSeven,
        T.tbEight,
        T.tbNine,
        T.tbTen,
      ],
      calls = [T.tbShell, T.tbCrab, T.tbFly, T.tbSpike, T.tbGhost],
      titles = [T.tbP1, T.tbP2, T.tbP3, T.tbP4, T.tbP5, T.tbP6],
      praise = [T.tbGood, T.tbBetter, T.tbBest],
      rules = ["", T.tbLight, T.tbWater, T.tbDark, T.tbSlide, T.tbReverse],
      intensity = ["", T.tbSoft, T.tbStrong, T.tbQuake];
    type Pest = {
      w: Word;
      x: number;
      y: number;
      vx: number;
      vy: number;
      tier: number;
      kind: number;
      armor: boolean;
      stun: number;
      recoveryTurn: number;
      overhead: boolean;
      delay: number;
      dead: boolean;
      angry: boolean;
      solid: boolean;
      hop: number;
      last: boolean;
      sign: number;
      marked: boolean;
      flash: number;
    };
    const P = { x: 360, y: ground, vy: 0, v: 0, face: 1, inv: 0 },
      pal = {
        on: false,
        x: 60,
        y: ground,
        vy: 0,
        rescue: false,
        hold: false,
        thrown: 0,
        saved: 0,
      };
    let rd: Round,
      en: Pest[] = [],
      phase = 0,
      chapter = 0,
      waveLabel = "",
      rule = 0,
      age = 0,
      clock = 0,
      bot = false,
      answered = false,
      cleared = 0,
      score = 0,
      restore = 10000,
      charges = 3,
      bank = 0,
      slow = 0,
      shockAt = 0,
      shockX = 0,
      shockRadius = 0,
      star = -1,
      heat = 0,
      perkTime = 0,
      ice = 0,
      gust = 0,
      wind = 1,
      fire = -1,
      fireAge = 0,
      fireY = 0,
      hazard = 0,
      next = 0,
      warning = false,
      fall = 0,
      shard = 0,
      bonus = 0,
      coins = 0,
      bonusCount = 0,
      coinBeat = 0,
      coinCalled = 0,
      prize = false,
      rest = 0,
      juggles = 0,
      cool = 0,
      ride = 0,
      call = "",
      caption = 0,
      quiet = 0,
      priority = 0,
      queued = "",
      queueFor = 0,
      queueWeight = 0,
      nextCount = 0,
      lastCount = 0,
      chainWait = 0,
      chain = 0,
      ricochet = 0,
      arc = 0,
      lineHit = 0,
      roll = 0,
      shell = -1,
      slideTime = 0,
      shield = false,
      first = true,
      finished = false,
      anticipate = false,
      awaiting = false,
      teamAt = 0,
      buffer = 0;
    let valveSpent = false,
      valveAnnounced = false,
      valveFlash = 0,
      valveShell = false;
    const recoveryClips = [T.tbThree, T.tbTwo, T.tbRise];
    const recoveryThresholds = [3, 2, 0.62];
    type RecoveryCue = {
      wave: Pest[];
      at: number;
      enemies: { enemy: Pest; turn: number }[];
    };
    const recoveryCues: (RecoveryCue | undefined)[] = [];
    const route = [90, 260, 445, 620, 500, 332, 165, 72],
      heights = [ground, ground, ledge, ledge, high, high, ledge, ground];
    const deck = (i: number) => (i === 0 ? ground : i === 1 ? ledge : high);
    function laneAt(i: number, x: number) {
      for (const span of waveLanes[i]) {
        if (x >= span[0] && x <= span[1]) return span;
      }
      return undefined;
    }
    function mouth(i: number, sign: number) {
      const spans = waveLanes[i];
      const span = sign > 0 ? spans[0] : spans[spans.length - 1];
      const inset = i === 2 ? 32 : 35;
      return sign > 0 ? span[0] + inset : span[1] - inset;
    }
    const floor = () => (rule === 2 ? ground - 46 : ground);
    function speak(s: string, weight = 1) {
      if (!s) return;
      if (caption <= 0 || weight >= priority) {
        call = s;
        caption = 1.35;
        priority = weight;
      }
      if (quiet <= 0 || weight >= 4) {
        ctx.say(s);
        quiet = 0.92;
        queued = "";
      } else if (
        weight >= 2 &&
        (!queued || queueFor <= 0 || weight >= queueWeight)
      ) {
        queueWeight = weight;
        queued = s;
        queueFor = 1.6;
      }
    }
    function recoveryWarning(e: Pest, step: number) {
      const current = recoveryCues[step];
      const entry = { enemy: e, turn: e.recoveryTurn };
      // One voice can cue a pack that is recovering together. Each member
      // retains its own timer and danger marker.
      if (current && current.wave === en && clock - current.at < 0.28) {
        current.enemies.push(entry);
        return;
      }
      const cue: RecoveryCue = { wave: en, at: clock, enemies: [entry] };
      recoveryCues[step] = cue;
      const valid = () => {
        if (cue.wave !== en || ctx.over || clock - cue.at > 1.05) return false;
        return cue.enemies.some(
          ({ enemy, turn }) =>
            !enemy.dead &&
            enemy.delay <= 0 &&
            turn === enemy.recoveryTurn &&
            (step === 2
              ? enemy.stun <= recoveryThresholds[step]
              : enemy.stun > recoveryThresholds[step + 1]),
        );
      };
      const say = ctx.say as (
        text: string,
        ended: () => void,
        valid: () => boolean,
      ) => void;
      say.call(ctx, recoveryClips[step], () => {}, valid);
    }
    function regain() {
      if (charges < 3) charges++;
      else bank = Math.min(3, bank + 1);
      ctx.sfx("win");
      ctx.fx.popup(360, 392, "+1 POW", "#ffdf69");
    }
    function points(n: number, x: number, y: number) {
      score += n;
      ctx.fx.popup(x, y, "+" + n, "#fff397");
      while (score >= restore) {
        restore += 10000;
        regain();
        speak(T.tbBig, 4);
      }
    }
    // Spread the six spoken chapters over the actual mission length.
    // Bonus runs stay between waves and never move the chapter on their own.
    const chapterAt = (wave: number) =>
      Math.min(
        titles.length - 1,
        Math.floor(
          ((wave - 1) * titles.length) / Math.max(ctx.goal, titles.length),
        ),
      );
    function spawn() {
      phase++;
      chapter = chapterAt(phase);
      waveLabel = titles[chapter] + "   ·   " + phase + "/" + ctx.goal;
      age = 0;
      answered = false;
      valveAnnounced = false;
      first = true;
      shield = false;
      star = -1;
      juggles = 0;
      nextCount = lastCount = chain = 0;
      anticipate = false;
      teamAt = 0;
      rule = (phase - 1 + course) % 6;
      ice = rule === 4 ? 12 : 0;
      const lead = phase === 1 ? 4.8 : 3.05;
      next = lead + (rank ? 3.1 : 5.9);
      hazard = (phase + course - 1) % 3;
      if (chapter === 5) {
        // The storm opens with a gust, then an ice front, then fire.
        hazard = 2;
        // Let players feel the headwind before the first valve opens.
        next = 1.95;
      }
      fire = -1;
      fall = gust = 0;
      warning = false;
      if (phase > 1 && (phase - 1) % 5 === 0) charges = 3;
      rd = ctx.round(phase < 3 && rank === 0 ? 2 : 3);
      quiet = 1.66;
      queued = "";
      caption = 1.7;
      priority = 1;
      call = titles[chapter];
      const mix = Math.min(5, phase + rank);
      en = rd.options.map((w, i) => {
        const sign = i % 2 ? -1 : 1,
          kind = (phase - 1 + i + course) % mix;
        // Spiked shells are physical obstacles. They cannot be a barefoot answer.
        return {
          w,
          kind: kind === 3 ? 0 : kind,
          marked: true,
          x: mouth(1, sign),
          y: ledge - 37,
          vx: sign * (99 + rank * 12 + phase * 2),
          vy: 0,
          tier: 1,
          armor: kind === 1,
          angry: false,
          solid: true,
          hop: 0,
          stun: 0,
          recoveryTurn: 0,
          overhead: false,
          delay: lead + i * (rank >= 2 ? 0.81 : 1.08),
          dead: false,
          last: false,
          sign,
          flash: 0,
        };
      });
      if (phase >= 4 || course >= 3 || en.length === 1)
        en.push({
          ...en[0],
          marked: false,
          kind: phase >= 4 || course >= 3 ? 3 : 0,
          armor: false,
          x: mouth(2, -1) - 6,
          tier: 2,
          y: high - 37,
          vx: -130,
          sign: -1,
          delay: lead + 1.2,
        });
      // Never turn a marked word into an unkickable spike. Its chapter
      // already sends a physical spike down a separate valve.
      if (chapter < 5 && chapter !== 3 && !en.some((e) => e.kind === chapter)) {
        const leadEnemy =
          en.find((e) => e.marked && e.w.id !== rd.target.id) ?? en[0];
        leadEnemy.kind = chapter;
        leadEnemy.armor = chapter === 1;
      }
      for (const e of en) {
        if (rule === 5) {
          // The lower valve lifts the arrival to its lane before contact is enabled.
          e.tier = 0;
          e.y = ground - 37;
        } else if (
          e.marked &&
          phase >= 3 &&
          (e.w.id !== rd.target.id || phase % 3 === course % 3)
        ) {
          e.tier = 2;
          e.x = mouth(2, e.sign);
          e.y = high - 37;
        }
      }
      pal.rescue = pal.hold = false;
      pal.y = floor();
      pal.vy = pal.thrown = 0;
      P.y = floor();
      P.vy = 0;
      P.inv = Math.max(1, P.inv);
    }
    const target = (e: Pest) => e.marked && e.w.id === rd.target.id;
    const active = (e: Pest) => !e.dead && e.delay <= 0;
    function flip(e: Pest, force = false) {
      if (!force && !e.solid) return;
      if (!force && e.armor) {
        e.armor = false;
        e.angry = true;
        e.vx *= -1.38;
        e.flash = 0.35;
        ctx.sfx("tick");
        speak(T.tbAngry, 3);
        return;
      }
      e.stun = force ? 5.4 : 5.2 - rank * 0.4;
      e.recoveryTurn++;
      e.vy = 0;
      e.solid = true;
      e.hop = 0;
      e.flash = 0.32;
      if (!valveSpent && !valveAnnounced && !answered && target(e)) {
        valveAnnounced = true;
        speak(valveCall, 2);
      }
      ctx.fx.burst(e.x, e.y, "#62f7ff", 14);
      ctx.sfx("pop");
      if (e.kind === 3 && e.tier === 0) {
        e.tier = 1;
        e.y = ledge - 37;
        if (!laneAt(1, e.x)) e.x = mouth(1, e.sign);
      }
    }
    function shock(cost: number, free = false) {
      if (bonus > 0 || rest > 0 || (!free && (cost > charges || !charges)))
        return;
      const radius = cost === 3 ? 760 : cost === 2 ? 345 : 185;
      let hit = 0;
      for (const e of en)
        if (!e.dead && (free || active(e)) && Math.abs(e.x - P.x) < radius) {
          e.delay = 0;
          flip(e, true);
          hit++;
        }
      if (!hit) return;
      if (!free) {
        charges -= cost;
        while (bank > 0 && charges < 3) {
          bank--;
          charges++;
        }
      }
      shockAt = 0.6;
      shockRadius = radius;
      shockX = P.x;
      P.inv = Math.max(P.inv, 1.3);
      if (cost === 3) slow = 2.1;
      speak(intensity[cost], 3);
      ctx.sfx("pop");
      ctx.fx.burst(P.x, P.y - 42, "#ffb139", 48);
    }
    onSurge(ctx, () => shock(3, true));
    function jump() {
      if (P.vy !== 0 || rest > 0 || ride > 0) return;
      if (pal.on && pal.hold && bonus <= 0) {
        pal.hold = false;
        pal.vy = -875;
        pal.thrown = 1.6;
        pal.x = P.x;
        pal.y = P.y - 66;
        speak(T.tbYou, 2);
      }
      P.vy = bonus > 0 ? -850 : -846;
      ctx.sfx("jump");
    }
    function hurt(x: number, y: number) {
      if (P.inv > 0) return;
      if (shield) {
        shield = false;
        ctx.sfx("flip");
        ctx.fx.burst(x, y, "#62faff", 28);
      } else ctx.hurt(x, y);
      P.inv = 2.5;
    }
    function launch(e: Pest, byPal = false) {
      if (e.kind === 3) {
        hurt(e.x, e.y);
        return;
      }
      if (e.marked && !answered && !target(e)) {
        ctx.answer(false, e.x, e.y, rd.target);
        P.inv = 2.5;
        e.stun = 0;
        e.overhead = false;
        e.delay = 1.55;
        e.tier = 1;
        e.y = ledge - 37;
        e.x = mouth(1, e.sign);
        e.vx = e.sign * Math.abs(e.vx);
        first = false;
        quiet = 1.65;
        queued = "";
        return;
      }
      const good = target(e) && !answered;
      valveShell = good && !byPal && !valveSpent;
      if (good) {
        answered = true;
        ctx.answer(true, e.x, e.y, rd.target);
        shield = first;
        P.inv = Math.max(P.inv, 4.8);
        if (e.overhead && !byPal) {
          const perk = layout.reward;
          ctx.extraCoins += perk.coins;
          charges = Math.min(3, charges + perk.charge);
          bank = Math.min(3, bank + perk.bank);
          heat = Math.max(heat, perk.heat);
          shield ||= perk.ward;
          if (perk.thaw) ice = 0;
          perkTime = 2.1;
          ctx.sfx("good");
          ctx.fx.burst(e.x, e.y - 24, layout.light, 68);
        }
        if (phase % 3 === 0) star = clamp(e.x + P.face * 84, 65, 655);
        for (const o of en) o.marked = false;
        ctx.setPrompt({ es: "↔ " + T.tbChain, say: T.tbChain });
      } else first = false;
      if (byPal) speak(T.tbMe, 2);
      const value =
        (good ? 1000 : 450) * (e.stun < 0.8 ? 2 : 1) * (1 + juggles);
      points(value, e.x, e.y - 60);
      ctx.fx.burst(e.x, e.y, "#ff9c38", 37);
      e.dead = true;
      chain = 1;
      ricochet = 0;
      shell = e.x;
      roll = (byPal ? Math.sign(360 - e.x) || 1 : P.face) * 630;
      slideTime = 2.45;
      ride = 0;
      nextCount = 1;
      lastCount = 1;
      chainWait = 0;
    }
    function feedValve() {
      valveSpent = true;
      valveFlash = 1.65;
      switch (course) {
        case 0: regain(); break;
        case 1: ctx.extraCoins += 5; break;
        case 2: slow = Math.max(slow, 3); break;
        case 3: bank = Math.min(3, bank + 1); break;
        case 4: shield = true; break;
        case 5: regain(); regain(); break;
        case 6: gust = 0; next += 5; break;
        case 7: ice = fall = 0; break;
        case 8: heat = Math.max(heat, 12); break;
        case 9:
          fire = -1;
          ice = fall = gust = 0;
          warning = false;
          next = Math.max(next, 7);
          break;
      }
      points(850, 360, 461);
      ctx.fx.burst(valveX, floor() - 40, layout.light, 64);
      ctx.fx.burst(valveX, floor() - 117, "#fff4b2", 27);
      ctx.sfx("win");
    }
    function rollShell(dt: number) {
      if (slideTime <= 0) {
        ride = 0;
        return;
      }
      slideTime -= dt;
      shell += roll * dt;
      if (shell < 24 || shell > 696) {
        shell = clamp(shell, 24, 696);
        if (valveShell && shell === valveX && ricochet === 0) feedValve();
        valveShell = false;
        if (ricochet >= 1 || ctx.held("down") || anticipate) {
          regain();
          slideTime = 0;
          ride = 0;
          ctx.fx.burst(shell, ground - 48, "#ffbf39", 25);
          return;
        }
        ricochet++;
        roll *= -0.94;
        ctx.sfx("tick");
        ctx.fx.burst(shell, ground - 38, "#ffd377", 20);
      }
      if (ride > 0) {
        P.x = shell;
        P.y = floor() - 52;
        P.vy = 0;
        ride -= dt;
      }
      for (const o of en)
        if (
          active(o) &&
          (o.tier === 0 || (ricochet > 0 && o.tier === 1)) &&
          Math.abs(o.x - shell) < 42 &&
          o.kind !== 3
        ) {
          if (o.tier === 1) {
            lineHit = o.x;
            arc = 0.25;
          }
          if (o.marked && !answered) {
            if (!o.stun) flip(o, true);
            continue;
          }
          if (!o.stun) {
            flip(o, true);
            o.vy = -240;
          }
          o.dead = true;
          chain++;
          points(500 * chain, o.x, o.y - 60);
          lastCount = chain;
          if (chain === 3) {
            regain();
            ctx.fx.popup(360, 453, T.tbChain, "#ffcd6c");
          }
          ctx.fx.burst(o.x, o.y, "#ff9d46", 38);
        }
    }
    function hazards(dt: number) {
      next -= dt;
      if (next <= 1.6 && !warning) {
        warning = true;
        shard = P.x;
        wind = P.x > 360 ? -1 : 1;
        speak(hazard === 0 ? T.tbFire : hazard === 1 ? T.tbIce : T.tbWind, 4);
        ctx.sfx("tick");
      }
      if (next <= 0) {
        if (hazard === 0) {
          fire = 735;
          fireAge = 0;
          ctx.sfx("pop");
        }
        if (hazard === 1) fall = 0.77;
        if (hazard === 2) gust = 2.35;
        hazard = chapter === 5 ? (hazard + 2) % 3 : (hazard + 1) % 3;
        next = chapter === 5 ? 5.6 - rank * 0.45 : 8 - rank * 0.75;
        warning = false;
      }
      if (fall > 0 && (fall -= dt) <= 0) {
        ice = 6;
        speak(T.tbSlide, 2);
        ctx.fx.burst(shard, ledge, "#a4ebff", 30);
      }
      if (fire >= 0) {
        fireAge += dt;
        fire -= (144 + fireAge * 46) * dt;
        fireY = floor() - 22 - Math.abs(Math.sin(fireAge * 4.9)) * 78;
        if (
          Math.abs(P.x - fire) < 36 &&
          Math.abs(P.y - (ctx.held("down") ? 18 : 36) - fireY) <
            (ctx.held("down") ? 32 : 47)
        )
          hurt(P.x, P.y - 30);
      }
      gust -= dt;
      ice -= dt;
    }
    function team(dt: number) {
      if (!pal.on) return;
      if (pal.rescue) {
        if (
          Math.abs(P.x - pal.x) < 58 &&
          (pal.y === floor() || P.y < floor() - 44)
        ) {
          pal.rescue = false;
          pal.saved++;
          pal.hold = true;
          speak(T.tbBest, 3);
          points(1350, P.x, P.y - 90);
          P.inv = Math.max(P.inv, 2);
          ctx.fx.burst(pal.x, pal.y, "#6dfcff", 32);
        }
        return;
      }
      if (pal.hold) {
        pal.x = P.x;
        pal.y = P.y - 67;
        return;
      }
      if (pal.thrown > 0) {
        pal.thrown -= dt;
        pal.vy += 1460 * dt;
        pal.y += pal.vy * dt;
        pal.x = clamp(pal.x + P.face * 120 * dt, 36, 684);
        for (const e of en)
          if (
            active(e) &&
            e.tier === 2 &&
            !e.stun &&
            Math.abs(e.x - pal.x) < 120 &&
            pal.y < high + 82
          )
            flip(e);
        if (pal.y >= floor()) {
          pal.y = floor();
          pal.thrown = 0;
        }
        return;
      }
      let nearby = 0;
      let pick: Pest | undefined;
      for (const e of en)
        if (active(e) && e.stun > 0 && e.tier === 0) {
          if (Math.abs(e.x - pal.x) < 150) nearby++;
          if (!e.marked && e.kind !== 3) pick = e;
        }
      if (nearby >= 2 && age > teamAt) {
        pal.rescue = true;
        pal.y = phase % 2 ? ledge : floor();
        teamAt = age + 6;
        speak(phase % 2 ? T.tbUp : T.tbDown, 4);
        return;
      }
      if (pick) {
        pal.x += clamp(pick.x - pal.x, -185 * dt, 185 * dt);
        if (Math.abs(pick.x - pal.x) < 33) launch(pick, true);
      } else {
        pal.x += clamp(P.x - pal.x, -154 * dt, 154 * dt);
        if (Math.abs(P.x - pal.x) < 36 && P.vy === 0) {
          pal.hold = true;
          speak(T.tbYou);
        }
      }
    }
    function moveEnemy(e: Pest, dt: number) {
      if (e.dead) return;
      if (e.delay > 0) {
        const prev = e.delay;
        e.delay -= dt;
        if (prev > 1.46 && e.delay <= 1.46)
          speak(calls[e.kind], target(e) ? 3 : 2);
        if (rule === 5 && e.tier === 0 && e.delay < 0.65)
          e.y =
            ground -
            37 -
            (ground - (e.marked && !target(e) ? high : ledge)) *
              Math.min(1, 1 - e.delay / 0.65);
        if (e.delay > 0) return;
        ctx.fx.burst(e.x, e.y, "#aaf9ff", 14);
        if (rule === 5 && e.tier === 0) {
          e.tier = e.marked && !target(e) ? 2 : 1;
          e.x = mouth(e.tier, e.sign);
          e.y = deck(e.tier) - 37;
        }
      }
      e.flash -= dt;
      if (gust > 0) e.x = clamp(e.x + wind * 138 * dt, 16, 704);
      if (e.stun > 0) {
        const old = e.stun;
        e.stun -= dt;
        for (let step = recoveryThresholds.length - 1; step >= 0; step--) {
          const at = recoveryThresholds[step];
          if (old > at && e.stun <= at) {
            ctx.sfx("tick");
            recoveryWarning(e, step);
            break;
          }
        }
        if (e.tier > 0) {
          e.vy += (rule === 1 ? 520 : 1820) * dt;
          e.y += e.vy * dt;
          if (
            e.kind === 3 &&
            (e.y >= floor() - 37 ||
              (e.tier === 2 && e.y >= ledge - 37 && laneAt(1, e.x)))
          ) {
            e.dead = true;
            points(800, e.x, e.y);
            ctx.fx.burst(e.x, e.y, "#ff7547", 43);
            ctx.sfx("pop");
            return;
          }
          if (e.y >= floor() - 37) {
            e.y = floor() - 37;
            e.tier = 0;
            e.vy = 0;
          }
        } else {
          e.vy += 1380 * dt;
          e.y = Math.min(floor() - 37, e.y + e.vy * dt);
          if (e.y >= floor() - 37) e.vy = 0;
        }
        if (e.stun <= 0) {
          e.stun = 0;
          e.overhead = false;
          e.vx = Math.sign(e.vx) * (e.last ? 310 : 184 + rank * 8);
          e.angry = true;
          e.flash = 0.56;
          if (Math.abs(e.x - P.x) < 46 && Math.abs(P.y - 37 - e.y) < 45)
            hurt(e.x, e.y);
        }
        return;
      }
      const beat = (age + e.sign * 0.43 + e.kind) % 2.6;
      e.hop = e.kind === 2 ? Math.max(0, Math.sin(beat * 4.3)) * 46 : 0;
      const solid =
        e.kind === 4 ? beat < 1.35 : e.kind !== 2 || (e.hop < 6 && beat > 1.05);
      if (e.kind === 4 && solid && !e.solid) speak(T.tbLaugh, 2);
      e.solid = solid;
      e.x += e.vx * dt;
      // An intact lower deck catches a fall. Through aligned gaps the shell
      // keeps falling and lands in the channel.
      if (e.tier > 0 && e.y >= deck(e.tier) - 37 && !laneAt(e.tier, e.x)) {
        const spans = waveLanes[e.tier];
        const outside = e.x < spans[0][0] || e.x > spans[spans.length - 1][1];
        e.tier--;
        e.vy = 0;
        if (outside && e.tier === 1)
          e.vx = Math.sign(360 - e.x) * Math.abs(e.vx);
      }
      const base = (e.tier ? deck(e.tier) : floor()) - 37;
      if (e.y < base) {
        e.vy += 1680 * dt;
        e.y = Math.min(base, e.y + e.vy * dt);
      }
      if (e.tier === 0 && (e.x < 20 || e.x > 700)) {
        e.sign = e.x > 360 ? 1 : -1;
        if (rule === 5) e.sign *= -1;
        e.tier = rule === 5 ? 1 : 2;
        e.x = mouth(e.tier, e.sign);
        e.y = deck(e.tier) - 37;
        e.vy = 0;
        e.vx = e.sign * Math.abs(e.vx);
        e.delay = 1.55;
        return;
      }
      if (
        (e.tier === 0 || P.y <= ledge + 16) &&
        e.solid &&
        Math.abs(e.x - P.x) < 42 &&
        Math.abs(P.y - 37 - e.y + e.hop) < 60
      ) {
        if (P.vy > 0 && P.y < e.y + 14) {
          flip(e);
          P.vy = -425;
        } else if (!P.inv) {
          hurt(P.x, P.y - 32);
          P.vy = -470;
        }
      }
    }
    function bump(i = 1) {
      const y = deck(i);
      const plate = laneAt(i, P.x);
      P.vy = 105;
      P.y = y + 88;
      ctx.sfx("tick");
      ctx.fx.burst(P.x, y + 9, layout.light, 12);
      for (const e of en) {
        if (!active(e) || Math.abs(e.x - P.x) > (heat > 0 ? 260 : 88)) continue;
        if (
          i === 1 &&
          e.stun &&
          e.last &&
          e.tier === 0 &&
          cool <= 0 &&
          juggles < 3
        ) {
          e.vy = -420;
          if (e.stun < 2.4) e.recoveryTurn++;
          e.stun = Math.max(2.4, e.stun);
          cool = 0.67;
          speak(praise[juggles++], 3);
          points(350 * juggles, e.x, e.y - 60);
          anticipate = true;
        } else if (
          !e.stun &&
          ((e.tier === i && laneAt(i, e.x) === plate) ||
            (heat > 0 && e.tier > i))
        ) {
          flip(e);
          if (e.stun > 0 && i === 2 && e.marked) e.overhead = true;
        }
      }
    }
    function drop() {
      if (bonus || (P.y !== ledge && P.y !== high) || P.vy !== 0) return false;
      P.y += 1;
      P.vy = 145;
      return true;
    }
    function movePlayer(dt: number, ax: number) {
      if (ride > 0) return;
      if (ax) P.face = ax;
      const slick = ice > 0 && !bonus;
      P.v +=
        (ax * (bonus ? 325 : rule === 2 ? 248 : 286) - P.v) *
        Math.min(1, dt * (slick ? 3.4 : 30));
      P.x = clamp(
        P.x + (P.v + (gust > 0 && !bonus ? wind * 118 : 0)) * dt,
        27,
        693,
      );
      const was = P.y;
      P.vy += (rule === 1 && !bonus ? 1420 : 1880) * dt;
      P.y += P.vy * dt;
      if (bonus > 0) {
        for (let i = 2; i >= 1; i--)
          if (
            bridge(i) &&
            P.vy >= 0 &&
            was <= deck(i) &&
            P.y >= deck(i) &&
            Math.abs(P.x - (i === 2 ? 423 : 377)) < (i === 2 ? 168 : 284)
          ) {
            P.y = deck(i);
            P.vy = 0;
            return;
          }
      } else {
        if (P.vy < 0 && !(fire > 0 && Math.abs(fire - P.x) < 142)) {
          for (let i = 1; i <= 2; i++) {
            const underside = deck(i) + 88;
            if (was >= underside && P.y < underside && laneAt(i, P.x)) {
              bump(i);
              return;
            }
          }
        }
        if (P.vy >= 0) {
          for (let i = 2; i >= 1; i--) {
            const top = deck(i);
            if (was <= top && P.y >= top && laneAt(i, P.x)) {
              P.y = top;
              P.vy = 0;
              return;
            }
          }
        }
      }
      if (P.y >= (bonus ? ground : floor())) {
        P.y = bonus ? ground : floor();
        P.vy = 0;
      }
    }
    function bridge(i: number) {
      return (20 - bonus + i * 1.6) % 5.8 < 5;
    }
    function race(dt: number, ax: number) {
      const old = bonus;
      coinBeat -= dt;
      // Give each recording room to finish. Running ahead is fine, but only
      // the pulsing numbered coin is live. Movement and the clock never stop.
      if (coinBeat <= 0 && coinCalled === coins) {
        coinCalled++;
        speak(count[coinCalled], 4);
        coinBeat = 0.95 * Math.max(1, ctx.speed * 0.87);
      }
      bonus = Math.max(0.001, bonus - dt);
      if (old > 5 && bonus <= 5) speak(T.tbClock, 2);
      if (old <= 4 && Math.ceil(old) !== Math.ceil(bonus))
        speak(count[Math.ceil(bonus)], 2);
      if (bot) {
        ax =
          Math.abs(P.x - route[coins]) > 12 ? Math.sign(route[coins] - P.x) : 0;
        if (
          !P.vy &&
          P.y > heights[coins] + 30 &&
          Math.abs(P.x - route[coins]) < 215
        )
          jump();
      }
      movePlayer(dt, ax);
      if (
        coinCalled > coins &&
        Math.abs(P.x - route[coins]) < 38 &&
        Math.abs(P.y - heights[coins]) < 43
      ) {
        ctx.extraCoins++;
        points(250, P.x, P.y - 68);
        ctx.sfx("good");
        ctx.fx.burst(P.x, P.y - 42, "#ffcc3f", 26);
        coins++;
      }

      if (bonus <= 0.001 || coins === 8) {
        if (coins === 8) {
          bank = Math.min(3, bank + Math.ceil(bonus / 7));
          points(Math.ceil(bonus) * 100, 360, 400);
          ctx.sfx("win");
        }
        bonus = 0;
        awaiting = true;
        rest = 1.45;
        anticipate = true;
        speak(titles[chapterAt(phase + 1)], 4);
      }
    }
    function steer() {
      let aim: Pest | undefined;
      for (const e of en)
        if (!e.dead && (!aim || target(e) || (answered && e.stun && !aim.stun)))
          aim = e;
      if (!aim) return 0;
      const dx = aim.x - P.x;
      if (P.y <= ledge && aim.y + 37 > P.y + 8) drop();
      if (aim.delay <= 0) {
        if (
          charges &&
          !aim.stun &&
          Math.abs(dx) < 155 &&
          aim.solid &&
          age > 2.4
        )
          shock(1);
        if (
          !aim.stun &&
          aim.tier > 0 &&
          P.y > deck(aim.tier) + 88 &&
          P.y < deck(aim.tier) + 230 &&
          Math.abs(dx) < 70 &&
          laneAt(aim.tier, P.x) === laneAt(aim.tier, aim.x) &&
          laneAt(aim.tier, P.x)
        )
          jump();
        if (!aim.stun && !aim.tier && Math.abs(dx) < 106) jump();
      }
      if (fire > P.x && fire - P.x < 115) jump();
      const d =
        dx +
        (aim.stun || aim.delay > 0 ? 0 : aim.vx * 0.11) -
        P.v * (ice > 0 ? 0.24 : 0.02);
      return Math.abs(d) > 10 ? Math.sign(d) : 0;
    }
    // Reserve rectangular space for each live word before placing the pipe puffs.
    const cardX = new Float32Array(3),
      cardY = new Float32Array(3);
    let cardCount = 0;
    function room(x: number, y: number, dx: number, dy: number) {
      for (let i = 0; i < cardCount; i++)
        if (Math.abs(cardX[i] - x) < dx && Math.abs(cardY[i] - y) < dy)
          return false;
      return true;
    }
    function elevated(e: Pest) {
      return (
        e.y -
        e.hop +
        (rule === 2 && !e.tier ? Math.sin(clock * 6 + e.x * 0.02) * 6 : 0)
      );
    }
    let surface: CanvasRenderingContext2D;
    const labelStyle = { size: 23, color: "#fff", stroke: "#06112b", sw: 5 };
    function label(s: string, x: number, y: number, size = 23, color = "#fff") {
      labelStyle.size = size;
      labelStyle.color = color;
      txt(surface, s, x, y, labelStyle);
    }
    const tile = { fill: "#fffcf1", fill2: "#d4e1f6", r: 13 },
      hintTile = { ...tile, glow: "#ffc446" };
    spawn();
    return {
      update(dt) {
        if (ctx.over || finished) return;
        clock += dt;
        chainWait -= dt;
        if (
          nextCount &&
          chainWait <= 0 &&
          nextCount <= lastCount &&
          quiet <= 0
        ) {
          speak(count[nextCount++], 3);
          chainWait = 0.84;
        } else if (
          nextCount === 4 &&
          lastCount === 3 &&
          chainWait <= 0 &&
          quiet <= 0
        ) {
          speak(T.tbChain, 2);
          nextCount = 0;
        }
        caption -= dt;
        quiet -= dt;
        queueFor -= dt;
        shockAt -= dt;
        arc -= dt;
        cool -= dt;
        perkTime -= dt;
        valveFlash -= dt;
        P.inv = Math.max(0, P.inv - dt);
        if (quiet <= 0 && queued && queueFor > 0) {
          ctx.say(queued);
          quiet = 0.96;
          queued = "";
        }
        let ax = Number(ctx.held("right")) - Number(ctx.held("left"));
        if (bonus) {
          race(dt, ax);
          return;
        }
        if (rest > 0) {
          rollShell(dt);
          if (star >= 0 && Math.abs(P.x - star) < 48) {
            heat = 15;
            star = -1;
            speak(T.tbForce, 3);
          }
          movePlayer(dt, ax);
          if ((rest -= dt) <= 0) {
            prize = false;
            slideTime = ride = 0;
            if (ctx.progress >= ctx.goal) {
              finished = true;
              ctx.finish(true);
            } else if (awaiting) {
              awaiting = false;
              spawn();
            } else if (phase % 5 === 0) {
              bonus = 20;
              coins = 0;
              bonusCount++;
              P.y = ground;
              P.vy = 0;
              P.v = 0;
              nextCount = lastCount = 0;
              speak(T.tbCoins, 4);
              coinBeat = 1.48;
              coinCalled = 0;
            } else spawn();
          }
          return;
        }
        age += dt;
        if (phase === 1 && age - dt < 1.67 && age >= 1.67) speak(titles[0], 3);
        const signal = phase === 1 ? 5.92 : 4.27;
        if (age - dt < signal && age >= signal)
          speak(rules[rule] || T.tbTeam, 3);
        slow -= dt;
        heat -= dt;
        buffer -= dt;
        if (bot) ax = steer();
        if (buffer > 0 && !P.vy) {
          jump();
          buffer = 0;
        }
        const step = slow > 0 ? dt * 0.44 : dt;
        hazards(step);
        movePlayer(dt, ax);
        rollShell(dt);
        team(dt);
        if (star >= 0 && Math.abs(P.x - star) < 42) {
          heat = 15;
          star = -1;
          speak(T.tbForce, 3);
          ctx.fx.burst(P.x, P.y - 40, "#ffbf29", 45);
        }
        let remaining = 0,
          one: Pest | undefined,
          pick: Pest | undefined;
        for (const e of en) {
          moveEnemy(e, step);
          if (e.dead) continue;
          remaining++;
          one = e;
          if (
            e.stun > 0 &&
            e.tier === 0 &&
            Math.abs(P.x - e.x) < 46 &&
            Math.abs(P.y - 37 - e.y) < 49 &&
            cool <= 0 &&
            (!pick || target(e) || pick.kind === 3)
          )
            pick = e;
        }
        if (remaining === 1 && one && !one.last && answered) {
          one.last = true;
          one.vx *= 2;
          speak(T.tbLast, 3);
        }
        if (pick) {
          if (pick.last && ctx.held("up") && juggles < 3 && laneAt(1, P.x))
            jump();
          else launch(pick);
        }
        if (remaining === 0 && answered) {
          cleared++;
          if (ctx.progress < ctx.goal && phase % 5 !== 0)
            speak(titles[chapterAt(phase + 1)], 3);
          rest = phase % 3 === 0 ? 1.7 : 1.08;
          prize = phase % 3 === 0;
          anticipate = true;
        }
      },
      dir(d) {
        if (d === "up") {
          buffer = 0.16;
          if (!P.vy) {
            jump();
            buffer = 0;
          }
        }
        if (d === "down" && !drop() && fire < 0 && !warning && slideTime <= 0)
          shock(Math.min(3, charges));
      },
      act: jump,
      hint() {
        ctx.say(answered ? T.tbChain : rd.target.es);
      },
      solve() {
        bot = true;
      },
      down(p) {
        if (prize && p.y >= 380 && p.y < 459) {
          if (p.x < 360) regain();
          else ctx.extraCoins += 3;
          prize = false;
          return;
        }
        if (bonus) return;
        if (p.y > 268 && p.y < 370) {
          if (p.x > 525) {
            pal.on = !pal.on;
            pal.x = P.x;
            pal.y = P.y;
            pal.hold = pal.on;
            pal.rescue = false;
            pal.thrown = 0;
            ctx.sfx("flip");
          } else if (p.x < 180) {
            if (slideTime > 0 && Math.abs(shell - P.x) < 208) ride = 0.55;
            else jump();
          } else shock(p.x < 329 ? 1 : p.x < 425 ? 2 : 3);
        }
      },
      dbg: () => ({
        x: P.x,
        y: P.y,
        decks: waveLanes,
        phase,
        chapter,
        waveLabel,
        storm: chapter === 5,
        rule,
        age,
        target: rd.target.es,
        answered,
        cleared,
        score,
        charges,
        bank,
        coins,
        bonus,
        bonusCount,
        coinCalled,
        shield,
        slow,
        ice,
        gust,
        fire,
        fall,
        star,
        heat,
        chain,
        ride,
        slideTime,
        juggles,
        shell,
        valve,
        valveSpent,
        valveShell,
        valveFlash,
        call,
        pal: { ...pal },
        en: en.map((e) => ({ ...e, w: e.w.es })),
      }),
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        const night = rule === 3 && !bonus && age % 5 < 3.7;
        slab(g, 0, 350, 720, 650, "#071633a8", 0);
        if (backdrop && !bonus) g.drawImage(backdrop, 0, 365);
        if (night) slab(g, 0, 450, 720, 474, "#02071aab", 0);
        if (chapter === 5 && !bonus) {
          const draft = gust > 0 ? wind * 19 : 6;
          for (let i = 0; i < 44; i++) {
            const x = ((i * 211 + clock * 64 + 720) % 760) - 20;
            const y = 374 + ((i * 67 + clock * (460 + (i % 5) * 40)) % 552);
            line(
              g,
              x,
              y,
              x + draft,
              y + 21,
              night ? "#7fa6ca36" : "#a5dfff64",
              2,
            );
          }
        }
        surface = g;
        for (let i = 0; i <= 2; i++) {
          const y = deck(i);
          const spans = (bonus ? coinLanes : waveLanes)[i];
          g.save();
          if (bonus && i && !bridge(i)) g.globalAlpha = 0.16;
          for (const [x, end] of spans) {
            const w = end - x;
            slab(g, x, y, w, i ? 28 : 95, "#16203d", 8);
            slab(
              g,
              x,
              y,
              w,
              14,
              ice > 0 && !bonus ? "#8de8ff" : layout.steel,
              7,
            );
            line(
              g,
              x + 5,
              y + 2,
              end - 5,
              y + 2,
              ice > 0 ? "#ffffff" : layout.light,
              3,
            );
            if (i) {
              slab(g, x, y + 6, 10, 19, layout.steel, 3);
              slab(g, end - 10, y + 6, 10, 19, layout.steel, 3);
            }
            for (let j = x + 15; j < end; j += 48) {
              oval(g, j, y + 18, 4, 4, "#7290b3");
              if (ice > 0 && !bonus)
                line(
                  g,
                  j,
                  y + 7,
                  j - 8,
                  y + 26 + 9 * Math.sin(j),
                  "#a7edff",
                  5,
                );
            }
          }
          g.restore();
        }
        label(waveLabel + "   ·   " + score, 360, 232, 25, "#ffda89");
        if (bonus) {
          label(T.tbCoins + "   " + Math.ceil(bonus), 360, 309, 33);
          label(
            (coinCalled > coins ? count[coins + 1] : "♪") +
              "   " +
              (coins + 1) +
              "/8",
            360,
            399,
            39,
            "#ffdc47",
          );
          for (let i = coins; i < 8; i++) {
            const x = route[i],
              y = heights[i] - 41;
            if (i === coins && coinCalled > coins)
              ring(g, x, y, 36 + 4 * Math.sin(clock * 9), "#63ffde");
            oval(
              g,
              x,
              y,
              24,
              27,
              i === coins && coinCalled > coins ? "#ffbf20" : "#b88c46",
            );
            oval(
              g,
              x,
              y,
              19,
              22,
              i === coins && coinCalled > coins ? "#fff297" : "#d7b771",
            );
            label("" + (i + 1), x, y, 24);
          }
          runner(g, P.x, P.y, clock);
          return;
        }
        label(layout.name, 360, 260, 18, layout.light);
        slab(g, 19, 276, 149, 78, slideTime > 0 ? "#266a78" : "#253753", 18);
        label(slideTime > 0 ? "Ride ↗" : "↗  " + T.tbJump, 94, 315, 21);
        for (let i = 1; i <= 3; i++) {
          const x = 173 + i * 102;
          slab(
            g,
            x - 49,
            276,
            98,
            78,
            i <= charges ? "#a54829" : "#263750",
            14,
          );
          label(count[i], x, 298, 20, "#ffd383");
          label(intensity[i], x, 330, i === 3 ? 15 : 20);
        }
        slab(g, 541, 276, 158, 78, pal.on ? "#167763" : "#335479", 16);
        label(
          pal.rescue ? "SOS" : pal.on ? "Tú + yo" : "+ aliado",
          620,
          316,
          25,
        );
        label(
          "POW " +
            charges +
            (bank ? " +" + bank : "") +
            "   " +
            (heat > 0 ? T.tbForce + " " + Math.ceil(heat) : rules[rule]),
          360,
          373,
          20,
          "#8dfff3",
        );
        if (phase === 1 && age < 2.5)
          label("↑  Bump below    ·    ↔  Kick", 360, 409, 26, "#a5fdf8");
        else if (valveFlash > 0) {
          slab(g, 147, 385, 426, 48, "#193e4c", 14);
          label(valve.prize, 360, 409, 25, layout.light);
        }
        else if (perkTime > 0) {
          slab(g, 145, 386, 430, 50, "#13324d", 14);
          label(layout.reward.badge, 360, 410, 26, layout.light);
        } else if (prize) {
          slab(g, 176, 389, 370, 62, "#13324d", 16);
          label("+1 POW    |    +3 monedas", 360, 420, 24, "#ffe39a");
        } else if (caption > 0) label(call, 360, 410, 27, "#fff6a3");
        else
          label(
            answered
              ? "↔  " + T.tbChain
              : age < 4
                ? "↑   Bump   ·   ↔   Kick"
                : "♫  " + rd.target.es,
            360,
            410,
            25,
          );
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i <= 2; i++) {
            const y = deck(i) - 38,
              x = i ? mouth(i, -side) + side * 44 : side === 1 ? 697 : 23;
            let rattle = anticipate;
            for (const e of en)
              if (
                !e.dead &&
                e.tier === i &&
                e.sign === -side &&
                e.delay > 0 &&
                e.delay < 1.5
              )
                rattle = true;
            g.save();
            g.translate(x + (rattle ? 4 * Math.sin(clock * 50) : 0), y);
            g.scale(-side, 1);
            slab(g, -49, -30, 62, 60, i === 0 ? "#6b489a" : "#106457", 10);
            slab(g, -49, -20, 60, 9, "#7dded3", 4);
            slab(g, 1, -36, 23, 72, rattle ? "#f49738" : "#44af92", 6);
            oval(g, 21, 0, 8, 29, "#07162d");
            g.restore();
            if (i === 0 || rule === 5)
              label(rule === 5 ? "↑" : "↓", x, y, 25, "#ffde66");
          }
        }
        if ((!valveSpent && valveAnnounced) || valveFlash > 0) {
          const y = floor() - 44;
          ring(g, valveX, y, 30 + Math.sin(clock * 7) * 4, layout.light);
          if (valveFlash > 0) ring(g, valveX, y, 63 - valveFlash * 16, "#ffd579");
          slab(g, 207, 936, 306, 34, "#071735e8", 12);
          label(valveHint, 360, 954, 17, layout.light);
        }
        if (rule === 2) {
          slab(g, 0, 864, 720, 66, "#2799eaa1", 0);
          for (let i = 0; i <= 720; i += 28)
            oval(g, i, 867 + Math.sin(clock * 5 + i) * 4, 18, 6, "#95e7ff");
        }
        if (gust > 0)
          for (let i = 0; i < 14; i++) {
            const x = ((clock * 490 + i * 129) % 850) - 60,
              y = 491 + 29 * i;
            line(
              g,
              wind > 0 ? x : 720 - x,
              y,
              (wind > 0 ? x : 720 - x) + wind * 85,
              y - 5,
              "#c0eef0ad",
              4,
            );
          }
        if (warning)
          label(
            hazard === 0
              ? T.tbFire
              : hazard === 1
                ? T.tbIce
                : wind > 0
                  ? "→ " + T.tbWind
                  : "← " + T.tbWind,
            hazard === 0 ? 643 : clamp(shard, 100, 620),
            hazard === 0 ? 795 : 507,
            26,
            "#ff9877",
          );
        if (fall > 0) {
          const y = ledge - fall * 420;
          for (let i = 0; i < 10; i++)
            oval(g, shard, y - i * 7, 2 + i * 2, 9, "#c5f6ff");
        }
        if (fire >= 0)
          for (let i = 6; i >= 0; i--)
            oval(
              g,
              fire + i * 9,
              fireY + Math.sin(clock * 19 + i) * 4,
              22 - i * 2,
              22 - i * 2,
              i === 0 ? "#fff478" : phase % 2 ? "#ff6226" : "#53db8e",
            );
        if (shockAt > 0)
          ring(
            g,
            shockX,
            P.y,
            12 + shockRadius * (1 - shockAt / 0.6),
            "#ffdc60",
          );
        if (star >= 0) {
          for (let i = 0; i < 5; i++)
            line(
              g,
              star,
              ground - 48,
              star + Math.sin(clock + i * 1.257) * 33,
              ground - 48 + Math.cos(clock + i * 1.257) * 33,
              "#ffcd31",
              15,
            );
          oval(g, star, ground - 48, 13, 13, "#fffcc2");
        }
        if (arc > 0) {
          line(
            g,
            lineHit,
            floor() - 40,
            lineHit,
            ledge - 32,
            "#8be9ff",
            arc * 66,
          );
          ring(g, lineHit, ledge - 32, 20 + (1 - arc * 4) * 70, "#ffb348");
        }
        if (slideTime > 0) {
          for (let i = 5; i > 0; i--)
            oval(
              g,
              shell - Math.sign(roll) * i * 11,
              floor() - 31,
              25 - i * 3,
              20 - i * 2,
              "#87e2ef77",
            );
          beast(
            g,
            0,
            shell,
            floor() - 30,
            clock,
            1,
            false,
            false,
            false,
            0,
            true,
          );
        }
        cardCount = 0;
        for (const e of en) {
          if (!active(e) || !e.marked) continue;
          const y = Math.max(469, elevated(e) - 83);
          let x = clamp(e.x, 62, 658);
          if (!room(x, y, 123, 75)) {
            let best = Infinity;
            for (let candidate = 62; candidate <= 658; candidate += 4) {
              if (
                Math.abs(candidate - e.x) < best &&
                room(candidate, y, 123, 75)
              ) {
                x = candidate;
                best = Math.abs(x - e.x);
              }
            }
          }
          cardX[cardCount] = x;
          cardY[cardCount++] = y;
        }
        for (const e of en) {
          if (e.dead || e.delay > 1.55) continue;
          const ghost = e.delay > 0,
            y = elevated(e);
          beast(
            g,
            e.kind,
            e.x,
            y,
            clock,
            e.vx,
            e.angry || e.last,
            e.armor,
            ghost || !e.solid,
            e.stun,
            false,
            night && !ghost && e.stun <= 0 && !ctx.hintOn,
          );
          if (ghost) {
            // Keep the puff at the valve when the creature rises through a lane.
            let xx = clamp(e.x, 117, 603),
              yy = rule === 5 && e.tier === 0 ? 808 : y - 67;
            if (!room(xx, yy, 176, 56)) {
              let best = Infinity;
              for (let candidate = 117; candidate <= 603; candidate += 3)
                if (
                  Math.abs(candidate - e.x) < best &&
                  room(candidate, yy, 176, 56)
                ) {
                  xx = candidate;
                  best = Math.abs(xx - e.x);
                }
              if (best === Infinity) continue;
              line(g, e.x, y - 26, xx, yy, "#ffcb78", 2);
            }
            slab(g, xx - 111, yy - 16, 222, 31, "#071935e8", 15);
            label(calls[e.kind], xx, yy, 19, "#ffcf87");
            continue;
          }
          if (e.marked && !answered) {
            if (target(e))
              ring(g, e.x, y, 43, "#78ffe2", ctx.hintOn ? 1 : 0.44);
          }
          if (e.stun > 0) {
            ring(
              g,
              e.x,
              y,
              38,
              e.stun < 1 ? "#ff6750" : "#ffce55",
              Math.min(1, e.stun / 5),
            );
            label("" + Math.ceil(e.stun), e.x, y, 23);
          }
          const state =
            e.stun > 0
              ? e.stun <= recoveryThresholds[2]
                ? T.tbRise
                : e.stun < 1
                  ? T.tbDizzy
                  : T.tbSleep
              : e.kind === 4 && e.solid
                ? T.tbLaugh
                : e.angry
                  ? T.tbAngry
                  : e.kind === 3
                    ? "⚠"
                    : T.tbNormal;
          if (!night || e.stun || e.flash > 0)
            label(
              state,
              clamp(e.x, 56, 664),
              y + 26,
              17,
              e.stun ? "#a3fff1" : "#ffdca2",
            );
        }
        let slot = 0;
        for (const e of en) {
          if (!active(e) || !e.marked) continue;
          const x = cardX[slot],
            y = cardY[slot++];
          if (Math.abs(x - e.x) > 15)
            line(g, e.x, elevated(e) - 26, x, y, "#c0e5ff", 3);
          card(
            g,
            x - 59,
            y - 36,
            118,
            71,
            target(e) && ctx.hintOn ? hintTile : tile,
          );
          ctx.item(g, e.w, rd.mode, x, y, 33);
        }
        if (pal.on) {
          runner(g, pal.x, pal.y, clock, "#47dbcb");
          if (pal.rescue)
            label(
              pal.y === ledge ? T.tbUp : T.tbDown,
              clamp(pal.x, 154, 566),
              pal.y - 93,
              23,
              "#ffb074",
            );
        }
        if (P.inv <= 0 || Math.floor(clock * 12) % 2 === 0) {
          if (ctx.held("down") && !P.vy) {
            g.save();
            g.translate(0, P.y * 0.47);
            g.scale(1, 0.53);
            runner(g, P.x, P.y, clock);
            g.restore();
          } else runner(g, P.x, P.y, clock);
        }
        if (shield || P.inv > 0)
          ring(g, P.x, P.y - 39, 48, shield ? "#5bffec" : "#ffe78f");
      },
    };
  },
});

export { comando } from "./comando";
