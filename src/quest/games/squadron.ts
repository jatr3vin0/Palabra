// CONTRACT fixed: [ola, nodriza, láser] swappable: [three descending reactor cells]
import { art, scene } from "./paint";
import { across, stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameDef, GameCtx, Round, Pt } from "../engine";

import { clamp, rowCard } from "../draw";
import { oval, line, ring, slab, retain, type G } from "./field";

export const escuadron: GameDef = {
  id: "escuadron",
  mechanic: "formation-shooter",
  name: { es: "Escuadrón de Palabras", en: "Word Squadron" },
  icon: "🛸",
  howto: {
    es: "Derrota a la nodriza. Atrapa la carga nombrada para activar el láser.",
    en: "Defeat the mothership. Fly into named cargo to activate the laser.",
  },
  theme: "night",
  goal: 8,
  make: (c) => guided(c, "escuadron", () => mission(c, true)),
};
// Bake the dust clouds and distant stars once. Only nearby stars scroll at flight speed.
export function galaxy(hue: number) {
  const sky = document.createElement("canvas");
  sky.width = 720;
  sky.height = 1100;
  const g = sky.getContext("2d")!;
  g.fillStyle = "#06051c";
  g.fillRect(0, 0, 720, 1100);
  let seed = 736;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.globalCompositeOperation = "lighter";
  // A small strip of reusable brushes avoids thousands of sampled
  // gradients on WebKit's graphics thread when the painting is offline.
  const brushes = document.createElement("canvas");
  brushes.width = 8 * 66;
  brushes.height = 66;
  const brush = brushes.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    const x = 33 + i * 66;
    const dust = brush.createRadialGradient(x, 33, 0, x, 33, 32);
    const color = (hue + 16 * i) % 360;
    dust.addColorStop(0, `hsl(${color} 90% 54%)`);
    dust.addColorStop(1, `hsl(${color} 90% 54% / 0)`);
    brush.fillStyle = dust;
    brush.fillRect(x - 32, 1, 64, 64);
  }
  for (let j = 0; j < 480; j++) {
    const t = rand(), spread = rand() ** 2 * 400;
    const x = 760 * t + (rand() - 0.5) * spread * 2;
    const y = 1000 - 900 * t + Math.sin(t * 9) * 90 + (rand() - 0.5) * spread * 2;
    const radius = 6 + rand() ** 3 * 145;
    const stamp = Math.round(t * 5 + rand() * 2);
    g.globalAlpha = 0.07 + rand() * 0.2;
    g.drawImage(brushes, stamp * 66 + 1, 1, 64, 64, x - radius, y - radius, radius * 2, radius * 2);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 650; i++) {
    const x = rand() * 720,
      y = rand() * 1100,
      r = rand() ** 6 * 1.45 + 0.28;
    oval(g, x, y, r, r, i % 3 ? "#dadbffb0" : "#ffa5dbb0");
    if (i % 41 === 0) {
      line(g, x - 5, y, x + 5, y, "#edbbff88", 1);
      line(g, x, y - 7, x, y + 7, "#acdbffbb", 1);
    }
  }
  g.globalCompositeOperation = "source-over";
  const rim = g.createRadialGradient(730, 712, 60, 730, 712, 208);
  rim.addColorStop(0, "#080621");
  rim.addColorStop(0.85, "#211344");
  rim.addColorStop(0.975, "#8945a3");
  rim.addColorStop(1, "#ffb1cf");
  g.fillStyle = rim;
  g.beginPath();
  g.arc(730, 712, 208, 0, Math.PI * 2);
  g.fill();
  for (let j = 0; j < 26; j++) oval(g, 646 + rand() * 170, 600 + rand() * 243, rand() * 48, rand() * 12, "#100a3233");
  return sky;
}

// Symmetric armour panels, intakes, glass and individual engine plumes.
export function sprite(kind: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.translate(128, 128);
  g.scale(2, 2);
  const tint = ["#18e3ff", "#ffb233", "#ee477d", "#56e8c9", "#f76f42"][kind];
  const trim = ["#3153bd", "#b34747", "#78277c", "#116ba2", "#892b75"][kind];
  function plate(color: string, ...xy: number[]) {
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = "#100c36";
    g.lineWidth = 1.4;
    g.stroke();
  }
  const metal = g.createLinearGradient(-18, 0, 18, 0);
  ["#302661", tint, "#fff9e7", tint, trim].forEach((c, i) => metal.addColorStop(i / 4, c));
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    if (kind === 0) {
      plate(trim, 4, -23, 19, 0, 40, 12, 49, -15, 55, 30, 29, 26, 14, 42, 3, 31);
      plate("#e4edff", 6, -14, 47, 18, 24, 14, 13, 27);
      plate(tint, 27, 10, 44, -14, 49, 17);
      plate("#ff984b", 31, 4, 35, -32, 41, 6, 37, 21);
      plate("#4457a8", 12, 13, 23, 21, 21, 39, 13, 39);
    } else {
      const tip = kind === 1 ? -41 : kind === 2 ? 18 : kind === 3 ? -12 : -26;
      plate(trim, 8, 15, 29, -22, 55, tip, 49, 12, 29, 34, 11, 22);
      plate(tint, 11, 4, 26, -26, 55, tip, 39, 0, 26, 14);
      plate("#fff0b2", 18, -5, 31, -30, 51, tip, 31, -12);
      plate(tint, 18, 14, 48, 9, 30, 25);
      plate(trim, 9, -9, 24, 19, 17, 39, 14, 21);
      oval(g, 35, 1, 7, 7, "#231845");
      oval(g, 35, 1, 4, 4, "#ffe889");
      if (kind === 4) {
        plate("#e4d7ff", 31, 11, 53, 0, 46, 32, 39, 39);
        oval(g, 40, 25, 4, 7, "#ff5259");
      }
    }
    g.restore();
  }
  if (kind === 0) plate("#bedafa", 0, -57, 17, -3, 12, 33, -12, 33, -17, -3);
  oval(g, 0, 0, 18, kind ? 26 : 32, "#131437");
  g.fillStyle = metal;
  g.beginPath();
  g.ellipse(0, 0, 16, kind ? 24 : 30, 0, 0, Math.PI * 2);
  g.fill();
  oval(g, 0, -3, 12, 17, "#191334");
  oval(g, 0, -6, 9, 12, kind ? "#ff665b" : "#06d6fd");
  oval(g, -2, -11, 5, 5, "#fff8e9");
  if (kind) plate("#ffc964", 0, 37, -8, 17, 0, 21, 8, 17);
  return cv;
}

