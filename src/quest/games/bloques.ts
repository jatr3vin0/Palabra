import type { ForgeKit } from "./babelForge";
import type { GameCtx, Scene } from "../engine";
import { T } from "../spoken";
import {
  Well,
  depth,
  shapes,
  names,
  techniques,
  numbers,
  terrain,
  type Shape,
  type Rule,
} from "./well";
import { stageIndex, onSurge } from "./review";
import { recharge } from "./surge";
import { onInterrupt } from "./interrupt";
import { slab, oval, line, ring, type G } from "./field";
import { blockRooms, paintBlockRoom } from "./blockRooms";
import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { earnedPower } from "./coach";
const palette = [
  "#21cbea",
  "#ffbf32",
  "#af74fc",
  "#13d39c",
  "#ff4d7b",
  "#ff8542",
  "#577ef9",
  "#f753ce",
  "#557292",
  "#f03449",
];
const modes: Rule[] = ["dig", "race", "duel", "endless"];
const modeLabels = ["Excava", "40 filas", "Duelo", "Maratón"];
const digLabels = ["← Izquierda", "↓ Abajo", "Derecha →"];
const digSigns = digLabels.map((label) => "Tesoro · " + label);
const digCalls = [T.blLeft, T.blTreasure, T.blRight];
const sealReady = "Entrega la palabra para abrir el sello";
const finalInstructions = blockRooms[9].work.map((work, i) => (i + 1) + "/3 · " + work.instruction);
const finalReady = blockRooms[9].work.map((_, i) => (i + 1) + "/3 · " + sealReady);
const X = 184,
  Y = 212,
  W = 44,
  H = 34,
  B = Y + depth * H;
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 20,
  col = "#f2faff",
  width = 156,
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, width);
}
function tile(g: G, x: number, y: number, k: number, w = W, h = H) {
  const c = palette[k];
  slab(g, x + 1, y + 1, w - 2, h - 2, "#06112c", 4);
  slab(g, x + 2, y + 2, w - 4, h - 5, c, 4);
  g.fillStyle = "#06143966";
  g.fillRect(x + 3, y + h * 0.61, w - 6, h * 0.28);
  g.fillStyle = "#ffffff82";
  g.fillRect(x + 4, y + 3, w - 8, Math.max(2, h * 0.1));
  if (w > 24) {
    g.fillStyle = "#ffffff36";
    g.fillRect(x + 4, y + 6, 4, h - 13);
  }
}
export function tower(c: GameCtx): Scene {
  c.manualEnd = true;
  const a = new Well(stageIndex(c)), room = blockRooms[a.level],
    sky = setPiece("bloques");
  let rd = c.round(2),
    live = true,
    retry = false,
    wait = 0,
    radio = 0,
    flash = 0,
    bank = false;
  let rivalFall = 0,
    rivalFlash = 0;
  let clue = -1,
    clueTime = 0,
    clueVersion = 0,
    clueAnnounced = false;
  let skillTime = 0,
    skillX = 0,
    skillY = 0,
    skillColor = "#84eeff";
  let start = -1,
    drag = false,
    dragGoal = -1,
    blockedColumn = -1,
    blockedTime = 0,
    ended = false,
    free = 0,
    guide = -1,
    auto = 0;
  a.seed("tower", rd.target);
  a.spawn(a.take(rd.options));
  const reset = () => {
    start = -1;
    drag = false;
    dragGoal = -1;
  };
  const detach = onInterrupt(reset);
  if (typeof window !== "undefined") window.addEventListener("pointercancel", reset, true);
  const finesse = a.level % 2 === 1;
  const hits = () => (finesse ? a.softHits : a.hardHits);
  let medal = false;
  let banner = "",
    bannerTime = 0,
    idle = false,
    charge = 0,
    touched = false;
  let seals = 0, armed = false, lightUntil = 0;
  const assignment = () => a.rule === "tower" ? room.work[seals] : undefined;
  const finalTower = () => a.rule === "tower" && room.work.length === 3;
  const side = () => rd.options.indexOf(rd.target);
  const fitSide = () => !live || Math.floor(a.x / 4) === side();
  const ready = () => !ended && !c.over && wait <= 0;
  function excavated() {
    return !a.board.some((row) => row.some((b) => b?.wall));
  }
  function direction() {
    const column = a.treasureColumn();
    return column < 0 ? -1 : Math.sign(column - a.x) + 1;
  }
  function sayDirection(value: number) {
    const version = ++clueVersion;
    clueAnnounced = true;
    radio = 1.5;
    const valid = () =>
      version === clueVersion && !ended && !c.over && direction() === value;
    (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
      digCalls[value],
      () => {},
      valid,
    );
  }
  function objective() {
    switch (a.rule) {
      case "race":
        return a.rows >= 40;
      case "dig":
        return excavated();
      case "duel":
        return a.defeated;
      case "endless":
        return bank && a.rows >= 5;
      default:
        return (
          a.drops >= c.goal * 2 &&
          a.rows >= 1 + Math.floor(a.level / 3) &&
          (!finalTower() || seals === 3) &&
          (!a.versus || a.defeated)
        );
    }
  }
  function finish(win: boolean) {
    if (!ended && !c.over) {
      ended = true;
      c.finish(win);
    }
  }
  function check() {
    if (c.progress >= c.goal && objective()) finish(true);
  }
  function recover() {
    if (!a.overflow) return;
    if (a.shield) a.shield = false;
    else c.hurt(360, 260);
    a.overflow = false;
    a.dig(5);
    while (!a.fits() && a.board.some((r) => r.some(Boolean))) a.dig(1);
    c.fx.burst(360, 290, "#ff4c44", 42);
  }
  function startPiece() {
    if (c.progress < c.goal && !live) {
      if (idle) {
        c.say(rd.target.es);
        idle = false;
      } else rd = c.round(2);
      live = true;
      if (!retry && c.progress % 4 === 2 && a.rule === "tower")
        a.offer(rd.target, side() ? 5 : 2);
    } else live = false;
    if (retry && !idle) a.slow = Math.max(a.slow, 1.8);
    retry = false;
    touched = false;
    guide = -1;
    a.spawn(a.take(rd.options));
    if (a.paint > 0) a.active.word = rd.target;
    recover();
  }
  function earnSeal(x: number, y: number) {
    const work = assignment();
    if (!work) return;
    armed = false;
    const phase = ++seals;
    if (finalTower()) {
      if (phase === 1) a.push(a.wall([1, 2, 5, 6]));
      if (phase === 2) a.slow = Math.max(a.slow, 9);
      if (phase === 3) {
        a.dig(1);
        a.shield = true;
        a.gold += 6;
      }
    } else {
      switch (work.feat) {
        case "chute": a.gold += 3; break;
        case "row": a.dig(1, true); break;
        case "current":
          for (const row of a.board) for (const brick of row) if (brick?.river) brick.river = false;
          a.slow = Math.max(a.slow, 5);
          break;
        case "treasure": a.gold += 5; break;
        case "impact":
          for (const row of a.board) for (const brick of row) if (brick?.ice) brick.ice = brick.armor = false;
          break;
        case "counter": a.attack(2); break;
        case "soft":
          lightUntil = a.now + 14;
          for (const piece of a.queue) a.reveals.add(piece);
          break;
        case "turn": a.shield = true; break;
        case "reserve": a.reverse = 0; a.slow = Math.max(a.slow, 5); break;
      }
    }
    banner = work.reward;
    earnedPower(c, work.reward, 754);
    bannerTime = 2.45;
    skillTime = 0.7;
    skillX = x;
    skillY = y;
    skillColor = room.light;
    c.fx.burst(x, y, room.light, 70);
    c.fx.burst(360, B - 36, "#ffce69", 34);
    c.fx.confetti(720);
    c.sfx("win");
  }
  function land(hard: boolean) {
    if (!ready()) return;
    reset();
    const distance = hard ? a.bottom() - a.y : 0;
    a.y += distance;
    // The final winch lowers the piece immediately. The impact lever
    // still transfers the weight of the full drop into the landing.
    const impact = hard && finalTower() && a.level === 9
      ? Math.max(distance, a.y - 1)
      : distance;
    const work = assignment();
    let onRiver = false;
    if (work?.feat === "current")
      for (const [dx, dy] of shapes[a.active.kind][a.angle])
        if (a.board[a.y + dy + 1]?.[a.x + dx]?.river) onRiver = true;
    const x = X + (a.x + 0.5) * W,
      y = Y + (a.y + 0.5) * H;
    if (live && !hard && !touched) {
      idle = true;
      live = false;
      retry = true;
    }
    const ok = live && fitSide();
    if (live) {
      c.answer(ok, x, y, rd.target);
      if (!ok) charge = 0;
      if (!ok) {
        live = false;
        retry = true;
      }
    }
    const strikes = a.sent,
      returns = a.counter;
    const prev = a.gold,
      buried = a.treasureColumn() >= 0,
      beforeMaster = a.master;
    let { spin, cleared } = a.lock(impact, ok ? rd.target : undefined);
    if (ok && ++charge === 3) {
      charge = 0;
      cleared += a.compact();
      if (a.versus && !a.defeated) {
        a.attack(1);
        a.calls.unshift(T.blStrike);
        c.fx.burst(630, 627, "#ff7241", 28);
      }
      c.fx.popup(360, 420, "¡Compacta!", "#61faff");
      c.fx.burst(360, 530, "#62fff3", 48);
      earnedPower(c, "Stack compacted", 754);
    }
    // Preserve the fifth-drop sweep. Use the charge on the next free placement too.
    if (
      a.rule !== "dig" &&
      a.drops % 5 === 0 &&
      !retry &&
      !cleared &&
      c.progress > 0
    ) {
      a.dig(1);
      c.fx.popup(360, 550, "−1 fila", "#73fff1");
    }
    if (!medal && hits() >= 5) {
      medal = true;
      a.shield = true;
      a.gold += 5;
      a.calls.unshift(T.blShield);
      c.fx.burst(360, 515, "#ffdb54", 56);
    }
    const found = buried && a.treasureColumn() < 0;
    if (spin || found) {
      skillTime = 0.7;
      skillX = found ? 360 : x;
      skillY = found ? B - 28 : y;
      skillColor = found ? "#ffdc72" : palette[a.active.kind];
      if (spin) recharge(c);
    }
    banner = found
      ? "Tesoro +8"
      : cleared >= 4
        ? a.fire
          ? T.blFire
          : T.blQuad
        : a.combo === 10
          ? T.blRescue
          : spin
            ? a.master && !beforeMaster
              ? T.blMaster
              : a.active.kind === 0 && a.turns < 4
                ? "Giro de la barra"
                : techniques[a.active.kind]
            : cleared
              ? numbers[Math.min(9, cleared - 1)] + " ×" + Math.max(1, a.combo)
              : "";
    bannerTime = banner ? 1.25 : 0;
    if (work && !retry) {
      const inner = a.x >= 2 && a.x <= 5;
      switch (work.feat) {
        case "chute": armed ||= inner; break;
        case "row": armed ||= cleared > 0; break;
        case "current": armed ||= onRiver; break;
        case "treasure": armed ||= found; break;
        case "impact": armed ||= impact >= 6; break;
        case "counter": armed ||= a.counter > returns || (a.incoming > 0 && cleared > 0); break;
        case "soft": armed ||= a.soft >= 2; break;
        case "turn": armed ||= a.turns > 0; break;
        case "reserve": armed ||= a.used; break;
      }
      if (armed && (ok || c.progress >= c.goal)) earnSeal(x, y);
    }
    if (retry && !idle) {
      banner = "Otra vez";
      bannerTime = 1.4;
      skillTime = 0.7;
      skillX = x;
      skillY = y;
      skillColor = "#ff6645";
      c.fx.burst(x, y, "#ff593a", 44);
    }
    if (cleared && a.combo > 1)
      c.sfx(a.combo > 4 ? "win" : a.combo > 2 ? "good" : "jump");
    if (cleared || spin || distance >= 6 || found) {
      c.fx.burst(
        found ? 360 : x,
        found ? B - 28 : y,
        found || cleared ? "#ffdb71" : "#84eeff",
        found ? 58 : spin || cleared ? 42 : 16,
      );
      c.sfx(cleared >= 4 ? "win" : cleared ? "pop" : "tick");
    }
    if (a.gold > prev) {
      c.extraCoins += a.gold - prev;
      c.fx.popup(360, 445, "+" + (a.gold - prev), "#ffe56d");
    }
    if (found || (a.master && !beforeMaster) || cleared >= 4 || a.combo === 10)
      c.fx.confetti(720);
    const incoming = a.incoming;
    a.rival(rd.target);
    if (a.versus) {
      rivalFall = 0;
      if (strikes < a.sent) {
        rivalFlash = -0.55;
        c.fx.burst(
          628,
          638,
          a.defeated ? "#ffbe5f" : "#64e9ff",
          a.defeated ? 55 : 22,
        );
        c.fx.popup(
          613,
          624,
          returns < a.counter ? "↩ ×2" : "−" + (a.sent - strikes),
          "#ffe574",
        );
        if (a.defeated) c.sfx("win");
      }
      if (incoming < a.incoming) {
        rivalFlash = 1.2;
        // Leave the correction audible before the lock call and let that
        // call finish before another delivery starts.
        radio = retry && !idle ? 0.95 : 0.18;
        c.fx.burst(628, 653, "#fd6047", 25);
        c.sfx("tick");
      }
    }
    flash = a.flashes.length ? 0.53 : 0;
    wait = retry ? 1.45 : live ? 1.05 : cleared ? 0.8 : 0.52;
    if (incoming < a.incoming) wait = Math.max(wait, radio + 1.25);
    if (!live && !retry) free++;
    if (a.overflow) recover();
    check();
  }
  function move(dx: number) {
    if (ready()) touched = true;
    if (ready() && a.shift(a.reverse > 0 ? -dx : dx)) c.sfx("tick");
  }
  function rotate() {
    if (ready()) touched = true;
    if (ready() && a.rotate()) {
      if (a.active.kind === 1)
        c.fx.burst(X + (a.x + 1) * W, Y + (a.y + 1) * H, "#ffdf77", 18);
      c.sfx("flip");
    }
  }
  function soft() {
    if (!ready()) return;
    touched = true;
    if (a.fits(a.x, a.y + 1)) {
      a.y++;
      a.soft++;
      a.lastTurn = false;
    } else land(false);
  }
  function select(i: number) {
    if (a.drops || a.rule !== "tower" || i < 0 || i >= 4) return;
    // Re-seat the opening piece when a new terrain replaces the one under it.
    // It may have already touched down before the mode button was tapped.
    a.seed(modes[i], rd.target);
    a.reverse = 0;
    a.spawn(a.active);
    clueAnnounced = false;
    clueVersion++;
    reset();
    touched = false;
    a.calls.push([T.blDig, T.blRace, T.blStrike, T.blEndless][i]);
    c.sfx("flip");
  }
  onSurge(c, () => {
    const gold = a.gold;
    const buried = a.treasureColumn() >= 0;
    a.dig(1);
    c.extraCoins += a.gold - gold;
    flash = 0.53;
    c.fx.burst(360, B - 16, "#ffbf42", 36);
    if (buried && a.treasureColumn() < 0) {
      if (assignment()?.feat === "treasure") armed = true;
      banner = "Tesoro +8";
      bannerTime = 1.25;
      c.fx.confetti(720);
    }
    check();
  });
  function status() {
    switch (a.rule) {
      case "race":
        return a.rows + "/40 · " + Math.ceil(a.clock) + " s";
      case "dig":
        return excavated() ? "Entrega" : "Excava";
      case "endless":
        return "∞ · " + a.rows;
      case "duel":
        return a.sent + "/10";
      default:
        return (
          a.rows +
          "/" +
          (1 + Math.floor(a.level / 3)) +
          " filas · " +
          a.drops +
          "/" +
          c.goal * 2
        );
    }
  }
  function step(dt: number) {
    if (c.over || ended) return;
    bannerTime -= dt;
    blockedTime = Math.max(0, blockedTime - dt);
    skillTime = Math.max(0, skillTime - dt);
    rivalFlash = Math.sign(rivalFlash) * Math.max(0, Math.abs(rivalFlash) - dt);
    rivalFall = Math.min(1, rivalFall + dt * 0.74);
    radio -= dt;
    const current = direction();
    if (current !== clue) {
      clue = current;
      clueTime = 0.55;
      clueAnnounced = false;
      clueVersion++;
    }
    if (
      clue >= 0 &&
      ready() &&
      !clueAnnounced &&
      (clueTime -= dt) <= 0 &&
      radio <= 0 &&
      !a.calls.length
    )
      sayDirection(clue);
    if (radio <= 0 && a.calls.length && !(a.rule === "race" && a.clock <= 10)) {
      c.say(a.calls.shift()!);
      radio = rivalFlash > 0 ? 1.4 : 0.86;
    }
    if (flash > 0 && (flash -= dt) <= 0) a.flashes.length = 0;
    auto += dt;
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) startPiece();
      return;
    }
    const before = Math.ceil(a.clock);
    const locked = a.tick(dt, rd.options);
    if (
      a.rule === "race" &&
      before <= 11 &&
      before > 1 &&
      Math.ceil(a.clock) < before
    ) {
      c.say(numbers[before - 2]);
      a.calls.length = 0;
    }
    if (locked) land(false);
    if (a.rule === "race" && a.clock <= 0) finish(false);
  }
  function preview(
    g: G,
    p: Shape | null,
    x: number,
    y: number,
    hidden = false,
  ) {
    if (!p) return;
    for (const [dx, dy] of shapes[p.kind][0]) {
      const px = x + dx * 14 - (p.kind <= 1 ? 7 : 0),
        py = y + dy * 14 - (p.kind === 1 ? 7 : 0);
      if (hidden) slab(g, px - 6, py - 6, 12, 12, "#05081a", 3);
      else tile(g, px - 7, py - 7, p.kind, 15, 15);
    }
    label(
      g,
      hidden ? names[p.kind] : p.word.es,
      x,
      y + 32,
      18,
      hidden ? "#a4c3ed" : "#fff",
      144,
    );
  }

  function draw(g: G) {
    sky(g, c.t);
    horizon(g, c);
    const sideX = a.x < 4 ? 272 : 448;
    const excavation = direction();
    slab(g, 8, 175, 704, 37, "#0a1834eb", 12);
    label(g, terrain[a.level], 91, 194, 21, "#8deaff");
    label(g, status(), 362, 194, 20, "#fff", 330);
    label(g, a.score + " pts", 630, 194, 20, "#ffd773");
    slab(
      g,
      X - 5,
      Y - 4,
      W * 8 + 10,
      H * depth + 9,
      a.fire ? "#ff6832" : "#3b75a3",
      8,
    );
    slab(g, X, Y, W * 8, H * depth, "#08132a", 3);
    if (a.rule === "tower") {
      g.save();
      g.beginPath();
      g.rect(X, Y, W * 8, H * depth);
      g.clip();
      g.globalAlpha = 0.48;
      paintBlockRoom(g, room, a.level, c.t);
      g.restore();
    }
    if (live && ready()) {
      g.fillStyle = "#44dfff1c";
      g.fillRect(sideX - 88, Y, 176, B - Y);
      g.fillStyle = "#ffda4a24";
      g.fillRect(X + a.x * W, Y, W, B - Y);
    }
    const blocked = drag && a.x !== dragGoal ? dragGoal : blockedTime > 0 ? blockedColumn : -1;
    if (blocked >= 0) {
      const x = X + blocked * W;
      slab(g, x, Y, W, H * depth, "#ff784c30", 3);
      label(g, "×", x + W / 2, B - 25, 32, "#ffb09a");
    }
    if (assignment()?.feat === "chute") {
      for (let j = 2; j <= 5; j++) {
        const x = X + (j + 0.5) * W;
        line(g, x - 6, B - 10, x, B - 4, room.light, 2);
        line(g, x + 6, B - 10, x, B - 4, room.light, 2);
      }
    }
    for (let j = 0; j < 8; j++)
      line(
        g,
        X + j * W,
        Y,
        X + j * W,
        B,
        j === 4 ? "#8aa8d4" : "#23304d",
        j === 4 ? 2 : 1,
      );
    for (let i = 0; i < depth; i++) {
      const y = Y + i * H;
      line(g, X, y, X + 8 * W, y, "#23304d", 1);
      for (let j = 0; j < 8; j++) {
        const x = X + j * W,
          b = a.board[i][j];
        if (b) {
          const fade =
            (a.level >= 6 || a.rows >= 10) && !b.wall && a.now - b.age > 5 && a.now >= lightUntil;
          if (fade) g.globalAlpha = 0.23;
          tile(g, x, y, b.ice ? 0 : b.kind);
          g.globalAlpha = 1;
          if (b.lock) {
            if (a.versus && rivalFlash > 0 && i === depth - 1) {
              const u = Math.min(1, (1.2 - rivalFlash) * 3);
              const sx = 626 + (x + 22 - 626) * u;
              const sy = 644 + (y + 17 - 644) * u - Math.sin(Math.PI * u) * 136;
              line(g, sx, sy, x + 22, y + 17, "#ff884899", 4);
              oval(g, sx, sy, 25, 25, "#ff6149");
              ring(g, sx, sy, 26 + 4 * Math.sin(c.t * 14), "#fff6b9");
              c.item(g, b.lock, b.lock.emoji ? "w2p" : "w2e", sx, sy, 39);
            } else
              c.item(
                g,
                b.lock,
                b.lock.emoji ? "w2p" : "w2e",
                x + 22,
                y + 17,
                30,
              );
          } else if (b.word)
            label(g, b.word.es, x + 22, y + 18, 13, "#ffffff", 36);
          else if (b.armor || b.treasure || b.river)
            label(
              g,
              b.ice ? "❄" : b.treasure ? "★" : b.river ? "→" : "◆",
              x + 22,
              y + 17,
              21,
              "#fff0a7",
            );
          if (b.treasure)
            ring(g, x + 22, y + 17, 16 + 2 * Math.sin(c.t * 8), "#ffd974", 2);
        }
        if (a.coins[i][j]) {
          const cy = y + 16 - Math.max(0, a.slow - 4) * 280;
          oval(g, x + 22, cy, 10, 12, "#ffcf38");
          label(g, "$", x + 22, cy, 14, "#905321");
        }
      }
      if (a.socket?.row === a.board[i]) {
        const w = a.socket.word;
        c.item(
          g,
          w,
          w.emoji ? "w2p" : "w2e",
          X + (a.socket.x + 0.5) * W,
          y + 17,
          31,
          { alpha: 0.6 },
        );
      }
    }
    if (flash > 0) {
      g.globalAlpha = Math.min(1, flash * 2);
      for (let i = 0; i < a.flashes.length; i++)
        slab(g, X, Y + a.flashes[i] * H, W * 8, H, "#fff1af", 6);
      g.globalAlpha = 1;
    }
    if (skillTime > 0) {
      const spread = 1 - skillTime / 0.7;
      g.globalAlpha = (1 - spread) * 0.8;
      ring(g, skillX, skillY, 18 + spread * 85, skillColor, 5);
      ring(g, skillX, skillY, 9 + spread * 55, "#fff1c5", 3);
      g.globalAlpha = 1;
    }
    if (bannerTime > 0) {
      const y = 439 - 45 * (1.25 - Math.min(1.25, bannerTime));
      g.globalAlpha = Math.min(1, bannerTime * 3);
      const penalty = retry && !idle;
      slab(g, 203, y - 34, 314, 68, penalty ? "#ff7451" : "#ffbe38", 18);
      slab(g, 206, y - 31, 308, 62, penalty ? "#552130" : "#45260f", 16);
      label(g, banner, 360, y, 33, "#ffdf70", 295);
      g.globalAlpha = 1;
    }
    if (ready()) {
      const bottom = a.bottom(),
        p = shapes[a.active.kind][a.angle];
      for (let i = 0; i < p.length; i++) {
        const px = X + (a.x + p[i][0]) * W,
          py = Y + (a.y + p[i][1]) * H;
        g.strokeStyle = i ? "#a4caff" : "#ffe460";
        g.lineWidth = 3;
        g.strokeRect(px + 3, Y + (bottom + p[i][1]) * H + 3, W - 6, H - 6);
        if (a.fire)
          for (let j = 1; j < 6; j++)
            oval(
              g,
              px + 22,
              py - j * 7,
              12 - j,
              10,
              j % 2 ? "#ff9d24" : "#ff4328",
            );
        tile(g, px, py, a.active.kind);
        if (!i) {
          oval(g, px + 22, py + 17, 12, 12, live ? "#ffcf38" : "#84edff");
          ring(g, px + 22, py + 17, 14, "#fff");
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const y = 222 + 110 * i;
      slab(g, 9, y, 163, 102, a.fire ? "#942e29" : "#10294c", 12);
      label(
        g,
        a.fire || a.noHold > 0
          ? "×"
          : a.swap === i
            ? Math.ceil(a.delay * 10) / 10 + " s"
            : i
              ? "Mochila"
              : "Reserva",
        90,
        y + 18,
        20,
        a.used ? "#8795ad" : "#88f5fa",
      );
      preview(g, a.pockets[i], 90, y + 53);
    }
    for (let i = 0; i < 5; i++) {
      const y = 220 + 75 * i;
      slab(g, 548, y, 163, 72, "#112747", 10);
      preview(g, a.queue[i], 630, y + 22, !a.reveals.has(a.queue[i]));
    }
    slab(g, 10, 448, 162, 228, "#101d39ed", 14);
    label(g, techniques[a.active.kind], 91, 465, 18, "#8fefff", 146);
    label(g, "×" + a.combo, 91, 492, 24, "#ffe679");
    const by = 613 - 10 * Math.min(a.combo, 10);
    oval(g, 90, by, 31, 34, "#eb525f");
    oval(g, 90, by, 13, 34, "#ffb441");
    line(g, 68, by + 24, 79, by + 46, "#ecd187", 2);
    line(g, 112, by + 24, 101, by + 46, "#ecd187", 2);
    slab(g, 74, by + 41, 32, 17, "#ac653f", 3);
    label(
      g,
      a.combo ? numbers[(a.combo - 1) % 10] : "0",
      90,
      by,
      19,
      "#132342",
    );
    if (a.versus) {
      const foe = a.mason;
      slab(
        g,
        548,
        596,
        163,
        81,
        rivalFlash > 0 ? "#862441" : rivalFlash < 0 ? "#195675" : "#121b35",
        9,
      );
      label(
        g,
        a.defeated ? "✓  Apolión" : "Apolión  " + a.sent + "/10",
        630,
        607,
        18,
        a.defeated ? "#8afee2" : "#ffb99b",
      );
      if (!a.defeated) {
        for (let i = 0; i < 60; i++) {
          const x = 554 + (i % 10) * 15,
            y = 665 - Math.floor(i / 10) * 9;
          g.fillStyle = foe.cells[i] ? palette[foe.cells[i]] : "#25344d";
          g.fillRect(x, y, 14, 8);
          if (foe.cells[i]) {
            g.fillStyle = "#ffffff85";
            g.fillRect(x + 1, y, 12, 2);
          }
        }
        const top = 6 - foe.height;
        const height = top - (top - foe.y) * rivalFall * rivalFall;
        for (let y = 0; y < foe.height; y++)
          for (let x = 0; x < foe.width; x++) {
            const left = 554 + 15 * (foe.x + x);
            g.fillStyle = "#ffdf8066";
            g.fillRect(left, 665 - 9 * (foe.y + y), 14, 8);
            g.fillStyle = palette[foe.shade];
            g.fillRect(left, 665 - 9 * (height + y), 14, 8);
            g.fillStyle = "#fff0c9";
            g.fillRect(left, 665 - 9 * (height + y), 14, 2);
          }
      } else label(g, "★ 10 / 10", 630, 646, 24, "#ffda65");
    } else {
      label(
        g,
        a.reverse > 0
          ? "Al revés"
          : a.shield
            ? "Escudo"
            : a.master
              ? "Maestro"
              : a.rescue
                ? "Rescate"
                : a.slow > 0
                  ? "Suave"
                  : "",
        630,
        621,
        20,
        "#8fefff",
      );
      label(g, a.active.word.es, 630, 657, 20, "#ffdc74");
    }
    for (let i = 0; i < 3; i++)
      slab(g, 552 + i * 53, 680, 48, 8, i < charge ? "#72ffeb" : "#375581", 4);
    if (live || retry) {
      for (let i = 0; i < 2; i++) {
        const x = i ? 448 : 272;
        slab(
          g,
          x - 85,
          B + 5,
          170,
          80,
          (retry || c.hintOn) && i === side()
            ? "#108b65"
            : x === sideX
              ? "#44658f"
              : "#0c2244",
          11,
        );
        c.item(g, rd.options[i], rd.mode, x, B + 44, 66);
        if (guide >= 0 && i === side())
          label(g, "↓", X + (guide + 0.5) * W, B - 12, 28, "#ffff9a");
      }
      label(g, rd.target.es, 91, B + 46, 23, "#ffdf71");
      label(g, retry ? "↻" : "◆ ↓", 630, B + 46, 27, "#ffdf71");
    } else {
      slab(g, X, B + 6, 352, 74, "#122a45", 12);
      label(g, "Libre · Build anywhere", 360, B + 42, 22, "#8bfff1", 336);
    }
    for (let i = 0; i < 5; i++) {
      const x = 8 + 142 * i;
      slab(g, x, 784, 135, 82, i === 4 ? "#a45319" : "#245482", 16);
      const tuck = i === 1 && a.active.kind === 1;
      label(
        g,
        tuck ? "ENCAJA" : controls[i],
        x + 68,
        824,
        tuck || i === 4 ? 22 : 39,
        "#fff",
        122,
      );
    }
    if (!a.drops && a.rule === "tower")
      for (let i = 0; i < 4; i++) {
        slab(g, 8 + 177 * i, 875, 170, 55, "#162c4e", 12);
        label(g, modeLabels[i], 93 + 177 * i, 903);
      }
    else if (a.rule === "endless")
      label(
        g,
        "Cobrar · 5 filas + " + c.goal + " palabras",
        360,
        905,
        24,
        "#ffdb82",
        540,
      );
    else
      label(
        g,
        a.rule === "dig"
          ? "Quita las piedras y entrega las palabras"
          : a.rule === "race"
            ? Math.ceil(a.clock) + " s"
            : live
              ? "◆  Drop on the named side"
              : medal
                ? "Escudo +5"
                : (finesse ? "Suave" : "Golpe") +
                  " · " +
                  hits() +
                  "/5  →  Escudo",
        360,
        904,
        22,
        "#ecfaff",
        620,
      );
    if (excavation >= 0) {
      slab(g, 133, 939, 454, 46, "#433322", 12);
      label(g, digSigns[excavation], 360, 962, 26, "#ffeaa8", 425);
    }
    const work = assignment();
    if (work && (excavation < 0 || finalTower())) {
      slab(g, 89, 939, 542, 46, room.stone, 11);
      const instruction = finalTower()
        ? (armed ? finalReady : finalInstructions)[seals]
        : armed ? sealReady : work.instruction;
      label(g, instruction, 360, 962, 23, room.light, 513);
    } else if (finalTower() && seals === 3) {
      label(g, "Abismo abierto · 3/3", 360, 962, 23, room.light, 513);
    } else if (excavation < 0 && a.active.kind === 1) {
      label(
        g,
        "Encaja el cuadrado bajo un saliente",
        360,
        956,
        24,
        "#ffeaa8",
        620,
      );
    }
  }
  const controls = ["←", "↻", "→", "↓", "GOLPE"];
  const scene: Scene & { forgeKit: () => ForgeKit } = {
    forgeKit: () => ({ shield: a.shield, slow: a.slow, ram: charge > 0 }),
    destroy() {
      detach();
      if (typeof window !== "undefined") window.removeEventListener("pointercancel", reset, true);
    },
    update: step,
    draw,
    down(p) {
      if (c.over || ended) return;
      if (p.y >= 871 && p.y < 935 && a.rule === "endless") {
        bank = true;
        check();
        bank = false;
        return;
      }
      if (!ready()) return;
      if (p.y >= 871) {
        if (p.y < 935 && !a.drops && a.rule === "tower")
          select(Math.floor(p.x / 180));
        if (p.y >= 935 && direction() >= 0 && radio <= 0)
          sayDirection(direction());
        return;
      }
      if (p.y >= 780) {
        const key = Math.floor(p.x / 144);
        if (key === 0) move(-1);
        else if (key === 1) rotate();
        else if (key === 2) move(1);
        else if (key === 3) soft();
        else land(true);
        return;
      }
      if (p.x < X && p.y >= 222 && p.y < 442) {
        if (a.request(p.y > 330 ? 1 : 0)) c.sfx("flip");
        return;
      }
      if (p.x >= X && p.x < X + W * 8 && p.y >= Y && p.y < B) {
        blockedTime = 0;
        start = p.x;
        drag = false;
      }
    },
    move(p) {
      if (start < 0 || !ready()) return;
      if (Math.abs(p.x - start) > 12) drag = true;
      if (!drag) return;
      let col = Math.max(0, Math.min(7, Math.floor((p.x - X) / W)));
      if (a.reverse > 0) col = 7 - col;
      dragGoal = col;
      while (a.x !== col && a.shift(Math.sign(col - a.x))) {}
    },
    up() {
      if (start < 0) return;
      if (ready()) {
        if (!drag) rotate();
        else if (a.x === dragGoal) land(true);
        else {
          blockedColumn = dragGoal;
          blockedTime = 0.75;
          c.sfx("tick");
        }
      }
      reset();
    },
    dir(d) {
      if (d === "left" || d === "right") move(d === "left" ? -1 : 1);
      else if (d === "up") rotate();
      else land(true);
    },
    act: rotate,
    hint() {
      if (!ready()) return;
      c.hintOn = c.assisted = true;
      guide = a.plan(live ? side() : -1, finalTower() && assignment()?.feat === "turn" && !armed).column;
    },
    solve() {
      if (!ready() || auto < (live ? 1.35 : 0.53)) return;
      const plan = a.plan(live ? side() : -1, finalTower() && assignment()?.feat === "turn" && !armed);
      if (plan.column < 0) {
        if (!a.used && a.swap < 0) a.request(0);
        return;
      }
      for (const key of plan.path)
        if (key === "T") rotate();
        else move((key === "R" ? 1 : -1) * (a.reverse > 0 ? -1 : 1));
      auto = 0;
      land(true);
    },
    dbg: () => ({
      gapText: status(),
      rivalTurns: a.mason.turns,
      rivalRows: a.mason.lines,
      rivalBoard: Array.from(a.mason.cells),
      incoming: a.incoming,
      sent: a.sent,
      defeated: a.defeated,
      counter: a.counter,
      target: rd.target.es,
      side: side(),
      live,
      retry,
      free,
      wait,
      over: ended,
      x: a.x,
      y: a.y,
      kind: a.active.kind,
      technique: techniques[a.active.kind],
      spins: a.spins,
      master: a.master,
      seals,
      armed,
      roomFeat: assignment()?.feat,
      blockedColumn: blockedTime > 0 ? blockedColumn : -1,
      treasureColumn: a.treasureColumn(),
      treasureClue: direction() < 0 ? "" : digLabels[direction()],
      angle: a.angle,
      rows: a.rows,
      drops: a.drops,
      rule: a.rule,
      swap: a.swap,
      used: a.used,
      ground: a.ground,
      reverse: a.reverse,
      slow: a.slow,
      held: a.pockets.map((s) => s?.kind),
      board: a.board.map((r) => r.map((b) => b?.kind ?? -1)),
    }),
  };
  return scene;
}
