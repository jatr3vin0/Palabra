import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import {
  ballRadius,
  reflectBall,
  reflectRail,
  type Pinball,
} from "./pinballPhysics";

export type PinballKit = { spare: boolean; magnet: boolean; mult: number };
export const clockOrders = [
  "Launch through the called lane. Rebound into both gear lanes.",
  "Lock a charged ball and hit two returns with multiball.",
  "Break both side banks, then shoot the dial through the moving gap.",
] as const;
const chapters = [
  "THE GEAR GALLERY",
  "THE DOUBLE LOCK",
  "THE ESCAPEMENT",
] as const;
const colors = ["#ffc994", "#94f2d9", "#f4b2ff"] as const;
const darks = ["#281e32", "#182c35", "#2d1e3e"] as const;
const accents = ["#a86550", "#3c847f", "#8d579b"] as const;
const channels = [203, 360, 517] as const;
const pivots = [146, 574] as const;
const hands = [-1, 1] as const;
const batY = 781,
  arm = 185;
const rails = [
  [47, 304, 47, 645],
  [47, 304, 120, 234],
  [120, 234, 600, 234],
  [600, 234, 673, 304],
  [673, 304, 673, 645],
  [47, 645, 145, 770],
  [673, 645, 575, 770],
] as const;
const phaseRails = [
  [
    [95, 521, 164, 580],
    [625, 521, 556, 580],
  ],
  [
    [96, 436, 166, 372],
    [624, 436, 554, 372],
  ],
  [
    [91, 636, 137, 558],
    [629, 636, 583, 558],
  ],
] as const;
const pegs = [
  [
    [130, 392],
    [590, 392],
    [360, 321],
  ],
  [
    [119, 496],
    [601, 496],
    [360, 339],
  ],
  [
    [162, 383],
    [558, 383],
    [360, 276],
  ],
] as const;
const lockY = 483,
  goalY = 461,
  gateY = 568;
const sideLabel = ["LEFT BANK", "RIGHT BANK"] as const;
const multiLabels = [
  "MULTIBALL  0 / 2",
  "MULTIBALL  1 / 2",
  "MULTIBALL  2 / 2",
] as const;
type Shot = Pinball & {
  live: boolean;
  powered: boolean;
  flip: number;
  ping: number;
  stamp: number;
  chute: number;
  returnSide: number;
  age: number;
};
type Result = "none" | "hurt" | "wrong" | "strike";

function text(
  g: G,
  copy: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  width = 675,
) {
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(copy, x, y, width);
}
const shot = (): Shot => ({
  x: 657,
  y: 821,
  vx: 0,
  vy: 0,
  spin: 0,
  angle: 0,
  live: false,
  powered: false,
  flip: -1,
  ping: 0,
  stamp: 0,
  chute: 0,
  returnSide: 0,
  age: 0,
});

