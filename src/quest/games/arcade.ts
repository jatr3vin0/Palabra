import { stage as glass } from "../stage";
import { art, floor } from "./paint";
import { navigate } from "./listening";
import { mission, tier, onSurge } from "./review";
import { actor, slab, line, oval, type G, ring } from "./field";
import { backdrop, txt } from "../draw";
import type { GameDef, GameCtx, Round } from "../engine";

export { vuelo } from "./glide";

/* 27 ─ RULETA: stop the wheel on the sector with your word ──────────────── */
export const ruleta: GameDef = {
  id: "ruleta",
  mechanic: "wheel-timing",
  name: { es: "La Ruleta", en: "The Wheel" },
  icon: "🎡",
  howto: {
    es: "Toca para parar la ruleta. Que la flecha señale la palabra correcta.",
    en: "Tap to stop the wheel. Make the arrow point at the right word.",
  },
  goal: 6,
  theme: "night",
  make(ctx) {
    const CX = 360,
      CY = 590,
      R = 270;
    let rd!: Round,
      ang = 0,
      spin = 3.1,
      state: "spin" | "stop" | "wait" = "spin",
      wait = 0,
      hit = -1;
    const N = 5,
      cols = ["#ff6b6b", "#ffd93d", "#4ecdc4", "#74b9ff", "#a29bfe"];
    const spawn = () => {
      rd = ctx.round(N);
      state = "spin";
      spin = (2.6 + Math.random() * 0.8) * ctx.speed;
      hit = -1;
    };
    spawn();
    const sector = () => {
      const a = (((-Math.PI / 2 - ang) % 6.2832) + 6.2832) % 6.2832;
      return Math.floor(a / (6.2832 / N));
    };
    return {
      update(dt) {
        if (ctx.over) return;
        if (state === "spin") ang += spin * dt;
        else if (state === "stop") {
          spin = Math.max(0, spin - 7 * dt);
          ang += spin * dt;
          if (spin < 0.05) {
            state = "wait";
            wait = 1;
            hit = sector();
            ctx.answer(rd.options[hit].id === rd.target.id, CX, CY - R - 20);
          }
        } else if (state === "wait") {
          wait -= dt;
          if (wait <= 0 && !ctx.over) spawn();
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        g.save();
        g.translate(CX, CY);
        g.rotate(ang);
        const seg = 6.2832 / N;
        for (let i = 0; i < N; i++) {
          g.fillStyle = cols[i];
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, R, i * seg, (i + 1) * seg);
          g.closePath();
          g.fill();
          g.strokeStyle = "#fff";
          g.lineWidth = 5;
          g.stroke();
        }
        g.restore();
        rd.options.forEach((w, i) => {
          const a = ang + (i + 0.5) * seg,
            x = CX + Math.cos(a) * R * 0.62,
            y = CY + Math.sin(a) * R * 0.62;
          ctx.item(g, w, rd.mode, x, y, 66, {
            hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0,
          });
        });
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(CX, CY, 34, 0, 6.283);
        g.fill();
        g.fillStyle = "#ff4757";
        g.beginPath();
        g.moveTo(CX - 26, CY - R - 34);
        g.lineTo(CX + 26, CY - R - 34);
        g.lineTo(CX, CY - R + 24);
        g.closePath();
        g.fill();
        g.strokeStyle = "#fff";
        g.lineWidth = 5;
        g.stroke();
        if (state === "spin")
          txt(g, "¡Toca para parar!", 360, 940, {
            size: 34,
            color: "#fff",
            stroke: "rgba(20,20,60,.8)",
            sw: 8,
          });
      },
      down() {
        if (state === "spin" && !ctx.over) state = "stop";
      },
      act() {
        if (state === "spin" && !ctx.over) state = "stop";
      },
      solve() {
        if (state !== "spin") return;
        const k = rd.options.findIndex((w) => w.id === rd.target.id);
        const mid = (k + 0.5) * (6.2832 / N),
          want = (((-Math.PI / 2 - mid - spin * 0.55 * 0.5) % 6.2832) + 6.2832) % 6.2832; // aim a little ahead: the wheel keeps sliding while it brakes
        if (Math.abs(((((ang - want + 3.1416) % 6.2832) + 6.2832) % 6.2832) - 3.1416) < 0.1) return { x: 360, y: 700 };
      },
    };
  },
};

export { ahorcado } from "./rope";

