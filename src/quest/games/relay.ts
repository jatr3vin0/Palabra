import { plinth, token } from "./relief";
// CONTRACT fixed: [] swappable: [three shield ports]
import { art, fill, floor, scene } from "./paint";
import { extra, stage as glass } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onInterrupt } from "./interrupt";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";

import { clamp } from "../draw";
import { line, oval, slab, ring, retain, type G } from "./field";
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
  goal: 8,
  howto: {
    es: "Lanza el módulo por ranuras y protege el lado indicado.",
    en: "Launch through slots and shield the named side.",
  },
  make: (c) => guided(c, "modulo", () => passage(c, true)),
};
type Shot = Pt & { v: number; power: number };
export function passage(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    maxLives = c.lives,
    max = 59 + 3 * l;
  // At the last station the eye guards the final word instead of following it.
  let total = c.goal - Number(l === 10), core = false, freeze = 0, repairs = 2;
  const [room, lining, sentry, drive] = [
    ["station", "metal", "alien1a", "gemblue"],
    ["deep", "water", "crab", "gemgreen"],
    ["space", "night", "mothship1", "gemviolet"],
    ["mine", "earth", "robot1", "gemorange"],
    ["peaks", "snow", "dragonblue", "icerock"],
    ["lab", "marble", "robot2", "gemred"],
    ["planet", "cave", "alien3b", "spaceshield"],
    ["cyber", "metal", "robotguard", "r-turbo"],
    ["volcano", "lava", "dragonred", "redrock"],
    ["palace", "castle", "dragonviolet", "gemyellow"],
  ][l - 1];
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
  const sector = Math.min(4, Math.floor((l - 1) / 2));
  const rail = ["#66ffee", "#ffa873", "#6cbaff", "#f7a6ff", "#ffdb60"][sector];
  const sky = ["#0b1b39", "#341c33", "#142555", "#29143a", "#191335"][sector];
  let intent = -1,
    tow = false,
    warp = 0,
    short = 0,
    finish = 0,
    aimEye = false,
    autoCharge = false,
    eyeQueued = false;
  const gate = () => (unlocked ? 599 - travel * 282 : 599),
    slot = () => l === 1 || (stage % 2 === 0 && l !== 2 && l !== 4 && l !== 8 && l !== 9),
    center = () => [379, 551, 665, 401, 514, 620, 349, 546][(stage + l - 1) % 8];
  const gap = () =>
    clamp(
      center() +
        (slot() ? 0 : 93 * Math.sin(age * 1.67 + l)) +
        (sector >= 2 ? 42 * Math.sin(age * 2.6) : 0) +
        (sector >= 4 ? 28 * Math.cos(age * 3.1) : 0),
      304,
      705,
    );
  const eye = () => 510 + 156 * Math.sin(age * 1.37);
  const bits: number[] = [];
  const remove = controls(c, "modulo", ["↑", "↓"]);
  let jet = -1,
    restore = -1,
    dropTime = 0,
    stageCode = -1,
    open = 0,
    launchMatch = false,
    vent = 0,
    lastCount = 0,
    chain = 0,
    pierced = 0,
    travel = 0;
  const need = () => 1 + (stage % 3);
  const phase = () => (stage === 0 ? 0 : Math.floor(age / 1.25) % 2);
  const port = (i: number) => 337 + i * 180;
  const contact = (i: number) => ({
    x: x + 79 * Math.cos(t * 3 + i * Math.PI),
    y: y + 74 * Math.sin(t * 3 + i * Math.PI),
  });
  const sounds = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], at = x, vol = 0.45, pitch = 0, ms = 145) {
    const now = performance.now();
    if (now - (sounds.get(key) ?? -Infinity) < ms) return;
    sounds.set(key, now);
    c.sfx(key, { vol, pitch, pan: clamp((at - 360) / 520, -1, 1) });
  }
  function dock() {
    flight = 0;
    px = x + side * 68;
    py = y;
  }
  let queuedLaunch = false;
  function launch() {
    if (call && intent < 0 && listen < 3.8) {
      queuedLaunch = true;
      cue("tick");
      return;
    }
    if (flight) {
      flight = -1;
      cue("swish", px);
      return;
    }
    launchMatch = !phase();
    flight = 1;
    px = x + 58;
    py = y;
    cue("swoop");
  }
  function trigger() {
    if (stage === total && (open > 0 || holding)) {
      if (holding) release();
      else holding = true;
    } else if (intent >= 0 && call) {
      c.fx.burst(px, py, rail, 7);
      cue("tick");
    } else launch();
  }
  function swap() {
    side *= -1;
    if (flight) flight = -1;
    cue("flip");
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
    shots.push({ x: x + 28, y, v: 918, power });
    gun = 0.22;
    charge = 0;
  }
  const detach = onInterrupt(() => {
    holding = false;
    charge = 0;
  });

  function steer(p: Pt) {
    tx = clamp(p.x, 86, 399);
    ty = clamp(p.y, 267, 772);
  }
  function hit(wall = false, rebound = false) {
    const hitX = x, hitY = y;
    if (wall) {
      retries++;
      stageCode = -1;
      bits.length = 0;
      restore = jet;
      jet = -1;
      dropTime = 4;
      chain = 0;
      travel = 0;
      c.hurt(x, y);
      age = 0;
      unlocked = c.progress > stage;
      orbs.length = 0;
      x = tx = 152;
      y = ty = 510;
      dock();
      shield = 3;
      attack = 0;
    } else if (immune > 0 || (call && !rebound)) return;
    else if (!--shield) {
      c.hurt(x, y);
      shield = 3;
    } else {
      effect(c, "guard", x, y);
      cue("guard");
    }
    freeze = 0.06;
    immune = 1.37;
    c.fx.burst(hitX, hitY, "#fe945b", 14);
  }
  let call: Round | undefined,
    listen = 0;
  function surge(dt: number) {
    if (!radio || stage >= total || unlocked) return;
    if (!call) {
      if (c.cruising || age < 0.65) return;
      call = c.round(3);
      orbs.length = 0;
      dock();
      intent = -1;
      queuedLaunch = false;
      shots.length = 0;
      listen = 0;
    }
    listen += dt;
    if (queuedLaunch && listen >= 3.8 && !flight) {
      queuedLaunch = false;
      launch();
    }
    if (intent >= 0 && !flight && Math.abs(port(intent) - y) < 17) launch();
    if ((intent < 0 && listen < 3.8) || flight !== 1 || px < gate() - 38) return;
    const i = call.options.findIndex((_, i) => Math.abs(port(i) - py) < 54);
    flight = -1;
    if (i < 0) {
      // A manual shot between the ports ricochets. No picture was selected.
      if (intent < 0) {
        cue("metal", gate(), 0.6);
        c.fx.burst(gate(), py, "#ff976f", 15);
        hit(false, true);
      }
      return;
    }
    if (intent >= 0 && intent !== i) return;
    tow = intent >= 0;
    intent = -1;
    const ok = call.options[i] === call.target;
    c.answer(ok, gate(), py);
    freeze = 0.055;
    call = undefined;
    if (ok) {
      if (c.combo === 3 && repairs && c.lives < maxLives) {
        repairs--;
        c.lives++;
        (c as GameCtx & { pushHud?: () => void }).pushHud?.();
        cue("power", x);
        c.fx.burst(x, y, "#caffaf", 22);
      }
      if (core) {
        finish = 1;
        stage = total;
        cue("boombig", 570, 0.86);
        cue("confetti", 500);
        for (let i = 0; i < 3; i++) c.fx.burst(570, port(i), rail, 41);
        return;
      }
      unlocked = true;
      warp = c.combo>=2?3.2:2.4;
      c.fx.burst(589, py, rail, 26);
      locks++;
      bits.length < 2 && bits.push(stage);
      blocks++;
      shield = 3;
      immune = 4;
      orbs.length = 0;
      travel = 0;
      shots.push({ x, y, v: 960, power: 12 });
    } else {
      age = 0;
      shield = 1;
      tow = false;
      short = 0.87;
      immune = 1.35;
      c.fx.burst(x, y, "#ff5359", 24);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    if (finish > 0) {
      finish -= dt;
      if (finish <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    short -= dt;
    warp -= dt;
    if (intent >= 0 && call) steer({ x: 154, y: port(intent) });
    if (unlocked && tow) steer({ x: 154 + 85 * Math.sin(travel * 1.29), y: gap() });
    if (aimEye && stage === total) steer({ x: 262, y: 510 + 156 * Math.sin((age + 0.36) * 1.37) });
    if (eyeQueued && aimEye && !phase() && !flight && open <= 0 && Math.abs(y - eye()) < 88) {
      eyeQueued = false;
      launch();
    }
    if (autoCharge && charge >= 0.94) {
      autoCharge = false;
      release();
    }

    age += dt;
    gun -= dt;
    immune -= dt;
    attack -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if ((u || v) && intent < 0) steer({ x: x + u * 534 * dt, y: y + v * 534 * dt });
    const r = Math.min(1, (dt * 805) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (stageCode !== stage && radio) {
      stageCode = stage;

      vent = 0;
      dropTime = restore >= 0 ? 4 : 2;
    }
    open -= dt;
    dropTime -= dt;
    vent -= dt;
    if (dropTime > 0 && stage < total && !core) {
      const at = 130 + dropTime * 176;
      for (const i of [0, 1]) {
        if (restore >= 0 && i !== restore) continue;
        if (Math.hypot(at - x, 410 + 213 * i - y) < 58) {
          jet = i;
          restore = -1;
          dropTime = 0;
          cue(i ? "power" : "gear");
          break;
        }
      }
    }
    if (!flight) dock();
    else if (flight === 1) {
      px += dt * (intent >= 0 ? 866 : 588);

      if (stage === total && launchMatch && px > 644 && Math.abs(py - eye()) < 114 && open <= 0) {
        open = 2.45;
        flight = -1;
        chain++;
        immune = 1.1;

        cue("gate", 580, 0.66);
      }
      if (px > 747) flight = -1;
    } else {
      const a = x + side * 68 - px,
        b = y - py,
        d = Math.hypot(a, b);
      if (d < dt * 900) { dock(); cue("lock", x, 0.34); }
      else {
        px += (a * dt * 900) / d;
        py += (b * dt * 900) / d;
      }
    }
    surge(dt);
    if (unlocked) travel += dt;
    if (c.over) return;
    if (stage < total) {
      if (unlocked && Math.abs(x - gate()) < 61 && Math.abs(y - gap()) > 90 - l * 2) {
        hit(true);
        return;
      }
      if (gate() < -61) {
        stage++;
        age = travel = 0;
        unlocked = false;
        tow = false;
        attack = 0;
        cue("warp", x);
      }
    }
    if (holding) {
      charge = Math.min(1, charge + dt*(warp>0?1.5:1));
      const k = Math.min(3, Math.floor(charge * 3) + 1);
      if (k > lastCount) {
        lastCount = k;
        cue("glock", x, 0.35, k * 3);
      }
    } else if (!call && !core && gun <= 0) {
      cue("pop", x, 0.31, 0, 310);
      gun = 0.182;
      shots.push({ x: x + 33, y, v: 896, power: 1 });
    }
    if (attack <= 0 && !call && !core && (stage === total || unlocked)) {
      attack = stage < total ? 2.15 : 1.13;
      const rear = stage < total && l >= 3 && (stage % 2 === 1 || l === 6 || l === 9);
      const crossfire = l >= 3 && stage < total && (stage % 2 || l === 3 || l === 4 || l >= 8);
      cue(stage === total ? "fire" : "jet", rear ? 0 : 711, 0.4);
      if (crossfire)
        orbs.push({ x: 620, y: y + (y > 520 ? -140 : 140), v: -221, power: 1 });
      if (sector >= 3 || (l === 5 && stage < total)) orbs.push({ x: 663, y: stage === total ? eye() + 45 : gap(), v: -310, power: 1 });
      orbs.push({ x: rear ? -8 : 713, y: stage === total ? eye() : y, v: rear ? 204 : -213, power: 1 });
      if (stage === total) for (const j of [-1, 1]) orbs.push({ x: 635, y: eye() + j * 90, v: -244, power: 1 });
    }
    for (const a of orbs) {
      a.x += a.v * dt;
      if (sector >= 2 && a.v === -221) a.y += Math.sin(t * 4) * dt * 213;
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = contact(i);
        if (Math.hypot(b.x - a.x, b.y - a.y) < 30) {
          bits.splice(i, 1);
          a.x = -Infinity;
          blocks++;
          cue("shatter", b.x);
        }
      }
      if (Math.hypot(px - a.x, py - a.y) < 36) {
        a.x = -Infinity;
        blocks++;
        cue("metalsmall", px);
        continue;
      }
      if (Math.hypot(x - a.x, y - a.y) < 39) {
        hit();
        a.x = -Infinity;
      }
    }
    for (const s of shots) {
      s.x += s.v * dt;
      if (s.power > 1)
        for (const a of orbs)
          if (Math.hypot(a.x - s.x, a.y - s.y) < 36) {
            a.x = -Infinity;
            pierced++;
            cue("glass", s.x);
            if (pierced % 4 === 0) shield = 3;
          }
      if (jet === 0 && stage === total) s.y += clamp(eye() - s.y, -dt * 199, dt * 199);
      if (jet === 1 && stage < total) s.y += clamp(gap() - s.y, -dt * 299, dt * 299);
      if (jet === 1 && stage < total && vent <= 0 && Math.abs(s.x - gate()) < 25 && Math.abs(s.y - gap()) < 56) {
        shield = 3;
        vent = 4;
        cue("field");
      }
      if (stage < total && Math.abs(s.x - gate()) < 34 && Math.abs(s.y - gap()) > 28) s.x = Infinity;
      if ((open > 0 || !radio) && stage === total && Math.abs(s.x - 582) < 44 && Math.abs(s.y - eye()) < 57) {
        hp -= s.power;
        s.x = Infinity;
        cue(hp > 0 ? "anvil" : "boombig", 576, hp > 0 ? 0.42 : 0.88);
        c.fx.burst(576, eye(), "#fff39c", 6);
        if (hp <= 0) {
          if (l === 10 && !core) {
            core = true;
            total = c.goal;
            aimEye = eyeQueued = autoCharge = holding = false;
            orbs.length = shots.length = 0;
            age = charge = open = travel = 0;
            jet = restore = -1;
            dock();
            freeze = 0.075;
            c.fx.burst(580, eye(), rail, 52);
            return;
          }
          finish = 1;
          orbs.length = shots.length = 0;
          c.fx.burst(580, eye(), rail, 56);
          cue("confetti", 576);
          return;
        }
      }
    }
    retain(shots, (s) => s.x < glass.r + 22);
    retain(orbs, (s) => s.x > glass.l - 24 && s.x < glass.r + 30);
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
    if (call) {
      const dest = port(call.options.indexOf(call.target));
      steer({ x: 154, y: dest });
      if (listen > 3.75 && !flight && Math.abs(y - dest) < 18) launch();
      return;
    }
    if ((slot() ? 1 : -1) !== side) swap();
    steer({ x: 154, y: gap() });
  }
  function targetPort(word: Round["target"]) {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (intent !== i && flight === 1) flight = -1;
    intent = i;
    queuedLaunch = false;
    steer({ x: 154, y: port(i) });
  }
  navigate(c, targetPort, targetPort);
  function draw(g: G) {
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, room, [0, 0, 2, 3, 4][sector], { scroll: 60 * t });
    if (painted) {
      g.fillStyle = "#08133144";
      g.fillRect(glass.l, 208, glass.r - glass.l, 580);
    }
    const view = 1,
      wake = 300 * (view - 1);
    g.save();
    g.scale(1 / view, 1);
    g.translate(wake, freeze > 0 && !call ? Math.sin(c.t * 94) * 5 : 0);
    if (painted) for (const j of [200, 786]) {
      floor(g, lining, glass.l - 30, j, glass.r - glass.l + 60, 56, { size: 190, ox: -147 * t });
      g.fillStyle = "#b9ccff30"; g.fillRect(glass.l - 30, j, glass.r - glass.l + 60, 56);
      g.fillStyle = "#00000055"; g.fillRect(glass.l - 30, j === 200 ? 252 : 782, glass.r - glass.l + 60, 5); g.fillStyle = rail; g.fillRect(glass.l - 30, j === 200 ? 249 : 787, glass.r - glass.l + 60, 3);
    }
    for (let i = 0; !painted && i < 13 + Math.ceil(extra() / 82); i++) {
      const span = 1066 + Math.ceil(extra() / 82) * 82;
      const a = glass.l + ((i * 82 + span - ((147 * t) % span)) % span) - 90 - wake;
      for (const j of [206, 786]) {
        slab(g, a, j, 78, 48, "#40588b", 9);
        line(g, a + 10, j + 25, a + 58, j + 25, "#74e3eb", 6);
      }
      line(g, a, 296 + (i % 13) * 34, a + 35, 296 + (i % 13) * 34, "#45609d", 4);
    }
    for (let i = 0; i < 7 + Math.ceil(extra() / 127); i++) {
      const h = glass.r + 60 - ((i * 127 + t * 136 + travel * 286) % (889 + Math.ceil(extra() / 127) * 127 + (extra() ? 0 : 1)));
      line(g, h, 257, h - 68, 355, rail + "40", 7);
      line(g, h, 785, h - 68, 687, rail + "40", 7);
      line(g, h - 68, 355, h - 68, 687, rail + "16", 3);
    }
    if (unlocked) {
      const b = gap();
      for (let j = -1; j <= 1; j++) {
        g.strokeStyle = j ? rail + "71" : rail;
        g.lineWidth = j ? 6 : 12;
        g.beginPath();
        g.moveTo(x - 50, y + j * 42);
        g.bezierCurveTo(x + 105, y + j * 42, gate() - 97, b + j * 45, gate(), b + j * 45);
        g.stroke();
      }
      for (let i = 0; i < 32; i++) {
        const a = 754 - ((t * 947 + i * 97) % 907),
          h = 263 + ((i * 51) % 498);
        line(g, a, h, a + 76, h, rail + "70", 4);
      }
    }
    if (stage < total) {
      if (core) {
        art(g, sentry, 419, 520, 215, { wide: true, flip: true, alpha: 0.67 });
        for (let i = 0; i < 3; i++) line(g, 460, 510, 531, port(i), rail, 5);
      }
      const a = gate(),
        b = gap(),
        small = !unlocked,
        h = small ? 28 : 119 - l * 2;
      for (const j of [-1, 1]) {
        let wall = true; // a wall of painted blocks, one above the other
        for (let k = 0; k < 10 && wall; k++) { const v = j === -1 ? b - h - 62 * (k + 1) : b + h + 62 * k; if (v > 135 && v < 820) wall = fill(g, `blk${[7, 2, 5, 4, 1][sector]}`, a - 31, v, 62, 63); }
        if (!wall) slab(g, a - 31, j === -1 ? b - h - 620 : b + h, 62, 620, "#365486", 8);
        plinth(g,a-39,b+j*(h+13)-13,78,21,small?3:5,6);
      }

      if (dropTime > 0 && !core)
        for (let i = 0; i < 2; i++) {
          if (restore >= 0 && restore !== i) continue;
          const X = 130 + 176 * dropTime,
            Y = 410 + 213 * i;
          oval(g, X, Y, 28, 28, "#162648");
          ring(g, X, Y, 25, "#ffc959");
          art(g, i === 0 ? drive : "r-turbo", X, Y, 38, { wide: true, rot: i === 0 ? 0 : Math.PI / 2 });
        }
      if (!call && small) ring(g, a, b, 20, "#ffca68");
    } else {
      const b = eye();
      const beast = art(g, sentry, 570, b, 230, { wide: true, flip: l === 5 || l >= 9 });
      if (!beast) {
      for (let i = 0; i < 9; i++) oval(g, 684 + 30 * Math.cos(i + t), 249 + 64 * i, 83, 44, "#694798");
      oval(g, 622, b, 84, 104, "#ad5e9c");
      oval(g, 594, b, 59, 59, "#3c244d");
      oval(g, 577, b, 36, 36, "#ffb967");
      }
      if (eyeQueued) ring(g, 589, b, 93, rail, 0.5 + 0.45 * Math.sin(t * 7));
      if (!phase()) ring(g, 589, b, 63, "#ffcf78");
      if (open > 0) ring(g, 594, b, 84, "#7afee5", open / 2.45);
      ring(g, 594, b, 69, "white", hp / max);
    }
    for (const s of shots) line(g, s.x, s.y, s.x - 36, s.y, s.power > 1 ? "#fff68d" : "#73ffff", s.power > 1 ? 37 : 8);
    for (const a of orbs) {
      line(g, a.x, a.y, a.x - a.v * 0.22, a.y, "#ff617896", 11);
      ring(g, a.x, a.y, 21, "#ff644b");
      oval(g, a.x, a.y, 14, 14, "#ff565d");
      oval(g, a.x, a.y, 7, 7, "#ffe17b");
    }
    for (let i = 0; i < bits.length; i++) {
      const b = contact(i);
      if (!art(g, "shieldball", b.x, b.y, 38)) oval(g, b.x, b.y, 16, 16, "#9dfaff");
    }
    if (short > 0) ring(g, x, y, short * 189, "#ff3456");
    if (finish > 0)
      for (let i = 0; i < 6; i++) ring(g, 580, eye(), (1.01 - finish) * 654 + i * 24, i % 2 ? rail : "#fff");
    if (warp > 0)
      for (let i = -1; i <= 1; i++) line(g, x - 28, y + 21 * i, x - 115 - 19 * Math.cos(t * 34), y + 26 * i, rail, 10);
    if (!flight) line(g, x, y, px, py, "#a0ffed", 8);
    else {
      ring(g, px, py, 29, rail);
      line(g, px, py, px - flight * 56, py, rail + "99", 12);
    }
    if (!token(g,33,px,py,72,.25*Math.sin(t*6)) && !art(g, "shieldball", px, py, 54, { rot: t * 4 })) {
    oval(g, px, py, 20, 20, "#4bfbe0");
    oval(g, px, py, 11, 11, "#205089");
    }
    line(g, x - 40, y, x - 66 - 9 * Math.sin(t * 40), y, "#50f3fe", 11);
    if (!token(g,[24,26,28][l%3],x,y,126,Math.PI/2) && !art(g, "shipside", x, y, 118, { wide: true })) {
    for (const j of [-1, 1]) line(g, x + 12, y, x - 26, y + 31 * j, "#73bde3", 17);
    oval(g, x, y, 45, 19, "#edf5ff");
    oval(g, x + 11, y - 6, 17, 11, "#23476b");
    }
    if (immune > 0) ring(g, x, y, 47, "#baffff");
    if (charge > 0) ring(g, x, y, 54, "#ffee88", charge);
    g.restore();
    slab(g, 0, 153, 720, 64, "#122543", 10);
    label(g, "⚑ " + stage + "/" + c.goal, 138, 184);
    label(g, "◇ " + blocks, 360, 184);
    for (let i = 0; i < 3; i++) slab(g, 520 + i * 39, 174, 32, 19, i < shield ? rail : "#3e4568", 5);
    if (call)
      call.options.forEach((w, i) => {
        const b = port(i);
        const aligned = Math.abs(y - b) < 54;
        ring(g, 599, b, 62, aligned ? "#ffff85" : "#91cdea", Math.min(1, listen / 3.8));
        c.item(g, w, call!.mode, 599, b, 106, { hl: +(c.hintOn && call!.target === w) });
        if (aligned)
          for (let j = 0; j < 3; j++) {
            const X = 454 + j * 28;
            line(g, X, b - 12, X + 11, b, rail, 5);
            line(g, X, b + 12, X + 11, b, rail, 5);
          }
      });
    slab(g, 286, 786, 148, 84, "#264472", 22);
    if (open > 0 || holding) {
      ring(g, 360, 828, 28, rail, Math.max(0.09, charge));
      art(g, "bolt", 360, 828, 36);
    } else {
      const d = flight ? -1 : 1;
      ring(g, 360 - 28 * d, 828, 16, rail);
      line(g, 360 - 7 * d, 828, 360 + 41 * d, 828, "white", 8);
      for (const j of [-1, 1]) line(g, 360 + 24 * d, 828 + 16 * j, 360 + 41 * d, 828, "white", 7);
    }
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
    act: trigger,
    dir(d: string) {
      tow = false;
      aimEye = eyeQueued = false;
      intent = -1;
      steer({
        x: tx + (d === "right" ? 22 : d === "left" ? -22 : 0),
        y: ty + (d === "up" ? -23 : d === "down" ? 23 : 0),
      });
    },
    destroy() {
      detach();
      remove();
    },
    down(p: Pt) {
      if (stage === total && p.x > 470 && p.y < 780) {
        aimEye = true;
        if (open > 0) {
          autoCharge = holding = true;
        } else {
          eyeQueued = true;
          cue("tick");
          c.fx.burst(584, eye(), rail, 8);
        }
        return;
      }
      if (Math.abs(p.x - 360) < 82 && p.y >= 784) {
        trigger();
        return;
      }
      tow = false;
      aimEye = eyeQueued = false;
      intent = -1;
      drag = p.y < 846;
      if (drag) steer(p);
      else if (p.x < 240) launch();
      else if (p.x < 480) swap();
      else holding = true;
    },
    move(p: Pt) {
      if (drag && c.ptr.down) steer(p);
    },
    cancel() { drag = false; if (!autoCharge) { holding = false; charge = 0; } },
    up() {
      drag = false;
      if (!autoCharge) release();
    },
    dbg: () => ({
      t,
      tx,
      ty,
      live: !!call,
      listen,
      total,
      phase: phase(),
      unlocked,
      x,
      y,
      stage,
      age,
      side,
      flight,
      gap: gap(),
      locks,
      blocks,
      open,
      jet,
      pierced,
      chain,
      retries,
      charge,
      blasts,
      hp,
    }),
  };
}
