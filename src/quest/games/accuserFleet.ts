import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { galaxy, sprite } from "./squadronArt";
import { wordCards } from "./wordCards";

export type FleetKit = { wing: boolean; focus: number; shield: number };
export const accuserOrders = [
  "Shoot down both escorts. Catch named cargo to pierce the hull.",
  "Blast through the mine screen. Shoot the cage to recover your wing.",
  "Fire through the moving doors. Arm each bank, then break the core.",
] as const;
const chapters = [
  "ESCORT BREAKER",
  "WING RESCUE",
  "THE ACCUSER'S LAST FLIGHT",
] as const;
const colors = ["#ffb989", "#9bf8f0", "#eea3ff"] as const;
const lanes = [119, 360, 601] as const;
const signs = [-1, 1] as const;
type Result = "none" | "hurt" | "wrong" | "strike";
type Bolt = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy: boolean;
  charged: boolean;
  live: boolean;
};
type Target = { x: number; y: number; hp: number; kind: number };
type Mine = { x: number; y: number; vx: number; live: boolean };
const point = (x: number, y: number, hp: number, kind: number): Target => ({
  x,
  y,
  hp,
  kind,
});
function label(
  g: G,
  text: string,
  x: number,
  y: number,
  s: number,
  color = "#fff",
  width = 628,
) {
  g.fillStyle = color;
  g.font = "900 " + s + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y, width);
}