export function clockmaker(c: GameCtx) {
  const stock = arenaWords(c);
  const words: Word[] = [];
  const balls = [shot(), shot()];
  const bats = [
    { a: 0.39, omega: 0, pressed: false, hold: 0, tap: 0, id: -1 },
    { a: 0.39, omega: 0, pressed: false, hold: 0, tap: 0, id: -1 },
  ];
  const at = { x: 360, y: 540 };
  let room = 0,
    index = 0,
    time = 0,
    target = 0,
    selected = 0,
    fired = 0,
    options = 0;
  let serial = 0,
    call = false,
    wait = 0,
    caption = false,
    read = "";
  let serve = true,
    launchTime = 0,
    reload = 0,
    release = 0,
    save = 0,
    spare = false,
    magnet = false;
  let lockedSide = -1,
    lock = false,
    multiball = false,
    banks = 0,
    hits = 0,
    kickCount = 0,
    returns = 0,
    resaves = 0;
  let blocked = 0,
    nudges = 0,
    tilt = 0,
    shake = 0,
    flash = 0,
    notice = 0;
  let gap = 360,
    gapWidth = 115,
    gateOffset = 0,
    tiltClock = 0,
    hintTime = 0;
  let label = "",
    done = false,
    bad = false,
    goalSide = 0;
  let result: Result = "none",
    kit: PinballKit | undefined;
  const voice = () => words[target]?.es ?? "";
  function tell(copy: string, seconds = 1.5) {
    label = copy;
    notice = seconds;
  }
  function report(kind: Result, xx: number, yy: number) {
    at.x = xx;
    at.y = yy;
    result = kind;
  }
  function carry(loadout?: PinballKit) {
    kit = loadout;
  }
  function ask(fresh: boolean) {
    if (fresh) {
      options = stock.deal(words, index + room * 2 + hits);
      target = (index + room + hits) % Math.max(1, options);
    }
    serial++;
    call = options > 0;
    wait = 2.3;
    caption = false;
    read = "RETURN LANE  ·  " + voice();
  }
  function ack(id: number, fallback = false) {
    if (id !== serial) return;
    wait = 0;
    caption ||= fallback;
  }
  function cancel() {
    for (const bat of bats) {
      bat.pressed = false;
      bat.id = -1;
      bat.tap = bat.hold = 0;
    }
  }
  function reset(phase: number, n: number, earned: boolean) {
    room = phase;
    index = n;
    time = launchTime = reload = release = 0;
    selected =
      fired =
      target =
      banks =
      hits =
      kickCount =
      returns =
      resaves =
      blocked =
      nudges =
        0;
    tilt = shake = flash = notice = hintTime = tiltClock = 0;
    gap = 360;
    gapWidth = 114;
    goalSide = 1;
    serve = true;
    lockedSide = -1;
    done = lock = multiball = bad = false;
    spare = !!kit?.spare;
    magnet = earned || !!kit?.magnet;
    save = 0;
    result = "none";
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      b.live = b.powered = false;
      b.x = 651;
      b.y = 824;
      b.chute = 0;
    }
    for (const p of bats) p.a = 0.39;
    cancel();
    ask(true);
  }
  function initialize(b: Shot, x: number, y: number, vx: number, vy: number) {
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.spin = 0;
    b.angle = 0;
    b.flip = -1;
    b.stamp = b.chute = b.age = b.ping = 0;
    b.powered = b.live = true;
  }
  function launch() {
    if (!serve || reload > 0 || wait > 0 || !options || done) return;
    serve = false;
    fired = selected;
    launchTime = 0.62;
    cancel();
    bad = false;
    initialize(balls[0], 651, 818, -20, -1200);
    balls[0].powered = false;
    c.sfx("jump");
  }
  function spring(b: Shot, side: number) {
    b.live = b.powered = true;
    b.returnSide = side;
    b.chute = 0.49;
    b.x = side ? 658 : 62;
    b.y = 815;
    b.flip = -1;
    b.stamp = b.age = b.ping = 0;
    c.sfx("flip");
  }
  function saveBall(b: Shot, i: number) {
    const protectedBall = save > 0 || spare;
    if (protectedBall) {
      if (save <= 0) spare = false;
      save = 0;
      resaves++;
      spring(b, (returns++ + i) % 2);
      tell("BALL SAVE  ·  BACK IN PLAY");
      c.fx.burst(b.x, b.y - 15, "#bbffeb", 37);
      return;
    }
    b.live = false;
    if (balls[0].live || balls[1].live) {
      tell("ONE BALL LEFT");
      return;
    }
    serve = true;
    reload = 0.63;
    flash = 0.65;
    bad = true;
    c.fx.burst(360, 865, "#ff6887", 63);
    tell("DRAIN  ·  RE-SERVE");
    ask(false);
    report("hurt", 360, 858);
  }
  function pull() {
    if (!magnet || serve || launchTime > 0) return;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.live || b.chute || b.y < 655) continue;
      magnet = false;
      spring(b, b.x > 360 ? 1 : 0);
      tell("MAGNET RETURN");
      c.fx.burst(b.x, b.y, "#7cffe7", 44);
      return;
    }
  }
  function nudge() {
    if (serve || launchTime > 0 || tilt > 0 || done) return;
    shake += 1;
    if (shake >= 2.65) {
      tilt = 1.4;
      shake = 0;
      tiltClock = 0.37;
      tell("TILT  ·  BAT LOCK");
      c.sfx("pop");
      return;
    }
    nudges++;
    for (const b of balls) {
      if (!b.live || b.chute) continue;
      b.vx += b.x < 360 ? 125 : -125;
      b.vy -= 151;
    }
    c.sfx("tick");
  }
  function flip(side: number) {
    if (serve) {
      if (options) selected = (selected + options + (side ? 1 : -1)) % options;
      return;
    }
    bats[side].tap = 0.18;
  }
  function end(xx: number, yy: number) {
    done = true;
    flash = 0.72;
    for (const b of balls) b.live = false;
    c.fx.burst(xx, yy, colors[room], 114);
    c.fx.burst(xx, yy, "#fff8c0", 66);
    c.sfx("win");
    report("strike", xx, yy);
  }
  function gain(xx: number, yy: number, copy: string) {
    flash = 0.44;
    bad = false;
    const extra = kit?.mult ?? 1;
    c.extraCoins += extra > 1 ? 2 : 1;
    c.fx.burst(xx, yy, colors[room], 60);
    c.fx.burst(xx, yy, "#fff4b0", 30);
    c.sfx("win");
    tell(copy);
  }
  function score(b: Shot, previousY: number) {
    if (b.flip < 0 || !b.powered || b.ping > 0 || b.vy >= 0) return;
    const threshold = room === 1 && !lock ? lockY : goalY;
    if (previousY < threshold || b.y > threshold) return;
    const side = b.x < 360 ? 0 : 1;
    if (room === 0) {
      if (Math.abs(b.x - 360) < 41 || banks & (1 << side)) return;
      banks |= 1 << side;
      hits++;
      save = Math.max(save, 4.3);
      b.ping = 0.7;
      gain(b.x, b.y, side ? "RIGHT GEAR BROKEN" : "LEFT GEAR BROKEN");
      if (banks === 3) end(b.x, b.y);
      return;
    }
    if (room === 1) {
      if (!lock) {
        if (b.x < 106 || b.x > 614 || Math.abs(b.x - 360) < 40) return;
        lock = true;
        lockedSide = side;
        b.live = false;
        launchTime = 0;
        release = 0.88;
        gain(b.x, b.y, "LOCKED  ·  MULTIBALL");
        return;
      }
      if (!multiball || Math.abs(b.x - 360) < 34) return;
      b.ping = 0.48;
      hits++;
      save = Math.max(save, 3.7);
      gain(b.x, b.y, "COUNTERWEIGHT STRUCK");
      if (hits >= 2) end(b.x, b.y);
      return;
    }
    if (hits < 2) {
      if (goalSide !== side || Math.abs(b.x - 360) < 33) return;
      banks |= 1 << side;
      goalSide = 0;
    } else {
      if (Math.abs(b.x - 360) > 117) return;
    }
    hits++;
    save = Math.max(save, 4.85);
    b.ping = 0.66;
    gain(
      b.x,
      b.y,
      hits === 1
        ? "RIGHT BANK BROKEN"
        : hits === 2
          ? "DIAL EXPOSED"
          : "ESCAPEMENT SHATTERED",
    );
    if (hits === 3) end(b.x, b.y);
  }
  function shaft(dt: number) {
    launchTime = Math.max(0, launchTime - dt);
    const b = balls[0],
      u = 1 - launchTime / 0.62;
    const t = Math.max(0, (u - 0.49) / 0.51);
    b.x = 651 + (channels[fired] - 651) * t * t * (3 - 2 * t);
    b.y = 818 - 535 * Math.sin((u * Math.PI) / 2);
    if (launchTime > 0) return;
    if (fired !== target) {
      b.live = false;
      serve = true;
      bad = true;
      flash = 0.72;
      reload = 0.7;
      c.fx.burst(b.x, b.y, "#ff6597", 76);
      tell("WRONG LANE  ·  " + voice(), 1.9);
      ask(false);
      report("wrong", b.x, b.y);
      return;
    }
    b.powered = true;
    b.vx = fired === 0 ? 73 : fired === 1 ? 102 : -85;
    b.vy = 465;
    save = Math.max(save, room === 2 ? 7.6 : 8.2);
    cuePowered(b.x, b.y);
  }
  function cuePowered(xx: number, yy: number) {
    tell("CHARGED SHOT  ·  BALL SAVE");
    c.fx.burst(xx, yy, colors[room], 58);
    c.sfx("win");
  }
  function batStep(dt: number) {
    for (let i = 0; i < bats.length; i++) {
      const p = bats[i];
      p.tap = Math.max(0, p.tap - dt);
      const active =
        tilt <= 0 && (p.pressed || p.tap > 0 || c.held(i ? "right" : "left"));
      p.hold = active ? p.hold + dt : 0;
      const after = clamp(p.a + (active ? -11 : 8.3) * dt, -0.48, 0.39);
      p.omega = (after - p.a) / dt;
      p.a = after;
    }
  }
  function dynamics(b: Shot, i: number, dt: number) {
    if (!b.live) return;
    b.age += dt;
    b.ping = Math.max(0, b.ping - dt);
    b.stamp = Math.max(0, b.stamp - dt);
    if (b.chute > 0) {
      b.chute = Math.max(0, b.chute - dt);
      const t = 1 - b.chute / 0.49;
      const side = b.returnSide;
      const endX = side ? 481 : 239;
      b.x = (side ? 658 : 62) * (1 - t) + endX * t;
      b.y = 815 - 227 * Math.sin((t * Math.PI) / 2);
      if (!b.chute) {
        b.vx = side ? -12 : 12;
        b.vy = 425;
      }
      return;
    }
    const before = b.y;
    b.vy += 997 * dt;
    b.angle += b.spin * dt;
    b.spin *= 1 - dt * 0.28;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 1350) {
      b.vx *= 1350 / speed;
      b.vy *= 1350 / speed;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const r of rails) reflectRail(b, r[0], r[1], r[2], r[3], 8);
    for (const r of phaseRails[room])
      reflectRail(b, r[0], r[1], r[2], r[3], 7, 0, 0.83, 93);
    if (room === 0) {
      const ax = 360 - 46 * Math.cos(tiltClock),
        ay = 395 - gateOffset;
      const bx = 360 + 46 * Math.cos(tiltClock),
        by = 395 + gateOffset;
      reflectRail(b, ax, ay, bx, by, 7, 0, 0.94, 58);
    } else if (room === 1) {
      reflectRail(
        b,
        296 + gateOffset,
        336,
        424 + gateOffset,
        360,
        8,
        0,
        0.89,
        65,
      );
    } else {
      const a = gap - gapWidth,
        q = gap + gapWidth;
      if (
        reflectRail(b, 64, gateY - 12, a, gateY, 10, 0, 0.87, 138) ||
        reflectRail(b, q, gateY, 656, gateY - 12, 10, 0, 0.87, 138)
      ) {
        blocked++;
        if (b.ping <= 0) {
          b.ping = 0.12;
          c.sfx("tick");
          c.fx.burst(b.x, b.y, "#dfb7ff", 8);
        }
      }
    }
    for (const peg of pegs[room]) {
      const dx = b.x - peg[0],
        dy = b.y - peg[1],
        d = Math.hypot(dx, dy);
      if (d <= 0 || d >= 46) continue;
      const nx = dx / d,
        ny = dy / d;
      b.x = peg[0] + 46.02 * nx;
      b.y = peg[1] + 46.02 * ny;
      if (reflectBall(b, nx, ny, 0, 0, 0.89, 163)) {
        c.sfx("pop");
        c.fx.burst(b.x, b.y, colors[room], 13);
      }
    }
    for (let side = 0; side < 2; side++) {
      const p = bats[side],
        px = pivots[side],
        sign = side ? -1 : 1;
      const vy = b.vy,
        beforeX = b.x;
      if (
        reflectRail(
          b,
          px,
          batY,
          px + sign * arm * Math.cos(p.a),
          batY + arm * Math.sin(p.a),
          15,
          p.omega * sign,
          0.61,
        ) &&
        vy > 32 &&
        b.stamp <= 0 &&
        tilt <= 0 &&
        p.hold > 0
      ) {
        const offset = clamp(Math.abs(beforeX - px) / arm, 0, 1);
        b.vy = Math.min(-845 - 157 * offset, b.vy);
        b.vx = sign * (385 - offset * 198) + b.vx * 0.12;
        b.flip = side;
        b.ping = 0;
        b.stamp = 0.19;
        kickCount++;
        c.sfx("tick");
        c.fx.burst(
          b.x,
          b.y,
          b.powered ? colors[room] : "#a9d7e5",
          b.powered ? 25 : 12,
        );
      }
    }
    score(b, before);
    if (b.live && (b.y > 894 || b.x < -11 || b.x > 731)) saveBall(b, i);
  }
  function step(dt: number) {
    if (done) return "none";
    result = "none";
    time += dt;
    reload = Math.max(0, reload - dt);
    save = Math.max(0, save - dt);
    flash = Math.max(0, flash - dt);
    notice = Math.max(0, notice - dt);
    hintTime = Math.max(0, hintTime - dt);
    tilt = Math.max(0, tilt - dt);
    shake = Math.max(0, shake - dt * 0.75);
    tiltClock = time * (room === 0 ? 1.74 : 1.24);
    gateOffset = Math.sin(tiltClock) * (room === 0 ? 28 : 98);
    gap = 360 + Math.sin(time * 2.29) * (hits < 2 ? 139 : 103);
    gapWidth = hits < 2 ? 131 : 105;
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) caption = true;
    }
    if (launchTime > 0) {
      shaft(dt);
      return result;
    }
    if (release > 0 && (release -= dt) <= 0) {
      release = 0;
      multiball = true;
      returns++;
      for (let i = 0; i < balls.length; i++) spring(balls[i], i);
      save = Math.max(save, 9.5);
    }
    const steps = Math.ceil(300 * dt);
    for (let j = 0; j < steps && !done; j++) {
      const frame = dt / steps;
      batStep(frame);
      for (let i = 0; i < balls.length && !done; i++)
        dynamics(balls[i], i, frame);
    }
    return result;
  }
  function guide() {
    if (done) return;
    if (serve && reload <= 0) {
      selected = target;
      launch();
      return;
    }
    for (const b of balls) {
      if (!b.live || b.chute || b.y < 643 || b.vy < 10) continue;
      const x = b.x + b.vx * 0.075,
        y = b.y + b.vy * 0.071;
      if (y >= 757 && b.y < 835) {
        flip(x < 360 ? 0 : 1);
        if (Math.abs(x - 360) < 37 && shake < 1.1 && !tilt && save <= 0)
          nudge();
      }
      if (b.y > 832 && magnet && save <= 0) pull();
    }
  }
  function hint() {
    if (serve) {
      caption = true;
      serial++;
      call = !!voice();
    } else {
      hintTime = 2.3;
      tell(room === 2 ? "Aim through the moving gap" : clockOrders[room], 2);
    }
  }
  function activeDown(p: Pt) {
    if (serve) {
      if (p.x > 608 && p.y > 128 && p.y < 175) {
        hint();
        return -1;
      }
      if (p.y < 281 && p.y > 174) {
        const i = p.x < 269 ? 0 : p.x < 449 ? 1 : 2;
        if (i < options) selected = i;
      } else if (p.y >= 911 && p.x >= 249 && p.x <= 471) launch();
      else if (p.y > 856) flip(p.x < 360 ? 0 : 1);
      return -1;
    }
    if (p.y >= 893 && p.x >= 249 && p.x <= 471) {
      if (p.y >= 947) pull();
      else nudge();
      return -1;
    }
    const side = p.x < 360 ? 0 : 1;
    flip(side);
    bats[side].pressed = true;
    return side;
  }
  function up() {
    for (const p of bats) if (p.id < 0) p.pressed = false;
  }
  function dir(d: Dir) {
    if (d === "up") {
      if (serve) launch();
      else pull();
    } else if (d === "down") nudge();
    else flip(d === "left" ? 0 : 1);
  }
  function listen(
    canvas: HTMLCanvasElement | undefined,
    active: () => boolean,
  ) {
    if (!canvas) return;
    const surface = canvas,
      p = { x: 0, y: 0 };
    const events = [
      "pointerdown",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const;
    function track(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const baton =
        bats[0].id === event.pointerId
          ? bats[0]
          : bats[1].id === event.pointerId
            ? bats[1]
            : undefined;
      if (!active() && !baton) return;
      if (event.type === "pointerdown") {
        const rect = surface.getBoundingClientRect();
        p.x = ((event.clientX - rect.x) * 720) / rect.width;
        p.y = ((event.clientY - rect.y) * 1000) / rect.height;
        const side = activeDown(p);
        if (side >= 0 && bats[side].id < 0) {
          bats[side].id = event.pointerId;
          surface.setPointerCapture(event.pointerId);
        }
      } else if (baton) {
        baton.id = -1;
        baton.pressed = false;
        if (event.type !== "pointerup") baton.tap = 0;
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
  const art: HTMLCanvasElement[] = [];
  function metal(
    g: G,
    x: number,
    y: number,
    u: number,
    v: number,
    color: string,
    size: number,
  ) {
    line(g, x, y + 5, u, v + 5, "#0f1531", size + 8);
    line(g, x, y, u, v, color, size);
    line(g, x, y - 3, u, v - 3, "#e8e8ff63", Math.max(2, size / 4));
  }
  function dial(
    g: G,
    x: number,
    y: number,
    r: number,
    angle: number,
    ink: string,
    active: boolean,
  ) {
    oval(g, x + 7, y + 9, r + 12, r + 11, "#10112dcd");
    oval(g, x, y, r + 3, r + 3, active ? "#3b304c" : "#2d2b3e");
    for (let i = 0; i < 12; i++) {
      const a = angle + (i * Math.PI) / 6,
        u = Math.cos(a),
        v = Math.sin(a);
      line(g, x + u * r, y + v * r, x + u * (r + 11), y + v * (r + 11), ink, 7);
    }
    ring(g, x, y, r - 7, ink, active ? 7 : 4);
    for (const sign of hands) {
      const a = sign * 0.8 + angle,
        r2 = r * (sign > 0 ? 0.62 : 0.46);
      line(
        g,
        x,
        y,
        x + Math.cos(a) * r2,
        y + Math.sin(a) * r2,
        "#ffe9b6",
        sign > 0 ? 5 : 8,
      );
    }
    oval(g, x, y, 8, 8, "#ffe9bf");
  }
  function tableArt(g: G) {
    g.fillStyle = "#0c0e24";
    g.fillRect(0, 0, 720, 1000);
    slab(g, 22, 221, 676, 655, "#12132b", 33);
    slab(g, 37, 233, 646, 638, darks[room], 23);
    const shine = g.createLinearGradient(40, 238, 640, 820);
    shine.addColorStop(0, "#ffffff33");
    shine.addColorStop(0.29, "#ffffff0a");
    shine.addColorStop(0.68, "#08092e66");
    shine.addColorStop(1, "#e1c4ff16");
    g.fillStyle = shine;
    g.fillRect(56, 251, 608, 584);
    for (let j = 0; j < 12; j++) {
      const y = 300 + j * 46;
      line(g, 62, y, 660, y, "#feefda21", 2);
      line(g, 77 + (j % 3) * 11, y + 9, 643, y + 16, accents[room], 1);
    }
    if (room === 0) {
      for (let i = 0; i < 6; i++) {
        const x = 105 + i * 102;
        line(g, x, 285, 360, 646, "#e39b7460", 10);
      }
    } else if (room === 1) {
      for (const sign of hands)
        for (let i = 0; i < 3; i++) {
          line(
            g,
            360 + sign * (146 + i * 27),
            337,
            360 + sign * (119 + i * 38),
            798,
            "#67b0b965",
            13,
          );
        }
    } else {
      for (let i = 0; i < 4; i++)
        ring(g, 360, 521, 74 + i * 54, "#f4b9ff35", 3);
      for (const sign of hands)
        line(g, 360 + sign * 210, 320, 360 + sign * 50, 735, "#df9aff45", 12);
    }
    for (const row of rails)
      metal(g, row[0], row[1], row[2], row[3], accents[room], 15);
    for (const row of phaseRails[room])
      metal(g, row[0], row[1], row[2], row[3], colors[room], 13);
    slab(g, 636, 522, 44, 332, "#372c50a8", 11);
    line(g, 655, 541, 655, 806, "#ead1f470", 4);
    slab(g, 266, 831, 188, 39, "#13132b", 10);
  }
  function clockFace(g: G, time: number, reduced: boolean) {
    const xx = 360,
      yy = 311;
    const wave = reduced ? 0 : Math.sin(time * 3.4);
    // A bronze casing and articulated weight hang behind the moving dial.
    for (const side of hands) {
      const end = xx + side * (79 + (room === 2 ? 24 : 0));
      line(g, xx + side * 40, yy - 25, end, yy + 10 + wave * 9, "#10132b", 24);
      line(
        g,
        xx + side * 40,
        yy - 29,
        end,
        yy + 5 + wave * 9,
        accents[room],
        18,
      );
      oval(g, end, yy + 3 + wave * 9, 11, 13, colors[room]);
      line(g, xx + side * 37, yy + 14, end, yy + 14 + wave * 9, "#f5cfab69", 3);
    }
    dial(
      g,
      xx,
      yy,
      room === 2 ? 51 : 39,
      reduced ? 0 : time * (room === 1 ? -1.68 : 1.37),
      colors[room],
      !done && (room !== 2 || hits >= 2),
    );
    for (const sign of hands) {
      oval(g, xx + sign * 15, yy - 13, 8, 5, "#1c1429");
      oval(g, xx + sign * 15 + wave * 2, yy - 13, 4, 3, "#fff6b5");
    }
  }
  function paint(g: G, intro: boolean, over: boolean, reduced: boolean) {
    if (!art[room] && typeof document !== "undefined") {
      const surface = document.createElement("canvas");
      surface.width = 720;
      surface.height = 1000;
      const image = surface.getContext("2d");
      if (image) {
        tableArt(image);
        art[room] = surface;
      }
    }
    if (art[room]) g.drawImage(art[room], 0, 0);
    else tableArt(g);
    const a = reduced ? 0 : time * (room === 1 ? -1.68 : 1.37);
    clockFace(g, time, reduced);
    if (room === 0) {
      for (let side = 0; side < 2; side++) {
        const xx = side ? 506 : 214,
          active = !(banks & (1 << side));
        if (active) line(g, xx - 107, goalY, xx + 107, goalY, "#ffd29072", 4);
        dial(
          g,
          xx,
          goalY,
          38,
          side ? -a : a,
          active ? colors[room] : "#69526a",
          active,
        );
      }
      const vx = 46 * Math.cos(tiltClock);
      metal(
        g,
        360 - vx,
        395 - gateOffset,
        360 + vx,
        395 + gateOffset,
        "#be7a6a",
        13,
      );
    } else if (room === 1) {
      metal(g, 296 + gateOffset, 336, 424 + gateOffset, 360, accents[room], 16);
      for (const sign of hands) {
        const xx = 360 + sign * 134,
          yy = lock ? goalY : lockY;
        line(g, xx - 106, yy, xx + 106, yy, "#a4ffed80", 4);
        oval(g, xx, yy, 37, 27, lock ? "#173749" : "#090f27");
        ring(g, xx, yy, 29, colors[room], lock ? 5 : 3);
        if (release > 0 && lockedSide === Number(sign > 0))
          oval(g, xx, yy, 14, 14, "#c7f9ef");
        text(
          g,
          lock ? "RETURN" : "BALL LOCK",
          xx,
          yy + 48,
          18,
          colors[room],
          114,
        );
      }
    } else {
      const left = gap - gapWidth,
        right = gap + gapWidth;
      metal(g, 64, gateY - 12, left, gateY, "#c283d0", 21);
      metal(g, right, gateY, 656, gateY - 12, "#c283d0", 21);
      line(g, left + 11, gateY - 15, left + 11, gateY + 22, "#ffe6b8", 5);
      line(g, right - 11, gateY - 15, right - 11, gateY + 22, "#ffe6b8", 5);
      line(g, left + 11, gateY + 4, right - 11, gateY + 4, "#bffaee67", 4);
      if (hits < 2) {
        const xx = goalSide ? 510 : 210;
        line(g, xx - 110, goalY, xx + 110, goalY, "#ffe4ad9a", 4);
        dial(g, xx, goalY, 36, a, colors[room], true);
        text(g, sideLabel[goalSide], xx, goalY - 62, 18, colors[room]);
      } else {
        line(g, 243, goalY, 477, goalY, "#ffe4adbf", 5);
        dial(g, 360, goalY, 43, a * 2.3, colors[room], true);
        text(g, "OPEN DIAL", 360, goalY - 62, 18, colors[room]);
      }
    }
    for (const peg of pegs[room]) {
      oval(g, peg[0], peg[1] + 5, 31, 27, "#0c132bc8");
      oval(g, peg[0], peg[1], 25, 25, accents[room]);
      ring(g, peg[0], peg[1], 24, colors[room], 4);
      oval(g, peg[0] - 5, peg[1] - 6, 9, 9, "#e0efff");
    }
    for (let i = 0; i < bats.length; i++) {
      const p = bats[i],
        pos = pivots[i],
        end = pos + (i ? -1 : 1) * arm * Math.cos(p.a);
      const yy = batY + arm * Math.sin(p.a);
      metal(g, pos, batY, end, yy, p.hold ? "#ffe6ae" : colors[room], 25);
      oval(g, pos, batY, 12, 12, "#f4f1ec");
    }
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.live && !(serve && !i)) continue;
      const bx = serve && !i ? 654 : b.x,
        by = serve && !i ? 814 : b.y;
      if (b.live && Math.abs(b.vy) > 280 && !reduced)
        line(
          g,
          bx,
          by,
          bx - b.vx * 0.045,
          by - b.vy * 0.045,
          b.powered ? "#eeadff7a" : "#d8fbff60",
          8,
        );
      if (b.powered && b.live)
        ring(
          g,
          bx,
          by,
          23 + (reduced ? 0 : Math.sin(time * 13) * 2),
          colors[room],
          4,
        );
      oval(g, bx + 4, by + 6, 18, 17, "#080e2bcc");
      oval(
        g,
        bx,
        by,
        ballRadius,
        ballRadius,
        b.powered ? "#ffeec4" : "#ccd9f0",
      );
      oval(g, bx - 6, by - 7, 7, 7, "#fff");
      line(
        g,
        bx + Math.cos(b.angle) * 8,
        by + Math.sin(b.angle) * 8,
        bx + 9,
        by + 9,
        "#9595bb",
        3,
      );
    }
    text(g, "RELOJERO DE VANIDAD", 360, 94, 19, "#ecd7ff");
    text(g, chapters[room], 360, 120, 31, colors[room]);
    text(
      g,
      notice > 0
        ? label
        : serve
          ? caption
            ? read
            : "Select the called lane, then launch"
          : clockOrders[room],
      360,
      157,
      21,
    );
    if (serve) {
      slab(g, 620, 134, 87, 39, "#53477f", 10);
      text(g, "REPLAY", 664, 154, 14, "#fff1df");
      for (let i = 0; i < options; i++) {
        const xx = channels[i];
        slab(
          g,
          xx - 71,
          179,
          142,
          57,
          selected === i ? "#675179" : "#30364f",
          10,
        );
        if (selected === i || (hintTime > 0 && i === target))
          ring(g, xx, 184, 5, "#ffe7a8", 3);
        text(g, words[i].en, xx, 204, 19, "#fff0d9", 130);
      }
    }
    if (flash > 0 && !reduced) {
      g.globalAlpha = flash * 0.26;
      g.fillStyle = bad ? "#ff4063" : colors[room];
      g.fillRect(39, 236, 642, 626);
      g.globalAlpha = 1;
    }
    glass(g, 34, 884, 188, 79, "#53477f", 19);
    glass(g, 498, 884, 188, 79, "#53477f", 19);
    glass(g, 259, 885, 202, 53, serve ? "#88613a" : "#3a4a6b", 14);
    text(g, serve ? "‹ LANE" : "LEFT FLIP", 128, 921, 24);
    text(g, serve ? "LANE ›" : "RIGHT FLIP", 592, 921, 24);
    text(
      g,
      serve ? "LAUNCH" : tilt ? "TILT" : "NUDGE",
      360,
      912,
      23,
      "#fff1d6",
    );
    if (!serve)
      text(
        g,
        magnet ? "MAGNET" : save > 0 ? "BALL SAVE" : "DRAIN",
        360,
        965,
        17,
        magnet || save > 0 ? "#9fffe9" : "#adacc8",
      );
    if (!serve && save > 0)
      line(g, 264, 944, 264 + Math.min(save / 9.5, 1) * 192, 944, "#a7ffdb", 4);
    if (room === 1 && multiball && !serve)
      text(g, multiLabels[hits], 360, 204, 19, colors[room]);
    if (intro || over) {
      slab(g, 37, 481, 646, 132, "#141631ed", 15);
      text(
        g,
        over ? "THE CLOCK HAS STOPPED" : chapters[room],
        360,
        520,
        33,
        colors[room],
      );
      text(
        g,
        over ? "The way ahead is clear" : clockOrders[room],
        360,
        572,
        22,
      );
    }
  }

  return {
    reset,
    carry,
    step,
    paint,
    guide,
    hint,
    dir,
    down: activeDown,
    up,
    act: () => (serve ? launch() : nudge()),
    listen,
    cancel,
    mark: () => at,
    remember: stock.remember,
    takeCall: () => {
      const out = call;
      call = false;
      return out;
    },
    word: voice,
    version: () => serial,
    acknowledge: ack,
    gap: () => (serve ? "Launch through the called lane" : chapters[room]),
    debug: () => ({
      room,
      time,
      hits,
      banks,
      lock,
      multiball,
      kickCount,
      returns,
      resaves,
      blocked,
      nudges,
      magnet,
      tilt,
      gap,
      gapWidth,
      goalSide,
      save,
      live: balls.filter((b) => b.live).length,
      balls: balls.map((b) => ({ ...b })),
      bats: bats.map((p) => ({ ...p })),
      serve,
      target,
      selected,
      fired,
      launchTime,
      words: words.slice(0, options).map((w) => w.es),
      serial,
      wait,
      reload,
      release,
      done,
    }),
  };
}
