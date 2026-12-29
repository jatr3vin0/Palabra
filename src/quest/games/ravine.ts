import { effect } from "./coach";
import { stage } from "../stage";
import { art, fill, plain, scene } from "./paint";
import { navigate } from "./listening";
import { pace } from "./playHelp";
import { padStart } from "./padStart";
import { onSurge } from "./surge";


import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { slab, oval, line, ring, runner, type G } from "./field";
export const carriles: GameDef = {
  id: "carriles",
  mechanic: "lane-runner",
  name: { es: "Corre por el Carril", en: "Lane Runner" },
  icon: "🏃",
  theme: "cave",
  goal: 8,
  howto: {
    es: "Salta, deslízate y gira hacia la señal nombrada.",
    en: "Jump, slide and turn toward the named sign.",
  },
  make: (c) => padStart(c, "carriles", ravine(c, true)),
};
type Obstacle = { kind: "log" | "branch" | "pit" | "gap" | "turn" | "coin"; z: number; lane: number };
const span = 125;
function label(g: G, t: string, x: number, y: number, size = 28, col = "#fff4cc") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
function poly(g: G, color: string, ...v: number[]) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
  g.closePath();
  g.fill();
}
export function ravine(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const track: Obstacle[] = [];
  const [land, shore, tree, post, barrier] = [
    ["lagoon", "meadow", "oak", "flowers", "crocopen"],
    ["jungle", "water", "r-palm", "jungleflower", "crocopen"],
    ["ruins", "desert", "column", "ruin", "boulder"],
    ["waterworks", "brick", "r-sluice", "lamp", "boulder"],
    ["peaks", "snow", "snowpine", "icerock", "icerock"],
    ["cave", "cave", "crystal", "icerock", "crystal"],
    ["volcano", "earth", "redrock", "torch", "redrock"],
    ["g16", "desert", "r-torchpost", "column", "campfire"],
    ["night", "night", "lamp", "mushroom", "crystal"],
    ["palace", "marble", "banner", "r-arch", "r-lockgate"],
  ][level - 1];
  let previous = -2, run = 0, shift = 0, freeze = 0, bufferedWave = false;
  const finale = () => c.progress === c.goal - 1;
  const exit = () => c.progress >= c.goal;
  const stages = radio ? c.goal : 6;
  let finish = 0;
  const reach = Math.min(4, Math.floor((level - 1) / 2));
  // Sky, mist, cliffs, water, foam, rail. Each reach changes the channel too.
  const [night, dawn, rock, water, foam, rail] = [
    ["#532364", "#ffbc72", "#823b4b", "#105570", "#8bfdef", "#ffbe60"],
    ["#0b243d", "#68eab5", "#09525a", "#093e53", "#c2ff63", "#6adcc5"],
    ["#17245e", "#85c7ff", "#384886", "#283d9f", "#cafcff", "#edc2ff"],
    ["#48092f", "#ff7e43", "#762439", "#67252f", "#ffdc63", "#ff9048"],
    ["#170b48", "#b16bfb", "#361a69", "#292569", "#89efff", "#fada7c"],
  ][reach];
  let locked: number | undefined,
    swell = 0,
    smash = 0,
    bank = 0,
    queued: Dir | undefined;
  let grace = 0;
  const finalRun = () => next >= track.length - 5;
  function breaker() {
    if (c.over || exit()) return;
    if (!swell || smash > 0) {
      if (!bufferedWave) c.sfx("switch", { vol: 0.4 });
      bufferedWave = true;
      return;
    }
    bufferedWave = false;
    smash = 1.65 + 0.25 * swell;
    swell = 0;
    c.sfx("wave");
    c.fx.burst(360 + lane * 211, 760, "#76ffff", 44);
  }
  function section(j: number) {
    // Four beats before each fork. The double slaloms cross the full channel.
    const patterns = [
      ["CCCG"], ["CJCG", "JCCG"], ["CBCG", "BCCG"], ["CJBG", "CBJG"],
      ["CGJG", "BGBG", "JGCG"], ["CPBG", "BPGG", "PGJG"],
      ["CJPB", "PGBJ", "BJGP"], ["CBGP", "GJGB", "BPGJ"],
      ["CGPB", "JBPG", "GJBG", "PJGB"], ["CBJG", "PGBG", "JGPB", "BPGJ"],
    ][level - 1];
    const route = patterns[j % patterns.length] + "T";
    const type: Record<string, Obstacle["kind"]> = { C: "coin", J: "log", B: "branch", P: "pit", G: "gap", T: "turn" };
    let side = (j + level) % 2 ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      const kind = type[route[i]];
      track.push({ kind, z: track.length ? track[track.length - 1].z + span : 248, lane: side });
      if (kind === "gap" || (kind === "coin" && level > 1)) side *= -1;
    }
  }
  for (let j = 0; j < stages; j++) section(j);
  finish = track[track.length - 1].z + 220;
  let z = 0,
    lane = 0,
    aim = 0,
    jump = 0,
    slide = 0,
    next = 0,
    coins = 0,
    armor = 0,
    turns = 0,
    vaults = 0,
    ducks = 0,
    stun = 0,
    impact = 0,
    pressure = 0,
    bend = 0,
    bendTarget = 0,
    start: Pt | undefined;
  let call: Round | undefined;
  const trail = "CAMINO";
  let letters = 0,
    magnet = 0,
    near = 0,
    turbo = 0,
    revive = false,

    last = -100,
    clean = true,
    holdTime = 0;
  const band = () => Math.min(2, Math.floor((turns * 3) / stages));
  function route() {
    if (c.cruising || !radio || call || c.progress >= c.goal) return;
    const fork = track[turns * 5 + 4];
    if (!fork || fork.z - z > 480) return;
    call = c.round(3, { speak: false });
    c.setPrompt({ say: call.target.es, es: call.target.es });
    c.say(call.target.es);
    // Vary physical exits after two successful identical turns, even across misses.
    const home = call.options.indexOf(call.target);
    shift = !call.sides && run >= 2 && home - 1 === previous ? 1 + Math.floor(Math.random() * 2) : 0;
    fork.lane = (home + shift) % 3 - 1;
  }
  const speed = () => 90 + Math.min(12, z * 0.003) + level * 0.8;
  // A visible beam behind a coin line is already actionable. The coins
  // must neither consume a crouch nor trigger it a whole span too early.
  const obstacleAhead = () => track[next]?.kind === "coin" ? track[next + 1] : track[next];
  function input(d: Dir) {
    if (c.over) return;
    const obstacle = obstacleAhead();
    if (
      obstacle &&
      (obstacle.z - z) / speed() > 0.58 &&
      ((d === "up" && (obstacle.kind === "pit" || obstacle.kind === "log")) ||
        (d === "down" && obstacle.kind === "branch"))
    ) {
      if (queued !== d) c.sfx("switch", { vol: 0.4 });
      queued = d;
      return;
    }
    if (stun || ((jump || slide) && (d === "up" || d === "down"))) {
      queued = d;
      return;
    }
    if (d === "left" || d === "right") {
      if (next % 5 === 3 && turns > 0 && z - last < 18 && aim === (d === "left" ? -1 : 1)) {
        pressure = Math.min(0.98, pressure + 0.4);
        stun = 0.13;
        return;
      }
      if (track[next]?.kind === "turn") locked = undefined;
      last = z;
      const prior = aim;
      aim = clamp(aim + (d === "left" ? -1 : 1), -1, 1);
      if (prior !== aim) c.sfx("tick", { vol: 0.4, pan: aim * 0.7 });
    } else if (!jump && !slide) {
      if (d === "up") {
        jump = 0.86;
        c.sfx("jump");
      } else {
        slide = 0.82;
        c.sfx("flip");
      }
    }
  }
  const lift = () => 137 * Math.sin((jump * Math.PI) / 0.86);
  const fullHearts = c.lives;
  let buoy = 0, repairs = 0;
  function check(a: Obstacle) {
    let ok = true;
    const aligned = Math.abs(lane - a.lane) < 0.42;
    if (a.kind === "coin") {
      if (aligned || magnet > 0) {
        coins += 3;
        if (turns === 1 || turns === 4) {
          revive = true;
          c.sfx("bell", { vol: 0.5 });
        }
        c.sfx("pop", { vol: 0.55, pan: lane * 0.7 });
        c.fx.burst(360 + lane * 211, 760, "#ffe369", 13);
        if (coins % 9 === 0 && !armor) {
          armor = 1;
          c.sfx("guard", { vol: 0.45 });
        }
      }
      return;
    }
    if (a.kind === "turn") {
      ok = aligned;
      locked = undefined;
      queued = undefined;
      if (call) {
        const w = call.target;
        const x = 360 + lane * 210;
        // Each twelve river coins unlock a rescue on a clean third gate.
        if (ok && clean && c.combo >= 2 && c.lives < fullHearts && coins >= 12 * (repairs + 1) && repairs < 2) {
          repairs++;
          c.lives++;
          buoy = 1;
          c.sfx("power", { vol: 0.5 });
        }
        c.answer(ok, x, 699, w);
        const sparks = ok ? 30 + Math.min(10, c.combo) * 4 : 53;
        for (const side of [-1, 1]) c.fx.burst(x + side * 64, 683, ok ? "#65ffe8" : "#ff713c", sparks);
        if (!ok && !c.over) {
          // A broken gate diverts the runner to another stretch of trail.
          section(track.length / 5);
          finish = track[track.length - 1].z + 220;
        }
        c.setPrompt({ say: "", sub: "↱" });
        if (ok) {
          run = previous === a.lane ? run + 1 : 1;
          previous = a.lane;
          pressure = 0;
          armor = 1;
          swell = Math.min(3, swell + 1);
          if (c.progress >= c.goal) {
            c.sfx(level === 10 ? "gong" : "gate", { vol: 0.65 });
            smash = 3;
            c.fx.confetti(720);
          }
        } else {
          swell = 0;
          smash = 0;
          grace = 1.65;
        }
        call = undefined;
      }
      bendTarget = a.lane;
      turns++;
      if (c.cruising) {
        // Space the next four hazards along the extended reach.
        const extra = (c.playLeft * pace() * c.speed + 5) * 115 - 5 * span;
        for (let k = next; k < track.length; k++) track[k].z += Math.min(1,(k-next+1)/5)*extra;
        finish = track[track.length-1].z + 220;
      }
      if (clean && ok) {
        coins += 2;
      }
      clean = true;

    } else if (a.kind === "gap") ok = aligned;
    else if (a.kind === "branch") {
      ok = slide > 0.04;
      if (ok) ducks++;
    } else {
      ok = lift() > 49;
      if (ok) vaults++;
    }
    if (a.kind !== "turn" && (smash > 0 || grace > 0)) {
      ok = true;
      c.sfx(a.kind === "gap" ? "stone" : a.kind === "pit" ? "splash" : "plank", { vol: 0.52, pan: lane * 0.7 });
      c.fx.burst(360 + lane * 211, 723, foam, 32);
    }
    if (ok) {
      if (++letters === trail.length) {
        magnet = 7;
        letters = 0;
        c.sfx("power", {vol: 0.55});
      }
      if (
        (a.kind === "branch" && slide < 0.24) ||
        ((a.kind === "log" || a.kind === "pit") && lift() < 95) ||
        (a.kind === "gap" && Math.abs(a.lane - lane) > 0.12)
      ) {
        near++;

        if (near === 3) {
          near = 0;
          c.sfx("jet", { vol: 0.55 });
          turbo = 3.5;
          armor = 1;
        }
      }
    }
    if (!ok) {
      clean = false;
      letters = 0;
      freeze = 0.06;
      stun = 0.36;
      impact = 1.3;
      if (a.kind === "turn") {
        armor = 0;
        return; // The word already charged the collision.
      }
      pressure += 0.65;

      if (pressure >= 1) {
        pressure = 0.42;
        c.fx.burst(360, 812, "#7eefff", 18);
      }
      // Hitting an obstacle costs a heart every time, unless earned armor takes the blow.
      jump = slide = 0;
      if (armor || revive) {
        if (armor) armor = 0;
        else revive = false;
        effect(c, "guard", 360 + lane * 211, 784);
        c.sfx("guard");
      } else c.hurt(360 + lane * 211, 784);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    // A chosen fork draws the raft through the whole approach. Advance
    // obstacles, dodges and steering together so the jump windows stay aligned.
    dt *= c.speed * (locked === undefined ? 1 : 1.55);
    const steering = Number(c.held("right")) - Number(c.held("left"));
    holdTime = steering ? holdTime + dt : 0;
    if (locked === undefined && holdTime >= 0.34) {
      input(steering > 0 ? "right" : "left");
      holdTime = 0;
    }
    if (!stun && !jump && !slide) {
      if (c.held("up")) input("up");
      else if (c.held("down")) input("down");
    }
    if (
      queued &&
      !stun &&
      !jump &&
      !slide &&
      (!obstacleAhead() || (obstacleAhead().z - z) / speed() <= 0.58 || queued === "left" || queued === "right")
    ) {
      const d = queued;
      queued = undefined;
      input(d);
    }
    smash = Math.max(0, smash - dt);
    grace = Math.max(0, grace - dt);
    buoy = Math.max(0, buoy - dt / c.speed);
    turbo -= dt;
    magnet -= dt;
    const event = track[next];
    if (bufferedWave && swell && !smash) breaker();
    impact = Math.max(0, impact - dt);
    if (stun) {
      stun = Math.max(0, stun - dt);
      return;
    }
    pressure = Math.max(0, pressure - dt * 0.053);
    bendTarget *= Math.exp(-dt * 1.8);
    bend += (bendTarget - bend) * (1 - Math.exp(-dt * 7));
    if (locked !== undefined) {
      if (event?.kind === "turn") aim = locked;
      else if (event?.kind === "gap") aim = event.lane;
      else if (event?.kind === "branch" || event?.kind === "log" || event?.kind === "pit") {
        // Catch the first beam after a tap, including a tap late in its approach.
        if (event.z - z <= speed() * 0.45 && !jump && !slide) input(event.kind === "branch" ? "down" : "up");
      }
    }
    bank += (clamp(aim - lane, -1, 1) - bank) * Math.min(1, dt * 12);
    const rate = next % 5 === 3 && turns ? 3 : band() === 2 ? 4.4 : 5.7;
    lane += clamp(aim - lane, -dt * rate, dt * rate);
    // A committed route can require a full two-lane crossing after a stun.
    if (locked !== undefined && event?.kind === "gap" && event.z - z < 23 && Math.abs(lane - event.lane) > 0.3) return;
    const travel = dt * speed() * (turbo > 0 || smash > 0 ? 1.14 : 1);
    z += travel;
    route();
    if (jump && jump <= dt) c.sfx(reach === 3 ? "fire" : "splash", { vol: 0.42, pan: lane * 0.7 });
    jump = Math.max(0, jump - dt);
    slide = Math.max(0, slide - dt);
    const a = track[next];
    if (a?.kind === "turn" && call && z >= a.z && Math.abs(aim - lane) > 0.3) {
      z = a.z;
      return;
    }
    if (a && z >= a.z) {
      next++;
      check(a);
    }
    if (z >= finish) {
      c.extraCoins += coins;
      c.finish(c.progress >= c.goal);
    }
  }
  function solve() {
    if (c.over || stun) return;
    const a = track[next];
    if (!a) return;
    const sec = (a.z - z) / speed();
    if (a.kind === "coin" || a.kind === "gap" || a.kind === "turn") {
      if (aim !== a.lane) input(a.lane > aim ? "right" : "left");
    } else if (sec < 0.49 && !jump && !slide) input(a.kind === "branch" ? "down" : "up");
  }
  function scale(d: number) {
    return 1 / (1 + d / 121);
  }
  function center(d: number) {
    return 360 + (130 * Math.sin((z + d) / 270) + bend * 239) * (1 - scale(d));
  }
  const Y = (d: number) => 221 + 587 * scale(d);
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    const a = track[next];
    if (!a) return;
    locked = (i + shift) % 3 - 1;
    if (a.kind === "turn") aim = locked;
    // Any selected gate rides the channel. Coin lines remain optional.
    else if (a.kind === "gap") aim = a.lane;
  });
  function draw(g: G) {
    const flow = z + c.t * 22;
    const sky = g.createLinearGradient(0, 155, 0, 850);
    sky.addColorStop(0, night);
    sky.addColorStop(0.43, dawn);
    sky.addColorStop(1, rock);
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const spin = (y: number) => { const k = Math.max(0.02, (y - 221) / 587), d = 121 * (1 / k - 1); return { k, x: center(d), z: z + d }; };
    const painted = scene(g, land, reach === 1 ? 1 : 0, { bottom: 430, scroll: -bend * 60 }) && plain(g, shore, 262, stage.b, spin, { size: 300 });
    if (!painted) {
    for (let j = 3; j > 0; j--) oval(g, 465, 286, 84 + 26 * j, 84 + 26 * j, "#fffbea19");
    oval(g, 465, 286, 84, 84, "#fff2b9");
    if (reach === 4) oval(g, 445, 260, 75, 75, night);
    for (let j = 0; j < 36; j++) {
      const t = (j * 119 + c.t * 29) % 740;
      oval(g, t, 217 + ((j * 47) % 242), 2 + (j % 4), 3, foam);
    }
    for (let i = -1; i < 9; i++) {
      const x = i * 120 + 64 * Math.sin(z * 0.002 + i),
        y = 261 + 71 * Math.cos(i * 2);
      poly(g, i % 2 ? rock : night, x - 140, 750, x - 50, y, x + 46, y, x + 144, 750);
    }
    for (let j = 0; j < 10; j++) {
      const u = ((j * 116 + flow * 0.35) % 920) - 100;
      const y = 295 + 87 * Math.cos(j * 3.2);
      slab(g, u, y, 54, 450, rock, 4);
      if (reach === 2 || reach === 3) poly(g, rail, u, y, u + 27, y - 105, u + 54, y);
      else {
        slab(g, u - 5, y, 64, 14, rail, 4);
        for (let h = 0; h < 3; h++) slab(g, u + 10 + h * 13, y + 24, 5, 65, dawn, 2);
      }
    }
    }
    if (painted) {
      // The canal: painted water that runs towards us between its two stone edges.
      g.save(); g.beginPath();
      for (let i = 0; i <= 26; i++) { const d = i * 22, k = scale(d); g[i ? "lineTo" : "moveTo"](center(d) - 322 * k, Y(d)); }
      for (let i = 26; i >= 0; i--) { const d = i * 22, k = scale(d); g.lineTo(center(d) + 322 * k, Y(d)); }
      g.lineTo(center(0) + 420, stage.b + 20); g.lineTo(center(0) - 420, stage.b + 20); g.closePath(); g.clip();
      plain(g, reach === 3 ? "lava" : "river", 262, stage.b, spin, { size: reach === 3 ? 400 : 260, squash: reach === 3 ? 0.3 : 1, mood: [0, 0, 2, 0, 4][reach] }); g.restore();
    }
    for (let i = 25; i >= 0; i--) {
      const d = i * 24 - (z % 24),
        k = scale(d),
        kk = scale(d + 24),
        u = center(d),
        a = center(d + 24),
        v = Y(d),
        b = Y(d + 24);
      if (!painted) poly(
        g,
        (i + Math.floor(z / 24)) % 2 ? water : night,
        a - 320 * kk,
        b,
        a + 320 * kk,
        b,
        u + 320 * k,
        v,
        u - 320 * k,
        v,
      );
      const stream = 230 * Math.sin(i + Math.floor(z / 24));
      line(g, u + stream * k, v, a + stream * kk, b, foam + "80", 6 * k);
      for (const j of [-1, 1]) {
        line(g, u + j * 345 * k, v + 24 * k, a + j * 345 * kk, b + 24 * kk, rock, 60 * k);
        line(g, u + j * 318 * k, v, a + j * 318 * kk, b, rail, 14 * k);
        if ((i + Math.floor(z / 24)) % 2) line(g, u + j * 106 * k, v, a + j * 106 * kk, b, foam, 5 * k);
        if ((i + Math.floor(z / 24)) % 4 === 0) {
          const x = u + j * 354 * k;
          const n = i + Math.floor(z / 24);
          if (!art(g, ((n >> 2) & 1) ? post : tree, x + j * 74 * k, v + 14 * k, (((n >> 2) & 1) ? 220 : 340) * k, { at: 1 })) {
            line(g, x, v, x, v - 143 * k, "#45273a", 29 * k);
            oval(g, x, v - 146 * k, 24 * k, 28 * k, rail);
          }
        }
      }
    }
    // A continuous wake shows the target lane even before a word arrives.
    const event = track[next];
    if (event) {
      const goodLane =
        event.kind === "gap" || event.kind === "coin" ? event.lane : event.kind === "turn" ? locked : undefined;
      if (goodLane !== undefined)
        for (let m = 0; m < 4; m++) {
          const t = (m * 36 + flow) % 144,
            k = scale(t),
            x = center(t) + goodLane * 211 * k,
            y = Y(t);
          poly(g, foam + "cc", x - 41 * k, y, x, y - 26 * k, x + 41 * k, y, x, y - 11 * k);
        }
    }
    for (let i = Math.min(track.length - 1, next + 3); i >= next; i--) {
      const a = track[i],
        d = a.z - z,
        k = scale(d),
        v = Y(d),
        u = center(d);
      g.save();
      g.translate(u, v);
      g.scale(k, k);
      if (a.kind !== "turn" && a.kind !== "coin") {
        const cx = a.kind === "gap" ? a.lane * 211 : 0;
        for (let k = 0; k < 3; k++) oval(g, cx, -33 - k * 22 - (a.kind === "pit" ? 68 : 0), 12, 12, "#ffe475");
      }
      if (a.kind === "coin" && (Math.floor(i / 5) === 1 || Math.floor(i / 5) === 4)) ring(g, a.lane * 211, -92, 94, foam);
      if (a.kind === "gap") {
        for (let j = -1; j <= 1; j++)
          if (j !== a.lane) {
            if (art(g, barrier, j * 211, 12, reach ? 176 : 210, { at: 1, wide: !reach })) continue;
            slab(g, j * 211 - 97, -156, 194, 156, "#5a3340", 12);
            slab(g, j * 211 - 91, -149, 182, 112, "#bc5045", 8);
            label(g, "×", j * 211, -88, 83);
          }
      } else if (a.kind === "coin") {
        for (let j = 0; j < 3; j++) {
          if (art(g, "coin", a.lane * 211, -42 - j * 50, 58)) continue;
          oval(g, a.lane * 211, -42 - j * 50, 25, 25, "#ffcd44");
          ring(g, a.lane * 211, -42 - j * 50, 17, "#e98a27");
        }
      } else if (a.kind === "turn") {
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 211;
          if (locked === j - 1) slab(g, x - 109, -258, 218, 262, foam, 40);
          if (fill(g, finale() ? "r-sungate" : level === 5 ? "r-moongate" : "exitdoor", x - 101, -250, 202, 254)) continue;
          slab(g, x - 99, -242, 198, 235, locked === j - 1 ? foam : rail, 62);
          slab(g, x - 84, -226, 168, 227, locked === j - 1 ? water : night, 56);
          if (locked === j - 1) line(g, x - 74, -12, x + 74, -12, foam, 17);
        }
      } else if (a.kind === "branch") {
        for (const j of [-1, 1]) if (!fill(g, "column", j * 304 - 44, -270, 88, 280)) line(g, j * 304, 0, j * 304, -266, "#643534", 32);
        if (!fill(g, "platwood", -336, -258, 672, 176)) slab(g, -326, -252, 652, 171, "#365947", 23);
        for (const j of [-1, 0, 1]) label(g, "↓", j * 211, -158, 94);
      } else {
        if (band() === 1) for (let j = -1; j <= 1; j++) oval(g, j * 210, -52, 48, 48, "#706477");
        if (a.kind === "pit" ? ![-1, 0, 1].every((j) => art(g, "thorns", j * 205, 26, 186, { at: 1 })) : !fill(g, "log", -330, -96, 660, 118)) slab(g, -314, -66, 628, 66, a.kind === "pit" ? "#171229" : "#75412e", 18);
        for (const j of [-1, 0, 1]) label(g, "↑", j * 211, -42, 72);
      }
      g.restore();
    }
    if (exit()) {
      const rise = Math.min(1, 1 - (finish - z) / 220);
      for (const edge of [-1, 1]) {
        art(g, "r-bigwave", 360 + edge * (380 - rise * 120), 742 - 195 * rise, 165 + rise * 270);
      }
      art(g, level === 10 ? "r-castle" : "star", 360, 386, 100 + rise * 180);
    }
    if (finalRun()) {
      for (let h = 0; h < 2; h++)
        for (let i = 0; i < 16; i++) {
          const x = h ? 716 - i * 2 : 4 + i * 2;
          oval(g, x, 845 - i * 23, 24 + 11 * Math.sin(i + c.t * 7), 34, foam + "88");
        }
      if (exit()) {
        // Keep the award silhouette clear. The jets peel away from the finish line.
        const k = scale(finish - z);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            const t = (c.t + i * 0.2) % 1;
            ring(g, 360 + side * (190 + 116 * t), 625 - 290 * t * k, 6 + 24 * t, rail);
          }
        }
      }
    }
    const x = 360 + lane * 211,
      v = 807 - lift();
    oval(g, x, 812, 74, 19, night);
    for (let j = 0; j < 26; j++) {
      const f = (c.t * 2 + j * 0.347) % 1;
      const side = j % 2 ? 1 : -1;
      const u = x + side * (37 + f * (smash ? 185 : 72)) - bank * 80 * f;
      const y = 790 + 64 * f - (smash ? 225 : 38) * Math.sin(f * Math.PI);
      oval(g, u, y, (smash ? 26 : 10) * (1 - f) + 2, 11, foam + "bc");
    }
    g.save();
    g.translate(x, v);
    g.rotate(bank * 0.32);
    if (!art(g, "rocketcar", 0, 12, 150)) { oval(g, 0, 1, 76, 21, rail); oval(g, 0, -6, 67, 15, water); }
    // The hero on his board, seen from behind: knees bent, crouching under the beams, arms up in a jump.
    runner(g, 0, -4, 0, "carriles", { size: 1.62, pose: { view: "rear", f: slide ? 9 : jump > 0 ? 12 : Math.abs(bank) > 0.5 ? 13 : 8 } });
    if (revive) ring(g, 0, -90, 122, rail);
    if (armor) ring(g, 0, -90, 111, "#7dffec");
    g.restore();
    if (pressure > 0)
      for (let i = 0; i < 12; i++) {
        const y = 1009 - 67 * pressure + 15 * Math.sin(z * 0.09 + i);
        oval(g, i * 66, y, 78, 92, "#97f7ff99");
        oval(g, i * 66, y + 15, 79, 94, "#3285b6");
      }
    if ((swell || bufferedWave) && !exit()) {
      const y = 858;
      if (bufferedWave) ring(g, 360, y, 46 + 4 * Math.sin(c.t * 5), foam);
      slab(g, 278, y - 35, 164, 75, night, 36);
      for (let j = 0; j < 3; j++) {
        const x = 311 + j * 49;
        oval(g, x, y, 19, 20, j < swell ? foam : water);
        label(g, "≈", x, y - 3, 34, j < swell ? night : rail);
      }
    }
    if (event && event.kind !== "turn" && event.z - z < 155) {
      const sign =
        event.kind === "branch"
          ? "↓"
          : event.kind === "log" || event.kind === "pit"
            ? "↑"
            : event.lane > aim
              ? "→"
              : event.lane < aim
                ? "←"
                : "✓";
      const x = sign === "←" ? 40 : sign === "→" ? 106 : sign === "✓" ? 55 : 665;
      const hot = (event.z - z) / speed() < 0.65;
      oval(g, x, 686, 41, 41, hot ? rail : night);
      label(g, sign, x, 686, 53, hot ? night : foam);
    }
    if ((queued === "up" || queued === "down") && event && event.z - z >= 155) {
      ring(g, 665, 686, 40, foam);
      label(g, queued === "up" ? "↑" : "↓", 665, 686, 51, foam);
    }
    // Keep the three doors legible above the rider even at the crest of a jump.
    if (call) {
      const d = track[turns * 5 + 4].z - z;
      const k = scale(d);
      const y = Math.max(stage.free + 83, 313) + 18 * k;
      for (let i = 0; i < 3; i++) {
        const w = call.options[(i + 3 - shift) % 3], x = 360 + (i - 1) * 211;
        const selected = locked === i - 1;
        line(g, x, y, center(d) + (i - 1) * 211 * k, Y(d) - 130 * k, selected ? foam : "#ffffff88", selected ? 7 : 3);
        if (selected) ring(g, x, y, 83, foam);
        c.item(g, w, w.emoji ? "w2p" : "w2e", x, y, w.emoji ? 121 + 16 * k : 92, { box: 188, hl: +(c.hintOn && w === call.target) });
      }
    }
    if (impact) {
      g.fillStyle = "#ef463533";
      g.fillRect(0, 0, 720, 1000);
    }
    slab(g, 12, 161, 696, 55, "#24233d", 19);
    label(g, Math.max(0, Math.ceil((finish - z) / 10)) + " m", 149, 187, 23);
    label(g, "↱ " + c.progress + "/" + c.goal, 366, 187, 27);
    if (buoy > 0) art(g, "pwheart", 481, 187, 42 + 10 * buoy);
    label(g, "● " + coins, 592, 187, 24, "#ffe47a");
  }
  onSurge(c, () => {
    pressure = 0;
    armor = 1;
    breaker();
  });
  return {
    draw,
    update,
    solve,
    dir: input,
    act: breaker,
    replay() {
      if (call) c.say(call.target.es);
    },
    down(p: Pt) {
      if (p.y > 782 && Math.abs(p.x - 360) < 102 && swell) {
        breaker();
        return;
      }
      start = p;
    },
    cancel() { start = undefined; },
    up(p: Pt) {
      if (!start) return;
      const dx = p.x - start.x,
        dy = p.y - start.y;
      start = undefined;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 34) {
        const a = track[next];
        if (a?.kind === "branch") input("down");
        else if (a?.kind === "log" || a?.kind === "pit") input("up");
        else {
          aim = clamp(Math.round((p.x - 360) / 143), -1, 1);
          locked = undefined;
          c.sfx("tick");
        }
      } else input(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down");
    },
    dbg: () => ({
      event: track[next],
      fork: !!call, shift, locked, swell, smash,
      z,
      lane,
      aim,
      jump,
      slide,
      coins,
      turns,
      armor,
      ducks,
      vaults,
      next,
      pressure,
      impact,
    }),
  };
}