export function accuserFleet(c: GameCtx) {
  const bank = arenaWords(c);
  const card = wordCards(c);
  const words: Word[] = [];
  const bolts: Bolt[] = Array.from({ length: 192 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    enemy: false,
    charged: false,
    live: false,
  }));
  const mines: Mine[] = Array.from({ length: 6 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    live: false,
  }));
  const escorts = [point(180, 365, 3, 1), point(540, 365, 3, 2)] as const;
  const boss = point(360, 280, 1, 4);
  const impact = { x: 360, y: 300 };
  const holder = { x: 360, y: 900 };
  const stars: HTMLCanvasElement[] = [],
    ships: HTMLCanvasElement[] = [];
  let kit: FleetKit | undefined;
  let phase = 0,
    objective = 0,
    index = 0,
    hpMax = 1,
    time = 0;
  let x = 360,
    y = 900,
    tx = x,
    ty = y,
    lean = 0,
    fire = 0,
    volley = 0;
  let cargo = -1,
    options = 0,
    word = 0,
    version = 0,
    timer = 0,
    call = false,
    caption = false;
  let power = 0,
    flash = 0,
    immunity = 0,
    pulse = 0,
    focus = 0,
    armor = 0;
  let wing = false,
    rescued = false,
    escape = false,
    done = false,
    rewind = 0;
  let dragX = 0,
    dragY = 0,
    dragging = false,
    touchFly = -1,
    touchPulse = -1;
  let nextMine = 0,
    mineWave = 0,
    doorA = -100,
    doorB = -100,
    gap = 360,
    rail = -100,
    railTime = 0,
    nextRail = 0;
  let tip = "",
    tipDuration = 0,
    captionLine = "",
    result: Result = "none";
  let lastThreat = "",
    hits = 0,
    destroyed = 0,
    doorBlocks = 0,
    shots = 0,
    pulses = 0,
    forced = false;
  const voice = () => words[word]?.es ?? "";
  const pair = () => escorts[0].hp > 0 || escorts[1].hp > 0;
  const fullTarget = () =>
    phase === 0
      ? 8
      : phase === 1
        ? objective
          ? 7
          : 6
        : objective < 2
          ? 6
          : 10;
  const opening = () => phase < 2 || objective < 2 || time % 2.7 > 0.58;
  const safeGap = (p: number, width = 95) => Math.abs(p - gap) < width;
  const escapeY = 589;
  function tell(text: string, seconds = 1.4) {
    tip = text;
    tipDuration = seconds;
  }
  function mark(resultType: Result, xx: number, yy: number) {
    impact.x = xx;
    impact.y = yy;
    result = resultType;
  }
  function steer(xx: number, yy: number) {
    tx = clamp(xx, 49, 671);
    ty = clamp(yy, 575, 948);
  }
  function carry(loadout?: FleetKit) {
    kit = loadout;
  }
  function ask(change: boolean) {
    if (change) {
      options = bank.deal(words, index + objective * 2 + phase);
      word = (index + phase + objective) % Math.max(options, 1);
    }
    captionLine = "CARGO  ·  " + voice();
    caption = false;
    timer = 2.3;
    call = options > 0;
    version++;
    cargo = 426;
    // The courier covers the docking approach. An earlier rail still lands,
    // but fresh heavy salvos wait until the field is clear of supply pods.
    for (const shot of bolts)
      if (shot.enemy && shot.y >= 520) shot.live = false;
  }
  function acknowledge(id: number, fallback = false) {
    if (id !== version) return;
    timer = 0;
    caption ||= fallback;
  }
  function reset(stage: number, next: number, earned: boolean) {
    phase = stage;
    index = next;
    objective = 0;
    time = rewind = cargo = -1;
    x = tx = 360;
    y = ty = 900;
    lean = fire = pulse = power = flash = tipDuration = 0;
    immunity = 1.75;
    volley = 1.7;
    nextMine = stage === 1 ? 0.44 : 2.7;
    nextRail = 3.5;
    rail = doorA = doorB = -100;
    railTime = 0;
    mineWave =
      options =
      word =
      hits =
      destroyed =
      doorBlocks =
      shots =
      pulses =
        0;
    armor = Number(earned || (kit?.shield ?? 0) >= 3);
    wing = stage !== 1 && (!!kit?.wing || rescued);
    if (!stage) rescued = false;
    focus = Math.max(1, kit?.focus ?? 0);
    forced = call = caption = escape = done = false;
    cancel();
    touchFly = touchPulse = -1;
    result = "none";
    lastThreat = "";
    version++;
    boss.hp = hpMax = fullTarget();
    boss.x = 360;
    boss.y = 280;
    for (const unit of escorts) unit.hp = stage ? 0 : 3;
    for (const bolt of bolts) bolt.live = false;
    for (const mine of mines) mine.live = false;
    if (stage) rewind = 0.61;
  }
  function bolt(
    xx: number,
    yy: number,
    speedX: number,
    speedY: number,
    enemy: boolean,
    charged: boolean,
  ) {
    for (const shot of bolts) {
      if (shot.live) continue;
      shot.x = xx;
      shot.y = yy;
      shot.vx = speedX;
      shot.vy = speedY;
      shot.enemy = enemy;
      shot.charged = charged;
      shot.live = true;
      if (!enemy) shots++;
      return;
    }
  }
  function disrupt() {
    if (done) return;
    forced = true;
    fire = 0;
    if (focus < 3) return;
    focus = 0;
    pulse = 0.58;
    immunity = Math.max(immunity, 0.55);
    pulses++;
    c.fx.burst(x, y, "#b9fff4", 62);
    c.sfx("jump");
    for (const shot of bolts)
      if (shot.enemy && Math.hypot(shot.x - x, shot.y - y) < 235)
        shot.live = false;
    for (const mine of mines) {
      if (!mine.live || Math.hypot(mine.x - x, mine.y - y) >= 235) continue;
      mine.live = false;
      c.fx.burst(mine.x, mine.y, "#8eedff", 32);
    }
  }
  function damage(wrong: boolean, xx: number, yy: number, cause: string) {
    if (!wrong && immunity > 0) return;
    lastThreat = cause;
    immunity = 1.28;
    flash = 0.84;
    c.fx.burst(xx, yy, "#ff593f", 82);
    c.fx.burst(xx, yy, "#fff6af", 36);
    if (wrong) {
      tell("RADIO  ·  " + voice(), 1.35);
      cargo = -1;
      rewind = 1.05;
      version++;
      call = false;
      mark("wrong", xx, yy);
    } else if (armor) {
      armor--;
      tell("HULL PLATING BROKE");
      c.sfx("flip");
    } else {
      tell(cause.toUpperCase() + "  ·  HULL HIT");
      mark("hurt", xx, yy);
    }
  }
  function pickup(i: number) {
    if (i !== word) {
      damage(true, lanes[i], cargo, "Wrong cargo");
      return;
    }
    const xx = lanes[i],
      yy = cargo;
    power = phase === 2 ? 10.8 : 8.8;
    flash = 0.53;
    timer = 0;
    call = false;
    version++;
    cargo = rewind = -1;
    focus = Math.min(4, focus + 2);
    armor = Math.max(armor, 1);
    immunity = Math.max(immunity, 1);
    for (const shot of bolts) if (shot.enemy) shot.live = false;
    c.sfx("win");
    tell(phase === 1 ? "BREACH GUNS + HULL PLATE" : "SIEGE BEAM + HULL PLATE");
    c.fx.burst(xx, yy, colors[phase], 112);
    c.fx.burst(xx, yy, "#fff6b8", 58);
  }
  function finish(xx: number, yy: number) {
    done = true;
    c.fx.burst(xx, yy, colors[phase], 100);
    c.fx.burst(xx, yy, "#fff0bb", 68);
    mark("strike", xx, yy);
  }
  function breakTarget() {
    flash = 0.82;
    focus = 4;
    c.fx.burst(boss.x, boss.y, "#ffc07e", 106);
    c.fx.burst(boss.x, boss.y, "#fff5bf", 75);
    c.sfx("pop");
    if (phase === 0 || (phase === 1 && objective === 1)) {
      finish(boss.x, boss.y);
      return;
    }
    if (phase === 2 && objective === 2) {
      escape = true;
      rail = doorA = doorB = -100;
      nextRail = time + 2;
      tell("FLY THROUGH THE GREEN GAP", 5);
      for (const shot of bolts) shot.live = false;
      for (const mine of mines) mine.live = false;
      return;
    }
    objective++;
    boss.hp = hpMax = fullTarget();
    if (phase === 1) {
      rescued = wing = true;
      tell("WING RESCUED  ·  TWIN FIRE");
    } else {
      power = 0;
      immunity = Math.max(immunity, 0.45);
      for (const bolt of bolts) if (!bolt.enemy) bolt.live = false;
      rewind = 0.8;
      options = 0;
      tell(
        objective === 1 ? "PORT BANK DESTROYED" : "STARBOARD BANK DESTROYED",
      );
    }
  }
  function hitBoss(shot: Bolt) {
    if (pair() || !shot.charged || !opening()) {
      if (shot.charged) c.fx.burst(shot.x, shot.y, "#806fbe", 5);
      return;
    }
    hits++;
    boss.hp -= 1;
    flash = Math.max(flash, 0.08);
    focus = Math.min(4, focus + 0.27);
    if (boss.hp <= 0) breakTarget();
  }
  function escortX(i: number, ahead = 0) {
    const angle = (time + ahead) * (i ? 1.18 : 1.52) + i * Math.PI;
    return 360 + 188 * Math.sin(angle);
  }
  function bodyX(ahead = 0) {
    if (phase === 2)
      return (
        360 +
        Math.sin((time + ahead) * 0.93) * 117 +
        (objective === 0 ? -42 : objective === 1 ? 42 : 0)
      );
    return (
      360 +
      Math.sin((time + ahead) * (phase ? 1.04 : 0.91)) * (phase ? 178 : 151)
    );
  }
  function defenses(dt: number) {
    boss.x = bodyX();
    boss.y = phase === 1 && !objective ? 362 : 270 + 21 * Math.sin(time * 1.05);
    if (!phase) {
      for (let i = 0; i < 2; i++) {
        escorts[i].x = escortX(i);
        escorts[i].y = 350 + 182 * ((1 - Math.cos(time * 1.62 + i * 1.5)) / 2);
        if (
          escorts[i].hp > 0 &&
          Math.hypot(escorts[i].x - x, escorts[i].y - y) < 53
        )
          damage(false, x, y, "Collision");
      }
    }
    if (phase === 2 && !escape) {
      gap = 360 + Math.sin(time * 0.93) * 117;
      doorA = 497 + 149 * Math.sin(time * 0.85);
      doorB = 551 - 163 * Math.sin(time * 0.85);
      if (
        !safeGap(x, 88) &&
        (Math.abs(y - doorA) < 17 || Math.abs(y - doorB) < 17)
      )
        damage(false, x, y, "Blast door");
    }
    if (phase > 0 && time > nextMine && !escape && (phase === 1 || cargo < 0)) {
      nextMine = time + (phase === 2 ? 3.48 : 2.3);
      mineWave++;
      for (let i = 0; i < mines.length; i++) {
        const mine = mines[i];
        if (mine.live || (Math.floor(i / 2) + mineWave) % 3 === 0) continue;
        mine.x = i % 2 ? 668 : 52;
        mine.y = 438 + Math.floor(i / 2) * 46;
        mine.vx = i % 2 ? -137 : 137;
        mine.live = true;
      }
    }
    for (const mine of mines) {
      if (!mine.live) continue;
      mine.x += mine.vx * dt;
      mine.y += (phase === 2 ? 62 : 106) * dt;
      if (mine.x < 18 || mine.x > 702 || mine.y > 990) {
        mine.live = false;
        continue;
      }
      if (Math.hypot(mine.x - x, mine.y - y) < 40) {
        mine.live = false;
        damage(false, x, y, "Mine");
      }
    }
    if (time >= nextRail && phase > 0 && cargo < 0) {
      nextRail = time + (phase === 2 && objective === 2 ? 2.72 : 4);
      rail = x;
      railTime = 1.39;
      c.sfx("tick");
    }
    if (railTime > 0) {
      railTime -= dt;
      if (railTime < 0.36 && Math.abs(x - rail) < 50)
        damage(false, x, y, "Rail");
    }
    volley -= dt;
    if (volley <= 0 && time > 0 && !escape) {
      volley = phase === 0 ? 1.68 : phase === 1 ? 1.58 : 1.48;
      const source = pair() ? escorts[escorts[0].hp > 0 ? 0 : 1] : boss;
      const vx = cargo >= 0 ? 0 : clamp((x - source.x) * 0.79, -225, 225);
      if (phase && cargo < 0) {
        for (const sign of signs)
          bolt(
            source.x + sign * 34,
            source.y + 36,
            vx + sign * 86,
            phase === 2 ? 415 : 365,
            true,
            false,
          );
      }
      bolt(
        source.x,
        source.y + 39,
        vx,
        cargo >= 0 ? 326 : phase === 2 ? 435 : 389,
        true,
        false,
      );
    }
  }
  function hitsDoor(shot: Bolt, y0: number) {
    if (phase !== 2 || escape || safeGap(shot.x, 106)) return false;
    return (y0 >= doorA && shot.y <= doorA) || (y0 >= doorB && shot.y <= doorB);
  }
  function projectiles(dt: number) {
    for (const shot of bolts) {
      if (!shot.live) continue;
      const y0 = shot.y;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.y < 175 || shot.y > 996 || shot.x < 5 || shot.x > 715) {
        shot.live = false;
        continue;
      }
      if (shot.enemy) {
        if (Math.abs(shot.x - x) < 23 && Math.abs(shot.y - y) < 33) {
          shot.live = false;
          damage(false, x, y, "Enemy shot");
        }
        continue;
      }
      if (hitsDoor(shot, y0)) {
        shot.live = false;
        doorBlocks++;
        continue;
      }
      for (const mine of mines) {
        if (!mine.live || Math.hypot(mine.x - shot.x, mine.y - shot.y) >= 25)
          continue;
        mine.live = shot.live = false;
        focus = Math.min(4, focus + 0.6);
        c.fx.burst(mine.x, mine.y, "#93dfff", 22);
        break;
      }
      if (!shot.live) continue;
      for (const unit of escorts) {
        if (
          unit.hp <= 0 ||
          Math.abs(unit.x - shot.x) > 43 ||
          Math.abs(unit.y - shot.y) > 34
        )
          continue;
        shot.live = false;
        unit.hp--;
        if (!unit.hp) {
          destroyed++;
          focus = Math.min(4, focus + 1.45);
          c.fx.burst(unit.x, unit.y, "#ffd9a4", 68);
          c.sfx("pop");
          if (!pair()) rewind = 0.64;
        }
        break;
      }
      if (
        !shot.live ||
        boss.hp <= 0 ||
        escape ||
        Math.abs(boss.x - shot.x) > (phase === 2 ? 55 : 68) ||
        Math.abs(boss.y - shot.y) > 43
      )
        continue;
      shot.live = false;
      hitBoss(shot);
      if (done) break;
    }
  }
  function moveShip(dt: number) {
    const h = joystick
      ? joyX
      : Number(c.held("right")) - Number(c.held("left"));
    const v = joystick ? joyY : Number(c.held("down")) - Number(c.held("up"));
    if (h || v) steer(x + h * 690 * dt, y + v * 690 * dt);
    const dx = tx - x,
      dy = ty - y;
    const move = Math.min(1, (dt * 910) / (Math.hypot(dx, dy) || 1));
    x += dx * move;
    y += dy * move;
    lean += (clamp(dx * 0.006, -0.27, 0.27) - lean) * Math.min(1, dt * 12);
  }
  function step(dt: number) {
    if (done) return "none";
    time += dt;
    // Pointer actions and collisions share the same fixed-step feedback.
    result = "none";
    immunity = Math.max(0, immunity - dt);
    flash = Math.max(0, flash - dt);
    pulse = Math.max(0, pulse - dt);
    power = Math.max(0, power - dt);
    tipDuration = Math.max(0, tipDuration - dt);
    focus = Math.min(4, focus + 0.13 * dt);
    if (timer > 0) {
      timer -= dt;
      if (timer <= 0) caption = true;
    }
    moveShip(dt);
    defenses(dt);
    if (escape) {
      if (Math.abs(x - 360) < 46 && Math.abs(y - escapeY) < 30) finish(x, y);
      return result;
    }
    if (rewind >= 0 && (rewind -= dt) <= 0) {
      rewind = -1;
      ask(!options);
    }
    if (cargo >= 0) {
      if (timer <= 0) cargo += dt * 159;
      for (let i = 0; i < options; i++) {
        if (Math.hypot(x - lanes[i], y - cargo) < 55) {
          pickup(i);
          break;
        }
      }
      if (cargo > 1007) {
        cargo = -1;
        rewind = 0.55;
        tell("CARGO INBOUND");
      }
    }
    if (cargo < 0 && rewind < 0 && !pair() && !power && options) rewind = 0.72;
    fire -= dt;
    if (fire <= 0 && (cargo < 0 || forced || power > 0)) {
      const charged = power > 0;
      fire = charged ? 0.083 : 0.155;
      bolt(x, y - 36, 0, charged ? -1335 : -1090, false, charged);
      if (wing) bolt(x + 46, y - 13, 0, -1220, false, charged);
      if (charged) {
        for (const sign of signs) {
          bolt(x + sign * 24, y - 30, sign * 62, -1240, false, true);
          if (phase === 2)
            bolt(x + sign * 41, y - 18, sign * 183, -1110, false, true);
        }
      }
      forced = false;
    }
    projectiles(dt);
    return result;
  }
  function guide() {
    if (done) return;
    if (escape) {
      steer(360, escapeY);
      return;
    }
    let target = pair() ? escortX(escorts[0].hp ? 0 : 1, 0.39) : bodyX(0.43);
    let height = 884;
    if (cargo >= 0) {
      target = lanes[word];
      height = clamp(cargo + 52, 674, 914);
    }
    if (railTime > 0 && Math.abs(target - rail) < 72) {
      target = rail <= 360 ? rail + 92 : rail - 92;
    }
    if (phase === 2 && height < 746 && !safeGap(target, 77)) height = 758;
    for (const shot of bolts) {
      if (!shot.enemy || !shot.live || shot.y > y || shot.y < y - 175) continue;
      const ahead = (y - shot.y) / shot.vy;
      const projected = shot.x + shot.vx * ahead;
      if (Math.abs(projected - x) >= 51) continue;
      if (focus >= 3) disrupt();
      else target = x < projected ? projected - 88 : projected + 88;
      break;
    }
    for (const mine of mines) {
      if (!mine.live || Math.abs(mine.y - y) > 104) continue;
      const ahead = Math.max(0, y - mine.y) / (phase === 2 ? 62 : 106);
      const projected = mine.x + mine.vx * Math.min(0.55, ahead);
      if (Math.abs(projected - x) >= 77) continue;
      if (focus >= 3) disrupt();
      else
        height =
          mine.y < y
            ? Math.min(942, mine.y + 117)
            : Math.max(700, mine.y - 100);
      break;
    }
    steer(target, height);
  }
  let joyX = 0,
    joyY = 0,
    joystick = false;
  function applyPad(p: Pt) {
    const dx = p.x - 109,
      dy = p.y - 911;
    const r = Math.max(49, Math.hypot(dx, dy));
    joyX = dx / r;
    joyY = dy / r;
  }
  function down(p: Pt) {
    if (p.x > 561 && p.y >= 904) {
      disrupt();
      return;
    }
    if (p.x >= 622 && p.y < 202 && cargo >= 0) {
      caption = true;
      call = !!voice();
      version++;
      return;
    }
    joystick = Math.hypot(p.x - 109, p.y - 911) <= 62;
    if (joystick) {
      applyPad(p);
      return;
    }
    dragging = true;
    dragX = p.x;
    dragY = p.y;
    steer(p.x, p.y - 52);
  }
  function move(p: Pt) {
    if (joystick) applyPad(p);
    else if (dragging) {
      steer(tx + (p.x - dragX) * 1.13, ty + (p.y - dragY) * 1.13);
      dragX = p.x;
      dragY = p.y;
    }
  }
  function up() {
    dragging = joystick = false;
    joyX = joyY = 0;
  }
  function cancel() {
    up();
    touchFly = touchPulse = -1;
  }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const events = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const;
    function touch(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const id = event.pointerId;
      if (!live() && id !== touchFly && id !== touchPulse) return;
      if (event.type === "pointerdown" || event.type === "pointermove") {
        const rect = surface.getBoundingClientRect();
        holder.x = ((event.clientX - rect.x) * 720) / rect.width;
        holder.y = ((event.clientY - rect.y) * 1000) / rect.height;
        if (event.type === "pointerdown" && live()) {
          const primary = holder.x <= 561 || holder.y < 904;
          if (primary ? touchFly < 0 : touchPulse < 0) {
            if (primary) touchFly = id;
            else touchPulse = id;
            surface.setPointerCapture(id);
            down(holder);
          }
        } else if (id === touchFly && live()) move(holder);
      } else {
        if (id === touchFly) {
          touchFly = -1;
          up();
        }
        if (id === touchPulse) touchPulse = -1;
      }
      event.stopImmediatePropagation();
    }
    for (const event of events) surface.addEventListener(event, touch, true);
    return () => {
      for (const event of events)
        surface.removeEventListener(event, touch, true);
      cancel();
    };
  }
  function hint() {
    if (cargo >= 0 && voice()) {
      caption = true;
      call = true;
      version++;
    } else
      tell(escape ? "Fly up through the green gap" : accuserOrders[phase], 2.7);
  }
  function drawShip(
    g: G,
    kind: number,
    xx: number,
    yy: number,
    size: number,
    angle = 0,
  ) {
    g.save();
    g.translate(xx, yy);
    g.rotate(angle);
    if (ships[kind]) g.drawImage(ships[kind], -size / 2, -size / 2, size, size);
    g.restore();
  }
  function drawHull(g: G, xx: number, yy: number, reduced: boolean) {
    g.save();
    g.translate(xx, yy);
    const flex = reduced ? 0 : Math.sin(time * 3.4) * 7;
    const span = phase === 2 ? 243 : phase === 1 ? 191 : 155;
    for (const side of signs) {
      const broken = phase === 2 && (side < 0 ? objective > 0 : objective > 1);
      g.save();
      g.scale(side, 1);
      g.fillStyle = broken ? "#331f4b" : "#38214b";
      g.strokeStyle = broken ? "#f0807169" : colors[phase];
      g.lineWidth = broken ? 2 : 4;
      g.beginPath();
      g.moveTo(43, -35);
      g.lineTo(span - 72, -58 - flex);
      g.lineTo(span, -94 + flex);
      g.lineTo(span - 14, 24);
      g.lineTo(span - 52, 61);
      g.lineTo(span - 79, broken ? 41 : 78 + flex);
      g.lineTo(54, 32);
      g.closePath();
      g.fill();
      g.stroke();
      line(
        g,
        57,
        -23,
        span - 30,
        -70 + flex,
        broken ? "#bc5e59" : "#f5dcc9",
        5,
      );
      line(g, 68, 24, span - 32, 16, "#111834", 11);
      for (let i = 0; i < 4; i++) {
        const vent = span - 36 - i * 13;
        const lift = Math.sin(time * 9 + i) * (broken ? 6 : 10);
        line(
          g,
          vent,
          24,
          vent - 5,
          (broken ? 49 : 68) + lift,
          broken ? "#e5734f88" : colors[phase],
          broken ? 4 : 7,
        );
      }
      if (broken) {
        oval(g, span - 48, 20, 13 + flex, 17, "#e9784258");
        oval(g, span - 60, 25 + flex, 7, 7, "#ffe394");
      }
      g.restore();
    }
    drawShip(
      g,
      4,
      0,
      0,
      phase === 2 ? 240 : 216,
      reduced ? 0 : Math.sin(time * 1.7) * 0.07,
    );
    g.restore();
  }
  function drawDoor(g: G, h: number, tint: string) {
    if (h < 0) return;
    const a = gap - 105,
      b = gap + 105;
    slab(g, 0, h - 13, a, 26, "#291c46", 4);
    slab(g, b, h - 13, 720 - b, 26, "#291c46", 4);
    line(g, 0, h, a, h, tint, 8);
    line(g, b, h, 720, h, tint, 8);
    ring(g, a, h, 12, "#f6d8fd", 3);
    ring(g, b, h, 12, "#f6d8fd", 3);
  }
  function paint(g: G, intro: boolean, over: boolean, reduced: boolean) {
    if (!stars[phase] && typeof document !== "undefined")
      stars[phase] = galaxy([339, 177, 267][phase]);
    if (!ships.length && typeof document !== "undefined")
      for (let i = 0; i <= 4; i++) ships.push(sprite(i));
    g.fillStyle = "#0b0a28";
    g.fillRect(0, 0, 720, 1000);
    if (stars[phase]) g.drawImage(stars[phase], 0, 0, 720, 1000);
    for (let i = 0; i < 22; i++) {
      const xx = (i * 179 + 47) % 720;
      const yy = (i * 157 + Math.max(0, time) * (42 + (i % 4) * 15)) % 1000;
      line(
        g,
        xx,
        yy,
        xx,
        yy - (i % 5 ? 9 : 29),
        i % 4 ? "#9bd6ff60" : "#fff6e6b0",
        2,
      );
    }
    if (phase === 2 && !escape) {
      drawDoor(g, doorA, "#fa8fb4");
      drawDoor(g, doorB, "#a791ff");
      line(g, gap, 405, gap, 823, "#edfaff3c", 3);
    }
    if (railTime > 0) {
      g.fillStyle = railTime > 0.36 ? "#ff507e58" : "#ff5f8899";
      g.fillRect(rail - 43, 364, 86, 602);
      line(
        g,
        rail,
        364,
        rail,
        966,
        railTime > 0.36 ? "#ffaf9f" : "#fff8bc",
        railTime > 0.36 ? 3 : 14,
      );
      label(g, "MOVE", rail, 826, 19, "#fff4cf");
    }
    for (const unit of escorts) {
      if (unit.hp > 0)
        drawShip(
          g,
          unit.kind,
          unit.x,
          unit.y,
          132,
          Math.sin(time * 2 + unit.kind) * 0.25,
        );
    }
    if (!escape) {
      drawHull(g, phase === 2 ? gap : boss.x, boss.y - 27, reduced);
      const tint = power > 0 && opening() ? colors[phase] : "#8ba7ed";
      if (phase === 1 && objective === 0) {
        slab(g, boss.x - 52, boss.y - 36, 104, 72, "#141b4bcc", 8);
        for (let i = -2; i <= 2; i++)
          line(
            g,
            boss.x + 18 * i,
            boss.y - 33,
            boss.x + 18 * i,
            boss.y + 32,
            tint,
            4,
          );
        drawShip(g, 0, boss.x, boss.y, 56, 0.1);
      }
      ring(
        g,
        boss.x,
        boss.y,
        30 + (reduced ? 0 : Math.sin(time * 4) * 5),
        tint,
        power ? 6 : 3,
      );
      label(
        g,
        phase === 1 && !objective
          ? "CAGE"
          : phase === 2 && objective < 2
            ? objective
              ? "STARBOARD"
              : "PORT"
            : "CORE",
        boss.x,
        boss.y + 55,
        17,
        tint,
      );
      slab(g, 224, 192, 272, 8, "#4a2b50", 4);
      slab(
        g,
        224,
        192,
        Math.max(0, (272 * boss.hp) / hpMax),
        8,
        colors[phase],
        4,
      );
    } else {
      oval(g, 360, escapeY, 64, 44, "#54d8bf42");
      ring(g, 360, escapeY, 51 + Math.sin(time * 7) * 5, "#a8ffe4", 7);
      label(g, "EXIT", 360, escapeY - 81, 24, "#b5faff");
    }
    for (const shot of bolts) {
      if (!shot.live) continue;
      line(
        g,
        shot.x,
        shot.y,
        shot.x - shot.vx * 0.009,
        shot.y - shot.vy * 0.016,
        shot.enemy ? "#ff8c68" : shot.charged ? "#ffe5a4" : "#89eeff",
        shot.enemy ? 9 : shot.charged ? 7 : 4,
      );
    }
    if (
      phase > 0 &&
      !escape &&
      (phase === 1 || cargo < 0) &&
      nextMine - time < 0.8
    ) {
      for (let i = 0; i < mines.length; i++) {
        if (mines[i].live || (Math.floor(i / 2) + mineWave + 1) % 3 === 0)
          continue;
        const side = i % 2;
        const xx = side ? 700 : 20,
          yy = 438 + Math.floor(i / 2) * 46;
        line(g, xx, yy, side ? 652 : 68, yy, "#ffca7495", 6);
        label(g, "!", xx, yy - 17, 17, "#ffd092");
      }
    }
    for (const mine of mines) {
      if (!mine.live) continue;
      ring(g, mine.x, mine.y, 22, "#ff9b5d", 4);
      oval(g, mine.x, mine.y, 15, 15, "#2a1937");
      oval(g, mine.x, mine.y, 7, 7, "#ff7455");
      line(g, mine.x - 15, mine.y - 10, mine.x + 15, mine.y + 10, "#ffe298", 3);
    }
    if (cargo >= 0) {
      for (let i = 0; i < options; i++) {
        const xx = lanes[i];
        oval(g, xx, cargo + 19, 34, 42, "#ff9d4440");
        ring(g, xx, cargo, 42, "#fff0a8", 3);
        card(g, words[i], "w2p", xx, cargo, 53, 0);
      }
    }
    if (wing) drawShip(g, 0, x + 46, y + 14, 94, lean);
    if (immunity > 0) ring(g, x, y, 57, "#83faff9d", 3);
    drawShip(g, 0, x, y - 3, 141, lean);
    if (power > 0) {
      ring(
        g,
        x,
        y - 9,
        53 + (reduced ? 0 : Math.sin(time * 15) * 6),
        "#ffefaa",
        4,
      );
      line(g, x - 35, y + 19, x - 42, Math.min(991, y + 63), "#ffe589a8", 7);
      line(g, x + 35, y + 19, x + 42, Math.min(991, y + 63), "#ffe589a8", 7);
    }
    if (pulse > 0)
      ring(g, x, y, 48 + (0.58 - pulse) * 322, "#b4fff6", 8 * pulse);
    if (flash > 0 && !reduced) {
      g.fillStyle = "#fff1b5";
      g.globalAlpha = flash * 0.18;
      g.fillRect(0, 206, 720, 720);
      g.globalAlpha = 1;
    }
    const instruction =
      tipDuration > 0
        ? tip
        : escape
          ? "Fly up through the green gap"
          : cargo >= 0
            ? caption
              ? captionLine
              : "Catch the cargo named on the radio"
            : power > 0
              ? phase === 2
                ? "Fire through the moving gaps"
                : "Line up below the exposed target"
              : accuserOrders[phase];
    label(g, chapters[phase], 360, 128, 31, colors[phase]);
    label(g, instruction, 360, 166, 23);
    if (cargo >= 0) {
      slab(g, 624, 141, 83, 45, "#302756c0", 12);
      label(g, "REPLAY", 666, 163, 15, "#f3f1ff");
    }
    if (!escape && power > 0) {
      slab(g, 246, 942, 228, 13, "#6a4775", 6);
      slab(g, 246, 942, Math.min(228, power * 21.1), 13, colors[phase], 6);
      label(g, "SIEGE CHARGE", 360, 970, 19, colors[phase]);
    }
    ring(g, 109, 911, 51, "#a8dcff8a", 4);
    oval(g, 109 + joyX * 34, 911 + joyY * 34, 24, 24, "#b8d5ff57");
    glass(g, 574, 911, 127, 65, focus >= 3 ? "#ffd88f" : "#3b3a63", 19);
    label(
      g,
      focus >= 3 ? "PULSE" : "FIRE",
      638,
      945,
      22,
      focus >= 3 ? "#1d1734" : "#e3deff",
    );
    if (intro || over) {
      slab(g, 37, 455, 646, 137, "#141636df", 12);
      label(
        g,
        over ? "THE FLEET IS BROKEN" : chapters[phase],
        360,
        500,
        38,
        colors[phase],
      );
      label(
        g,
        over ? "The passage is clear" : accuserOrders[phase],
        360,
        555,
        23,
      );
    }
  }
  return {
    reset,
    carry,
    step,
    paint,
    down,
    up,
    move,
    hint,
    guide,
    listen,
    cancel,
    act: disrupt,
    mark: () => impact,
    remember: bank.remember,
    takeCall: () => {
      const pending = call;
      call = false;
      return pending;
    },
    word: voice,
    version: () => version,
    acknowledge,
    gap: () => (escape ? "Fly through the open gap" : chapters[phase]),
    debug: () => ({
      phase,
      time,
      objective,
      x,
      y,
      tx,
      ty,
      cargo,
      word,
      words: words.slice(0, options).map((w) => w.es),
      focus,
      power,
      hp: boss.hp,
      bossX: boss.x,
      bossY: boss.y,
      armor,
      wing,
      rescued,
      shots,
      lastThreat,
      hits,
      destroyed,
      pulses,
      doorBlocks,
      mineWave,
      escorts: escorts.map((u) => ({ ...u })),
      gap,
      doorA,
      doorB,
      rail,
      railTime,
      hostile: bolts
        .filter((bolt) => bolt.live && bolt.enemy)
        .map((bolt) => ({ x: bolt.x, y: bolt.y, vx: bolt.vx, vy: bolt.vy })),
      mines: mines
        .filter((mine) => mine.live)
        .map((mine) => ({ x: mine.x, y: mine.y, vx: mine.vx })),
      escape,
      done,
      version,
      timer,
      touchFly,
      touchPulse,
    }),
  };
}
