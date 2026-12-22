import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";

export type ScaffoldKit = { brace: boolean; quick: boolean };
export const despairOrders = [
  "Take the named hammer. Smash both latches as you climb.",
  "Take the named clutch. Ride the lift and jump the broken catwalk.",
  "Take the named key. Free the captive, then take the marked drops.",
] as const;
const chapters = [
  "THE BARRED COURT",
  "THE SUSPENDED FORGE",
  "THE CELL ABOVE THE WELL",
] as const;
const colors = ["#ffd09e", "#93f5ef", "#dab4ff"] as const;
const stone = ["#44283a", "#253c43", "#302641"] as const;
const shadow = ["#150e23", "#092126", "#190f31"] as const;
const layouts = [
  {
    floors: [858, 680, 501, 321],
    rungs: [130, 551, 177],
    walks: [230, 375, 521],
  },
  {
    floors: [858, 675, 492, 325],
    rungs: [566, -1, 597],
    walks: [181, 344, 496],
  },
  {
    floors: [856, 676, 495, 316],
    rungs: [154, 537, 192],
    walks: [241, 382, 526],
  },
] as const;
const doors = [624, 91, 621, 92] as const;
const liftX = 218;
const breakAt = 409;
const hole = 54;
const grip = 30;
const padLabels = ["←", "→", "↑", "↓"] as const;
const padXs = [77, 187, 132, 132] as const;
const padYs = [927, 927, 877, 978] as const;
type Result = "none" | "hurt" | "wrong" | "strike";
type Hazard = {
  live: boolean;
  x: number;
  y: number;
  floor: number;
  sign: number;
  age: number;
  kind: number;
};
function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  width = 638,
) {
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y, width);
}

