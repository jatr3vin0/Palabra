import { plinth, token } from "./relief";
import { across, more, stage } from "../stage";
import { art, scene } from "./paint";
import { padStart } from "./padStart";
import { threeStations } from "./listening";
import { onSurge } from "./surge";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";

import { clamp, rowCard } from "../draw";
import { line, slab, oval, ring, retain, type G } from "./field";
export const invasores: GameDef = {
  id: "invasores",
  mechanic: "invaders",
  name: { es: "Invasores de Palabras", en: "Word Invaders" },
  icon: "👾",
  theme: "night",
  goal: 8,
  howto: {
    es: "Deslízate y dispara. Estaciónate bajo el refugio nombrado para repararlo.",
    en: "Slide and fire. Park under the named shelter to repair it.",
  },
  make: (c) => padStart(c, "invasores", outpost(c, true)),
};
type Drone = { col: number; row: number; shell: boolean };
type Block = Pt & { armor?:number;live: boolean; id: number };
function text(g: G, t: string, x: number, y: number, size = 27, col = "#fff9ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
const depot = (i: number) => 133 + i * 227;
const depots = [0, 1, 2].map(depot);
export function outpost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const zone = Math.min(4, Math.floor((level - 1) / 2));
  const sector = Math.min(10, level) - 1;
  const land = ["space", "jungle", "snow", "planet", "deep", "lab", "volcano", "night", "cyber", "station"][sector];
  const raider = [
    "",
    "beeplane",
    "bat",
    "butterfly1",
    "jellyfish",
    "robot1",
    "e-rocket",
    "e-ghost",
    "robotguard",
    "warship",
  ][sector];
  const flagship = level === 5 || level >= 10;
  const waves = 3;
  const flagshipX = () => 360 + Math.sin(clock) * 98;
  let recovery = 0,
    recoveryX = 0,
    prisms = 3;
  function protection() {
    const hud = (c as GameCtx & { hud?: () => { shield: number; revive: number } }).hud?.();
    return c.lives + (hud?.shield ?? 0) + (hud?.revive ?? 0);
  }
  let spark = 0,
    sender = 0,
    shellCount = 0,
    shellMax = 0;
  let recoil = 0,
    collapse = 0,
    signal: Drone | undefined,
    warning = 0;
  const sky = ["#0b1128", "#24103b", "#102e40", "#3a1830", "#131238"][zone];
  const light = ["#69fff2", "#ff96e8", "#b4fc64", "#ffb558", "#a697ff"][zone];
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], X: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((X - 360) / 410, -1, 1) });
  }
  let lens = -1,
    beam = 0,
    pulse = 0,
    impact = 0,
    stepping = 0;
  const fleet: Drone[] = [],
    cover: Block[] = [],
    rain: (Pt & { type: number; origin: number })[] = [];
  let wave = 0,
    x = 360,
    aim = x,
    shift = 0,
    dx = 1,
    drop = 0,
    clock = 0,
    fire = 0,
    heat = 0,
    shield = 0,
    wait = 0,
    down = false,
    bolt: Pt | undefined,
    score = 0,
    shots = 0,
    kills = 0,
    chips = 0,
    turns = 0,
    enemyTurn = 0,
    bounty = -80,
    bonus = 0;
  let beat = 0,
    tempo = 0,
    reminder = 0,
    repelled = false,
    counter = 0,
    chain = 0,
    jackpot = 0;
  const heldAt = Array<number>(7).fill(0);
  const pauses = Array<number>(7).fill(0);
  const formations = [
    "012210",
    "210012",
    "020202",
    "202020",
    "0011221",
    "2211002",
    "0210120",
    "1202101",
    "1021201",
    "2010212",
  ];
  const shape = formations[sector];
  const width = () => 6 + Number(level > 4);
  const pace = () =>
    fleet.length === 1 ? 211 + level * 2 : 44 + level * 2 + wave * 6 + 92 * (1 - fleet.length / (width() * 3)) ** 2;
  const X = (a: Drone) => (pauses[a.col] ? heldAt[a.col] : shift + 100 + a.col * (520 / (width() - 1))),
    Y = (a: Drone) =>
      267 +
      a.row * 71 +
      drop +
      Number(shape[wave === 2 ? width() - 1 - a.col : a.col]) * (zone === 0 ? 23 : 32) +
      (level === 3 || level === 4 || level >= 8 ? 19 * Math.sin(clock * 2 + a.col * 1.3) : 0) +
      (zone >= 2 ? 15 * Math.sin(clock * 2.3 + a.col) : 0) +
      (zone === 4 ? 12 * Math.sin(a.row + clock * 3) : 0);
  let call: Round | undefined,
    cooldown = 0,
    hover = 0,
    selected = -1,
    repairs = 0;
  // Each repaired shelter powers a fraction of the wave. Missed shots
  // still cost firing time, but only destroyed drones consume the charge.
  const quota = () => Math.ceil((wave * c.goal) / waves);
  let charge = 0,
    docking = false;
  const shelters = threeStations();
  function repair(dt: number) {
    if (!radio || charge || c.progress >= quota()) return;
    if (!call) {
      cooldown -= dt;
      if (c.cruising || cooldown > 0) return;
      tracked = undefined;
      call = c.round(3, { speak: false });
      shelters.place(call);
      c.setPrompt({ say: call.target.es, es: call.target.es });
      replay();
      docking = false;
      down = false;
      queuedShot = false;
      stepping = 0;

      selected = -1;
      hover = 0;
    }
    if (!docking) return;
    const place = Math.round((x - depot(0)) / 227);
    if (Math.abs(aim - x) > 8 || place < 0 || place > 2 || Math.abs(x - depot(place)) > 65) {
      hover = 0;
      selected = -1;
      return;
    }
    if (place !== selected) {
      selected = place;
      hover = 0;
    }
    hover += dt;
    if (hover < 0.68) return;
    const w = call.target,
      ok = call.options[place] === w;
    const before = protection();
    c.answer(ok, x, 733, w);
    for (let row = 0; row < 3; row++)
      c.fx.burst(depot(place), 790 - row * 66, ok ? "#6cfff1" : "#ff5528", ok ? 23 + c.combo * 2 : 37);
    c.setPrompt({ say: "", sub: ok ? "⚡" : "✕" });
    if (ok) {
      for (const b of cover) if (b.id === place) {b.live=true;b.armor=1+(place+level)%2;}
      shield = 4.6;
      score += 300;

      shelters.powered(place);
      repairs++;
      // A clean run of repairs can restore a damaged hull, never bank extra lives.
      if (c.combo > 0 && c.combo % 4 === 0 && (c.lives < 3 || prisms < 3)) {
        if (c.lives < 3) c.lives++;
        prisms = Math.min(3, prisms + 1);
        recovery = 0.84;
        recoveryX = x;
        cue("sparkle", x, 0.52);
      }
      lens = place;
      beam = 0.64;
      pulse = 0.15;
      impact = 0;
      cue("field", x, 0.5);
      charge = Math.ceil(fleet.length / (quota() - c.progress + 1));
      // The last docking links all three emitters. No cleanup after the word.
      if (c.progress === c.goal) {
        collapse = 2.3;
        rain.length = 0;
        signal = undefined;
        cue("power", x);
      }
    } else {
      shield = 0;
      lens = -1;
      impact = 0.8;
      chain = 0;
      for (const b of cover) if (b.id === place) b.live = false;
      if (protection() < before) {
        prisms--;
        cue("glass", x);
        c.fx.burst(294 + prisms * 66, 808, "#ffc275", 26);
        if (!prisms && !c.over) {
          for (const b of cover) b.live = false;
          cue("boombig", 360);
          c.finish(false);
        }
      }
    }
    call = undefined;
    cooldown = ok ? 0 : 1.2;
  }
  function setup() {
    tracked = undefined;
    call = undefined;
    cooldown = 0;
    charge = 0;
    beam = 0;
    lens = -1;
    impact = 0;
    wave++;
    signal = undefined;
    queuedShot = false;
    down = false;

    repelled = false;
    tempo = beat = 0;
    pauses.fill(0);

    shift = drop = clock = heat = enemyTurn = 0;
    fire = wave === 1 && level === 1 ? 5.1 : 1.7;
    dx = wave === 1 ? 1 : -1;
    bolt = undefined;
    rain.length = 0;
    cover.length = 0;
    spark = shellCount = 0;
    // The first hulls appear by themselves on the front line. Knocking
    // their shell back at the flagship interrupts its support fire.
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < width(); col++) {
        const shell = row === 2 && (flagship || (level >= 3 && (col + wave) % 2 === 0) || wave === 3);
        fleet.push({ row, col, shell });
        if (shell) shellCount++;
      }
    shellMax = shellCount;
    for (let i = 0; i < 3; i++)
      for (let j = -3; j <= 3; j++)
        for (let k = 0; k < 3; k++) {
          if ((k === 0 && Math.abs(j) === 3) || (k === 2 && Math.abs(j) <= 1)) continue;
          cover.push({ id: i, x: depot(i) + j * 21, y: 735 + k * 21, live: true });
        }
  }
  let tracked: Drone | undefined;
  let queuedShot = false;
  setup();
  function shoot() {
    if (collapse || wait) return;
    if (call) {
      if (!docking) cue("tick", x);
      aim = depot(clamp(Math.round((aim - depot(0)) / 227), 0, 2));
      docking = true;
      return;
    }
    if (charge && lens >= 0) {
      if (heat > 0 || beam > 0.17) {
        queuedShot = true;
        return;
      }
      queuedShot = false;
      shots++;
      beam = 0.45;
      pulse = 0.06;
      heat = 0.74;
      c.sfx("flip");
      return;
    }
    if (!c.over && (wait || heat || bolt)) {
      queuedShot = true;
      return;
    }
    if (wait || heat || bolt || c.over || (radio && !charge)) return;
    queuedShot = false;
    bolt = { x, y: 852 };
    heat = 0.32;
    shots++;
    c.sfx("flip");
  }
  function chip(p: Pt) {
    for (const b of cover)
      if (b.live && Math.abs(b.x - p.x) < 13 && Math.abs(b.y - p.y) < 14) {
        if(b.armor) b.armor--;else b.live = false;
        chips++;
        cue("brick", b.x, 0.35);
        c.fx.burst(b.x, b.y, "#61e6bf", 4);
        return true;
      }
    return false;
  }
  function prime() {
    const a = fleet[(enemyTurn++ * 5 + 3) % fleet.length];
    let low = a;
    for (const f of fleet) if (f.col === a.col && f.row > low.row) low = f;
    signal = low;
    warning = Math.max(0.8, 0.72 * c.speed);
    cue("switch", X(low), 0.33);
  }
  function fireBack(low: Drone) {
    const type = level === 1 ? 0 : level === 2 ? 1 : level === 3 ? 2 : (enemyTurn + level + Number(shape[low.col])) % 3;
    if (pauses[low.col]) {
      fire = 0.45;
      return;
    }
    cue(type === 2 ? "fire" : type === 1 ? "whip" : "zap", X(low), 0.35);
    rain.push({ x: X(low), y: Y(low) + 25, type, origin: X(low) });
    if (flagship && shellCount > 0) {
      const u = flagshipX();
      rain.push({ x: u, y: 235, type: 2, origin: u });
      cue("zapbig", u, 0.34);
    }
    if ((level === 5 || zone >= 3) && enemyTurn % 3 === 0)
      for (const j of [-1, 1]) {
        const u = X(low) + j * 72;
        rain.push({ x: u, y: Y(low) + 15, type: 1, origin: u });
      }
    fire = 1.2 - wave * 0.09 - level * 0.035;
  }
  function tick(dt: number) {
    if (recoil > 0) {
      recoil -= dt / c.speed;
      return;
    }
    recovery = Math.max(0, recovery - dt);
    impact = Math.max(0, impact - dt);
    if (collapse > 0) {
      const before = collapse;
      collapse = Math.max(0, collapse - dt);
      if (before > 1.55 && collapse <= 1.55) {
        for (const a of fleet) c.fx.burst(X(a), Y(a), light, 19);
        score += fleet.length * 200;
        kills += fleet.length;
        fleet.length = charge = beam = 0;
        cue("boombig", 360, 0.78);
        c.fx.burst(360, 350, "#ffcf55", 75);
        recoil = 0.075;
      }
      if (!collapse) {
        cue("confetti", 360);
        wait = 0.6;
      }
      return;
    }
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (wave === waves) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    repair(dt);
    // A fire button held over from combat cannot select a new word.
    if (call && !docking) return;
    // Sliding to a shelter must not use up combat time or move the attackers.
    if (call) {
      x += clamp(aim - x, -dt * 995, dt * 995);
      return;
    }
    spark = Math.max(0, spark - dt);
    clock += dt;
    heat = Math.max(0, heat - dt);
    shield = Math.max(0, shield - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (tracked) {
      if (key || !charge || !fleet.includes(tracked)) tracked = undefined;
      else aim = clamp(X(tracked), 32, 688);
    }
    stepping = key ? stepping + dt : 0;
    if (key && !call && stepping > 0.095) aim = clamp(aim + dt * 590 * key, 32, 688);
    x += clamp(aim - x, -dt * 995, dt * 995);

    if (tracked && Math.abs(x - aim) < 16 && !heat) {
      shoot();
      tracked = undefined;
    } else if (!tracked && !call && (down || c.held("up") || (queuedShot && !heat && !bolt))) shoot();
    if (clock > 4) bounty += dt * 125;
    if (bounty > 815) bounty = -250;
    tempo += dt;
    if (tempo > 27 / pace()) {
      tempo = 0;
      beat++;
      cue(beat % 4 ? "clave" : "drum1", 360, 0.31);
      for (let i = 0; i < 7; i++) if (pauses[i] > 0) pauses[i]--;
    }
    shift += pace() * dt * dx;
    for (const a of fleet) {
      if ((dx > 0 && X(a) > 673) || (dx < 0 && X(a) < 47)) {
        dx *= -1;
        drop += 8 + wave;
        cue("servo", X(a), 0.35);
        turns++;
        break;
      }
    }
    for (const a of fleet)
      if (Y(a) > 828) {
        // They landed: one heart, and the survivors are thrown back up.
        drop -= 260;
        c.fx.burst(360, 828, "#ff6b3d", 60);
        c.hurt(360, 860);
        return;
      }
    if (signal) {
      warning -= dt;
      if (warning <= 0) {
        fireBack(signal);
        signal = undefined;
      }
    } else if ((fire -= dt) <= 0) prime();
    for (const p of rain) {
      p.y += dt * (p.type === 2 ? 195 : 243);
      if (p.type === 1) p.x = p.origin + Math.sin(p.y * 0.041) * 38;
      if (chip(p)) p.y = 1100;
      if (shield && p.y > 833 && Math.abs(p.x - x) < 48) {
        cue("metalsmall", p.x, 0.35);
        c.fx.burst(p.x, p.y, light, 7);
        p.y = 1100;
      }
      if (!shield && p.y > 861 && p.y < 920 && Math.abs(p.x - x) < 36) {
        p.y = 1100;
        shield = 2;
        c.hurt(x, 902);
        if (c.over) return;
      }
    }
    retain(rain, (p) => p.y < 991);
    if (beam > 0 && charge) {
      beam = Math.max(0, beam - dt);
      pulse = Math.max(0, pulse - dt);
      if (pulse <= 0) {
        pulse = 1;
        if (!flagship && clock > 4 && Math.abs(x - bounty) < 45) {
          bonus++;
          score += 500;
          c.extraCoins += 2;
          if (Math.abs(bounty - 360) < 90) {
            jackpot++;
            shield = 6;
          }
          cue("coins", bounty);
          c.fx.burst(bounty, 204, "#ffc651", 28);
          bounty = -370;
        }
        for (const a of rain)
          if (Math.abs(a.x - x) < 22) {
            cue("metalsmall", a.x, 0.32);
            c.fx.burst(a.x, a.y, "#ffce74", 6);
            a.y = 1100;
            counter++;
            score += 25;
          }
        for (let i = fleet.length - 1; i >= 0 && charge; i--) {
          const a = fleet[i],
            u = X(a),
            v = Y(a);
          const offset = Math.abs(u - x);
          if (Math.abs(offset - spread(v)) < 36 || offset < 25) {
            destroyDrone(i, offset < 27);
            return;
          }
        }
      }
    }
    if (!bolt) return;
    for (const p of rain)
      if (Math.abs(p.x - bolt.x) < 17 && Math.abs(p.y - bolt.y) < 21) {
        c.fx.burst(p.x, p.y, "#ffce74", 5);
        p.y = 1100;
        bonus++;
        counter++;
        score += 25;
        if (counter % 3 === 0) {
          shield = 3;
          c.sfx("jump");
        }
      }
    bolt.y -= dt * 1120;
    if (bolt.y < 166) {
      bolt = undefined;
      return;
    }
    if (Math.abs(bolt.x - bounty) < 51 && Math.abs(bolt.y - 204) < 25 && clock > 4) {
      bonus++;
      const jackpotHit = Math.abs(bounty - 360) < 90;
      score += jackpotHit ? 1000 + (shots % 7) * 100 : 100 + (shots % 7) * 25;
      if (jackpotHit) {
        jackpot++;
        shield = 6;
        c.fx.popup(360, 336, "★ " + score, "#ffe48d");
      }
      c.extraCoins += 2;
      shield = Math.max(shield, 4);
      bounty = -370;
      bolt = undefined;
      cue("coins", x);
      return;
    }
    for (let i = fleet.length - 1; i >= 0; i--) {
      const a = fleet[i];
      if (Math.abs(X(a) - bolt.x) > 32 || Math.abs(Y(a) - bolt.y) > 27) continue;
      destroyDrone(i, Math.abs(X(a) - bolt.x) < 14);
      return;
    }
  }
  function spread(y: number) {
    return Math.max(0, (728 - y) * (level === 6 || level >= 9 ? 0.12 + 0.09 * Math.sin(clock * 2) : 0.15));
  }
  function destroyDrone(i: number, correct: boolean) {
    const a = fleet[i];
    if (a.shell) {
      a.shell = false;
      shellCount--;
      spark = 0.42;
      sender = X(a);
      recoil = 0.06;
      score += 80;
      cue("glass", sender, 0.5);
      c.fx.burst(sender, Y(a), light, 18);
      if (flagship && !shellCount) {
        cue("thunder", 360, 0.6);
        c.fx.burst(flagshipX(), 196, light, 38);
        rain.length = 0;
      }
      return;
    }
    if (correct && fleet.length === 1) score += 750;
    if (a.row === 2) {
      heldAt[a.col] = X(a);
      pauses[a.col] = 2;
      score += correct ? 250 : 50;
    }
    if (correct && drop + 413 > 795 && !repelled) {
      drop -= 8 + wave;
      repelled = true;
      shield = 3;
    }
    if (correct) {
      chain++;
      score += chain * 40;
    } else chain = 0;
    if (a === signal) {
      signal = undefined;
      fire = 0.5;
      counter++;
      cue("metalsmall", X(a));
      score += 125;
    }
    recoil = 0.05;
    fleet.splice(i, 1);
    score += (3 - a.row) * 40;
    kills++;
    if (radio && --charge === 0) {
      beam = 0;
      cooldown = 0.45;
    }
    impact = 0.34;
    if (kills % 4 === 0) shield = 5;
    cue(a.row === 0 ? "popbig" : a.row === 1 ? "squish" : "boom", X(a), 0.6);
    c.fx.burst(X(a), Y(a), light, 22 + Math.min(chain, 7));
    bolt = undefined;
    if (!fleet.length) {
      wait = 1.6;
      rain.length = 0;
      for (let k = 0; k < 5; k++) c.fx.burst(90 + k * 135, 390 + (k % 2) * 120, light, 34);
      cue(wave === 1 ? "levelup" : "confetti", 360, 0.65);
    }
  }
  function replay() {
    if (!call || c.over) return;
    reminder = c.t + 6;
    c.say(call.target.es);
  }
  function update(dt: number) {
    if (call && c.t >= reminder) replay();
    const n = Math.ceil(dt * c.speed * 125);
    for (let i = 0; i < n && !c.over; i++) tick((dt * c.speed) / n);
  }
  function steer(p: Pt) {
    tracked = undefined;
    if (call) {
      docking = true;
      const i = clamp(Math.round((p.x - depot(0)) / 227), 0, 2);
      aim = Math.abs(p.y - 630) < 100 && Math.abs(p.x - depot(i)) < 82 ? depot(i) : clamp(p.x, 32, 688);
    } else aim = clamp(p.x, 32, 688);
  }
  function solve() {
    if (collapse || wait || c.over || !fleet.length) return;
    if (call) {
      steer({ x: depot(call.options.indexOf(call.target)), y: 908 });

      return;
    }
    for (const p of rain)
      if (!shield && p.y > 749 && p.y < 922 && Math.abs(p.x - x) < 88) {
        aim = p.x + (p.x < 127 || (p.x < 576 && x >= p.x) ? 91 : -91);
        return;
      }
    let left = 720,
      right = 0;
    for (const a of fleet) {
      left = Math.min(left, X(a));
      right = Math.max(right, X(a));
    }
    let best = Infinity,
      dest = x;
    for (const a of fleet) {
      const travel = (pace() * (852 - Y(a) - 20)) / 1120;
      const edge = dx > 0 ? 673 - right : left - 47;
      const u = X(a) + dx * (travel > edge ? 2 * edge - travel : travel);
      let cost = Math.abs(x - u) + a.col * 17 - a.row * 172;
      for (const b of cover) if (b.live && Math.abs(b.x - u) < 13) cost += 21;
      if (cost < best) {
        best = cost;
        dest = u;
      }
    }
    for (const p of rain) if (!shield && p.y > 773 && p.y < 925 && (dest - p.x) * (x - p.x) <= 0) return;
    steer({ x: dest, y: 920 });
    if (Math.abs(x - aim) < (fleet.length === 1 ? 33 : 21)) shoot();
  }
  let fireButton: Element | null = null;
  function draw(g: G) {
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, zone === 4 ? 3 : 0, { scroll: clock * 3 });
    for (let i = 0; i < (painted ? 0 : more(95)); i++)
      oval(g, across(i * 1537), (i * 669 + clock * 15) % 1000, 1 + (i % 3), 2, "#8da5df88");
    const planet = zone % 2 ? 166 : 552;
    if (!painted) {
      oval(g, planet, 456, 149, 149, light + "42");
      oval(g, planet - 26, 427, 142, 142, sky);
    }
    if (zone >= 1 && !painted) {
      g.save();
      g.translate(planet, 456);
      g.rotate(-0.38);
      g.strokeStyle = light + "70";
      g.lineWidth = 8;
      g.beginPath();
      g.ellipse(0, 0, 231, 42, 0, 0, Math.PI);
      g.stroke();
      g.restore();
    }
    g.fillStyle = "#06102952";
    g.fillRect(stage.l, 0, stage.r - stage.l, 1000);
    text(g, "◆ " + wave + " / " + waves, 111, 179, 24);
    text(g, String(score).padStart(6, "0"), 604, 179, 24, "#ffd45d");
    if (flagship && !collapse && !wait) {
      const u = flagshipX();
      if (signal && shellCount) line(g, u, 226, u, 830, "#ff994b65", 6);
      if (spark) line(g, sender, 404, u, 196, light, 14 * spark);
      art(g, level === 5 ? "crab" : "bossalien", u, 196 - 22 * spark, 90, { rot: Math.sin(clock * 2) * 0.12 + spark });
      if (shellCount) ring(g, u, 196, 47, light, shellCount / shellMax);
    }
    if (clock > 4 && !flagship) {
      if (!art(g, "mothship1", bounty, 206, 66, { rot: Math.sin(clock * 4) * 0.1 }))
        oval(g, bounty, 207, 52, 11, "#ffcd5c");
    }
    if (collapse) {
      const size = collapse > 1.55 ? 1 : collapse / 1.55;
      for (let i = 0; i < 3; i++) {
        const u = depot(i);
        if (collapse > 1.55) {
          line(g, u, 752, 360, 350, light, 32);
          line(g, u, 752, 360, 350, "white", 9);
        }
        art(g, "crystal", u, 755, 75);
      }
      art(g, level === 5 ? "crab" : flagship ? "bossalien" : "mothship1", 360, 350, 190 * size, {
        rot: (1 - size) * 5,
      });
      if (collapse <= 1.55) ring(g, 360, 350, 330 * (1 - size), light);
    } else if (charge && !beam && !wait) {
      // Sight lines predict all three rays while the pilot aims.
      for (let j = -1; j <= 1; j++) {
        const end = x + j * spread(246);
        line(g, x, 730, end, 246, light + "87", 3);
        ring(g, end, 246, 10 + Math.sin(clock * 6) * 3, light);
      }
    }
    if (beam > 0 && !collapse) {
      g.save();
      g.globalAlpha = Math.min(1, beam * 4);
      g.globalCompositeOperation = "lighter";
      for (let j = -1; j <= 1; j++) {
        if (!j) g.globalAlpha = c.combo >= 3 ? 1 : 0.45;
        else g.globalAlpha = 1;
        const end = x + j * spread(246);
        line(g, x, 733, end, 246, light + "47", 42 + Math.sin(c.t * 12) * 8);
        line(g, x, 733, end, 246, light, 13);
        line(g, x, 733, end, 246, "white", 5);
      }
      line(g, depot(lens), 756, x, 732, light, 14);
      line(g, x, 853, x, 731, "#f9ffec", 11);
      g.restore();
    }
    if (!collapse)
      for (const a of fleet) {
        const u = X(a) + (recoil > 0 ? 4 * Math.sin(c.t * 80) : 0),
          v = call ? Math.min(Y(a), 480 + a.row * 26) : Y(a),
          col = ["#ff7599", "#a595ff", "#64e6d8"][a.row];
        const beat = Math.sin(clock * 9 + a.col) * 9;
        if (charge && !call && !beam && !wait) {
          const offset = Math.abs(u - x);
          if (a === tracked || offset < 25 || Math.abs(offset - spread(v)) < 36) {
            const radius = a === tracked ? 42 + 4 * Math.sin(clock * 9) : 33;
            for (const side of [-1, 1]) {
              const edge = u + side * radius;
              line(g, edge, v - 15, edge, v + 15, "#a6fff0", 5);
              for (const sign of [-1, 1]) line(g, edge, v + sign * 15, edge - side * 9, v + sign * 15, "#a6fff0", 4);
            }
          }
        }
        if (a.shell) ring(g, u, v, 34, light);
        if (a === signal && !call) {
          ring(g, u, v, 39 + warning * 13, "#ff9b32");
          line(g, u, v + 36, u, 831, "#ff603b70", 5);
        }
        const wing = raider && (a.row === 2 || (wave === 3 && a.row === 0));
        const skin = wing ? raider : `alien${a.row + 1}${Math.floor(clock * 2 + a.col * 0.5) & 1 ? "a" : "b"}`;
        if ((a.row===2&&token(g,level%2?27:30,u,v,64,beat*.05))||art(g, skin, u, v, a.row === 2 ? 58 : 66, { rot: wing || drop > 380 ? beat * 0.012 : 0 })) {
          if (pauses[a.col]) ring(g, u, v, 38, "#98ffff");
          continue;
        }
        for (const j of [-1, 1]) {
          line(g, u + j * 16, v + 6, u + j * 29, v + 19 + beat, col, 8);
          line(g, u + j * 9, v - 11, u + j * 24, v - 27 - beat / 2, col, 6);
        }
        if (zone === 1 || zone === 3) {
          for (const d of [-1, 1]) line(g, u + d * 28, v, u + d * 37, v - 20 + beat, col, 8);
        }
        if (zone >= 2 && a.row === 0) ring(g, u, v, 31, light, 0.84);
        slab(g, u - 28, v - 19, 56, 39, col, zone === 2 ? 1 : 12);
        line(g, u - 15, v - 16, u + 13, v - 16, "#ffffffaa", 4);
        slab(g, u - 22, v - 11, 44, 19, "#142545", 8);
        for (const j of [-1, 1]) oval(g, u + j * 11, v - 2, 5, 6, drop > 380 ? "#ff3232" : "#fff5bc");
        if (pauses[a.col]) ring(g, u, v, 38, "#98ffff");
      }
    for (const a of cover)
      if(a.live)plinth(g,a.x-10,a.y-10,20,17,a.armor===2?3:a.armor?5:2,4);
    if (lens >= 0 && charge && !collapse) {
      const b = depot(lens);
      ring(g, b, 755, 42 + impact * 25, light);
      for (const j of [-1, 1]) {
        line(g, b - 28, 755, b, 755 + j * 33, light, 8);
        line(g, b + 28, 755, b, 755 + j * 33, light, 8);
      }
      oval(g, b, 755, 12, 15, "white");
    }
    if (impact > 0 && lens < 0 && selected >= 0) {
      for (let j = 0; j < 20; j++) {
        const k = 1 - impact / 0.8;
        slab(
          g,
          depot(selected) + Math.sin(j * 3.8) * k * 130,
          745 - k * (j % 6) * 60 + k * k * 180,
          17,
          17,
          j % 2 ? "#ff674b" : "#ffd979",
          3,
        );
      }
    }
    if (call)
      call.options.forEach((w, i) => {
        const u = depot(i);
        const tip = 716 + Math.sin(clock * 6) * 7;
        for (const sign of [-1, 1]) line(g, u + sign * 16, tip - 11, u, tip, "#fff199", 6);
        c.item(g, w, w.emoji ? "w2p" : "w2e", u, 630, 110, rowCard(depots, c.hintOn && w === call!.target));
        if (i === selected) ring(g, u, 630, 68, "#ffda63", hover / 0.68);
      });
    fireButton ??= document.querySelector("#arcade-controls[data-game=invasores] button[data-dir=up]");
    fireButton?.toggleAttribute("data-ready", !!charge && !heat && !wait && !collapse);
    if (charge && heat && !collapse) ring(g, x, 887, 60, "#ffe687", 1 - heat / 0.74);
    if (radio) text(g, "⚡ × " + charge, 590, 220, 26, charge ? "#7dffcf" : "#ffb253");
    if (bolt) {
      line(g, bolt.x, bolt.y, bolt.x, bolt.y + 54, light, 17);
      line(g, bolt.x, bolt.y, bolt.x, bolt.y + 42, "white", 7);
    }
    if (!call)
      for (const a of rain) {
        if (a.type === 2) ring(g, a.x, a.y, 17, "#ffcc61");
        if (a.type === 1) line(g, a.x - 16, a.y - 13, a.x + 9, a.y - 7, "#fa7fff", 7);
        line(g, a.x, a.y - 23, a.x, a.y, "#ff705c", 8);
        oval(g, a.x, a.y, 7, 7, "#fff0c2");
      }
    if (drop > 380 && !call) {
      text(g, "⚠", 360, 510, 47, "#ff7287");
      line(g, 8, 240, 8, 840, "#ff6168", 6 + Math.sin(clock * 15) * 3);
    }

    line(g, stage.l + 12, 840, stage.r - 12, 840, "#f5608144", 3);
    if (shield) ring(g, x, 887, 56, "#93fff2");
    if (!token(g,[24,25,26,28,31][(level-1)%5],x,886,118) && !art(g, "shiphero", x, 886, 116)) {
      slab(g, x - 13, 849, 26, 71, "#e9faff", 13);
      oval(g, x, 890, 10, 18, "#4f59bc");
    }

    for (let i = 0; i < 3; i++) art(g, "crystal", 294 + i * 66, 808, 36, { alpha: i < prisms ? 1 : 0.2 });
    if (recovery && !call)
      art(g, "pwheart", recoveryX, 802 - 250 * (0.84 - recovery), 64, { alpha: Math.min(1, recovery * 4) });
    if (wait) text(g, "✓", 360, 467, 75);
  }
  onSurge(c, () => {
    for (const b of cover) b.live = true;
    rain.length = 0;
    shield = 8;
  });
  return {
    draw,
    update,
    solve,
    move(p: Pt) {
      // The next delivery disarms continuous fire. It must not release
      // the finger that is still steering across the change of wave.
      if (c.ptr.down) steer(p);
    },
    down(p: Pt) {
      steer(p);
      if (!call && charge && !collapse && !wait) {
        let best = 50;
        for (const a of fleet) {
          const distance = Math.hypot(X(a) - p.x, Y(a) - p.y);
          if (distance < best) { tracked = a; best = distance; }
        }
        if (tracked) {
          down = true;
          cue("tick", aim, .38);
          return;
        }
      }
      down = true;
      // Dragging between bays is movement, not a press on the fire button.
      if (!call) {
        shoot();
        if (charge && Math.abs(x - aim) > 60) queuedShot = true;
      }
    },
    cancel() {
      down = queuedShot = docking = false;
      tracked = undefined;
      selected = -1;
      hover = 0;
      aim = x;
    },
    up() {
      down = false;
    },
    act: shoot,
    replay,
    dir(d: Dir) {
      tracked = undefined;
      if (call && d !== "up") docking = true;
      if (d === "up") shoot();
      else if (d !== "down") {
        const sign = d === "right" ? 1 : -1;
        if (call) {
          const current = Math.round((aim - depot(0)) / 227);
          aim = depot(clamp(current + sign, 0, 2));
        } else aim = clamp(x + sign * 52, 32, 688);
      }
    },
    dbg: () => ({
      x,
      aim,
      wave,
      clock,
      shots,
      kills,
      chips,
      chain,
      jackpot,
      counter,
      beat,
      repelled,
      repairs,
      charge,
      collapse,
      shellCount,
      prisms,
      loading: !!call,
      selected,
      hover,
      turns,
      bonus,
      shield,
      drop,
      pace: pace(),
      live: fleet.length,
      fleet: fleet.map((a) => ({ x: X(a), y: Y(a), col: a.col, row: a.row })),
      dx,
      rain,
      heat,
      cover,
      bolt,
    }),
  };
}
