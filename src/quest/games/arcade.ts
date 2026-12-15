import { horizon } from "./horizons";
import { stageIndex, mission, tier, onSurge } from "./review";
import { slab, line, oval, type G } from "./field";
import { backdrop, txt } from "../draw";
import type { GameDef, Round } from "../engine";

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
    const course = stageIndex(ctx), rank = tier(ctx),
      lane = (i: number) => 150 + 210 * i;
    let rd = ctx.round(3),
      x = 360,
      aim = 1,
      y = 200,
      rival = 0,
      road = 0,
      boost = 0,
      guard = 0,
      gap = 0;
    let block = 0,
      second = -1,
      barY = 550;
    function barricades() {
      block = Math.floor(Math.random() * 3);
      second = rank >= 2 || (course === 2 && block === 1) ? (block + 1 + Math.floor(Math.random() * 2)) % 3 : -1;
      barY = 400 + rank * 20;
    }
    barricades();
    onSurge(ctx, () => {
      barY = 1100;
      boost = 4;
      guard = 3;
    });
    function car(g: G, X: number, Y: number, paint: string) {
      g.save();
      g.translate(X, Y);
      oval(g, 5, 12, 58, 78, "#0006");
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 40 - 9, -50, 18, 35, "#111928", 5);
        slab(g, i * 40 - 9, 26, 18, 35, "#111928", 5);
      }
      slab(g, -42, -68, 84, 139, paint, 24);
      slab(g, -34, -33, 68, 79, "#122540", 18);
      slab(g, -30, -28, 60, 19, "#8ad9ee", 9);
      slab(g, -31, -3, 62, 28, paint, 6);
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 23 - 11, -62, 22, 10, "#fff5c3", 5);
        slab(g, i * 23 - 11, 54, 22, 8, "#fa404b", 4);
      }
      g.restore();
    }
    const best = laps.get(ctx.goal),
      trail = new Int16Array(3600);
    const styles = ["ágil", "rápido", "fuerte"];
    const grounds = ["#134c49", "#cd8449", "#366269", "#121735"];
    let model = 0,
      time = 0,
      damaged = 0,
      jump = 0,
      shortcut = false,
      patrol = 0,
      ram = 0,
      sprint = 0,
      won = false;
    let fuel = 100,
      clock = 13,
      spin = 0,
      near = 0,
      draft = 0,
      distance = 0,
      behind = 0,
      wet = false,
      air = 0,
      split = 0,
      route = 0,
      warning = false;
    const stages = ["ciudad", "arena", "montaña", "noche"];
    const stage = () => (course + Math.min(3, Math.floor(distance / (ctx.goal * 180)))) % 4;
    const bend = (Y: number) => Math.sin(road / (480 - 13 * course) - Y / (390 - 15 * course)) * (26 + course * 1.8);
    const vehicleX = () =>
      lane(block) +
      (second < 0 && split % 3 === 1 ? Math.min(1, Math.max(0, (barY - 540) / 130)) * 210 * (block === 2 ? -1 : 1) : 0);
    const note = (s: string) => ctx.fx.popup(x, 699, s, "#ffef98");
    ctx.manualEnd = true;
    let finish = 0,
      focus = 0,
      nitro = 0,
      flood = 0,
      repair = 0,
      bends = 0;
    const turnName = ["← izquierda", "derecha →"];
    return {
      update(dt) {
        if (finish > 0) {
          if ((finish -= dt) <= 0) ctx.finish(won);
          return;
        }
        focus = Math.max(0, focus - dt);
        if (focus > 0) dt *= 0.57;
        time += dt;
        repair -= dt;
        bends -= dt;
        if (split >= ctx.goal - 2 && !finish) {
          flood = Math.min(1, flood + dt * (boost > 0 ? -0.09 : 0.13));
          flood = Math.max(0, flood);
          if (flood >= 1) {
            ctx.finish(false);
            return;
          }
        }
        trail[Math.floor(time * 15)] = Math.round(x);
        jump -= dt;
        ram -= dt;
        clock -= dt;
        spin -= dt;
        guard -= dt;
        boost -= dt;
        air -= dt;
        if (clock <= 0 || fuel <= 0) {
          ctx.finish(false);
          return;
        }
        wet = stage() === 2 || (split + course) % 5 === 3;
        const drift = Math.cos(road / 480 - 2) * (wet ? 24 : 12);
        const d = lane(aim) + drift + (bends > 0 ? Math.sin(road / 55) * 23 : 0) - x;
        x +=
          Math.sign(d) *
          Math.min(Math.abs(d), dt * (spin > 0 ? 170 : wet ? (model === 0 ? 620 : 505) : model === 0 ? 790 : 648));
        const speed = (spin > 0 ? 0.52 : boost > 0 ? 1.28 : 1) * (model === 1 ? 1.12 : 1);
        road += dt * 420 * speed;
        distance += dt * 210 * speed;
        fuel -= dt * (boost > 0 ? 1.5 : 3.7);
        behind += dt * (1.025 - speed - 0.09 * behind);
        rival = Math.min(1, (split + Math.max(0, (y - 195) / 590) + behind / 4) / ctx.goal);
        const step = dt * (170 + rank * 8) * speed;
        if (gap > 0) {
          gap -= dt;
          if (gap <= 0) {
            if (route === 1) rd = ctx.round(3);
            y = 195;
            barricades();
            if (route) split++;
            warning = false;
            if (split % 4 === 3) patrol = 2;
            sprint = split % 4 === 1 ? 1 : split % 4 === 2 ? 2 : 0;
            shortcut = false;
            draft = 0;
          }
          return;
        }
        y += step;
        barY += step;
        const dx = Math.abs(x - vehicleX());
        if (barY >= 622 && barY - step < 622) {
          if (sprint === 1 && x < 250) {
            shortcut = true;
            clock += 1.8;
            boost = 1.1;
            note("¡atajo!");
          }
          if (sprint === 2 && x > 465) {
            if (speed >= 1) {
              air = 1.35;
              jump = 1.35;
              note("¡salta!");
            } else {
              clock -= 1.5;
              note("puente −1.5 s");
            }
          }
        }
        if (split % 5 === 3 && barY >= 670 && barY - step < 670 && Math.abs(x - 360) < 58) {
          spin = 0.32;
          note("aceite");
        }
        if (patrol > 0 && barY >= 735 && barY - step < 735) {
          if (dx > 130) {
            patrol--;
            ctx.extraCoins++;
          } else {
            clock -= 0.6;
            note("¡alto!");
          }
        }
        if (!warning && barY > 457 && split % 3 === 1 && second < 0) {
          warning = true;
          ctx.sfx("tick");
          note(turnName[block === 2 ? 0 : 1]);
        }
        if (barY < 708 && dx < 75) {
          draft += dt;
          if (draft > 0.62 && boost <= 0) {
            boost = 1.3;
            note("viento");
            draft = 0;
          }
        } else if (barY < 708) draft = 0;
        if (barY >= 740 && barY - step < 740 && guard <= 0 && air <= 0) {
          const gapX = second < 0 ? dx : Math.min(dx, Math.abs(x - lane(second)));
          if (gapX < 86) {
            if (model === 2 && ram <= 0) {
              ram = 7;
              guard = 1;
              note("¡fuerte!");
            } else if (gapX < 58) {
              damaged++;
              bends = 3.2;
              nitro = 0;
              ctx.hurt(x, 790);
              spin = 0.67;
              near = 0;
              boost = 0;
              guard = 1.4;
            } else {
              bends = 2;
              spin = 0.3;
              note("roce");
            }
            ctx.fx.burst(x, 757, "#ff682e", 36);
          } else if (gapX < 165) {
            near++;
            nitro = Math.min(1, nitro + (gapX < 110 ? 0.6 : 0.33));
            if (gapX < 110) {
              focus = 1;
              ctx.fx.burst(x, 790, "#5eeaff", 25);
            }
            boost = 1.4;
            clock += 1;
            note("¡casi! ×" + near);
            ctx.extraCoins++;
          }
        }
        if (y >= 785) {
          const i = Math.round((x - 150) / 210);
          route = 0;
          if (Math.abs(x - lane(i)) < 75) {
            const ok = rd.options[i] === rd.target;
            ctx.answer(ok, x, 800);
            if (ok) {
              route = 1;
              if (split % 2 && damaged > 0) {
                repair = 1.5;
                bends = 0;
                damaged--;
                ctx.fx.popup(360, 466, "¡taller!", "#81ffce");
              }
              boost = 2;
              guard = 0.85;
              fuel = Math.min(100, fuel + 16);
              air = 0.45;
              if (ctx.progress % 2 === 0) {
                clock += 8;
                note("meta +8 s");
                ctx.sfx("win");
              }
            } else {
              boost = 0;
              spin = 0.47;
              near = 0;
            }
          }
          if (route && split + 1 >= ctx.goal) {
            finish = Math.abs(behind) < 0.6 ? 1.6 : 1;
            won = behind <= 0 && clock > 0 && fuel > 0;
            if (won) {
              if (!best || time < best.time) laps.set(ctx.goal, { time, trail });
              ctx.fx.confetti(720);
            }
            note(Math.abs(behind) < 0.6 ? "¡foto!" : won ? "¡meta!" : "segundo");
          }
          gap = 0.8;
        }
      },
      draw(g) {
        g.fillStyle = grounds[stage()];
        g.fillRect(0, 0, 720, 1000);
        horizon(g, ctx);
        for (let Y = 0; Y < 1000; Y += 8) {
          const B = bend(Y),
            stripe = (road - Y + 1100) % 110;
          g.fillStyle = wet ? "#344c63aa" : "#242e438c";
          g.fillRect(B + 45, Y, 630, 9);
          g.fillStyle = stripe < 55 ? "#fa6037" : "#fff5c9";
          g.fillRect(B + 29, Y, 16, 9);
          g.fillRect(B + 675, Y, 16, 9);
          if (stripe < 52) {
            g.fillStyle = "#dee6ef";
            g.fillRect(B + 252, Y, 7, 9);
            g.fillRect(B + 462, Y, 7, 9);
          }
        }
        if (wet) {
          g.fillStyle = "#a9dfff90";
          for (let j = 0; j < 60; j++) g.fillRect((j * 41) % 716, (road * 2 + j * 139) % 1000, 2, 23);
        }
        if (stage() === 3) {
          g.fillStyle = "#fff9b54d";
          g.beginPath();
          g.moveTo(x - 38, 750);
          g.lineTo(x - 150, 380);
          g.lineTo(x + 150, 380);
          g.lineTo(x + 38, 750);
          g.fill();
        }
        if (best && time < best.time) {
          g.save();
          g.globalAlpha = 0.28;
          car(g, best.trail[Math.floor(time * 15)], 695, "#caedff");
          g.restore();
        }
        if (gap <= 0 && finish <= 0 && barY < 760) {
          if (sprint === 1) {
            txt(g, shortcut ? "¡atajo!" : "← atajo", 149, barY + 138, {
              size: 24,
              color: "#fff",
              stroke: "#0c422b",
              sw: 6,
            });
            txt(g, "seguro →", 558, barY + 138, { size: 24, color: "#fff", stroke: "#123", sw: 6 });
          } else if (sprint === 2) {
            slab(g, 487, barY + 98, 156, 64, "#ffad53", 14);
            txt(g, "salta ↑", 565, barY + 130, { size: 23, color: "#18243e" });
          }
          if (split % 5 === 3) oval(g, 360, barY + 130, 55, 25, "#101221");
        }
        if (gap <= 0 && finish <= 0) {
          for (let i = 0; i < 3; i++) {
            const X = lane(i) + bend(y),
              w = rd.options[i];
            if (!w) continue;
            oval(g, X + 5, y + 11, 71, 68, "#0006");
            oval(g, X, y, 68, 68, ctx.hintOn && w === rd.target ? "#ffdc67" : "#22baba");
            oval(g, X, y, 60, 60, "#fff");
            ctx.item(g, w, rd.mode, X, y, 86);
          }
          const vx = vehicleX() + bend(barY);
          car(g, vx, barY, split % 3 === 2 ? "#fa4933" : "#8295ae");
          if (split % 3 === 0) slab(g, vx - 42, barY - 27, 84, 107, "#d0dbe6", 8);
          if(warning&&barY<650){
            txt(g,turnName[block===2?0:1],vx,barY-87,{size:22,color:"#ffe986",stroke:"#141b26",sw:6})
          }
          if (split % 3 === 1 && second < 0 && Math.sin(road / 20) > 0)
            oval(g, vx + (block === 2 ? -39 : 39), barY + 53, 11, 11, "#ffb21b");
          if (second >= 0) car(g, lane(second) + bend(barY), barY, "#f33a46");
        }
        if (patrol > 0) {
          car(g, 363 + 140 * Math.sin(road / 320), 973, "#e5e9f3");
          slab(g, 328 + 140 * Math.sin(road / 320), 911, 70, 15, Math.sin(road / 20) > 0 ? "#2972ff" : "#ff2529", 4);
        }
        if (finish > 0)
          txt(g, (won ? "¡primero!" : "segundo") + "   " + time.toFixed(1) + " s", 360, 520, {
            size: 42,
            color: "#fff",
            stroke: "#18223b",
            sw: 9,
          });
        slab(g, 51, 198, 618, 48, "#061731dd", 17);
        txt(
          g,
          (wet ? "lluvia" : stages[stage()]) +
            "   " +
            (behind < 0 ? "primero" : "segundo") +
            "   " +
            Math.ceil(clock) +
            " s    gasolina " +
            Math.ceil(fuel),
          360,
          222,
          { size: 22, color: "#fff" },
        );
        g.save();
        g.translate(bend(800), jump > 0 ? -47 * Math.sin(jump * 2.32) : 0);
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
          for (let k = -1; k <= 1; k += 2) oval(g, x + k * 23, 898, 12, 45 + 9 * Math.sin(road), "#7ef8ff");
        car(g, x, 800, guard > 0 ? "#51fae4" : "#ffc642");
        g.restore();
        if (split === 0) {
          for (let i = 0; i < 3; i++) {
            slab(g, 23 + i * 232, 900, 214, 85, model === i ? "#007f78" : "#101e34", 18);
            txt(g, styles[i], 130 + i * 232, 945, { size: 24, color: "#fff" });
          }
          return;
        }
        txt(
          g,
          "daño " +
            damaged +
            "    viento " +
            Math.floor(draft * 160) +
            "%" +
            (patrol ? "    ¡alto!" : "") +
            (best ? "   récord " + best.time.toFixed(1) : ""),
          360,
          280,
          { size: 21, color: "#fff", stroke: "#17253b", sw: 5 },
        );
        if (flood > 0) {
          g.fillStyle = "#0875bdb0";
          g.fillRect(0, 918 - flood * 155, 720, 220);
          for (let w = 0; w < 16; w++)
            oval(g, w * 48, 918 - flood * 155 + Math.sin(w + time * 6) * 7, 30, 10, "#79edff");
          txt(g, "¡inundación!", 360, 891, { size: 24, color: "#fff", stroke: "#154674", sw: 4 });
        }
        if (split && finish <= 0) {
          slab(g, 209, 853, 302, 52, "#0b183e", 20);
          if (nitro > 0.02) slab(g, 213, 857, 294 * nitro, 44, "#00acbb", 19);
          txt(g, repair > 0 ? "taller ✓" : nitro >= 1 ? "¡turbo!" : "nitro", 360, 881, { size: 24, color: "#fff" });
        }
        slab(g, 75, 914, 570, 65, "#0b163d", 17);
        line(g, 108, 934, 108 + (501 * (split + Math.max(0, (y - 195) / 590))) / ctx.goal, 934, "#ffcf64", 11);
        line(g, 108, 960, 108 + 501 * rival, 960, "#fb5859", 11);
        g.save();
        g.translate(108 + 501 * rival, 960);
        g.rotate(1.57);
        g.scale(0.35, 0.35);
        car(g, 0, 0, "#ff596a");
        g.restore();
      },
      down(p) {
        if (split && nitro >= 1 && p.y >= 840 && p.x > 195 && p.x < 525) {
          boost = 3.5;
          nitro = 0;
          air = 1.6;
          guard = 2;
          ctx.sfx("win");
          ctx.fx.burst(x, 835, "#3cffff", 38);
          return;
        }
        if (split === 0 && p.y >= 890) {
          model = Math.min(2, Math.floor(p.x / 240));
          return;
        }
        aim = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
      },
      move(p) {
        if (ctx.ptr.down) aim = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
      },
      dir(d) {
        if (d === "left") aim = Math.max(0, aim - 1);
        if (d === "right") aim = Math.min(2, aim + 1);
      },
      hint() {
        ctx.sfx("flip");
      },
      dbg: () => ({ gapText: behind>0&&split+1>=ctx.goal?"Behind by "+behind.toFixed(2):Math.max(0,ctx.goal-split)+" sectors left", aim, x, y, barY, rival, boost }),
      solve() {
        if (gap > 0) return;
        let i = rd.options.indexOf(rd.target);
        if (barY < 745) {
          if (second >= 0) i = 3 - block - second;
          else if (split % 3 === 1) i = block === 0 ? 2 : 0;
          else if (i === block) i = (block + 1) % 3;
        }
        return { x: lane(i), y: 800 };
      },
    };
  },
});