export function giantDespair(c: GameCtx) {
  const bank = arenaWords(c);
  const words: Word[] = [];
  const hazards: Hazard[] = Array.from({ length: 11 }, () => ({
    live: false,
    x: 0,
    y: 0,
    floor: 0,
    sign: 1,
    age: 0,
    kind: 0,
  }));
  const coat = "#79daf4";
  const at = { x: 100, y: 830 };
  const latches = [
    { x: 296, deck: 1 },
    { x: 598, deck: 3 },
  ] as const;
  let kit: ScaffoldKit | undefined;
  let room = 0,
    index = 0,
    layout: (typeof layouts)[number] = layouts[0],
    time = 0;
  let deck = 0,
    x = 104,
    face = 1,
    h = 0,
    v = 0,
    rung = -1,
    mix = 0,
    ride = false;
  let pendingDrop = 0,
    falling = 0,
    ledge = 0,
    bail = 0,
    lifted = false,
    lift = 0,
    crossed = false;
  let targetX = -1,
    walkAxis = 0,
    climbAxis = 0,
    stick = -1,
    button = -1;
  let tool = false,
    choice = 0,
    options = 0,
    serial = 0,
    waiting = 0,
    call = false,
    caption = false;
  let immune = 0,
    brace = false,
    swing = 0,
    flash = 0,
    shake = 0,
    message = "",
    messageTime = 0;
  let next = 0,
    wave = 0,
    aimX = 0,
    aimDeck = 0,
    launch = 0,
    warning = 0,
    warningKind = 0;
  let broken = 0,
    shattered = 0,
    jumps = 0,
    drops = 0,
    rescued = false,
    done = false,
    ally = 0;
  let result: Result = "none",
    markWord = "",
    hintTime = 0;
  const ground = (d: number, xx: number) =>
    layout.floors[d] + (xx - 360) * (d % 2 ? 0.037 : -0.037);
  const liftY = () => ground(1, liftX) * (1 - lift) + ground(2, liftX) * lift;
  const y = () =>
    falling > 0
      ? ground(ledge, x) +
        (ground(deck, x) - ground(ledge, x)) * (1 - falling / 0.44)
      : ride
        ? liftY()
        : rung < 0
          ? ground(deck, x) - h
          : ground(rung, x) * (1 - mix) + ground(rung + 1, x) * mix;
  const voice = () => words[choice]?.es ?? "";
  const anchored = () => !falling && !ride && rung < 0 && h === 0;
  function tell(text: string, duration = 1.25) {
    message = text;
    messageTime = duration;
  }
  function report(kind: Result, xx: number, yy: number) {
    at.x = xx;
    at.y = yy;
    result = kind;
  }
  function carry(loadout?: ScaffoldKit) {
    kit = loadout;
  }
  function ask(newOrder: boolean) {
    if (newOrder) {
      options = bank.deal(words, index + room * 2);
      choice = (index + room) % Math.max(1, options);
    }
    serial++;
    call = options > 0;
    waiting = 2.3;
    caption = false;
    markWord = "FIND  ·  " + voice();
  }
  function acknowledge(version: number, fallback = false) {
    if (serial !== version) return;
    waiting = 0;
    caption ||= fallback;
  }
  function reset(phase: number, n: number, earned: boolean) {
    room = phase;
    layout = layouts[phase];
    index = n;
    time = warning = launch = 0;
    deck = ledge = 0;
    x = 103;
    face = 1;
    h =
      v =
      mix =
      pendingDrop =
      falling =
      bail =
      lift =
      swing =
      flash =
      shake =
        0;
    broken = shattered = jumps = drops = wave = 0;
    aimX = 360;
    aimDeck = 0;
    warningKind = 0;
    rung = -1;
    ally = 608;
    waiting = 0;
    next = phase === 0 ? 2.35 : phase === 1 ? 2.7 : 3;
    immune = 1.3;
    brace = earned || !!kit?.brace;
    crossed = rescued = done = ride = lifted = tool = false;
    messageTime = hintTime = 0;
    result = "none";
    cancel();
    for (const hazard of hazards) hazard.live = false;
    ask(true);
  }
  function impact(wrong: boolean, text: string) {
    if ((immune > 0 && !wrong) || done) return;
    immune = 1.25;
    shake = 0.65;
    flash = 0.45;
    const yy = y() - 38;
    c.fx.burst(x, yy, "#ff734f", 68);
    c.fx.burst(x, yy, "#fff3b5", 34);
    if (wrong) {
      tell("RADIO  ·  " + voice(), 1.35);
      ask(false);
      report("wrong", x, yy);
    } else if (brace) {
      brace = false;
      c.sfx("flip");
      tell("BRACE BROKE");
    } else {
      tell(text);
      report("hurt", x, yy);
    }
  }
  function finish() {
    done = true;
    c.fx.burst(x, y() - 28, colors[room], 98);
    c.fx.burst(x, y() - 28, "#fff2ac", 57);
    c.sfx("win");
    report("strike", x, y() - 26);
  }
  function equip(i: number) {
    if (
      i >= options ||
      tool ||
      deck !== 0 ||
      !anchored() ||
      waiting > 0 ||
      Math.abs(layout.walks[i] - x) > 53
    )
      return false;
    if (i !== choice) {
      impact(true, "Wrong tool");
      return true;
    }
    tool = true;
    call = false;
    serial++;
    brace = true;
    immune = Math.max(immune, 0.88);
    const toolName =
      room === 0
        ? "HAMMER EQUIPPED"
        : room === 1
          ? "LIFT CLUTCH FITTED"
          : "KEY OF PROMISE ACQUIRED";
    tell(toolName, 1.7);
    c.fx.burst(x, y() - 23, colors[room], 72);
    c.fx.burst(x, y() - 23, "#fff2b2", 35);
    c.sfx("win");
    return true;
  }
  function descend(nextDeck: number) {
    ledge = deck;
    deck = nextDeck;
    falling = 0.44;
    h = v = 0;
    targetX = -1;
    bail = 0.38;
    if (rescued) ally = x;
    c.sfx("jump");
  }
  function action(jumpOnly = false) {
    if (done) return;
    const atDrop = rescued && deck > 0 && Math.abs(x - doors[deck]) < 39;
    if (!anchored()) {
      if (atDrop && h > 0 && !falling) pendingDrop = 0.53;
      return;
    }
    if (atDrop) {
      pendingDrop = 0;
      drops++;
      descend(deck - 1);
      return;
    }
    if (!jumpOnly) {
      if (!tool && deck === 0) {
        for (let i = 0; i < options; i++) if (equip(i)) return;
      }
      if (room === 0 && tool) {
        swing = 0.35;
        c.sfx("pop");
        for (let i = 0; i < latches.length; i++) {
          const a = latches[i];
          if (deck !== a.deck || Math.abs(x - a.x) > 62 || broken & (1 << i))
            continue;
          broken |= 1 << i;
          c.fx.burst(a.x, y() - 35, colors[room], 85);
          if (broken === 3) finish();
          else tell("LOWER LATCH SHATTERED");
        }
        return;
      }
      if (
        room === 1 &&
        deck === 3 &&
        tool &&
        lifted &&
        crossed &&
        Math.abs(x - 608) < 63
      ) {
        tell("HOIST RELEASED");
        finish();
        return;
      }
      if (
        room === 2 &&
        deck === 3 &&
        tool &&
        !rescued &&
        Math.abs(x - 602) < 62
      ) {
        rescued = true;
        ally = x;
        next = time + 1.8;
        immune = 0.88;
        for (const hazard of hazards) hazard.live = false;
        c.fx.burst(x, y() - 38, "#eaffab", 110);
        tell("CAPTIVE FREED  ·  TAKE THE MARKED DROPS", 2.4);
        c.sfx("win");
        return;
      }
    }
    h = 0.1;
    v = room === 1 ? 621 : tool && room === 0 ? 495 : 575;
    jumps++;
    c.sfx("jump");
  }
  function benchAt(p: Pt) {
    if (p.y < ground(0, p.x) - 81 || p.y > ground(0, p.x) + 10 || tool)
      return false;
    for (let i = 0; i < options; i++) {
      if (Math.abs(p.x - layout.walks[i]) > 57) continue;
      if (!equip(i) && !tool) {
        targetX = layout.walks[i];
        tell("Walk to the bench, then press USE");
      }
      return true;
    }
    return false;
  }
  function nearestRung(d: number) {
    return d < 0 || d > 2 ? -1 : layout.rungs[d];
  }
  function travel(dt: number, hor: number, up: boolean, down: boolean) {
    // The exposed car makes a physical trip between two different girders.
    lift = (1 - Math.cos(time * 1.43)) / 2;
    if (falling > 0) {
      falling = Math.max(0, falling - dt);
      if (!falling && rescued) c.fx.burst(x, y() - 14, "#b2f1f1", 22);
      return;
    }
    if (ride) {
      if (lift >= 0.965) {
        ride = false;
        deck = 2;
        lifted = true;
        tell("LIFT CLEAR  ·  JUMP THE BREAK");
        c.fx.burst(x, y() - 21, "#a0fff8", 38);
      }
      return;
    }
    if (rung >= 0) {
      mix += (Number(up) - Number(down)) * dt * 1.71;
      if (mix >= 1 || (mix <= 0 && down)) {
        deck = rung + Number(mix >= 1);
        rung = -1;
        mix = 0;
      }
      return;
    }
    if (hor) {
      face = Math.sign(hor);
      const pace = rescued ? 286 : room === 0 && tool ? 280 : 326;
      x = clamp(x + hor * (pace + (kit?.quick ? 18 : 0)) * dt, 48, 672);
    }
    if (h > 0) {
      v -= 1425 * dt;
      h = Math.max(0, h + v * dt);
    }
    if (room === 1 && deck === 2) {
      if (x > breakAt + hole && lifted) crossed = true;
      if (h === 0 && Math.abs(x - breakAt) < hole && bail <= 0) {
        tell("CATWALK GAP  ·  JUMP FROM THE EDGE");
        descend(1);
        return;
      }
    }
    if (!anchored() || rescued) return;
    const i = up ? deck : down ? deck - 1 : -1;
    const ladder = nearestRung(i);
    if (ladder >= 0 && Math.abs(x - ladder) < grip) {
      rung = i;
      mix = up ? 0 : 1;
      x = ladder;
    } else if (room === 1 && up && deck === 1 && Math.abs(x - liftX) < 43) {
      if (tool && lift < 0.17) {
        x = liftX;
        ride = true;
      } else if (tool) tell("HOLD UP WHEN THE CAR ARRIVES");
      else tell("FIND THE CALLED CLUTCH");
    }
  }
  function releaseHazard() {
    for (const o of hazards) {
      if (o.live) continue;
      o.live = true;
      o.x = aimX;
      o.floor = aimDeck;
      o.kind = warningKind;
      o.age = 0;
      o.sign = aimX > 360 ? -1 : 1;
      o.y =
        o.kind === 0 ? ground(o.floor, o.x) - 23 : ground(o.floor, o.x) - 207;
      c.sfx(o.kind === 0 ? "pop" : "jump");
      return;
    }
  }
  function attacks(dt: number) {
    if ((warning = Math.max(0, warning - dt)) <= 0 && launch) {
      launch = 0;
      releaseHazard();
    }
    if (time > next && !done) {
      next = time + (rescued ? 2.8 : room === 1 ? 3.1 : 3);
      aimDeck = deck;
      warningKind = rescued
        ? wave % 2
          ? 0
          : 2
        : room === 1
          ? wave % 2
            ? 0
            : 2
          : wave % 3 === 2
            ? 1
            : 0;
      aimX = warningKind === 0 ? (x < 360 ? 668 : 52) : clamp(x, 87, 633);
      warning = warningKind === 0 ? 0.77 : 1.08;
      wave++;
      launch = 1;
      c.sfx("tick");
    }
    for (const o of hazards) {
      if (!o.live) continue;
      o.age += dt;
      if (o.kind === 0) {
        o.x += o.sign * dt * (room === 2 ? 286 : room === 1 ? 253 : 225);
        o.y = ground(o.floor, o.x) - 23;
        if (o.x < 29 || o.x > 691) {
          if (!room && o.floor > 0) {
            o.floor--;
            o.sign *= -1;
            o.x = o.x < 29 ? 34 : 686;
          } else o.live = false;
        }
        if (!o.live) continue;
        if (
          swing > 0 &&
          deck === o.floor &&
          h < 25 &&
          (o.x - x) * face > -25 &&
          Math.abs(o.x - x) < 91
        ) {
          o.live = false;
          shattered++;
          c.fx.burst(o.x, o.y, "#ffde96", 57);
          c.sfx("win");
          tell("BARREL SPLINTERED");
          continue;
        }
      } else {
        const floorY = ground(o.floor, o.x);
        o.y =
          o.kind === 1 ? Math.min(floorY - 23, o.y + dt * 720) : floorY - 36;
        if (o.age > (o.kind === 1 ? 0.56 : 0.42)) o.live = false;
      }
      if (
        immune > 0 ||
        falling ||
        !o.live ||
        Math.abs(o.x - x) >= (o.kind === 2 ? 53 : 32)
      )
        continue;
      const yy = y();
      if (
        o.kind === 2
          ? deck === o.floor && yy > ground(o.floor, x) - 87
          : Math.abs(o.y - (yy - 28)) < (o.kind === 0 ? 37 : 42)
      ) {
        impact(
          false,
          o.kind === 0
            ? "BARREL HIT"
            : o.kind === 1
              ? "COUNTERWEIGHT HIT"
              : "GATE IMPACT",
        );
      }
    }
  }
  let auto = false;
  let guideUp = false,
    guideDown = false,
    guideX = -1;
  function guide() {
    auto = true;
  }
  function route() {
    let goal = 0,
      xx: number = layout.walks[choice];
    guideUp = guideDown = false;
    if (tool) {
      if (room === 0) {
        const latch = latches[broken & 1 ? 1 : 0];
        goal = latch.deck;
        xx = latch.x;
      } else if (room === 1) {
        goal = 3;
        xx = 608;
      } else if (rescued) {
        goal = deck;
        xx = doors[deck];
      } else {
        goal = 3;
        xx = 602;
      }
    }
    if (deck !== goal) {
      const rising = deck < goal;
      xx =
        room === 1 && deck === 1 && rising
          ? liftX
          : nearestRung(rising ? deck : deck - 1);
      if (Math.abs(x - xx) < 21) {
        guideUp = rising;
        guideDown = !rising;
      }
    }
    if (rung >= 0) {
      guideUp = rung < goal;
      guideDown = !guideUp;
    }
    guideX = xx;
    if (!anchored()) return;
    if (
      room === 1 &&
      deck === 2 &&
      goal > 2 &&
      x < breakAt &&
      x + 71 > breakAt - hole
    )
      action(true);
    if (
      deck === goal &&
      Math.abs(x - xx) < 29 &&
      ((!tool && waiting <= 0) || (tool && (room < 2 || !rescued || deck > 0)))
    )
      action();
    for (const o of hazards) {
      if (!o.live || o.floor !== deck || o.kind !== 0) continue;
      const relative = o.sign * (x - o.x);
      if (relative < 0 || relative > (face === -o.sign ? 109 : 84)) continue;
      if (tool && room === 0) {
        face = o.x < x ? -1 : 1;
        swing = 0.38;
      } else action(true);
      break;
    }
    if (
      !guideUp &&
      !guideDown &&
      warning > 0 &&
      warningKind > 0 &&
      aimDeck === deck &&
      Math.abs(aimX - xx) < 72
    ) {
      guideX = aimX < 360 ? aimX + 90 : aimX - 90;
    }
  }
  function step(dt: number) {
    if (done) {
      const last = result;
      result = "none";
      return last;
    }
    time += dt;
    immune = Math.max(0, immune - dt);
    swing = Math.max(0, swing - dt);
    flash = Math.max(0, flash - dt);
    shake = Math.max(0, shake - dt);
    bail = Math.max(0, bail - dt);
    hintTime = Math.max(0, hintTime - dt);
    messageTime = Math.max(0, messageTime - dt);
    if (waiting > 0) {
      waiting -= dt;
      if (waiting <= 0) caption = true;
    }
    if (auto) route();
    const walking = auto ? guideX : targetX;
    const hor =
      walking < 0
        ? Math.sign(walkAxis + Number(c.held("right")) - Number(c.held("left")))
        : Math.abs(walking - x) <= 12
          ? 0
          : Math.sign(walking - x);
    travel(
      dt,
      hor,
      auto ? guideUp : climbAxis < 0 || c.held("up"),
      auto ? guideDown : climbAxis > 0 || c.held("down"),
    );
    if (pendingDrop > 0) {
      pendingDrop -= dt;
      if (anchored() && Math.abs(x - doors[deck]) < 39) action();
    }
    if (rescued) {
      ally += (x - face * 43 - ally) * Math.min(1, dt * 10);
      if (
        !deck &&
        anchored() &&
        Math.abs(x - doors[0]) < 46 &&
        Math.abs(x - ally) < 83
      )
        finish();
    }
    if (!done) attacks(dt);
    const last = result;
    result = "none";
    return last;
  }
  function aimPad(p: Pt) {
    const dx = (p.x - 132) / 68,
      dy = (p.y - 927) / 54;
    walkAxis = Math.abs(dx) > 0.34 ? Math.sign(dx) : 0;
    climbAxis = Math.abs(dy) > 0.38 ? Math.sign(dy) : 0;
    targetX = -1;
  }
  function aim(p: Pt) {
    if (p.y >= 878) {
      if (p.x < 266) aimPad(p);
      else if (p.x > 359) action(p.x > 557);
      return;
    }
    if (p.x > 610 && p.y < 191 && !tool) {
      hint();
      return;
    }
    if (benchAt(p)) return;
    targetX = p.x;
  }
  function move(p: Pt) {
    if (p.x < 270 && p.y >= 866) aimPad(p);
  }
  function up() {
    walkAxis = climbAxis = 0;
  }
  function arrow(d: Dir) {
    targetX = -1;
    if (d === "up" && rescued && deck > 0 && Math.abs(x - doors[deck]) < 39)
      action();
  }
  function cancel() {
    stick = button = -1;
    pendingDrop = 0;
    targetX = -1;
    up();
  }
  function listen(
    canvas: HTMLCanvasElement | undefined,
    active: () => boolean,
  ) {
    if (!canvas) return;
    const surface = canvas;
    const events = [
      "pointerdown",
      "pointerup",
      "pointermove",
      "pointercancel",
      "lostpointercapture",
    ] as const;
    const p = { x: 0, y: 0 };
    function track(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const id = event.pointerId;
      if (!active() && id !== stick && id !== button) return;
      if (event.type === "pointerdown" || event.type === "pointermove") {
        const box = surface.getBoundingClientRect();
        p.x = ((event.clientX - box.left) * 720) / box.width;
        p.y = ((event.clientY - box.top) * 1000) / box.height;
        if (event.type === "pointerdown" && active()) {
          if (p.x < 266 && p.y >= 878 && stick < 0) {
            stick = id;
            surface.setPointerCapture(id);
            aimPad(p);
          } else if (button < 0) {
            button = id;
            surface.setPointerCapture(id);
            aim(p);
          }
        } else if (id === stick && active()) aimPad(p);
      } else {
        if (id === stick) {
          stick = -1;
          up();
        }
        if (id === button) button = -1;
      }
      event.stopImmediatePropagation();
    }
    for (const event of events) surface.addEventListener(event, track, true);
    return () => {
      for (const event of events)
        surface.removeEventListener(event, track, true);
      cancel();
    };
  }
  function hint() {
    if (!tool && voice()) {
      caption = true;
      serial++;
      call = true;
    } else {
      hintTime = 2.6;
      tell(
        rescued ? "Find the marked drop on this deck" : despairOrders[room],
        2.6,
      );
    }
  }
  function beam(g: G, d: number, left: number, right: number) {
    const a = ground(d, left),
      b = ground(d, right);
    line(g, left, a + 13, right, b + 13, "#090c1a", 31);
    line(g, left, a + 10, right, b + 10, stone[room], 23);
    line(g, left, a, right, b, colors[room], 4);
    for (let xx = left + 21; xx < right - 12; xx += 41) {
      const yy = ground(d, xx);
      line(g, xx - 6, yy + 2, xx + 9, yy + 16, "#eee1fe55", 3);
      oval(g, xx - 4, yy + 10, 3.6, 3.6, colors[room]);
    }
  }
  function ladder(g: G, d: number) {
    const xx = nearestRung(d);
    if (xx < 0) return;
    const low = ground(d, xx),
      high = ground(d + 1, xx);
    line(g, xx - 19, high - 11, xx - 19, low + 1, "#57404a", 9);
    line(g, xx + 19, high - 11, xx + 19, low + 1, "#795a56", 9);
    for (let yy = high + 1; yy < low; yy += 21)
      line(g, xx - 17, yy, xx + 17, yy, "#efcba4", 5);
  }
  function boss(g: G, reduced: boolean) {
    const breath = reduced ? 0 : Math.sin(time * 2.6) * 7;
    const arm = warning > 0 ? -27 : launch ? 17 : flash > 0 ? 24 : 0;
    g.save();
    g.translate(room === 1 ? 384 : 362, 247 + breath);
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      g.scale(side, 1);
      const xx = room === 0 ? 142 : room === 1 ? 107 : 153;
      line(g, 35, -16, 110, -4 + arm, "#0b1224", 67);
      line(g, 39, -22, 112, -12 + arm, stone[room], 48);
      slab(g, xx - 39, -34 + arm, 71, 60, "#1e172b", 11);
      slab(g, xx - 35, -35 + arm, 63, 47, stone[room], 8);
      line(g, xx - 28, -24 + arm, xx + 21, -24 + arm, colors[room], 4);
      for (let i = 0; i < 3; i++)
        line(
          g,
          xx - 20 + i * 15,
          -11 + arm,
          xx - 20 + i * 15,
          16 + arm,
          "#131528",
          3,
        );
      g.restore();
    }
    slab(g, -62, -46, 124, 93, "#151425", 21);
    slab(g, -51, -44, 102, 74, stone[room], 16);
    slab(g, -43, -34, 86, 18, "#242339", 5);
    oval(g, -18, -15, 9, 6, "#ffaf77");
    oval(g, 18, -15, 9, 6, "#ffaf77");
    slab(g, -19, 9, 38, 14, "#0e132d", 4);
    line(g, -14, 16, 14, 16, "#e6b68e", 3);
    if (room === 2 && rescued) {
      for (let i = 0; i < 4; i++) {
        line(g, -50 + 31 * i, 41, -58 + 30 * i, 62, "#e6c4ff", 5);
      }
    }
    g.restore();
  }
  function bench(g: G, i: number) {
    const xx = layout.walks[i],
      yy = ground(0, xx);
    slab(g, xx - 58, yy - 64, 116, 57, "#253544", 8);
    line(g, xx - 48, yy - 60, xx + 48, yy - 60, "#ffe1ab", 3);
    ring(g, xx, yy - 42, 7, colors[room], 3);
    label(g, words[i].en, xx, yy - 23, 18, "#fff3d8", 105);
    if (!deck && Math.abs(xx - x) < 51)
      ring(g, xx, yy - 34, 38, "#ffe1aaa5", 2);
  }
  const wallArt: HTMLCanvasElement[] = [];
  function drawWalls(g: G) {
    g.fillStyle = shadow[room];
    g.fillRect(0, 0, 720, 1000);
    for (let row = 0; row < 24; row++) {
      const yy = 112 + row * 39;
      for (let col = -1; col < 9; col++) {
        const xx = col * 96 + (row % 2) * 48;
        slab(
          g,
          xx,
          yy,
          91,
          34,
          (row + col) % 5 === 0 ? stone[room] : "#080b233a",
          4,
        );
      }
    }
    if (room === 1) {
      for (let i = 0; i < 6; i++) {
        const yy = 366 + i * 69;
        line(g, 62, yy, 658, yy - 54, "#b9e9fa1c", 16);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const xx = 83 + 183 * i;
        slab(g, xx - 24, 281, 48, 594, "#080d1e90", 10);
        line(g, xx - 20, 284, xx - 20, 875, "#8a6bab44", 5);
      }
    }
  }
  function paint(g: G, intro: boolean, over: boolean, reduced: boolean) {
    if (!wallArt[room] && typeof document !== "undefined") {
      const cached = document.createElement("canvas");
      cached.width = 720;
      cached.height = 1000;
      const scene = cached.getContext("2d");
      if (scene) {
        drawWalls(scene);
        wallArt[room] = cached;
      }
    }
    if (wallArt[room]) g.drawImage(wallArt[room], 0, 0);
    else drawWalls(g);
    boss(g, reduced);
    for (let i = 0; i <= 3; i++) {
      if (!(room === 1 && i === 2)) beam(g, i, 34, 686);
      else {
        beam(g, i, 34, breakAt - hole);
        beam(g, i, breakAt + hole, 686);
      }
      if (i < 3 && !rescued) ladder(g, i);
    }
    if (room === 1) {
      line(
        g,
        liftX - 25,
        ground(2, liftX) - 38,
        liftX - 25,
        ground(1, liftX) + 28,
        "#ffe3a77a",
        4,
      );
      line(
        g,
        liftX + 25,
        ground(2, liftX) - 38,
        liftX + 25,
        ground(1, liftX) + 28,
        "#ffe3a77a",
        4,
      );
      const ly = liftY();
      slab(g, liftX - 42, ly, 84, 15, "#bfe8eb", 5);
      slab(g, liftX - 34, ly + 14, 68, 13, "#394a67", 4);
      label(g, "LIFT", liftX, ly + 24, 13, "#a5fff4");
      label(g, "JUMP", breakAt, ground(2, breakAt) - 14, 17, colors[room]);
      slab(g, 578, ground(3, 608) - 68, 58, 61, "#253b41", 10);
      ring(g, 607, ground(3, 608) - 39, 18, colors[room], 4);
    }
    if (!room)
      for (let i = 0; i < latches.length; i++) {
        const latch = latches[i],
          yy = ground(latch.deck, latch.x);
        if (broken & (1 << i)) {
          line(g, latch.x - 29, yy - 9, latch.x + 7, yy - 30, "#ffd7ab99", 7);
          line(g, latch.x + 35, yy - 15, latch.x + 18, yy - 29, "#ffd7ab99", 6);
        } else {
          slab(g, latch.x - 28, yy - 66, 56, 60, "#3e3242", 7);
          ring(g, latch.x, yy - 35, 17, "#ffd5a4", 6);
          label(g, "LATCH", latch.x, yy - 79, 16, colors[room]);
        }
      }
    if (room === 2) {
      const gx = 602,
        gy = ground(3, gx);
      if (!rescued) {
        slab(g, gx - 47, gy - 80, 94, 77, "#352749", 9);
        oval(g, gx, gy - 38, 17, 25, "#edb0aa");
        for (let i = -2; i <= 2; i++)
          line(g, gx + 15 * i, gy - 74, gx + 15 * i, gy - 6, "#a890cb", 5);
        label(g, "CAPTIVE", gx, gy - 95, 16, "#e5d1ff");
      } else {
        const xx = doors[deck],
          yy = ground(deck, xx);
        slab(g, xx - 34, yy - 48, 68, 46, "#207879c8", 8);
        label(g, deck ? "↓ DROP" : "EXIT", xx, yy - 24, 17, "#e0fff2", 66);
        if (hintTime > 0) ring(g, xx, yy - 28, 42, "#c3ffdf", 4);
        g.save();
        runner(g, ally, y(), time * 0.87, "#ed9bcc");
        g.restore();
      }
    }
    if (!tool) for (let i = 0; i < options; i++) bench(g, i);
    if (warning > 0) {
      const gy = ground(aimDeck, aimX);
      if (warningKind === 0) {
        oval(g, aimX, gy - 25, 26, 26, "#ff9e7075");
        label(g, aimX > 360 ? "‹" : "›", aimX, gy - 25, 29, "#fff1ca");
      } else {
        g.fillStyle = "#fa66544d";
        g.fillRect(aimX - 45, gy - 195, 90, 195);
        line(g, aimX - 43, gy - 9, aimX + 43, gy - 9, "#ffd398", 5);
        label(
          g,
          warningKind === 1 ? "WEIGHT" : "MOVE",
          aimX,
          gy - 123,
          18,
          "#ffd896",
        );
      }
    }
    for (const o of hazards) {
      if (!o.live) continue;
      if (o.kind === 0) {
        g.save();
        g.translate(o.x, o.y);
        g.rotate(o.age * o.sign * 9);
        oval(g, 0, 0, 23, 23, "#8c431f");
        oval(g, 0, 0, 18, 18, "#b9713e");
        for (let i = -1; i <= 1; i++)
          line(g, i * 9, -17, i * 9, 17, "#49243e", 3);
        ring(g, 0, 0, 20, "#ffbd78", 4);
        g.restore();
      } else {
        slab(g, o.x - 43, o.y - 40, 86, 66, "#5f2b47", 11);
        for (let i = -2; i <= 2; i++)
          line(g, o.x + 16 * i, o.y - 34, o.x + 16 * i, o.y + 21, "#ffb084", 4);
      }
    }
    const yy = y();
    g.save();
    runner(g, x, yy, time, coat);
    g.restore();
    if (immune > 0) ring(g, x, yy - 43, 42, "#aff6f78a", 3);
    if (tool && !room) {
      const xx = x + face * (swing ? 69 : 33),
        hy = yy - 54 - (swing ? Math.sin(swing * 8) * 17 : 0);
      line(g, x + face * 13, yy - 33, xx, hy, "#bf7f4d", 8);
      slab(g, xx - 16, hy - 13, 32, 24, "#f4c786", 5);
      if (swing) ring(g, x + face * 39, yy - 43, 51, "#ffe5a795", 6);
    }
    if (flash > 0 && !reduced) {
      g.globalAlpha = shake * 0.25;
      g.fillStyle = "#ff693d";
      g.fillRect(0, 190, 720, 684);
      g.globalAlpha = 1;
    }
    label(g, chapters[room], 360, 130, 28, colors[room]);
    label(
      g,
      messageTime > 0
        ? message
        : tool
          ? rescued
            ? "Take each marked drop with the captive"
            : despairOrders[room]
          : caption
            ? markWord
            : "Walk to the called bench and press USE",
      345,
      168,
      22,
    );
    if (!tool) {
      slab(g, 616, 141, 89, 46, "#3d354bcc", 12);
      label(g, "REPLAY", 661, 163, 14, "#f2e2ff");
    }
    ring(g, 132, 927, 49, "#e3c9ef99", 4);
    oval(g, 132 + walkAxis * 32, 927 + climbAxis * 32, 20, 20, "#ad84bf80");
    for (let i = 0; i < 4; i++)
      label(g, padLabels[i], padXs[i], padYs[i], 16, "#faeeff");
    glass(g, 375, 899, 145, 63, "#655273", 15);
    glass(g, 555, 899, 145, 63, "#6d5279", 15);
    label(
      g,
      tool && room === 0 ? "HAMMER" : rescued && deck ? "DROP" : "USE",
      447,
      933,
      22,
    );
    label(g, "JUMP", 627, 933, 22);
    if (brace) label(g, "BRACE", 352, 976, 17, colors[room]);
    if (intro || over) {
      slab(g, 36, 444, 648, 129, "#18112ce9", 15);
      label(
        g,
        over ? "THE CAPTIVE IS FREE" : chapters[room],
        360,
        483,
        35,
        colors[room],
      );
      label(
        g,
        over ? "Doubting Castle is behind you" : despairOrders[room],
        360,
        532,
        23,
      );
    }
  }
  return {
    reset,
    carry,
    step,
    paint,
    down: aim,
    move,
    up,
    dir: arrow,
    act: () => action(),
    listen,
    guide,
    hint,
    cancel,
    remember: bank.remember,
    mark: () => at,
    takeCall: () => {
      const pending = call;
      call = false;
      return pending;
    },
    word: voice,
    version: () => serial,
    acknowledge,
    gap: () => (rescued ? "Take the marked drops" : chapters[room]),
    debug: () => ({
      room,
      time,
      x,
      y: y(),
      deck,
      rung,
      mix,
      falling,
      ride,
      lift,
      lifted,
      crossed,
      h,
      v,
      brace,
      swing,
      tool,
      choice,
      options,
      words: words.slice(0, options).map((w) => w.es),
      serial,
      waiting,
      broken,
      shattered,
      jumps,
      drops,
      rescued,
      done,
      aimX,
      aimDeck,
      warning,
      warningKind,
      stick,
      button,
      ally,
      exit: doors[deck],
      ladders: layout.rungs,
      benches: layout.walks,
      hazards: hazards.filter((o) => o.live).map((o) => ({ ...o })),
    }),
  };
}
