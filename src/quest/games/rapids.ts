import { pace } from "./playHelp";
import { vista } from "./distance";
import { stage } from "../stage";
import { along, art, fill, floor } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp, txt } from "../draw";
import { line, oval, ring, slab, runner, type G } from "./field";
export const piedras: GameDef = {
  id: "piedras",
  mechanic: "ordered-stepping",
  name: { es: "Las Piedras del Pantano", en: "Swamp Stepping Stones" },
  icon: "🪨",
  theme: "water",
  goal: 8,
  howto: {
    es: "Apunta, mantén y suelta. Las piedras nombradas guardan tu avance.",
    en: "Aim, hold and release. Named stones save your progress.",
  },
  make: (c) => guided(c, "piedras", () => rapids(c)),
};
function label(g: G, t: string, x: number, y: number, size = 27, col = "#fff9e1") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
// Each crossing starts with a precision jump. A named stone releases a
// steerable surge through two rows of rapids. The far side is a checkpoint.
export function rapids(c: GameCtx) {
  c.manualEnd = true;
  const remove = controls(c, "piedras", ["↥"]);
  const level = Math.min(10, c.level), zone = Math.floor((level - 1) / 2);
  const [water, land, pad, ...grow] = [
    ["river", "meadow", "stepstone", "reeds", "bush", "flowers"],
    ["water", "meadow", "lilypad", "mushroom", "r-swamptree", "lily"],
    ["river", "earth", "log", "deadtree", "rock", "r-hollowlog"],
    ["water", "desert", "lilypad", "r-palm", "reeds", "jungleflower"],
    ["river", "snow", "ice", "snowpine", "icerock", "crystal"],
    ["water", "cave", "stepstone", "crystal", "mushroom", "rock"],
    ["river", "desert", "log", "redrock", "r-palm", "cactus"],
    ["night", "night", "lilypad", "r-nighttree", "r-firefly", "lily"],
    ["water", "sunset", "ice", "r-goldtree", "r-palm", "crystal"],
    ["river", "castle", "stepstone", "r-goldtree", "r-sungate", "flowers"],
  ][level - 1];
  const upstream = vista(["lagoon","jungle","sunset","r03","peaks","cave","desert","night","sunset","castle"][level-1], grow[1], grow[0], .46);
  // A crossing is one named launch and three steering beats. The last
  // crossing is just the leap to the crown above the falls.
  const finish = (c.goal - 1) * 4;
  const v = 758, step = 160;
  // Clear even the tall helmet at the middle launch. Ease the extra
  // separation away in flight so raft contact still lands at v.
  const launchGap = 119;
  const launchY = v - step - launchGap;
  let complete = 0, stop = 0, shake = 0, paddle = 0, queued = -1;
  const color = ["#0b6980", "#1f6958", "#294477", "#773758", "#251849"][zone];
  const foam = ["#59e4ee", "#abef93", "#b3d7ff", "#ffd092", "#c6acff"][zone];
  let rock = 0,
    lane = 1,
    x = 360,
    startX = 360,
    flight = 0,
    wet = 0,
    t = 0,
    view = 0,
    ride = 0,
    chain = 0,
    shield = false,
    boost = 0,
    splashX = 360;
  let call: Round | undefined;

  let paddleAt = 0;
  const point = (row: number, k: number) => {
    const phase = (zone === 1 ? k * 2 : row * 1.7) + c.level;
    const sweep = zone >= 3 ? Math.sin(row + t) * 16 : 0;
    return (
      140 + k * 220 + sweep + (row % 3 === 1 ? 20 : 24 + zone * 5) * Math.sin(phase + t * (k === 1 ? -1.14 : 1.05))
    );
  };
  const beat = () => 2.07 - 0.026 * level - 0.12 * rock / finish;
  const leg = () => Math.min(2, Math.floor(ride));
  const upcoming = () => rock + 2 + leg();
  // Routes are independent of every word, including the launch lane.
  const paths = [
    [0, 1, 2], [1, 0, 1], [0, 2, 1], [1, 2, 0], [2, 1, 0],
    [1, 0, 2], [0, 2, 0], [2, 0, 1], [1, 2, 1], [2, 0, 2],
  ];
  function pearl(row: number) {
    const run = Math.floor((row - 2) / 4), i = (row - 2) % 4;
    const pattern = level >= 9 ? (level + run - 1) % 10 : level - 1;
    const k = paths[pattern][i];
    return run % 2 ? 2 - k : k;
  }
  function danger(row: number) {
    if (level === 1 && (row === 2 || row % 4 === 0)) return -1;
    if (level < 5 && row % 4 === 0) return -1;
    return (pearl(row) + 1 + row % 2) % 3;
  }
  const obstacle = (row: number) => {
    const pattern = level >= 9 ? (row + level) % 7 : level - 1;
    return pattern === 2 ? "r-longlog" : pattern === 4 ? "icerock" :
      pattern === 5 ? "crystal" : pattern === 3 || pattern === 6 ? "crocshut" : "thorns";
  };
  const eddy = (row: number) => level >= 8 || (level === 6 && row % 4 === 2);
  const prize = level === 5 ? "gemblue" : level === 8 ? "gemviolet" : level === 10 ? "gemyellow" : "coin";
  let lastLanding = -1, sameBank = 0, shift = 0;
  const column = (index: number) => (index + shift) % 3;
  function ask() {
    if (c.cruising) return;
    lane = 1;
    call = c.round(3);
    // A channel closes after two successful launches there. Rotate the
    // three paintings together, never changing the lesson or marking a stone.
    shift = !call.sides && sameBank >= 2 && call.options.indexOf(call.target) === lastLanding
      ? (Math.random() < 0.5 ? 1 : 2) : 0;
    reading(c, 0);
  }
  ask();
  function steer(k: number) {
    const next = clamp(k, 0, 2);
    if (next !== lane && performance.now() >= paddleAt) {
      paddleAt = performance.now() + 145;
      c.sfx(ride ? "tick" : "stepstone", { vol: 0.43, pan: (next - 1) * 0.55 });
    }
    lane = next;
  }
  function jump() {
    if (c.over || wet || flight || complete) return;
    if (ride) {
      if (boost) return;
      boost = 0.7;
      c.sfx("flip");
      return;
    }
    if (!call) return;
    startX = x;
    flight = 0.001;
    c.sfx("jump");
  }
  function select(word: Round["target"]) {
    if (!call || flight || wet) return;
    const k = call.options.indexOf(word);
    if (k >= 0) {
      lane = column(k);
      jump();
    }
  }
  navigate(c, select, select);
  function nearest(p: Pt, row: number) {
    let best = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(p.x - point(row, i)) < Math.abs(p.x - point(row, best))) best = i;
    return best;
  }
  const hearts = c.lives;
  let salvaged = false, heart = 0;
  function collect(row: number) {
    const k = pearl(row);
    if (Math.abs(x - point(row, k)) < 83) {
      chain++;
      c.extraCoins += 1 + Math.min(3, chain);
      if (chain >= 3 && !shield) {
        shield = true;
        c.sfx("field", { vol: 0.55 });
      }
      c.sfx(prize === "coin" ? "coin" : "sparkle", { vol: 0.58, pitch: Math.min(7, chain), pan: (x - 360) / 480 });
      c.fx.burst(x, 756, "#fff290", 16 + Math.min(chain, 8) * 2);
    } else if (danger(row) >= 0 && Math.abs(x - point(row, danger(row))) < 70) {
      if (boost > 0) {
        c.extraCoins += 2;
        c.fx.burst(x, v, foam, 24);
        c.sfx("coins", { vol: 0.52 });
        return;
      }
      stop = 0.046;
      shake = 0.21;
      chain = 0;
      if (!shield) c.hurt(x, 756);
      else c.sfx("popbig");
      c.fx.burst(x, 756, shield ? foam : "#ff8051", 30);
      shield = false;
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (stop > 0) {
      stop -= dt;
      return;
    }
    if (complete) {
      complete += dt;
      if (complete > 1.4) c.finish(c.progress >= c.goal);
      return;
    }
    dt *= c.speed;
    heart = Math.max(0, heart - dt / c.speed);
    shake = Math.max(0, shake - dt);
    t += dt;
    if (ride && boost > 0 && boost <= dt) c.sfx("landwood", { vol: 0.45 });
    boost = Math.max(0, boost - dt);
    if (wet) {
      wet = Math.max(0, wet - dt);
      view = rock + wet / 1.25;
      if (!wet) {
        c.sfx("pop", { vol: 0.42 });
        x = startX;
        ask();
      }
      return;
    }
    if (!ride && !call && !flight && !c.cruising) ask();
    if (flight) {
      flight = Math.min(1, flight + dt / 0.66);
      x = startX + (point(rock + 1, lane) - startX) * flight;
      view = rock + flight;
      if (flight === 1 && call) {
        flight = 0;
        const ok = call.options[(lane + 3 - shift) % 3] === call.target;
        if (ok && !salvaged && chain >= 6 && shield && c.lives < hearts) {
          salvaged = true;
          c.lives++;
          heart = 1;
          c.sfx("power", { vol: 0.54 });
        }
        c.answer(ok, x, 756);
        call = undefined;
        c.setPrompt({ say: "", sub: ok ? "←   ◆   →" : "↶" });
        if (!ok) {
          chain = 0;
          shield = false;
          wet = 1.25;
          stop = 0.042;
          shake = 0.2;
          queued = -1;
          splashX = x;
          c.fx.burst(x, 756, "#ff7154", 40);
        } else {
          sameBank = lastLanding === lane ? sameBank + 1 : 1;
          lastLanding = lane;
          if (rock === finish) {
            complete = 0.001;
            startX = x;
            view = rock + 1;
            c.sfx("door", { vol: 0.62 });
            for (let i = 0; i < 5; i++) c.fx.burst(100 + 130 * i, 420 + (i % 2) * 120, "#ffdf76", 32);
            return;
          }
          ride = 0.001;
          if (queued >= 0) steer(queued);
          queued = -1;
          boost = 0;
          c.sfx("landwood", { vol: 0.55 });
          c.fx.burst(x, 756, foam, 34);
        }
      }
      return;
    }
    if (ride) {
      const row = upcoming(), before = leg();
      const slow = eddy(row) && !boost && Math.abs(x - point(row, 3 - pearl(row) - danger(row))) < 70;
      const pull = slow ? 460 : 690;
      paddle = clamp((point(row, lane) - x) / 90, -1, 1);
      x += clamp(point(row, lane) - x, -dt * pull, dt * pull);
      const elapsed = dt / (c.speed * pace());
      const advance = Math.min(dt / beat(), (3 - ride) * elapsed / (c.playLeft + elapsed));
      // A surface cue precedes the bite or impact. Pan to the obstacle.
      if (danger(row) >= 0 && ride < before + 0.28 && ride + advance >= before + 0.28) {
        const hazard = obstacle(row);
        c.sfx(hazard === "crocshut" ? "bubbles" : hazard === "r-longlog" ? "wood" :
          hazard === "icerock" || hazard === "crystal" ? "glass" : "drip",
          { vol: 0.36, pan: (danger(row) - 1) * 0.55 });
      }
      ride += advance;
      view = rock + 1 + Math.min(3, ride);
      if (ride >= before + 1) collect(row);
      if (c.over) return;
      if (ride >= 3) {
        rock += 4;
        ride = 0;
        view = rock;
        startX = x;
        c.sfx(rock === finish ? "wave" : pad === "ice" ? "stepsnow" : pad === "log" ? "landwood" : "landstone", { vol: 0.48 });
        ask();
      }
    }
  }
  function draw(g: G) {
    g.save();
    if (shake) g.translate(28 * shake * Math.sin(87 * shake), 0);
    const now = c.t;
    g.fillStyle = color;
    g.fillRect(0, 0, 720, 1000);
    const drift = view * step + now * 34, wide = stage.r - stage.l + 60;
    const painted = floor(g, water, stage.l - 30, stage.t - 30, wide, stage.b - stage.t + 60, { size: 420, oy: drift, mood: zone });
    for (let i = 0; i < (painted ? 10 : 76); i++) {
      const u = (i * 173) % 730,
        y = 210 + ((i * 91 + view * step + now * (40 + (i % 5) * 12)) % 810);
      line(g, u, y, u + 3, y + 14 + (i % 5) * 6, foam + "4a", 4);
    }
    if (painted && rock < finish) {
      upstream(g, 171, 217, now, true);
      // A quiet far bank. Keep birds above the first row, clear of the jump.
      if (call && !flight) {
        const driftX = ((now * 46 + level * 71) % 940) - 110;
        for (let j=0;j<3;j++)
          art(g, Math.sin(now*7+j)>0 ? "dove1" : "dove2", driftX-j*40, 251+j*16+8*Math.sin(now*2+j), 26-j*3, {alpha:.84});
      }
    }
    // The banks: painted land with rocks, reeds and bushes that travel with the river.
    const shore = painted && [stage.l - 30, 700].every((u, side) => floor(g, land, u, stage.t - 30, side ? stage.r + 30 - 700 : 20 - u, stage.b - stage.t + 60, { size: 420, oy: view * step }));
    if (shore) for (let side = 0; side < 2; side++) for (let j = -1; j < 9; j++) {
      const n = Math.floor(view * step / 118) - j, y = 118 * j + ((view * step) % 118), out = side ? stage.r - 700 : 20 - stage.l;
      art(g, "rock", side ? 706 : 14, y + 62, 46 + ((n * 7 + side * 3) & 7) * 3, { flip: !!(n & 1) });
      for (let u = 0; u * 84 < out; u++) { const pick = Math.abs(n * 5 + side * 7 + u * 3); art(g, grow[pick % 3], side ? 712 + u * 84 : 8 - u * 84, y + (pick % 4) * 16, 84 + (pick % 5) * 9, { flip: !!(pick & 1), at: 0.8 }); }
    }
    for (let j = 0; j < (shore ? 0 : 25); j++)
      for (let side = 0; side < 2; side++) {
        const y = 190 + j * 35 + Math.sin(now * 2 + j) * 8;
        // Sideways the banks go on as land to the edge of the screen.
        for (let u = 62, k = 1; u < 62 + (side ? stage.r - 720 : -stage.l); u += 62, k++) {
          oval(g, side ? 720 + u : -u, y + 13 * (k % 2), 44, 36, k % 2 ? "#17413f" : "#123145");
          oval(g, side ? 720 + u : -u, y + 13 * (k % 2) - 7, 31, 19, zone === 2 ? "#a9c9da" : k % 2 ? "#3c7a69" : "#448c78");
        }
        oval(g, side * 720, y, 33 + 14 * Math.sin(j * 23 + view), 36, "#123145");
        oval(g, side * 720, y - 6, 28, 20, zone === 2 ? "#c9edff" : "#448c78");
      }
    if (rock === finish) {
      const h = 342 + 67 * Math.sin(complete * 2);
      along(g, "wave-front", 360, h + 104 + 5 * Math.sin(now * 4), 748, 64);
      art(g, complete ? "chestopen" : level === 10 ? "r-sungate" : "gate", 360, h, 212);
      if (complete) {
        for (let i = 0; i < 10; i++) {
          const a = i * Math.PI / 5;
          art(g, prize, 360 + Math.cos(a) * 272 * complete, h + 154 * Math.sin(a) * complete, 53);
        }
      }
    }
    for (let row = rock === finish ? rock + 1 : rock + 4; row > rock; row--) {
      const gap = call ? launchGap * (1 - flight) : 0;
      const y = v + (view - row) * step - gap * (row === rock + 1 ? 1 : row === rock + 2 ? 0.5 : 0);
      if (y > 935 || y < 266) continue;
      for (let k = 0; k < 3; k++) {
        const u = point(row, k);
        if (row === rock + 1) {
          if (!call) continue;
          oval(g, u, y + 17, 96, 51, foam);
          if (!fill(g, pad, u - 104, y - 62, 208, 134)) {
            oval(g, u, y + 10, 87, 52, "#263952");
            oval(g, u, y, 85, 50, "#91b2b5");
            oval(g, u, y - 8, 75, 40, "#e0e7ce");
          }
          const w = call.options[(k + 3 - shift) % 3];
          // A lane cursor is not a gold "correct" halo. Keep it beneath the picture.
          if (lane === k && flight < 0.1) {
            const top = y + 82 + Math.sin(now * 6) * 4;
            for (const d of [-1, 1]) {
              line(g, u + d * 24, top + 18, u, top, "#08355a", 16);
              line(g, u + d * 24, top + 18, u, top, "#acffff", 8);
            }
          }
          // Keep the chosen cargo on the landing stone all the way to contact.
          if (!flight || lane === k) {
            c.item(g, w, call.mode, u, y, 117, { box: 126, hl: +(c.hintOn && w === call.target) });
            // These are directly tappable. Mark all three equally when
            // an arrow is vocabulary, independent of the correct lane.
            if (!flight && level <= 2 && call.options.some(o => /^(izquierda|derecha)$/.test(o.es)))
              txt(g, "👆", u+48, y+46, { size: 40 });
          }
        } else if (y < v) {
          // The upstream course becomes interactive after takeoff. Separate it
          // visually from the three landing stones until the player commits.
          if (call && flight < 0.1) continue;
          if (k === pearl(row)) {
            if (ride && row === upcoming()) {
              // Show the next steering move, never the launch answer.
              const gap = u - x;
              if (Math.abs(gap) > 90)
                for (let j = 1; j < 5; j++) oval(g, x + gap * j / 5, v - 54 + (y - v + 54) * j / 5, 6, 6, "#ffdf75");
              ring(g, u, y, 47 + 6 * Math.sin(now * 5), "#fff6c5");
            }
            ring(g, u, y, 34 + 4 * Math.sin(now * 5), "#ffc133");
            if (!art(g, prize, u, y, 65)) oval(g, u, y, 23, 23, "#ffbe30");
          } else if (k === danger(row)) {
            const kind = obstacle(row);
            const bite = kind === "crocshut" && v - y < 117;
            if (ride && row === upcoming() && v - y < 117) ring(g, u, y, 76 - (v - y) / 6, "#ff7c4b");
            art(g, bite ? "crocopen" : kind, u, y, kind === "r-longlog" || kind === "crocshut" ? 153 : 109, { wide: true, flip: k === 2 });
          } else if (eddy(row)) {
            art(g, "r-whirlpool", u, y, 131, { wide: true, rot: 0.21 * Math.sin(now * 4) });
          } else oval(g, u, y, 33, 9, foam + "60");
        }
      }
    }
    if (!ride && !wet) {
      const y = complete ? v : v + (view - rock) * step;
      oval(g, startX, y + 12, 87, 37, "#21425c");
      if (!fill(g, pad, startX - 108, y - 58, 216, 130)) oval(g, startX, y, 89, 33, "#8ccda0");
      if (!flight && !complete && call) {
        const aim = point(rock + 1, lane);
        for (let i = 0; i < 6; i++) {
          const f = (i + (now * 3) % 1) / 6;
          oval(g, x + (aim - x) * f, v - 37 - (v - launchY - 144) * f, 6, 6, "#acffff");
        }
      }
    }
    const lift = 69 * Math.sin(Math.PI * boost / 0.7);
    if (ride) {
      art(g, "wave-front", x, v + 54, 197, { wide: true, alpha: 0.68 });
      if (shield) art(g, "shieldball", x, v - 60 - lift, 172, { alpha: 0.48 });
    }
    if (ride && !art(g, "raft", x, v - 24 - lift, 172, { rot: paddle * 0.18 + Math.sin(now * 5) * 0.06 })) {
      for (let i = 0; i < 14; i++) {
        const y = v + Math.sin(now * 8 + i) * 13 + Math.abs(i - 7) * 5;
        oval(g, x + (i - 7) * 18, y + 27, 30, 39, foam);
        oval(g, x + (i - 7) * 18, y, 24, 14, "#e5ffff");
      }
    }
    if (ride) {
      if (shield) ring(g, x, v - 49 - lift, 62, "#97ffdf");
      for (const d of [-1, 1])
        for (const j of [-1, 1]) line(g, x + d * 92, v - 44 + j * 16, x + d * 111, v - 44, "#fff", 7);
    }
    if (!wet) runner(g, x, v - 108 * Math.sin(Math.PI * flight) - (ride ? lift : 0), 0, "#18bbb6", { size: ride ? 1.16 : 1.35, vy: flight ? (flight - 0.5) * 900 : 0 });
    else for (let i = 1; i <= 4; i++) ring(g, splashX, v, 15 * i + 60 * (1.25 - wet), foam);
    const edge = 989 - (90 * rock) / finish;
    if (!along(g, "wave-front", 360, edge - 44 + 9 * Math.sin(now * 3), 830, 156))
      for (let i = 0; i < 20; i++) oval(g, i * 39, edge + Math.sin(now * 6 + i) * 15, 42, 54, foam);
    g.restore();
    slab(g, 30, 157, 660, 52, "#102841", 18);
    label(g, "⚑ " + c.progress + " / " + c.goal, 135, 183);
    for (let i = 0; i < 3; i++) {
      if (i < chain) art(g, prize, 284 + 46 * i, 183, 37);
      else oval(g, 284 + 46 * i, 183, 12, 12, "#365774");
    }
    if (heart > 0) art(g, "pwheart", 483, 182, 42 + 9 * Math.sin(heart * Math.PI));
    if (shield) art(g, "shieldball", 433, 183, 46);
    label(g, ride ? "←  ◆  →" : shield ? "◈" : "↥", 581, 183, 34, foam);
  }
  onSurge(c, () => {
    shield = true;
    boost = 0.7;
    c.fx.burst(x, 765, foam, 30);
  });
  return {
    draw,
    update,
    destroy: remove,
    solve() {
      if (call && !flight) {
        lane = column(call.options.indexOf(call.target));
        jump();
      } else if (ride) lane = pearl(upcoming());
    },
    // Paddle continuously between landing rows. The word launch still
    // requires a deliberate selection, even if this finger stays down.
    move(p: Pt) {
      if (!c.ptr.down) return;
      if (ride) steer(nearest(p, upcoming()));
      else if (flight) queued = nearest(p, rock + 2);
    },
    down(p: Pt) {
      if (flight) queued = nearest(p, rock + 2);
      else if (ride) steer(nearest(p, upcoming()));
      else if (call && Math.abs(p.y - launchY) <= 78) {
        steer(nearest(p, rock + 1));
        jump();
      }
    },
    dir(d: Dir) {
      if (flight && (d === "left" || d === "right")) {
        queued = clamp((queued < 0 ? lane : queued) + (d === "left" ? -1 : 1), 0, 2);
        return;
      }
      if (flight || wet) return;
      if (d === "left" || d === "right") steer(lane + (d === "left" ? -1 : 1));
      else jump();
    },
    act: jump,
    dbg: () => ({ rock, wet, flight, ride, lane, shift, pearl: pearl(upcoming()), marked: !!call }),
  };
}