// Session-local replays stay independent of the learning save.
const laps = new Map<number, { time: number; trail: Int16Array }>();
export const carrera: GameDef = mission({
  id: "carrera",
  mechanic: "lane-race",
  name: { es: "La Gran Carrera", en: "The Great Race" },
  icon: "🏁",
  howto: {
    es: "Esquiva el tráfico. Recoge la gasolina correcta y llega primero.",
    en: "Dodge traffic. Pick up the named fuel and finish first.",
  },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    const rank = tier(ctx),
      lane = (i: number) => 150 + 210 * i;
    let rd = ctx.round(3),
      x = 360,
      aim = 1,
      y = 349,
      rival = 0,
      road = 0,
      boost = 0,
      guard = 0,
      gap = 0;
    let approach = 0;
    let lastFuel = -1,
      sameLane = 0;
    let block = 0,
      second = -1,
      barY = 550;
    const level = ctx.level;
    const circuit = Math.min(4, Math.floor((level - 1) / 2));
    const [land, surface, ...beside] = [
      ["meadow","asphalt","treetop","housetop","bush"],
      ["meadow","brick","lamp","housetop","r-windmill"],
      ["desert","earth","cactus","redrock","rock"],
      ["river","wood","r-turtle","rock","bush"],
      ["snow","snow","snowpine","icerock","housetop"],
      ["cave","castle","rock","barrel","lamp"],
      ["water","metal","lamp","barrel","r-windmill"],
      ["night","night","treetop","mushroom","lamp"],
      ["lava","dungeon","redrock","deadtree","pbfire"],
      ["clouds","marble","lamp","star","r-hillflag"],
    ][level - 1];
    const maxLives = ctx.lives;
    const lead = level === 1 ? 3.25 : 1.75;
    let impact = 0, repairs = 2, padLane = -1, slick = false;
    const lastLap = () => ctx.progress === ctx.goal - 1;
    const champion = () => level === 10 && ctx.progress >= ctx.goal - 3;
    const changing = () => second < 0 && split % 3 === 1;
    const [verge, asphalt, paint] = [
      ["#146653", "#27374c", "#65ffde"],
      ["#bd552b", "#563448", "#ffca56"],
      ["#5addff", "#273870", "#93f9ff"],
      ["#412679", "#181c46", "#f56bff"],
      ["#781947", "#25142d", "#ff8e5e"],
    ][circuit];
    let picked = -1,
      slip = 0,
      nitro = 0,
      blast = 0,
      skid = 0,
      pass = 0,
      tilt = 0,
      overtakes = 0;
    const rivalPaint = "#ee4272";
    let turboButton: HTMLButtonElement | null = null;
    let shown = -1;
    const soundAt = new Map<string, number>();
    function cue(key: Parameters<GameCtx["sfx"]>[0], vol = 0.46, ms = 160) {
      const now = performance.now();
      if (now - (soundAt.get(key) ?? -Infinity) < ms) return;
      soundAt.set(key, now);
      ctx.sfx(key, { pan: (x - 360) / 460, vol });
    }
    let queued = false;
    function ignite() {
      if (finish > 0) return;
      if (!nitro || blast > 0) {
        queued = true;
        cue("tick");
        return;
      }
      queued = false;
      blast = 2.2 + slip;
      if (picked >= 0) aim = picked;
      nitro--;
      boost = Math.max(boost, blast);
      guard = Math.max(guard, blast);
      slip = 0;
      ctx.sfx("jump");
      ctx.fx.burst(x, 828, paint, 34);
    }
    let steered = false;
    function barricades() {
      steered = false;
      picked = -1;
      approach = lead;
      slip = 0;
      block = (ctx.level + Math.floor(Math.random() * 3)) % 3;
      second = rank >= 2 ? (block + 1 + Math.floor(Math.random() * 2)) % 3 : -1;
      barY = 541 + (ctx.level % 4) * 11;
      // Turbo strips and jumps are independent of fuel. First show them in a clear lane.
      split = ctx.progress;
      sprint = level === 1 ? 0 : level === 2 ? 1 : level === 3 ? 0 :
        level === 4 ? 1 : level === 5 ? 2 : level === 6 ? 0 :
        level === 7 ? split % 2 : level === 8 ? 2 : 1 + (split + level) % 2;
      if (lastLap() && level >= 5) sprint = 2;
      slick = level >= 6 && (level === 6 ? split % 2 === 0 : split % 4 === 3);
      wet = level === 5 || level === 8 || slick;
      patrol = level >= 8 && split % 3 === 0 ? 1 : 0;
      if (circuit === 1 && ctx.progress % 2 === 0) {
        block = (ctx.progress + ctx.level) % 3;
        if (second === block) second = (block + 1) % 3;
      }
      if (circuit === 4 && split % 2) second = (block + 2) % 3;
      if (level === 7 || champion()) {
        block = split % 3;
        second = (block + 1) % 3;
      }
      padLane = second >= 0 ? 3 - block - second :
        changing() ? (block === 0 ? 2 : 0) : (block + (split % 2 ? 1 : 2)) % 3;
    }
    navigate(ctx, (word) => {
      const lane = rd.options.indexOf(word);
      if (lane < 0) return;
      if (picked !== lane) cue("servo", 0.35);
      // Picking a fuel lane ends the preview, keeping time to draft past traffic.
      approach = Math.min(approach, 0.75);
      picked = lane;
      steered = true;
      if (barY >= 750 || blast > 0) aim = lane;
      else if (approach > 0.46 && barY < 620) aim = block;
      else if (second >= 0) aim = 3 - block - second;
      else if (split % 3 === 1) aim = block === 0 ? 2 : 0;
      else aim = block === lane ? (lane + 1) % 3 : lane;
    });
    onSurge(ctx, () => {
      barY = 1100;
      boost = 4;
      guard = 3;
    });
    function car(g: G, X: number, Y: number, paint: string) {
      g.save();
      g.translate(X, Y);
      actor(g, 0); oval(g, 5, 12, 50, 82, "#0006"); g.restore();
      const rocket = paint === rivalPaint && champion();
      const body = rocket ? "rocketcar" : paint === rivalPaint ? (level === 5 || level === 8 ? "carblue" : "carred")
        : paint === "#a3b4ce" ? "truck" : paint === "#caedff" ? "carblue" : "caryellow";
      // The twin jet painting already points up. The wheeled cars point right.
      if (art(g, body, 0, 0, rocket ? 129 : body === "truck" ? 176 : 158,
          { rot: rocket ? 0 : -Math.PI / 2, wide: true })) {
        if (paint === "#51fae4") ring(g, 0, 0, 84, paint);
        g.restore();
        return;
      }
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 40 - 9, -50, 18, 35, "#111928", 5);
        slab(g, i * 40 - 9, 26, 18, 35, "#111928", 5);
      }
      slab(g, -42, -68, 84, 139, paint, 24);
      slab(g, -38, -57, 8, 105, "#ffffff4a", 4);
      slab(g, 29, -49, 10, 101, "#060a3444", 5);
      slab(g, -8, -67, 16, 131, "#fff4dd99", 3);
      slab(g, -46, 46, 92, 9, "#131d30", 4);
      if (paint === rivalPaint) {
        slab(g, -51, 52, 102, 12, "#271339", 4);
        slab(g, -6, -66, 12, 107, "#fff1ba", 2);
      }
      slab(g, -34, -33, 68, 79, "#122540", 18);
      slab(g, -30, -28, 60, 19, "#8ad9ee", 9);
      slab(g, -31, -3, 62, 28, paint, 6);
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 23 - 11, -62, 22, 10, "#fff5c3", 5);
        slab(g, i * 23 - 11, 54, 22, 8, "#fa404b", 4);
      }
      g.restore();
    }
    const best = laps.get(level),
      trail = new Int16Array(3600);

    let time = 0,
      damaged = 0,
      jump = 0,
      patrol = 0,
      sprint = 0,
      won = false;
    let fuel = 100,
      clock = 16,
      spin = 0,
      near = 0,
      draft = 0,
      distance = 0,
      behind = 0,
      wet = false,
      air = 0,
      split = 0,
      warning = false;

    barricades();
    const curve = [15, 24, 42, 38, 29, 34, 14, 36, 42, 41][level - 1];
    const bend = (Y: number) => Math.sin(road / 480 - Y / (circuit === 1 ? 210 : 390)) * curve;
    const fuelLine = () => 349 + (y - 349) * 0.69;
    // Between fuel calls weave through the same race. A clean pass earns
    // coins. Contact spoils that pass without draining the next fuel leg.
    let convoyY = 0, convoy = 0;
    const traffic = () => lane((level + convoy + split) % 3);
    const prize = () => lane((level + convoy + split + 1 + convoy % 2) % 3);
    const vehicleX = () =>
      lane(block) +
      (second < 0 && split % 3 === 1 ? Math.min(1, Math.max(0, (barY - 540) / 130)) * 210 * (block === 2 ? -1 : 1) : 0);
    const note = (s: string) => ctx.fx.popup(x, 764, s, "#ffef98");
    ctx.manualEnd = true;
    let finish = 0;
    return {
      update(dt) {
        if (impact > 0) { impact -= dt / ctx.speed; return; }
        if (finish > 0) {
          road += dt * 900;
          pass += dt * 440;
          if ((finish -= dt) <= 0) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (queued && nitro && blast <= 0) ignite();
        tilt += (Math.max(-1, Math.min(1, (lane(aim) - x) / 95)) - tilt) * Math.min(1, dt * 13);
        skid = Math.max(0, skid - dt);
        if (pass > 1.15 && pass - dt * 2 <= 1.15) cue("swoop", 0.5);
        pass = Math.max(0, pass - dt * 2);
        if (approach > 0 && Math.abs(x - lane(block)) < 84) {
          const was = slip;
          slip = Math.min(1, slip + dt * 1.55);
          if (was < 1 && slip === 1) {
            cue("engine", 0.43);
            ctx.fx.burst(x, 775, paint, 13);
          }
        }
        // Rolling approach: preview all lanes and steer before traffic can hit.
        if (approach > 0) {
          approach = Math.max(0, approach - dt);
          if (approach === 0) cue("engine", 0.5);
          road += dt * 180;
          x += Math.max(-dt * 625, Math.min(dt * 625, lane(aim) - x));
          return;
        }
        time += dt;
        blast = Math.max(0, blast - dt);
        trail[Math.floor(time * 15)] = Math.round(x);
        jump -= dt;
        const choosing = gap <= 0 && !steered && y >= 705;
        if (!ctx.cruising && !choosing) clock -= dt;
        spin -= dt;
        guard -= dt;
        boost -= dt;
        air -= dt;
        if (clock <= 0 || fuel <= 0) {
          // An empty tank or clock costs a heart and refills, so the race never stops with hearts left.
          clock = Math.max(clock, 12);
          fuel = Math.max(fuel, 60);
          guard = 1.4;
          ctx.hurt(x, 790);
          return;
        }

        const drift = Math.cos(road / 480 - 2) * (wet ? 24 : 12);
        const d = lane(aim) + drift - x;
        x +=
          Math.sign(d) *
          Math.min(Math.abs(d), dt * (spin > 0 ? 170 : wet ? 620 : 790));
        const speed = (spin > 0 ? 0.52 : boost > 0 ? 1.28 : 1);
        road += dt * 420 * speed;
        distance += dt * 210 * speed;
        if (!ctx.cruising && !choosing) fuel -= dt * (boost > 0 ? 1.5 : 3.7);
        behind += dt * (1.025 - speed - 0.09 * behind);
        rival = Math.min(1, (split + Math.max(0, (y - 195) / 590) + behind / 4) / ctx.goal);
        const step = dt * (107 + ctx.level * 1.6) * Math.min(1.12, speed);
        if (gap > 0) {
          if (ctx.cruising) {
            const old = convoyY;
            convoyY += dt * (290 + level * 8) * speed;
            if (old < 760 && convoyY >= 760) {
              if (Math.abs(x - prize()) < 88) {
                cue("coin");
                ctx.extraCoins++;
                boost = 1;
                ctx.fx.burst(x, 740, "#ffda49", 24);
              } else if (Math.abs(x - traffic()) < 88 && blast <= 0) {
                cue("brake");
                spin = .45;
                skid = .8;
                ctx.fx.burst(x, 740, "#ff784a", 24);
              }
            }
            if (convoyY > 1000) { convoy++; convoyY = 200; }
            return;
          }
          gap -= dt;
          if (gap <= 0) {
            const round = ctx.round(3);
            // Never let the same fuel lane carry a driver through the race.
            const options = round.options.slice();
            if (!round.sides && sameLane >= 2 && options[lastFuel] === round.target) {
              const other = (lastFuel + 1 + Math.floor(Math.random() * 2)) % 3;
              [options[lastFuel], options[other]] = [options[other], options[lastFuel]];
            }
            rd = { ...round, options };
            y = 349;
            barricades();
            warning = false;
            draft = 0;
          }
          return;
        }
        y += step;
        barY += step;
        const dx = Math.abs(x - vehicleX());
        if (barY >= 850 && barY - step < 850) cue(second >= 0 ? "train" : "swish", 0.35);
        if (barY >= 704 && barY - step < 704 && slip > 0.85 && (dx > 84 || blast > 0)) {
          // Pull out of the tow before contact to pass cleanly.
          boost = Math.max(boost, 1.35);
          clock += 0.55;
          ctx.extraCoins++;
          cue("pop");
          ctx.fx.burst(x, 790, paint, 18);
        }
        if (barY >= 660 && barY - step < 660 && Math.abs(x - lane(padLane)) < 86) {
          if (sprint === 1) {
            clock += 1.8;
            boost = 1.1;
            cue("jet");
            ctx.fx.burst(x, 808, paint, 15);
          }
          if (sprint === 2) {
            if (speed >= 1) {
              air = 1.35;
              jump = 1.35;
              cue("swoop");
              ctx.fx.burst(x, 790, "#fff7cc", 18);
            } else {
              clock -= 1.5;
              note("◷ −1.5");
            }
          }
        }
        if (slick && barY >= 670 && barY - step < 670 && Math.abs(x - lane(block)) < 58 && !blast) {
          spin = 0.32;
          cue("brake");
          ctx.fx.burst(x, 810, "#6c7191", 11);
        }
        if (patrol > 0 && barY >= 735 && barY - step < 735) {
          if (dx > 130) {
            patrol--;
            cue("coin");
            ctx.extraCoins++;
          } else {
            clock -= 0.6;
            cue("metal");
          }
        }
        if (!warning && barY > 520 && split % 3 === 1 && second < 0) {
          warning = true;
          cue("ratchet");
          note("⚠");
        }
        if (barY < 708 && dx < 75) {
          draft += dt;
          if (draft > 0.62 && boost <= 0) {
            boost = 1.3;
            cue("engine");
            ctx.fx.burst(x, 830, paint, 15);
            draft = 0;
          }
        } else if (barY < 708) draft = 0;
        if (barY >= 740 && barY - step < 740 && guard <= 0 && air <= 0) {
          const gapX = second < 0 ? dx : Math.min(dx, Math.abs(x - lane(second)));
          if (gapX < 86) {
            if (gapX < 58) {
              damaged++;
              impact = 0.065;
              ctx.hurt(x, 790);
              spin = 0.67;
              near = 0;
              boost = 0;
              guard = 1.4;
            } else {
              spin = 0.3;
              cue("metal");
              note("✶");
            }
            ctx.fx.burst(x, 757, "#ff682e", 36);
          } else if (gapX < 165) {
            near++;
            cue("swish");
            boost = 1.4;
            clock += 1;
            note("★ ×" + near);
            ctx.extraCoins++;
          }
        }
        // Starting the engine or holding a finger across the previous
        // finish line is not a fuel choice. Keep the car, clock and rival
        // running. A picture, steering input or down arrow picks a lane.
        if (!steered && y >= 510) {
          // Coast between the lanes after traffic. A driver already
          // aligned by chance can now steer into either adjacent lane.
          if (Number.isInteger(aim)) aim = aim === 2 ? 1.5 : .5;
          if (y >= 705) { y = 705; return; }
        }
        // A last-second touch must finish its lane change before fuel contact.
        if (y >= 785 && Math.abs(x - lane(picked >= 0 ? picked : aim)) >= 75) {
          y = 784;
          if (picked >= 0) aim = picked;
          return;
        }
        if (y >= 785) {
          const i = Math.round((x - 150) / 210);

          // A lane change at the line cannot throw away an ungraded word.
          if (Math.abs(x - lane(i)) >= 75) { y = 785; return; }
          {
            const ok = rd.options[i] === rd.target;
            ctx.answer(ok, x, 800);
            impact = 0.055;
            if (ok) {
              sameLane = i === lastFuel ? sameLane + 1 : 1;
              lastFuel = i;
              nitro = Math.min(3, nitro + 1);
              pass = 1.6;
              overtakes++;
              if (ctx.combo === 3 && repairs && ctx.lives < maxLives) {
                repairs--;
                ctx.lives++;
                (ctx as GameCtx & { pushHud?: () => void }).pushHud?.();
                ctx.fx.burst(x, 760, "#7bffab", 24);
                cue("power", 0.48);
              }
              boost = 2 + slip * 0.6;
              guard = 0.85;

              for (const offset of [-50, 50]) ctx.fx.burst(x + offset, 741, paint, 26);
              fuel = Math.min(100, fuel + 19);
              air = 0.45;
              if (ctx.progress % 2 === 0) {
                clock = Math.min(22, clock + 10);
                note("◷ +10");
                cue("clock");
              }
            } else {
              boost = 0;
              skid = 1.2;
              nitro = 0;
              blast = 0;
              queued = false;
              ctx.fx.burst(x, 778, "#ff7042", 55);
              // Keep enough fuel and time to reach the next time bonus after a spin.
              clock = Math.max(clock, 12);
              fuel = Math.max(fuel, 45);
              spin = 0.47;
              near = 0;
            }
          }
          if (ctx.progress >= ctx.goal) {
            finish = Math.abs(behind) < 0.6 ? 1.6 : 1;
            won = behind <= 0 && clock > 0 && fuel > 0;
            if (won) {
              ctx.extraCoins += 5; // beating the rival is the bonus, reaching the flag is the win
              if (!best || time < best.time) laps.set(level, { time, trail });
              cue("confetti");
              ctx.fx.confetti(720);
            }
            if (!won) cue("bell");
            for (let j = 0; j < 3; j++) ctx.fx.burst(138 + j * 220, 446 - (j % 2) * 89, paint, 27);
          }
          picked = -1;
          convoyY = 180;
          convoy = 0;
          gap = 0.8;
        }
      },
      draw(g) {
        if (shown !== nitro && typeof document !== "undefined") {
          turboButton ??= document.querySelector<HTMLButtonElement>(
            '#arcade-controls[data-game="carrera"] [data-dir="up"]',
          );
          if (turboButton) {
            turboButton.textContent = "»";
            turboButton.style.opacity = nitro ? "1" : ".4";
            turboButton.toggleAttribute("data-ready", nitro > 0);
            shown = nitro;
          }
        }
        const scroll = road + ctx.t * 156;
        g.fillStyle = verge;
        g.fillRect(0, 0, 720, 1000);
        const painted = floor(g, land, glass.l - 20, glass.t - 20, glass.r - glass.l + 40, glass.b - glass.t + 40, { size: 420, oy: scroll });
        if (painted) {
          for (let h = 0; h < (glass.wide ? 26 : 0); h++) {
            const Y = ((h * 131 + scroll) % 1300) - 140, side = h % 2, room = side ? glass.r - 740 : -20 - glass.l, X = side ? 756 + ((h * 97) % 100) * 0.01 * room : -36 - ((h * 97) % 100) * 0.01 * room;
            art(g, beside[h % 3], X, Y, 118 + (h % 4) * 16, { flip: !!(h & 2) });
          }
          g.save(); g.beginPath();
          for (let Y = glass.t - 20; Y <= glass.b + 30; Y += 25) g.lineTo(bend(Y) + 45, Y);
          for (let Y = glass.b + 30; Y >= glass.t - 20; Y -= 25) g.lineTo(bend(Y) + 675, Y);
          g.closePath(); g.clip(); floor(g, surface, 0, glass.t - 20, 720, glass.b - glass.t + 50, { size: 420, oy: scroll, dim: level === 1 ? 0 : level === 5 || level === 10 ? 0.48 : 0.28 }); g.restore();
        }
        // Sideways there is countryside on both sides of the road.
        if (glass.wide && !painted)
          for (let h = 0; h < 40; h++) {
            const Y = ((h * 131 + scroll) % 1240) - 100, side = h % 2, room = side ? glass.r - 712 : -8 - glass.l;
            const X = side ? 725 + ((h * 97) % 100) * 0.01 * room : -8 - ((h * 97) % 100) * 0.01 * room, z = 1 + (h % 3) * 0.3;
            oval(g, X + 10, Y + 14, 40 * z, 26 * z, "#0b2f2466");
            oval(g, X, Y, 38 * z, 30 * z, h % 4 ? "#2f8f56" : "#c98d3c");
            oval(g, X - 8, Y - 9, 22 * z, 16 * z, h % 4 ? "#57b873" : "#f0b95c");
          }
        // Draw the continuous curbs and lane dashes with fewer bands on straightaways.
        const dy = circuit === 1 || !painted ? 8 : 11;
        for (let Y = 0; Y < 1000; Y += dy) {
          const B = bend(Y),
            stripe = (scroll - Y + 1100) % 110;
          if (!painted) { g.fillStyle = asphalt; g.fillRect(B + 45, Y, 630, 9); }
          g.fillStyle = stripe < 55 ? "#fa6037" : "#fff5c9";
          g.fillRect(B + 29, Y, 16, dy+1);
          g.fillRect(B + 675, Y, 16, dy+1);
          if (stripe < 52) {
            g.fillStyle = "#dee6ef";
            g.fillRect(B + 252, Y, 7, dy+1);
            g.fillRect(B + 462, Y, 7, dy+1);
          }
        }
        // Near trees flash past on phones too. Shadows fall into the lane
        // before cars, warning paint and fuel medals are placed over them.
        if (painted && !glass.wide) {
          for (let k=0;k<10;k++) {
            const y=(k*127+scroll)%1270-135, right=k%2;
            const u=bend(y)+(right ? 706 : 14);
            oval(g,u+(right ? -16 : 26),y+38,90,39,"#061c3744");
            art(g,beside[k%3],u,y,122+17*(k%3),{flip:!!right});
          }
        }
        for (let h = 0; h < 24; h++) {
          const Y = (h * 49 + scroll * (blast ? 2.7 : 1)) % 1030;
          const X = bend(Y) + (h % 2 ? 62 : 658);
          line(g, X, Y, X, Y + (blast ? 89 : 20), paint, blast ? 10 : 5);
          if (h % 3 === 0) oval(g, X, Y, 12, 11, paint + "5a");
        }
        if (wet) {
          for (let h = 0; h < 13; h++) {
            const Y = (h * 83 + scroll) % 1080;
            oval(g, 66 + ((h * 213) % 562), Y, 31, 9, "#a9eaff21");
          }
        }
        if (wet) {
          g.fillStyle = "#a9dfff90";
          for (let j = 0; j < 60; j++) g.fillRect((j * 41) % 716, (road * 2 + j * 139) % 1000, 2, 23);
        }
        if (level === 6 || level === 8 || level === 9) {
          g.fillStyle = "#fff9b54d";
          g.beginPath();
          g.moveTo(x - 38, 750);
          g.lineTo(x - 150, 380);
          g.lineTo(x + 150, 380);
          g.lineTo(x + 38, 750);
          g.fill();
        }
        if (best && time < best.time && best.trail[Math.floor(time * 15)] > 0) {
          g.save();
          g.globalAlpha = 0.28;
          car(g, best.trail[Math.floor(time * 15)] + bend(695), 695, "#caedff");
          g.restore();
        }
        if (gap <= 0 && finish <= 0 && barY < 760) {
          const py = barY + 130;
          if (sprint) art(g, sprint === 1 ? "r-turbo" : "r-jumpramp", lane(padLane) + bend(py), py, 108, { wide: true });
          if (slick) art(g, "r-oil", lane(block) + bend(py), py, 92, { wide: true });
        }
        if (gap <= 0 && finish <= 0) {
          if (champion() && barY < 748) {
            const tail = vehicleX() + bend(barY);
            for (const side of [-1, 1]) oval(g, tail + side * 28, barY + 87, 10, 30 + 9 * Math.sin(road / 30), "#ffc641");
          }
          const leader = vehicleX() + bend(barY);
          if (barY < 737) {
            for (let j = 0; j < 4; j++) {
              const yy = barY + 88 + ((scroll * 0.63 + j * 40) % 160);
              if (yy > 805) continue;
              const col = slip >= 0.9 ? "#ffe97f" : paint;
              line(g, leader - 37, yy, leader, yy - 21, col, 7);
              line(g, leader + 37, yy, leader, yy - 21, col, 7);
            }
          }
          // The front bumper meets fuel before the body of the car can hide it.
          const fuelY = fuelLine();
          if (picked >= 0) {
            const dest = lane(picked) + bend(fuelY);
            const safe = lane(aim) + bend(744);
            g.save();
            g.strokeStyle = paint;
            g.lineWidth = 10;
            g.setLineDash([18, 16]);
            g.lineDashOffset = -scroll * 0.23;
            g.beginPath();
            g.moveTo(x + bend(800), 781);
            g.bezierCurveTo(safe, 700, safe, barY - 98, dest, fuelY);
            g.stroke();
            g.restore();
          }
          if (approach > 0) line(g, 80, 264, 80 + (560 * approach) / lead, 264, "#ffdf75", 6);
          const vx = vehicleX() + bend(barY);
          if (barY < 750 || Math.abs(x - vehicleX()) > 99) car(g, vx, barY, rivalPaint);
          else if (guard > 0) car(g, vx + (x < 360 ? 143 : -143), barY, rivalPaint);
          if (changing() && barY < 745 && Math.sin(ctx.t * 10) > 0)
            oval(g, vx + (block === 2 ? -39 : 39), barY + 53, 11, 11, "#ffb21b");
          if (second >= 0 && (barY < 750 || Math.abs(x - lane(second)) > 99))
            car(g, lane(second) + bend(barY), barY, "#a3b4ce");
        }
        if (patrol > 0) {
          const chase = vehicleX() + bend(barY);
          if (barY < 750) slab(g, chase - 35, barY + 29, 70, 15, Math.sin(ctx.t * 10) > 0 ? "#2972ff" : "#ff2529", 4);
        }
        if (gap > 0 && ctx.cruising && convoyY > 285) {
          const arc = bend(convoyY);
          car(g, traffic() + arc, convoyY, rivalPaint);
          if (convoyY < 760 && !art(g, "coin", prize() + arc, convoyY, 76))
            oval(g, prize() + arc, convoyY, 33, 33, "#ffda49");
        }
        if (pass > 0 && gap > 0) {
          // The rival falls back visibly as the fuel ignites.
          car(g, x + (x > 360 ? -170 : 170), 640 + (1.6 - pass) * 289, rivalPaint);
        }
        if (finish > 0) {
          const row = 864 - 340 * finish;
          for (let i = 0; i < 16; i++)
            for (let j = 0; j < 3; j++) {
              g.fillStyle = (i + j) % 2 ? "#fff" : "#111628";
              g.fillRect(48 + i * 39, row + j * 38, 40, 39);
            }
          art(g, "e-finish", 360, 314, 108);
          car(g, x + (x > 360 ? -173 : 173), won ? 905 : 601, rivalPaint);
          txt(g, won ? "★  ★  ★" : "★", 360, 426, { size: 84, color: "#ffdd67", stroke: "#171935", sw: 10 });
        }
        slab(g, 51, 198, 618, 48, "#061731eb", 17);
        txt(g, "◷ " + Math.ceil(clock), 124, 222, { size: 26, color: clock < 5 ? "#ff9c73" : "#fff" });
        line(g, 203, 222, 410, 222, "#536080", 13);
        line(g, 203, 222, 203 + 2.07 * fuel, 222, fuel < 32 ? "#ff7146" : paint, 13);
        txt(g, "⚑ " + ctx.progress + "/" + ctx.goal, 535, 222, { size: 25, color: "#fff" });
        for (let i = 0; i < 3; i++) slab(g, 610 + i * 13, 211, 9, 22, i < nitro ? paint : "#4f526e", 3);
        if (skid > 0)
          for (let i = 0; i < 11; i++)
            oval(g, x + 64 * Math.sin(i), 826 + ((i * 15) % 100), 15 + 9 * skid, 21, "#ffb77588");
        if (blast > 0) {
          for (let h = 0; h < 22; h++) {
            const xx = (h * 173) % 710;
            const yy = (h * 111 + scroll * 2) % 1190;
            line(g, xx, yy, xx, yy + 115, paint + "91", 4);
          }
        }
        g.save();
        g.translate(bend(800) + (impact > 0 ? 7 * Math.sin(ctx.t * 88) : 0), jump > 0 ? -47 * Math.sin(jump * 2.32) : 0);
        g.translate(x, 800);
        g.rotate(tilt * 0.28);
        g.translate(-x, -800);
        if (spin > 0) {
          g.translate(x, 800);
          g.rotate(spin * 9.4);
          g.translate(-x, -800);
        }
        if (air > 0) {
          g.translate(x, 800);
          g.scale(1.16, 1.16);
          g.translate(-x, -800);
        }
        if (boost > 0)
          for (let k = -1; k <= 1; k += 2) oval(g, x + k * 23, 898, 12, 45 + 9 * Math.sin(road / 46), "#7ef8ff");
        car(g, x, 800, guard > 0 ? "#51fae4" : "#ffc642");
        if (slip > 0) line(g, x - 47, 881, x - 47 + 94 * slip, 881, slip >= 1 ? "#ffde50" : paint, 9);
        g.restore();
        if (gap <= 0 && finish <= 0) {
          const fuelY = fuelLine();
          for (let i = 0; i < 3; i++) {
            const X = lane(i) + bend(fuelY),
              w = rd.options[i];
            if (!w) continue;
            if (!steered && y >= 705) ring(g, X, fuelY, 85 + 5 * Math.sin(ctx.t * 5), "#67f5ff");
            ctx.item(g, w, rd.mode, X, fuelY, 108, { box: 115, hl: +(ctx.hintOn && w === rd.target) });
          }
        }
        if (queued) ring(g, 622, 224, 25, paint);
        line(g, 230, 915, 230 + (260 * ctx.progress) / ctx.goal, 915, "#ffcf64", 9);
        line(g, 230, 930, 230 + 260 * rival, 930, "#fb5859", 9);
      },
      down(p) {
        if (p.y >= 930 && Math.floor(p.x/240) === 1) return;
        if (gap <= 0) steered = true;
        picked = -1;
        aim = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
      },
      move(p) {
        if (picked < 0 && ctx.ptr.down) {
          const next = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
          if (gap <= 0 && next !== aim) steered = true;
          aim = next;
        }
      },
      act() {
        ignite();
      },
      dir(d) {
        if (d === "up") {
          ignite();
        }
        if (gap <= 0 && d !== "up") steered = true;
        if (d === "left" || d === "right") picked = -1;
        if (d === "down") aim = Math.round(aim);
        if (d === "left") aim = Math.max(0, Math.ceil(aim) - 1);
        if (d === "right") aim = Math.min(2, Math.floor(aim) + 1);
      },
      hint() {
        ctx.sfx("flip");
      },
      dbg: () => ({ steered, fuelLanes: rd.options, aim, x, y, barY, rival, boost, split, block, second, gap, finish }),
      solve() {
        if (gap > 0) return;
        steered = true;
        let i = rd.options.indexOf(rd.target);
        if (barY < 750) {
          if (second >= 0) i = 3 - block - second;
          else if (split % 3 === 1) i = block === 0 ? 2 : 0;
          else if (i === block) i = (block + 1) % 3;
        }
        aim = i;
        return { x: lane(i), y: 800 };
      },
    };
  },
});