type Unit = {
  x: number;
  y: number;
  row: number;
  col: number;
  hp: number;
  kind: number;
  flash: number;
  dive: number;
  startX: number;
  wingman?: Unit;
  leader?: Unit;
  fast?: boolean;
  rank?: number;
};
type Shot = { x: number; y: number; vx: number; vy: number; enemy: boolean; grazed?: boolean; manual?: boolean };

export function mission(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const units: Unit[] = [],
    shots: Shot[] = [];
  const sector = Math.floor((level - 1) / 2);
  // Each carrier brings a different squadron. A captured ship keeps its own hull.
  const [land, flagship, ...escort] = [
    ["space", "bossalien", "alien1a", "alien1b", "hoverer"],
    ["peaks", "warship", "jetblue", "jetwhite", "jetred"],
    ["jungle", "e-beetle", "wasp1", "butterfly1", "butterfly2"],
    ["planet", "mothship1", "alien2a", "alien2b", "shipviolet"],
    ["volcano", "dragonred", "jetred", "alien3a", "alien3b"],
    ["sunset", "shipviolet", "biplane", "beeplane", "jetwhite"],
    ["station", "warship", "shipviolet", "jetblue", "hoverer"],
    ["night", "dragonblue", "bat", "owlred1", "r-crow"],
    ["cyber", "bossalien", "alien3b", "alien2a", "alien1b"],
    ["r37", "dragonviolet", "jetred", "jetblue", "jetwhite"],
  ][level - 1];
  let shift = 0, previous = -1, repeats = 0, pause = 0, strike = 0, impactX = 0, impactY = 0;
  const face = (i: number) => rd!.options[(i + 3 - shift) % 3];
  const armorFloor = () => Math.ceil(bossMax * (1 - charge / c.goal));
  let targetLane = -1,
    tractor = 0,
    originX = 0,
    originY = 0;
  const converts: number[] = [];
  // Slide ahead of the player at an edge instead of clipping or swapping sides.
  const flank = (i: number) => clamp(x + (i ? -1 : 1) * (94 + Math.sin(t * 4) * 6), 40, 680);
  const flankY = (u: number) => y + 13 - 105 * clamp((89 - Math.abs(u - x)) / 38, 0, 1);
  const waves = level >= 7 ? 5 : 4;
  const bossMax = 68 + level * 5;
  let sky: HTMLCanvasElement | undefined,
    ships: HTMLCanvasElement[] = [];
  let railX = 0,
    railClock = 0;
  const railPeriod = level >= 8 ? 3.75 : 5;
  let t = 0,
    wave = 0,
    age = 0,
    transition = 0,
    fire = 0,
    volley = 1.8,
    dive = 4,
    laser = 0,
    shield = 3,
    immune = 0;
  let score = 0,
    respawn = 0,
    victory = 0,
    wing = false,
    captured = false,
    rescues = 0,
    raids = 0,
    passed = 0,
    combo = 0,
    bonus = 0;
  let carrier: Unit | undefined;
  const challenge = () => wave % 3 === 0 && !boss();
  let freeze = 0,
    drift = 0,
    focus = 0,
    manual = 0,
    rescuedThisWave = false,
    rank = 0,
    mult = 1,
    aimed = 0,
    landed = 0,
    perfect = 0,
    escapes = 0,
    blitz = 0,
    tagged = 0,
    deflected = 0,
    burst = 0;
  const unmount = controls(c, "escuadron", ["↑", "↓"]);
  const lastCue = new Map<string, number>();
  function cue(sound: Parameters<GameCtx["sfx"]>[0], at: number, vol = 0.45, interval = 145) {
    const now = performance.now();
    if (now - (lastCue.get(sound) ?? -Infinity) < interval) return;
    lastCue.set(sound, now);
    c.sfx(sound, { vol, pan: clamp((at - 360) / 540, -1, 1) });
  }
  function precision() {
    if (respawn > 0 || victory || strike) return;
    if (rd && correction <= 0) {
      if (targetLane === -1) {
        targetLane = clamp(Math.round((tx - 120) / 240), 0, 2);
        cue("tick", lane(targetLane));
      }
      steer(lane(targetLane), 700);
      return;
    }
    if (focus >= 4) {
      focus = 0;
      burst = 0.65;
      immune = 1.5;
      c.sfx("jump");
      for (const b of shots) if (b.enemy) b.y = 1100;
    }
    manual = 0.32;
    fire = 0;
  }

  let x = 360,
    y = 709,
    tx = x,
    ty = y,
    lean = 0;
  let drag: Pt | undefined;
  const boss = () => wave > waves;
  function spawn() {
    wave++;

    rank = 0;
    mult = 1;
    aimed = 0;
    landed = 0;
    rescuedThisWave = false;
    drift = 0;
    freeze = 0;
    if (challenge()) shots.length = 0;
    carrier = undefined;
    combo = 0;
    age = 0;
    volley = 1.65;
    dive = 3.2;
    const rows = boss() ? 1 : challenge() ? 2 : 3 + Number(wave >= 2 || level >= 4);
    if (boss()) cue("gong", 360, 0.66);
    const cols = boss() ? 1 : 6;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        units.push({
          x: 360,
          y: 175,
          col: k,
          row: r,
          kind: boss() ? 4 : 1 + ((r + wave - 1) % 3),
          hp: boss() ? bossMax : 1 + Number(wave >= 3 && r === 0),
          flash: 0,
          dive: 0,
          startX: 0,
        });
      }
    if (boss()) {
      shield = 3;
      immune = 2.6;
    }

    if (!boss() && !challenge()) {
      for (let i = 0; i < 3; i++) {
        const u = units[i * 2];
        u.rank = i;
        u.hp += 1;
      }
    }
    if (wave === 1 || (captured && !boss() && !challenge())) {
      carrier = units[3];
      carrier.hp = 6;
      if (captured) {
        carrier.dive = 0.01;
        carrier.startX = 343;
        carrier.y = 224;
        carrier.hp = 2;
      }
    }
  }
  function steer(X: number, Y: number) {
    tx = clamp(X, 50, 670);
    ty = clamp(Y, 584, 712);
  }
  function explode() {
    c.fx.burst(x, y, "#ff8b39", 24);
    c.fx.burst(x, y, "#fff3b8", 10);
    wing = false;
    converts.length = 0;
    tractor = 0;
    respawn = 0.72;
    immune = 2.2;
    laser = 0;
    shield = 3;
  }
  let rd: Round | undefined,
    py = 0,
    next = 1.65,
    approach = 0,
    charge = 0,
    correction = 0,
    skipped = 0;
  spawn();
  const lane = (i: number) => 120 + 240 * i;
  const lanes = [0, 1, 2].map(lane);
  function pickup() {
    targetLane = -1;
    rd = c.round(3);
    shift = !rd.sides && repeats >= 2 && previous === rd.options.indexOf(rd.target) ? (tagged % 2) + 1 : 0;
    shots.length = 0;
    railX = 0;
    railClock = 0;
    approach = 0;
    py = 510;
    // The session handles first exposures, picture clues and spoken-only prompts.
  }
  function collect(i: number) {
    if (!rd) return;
    targetLane = -1;
    const ok = face(i) === rd.target;
    pause = 0.052;
    c.answer(ok, x, y, rd.target);
    c.setPrompt({ say: "", sub: ok ? "⚡" : "↻" });
    if (ok) {
      repeats = previous === i ? repeats + 1 : 1;
      previous = i;
      // Pull a diving fighter out first, otherwise take the closest open
      // formation slot. Carriers and the mothership have their own defenses.
      let recruit: Unit | undefined;
      if (!boss() && !challenge())
        for (const a of units) {
          if (!a.hp || a === carrier || a.y < 215 || a.y > 780) continue;
          if (
            !recruit ||
            (!recruit.dive && a.dive) ||
            (!!a.dive === !!recruit.dive && Math.abs(a.x - x) < Math.abs(recruit.x - x))
          )
            recruit = a;
        }
      if (recruit) {
        originX = recruit.x;
        originY = recruit.y;
        tractor = 0.82;
        if (converts.length === 2) converts.shift();
        converts.push(recruit.kind);
        recruit.hp = 0;
        c.fx.burst(originX, originY, "#67ffff", 28);
        c.sfx("jump");
      }
      laser = 4.8;
      shield = 3;
      immune = 1.4;
      charge = Math.min(c.progress, c.goal);
      if (boss() && charge >= c.goal && units.length) {
        strike = 0.83;
        impactX = units[0].x;
        impactY = units[0].y;
        shots.length = 0;
        cue("warp", x, 0.65);
      }
      tagged++;
      if (level >= 4) freeze = 2.45;
      rd = undefined;
      next = c.goal > 5 ? 2.1 : 2.65;
      for (const s of shots) if (s.enemy) s.y = 1100;
    } else {
      explode();
      correction = 2.25;
      next = 0.75;
    }
  }
  // An armored target must visibly throw the shot back. A silent miss looks like a broken gun.
  let ricochet = 0;
  function deflect(u: Unit) {
    if (ricochet > 0) return;
    ricochet = 0.14;
    cue("metalsmall", u.x);
    c.fx.burst(u.x, u.y + (boss() ? 60 : 24), "#8ceeff", 5);
  }
  function hit(u: Unit, damage: number) {
    if (u.hp <= 0 || u.y < 185) return;
    // A reactor cell burns through one section of the mothership's armor.
    if (radio && boss() && u.hp <= armorFloor()) return deflect(u);
    if (radio && boss()) damage = Math.min(damage, u.hp - armorFloor());
    if (u === carrier && !captured && age < 3.2) return deflect(u);
    if (u === carrier && captured && !u.dive) return deflect(u);
    u.hp = Math.max(0, u.hp - damage);
    if (u.hp) cue(boss() ? "anvil" : "tin", u.x, 0.38, 225);
    u.flash = 0.09;
    if (!u.hp) {
      if (u.leader?.hp && u.leader.dive) {
        u.leader.fast = true;
        fireAt(u.leader);
        blitz++;
      }
      if (u.wingman?.hp && u.wingman.dive) {
        u.wingman.dive = 0;
        u.wingman.leader = undefined;
        deflected++;
      }
      if (u.rank !== undefined) {
        if (rank === u.rank) {
          rank++;
          mult++;

          if (rank === 3) {
            shield = 3;
            score += 900;
          }
        } else mult = 1;
      }

      if (u === carrier && captured) {
        rescuedThisWave = true;
        carrier = undefined;
        captured = false;
        wing = true;
        shield = 3;
        rescues++;
        cue("power", x, 0.75);
        immune = 2;
        c.fx.burst(x, y, "#8bfaff", 21);
      }
      if (challenge()) {
        score += ++combo * 35;
      } else score += (boss() ? 1000 : 100) * mult;
      if (units.length % 8 === 1 && !boss()) shield = Math.min(3, shield + 1);
      cue(boss() ? "boombig" : ["pop", "popbig", "punch", "thud", "metal"][u.kind % 5] as Parameters<GameCtx["sfx"]>[0], u.x, boss() ? 0.95 : 0.48);
      c.fx.burst(u.x, u.y, boss() ? "#ffb437" : "#47e4ff", boss() ? 36 : 9);
    }
  }
  // Bullets wear down three shield bars. Ramming a fighter costs a heart at once.
  // A new word grants a moment to read. The autopilot flight to a tapped answer is protected.
  function danger(ram = false) {
    if (immune > 0 || respawn > 0 || victory || rd || c.t < 5) return;
    immune = 1.5;
    if (ram) {
      c.hurt(x, y);
      explode();
      return;
    }
    if (wing) {
      wing = false;
      c.fx.burst(x + 56, y, "#ffce69", 12);
      return;
    }
    if (--shield === 0) {
      c.hurt(x, y);
      explode();
    } else {
      c.fx.burst(x, y, "#6bdcff", 14);
      effect(c, "guard", x, y);
      c.sfx("bad");
    }
  }
  function fireAt(u: Unit) {
    cue("swoop", u.x, 0.38);
    const a = Math.atan2(x - u.x, y - u.y),
      fan = boss() && sector >= 3 ? 2 : boss() || wave >= 3 ? 1 : 0;
    for (let j = -fan; j <= fan; j++) {
      const angle = a + j * 0.32;
      shots.push({ x: u.x, y: u.y + 24, vx: Math.sin(angle) * 189, vy: Math.cos(angle) * 189, enemy: true });
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (pause > 0) { pause -= dt; return; }
    dt *= c.speed;
    t += dt;
    if (strike > 0) {
      strike = Math.max(0, strike - dt);
      if (!strike) {
        pause = 0.075;
        hit(units[0], bossMax);
        units.length = 0;
        victory = 0.01;
        c.fx.confetti(720);
        for (let j = -2; j <= 2; j++) c.fx.burst(impactX + j * 75, impactY + 52 * Math.abs(j), j % 2 ? "#ffca45" : "#6ffff6", 25);
      }
      return;
    }
    tractor = Math.max(0, tractor - dt);
    if (victory) {
      victory += dt;
      x += (360 - x) * Math.min(1, dt * 5);
      if (victory > 0.8 && victory - dt <= 0.8) cue("jet", 360, 0.7);
      y -= dt * (victory < 0.8 ? 86 : 317);
      if (victory >= 2.28) c.finish(c.progress >= c.goal);
      return;
    }
    age += dt;
    manual -= dt;
    burst -= dt;
    freeze -= dt;
    if (freeze <= 0) drift += dt;

    // Later sectors add a telegraphed beam. Its aim locks before it fires.
    if (!rd && boss() && level >= 3) {
      railClock += dt;
      if (railClock >= railPeriod) {
        railClock -= railPeriod;
        railX = x;
        cue("clock", railX);
      }
      if (railX && railClock >= 1.2 && railClock - dt < 1.2) {
        cue("fire", railX, 0.56);
      }
      if (railX && railClock >= 1.2 && railClock < 1.6 && Math.abs(x - railX) < 42) danger();
    }
    if (!rd) laser -= dt;
    immune -= dt;
    ricochet -= dt;
    fire -= dt;
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        x = tx = 360;
        y = ty = 709;
      }
    } else {
      const dx = +c.held("right") - +c.held("left"),
        dy = +c.held("down") - +c.held("up");
      if (dx || dy) steer(x + dx * dt * 520, y + dy * dt * 520);
      // A held thumb must not fight the tapped cargo lock.
      if (targetLane >= 0) steer(lane(targetLane), 700);
      const step = Math.min(1, (dt * 880) / (Math.hypot(tx - x, ty - y) || 1));
      lean += (clamp((tx - x) * 0.006, -0.32, 0.32) - lean) * Math.min(1, dt * 12);
      x += (tx - x) * step;
      y += (ty - y) * step;
      if (!rd && fire <= 0) {
        cue(laser > 0 ? "zapbig" : "zap", x, 0.32, 235);
        fire = laser > 0 ? 0.09 : 0.16;
        if (challenge()) aimed += wing ? 2 : 1;
        shots.push({ x, y: y - 43, vx: 0, vy: -920, enemy: false, manual: manual > 0 });
        for (let i = 0; i < converts.length; i++) {
          const u = flank(i);
          shots.push({ x: u, y: flankY(u) - 15, vx: boss() ? (360 - u) * 0.22 : 0, vy: -890, enemy: false });
          if (challenge()) aimed++;
        }
        if (wing) shots.push({ x: x + 56, y: y - 15, vx: 0, vy: -920, enemy: false });
        if (laser > 0)
          for (const sign of [-1, 1])
            shots.push({ x: x + sign * 30, y: y - 20, vx: sign * 240, vy: -820, enemy: false });
      }
    }
    if (correction > 0) {
      correction -= dt;
      if (correction <= 0) rd = undefined;
    } else if (rd) {
      // A respawn must never materialize inside an answer. Re-open the approach window.
      if (respawn > 0) {
        approach = 0;
        py = 510;
      } else {
        approach += dt;
        if (targetLane >= 0) py = Math.min(y, py + dt * 360);
        else py = 510 + 7 * Math.sin(approach * 2.8);
      }
      if (respawn <= 0)
        for (let i = 0; i < rd.options.length; i++) {
          if (i === targetLane && Math.hypot(x - lane(i), y - py) < 67) {
            collect(i);
            break;
          }
        }
    }
    // Save the last lock for the exposed core. Shots alone cannot finish it.
    const exposed = boss() && units.length && units[0].hp <= armorFloor() + 0.001;
    if (!c.cruising && radio && !rd && !strike && !transition && respawn <= 0 && charge < c.goal && !challenge() &&
        (charge < c.goal - 1 || exposed) && (next -= dt) <= 0) pickup();
    if (strike > 0) return;
    if (transition > 0) {
      transition -= dt;
      if (transition <= 0) { transition = 0; spawn(); }
    }
    for (const u of units) {
      u.flash -= dt;
      const entry = Math.max(0, 1 - age / 1.25) ** 2;
      if (u.hp > 0 && u.y > 185 && Math.hypot(u.x - x, u.y - y) < (boss() ? 125 : 54)) {
        const lives = c.lives;
        danger(true);
        if (c.lives < lives && !boss()) {
          u.hp = 0;
          c.fx.burst(u.x, u.y, "#ff8b39", 18);
          if (u === carrier) {
            carrier = undefined;
            captured = false;
          }
        }
      }
      if (challenge()) {
        const q = (age - u.col * 0.37 - u.row * 1.7) / 4.8;
        u.x = 360 + (u.row ? 1 : -1) * 268 * Math.sin(q * 7.6);
        u.y = 104 + q * 620;
        if (q < 0) u.y = 70;
        if (q > 1) {
          u.hp = 0;
          passed++;
        }
      } else if (u.dive < 0) {
        u.dive += dt;
        if (u.dive >= 0) {
          u.dive = 0.01;
          cue("swoop", u.x);
        }
      } else if (u.dive > 0) {
        u.dive += dt;
        u.y += dt * (u.fast ? 355 : 205);
        u.x = clamp(u.startX + Math.sin(u.dive * (sector >= 2 ? 4 : 3)) * (sector >= 2 ? 125 : 78), 35, 685);
        if (u.y > 1050) {
          u.dive = 0;
          u.fast = false;
          u.leader = undefined;
          u.wingman = undefined;
          if (u === carrier && captured) {
            u.hp = 0;
            escapes++;
            carrier = undefined;
          }
        }
      } else if (boss()) {
        u.x = 360 + Math.sin(age * (0.95 + level * 0.018)) * 203;
        u.y = 355 + 32 * Math.sin(age * 2) - entry * 305;
      } else {
        const pattern = level === 9 ? 2 + (wave + 4) % 7 : level;
        const col = u.col - 2.5, edge = Math.abs(col), row = u.row;
        const arc = clamp(1 - (age - u.col * 0.065 - row * 0.125) / 1.14, 0, 1);
        const sway = Math.sin(drift * (wave >= 4 ? 2.35 : 1.45) + row * 0.22) * 44;
        let X = 360 + col * 102 + sway, Y = 277 + row * 62;
        switch (pattern) {
          case 2: Y += (2.5 - edge) * 38; break;
          case 3: X += (row % 2 ? -1 : 1) * 39; Y += Math.sin(drift * 2 + col) * 23; break;
          case 4: Y += (2.5 - edge) * 31; X += (row % 2 ? -1 : 1) * 29; break;
          case 5: {
            const angle = u.col * Math.PI / 3 + drift * 0.58 + row * 0.26;
            X = 360 + (112 + 59 * row) * Math.cos(angle);
            Y = 390 + (54 + 31 * row) * Math.sin(angle);
            break;
          }
          case 6: X += col * Math.cos(drift * 2) * 12; Y += (col + 2.5) * 16; break;
          case 7: X = 360 + col * 75 + (col < 0 ? -1 : 1) * (68 + 41 * Math.sin(drift)); Y += (row % 2 ? edge : 3 - edge) * 19; break;
          case 8: Y += (u.col % 2 ? 1 : -1) * Math.sin(2.6 * drift) * 42 + 26; break;
          case 10: {
            const angle = (u.col % 3) * 2.094 + row * 0.35 + drift * (col < 0 ? 1 : -1);
            X = (col < 0 ? 185 : 535) + (56 + 28 * row) * Math.cos(angle);
            Y = 390 + (50 + 32 * row) * Math.sin(angle);
            break;
          }
        }
        u.x = clamp(X + (row % 2 ? 1 : -1) * Math.sin(arc * Math.PI) * 109, 40, 680);
        u.y = Y - arc * arc * (Y - 88) + 6 * Math.sin(t * 3 + u.col);
      }
      if (!rd && u === carrier && !captured && age > 2.15 && age < 3.2 && Math.abs(x - u.x) < 74) {
        captured = true;
        u.hp = 2;
        shield = Math.max(1, shield - 1);
        c.sfx("flip");
        c.fx.burst(x, y, "#dfb4ff", 8);
      }
      if (!rd && laser > 0 && Math.abs(u.x - x) < (boss() ? 101 : 44) && u.y < y) hit(u, dt * 5);
    }
    retain(units, (u) => u.hp > 0);
    if (units.length && !challenge() && correction <= 0 && !rd) {
      if ((volley -= dt) <= 0) {
        volley = boss() ? 1.55 : 1.65 - level * 0.045;
        fireAt(units[Math.floor(Math.random() * units.length)]);
      }
      if (!boss() && (dive -= dt) <= 0) {
        dive = 4.7 - level * 0.19;
        raids++;
        cue("jet", x, 0.5);
        let leader = units[0];
        for (let i = units.length - 1; i >= 0; i--) {
          const a = units[i];
          if (!a.dive && a !== carrier) { leader = a; break; }
        }
        const mate = units.find((a) => a !== leader && a !== carrier && !a.dive && a.row === leader.row);
        if (mate) {
          leader.wingman = mate;
          mate.leader = leader;
        }
        for (const u of units)
          if (!u.dive && (u === leader || u === carrier || u === mate)) {
            u.dive = -0.9;
            u.startX = u.x;
          }
      }
    }
    for (const s of shots) {
      s.x += dt * s.vx;
      s.y += dt * s.vy;

      if (s.enemy) {
        const near = Math.hypot(s.x - x, s.y - y);
        if (!s.grazed && near > 29 && near < 60 && s.y > y && immune <= 0) {
          s.grazed = true;
          focus = Math.min(4, focus + 1);
          score += 40;
          cue("swish", s.x, 0.32);
        }
        if (Math.hypot(s.x - x, s.y - y) < 24 || (wing && Math.hypot(s.x - x - 56, s.y - y) < 20)) {
          danger();
          s.y = 1100;
        }
      } else
        for (let i = units.length - 1; i >= 0; i--) {
          const u = units[i];
          if (
            u.y > 184 &&
            u.hp &&
            Math.abs(s.x - u.x) < (boss() ? 93 : 38) &&
            Math.abs(s.y - u.y) < (boss() ? 67 : 33)
          ) {
            if (challenge() && s.vx === 0) landed++;
            hit(u, 1);
            s.y = 0;
            break;
          }
        }
    }
    retain(shots, (s) => s.y > 165 && s.y < 1050 && s.x > stage.l - 20 && s.x < stage.r + 20);
    retain(units, (u) => u.hp > 0);
    if (!units.length && transition <= 0) {
      if (boss()) {
        for (let i = 0; i < 7; i++)
          c.fx.burst(87 + 91 * i, 298 + Math.abs(i - 3) * 77, i % 2 ? "#49faff" : "#ffb840", 34);
        cue("confetti", x, 0.8);
        victory = 0.01;
        shots.length = 0;

      } else {
        if (challenge()) perfect = Math.min(100, Math.round((100 * landed) / Math.max(1, aimed)));
        if (challenge() && combo >= 6) {
          bonus = combo;
          score += perfect * combo;
          c.extraCoins += combo;
          shield = 3;
          c.fx.burst(x, y, "#ffc075", 25);
        }
        transition = 1.1;
      }
    }
  }
  function label(g: G, str: string, X: number, Y: number, size: number, color = "#fff", width = 670) {
    g.fillStyle = color;
    g.font = "800 " + size + "px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(str, X, Y, width);
  }
  navigate(c, (word) => {
    const i = rd ? (rd.options.indexOf(word) + shift) % 3 : -1;
    if (i < 0) return;
    if (correction > 0) return;
    if (targetLane < 0) {
      targetLane = i;
      cue("tick", x);
    }
    steer(lane(targetLane), 700);
  });
  const foe = (kind: number) => kind === 4 ? flagship : escort[kind - 1];
  function draw(g: G) {
    const painted = scene(g, land, level === 1 ? 0 : 3, { scroll: -t * 7 });
    if (!ships.length) ships = [0, 1, 2, 3, 4].map(sprite);
    if (!painted) {
      sky ??= galaxy(228 + (level - 1) * 31);
      const shift = (t * 9) % 1100;
      for (let left = stage.l; left < stage.r; left += 720) {
        g.drawImage(sky, left, shift);
        g.drawImage(sky, left, shift - 1100);
      }
    }
    for (let i = 0; i < 64; i++) {
      const X = across(i * 337),
        Y = (i * 211 + t * (42 + (i % 5) * 26)) % 1000;
      line(g, X, Y, X, Y + 3 + (i % 6), "#caf4ff99", 1.7);
    }
    g.save();
    g.beginPath();
    g.rect(stage.l, 229, stage.r - stage.l, stage.b - 229);
    g.clip();
    if (strike > 0) {
      const power = Math.sin((1 - strike / 0.83) * Math.PI);
      for (let i = -1; i < converts.length; i++) {
        const X = i < 0 ? x : flank(i);
        const Y = i < 0 ? y : flankY(X);
        line(g, X, Y, impactX, impactY, "#46ddffa0", 23 + power * 40);
        line(g, X, Y, impactX, impactY, "#fff8a8", 8 + power * 15);
      }
      ring(g, impactX, impactY, 42 + 120 * power, "#ffe588");
    } else if (!rd && laser > 0 && respawn <= 0) {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 3; i >= 0; i--)
        line(
          g,
          x,
          214,
          x,
          y - 30,
          ["#ffffe6", "#ffb52b", "#ff721780", "#ff4c192a"][i],
          10 + i * i * 6 + Math.sin(t * 63) * 3,
        );
      for (let i = 0; i < 18; i++) {
        const a = y - 50 - i * 34;
        line(g, x + Math.sin(i * 71 + t * 36) * 21, a, x + Math.sin((i + 1) * 71 + t * 36) * 21, a - 34, "#fff1ad", 3);
      }
      g.restore();
    }
    if (railX && railClock < 1.6 && !victory) {
      const firing = railClock >= 1.2;
      line(g, railX, 410, railX, 1000, firing ? "#ff1754" : "#ff234433", 66);
      line(g, railX, 410, railX, 1000, firing ? "#ffffcf" : "#ff5a72", firing ? 25 : 3);
      if (!firing) label(g, "!", railX, 535, 44, "#ffe566");
    }
    if (rd) {
      g.beginPath();
      g.rect(stage.l, 229, stage.r - stage.l, 209);
      g.clip();
    }
    for (const u of units) {
      const w = boss() ? 242 : 91;
      g.save();
      g.translate(u.x, u.y);
      g.rotate(u.dive ? Math.sin(u.dive * 3) * 0.32 : Math.sin(t * 3 + u.col) * 0.07);
      if (u.dive < 0) ring(g, 0, 0, 40 - u.dive * 23, "#ff784c", 1 + u.dive / 0.9);
      if (u === carrier) {
        ring(g, 0, 0, 49, "#c993ff");
        if (captured && !art(g, "shipviolet", 0, -64, 62)) g.drawImage(ships[0], -26, -90, 52, 52);
        else if (!rd && age > 1.6 && age < 3.2) {
          g.fillStyle = "#af6aff50";
          g.beginPath();
          g.moveTo(0, 28);
          g.lineTo(-105, 780);
          g.lineTo(105, 780);
          g.fill();
        }
      }
      if (!art(g, foe(u.kind), 0, 0, boss() ? 179 : 63, { wide: true, rot: !boss() && (level === 2 || level === 6 || level === 10) ? Math.PI : 0 })) g.drawImage(ships[u.kind], -w / 2, -w / 2, w, w);

      if (u.flash > 0) oval(g, 0, 0, w * 0.22, w * 0.22, "#fff9b7aa");
      g.restore();
    }

    for (const s of shots) {
      if (s.enemy) {
        oval(g, s.x, s.y, 19, 19, "#ff20403f");
        oval(g, s.x, s.y, 12, 12, "#f21a40");
        oval(g, s.x, s.y, 7, 7, "#fff797");
      } else {
        line(g, s.x, s.y, s.x, s.y + 32, "#16dfff99", 11);
        line(g, s.x, s.y, s.x, s.y + 30, "#eeffff", 4);
      }
    }
    g.restore();
    if (respawn <= 0) {
      for (let i = 0; i < converts.length; i++) {
          const f = i === converts.length - 1 ? tractor / 0.82 : 0;
          const u = flank(i) * (1 - f) + originX * f,
            v = flankY(flank(i)) * (1 - f) + originY * f;
          if (f) {
            line(g, x, y, u, v, "#21ffff88", 36 * f);
            line(g, x, y, u, v, "#edffff", 6);
          }
          g.save();
          g.translate(u, v);
          g.rotate(Math.PI * f);
          ring(g, 0, 0, 34, "#7fffe0");
          if (!art(g, foe(converts[i]), 0, 0, 68)) g.drawImage(ships[converts[i]], -34, -34, 68, 68);
          g.restore();
        }
      g.save();
      g.translate(x, y);
      g.rotate(lean);
      for (const X of [-18, 18]) {
        const length = 54 + Math.sin(t * 44) * 11;
        oval(g, X, 45, 10, length * 0.4, "#1c88ff99");
        oval(g, X, 41, 5, length * 0.27, "#a1ffff");
      }
      if (immune > 0) {
        oval(g, 0, 0, 60, 60, "#33eaff33");
        ring(g, 0, 0, 60, "#9cffff");
      }
      if (wave === 1 && !captured && !wing && age < 3.2 && !art(g, "shipviolet", -54, 30, 56)) g.drawImage(ships[0], -79, 4, 51, 51);
      if (wing && !art(g, "shipviolet", 60, 8, 76)) g.drawImage(ships[0], 22, -29, 70, 70);
      if (!art(g, "shiphero", 0, 0, 122)) g.drawImage(ships[0], -60, -60, 120, 120);
      g.restore();
    } else {
      ring(g, x, y, (0.75 - respawn) * 155, "#ff9947");
      oval(g, x, y, respawn * 76, respawn * 76, "#ffbe4699");
    }
    if (burst > 0) ring(g, x, y, (0.66 - burst) * 900, "#75ffff");
    ring(g, 360, 837, 40, focus === 4 ? "#ffde65" : "#6ae2fe", Math.max(0.03, focus / 4));
    oval(g, 360, 837, 34, 34, "#10183d");
    if (focus === 4 && !rd) art(g, "bolt", 360, 837, 51);
    else label(g, "◎", 360, 837, 41);
    if (rd && targetLane < 0 && correction <= 0) {
      const port = clamp(Math.round((tx - 120) / 240), 0, 2);
      if (Math.abs(tx - lane(port)) < 53) ring(g, x, y, 66, "#9bf7ff");
    }
    if (freeze > 0) art(g, "ice", 33, 261, 39);
    if (rd && correction <= 0) {
      for (let i = 0; i < rd.options.length; i++) {
        const X = lane(i),
          hint = c.hintOn && rd.target === face(i);
        if (targetLane === i) {
          line(g, x, y, X, py, "#93fff9aa", 24);
          line(g, x, y, X, py, "#fff9ab", 6);
          ring(g, X, py, 65, "#ffef9b");
        }
        line(g, X, py - 90, X, py, "#84edf888", 10);
        ring(g, X, py, 57, "#42f7ff55");
        g.save();
        g.translate(X, py);
        g.rotate(t * 2);
        for (let j = 0; j < 2; j++) {
          ring(g, 0, 0, 58, hint ? "#ffcf4e" : "#6cf4ff", 0.32);
          oval(g, 0, -58, 6, 6, "#fff");
          g.rotate(Math.PI);
        }
        g.restore();
        c.item(g, face(i), rd.mode, X, py, 108, rowCard(lanes, hint));
      }
    }
    if (rd && correction > 0) {
      slab(g, 118, 467, 484, 128, "#120d30ee", 25);
      c.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 230, 531, 85);
      label(g, rd.target.es, 440, 531, 38, "#ffdd75", 280);
    }
    slab(g, 14, 176, 692, 51, "#100d2bea", 18);
    art(g, boss() ? flagship : "shiphero", 61, 201, 37);
    label(g, boss() ? String(charge) + "/" + c.goal : wave + "/" + waves, 127, 202, 26, "#9df6fc");
    label(
      g,
      challenge()
        ? Math.min(100, Math.round((100 * landed) / Math.max(1, aimed))) + "%"
        : wing
          ? "×2"
          : captured
            ? "SOS"
            : "×" + mult,
      278,
      202,
      25,
      "#ffd06d",
    );
    for (let i = 0; i < 3; i++) slab(g, 373 + 31 * i, 194, 25, 15, i < shield ? "#58edff" : "#443657", 6);
    label(g, String(score).padStart(6, "0"), 587, 202, 26, "#e2eaff");
    if (boss() && units.length) {
      slab(g, 120, 235, 480, 12, "#36204e", 5);
      slab(g, 120, 235, (480 * units[0].hp) / bossMax, 12, "#ff4385", 5);
    }
    if (boss() && charge < c.goal && units.length && units[0].hp <= armorFloor()) art(g, "lock", units[0].x, units[0].y, 54);
    if (laser > 0) {
      slab(g, 360 - 60 * laser, 169, 120 * laser, 8, "#ffe661", 4);
    }
  }
  onSurge(c, () => {
    for (const shot of shots) if (shot.enemy) shot.y = 1100;
    laser = 4.8;
    shield = 3;
  });
  return {
    destroy: unmount,
    dir(d: string) {
      steer(tx + (d === "right" ? 28 : d === "left" ? -28 : 0), ty + (d === "down" ? 28 : d === "up" ? -28 : 0));
    },
    update,
    draw,
    act: precision,
    down(p: Pt) {
      if (Math.abs(p.x - 360) < 58 && Math.abs(p.y - 837) < 56) {
        precision();
        return;
      }
      drag = p;
      steer(p.x, p.y - 62);
    },
    move(p: Pt) {
      if (drag) {
        steer(tx + (p.x - drag.x) * 1.2, ty + (p.y - drag.y) * 1.2);
        drag = p;
      }
    },
    up() {
      drag = undefined;
    },
    hint() {
      cue("tick", x);
    },
    solve() {
      if (respawn > 0 || victory || strike) return;
      if (rd && correction <= 0 && approach > 1.6) {
        if (targetLane < 0) targetLane = (rd.options.indexOf(rd.target) + shift) % 3;
        steer(lane(targetLane), 700);
        return;
      }
      let target = units[0],
        dist = Infinity;
      for (const u of units) {
        const d = Math.abs(x - u.x) + Math.max(0, u.y - 530);
        if (d < dist) {
          target = u;
          dist = d;
        }
      }
      if (carrier && wave === 1 && age < 3.2 && carrier.hp > 0) {
        steer(carrier.x, 831);
        return;
      }
      if (captured && carrier) target = carrier;
      let X = boss() ? 360 + Math.sin((age + 0.39) * (0.95 + level * 0.018)) * 203 : (target?.x ?? 360);
      for (const s of shots)
        if (s.enemy && s.y > y - 175 && s.y < y && Math.abs(s.x - x) < 60) X = x + (x > 360 ? -136 : 136);
      if (railX && railClock < 1.6 && Math.abs(X - railX) < 70) X = railX + (railX > 360 ? -125 : 125);
      steer(X, 840);
    },
    dbg: () => ({
      ship: { x, y },
      rank,
      focus,
      mult,
      aimed,
      landed,
      perfect,
      escapes,
      blitz,
      deflected,
      tagged,
      freeze,
      rescuedThisWave,
      units: units.map(({ x, y }) => ({ x, y })),
      shots,
      railClock,
      railX,
      age,
      tx,
      ty,
      approach,
      boss: boss(),
      wave,
      charge,
      skipped,
      py,
      shift, targetLane, strike,
      target: rd ? (rd.options.indexOf(rd.target) + shift) % 3 : -1,
      correction,
      laser,
      respawn,
      shield,
      score,
      wing,
      captured,
      rescues,
      raids,
      passed,
      combo,
      bonus,
      n: units.length,
      hp: units[0]?.hp,
      enemyShots: shots.filter((s) => s.enemy).length,
      victory,
    }),
  };
}
