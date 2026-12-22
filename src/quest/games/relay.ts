import { relayYard, yardBackdrop } from "./relayYards";
import { wordCards } from "./wordCards";
import { onInterrupt } from "./interrupt";
import { onSurge } from "./surge";
import { guided, cue } from "./coach";
import { thumbs, axes } from "./thumbs";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, line, oval, slab, ring, retain, type G } from "./field";
function label(g: G, s: string, x: number, y: number, n = 28, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + n + "px system-ui";
  g.fillText(s, x, y);
}

export const modulo: GameDef = {
  id: "modulo",
  mechanic: "horizontal-shooter-pod",
  name: { es: "Nave con Módulo", en: "Pod Fighter" },
  icon: "🚀",
  theme: "night",
  goal: 3,
  howto: {
    es: "Lanza el módulo por ranuras y protege el lado indicado.",
    en: "Launch through slots and shield the named side.",
  },
  make: (c) => guided(c, "modulo", () => thumbs(c, "modulo", passage(c, true))),
};
type Shot = Pt & { v: number; power: number; kit?: number; missile?: boolean };
const sides = [-1, 1] as const, rails = [206, 786] as const;
const engineColors = ["#6cfaff", "#ffb55b"];
function rocket(g: G, x: number, y: number, kit: number, t: number) {
  const tint = engineColors[kit];
  line(g, x - 12, y, x - 32 - 6 * Math.sin(t * 36), y, tint, 8);
  line(g, x - 10, y, x - 24, y, "#fff", 4);
  line(g, x - 11, y - (kit ? 7 : 13), x + 4, y, tint, 6);
  line(g, x - 11, y + (kit ? 7 : 13), x + 4, y, tint, 6);
  slab(g, x - 14, y - 7, 29, 14, "#192d50", 6);
  slab(g, x - 12, y - 5, 25, 8, "#b3d5ed", 4);
  line(g, x - 8, y - 3, x + 6, y - 3, "#ffffff", 3);
  oval(g, x + 12, y, 7, 6, tint);
  if (kit) {
    oval(g, x - 7, y + 7, 5, 5, "#5c3f23");
    oval(g, x + 6, y + 7, 5, 5, "#5c3f23");
  }
}
export function passage(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    total = 6 + Math.floor(l / 4),
    max = 59 + 3 * l;
  const yard = relayYard(l), backdrop = yardBackdrop(l), card = wordCards(c);
  let prizeFor = 0, extraWindow = 0;
  let x = 152,
    y = 510,
    tx = x,
    ty = y,
    side = 1,
    px = 220,
    py = y,
    flight = 0,
    t = 0,
    stage = 0,
    age = 0,
    unlocked = false,
    locks = 0,
    retries = 0,
    charge = 0,
    holding = false,
    gun = 0,
    shield = 3,
    immune = 0,
    hp = max,
    attack = 0,
    blasts = 0,
    blocks = 0,
    drag = false;
  const shots: Shot[] = [],
    orbs: Shot[] = [];
  const gate = () => 685 - age * 147,
    slot = () => stage % 2 === 0,
    center = () => yard.lanes[stage] ?? 495;
  // Closed shutters intercept forward ships. The rear waiting lane stays safe.
  const shutter = () => stage < total && !slot() && age < yard.clock;
  const width = () =>
    slot() && !unlocked
      ? 28
      : shutter()
        ? 12 + Math.max(0, 1 - age * 1.4) * 103
        : 119 -
          l * 2 -
          (slot()
            ? 0
            : (12 + l) * Math.sin(Math.max(0, age - yard.clock) * 2.7) ** 2);
  const gap = () => center() + (slot() ? 0 : yard.sweep * Math.sin(age * 1.67 + l));
  const sign = () =>
    shutter() || (slot() && !unlocked && phase())
      ? T.podWait
      : gap() < 510
        ? T.jetUp
        : T.jetDown;
  const eye = () => 510 + 156 * Math.sin(age * 1.37);
  const bits: Round["target"][] = [],
    counts = [T.chargeOne, T.chargeTwo, T.chargeThree],
    types = [T.guidedPod, T.earthPod];
  let code: Round | undefined,
    jet = -1,
    restore = -1,
    dropTime = 0,
    stageCode = -1,
    open = 0,
    launchMatch = false,
    vent = 0,
    rayVent = 0,
    reserve = 0,
    nextMissile = 0,
    fired = 0,
    vents = 0,
    kills = 0,
    offer = -1,
    announced = false,
    lastCount = 0,
    chain = 0,
    pierced = 0,
    called = false;
  const floor = (at: number) => 755 + 16 * Math.sin((at + t * 147) / 58);
  const outlet = () => Math.min(755, gap() + width() + 36);
  const need = () => 1 + (stage % 3);
  const phase = () => (stage === 0 ? 0 : Math.floor(age / 1.25) % 2);
  const symbol = () =>
    code &&
    (phase() ? code.options.find((w) => w !== code?.target) : code.target);
  const contact = (i: number) => ({
    x: x + 79 * Math.cos(t * 3 + i * Math.PI),
    y: y + 74 * Math.sin(t * 3 + i * Math.PI),
  });
  function dock() {
    flight = 0;
    px = x + side * 68;
    py = y;
  }
  function launch() {
    if (flight) {
      flight = -1;
      return;
    }
    launchMatch = !radio || symbol() === code?.target;
    flight = 1;
    px = x + 58;
    py = y;
    c.sfx("flip");
  }
  function swap() {
    side *= -1;
    if (flight) flight = -1;
    c.sfx("tick");
  }
  function release() {
    if (!holding) return;
    holding = false;
    const power = lastCount === need() ? 17 : charge >= 0.92 ? 12 : 1;
    lastCount = 0;
    if (power > 1) {
      blasts++;
      c.sfx("jump");
    }
    shots.push({ x: x + 28, y, v: 918, power, kit: jet });
    gun = 0.22;
    charge = 0;
  }
  const detach = onInterrupt(() => {
    holding = false;
    charge = 0;
  });
  function key(e: KeyboardEvent) {
    if (e.repeat || c.over) return;
    if (e.code === "KeyX" && e.type === "keydown") swap();
    if (e.code === "KeyZ") {
      if (e.type === "keydown") holding = true;
      else release();
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 86, 399);
    ty = clamp(p.y, 267, 772);
  }
  let repeat: Round | undefined;
  function hit(wall = false, graded = false) {
    if (wall) {
      retries++;
      repeat = call;
      if (!repeat) stageCode = -1;
      else if (code) {
        c.setPrompt({
          say: code.target.es,
          es: code.target.es,
          emoji: code.target.emoji,
        });
        c.say(code.target.es);
      }
      shots.length = 0;
      holding = false;
      charge = lastCount = 0;
      bits.length = 0;
      if (jet >= 0) restore = jet;
      jet = -1;
      reserve = 0;
      announced = false;
      dropTime = 4;
      chain = 0;
      issued = -1;
      call = undefined;
      if (!graded) c.hurt(x, y);
      age = 0;
      unlocked = false;
      orbs.length = 0;
      x = tx = 152;
      y = ty = 510;
      dock();
      shield = 3;
      attack = 0;
    } else if (immune > 0) return;
    else if (!--shield) {
      c.hurt(x, y);
      shield = 3;
    } else c.sfx("bad");
    immune = 1.37;
    c.fx.burst(x, y, "#fe945b", 14);
  }
  let call: Round | undefined,
    issued = -1;
  function surge() {
    if (!radio || stage === total) return;
    if (stage !== issued && age >= 1.35 && c.progress < c.goal) {
      issued = stage;
      if (repeat) {
        call = repeat;
        repeat = undefined;
        c.setPrompt({
          say: call.target.es,
          es: call.target.es,
          emoji: call.target.emoji,
        });
        c.say(call.target.es);
      } else call = c.round(2);
      called = false;
    }
    if (call && age > 2.65 && !called) {
      called = true;
      c.say(call.options[0] === call.target ? T.podBack : T.podFront);
    }
    if (!call || age < 4.52) return;
    const w = call.target,
      ok = !flight && call.options[side > 0 ? 1 : 0] === w;
    c.answer(ok, x, y, w, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      shield = 3;
      immune = 4;
      if (bits.length < 2) bits.push(w);
      blocks++;
      shots.push({ x, y, v: 960, power: 12, kit: jet });
      orbs.length = 0;
    } else {
      if (!c.over) hit(true, true);
    }
    call = undefined;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    age += dt;
    prizeFor -= dt;
    gun -= dt;
    immune -= dt;
    attack -= dt;
    const u = axes(c).x || +c.held("right") - +c.held("left"),
      v = axes(c).y || +c.held("down") - +c.held("up");
    if (u || v) steer({ x: x + u * 534 * dt, y: y + v * 534 * dt });
    const r = Math.min(1, (dt * 805) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (stageCode !== stage && radio) {
      stageCode = stage;
      const kit = restore >= 0 ? restore : stage === total ? 0 : stage % 2;
      cue(
        c,
        (stage === total ? "Eye" : slot() ? "Match gate" : "Wait") +
          " · " +
          types[kit],
      );
      code = c.round(2);
      if (stage < total && !slot()) c.say(T.podWait);
      offer = kit;
      announced = false;
      rayVent = vent = 0;
      dropTime = restore >= 0 ? 4 : 2.85;
    }
    if (stage < total && !slot() && age >= yard.clock && age - dt < yard.clock) {
      c.sfx("flip");
      c.fx.burst(gate(), gap(), "#53ffce", 15);
      if (radio && !call) c.say(sign());
    }
    open -= dt;
    dropTime -= dt;
    vent -= dt;
    rayVent -= dt;
    if (dropTime > 0) {
      if (!announced && age >= 0.76) {
        announced = true;
        c.say(types[restore >= 0 ? restore : offer]);
      }
      const at = 130 + dropTime * 176;
      for (let i = 0; i < 2; i++) {
        if (restore >= 0 && i !== restore) continue;
        if (Math.hypot(at - x, 410 + 213 * i - y) < 58) {
          const matched = i === (restore >= 0 ? restore : offer);
          jet = i;
          reserve = 5;
          nextMissile = 0.12;
          restore = -1;
          dropTime = 0;
          c.fx.burst(x, y, engineColors[i], matched ? 36 : 12);
          c.fx.popup(x, y - 54, types[i] + " ×5", engineColors[i]);
          c.sfx(matched ? "good" : "tick");
          break;
        }
      }
    }
    nextMissile -= dt;
    if (
      reserve &&
      jet >= 0 &&
      nextMissile <= 0 &&
      (stage < total || open > 0)
    ) {
      reserve--;
      fired++;
      nextMissile = 0.52;
      shots.push({
        x: x + 12,
        y: y + 19,
        v: jet ? 306 : 552,
        power: jet ? 3 : 5,
        kit: jet,
        missile: true,
      });
      c.sfx("flip");
    }
    if (!flight) dock();
    else if (flight === 1) {
      px += dt * 588;
      if (stage < total && slot() && !unlocked && Math.abs(px - gate()) < 45) {
        if (launchMatch && Math.abs(py - gap()) < 30) {
          locks++;
          unlocked = true;
          prizeFor = 2.1;
          switch (l) {
            case 1: shield = Math.min(3, shield + 1); break;
            case 2: immune = Math.max(immune, 1.8); break;
            case 3: if (jet >= 0) reserve = Math.max(reserve, 3); break;
            case 4: orbs.length = 0; break;
            case 5: shield = 3; if (jet >= 0) reserve = Math.max(reserve, 2); break;
            case 6: extraWindow = .7; break;
            case 7: immune = Math.max(immune, 2.3); shield = Math.min(3, shield + 1); break;
            case 8: if (jet >= 0) reserve = Math.max(reserve, 4); else shield = 3; break;
            case 9: orbs.length = 0; shield = 3; break;
            case 10: extraWindow = .42; shield = 3; if (jet >= 0) reserve = Math.max(reserve, 3); break;
          }
          c.sfx("good");
          c.fx.burst(px, py, "#59fff2", 17);
        } else flight = -1;
      }
      if (
        stage === total &&
        launchMatch &&
        px > 644 &&
        Math.abs(py - eye()) < 114 &&
        open <= 0
      ) {
        open = 2.45 + extraWindow;
        flight = -1;
        chain++;
        immune = 1.1;
        if (radio) {
          cue(c, "Hit the matching eye");
          code = c.round(2);
        }
        c.sfx("good");
      }
      if (px > 747) flight = -1;
    } else {
      const a = x + side * 68 - px,
        b = y - py,
        d = Math.hypot(a, b);
      if (d < dt * 900) dock();
      else {
        px += (a * dt * 900) / d;
        py += (b * dt * 900) / d;
      }
    }
    surge();
    if (c.over) return;
    if (stage < total) {
      if (
        Math.abs(x - gate()) < 61 &&
        ((slot() && !unlocked) || Math.abs(y - gap()) > width() - 29)
      ) {
        hit(true);
        return;
      }
      if (gate() < -61) {
        stage++;
        age = 0;
        unlocked = false;
        attack = 0;
        c.sfx("tick");
      }
    }
    if (holding) {
      charge = Math.min(1, charge + dt);
      const k = Math.min(3, Math.floor(charge * 3) + 1);
      if (k > lastCount) {
        lastCount = k;
        if (radio) c.say(counts[k - 1]);
      }
    } else if (gun <= 0) {
      gun = 0.182;
      shots.push({ x: x + 33, y, v: 896, power: 1, kit: jet });
    }
    if (attack <= 0) {
      attack = stage < total ? 2.15 : 1.13;
      const rear = stage < total && stage % 2 === 1;
      orbs.push({
        x: rear ? -8 : 713,
        y: stage === total ? eye() : y,
        v: rear ? 204 : -213,
        power: 1,
      });
      if (stage === total)
        for (const j of sides)
          orbs.push({ x: 635, y: eye() + j * 90, v: -244, power: 1 });
    }
    for (const a of orbs) {
      a.x += a.v * dt;
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = contact(i);
        if (Math.hypot(b.x - a.x, b.y - a.y) < 30) {
          bits.splice(i, 1);
          a.x = -200;
          blocks++;
          c.sfx("tick");
        }
      }
      if (Math.hypot(px - a.x, py - a.y) < 36) {
        a.x = -200;
        blocks++;
        c.sfx("tick");
        continue;
      }
      if (Math.hypot(x - a.x, y - a.y) < 39) {
        hit();
        a.x = -200;
      }
    }
    for (const s of shots) {
      s.x += s.v * dt;
      if (s.power > 1)
        for (const a of orbs)
          if (Math.hypot(a.x - s.x, a.y - s.y) < 36) {
            a.x = -200;
            pierced++;
            if (s.missile) {
              kills++;
              c.fx.burst(s.x, s.y, engineColors[s.kit!], 23);
            }
            if (pierced % 4 === 0) shield = 3;
          }
      if (s.missile && s.kit === 0) {
        let targetY = eye(),
          near = 800;
        if (stage < total) {
          targetY = gap();
          for (const a of orbs)
            if (a.x >= s.x - 16 && a.x < near) {
              near = a.x;
              targetY = a.y;
            }
        }
        s.y += clamp(targetY - s.y, -dt * 735, dt * 735);
      } else if (s.missile && s.kit === 1) {
        const distance = gate() - s.x;
        // Run along the moving floor and climb the lower wall to its vent.
        if (stage < total && distance < 48 && distance >= -6) {
          s.x = gate() - 40;
          s.y += clamp(outlet() - s.y, -dt * 790, dt * 790);
          if (Math.abs(s.y - outlet()) < 14) {
            if (vent <= 0) {
              vents++;
              vent = 3;
              shield = 3;
              immune = Math.max(immune, 2.1);
              c.fx.burst(s.x, s.y, engineColors[1], 32);
              c.sfx("good");
            }
            s.x = 866;
          }
          continue;
        }
        s.y += clamp(floor(s.x) - s.y, -dt * 980, dt * 980);
      } else if (s.kit === 0 && stage === total)
        s.y += clamp(eye() - s.y, -dt * 199, dt * 199);
      else if (s.kit === 1 && stage < total)
        s.y += clamp(gap() - s.y, -dt * 299, dt * 299);
      if (
        s.kit === 1 &&
        !s.missile &&
        stage < total &&
        rayVent <= 0 &&
        Math.abs(s.x - gate()) < 25 &&
        Math.abs(s.y - gap()) < 56
      ) {
        shield = 3;
        c.sfx("tick");
        rayVent = 4;
      }
      if (
        stage < total &&
        Math.abs(s.x - gate()) < 34 &&
        Math.abs(s.y - gap()) > 28
      )
        s.x = 866;
      if (
        (open > 0 || !radio) &&
        stage === total &&
        Math.abs(s.x - 582) < 44 &&
        Math.abs(s.y - eye()) < 57
      ) {
        hp -= s.power;
        s.x = 880;
        c.fx.burst(576, eye(), "#fff39c", 6);
        if (hp <= 0) {
          if (typeof window !== "undefined") {
            window.removeEventListener("keydown", key);
            window.removeEventListener("keyup", key);
          }
          c.finish(true);
          return;
        }
      }
    }
    retain(shots, (s) => s.x < 742);
    retain(orbs, (s) => s.x > -24 && s.x < 750);
  }
  function solve() {
    if (stage === total) {
      steer({ x: 274, y: 510 + 156 * Math.sin((age + 0.35) * 1.37) });
      if (side < 0) swap();
      if (!flight && open <= 0 && !phase()) launch();
      if (charge >= 0.94) release();
      else holding = true;
      return;
    }
    if (
      (call && age > 2.6
        ? call.options[0] === call.target
          ? -1
          : 1
        : slot()
          ? 1
          : -1) !== side
    )
      swap();
    steer({ x: 154, y: gap() });
    if (slot() && !phase() && !flight && !unlocked && Math.abs(y - gap()) < 18)
      launch();
  }
  function draw(g: G) {
    backdrop(g, t);
    const view = axes(c).wide,
      wake = 300 * (view - 1);
    g.save();
    g.scale(1 / view, 1);
    g.translate(wake, 0);
    for (let i = 0; i < 13 + Math.ceil((view - 1) * 10); i++) {
      const a =
        ((i * 82 + 1066 * view - ((147 * t) % (1066 * view))) % (1066 * view)) -
        90 -
        wake;
      for (const j of rails) {
        slab(g, a, j, 78, 48, "#40588b", 9);
        line(g, a + 10, j + 25, a + 58, j + 25, "#74e3eb", 6);
      }
      line(g, a, 296 + i * 34, a + 35, 296 + i * 34, "#45609d", 4);
    }
    if (stage < total) {
      const a = gate(),
        b = gap(),
        small = slot() && !unlocked,
        h = width();
      for (const j of sides) {
        slab(g, a - 31, j === -1 ? b - h - 620 : b + h, 62, 620, "#365486", 8);
        slab(
          g,
          a - 39,
          b + j * (h + 13) - 13,
          78,
          26,
          small || shutter() ? "#ffbf56" : "#5afaca",
          8,
        );
      }
      if (!slot()) {
        for (let j = -3; j <= 3; j++) {
          const tip = b + j * 85;
          if (Math.abs(tip - b) < h + 20) continue;
          line(
            g,
            a - 23,
            tip + 21,
            a + 23,
            tip - 21,
            shutter() ? "#ffa449" : "#52d7d7",
            9,
          );
        }
        if (shutter()) {
          const safe = 685 - 147 * yard.clock - 63;
          slab(g, 47, 285, safe - 47, 478, "#1bd6ba32", 12);
          line(g, safe, 286, safe, 762, "#86ffe7", 4);
          label(g, "◀ " + (yard.clock - age).toFixed(1), 128, 329, 24, "#ffe69a");
          line(g, a, b - h, a, b + h, "#f75829", 15);
        }
      }
      if (a > 105) {
        const pos = clamp(a - 40, 130, 570);
        slab(g, pos - 93, 234, 186, 49, shutter() ? "#863733" : "#123859", 12);
        label(g, sign(), pos, 259, 24, shutter() ? "#ffe598" : "#b8fff3");
      }
      if (!slot()) {
        const v = outlet();
        ring(
          g,
          a - 31,
          v,
          19 + 3 * Math.sin(t * 9),
          vent > 0 ? "#69ffc7" : engineColors[1],
        );
        label(g, "+", a - 31, v, 27);
      }
      if (small) {
        if (code) {
          const word = symbol()!;
          card(g, word, code.mode, a, b - 78, 70, +(c.hintOn && word === code.target));
        }
        ring(g, a, b, 20, "#ffca68");
        line(g, 38, b, a - 35, b, "#ffc97477", 4);
      }
    } else {
      const b = eye();
      for (let i = 0; i < 9; i++)
        oval(g, 684 + 30 * Math.cos(i + t), 249 + 64 * i, 83, 44, "#694798");
      oval(g, 622, b, 84, 104, "#ad5e9c");
      oval(g, 594, b, 59, 59, "#3c244d");
      oval(g, 577, b, 36, 36, "#ffb967");
      if (code) {
        const word = symbol()!;
        card(g, word, code.mode, 589, b, 74, +(c.hintOn && word === code.target));
      }
      if (open > 0) ring(g, 594, b, 84, "#7afee5", open / 2.45);
      ring(g, 594, b, 69, "white", hp / max);
    }
    if (radio && stage < total && (!slot() || jet === 1)) {
      for (let k = -wake; k < 720 * view - wake; k += 32) {
        const h = floor(k) + 12;
        line(g, k, h, k + 32, floor(k + 32) + 12, "#ab7044", 6);
      }
    }
    if (dropTime > 0) {
      const at = 130 + 176 * dropTime;
      for (let i = 0; i < 2; i++) {
        if (restore >= 0 && i !== restore) continue;
        const cy = 410 + 213 * i;
        oval(g, at, cy, 36, 36, "#071836");
        ring(g, at, cy, 33 + 2 * Math.sin(t * 8), engineColors[i]);
        rocket(g, at + 3, cy, i, t);
        slab(g, at - 67, cy + 36, 134, 32, "#08142b", 10);
        label(g, types[i], at, cy + 52, 23, engineColors[i]);
      }
    }
    for (const s of shots)
      if (s.missile) rocket(g, s.x, s.y, s.kit!, t);
      else
        line(
          g,
          s.x,
          s.y,
          s.x - 36,
          s.y,
          s.power > 1 ? "#fff68d" : "#73ffff",
          s.power > 1 ? 37 : 8,
        );
    for (const a of orbs) {
      oval(g, a.x, a.y, 14, 14, "#ff565d");
      oval(g, a.x, a.y, 7, 7, "#ffe17b");
    }
    for (let i = 0; i < bits.length; i++) {
      const b = contact(i);
      card(g, bits[i], "p2w", b.x, b.y, 60, +(c.hintOn && bits[i] === call?.target));
    }
    if (!flight) line(g, x, y, px, py, "#a0ffed", 8);
    oval(g, px, py, 20, 20, "#4bfbe0");
    oval(g, px, py, 11, 11, "#205089");
    for (const j of sides)
      line(g, x + 12, y, x - 26, y + 31 * j, "#73bde3", 17);
    oval(g, x, y, 45, 19, "#edf5ff");
    oval(g, x + 11, y - 6, 17, 11, "#23476b");
    if (immune > 0) ring(g, x, y, 47, "#baffff");
    if (charge > 0) ring(g, x, y, 54, "#ffee88", charge);
    g.restore();
    if (t < 2.35 || prizeFor > 0) {
      slab(g, 184, 223, 352, 44, "#182846db", 17);
      label(g, prizeFor > 0 ? yard.gift : yard.title, 360, 245, 23, yard.hues[2]);
    }
    slab(g, 0, 153, 720, 64, "#122543", 10);
    label(g, "⚑ " + stage + "/" + total, 138, 184);
    if (dropTime > 0 && (restore >= 0 || offer >= 0)) {
      const k = restore >= 0 ? restore : offer;
      label(g, "▶ " + types[k], 360, 184, 26, engineColors[k]);
    } else if (jet >= 0) {
      label(g, types[jet] + " ×" + reserve, 360, 184, 24, engineColors[jet]);
    } else label(g, "◇ " + blocks, 360, 184);
    label(g, "♥ ".repeat(shield), 584, 184, 23, "#ff9985");
    for (let i = 0; i < 3; i++)
      glass(g, i * 240 + 9, 855, 222, 128, "#264472", 25);
    label(g, flight ? "↶" : "● →", 120, 922, 43);
    if (call) {
      for (let i = 0; i < call.options.length; i++) {
        const a = 307 + 106 * i, word = call.options[i];
        card(g, word, call.mode, a, 921, 86, +(c.hintOn && word === call.target));
        if (!flight && i === +(side > 0)) ring(g, a, 921, 51, "#55ffd3");
      }
      slab(
        g,
        257,
        841,
        206 * Math.max(0, (4.52 - age) / 3.17),
        9,
        "#ffc876",
        4,
      );
    } else label(g, side > 0 ? "▶ ●" : "● ▶", 360, 922, 40);
    label(
      g,
      lastCount ? String(lastCount) : "ϟ " + need(),
      600,
      922,
      57,
      holding ? "#ffed91" : "#fff",
    );
  }
  onSurge(c, () => {
    orbs.length = 0;
    shield = 3;
    immune = 5;
  });
  return {
    draw,
    update,
    solve,
    act: launch,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    destroy() {
      detach();
      if (typeof window === "undefined") return;
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    },
    down(p: Pt) {
      drag = p.y < 846;
      if (drag) steer({ ...p, x: (p.x - 300) * axes(c).wide + 300 });
      else if (p.x < 240) launch();
      else if (p.x < 480) swap();
      else holding = true;
    },
    move(p: Pt) {
      if (drag && c.ptr.down)
        steer({ ...p, x: (p.x - 300) * axes(c).wide + 300 });
    },
    up() {
      drag = false;
      release();
    },
    dbg: () => ({
      t,
      yard: yard.title,
      x,
      y,
      stage,
      age,
      side,
      flight,
      gap: gap(),
      gate: gate(),
      closed: shutter(),
      width: width(),
      sign: sign(),
      code,
      call,
      shield,
      restore,
      bits,
      unlocked,
      locks,
      blocks,
      open,
      jet,
      offer,
      dropTime,
      reserve,
      fired,
      vents,
      kills,
      announced,
      pierced,
      chain,
      retries,
      charge,
      blasts,
      hp,
    }),
  };
}
