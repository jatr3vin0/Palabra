import { bubbleWinch } from "./bubbleWinch";
import { bubbleWells, paintWell, wellOrders } from "./bubbleWells";
import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { onInterrupt } from "./interrupt";
import { card, rr, txt } from "../draw";
import type { GameCtx, GameDef, Round, Session } from "../engine";

import { T } from "../spoken";
const COL = [
  "#ff5d73",
  "#ffcf3f",
  "#3ec6ff",
  "#5bd66f",
  "#b07cff",
  "#ff8536",
  "#f7ffff",
  "#647085",
];
export const burbujas: GameDef = mission({
  id: "burbujas",
  mechanic: "bubble-shooter",
  name: { es: "Burbujas de Palabras", en: "Word Bubbles" },
  icon: "🫧",
  howto: {
    es: "Apunta y junta tres burbujas iguales. La palabra correcta potencia el tiro.",
    en: "Aim and match three bubbles. The named bonus powers up your shot.",
  },
  goal: 12,
  theme: "water",
  make(ctx: GameCtx) {
    const winch = bubbleWinch();
    const scenery = setPiece("burbujas");
    ctx.manualEnd = true;
    const pattern = stageIndex(ctx),
      rank = tier(ctx);
    const well = bubbleWells[pattern],
      relief = paintWell(pattern),
      favorText = wellOrders[well.shot] + " · " + well.prize;
    const stamps = COL.map((col) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 144;
      const g = canvas.getContext("2d")!;
      g.scale(2, 2);
      const grad = g.createRadialGradient(22, 16, 2, 39, 41, 39);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, col);
      grad.addColorStop(0.79, col);
      grad.addColorStop(1, "#122649");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(36, 36, 34, 0, 6.284);
      g.fill();
      g.strokeStyle = "#ffffffa8";
      g.lineWidth = 3;
      g.stroke();
      g.beginPath();
      g.arc(37, 36, 26, 0.35, 1.6);
      g.stroke();
      return canvas;
    });
    // Scope ownership to the native launcher. The shared engine still
    // converts coordinates and dispatches the guardian's controls.
    const canvas = (ctx as Partial<Session>).engine?.canvas;
    const touchEvents = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    let event: PointerEvent | undefined,
      owner = -1;
    function cancelTouch() {
      owner = -1;
      aiming = sliding = false;
    }
    function remember(e: PointerEvent) {
      event = e;
      if (e.type === "lostpointercapture" && owner === e.pointerId) cancelTouch();
    }
    const pointer = () => event?.eventPhase ? event.pointerId : -1;
    for (const name of touchEvents) canvas?.addEventListener(name, remember, true);
    const offInput = onInterrupt(cancelTouch);
    if (typeof window !== "undefined") window.addEventListener("resize", cancelTouch);
    function bub(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      k: number,
      a = 1,
    ) {
      g.globalAlpha = a;
      g.drawImage(stamps[k], x - R, y - R, R * 2, R * 2);
      g.globalAlpha = 1;
    }
    // Build the badges once, keeping their silhouettes legible above the verb.
    const badges = [0, 1, 2, 3].map((_, i) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const g = canvas.getContext("2d")!;
      g.translate(32, 32);
      g.lineJoin = g.lineCap = "round";
      g.fillStyle = "#0c1741";
      g.beginPath();
      g.arc(0, 0, 30, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = "#fff7c9";
      g.stroke();
      g.beginPath();
      if (i === 0) {
        for (let j = 0; j < 16; j++) {
          const r = j % 2 ? 11 : 24;
          g.lineTo(
            Math.cos((j * Math.PI) / 8) * r,
            Math.sin((j * Math.PI) / 8) * r,
          );
        }
        g.fillStyle = "#ffbd41";
        g.fill();
        g.beginPath();
        g.arc(0, 0, 7, 0, Math.PI * 2);
        g.fillStyle = "#fff";
        g.fill();
      } else if (i === 1) {
        for (let j = 0; j < 6; j++) {
          g.rotate(Math.PI / 3);
          g.moveTo(0, 0);
          g.lineTo(0, -22);
          g.moveTo(-7, -16);
          g.lineTo(0, -10);
          g.lineTo(7, -16);
        }
        g.strokeStyle = "#a2faff";
        g.lineWidth = 4;
        g.stroke();
      } else if (i === 2) {
        g.moveTo(-13, -13);
        g.lineTo(-13, 3);
        g.arc(0, 3, 13, Math.PI, 0, true);
        g.lineTo(13, -13);
        g.lineWidth = 11;
        g.lineCap = "butt";
        g.strokeStyle = "#ff5467";
        g.stroke();
        g.fillStyle = "#e4faff";
        g.fillRect(-18.5, -16, 11, 10);
        g.fillRect(7.5, -16, 11, 10);
      } else {
        g.arc(0, -10, 7, 0, Math.PI * 2);
        g.lineWidth = 5;
        g.stroke();
        g.beginPath();
        g.moveTo(-12, -5);
        g.lineTo(12, -5);
        g.lineTo(18, 15);
        g.lineTo(-18, 15);
        g.fillStyle = "#f3da96";
        g.fill();
        g.fillStyle = "#17274d";
        g.fillRect(-3, -1, 6, 10);
        g.beginPath();
        g.moveTo(-8, 6);
        g.lineTo(0, 13);
        g.lineTo(8, 6);
        g.fill();
      }
      return canvas;
    });
    const R = 30,
      Y = 712,
      line = 617,
      gray = 7;
    const names = [
      T.gridRed,
      T.gridGold,
      T.gridBlue,
      T.gridGreen,
      T.bubPurple,
      T.bubOrange,
      T.bubWhite,
      "gris",
    ];
    const now = [
      T.bubNow0,
      T.bubNow1,
      T.bubNow2,
      T.bubNow3,
      T.bubNow4,
      T.bubNow5,
      T.bubNow6,
    ];
    const additions = [T.bubNew3, T.bubNew4, T.bubNew5, T.bubNew6];
    const counts = ["", T.bubOne, T.bubTwo, T.bubRemain, T.bubFour, T.bubFive];
    const verbs = ["explota", "hielo", "imán", "peso", "cambia"];
    const banks = ["", "pega", "atraviesa", "explota"],
      calls = ["", T.bubBank, T.bubDouble, T.bubBomb];
    const room = [
      "aquí",
      "mecha",
      "va y viene",
      "jaula",
      "viento",
      "serpiente",
      "coraza",
      "gira",
      "vendaval",
      "portal",
    ][pattern];
    type Cell = {
      r: number;
      c: number;
      k: number;
      v: number;
      armor: number;
      prison: boolean;
      chain: number;
      x: number;
      y: number;
    };
    type Point = { x: number; y: number };
    type Drop = Point & {
      vy: number;
      k: number;
      bad: boolean;
      mass: number;
      attack: boolean;
    };
    let board: Cell[] = [],
      drops: Drop[] = [],
      bursts: (Point & { k: number; t: number })[] = [];
    let mode: "ruta" | "torre" | "cinco" | "duelo" | "local" = "ruta",
      stage = 1,
      shots = 0,
      hits = 0,
      score = 0,
      streak = 0,
      combo = 0;
    let time = 0,
      minute = 0,
      step = 0,
      clock = 17,
      budget = 8 - rank,
      depth = 0,
      freeze = 0,
      rescue = true,
      gold = false;
    let favor = false,
      favorPower = -1,
      loose = 0;
    let aiming = false,
      sliding = false,
      x = 360,
      loaded = 0,
      next = 0,
      spare = -1,
      swapped = false,
      charge = 0,
      bonus = -1,
      special = -1,
      rd: Round;
    let wild = -1,
      wildTime = 0,
      wildEarned = false,
      fuse = 0,
      prisoner = false,
      free = 0;
    let gustSide = 1,
      wind = 0,
      gust = 0,
      turn = 0,
      ring = 360,
      reload = 0,
      queued: Point | undefined,
      shake = 0,
      phase: "aim" | "fly" | "fuse" = "aim";
    // The rival can intercept one ball at a time. Uncaught attacks fill its well.
    const outbound: (Point & { wall: boolean; k: number })[] = [];
    let cpu = 360,
      parry = 0,
      canceled = 0,
      returned = 0;
    function send(n: number, wall = false) {
      if (mode === "local") {
        if (wall) challenge = true;
        else volley = Math.min(7, volley + n);
        return;
      }
      for (let i = 0; i < n; i++)
        outbound.push({
          x: wall ? 360 : 90 + ((i * 157 + shots * 89) % 540),
          y: 496 + i * 17,
          k: shot.k,
          wall,
        });
    }
    function defend(dt: number) {
      parry -= dt;
      if (outbound.length)
        cpu += Math.max(-dt * 185, Math.min(dt * 185, outbound[0].x - cpu));
      for (let i = outbound.length - 1; i >= 0; i--) {
        const b = outbound[i];
        b.y -= dt * 320;
        if (b.y > 242) continue;
        if (b.wall) {
          if (Math.abs(cpu - 360) < 40 && parry <= 0 && !returning) {
            sendWall();
            parry = 3;
          } else rival += 5;
        } else if (parry <= 0 && Math.abs(cpu - b.x) < 36) {
          parry = 2.5;
          canceled++;
          ctx.sfx("tick");
        } else rival++;
        outbound.splice(i, 1);
      }
    }
    let rain = 0,
      missed = 0,
      rival = 0,
      incoming = 0,
      wall = -1,
      returning = false,
      caught = 0,
      damage = 0,
      attackIn = 8;
    let boss = false,
      core = 3,
      guard = 0,
      spin = 0,
      won = false,
      gateTime = 0;
    let banner = "",
      bannerTime = 0,
      guideTime = 0,
      delay = 1.75;
    const speech: string[] = [];
    function call(value: string, urgent = false) {
      if (!value) return;
      if (urgent) speech.unshift(value);
      else speech.push(value);
      if (speech.length > 4) speech.splice(urgent ? 4 : 0, 1);
    }
    // Use the coach's protected pending slot for ammunition. Dispatching it behind
    // optional effects could let the next shot replace the call before it was sent.
    function announce(text: string) {
      ctx.say(text);
      delay = Math.max(delay, 0.64 * ctx.speed);
    }
    function flash(s: string) {
      banner = s;
      bannerTime = 1.7;
    }
    function celebrate(s: string) {
      flash(s);
      shake = 0.32;
      ctx.fx.confetti(720);
      ctx.sfx("win");
    }
    const palette = () =>
      mode === "torre" ? Math.min(7, 3 + minute) : Math.min(5, 3 + rank);
    const rand = () => Math.floor(Math.random() * palette());
    const rowY = (r: number) => 264 + 53 * (r + depth + rain);
    const moves = () => !boss && mode !== "cinco";
    const rotate = () => moves() && pattern === 7;
    function position(b: Cell, t: number) {
      const u = 60 * (b.c - 4) + 30 * (b.r & 1),
        v = 53 * (b.r - 2);
      b.x = 360 + u;
      b.y = rowY(b.r);
      if (!moves()) return;
      if (pattern === 2 || pattern === 8) {
        const a = Math.sin(t * 1.55) * 0.415;
        b.x += 142 * Math.sin(a);
        b.y += 142 * (Math.cos(a) - 1);
      }
      if (pattern === 5)
        b.x +=
          60 *
          Math.round(
            Math.sin(((shots - Number(phase === "fly")) * Math.PI) / 2),
          );
      if (rotate()) {
        const a = t * 0.53;
        b.x = 360 + u * Math.cos(a) - v * Math.sin(a);
        b.y = rowY(2) + u * Math.sin(a) + v * Math.cos(a);
      }
    }
    function add(r: number, c: number, k: number, v = -1) {
      const b = { r, c, k, v, armor: 0, prison: false, chain: 0, x: 0, y: 0 };
      position(b, time);
      board.push(b);
      return b;
    }
    const adjacent = (a: Cell, b: Cell) =>
      Math.abs(a.r - b.r) <= 1 &&
      Math.abs(2 * (a.c - b.c) + (a.r & 1) - (b.r & 1)) <=
        (a.r === b.r ? 2 : 1) &&
      a !== b;
    function flood(seed: Cell[], color = -1, except?: Cell) {
      const list = seed.slice();
      for (const a of list)
        for (const b of board)
          if (
            b !== except &&
            (color < 0 || b.k === color) &&
            !list.includes(b) &&
            adjacent(a, b)
          )
            list.push(b);
      return list;
    }
    function supports(except?: Cell) {
      return flood(
        board.filter((b) => b.r === 0 && b !== except),
        -1,
        except,
      );
    }
    let joint: Cell | undefined;
    function scaffold() {
      joint = undefined;
      let most = 0;
      for (const b of board) {
        const n = board.length - 1 - supports(b).length;
        if (n > most) {
          most = n;
          joint = b;
        }
      }
      guideTime = Math.max(0, 5 - pattern * 0.62);
    }
    function form() {
      board = [];
      depth = 0;
      rain = 0;
      fuse = 0;
      prisoner = false;
      if (mode === "cinco") {
        joint = undefined;
        wind = 0;
        for (let i = 0; i < 5; i++) {
          add(0, i * 2, i % 3);
          add(1, i === 4 ? 7 : i * 2, i % 3);
        }
        ctx.say(counts[5]);
        delay = 1;
        return;
      }
      if (
        (pattern === 6 || mode === "duelo" || mode === "local") &&
        stage % 2 === 0
      ) {
        // A single narrow strut carries enough weight for an avalanche.
        for (let c = 0; c < 9; c++) add(0, c, c === 3 || c === 4 ? 0 : 1);
        add(1, 3, 0);
        for (let r = 2; r <= 4; r++)
          for (let c = 0; c < 9 - (r & 1); c++) {
            const b = add(r, c, 1 + ((c + r) % (palette() - 1)));
            if (c === 1 && r === 4) b.armor = 2;
          }
      } else if (rotate()) {
        for (let r = 0; r <= 4; r++)
          for (let c = 2; c <= 6; c++) {
            const d = Math.hypot(60 * (c - 4) + 30 * (r & 1), 53 * (r - 2));
            if (d >= 86 && d < 130)
              add(
                r,
                c,
                Math.floor(
                  (Math.atan2(r - 2, c - 4 + 0.5 * (r & 1)) + 3.15) * 0.95,
                ) % palette(),
              );
          }
        call(T.bubSpin);
        flash(room);
      } else {
        const cage = pattern === 3 || pattern === 8;
        for (let r = 0; r < 3 + Number(rank > 0); r++) {
          for (let c = 0; c < 9 - (r & 1); c++) {
            if (mode === "ruta") {
              if (well.rows[r]?.[c] !== "#") continue;
            } else {
              if (r === 1 && c !== 1 && c !== 6) continue;
              if (pattern === 5 && r === 0 && c >= 3 && c <= 5) continue;
              if (
                r > 1 &&
                ((c >= 3 && c <= 5) || (r === 3 && (c === 2 || c === 5)))
              )
                continue;
            }
            const b = add(
              r,
              c,
              (Math.floor(c / 2) + stage + r + pattern) % palette(),
            );
            if (r === 2 && (c === 1 || c === 7))
              b.v = (stage + pattern + (c === 1 ? 0 : 1)) % 4;
            if (
              (pattern === 6 || pattern === 9) &&
              r === 2 &&
              (c === 0 || c === 8)
            )
              b.armor = 2;
          }
        }
        if (cage) {
          prisoner = true;
          for (const b of board)
            if (b.c < 3 && b.r >= 2) {
              b.prison = true;
              b.k = b.r === 2 ? 0 : 1;
              b.v = -1;
            }
          call(T.bubCage);
          flash("jaula ↓ rojo");
        }
        if (pattern === 1 || pattern === 4 || pattern === 6 || pattern === 9) {
          for (const b of board)
            if (b.r === 2 && (b.c <= 1 || b.c >= 7)) {
              b.v = -1;
              b.chain = b.c <= 1 ? 1 : 2;
              b.k = b.chain === 1 ? 0 : 2;
            }
          call(T.bubFuse);
          flash("1 rojo → 2 azul");
        }
        if (pattern === 2 || pattern === 8) call(T.bubSwing);
        if (pattern === 2) {
          add(3, 0, 0);
          add(3, 1, 0);
          add(4, 1, 1, 3);
        }
        if (pattern === 4) {
          add(2, 3, 0, 2);
          add(3, 2, 2);
          add(4, 2, 2);
        }
        if (pattern === 5) {
          add(2, 3, 1);
          add(3, 3, 1);
          add(4, 4, 2, 0);
        }
        if (pattern === 9) {
          for (let i = 3; i <= 5; i++) add(1, i, 1);
          add(2, 4, 4, 0);
        }
        if (pattern === 5) call(T.wardMove);
      }
      scaffold();
    }
    function left() {
      return [...new Set(board.map((b) => b.k).filter((k) => k !== gray))];
    }
    function pick() {
      const pool = left();
      return pool.length
        ? pool[Math.floor(Math.random() * pool.length)]
        : rand();
    }
    function largest() {
      let size = -1,
        k = 0;
      for (const b of board)
        if (b.k !== gray) {
          const n = flood([b], b.k).length;
          if (n > size) {
            size = n;
            k = b.k;
          }
        }
      return k;
    }
    function emergency() {
      let low: Cell | undefined;
      for (const b of board)
        if (b.k !== gray && !b.prison && (!low || b.y > low.y)) low = b;
      return low?.k ?? pick();
    }
    function spawn() {
      const colors = left();
      loaded = boss
        ? guard
        : mode === "cinco"
          ? shots % 3
          : gold
            ? emergency()
            : colors.includes(next)
              ? next
              : pick();
      next = boss ? guard : mode === "cinco" ? (shots + 1) % 3 : pick();
      if (wall >= 0) spare = wall;
      else if (spare < 0) spare = pick();
      if (
        mode !== "local" &&
        (!shots ||
          (mode !== "cinco" &&
            !charge &&
            ctx.progress < ctx.goal &&
            shots % 2 === 0))
      ) {
        rd = ctx.round(2);
        delay = Math.max(0.72, 1.68 * ctx.speed);
      }
      for (let i = speech.length - 1; i >= 0; i--)
        if (names.includes(speech[i])) speech.splice(i, 1);
      if (wildEarned && !boss && !gold && wall < 0 && mode !== "cinco") {
        wild = largest();
        wildTime = 6;
        wildEarned = false;
        announce(names[wild]);
      } else if (mode === "cinco") call(names[loaded]);
      else if (!boss) announce(names[loaded]);
      if (boss) announce(now[guard]);
      swapped = false;
      phase = "aim";
      aiming = false;
      ring = 120 + ((shots * 5 + stage) % 9) * 60;
    }
    form();
    next = pattern === 1 ? 0 : pick();
    spawn();
    if (pattern === 1) next = 2;
    function drop(b: Cell, mass: number) {
      drops.push({
        x: b.x,
        y: b.y,
        k: b.k,
        bad: b.armor === 1,
        mass,
        vy: 0,
        attack: false,
      });
    }
    function remove(cells: Cell[], fall = false) {
      for (const b of cells) {
        if (fall) drop(b, cells.length);
        else bursts.push({ x: b.x, y: b.y, k: b.k, t: 0.37 });
      }
      board = board.filter((b) => !cells.includes(b));
    }
    function detach() {
      const keep = supports(),
        lost = board.filter((b) => !keep.includes(b));
      if (!lost.length) return 0;
      if (lost.some((b) => b.prison) && prisoner) {
        prisoner = false;
        ctx.extraCoins += 4;
        celebrate("¡libre! +4");
        wildEarned = true;
      }
      remove(lost, true);
      return lost.length;
    }
    function retreat() {
      if (depth < 1) return;
      depth--;
      call(T.bubUp);
      flash("↑ sube");
      for (const b of board) position(b, time);
    }
    function pressure() {
      rain = 0;
      depth++;
      step = 0;
      clock = mode === "torre" ? Math.max(4, 13 - minute * 1.3) : 17 - 2 * rank;
      for (const b of board) position(b, time);
      if (!winch.lower()) ctx.sfx("tick");
      call(T.bubDown);
      flash("↓ baja");
    }
    function overflow() {
      if (
        boss ||
        gold ||
        mode === "cinco" ||
        !board.some((b) => b.y + R >= line)
      )
        return;
      if (rescue) {
        gold = true;
        rescue = false;
        call(T.bubHelp, true);
        flash("oro · junta 3");
        if (phase === "aim") {
          loaded = emergency();
          announce(names[loaded]);
          wild = -1;
        }
      } else {
        ctx.hurt(x, line);
        remove(
          board.filter((b) => b.r >= Math.max(...board.map((a) => a.r)) - 2),
          true,
        );
        depth = 0;
      }
    }
    function refresh() {
      if (!board.length && !boss && mode !== "cinco") {
        stage++;
        ctx.extraCoins += 2;
        celebrate("T" + stage + "  +2");
        form();
      }
      overflow();
    }
    let surgePending = false;
    function clearLowest() {
      if (spark || passing || settling || defending) {
        surgePending = true;
        return;
      }
      surgePending = false;
      if (!board.length || boss || mode === "cinco") return;
      const r = Math.max(...board.map((b) => b.r));
      remove(
        board.filter((b) => b.r === r && !b.prison),
        true,
      );
      detach();
      refresh();
    }
    onSurge(ctx, clearLowest);
    const fresh = () => ({
      x: 360,
      y: Y,
      vx: 0,
      vy: 0,
      k: 0,
      bank: 0,
      through: false,
      ignore: [] as Cell[],
      thread: false,
      roof: false,
      impact: null as Cell | null,
      event: "",
      launched: 0,
      age: 0,
    });
    type Flight = ReturnType<typeof fresh>;
    const shot = fresh(),
      guide = fresh(),
      probe = fresh();
    function launch(s: Flight, to: Point) {
      const a = Math.max(
        -3.028,
        Math.min(-0.114, Math.atan2(Math.min(-22, to.y - Y), to.x - x)),
      );
      s.x = x;
      s.y = Y;
      s.vx = Math.cos(a) * 1450;
      s.vy = Math.sin(a) * 1450;
      s.bank = 0;
      s.k = loaded;
      s.through = s.thread = s.roof = false;
      s.event = "";
      s.impact = null;
      s.launched = time;
      s.age = 0;
      s.ignore.length = 0;
    }
    const stepTime = 1 / 240;
    function advance(s: Flight, real = false) {
      s.age += stepTime;
      s.vx += wind * stepTime;
      s.x += s.vx * stepTime;
      s.y += s.vy * stepTime;
      if (s.x < 30 || s.x > 690) {
        s.x = s.x < 30 ? 60 - s.x : 1380 - s.x;
        s.vx = -s.vx;
        s.bank++;
        if (real && s.bank <= 3) {
          call(calls[s.bank]);
          ctx.sfx("flip");
          ctx.fx.popup(s.x < 360 ? 90 : 630, s.y, banks[s.bank], "#fff");
          ctx.fx.burst(s.x, s.y, COL[s.k], 12);
        }
      }
      if ((s.x - ring) ** 2 + (s.y - 603) ** 2 < 22 ** 2) s.thread = true;
      if (wall >= 0 && s.y <= 561) {
        s.event = "wall";
        return;
      }
      if (boss) {
        const dx = s.x - 360,
          dy = s.y - 375;
        if (dx * dx + dy * dy < (core > 1 ? 110 : 66) ** 2) {
          s.event = "core";
          return;
        }
        if (s.y <= 240) {
          s.vy = -s.vy;
          s.roof = true;
          if (real) {
            ctx.sfx("flip");
            ctx.fx.burst(s.x, 240, "#ffe4aa", 18);
          }
        }
        if (s.y > Y || s.age > 2) s.event = "miss";
      }
      // Test contact in formation coordinates at the exact flight substep.
      // The dotted guide and a live ball therefore see the same moving cage.
      const swing = moves() && (pattern === 2 || pattern === 8),
        spinBoard = rotate();
      const t = s.launched + s.age;
      let px = s.x,
        py = s.y;
      if (swing) {
        const a = Math.sin(t * 1.55) * 0.415;
        px -= 142 * Math.sin(a);
        py -= 142 * (Math.cos(a) - 1);
      } else if (spinBoard) {
        const dx = px - 360,
          dy = py - rowY(2),
          a = t * 0.53;
        px = 360 + dx * Math.cos(a) + dy * Math.sin(a);
        py = rowY(2) - dx * Math.sin(a) + dy * Math.cos(a);
      }
      for (const b of board) {
        const bx =
          swing || spinBoard ? 360 + 60 * (b.c - 4) + 30 * (b.r & 1) : b.x;
        const by = swing || spinBoard ? rowY(b.r) : b.y;
        if ((px - bx) ** 2 + (py - by) ** 2 > 55 ** 2 || s.ignore.includes(b))
          continue;
        if (s.bank === 2 && !s.through) {
          s.through = true;
          s.ignore.push(b);
          for (let i = 0; i < s.ignore.length; i++)
            for (const a of board)
              if (
                a.k === b.k &&
                !s.ignore.includes(a) &&
                adjacent(a, s.ignore[i])
              )
                s.ignore.push(a);
          continue;
        }
        s.impact = b;
        s.event = "board";
        return;
      }
      if (!boss && (s.y <= Math.min(line - 50, rowY(0)) || s.age > 2))
        s.event = "board";
    }
    function trace(s: Flight, to: Point, g?: CanvasRenderingContext2D) {
      launch(s, to);
      for (let i = 0; i < 500 && !s.event; i++) {
        advance(s);
        if (g) {
          if ((!wind || i < 40) && (!(i % 2) || s.event)) g.lineTo(s.x, s.y);
        }
      }
    }
    function nearest() {
      let row = 0,
        col = 4,
        min = Infinity;
      const p = {
        x: 0,
        y: 0,
        c: 0,
        r: 0,
        k: shot.k,
        v: -1,
        chain: 0,
        prison: false,
        armor: 0,
      };
      for (let r = 0; r <= 8; r++)
        for (let c = 0; c < 9 - (r & 1); c++) {
          p.r = r;
          p.c = c;
          if (
            board.some((b) => b.r === r && b.c === c) ||
            (r && !board.some((b) => adjacent(p, b)))
          )
            continue;
          position(p, time);
          if (p.x < R || p.x > 720 - R) continue;
          const d = (p.x - shot.x) ** 2 + (p.y - shot.y) ** 2;
          if (d < min) {
            min = d;
            row = r;
            col = c;
          }
        }
      return add(row, col, shot.k);
    }
    function attract(origin: Cell) {
      const targets = board.filter(
        (b) => b.k === origin.k && b !== origin && !b.prison,
      );
      for (const b of targets) {
        const oldR = b.r,
          oldC = b.c;
        let best = (b.x - origin.x) ** 2 + (b.y - origin.y) ** 2;
        for (let r = 0; r <= 6; r++)
          for (let c = 0; c < 9 - (r & 1); c++) {
            if (board.some((a) => a.r === r && a.c === c)) continue;
            const p = { ...b, r, c };
            position(p, time);
            const d = (p.x - origin.x) ** 2 + (p.y - origin.y) ** 2;
            if (d < best && board.some((a) => a !== b && adjacent(a, p))) {
              best = d;
              b.r = r;
              b.c = c;
              position(b, time);
            }
          }
        if (b.r !== oldR || b.c !== oldC) ctx.fx.burst(b.x, b.y, COL[b.k], 9);
      }
    }
    function sendWall() {
      wall = rand();
      returning = true;
      call(T.bubWall, true);
      flash("pared · " + names[wall]);
      spare = wall;
      swapped = false;
    }
    function awardDrop(n: number) {
      if (n < 1) return;
      loose += n;
      score += n * 250 * (shot.thread ? 2 : 1);
      if (n >= 3) {
        free += n;
        clock = Math.min(22, clock + 2);
        ctx.extraCoins++;
        if (free >= 8) {
          free %= 8;
          wildEarned = true;
          ctx.extraCoins += 3;
          celebrate("comodín +3");
        }
      }
      if (n >= 10) {
        const label = n >= 20 ? T.bubSlide : T.bubRain;
        call(label, true);
        celebrate(label + " ×" + n);
        if (n >= 20) {
          shake = 0.65;
          if (mode === "duelo" || mode === "local") send(1, true);
        }
      }
    }
    // Breadth-first fronts follow real hex edges. A bank can add a remote
    // match to the score, but it cannot carry a spark across an empty cell.
    type Hop = { cell: Cell; from: Cell; step: number };
    let spark:
      | {
          path: Hop[];
          elapsed: number;
          beat: number;
          next: number;
          remaining: Cell[];
          mass: Cell[];
          stage: number;
        }
      | undefined;
    function ignite(start: Cell, group: Cell[], cells: Cell[], mass: Cell[]) {
      const path: Hop[] = [{ cell: start, from: start, step: 0 }];
      for (const a of path)
        for (const b of group)
          if (
            b.k === start.k &&
            cells.includes(b) &&
            adjacent(a.cell, b) &&
            !path.some((h) => h.cell === b)
          )
            path.push({ cell: b, from: a.cell, step: a.step + 1 });
      spark = {
        path,
        elapsed: 0,
        beat: Math.min(0.16, 1.1 / (path[path.length - 1].step + 1)),
        next: 0,
        remaining: cells.filter((b) => !path.some((h) => h.cell === b)),
        mass,
        stage: start.chain,
      };
      phase = "fuse";
    }
    function burn(dt: number) {
      const f = spark!;
      f.elapsed += dt;
      let popped = false;
      while (
        f.next < f.path.length &&
        f.elapsed >= (f.path[f.next].step + 1) * f.beat
      ) {
        const b = f.path[f.next++].cell;
        board.splice(board.indexOf(b), 1);
        if (f.mass.includes(b)) drop(b, f.mass.length);
        else bursts.push({ x: b.x, y: b.y, k: b.k, t: 0.37 });
        ctx.fx.burst(b.x, b.y, "#ffdb6b", 12);
        popped = true;
      }
      if (popped) ctx.sfx("pop");
      if (f.next < f.path.length) return false;
      if (f.stage === 2) {
        fuse = 2;
        ctx.extraCoins += 3;
        celebrate("¡mecha! +3");
      } else {
        fuse = 1;
        flash("2 azul");
      }
      for (const b of f.remaining) {
        if (f.mass.includes(b)) drop(b, f.mass.length);
        else bursts.push({ x: b.x, y: b.y, k: b.k, t: 0.37 });
      }
      board = board.filter((b) => !f.remaining.includes(b));
      if (
        f.path.some((h) => h.cell.r === 0) ||
        f.remaining.some((b) => b.r === 0)
      )
        retreat();
      awardDrop(f.mass.length + detach());
      // Never leave a blue objective when its supports fell with the red group.
      if (fuse === 1 && !board.some((b) => b.chain === 2)) {
        fuse = 0;
        flash("× mecha");
      }
      spark = undefined;
      return true;
    }
    function drawFuse(g: CanvasRenderingContext2D) {
      if (!spark) return;
      const at = spark.elapsed / spark.beat;
      g.save();
      g.lineCap = "round";
      g.globalCompositeOperation = "lighter";
      for (let j = spark.next; j < spark.path.length; j++) {
        const h = spark.path[j],
          u = at - h.step;
        if (u < 0) break;
        const x = h.from.x + (h.cell.x - h.from.x) * u,
          y = h.from.y + (h.cell.y - h.from.y) * u;
        g.beginPath();
        g.moveTo(h.from.x, h.from.y);
        g.lineTo(x, y);
        g.strokeStyle = "#ff7829";
        g.lineWidth = 9;
        g.stroke();
        g.strokeStyle = "#fff3b2";
        g.lineWidth = 3;
        g.stroke();
        g.beginPath();
        g.arc(x, y, 10 + 5 * Math.sin(Math.PI * u), 0, Math.PI * 2);
        g.fillStyle = "#fff8cd";
        g.fill();
        for (let n = 0; n < 8; n++) {
          const a = (n * Math.PI) / 4 + at * 1.7;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28);
          g.stroke();
        }
      }
      g.restore();
    }
    function attach() {
      if (shot.event === "wall") {
        if (shot.k === wall && Math.abs(shot.x - 360) < 43) {
          wall = -1;
          returned++;
          if (mode === "local") {
            points[player] += 2;
            reflect = true;
          } else rival += 5;
          returning = false;
          celebrate("↗ pared");
          hits++;
          return true;
        }
        pressure();
        if (mode === "local") {
          points[1 - player] += 3;
          wall = -1;
          returning = false;
          shake = 0.4;
          ctx.sfx("bad");
        } else spare = wall;
        return false;
      }
      if (boss && shot.event !== "board") {
        if (
          shot.event === "core" &&
          shot.k === guard &&
          (core > 1 || (shot.roof && shot.vy > 0 && shot.y < 375))
        ) {
          core--;
          spin = 0;
          hits++;
          ctx.fx.burst(360, 375, COL[guard], 46);
          celebrate("✦ " + core);
          if (!core) {
            ctx.extraCoins += 8;
            freeze = 6;
            boss = false;
            won = true;
            board = [];
          } else {
            pressure();
            guard = (guard + 1) % palette();
            if (core === 1) {
              // A descending strike needs both a side bank and the roof. Open the two return lanes.
              remove(board, true);
              gateTime = 0;
              call(T.bubRear);
              flash("↑ techo ↘");
            }
          }
          return true;
        }
        flash(core === 1 ? "↑ techo ↘" : names[guard]);
        ctx.sfx("bad");
        return false;
      }
      const center = nearest();
      if (center.k === gray) return false;
      if (special === 4 && shot.impact) center.k = shot.impact.k;
      if (special === 2) attract(center);
      const group = flood([center], center.k);
      const trigger = group.find(
        (b) =>
          b.chain === fuse + 1 &&
          b.k === (fuse === 0 ? 0 : 2) &&
          b.armor !== 2 &&
          !b.prison,
      );
      if (shot.bank === 1)
        for (const b of board)
          if (
            b.k === center.k &&
            !group.includes(b) &&
            Math.hypot(b.x - center.x, b.y - center.y) < 112
          )
            for (const a of flood([b], b.k))
              if (!group.includes(a)) group.push(a);
      const match = group.length >= (charge ? 2 : 3);
      const bomb = shot.bank >= 3 || special === 0;
      if (!match && !bomb) {
        streak = 0;
        ctx.sfx("tick");
        return false;
      }
      const popped = new Set(group);
      if (bomb)
        for (const b of board)
          if (Math.hypot(center.x - b.x, center.y - b.y) < 118) popped.add(b);
      const heavy = new Set<Cell>();
      if (match)
        for (const b of group) {
          if (b.v < 0) continue;
          flash(verbs[b.v]);
          if (b.v === 0)
            for (const a of board) {
              if (Math.hypot(a.x - b.x, a.y - b.y) < 123) popped.add(a);
            }
          if (b.v === 1) freeze = 10;
          if (b.v === 2) {
            attract(b);
            for (const a of flood([b], b.k)) popped.add(a);
          }
          if (b.v === 3) for (const a of group) heavy.add(a);
        }
      if (match && special === 3) for (const a of group) heavy.add(a);
      if (shot.bank >= 2) freeze = Math.max(freeze, 4);
      if ([...popped].some((b) => b.prison) && prisoner) {
        if (shot.impact?.prison && !gold) {
          ctx.hurt(shot.x, shot.y);
          flash("¡jaula! ×");
          prisoner = false;
          for (const a of board) a.prison = false;
        } else for (const b of popped) if (b.prison) popped.delete(b);
      }
      if (match && trigger?.chain === 2)
        for (const a of board) if (a.r === 0 && !a.prison) popped.add(a);
      for (const b of popped)
        if (b.armor === 2) {
          b.armor = 1;
          popped.delete(b);
          if (!speech.includes(T.jumpAgain)) call(T.jumpAgain);
          flash(T.jumpAgain);
          score += 400;
          ctx.fx.burst(b.x, b.y, "#ffd273", 20);
        }
      // Crossing a second matching bubble in the same column seeds a cascade.
      for (const b of [...popped]) {
        const lower = board.find((a) => a.r >= b.r + 2 && a.c === b.c);
        if (lower && lower.k === b.k && !lower.prison && !lower.armor) {
          popped.add(lower);
          score += 150;
        }
      }
      const mass = [...popped].filter((b) => heavy.has(b));
      if (match && trigger && popped.has(trigger))
        ignite(trigger, group, [...popped], mass);
      else {
        if ([...popped].some((b) => b.r === 0)) retreat();
        remove(mass, true);
        remove([...popped].filter((b) => !heavy.has(b)));
        awardDrop(mass.length + detach());
      }
      if (!popped.size) return false;
      if (shot.thread) {
        combo++;
        ctx.extraCoins++;
        score += combo * 300;
        flash("en el centro ×2");
      } else combo = 0;
      if (mode === "duelo" || mode === "local")
        send(1 + Math.floor(popped.size / 4) + Math.min(3, shot.bank));
      if (++streak % 4 === 0) {
        rescue = true;
        clock += 2;
        ctx.extraCoins++;
      }
      hits++;
      score += 100 * popped.size * (1 + shot.bank);
      ctx.extraCoins += shot.bank;
      ctx.fx.burst(shot.x, shot.y, "#6effcb", 32);
      ctx.sfx("pop");
      if (shot.bank)
        ctx.fx.popup(360, 470, "rebote ×" + (1 + shot.bank), "#fff");
      return match;
    }
    function gate() {
      rain = 0;
      boss = true;
      core = 3;
      spin = 0;
      gateTime = 0;
      guard = rand();
      depth = 0;
      gold = false;
      wild = -1;
      board = [];
      drops = [];
      wall = -1;
      for (let r = 0; r < 5; r++)
        for (const c of [0, 1, 7, 8])
          if (c < 9 - (r & 1)) add(r, c, (c + r) % palette());
      for (let c = 2; c <= 6; c++) add(4, c, guard);
      speech.length = 0;
      flash("portal · " + names[guard]);
    }
    function resolve() {
      const wasGold = gold,
        wasBoss = boss,
        success = attach();
      if (!spark) finishShot(wasGold, wasBoss, success);
    }
    function claimFavor(wasGold: boolean, wasBoss: boolean, success: boolean) {
      if (mode !== "ruta" || favor || !charge || !success || wasGold || wasBoss) return;
      const qualified =
        well.shot === "bank" ? shot.bank > 0 :
        well.shot === "ring" ? shot.thread :
        loose >= 3;
      if (!qualified) return;
      favor = true;
      switch (pattern) {
        case 0: clock = Math.min(26, clock + 4); break;
        case 1: favorPower = 0; break;
        case 2: favorPower = 2; break;
        case 3: rescue = true; retreat(); break;
        case 4: freeze = Math.max(freeze, 10); break;
        case 5: favorPower = 3; break;
        case 6: retreat(); retreat(); step = 0; break;
        case 7: wildEarned = true; break;
        case 8: favorPower = 4; break;
        case 9: charge = 3; break;
      }
      ctx.extraCoins += 2;
      ctx.fx.burst(shot.x, shot.y, "#ffce74", 57);
      ctx.fx.burst(x, Y, "#8affec", 39);
      celebrate(well.prize + "  +2");
    }
    function finishShot(wasGold: boolean, wasBoss: boolean, success: boolean) {
      phase = "aim";
      reload = 0.79;
      claimFavor(wasGold, wasBoss, success);
      if (charge) charge--;
      if (wasGold) {
        gold = false;
        step = 0;
        clock = 17 - rank * 2;
        if (success) {
          const last = Math.max(...board.map((b) => b.r));
          remove(
            board.filter((b) => b.r > last - 3),
            true,
          );
          celebrate("¡rescate!");
        } else ctx.hurt(x, line);
        depth = 0;
        if (!success && board.some((b) => b.y >= line - 30))
          remove(
            board.filter((b) => b.r >= 6),
            true,
          );
      }
      if (ctx.over) return;
      if (mode === "cinco") {
        if (!board.length || shots >= 5) {
          const star = shots === 5 && !board.length;
          if (star) {
            ctx.extraCoins += 5;
            celebrate("★ +5");
          }
          ctx.finish(star);
          return;
        }
        ctx.say(counts[5 - shots]);
        delay = 0.92;
        flash(counts[5 - shots]);
      } else if (!wasBoss && !wasGold && freeze <= 0) {
        step++;
        if (step >= budget) pressure();
        else if (budget - step <= 3)
          call(
            [T.bubDown, T.pairCount1, T.pairCount2, T.bubThree][budget - step],
          );
      }
      for (const b of board) position(b, time);
      if (!wasBoss) {
        // Remove a spent rescue safely, even if the shot itself reached the line.
        if (wasGold && board.some((b) => b.y >= line - 30)) {
          remove(
            board.filter((b) => b.y >= line - 30),
            true,
          );
          detach();
        }
        refresh();
        if (fuse === 1 && !board.some((b) => b.chain === 2)) fuse = 0;
      }
      if (ctx.over) return;
      if (mode === "torre" && !wasBoss && shots % 18 === 0) gate();
      if (mode === "torre" && wasBoss && won) {
        won = false;
        stage++;
        depth = 0;
        form();
      }
      if (mode === "local") {
        if (success && !reflect) points[player]++;
        settling = true;
        aiming = sliding = false;
        queued = undefined;
        return;
      }
      if (mode === "duelo" && rival >= 20) {
        ctx.finish(true);
        return;
      }
      if (mode === "ruta" && shots >= ctx.goal * 2 && hits >= 4 && !boss) {
        if (pattern === 9 && !won) gate();
        else {
          ctx.finish(true);
          return;
        }
      }
      if (mode !== "torre" && shots >= ctx.goal * 3 && !boss) {
        ctx.finish(false);
        return;
      }
      spawn();
    }
    let accumulator = 0;
    function chooseWild(color: number) {
      const ok = color === wild;
      loaded = ok ? wild : gray;
      ctx.fx.burst(x, Y, COL[loaded], ok ? 32 : 12);
      flash((ok ? "✓ " : "× ") + names[wild]);
      wild = -1;
      ctx.sfx(ok ? "good" : "bad");
    }
    function fire(to: Point) {
      if (phase !== "aim" || ctx.over) return;
      if (reload > 0) {
        queued = { ...to };
        return;
      }
      if (wild >= 0) chooseWild(-1);
      // Dispatch a pending order on launch, before the next ammo arrives.
      // Keeping the ammo in the optional queue would drop it on rapid shots.
      const instruction = speech.indexOf(T.bubFuse);
      if (instruction >= 0) {
        speech.splice(instruction, 1);
        announce(T.bubFuse);
      }
      launch(shot, to);
      loose = 0;
      accumulator = 0;
      queued = undefined;
      shots++;
      phase = "fly";
      special =
        favorPower >= 0
          ? favorPower
          : bonus >= 0
          ? bonus
          : charge
            ? [0, 1, 2, 4, 3][Math.floor((shots - 1) / 2) % 5]
            : -1;
      if (favorPower >= 0) favorPower = -1;
      else bonus = -1;
      if (special === 1 && loaded !== gray) freeze = 10;
      ctx.sfx("pop");
    }
    // Two boards, one device. Hold the outgoing board until all its loose
    // crystals resolve. The other board stays frozen during the handoff.
    function seat() {
      return {
        board,
        joint,
        stage,
        shots,
        hits,
        score,
        streak,
        combo,
        time,
        step,
        clock,
        depth,
        freeze,
        rescue,
        gold,
        x,
        next,
        spare,
        charge,
        bonus,
        wildEarned,
        fuse,
        prisoner,
        free,
        gustSide,
        wind,
        gust,
        guideTime,
      };
    }
    let other: ReturnType<typeof seat> | undefined;
    let player = 0,
      settling = false,
      passing = false,
      volley = 0,
      challenge = false,
      reflect = false,
      victoryTime = 0,
      winner = -1;
    const points = [0, 0];
    function localStart() {
      // Both seats start with identical geometry and an identical opening pair.
      const opening = seat();
      other = {
        ...opening,
        board: board.map((b) => ({ ...b })),
        charge: 0,
        next: loaded,
      };
      other.joint = joint ? other.board[board.indexOf(joint)] : undefined;
      flash("J1 · Junta 3 · 12 puntos");
    }
    function handoff() {
      const prior = seat();
      ({
        board,
        joint,
        stage,
        shots,
        hits,
        score,
        streak,
        combo,
        time,
        step,
        clock,
        depth,
        freeze,
        rescue,
        gold,
        x,
        next,
        spare,
        charge,
        bonus,
        wildEarned,
        fuse,
        prisoner,
        free,
        gustSide,
        wind,
        gust,
        guideTime,
      } = other!);
      other = prior;
      player = 1 - player;
      passing = true;
      settling = aiming = sliding = false;
      speech.length = bursts.length = 0;
      shake = bannerTime = reload = delay = 0;
      queued = undefined;
      ctx.sfx("flip");
    }
    function ready() {
      passing = false;
      missed = 0;
      if (reflect) {
        // The entire reflected wall lands on the sender's ceiling.
        reflect = false;
        pressure();
        overflow();
        shake = 0.36;
        flash("↙ pared · +1 fila");
        ctx.sfx("bad");
      }
      if (challenge) {
        challenge = false;
        sendWall();
      }
      incoming = volley;
      defending = !!incoming;
      for (let i = 0; i < volley; i++) {
        drops.push({
          x: 180 + 180 * ((i + shots) % 3),
          // Give a thumb a constant interval between lanes as gravity accelerates.
          y: Y - 240 * (1.4 + i * 0.47) ** 2,
          vy: 0,
          k: shot.k,
          bad: false,
          attack: true,
          mass: volley,
        });
      }
      volley = 0;
      if (incoming) flash("↓ Atrapa · " + incoming);
      else takeTurn();
    }
    function takeTurn() {
      // Settle both volleys before deciding a round, even on match point.
      if (
        player === 0 &&
        shots &&
        (Math.max(...points) >= 12 || shots >= 12) &&
        (points[0] !== points[1] || shots >= 12) &&
        wall < 0
      ) {
        winner = points[0] === points[1] ? 2 : Number(points[1] > points[0]);
        victoryTime = 2.6;
        celebrate(winner === 2 ? "Empate" : "★ J" + (winner + 1));
        return;
      }
      if (!charge && ctx.progress < ctx.goal && !pendingWord) {
        rd = ctx.round(2);
        pendingWord = true;
      }
      spawn();
      if (wall >= 0) {
        wildEarned ||= wild >= 0;
        wild = -1;
        spare = wall;
        announce(names[wall]);
        flash("Pared · " + names[wall]);
      }
    }
    let pendingWord = true,
      defending = false;
    function update(dt: number) {
      if (passing) return;
      if (victoryTime > 0) {
        if ((victoryTime -= dt) <= 0) ctx.finish(true);
        return;
      }
      if (!settling && !(mode === "local" && incoming)) time += dt;
      if (delay > 0) delay -= dt;
      else if (speech.length) {
        const cue = speech.shift()!;
        ctx.say(cue);
        delay = cue === T.bubFuse ? 1.9 * ctx.speed : 0.95;
      }
      if (bannerTime > 0) bannerTime -= dt;
      if (guideTime > 0) guideTime -= dt;
      if (shake > 0) shake -= dt;
      for (let i = bursts.length - 1; i >= 0; i--)
        if ((bursts[i].t -= dt) <= 0) bursts.splice(i, 1);
      if (surgePending && !spark && !settling && !defending) clearLowest();
      if (spark) {
        if (burn(dt)) finishShot(gold, boss, true);
        return;
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const f = drops[i];
        f.vy += 480 * dt;
        f.y += dt * f.vy;
        if (f.y < Y - 26) continue;
        if (f.y <= Y + 22 && Math.abs(f.x - x) < 54) {
          if (f.bad) {
            ctx.hurt(f.x, Y);
            damage++;
            shake = 0.18;
          } else {
            caught++;
            bonus = f.mass >= 5 ? 0 : 2;
            score += 120;
            if (f.attack) {
              incoming--;
              if (mode === "local") {
                canceled++;
                ctx.sfx("good");
              } else rival++;
              if (!incoming && missed && !gold) {
                pressure();
                overflow();
              }
            }
            ctx.fx.burst(f.x, Y, "#92faff", 15);
            flash(verbs[bonus] + " +1");
          }
        } else if (f.y < Y + 22) continue;
        else if (f.attack) {
          incoming--;
          missed++;
          if (mode === "local") {
            points[1 - player]++;
            ctx.fx.burst(f.x, Y, "#ff505f", 20);
            ctx.fx.popup(f.x, Y - 38, "J" + (2 - player) + " +1", "#ffd0bc");
            shake = 0.19;
            ctx.sfx("bad");
          }
          if (!incoming && missed && !gold) {
            pressure();
            overflow();
          }
        }
        drops.splice(i, 1);
      }
      if (ctx.over) return;
      if (settling) {
        if (!drops.length && (reload -= dt) <= 0) handoff();
        return;
      }
      if (mode === "local" && defending) {
        if (!incoming) {
          defending = sliding = false;
          takeTurn();
        }
        return;
      }
      if (mode === "duelo") {
        defend(dt);
        if (rival >= 20 && phase === "aim") {
          ctx.finish(true);
          return;
        }
      }
      if (wild >= 0 && (wildTime -= dt) <= 0) chooseWild(-1);
      if (reload > 0 && (reload -= dt) <= 0 && queued) fire(queued);
      if (mode === "torre" && time >= (minute + 1) * 60) {
        minute++;
        if (minute <= 4) {
          call(additions[minute - 1], true);
          next = minute + 2;
          flash(additions[minute - 1]);
          if (!boss) {
            const b = board.find((b) => b.r === 0 && !b.prison);
            if (b) b.k = minute + 2;
          }
        }
      }
      if (freeze > 0) freeze -= dt;
      if (!gold && freeze <= 0 && mode !== "cinco") {
        if (mode === "duelo" && wall < 0 && (attackIn -= dt) <= 0) {
          attackIn = 9 - rank;
          if (++turn % 3 === 0) sendWall();
          else {
            missed = 0;
            incoming = 3;
            for (let i = 0; i < 3; i++)
              drops.push({
                x: 180 + 180 * i,
                y: 265 - i * 33,
                k: rand(),
                bad: false,
                attack: true,
                mass: 3,
                vy: 0,
              });
            flash("↓ atrapa");
          }
        }
        if (boss) {
          spin += dt * (1.18 + (3 - core) * 0.52);
          gateTime += dt;
          if (spin >= Math.PI * 2) {
            spin -= Math.PI * 2;
            guard = (guard + 1) % palette();
            announce(now[guard]);
            if (phase === "aim") {
              spare = guard;
              swapped = false;
              flash("cambia · " + names[guard]);
            }
          }
          if (gateTime >= 13 && phase === "aim") {
            gateTime = 0;
            ctx.hurt(360, line);
            depth = 0;
            if (core > 1)
              for (let i = 2; i <= 6; i++)
                if (!board.some((b) => b.r === 4 && b.c === i))
                  add(4, i, guard);
          }
        } else {
          const old = Math.ceil(clock);
          clock -= dt;
          if (mode === "torre") {
            rain = Math.min(1, rain + dt / Math.max(4, 13 - 1.3 * minute));
            if (rain >= 1) clock = 0;
          }
          if (clock <= 0 && phase === "aim") {
            pressure();
            overflow();
          } else if (old !== Math.ceil(clock) && old <= 4 && old >= 2) {
            call([T.bubDown, T.pairCount1, T.pairCount2, T.bubThree][old - 1]);
            ctx.sfx("tick");
          }
        }
      }
      if (pattern >= 4 && mode !== "cinco" && !boss && phase === "aim") {
        if ((gust -= dt) <= 0) {
          gust = 6;
          wind = 0;
          gustSide *= -1;
          const left = gustSide < 0;
          call(
            pattern >= 8
              ? left
                ? T.bubLeft
                : T.bubRight
              : left
                ? T.windLeftH
                : T.windRightH,
          );
          flash(left ? "← viento" : "viento →");
        }
        if (gust < 4) wind = gustSide * (pattern >= 8 ? 630 : 340);
      } else if (boss) wind = 0;
      for (const b of board) position(b, time);
      if (phase === "fly") {
        accumulator += dt;
        while (accumulator >= stepTime && !shot.event) {
          advance(shot, true);
          accumulator -= stepTime;
        }
        if (shot.event) resolve();
      }
    }
    const dots = [3, 15],
      solid: number[] = [];
    const tiny = { size: 15, color: "#fff", stroke: "#08162d", sw: 4 };
    const bold = { size: 22, color: "#fff", stroke: "#08162d", sw: 5 },
      small = { ...bold, size: 18 },
      goldText = { ...bold, color: "#ffe995" };
    function circle(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      col: string,
      w = 3,
    ) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.arc(x, y, r, 0, 6.284);
      g.stroke();
    }
    function draw(g: CanvasRenderingContext2D) {
      scenery(g, ctx.t);
      horizon(g, ctx);
      g.save();
      if (shake > 0)
        g.translate(5 * Math.sin(85 * time), 4 * Math.cos(54 * time));
      g.fillStyle = "#071a39a6";
      g.fillRect(0, 233, 720, 530);
      if (mode === "ruta" && !boss) g.drawImage(relief, 0, 233);
      g.fillStyle = freeze > 0 ? "#7ce5ff" : "#b49062";
      g.fillRect(0, rowY(0) - 31, 720, 5);
      txt(
        g,
        score +
          " pts   " +
          (freeze > 0
            ? "❄ " + Math.ceil(freeze)
            : "↓ " +
              Math.max(0, Math.ceil(clock)) +
              " s · " +
              (budget - step) +
              " tiros"),
        360,
        208,
        bold,
      );
      if (boss) {
        if (core === 1) {
          // Unfold the wall and roof reflections so these beacons follow a moved cannon.
          const dy = Y + 375 - 2 * 240;
          const leftY = Y - ((x - 30) * dy) / (x + 300),
            rightY = Y - ((690 - x) * dy) / (1020 - x);
          circle(g, 31, leftY, 20, "#fff297", 5);
          circle(g, 689, rightY, 20, "#fff297", 5);
          txt(g, "↗", 31, leftY, goldText);
          txt(g, "↖", 689, rightY, goldText);
        }
        g.fillStyle = "#ffdb76";
        g.fillRect(145, 233, 430, 7);
        for (let n = 0; n < core; n++) {
          const r = 38 + n * 23;
          circle(g, 360, 375, r, COL[guard], 8);
          for (let i = 0; i < 6; i++) {
            const a = i * 1.047 + spin * (n % 2 ? -1 : 1);
            bub(g, 360 + r * Math.cos(a), 375 + r * Math.sin(a), guard, 0.83);
          }
        }
        bub(g, 360, 375, guard);
        txt(g, String(core), 360, 375, bold);
        txt(
          g,
          core === 1 ? "↑ techo ↘  " + names[guard] : names[guard],
          360,
          258,
          goldText,
        );
      }
      for (const b of board) {
        bub(g, b.x, b.y, b.k);
        if (b.armor) {
          circle(g, b.x, b.y, 29, b.armor === 2 ? "#cdedff" : "#ff7041", 6);
          txt(g, b.armor === 2 ? "II" : "ϟ", b.x, b.y, bold);
        } else if (b.prison) {
          g.fillStyle = "#1a173fbb";
          g.fillRect(b.x - 20, b.y - 17, 40, 34);
          for (let i = -1; i < 2; i++) {
            g.fillStyle = "#ffdf87";
            g.fillRect(b.x + i * 13 - 2, b.y - 19, 4, 38);
          }
        } else if (b.chain && fuse < 2) {
          circle(g, b.x, b.y, 29, "#ffd867", 4);
          txt(g, String(b.chain), b.x, b.y, bold);
        } else if (b.v >= 0) {
          g.drawImage(badges[b.v], b.x - 14, b.y - 27, 28, 28);
          txt(g, verbs[b.v], b.x, b.y + 11, tiny);
        }
      }
      if (joint && guideTime > 0 && board.includes(joint)) {
        g.globalAlpha = Math.min(1, guideTime);
        circle(g, joint.x, joint.y, 32, "#fff", 4);
        txt(g, "aquí", joint.x, joint.y, goldText);
        g.globalAlpha = 1;
      }
      if (mode === "duelo") {
        g.fillStyle = parry > 0 ? "#866591" : "#ffcd60";
        rr(g, cpu - 37, 231, 74, 14, 7);
        g.fill();
        for (const b of outbound) {
          if (b.wall) {
            g.fillStyle = "#ffcb62";
            g.fillRect(0, b.y, 720, 14);
          } else {
            circle(g, b.x, b.y, 14, COL[b.k], 7);
            txt(g, "↑", b.x, b.y, small);
          }
        }
      }
      if (wall >= 0) {
        g.fillStyle = "#1d2a4f";
        g.fillRect(0, 502, 720, 40);
        for (let i = 0; i < 13; i++) bub(g, i * 60, 525, i === 6 ? wall : gray);
        circle(g, 360, 525, 35 + 4 * Math.sin(ctx.t * 7), "#fff59a", 4);
        txt(g, "↓", 360, 480, goldText);
      }
      g.fillStyle = "#ff776e";
      for (let i = 0; i < 720; i += 26) g.fillRect(i, line, 14, 3);
      circle(g, ring, 603, 22, "#fff197");
      txt(g, "en el centro", ring, 640, small);
      for (const p of bursts) {
        bub(g, p.x, p.y, p.k, p.t * 2.5);
        circle(g, p.x, p.y, 30 + (0.37 - p.t) * 70, COL[p.k]);
      }
      drawFuse(g);
      for (const f of drops) {
        bub(g, f.x, f.y, f.k);
        if (f.bad || f.attack) txt(g, f.bad ? "ϟ" : "↓", f.x, f.y, bold);
        if (defending && f.attack && f.y >= 150 && f.y < Y - 52) {
          circle(g, f.x, Y, 50, "#ffe071", 4);
          circle(g, f.x, Y, 12 + (35 * (Y - f.y)) / Y, "#fff", 3);
        }
      }
      if (phase === "aim" && !settling && !defending && !passing) {
        g.strokeStyle = "#fff";
        g.lineWidth = 4;
        g.lineCap = "round";
        g.setLineDash(dots);
        g.beginPath();
        g.moveTo(x, Y);
        trace(guide, ctx.ptr, g);
        g.stroke();
        g.setLineDash(solid);
        if (guide.impact?.prison && !gold) {
          circle(g, guide.x, guide.y, 31, "#ff462b", 6);
          txt(g, "×", guide.x, guide.y, bold);
        } else if (!wind || guide.age <= 40 * stepTime)
          circle(g, guide.x, guide.y, 24, COL[loaded]);
      } else if (phase === "fly") {
        bub(g, shot.x, shot.y, shot.k);
        if (shot.bank)
          txt(g, banks[Math.min(3, shot.bank)], shot.x, shot.y, small);
      }
      g.restore();
      g.fillStyle = "#203966";
      rr(g, 133, 700, 542, 21, 10);
      g.fill();
      circle(g, x, Y, 41, gold ? "#ffd536" : queued ? "#fff" : "#90f8ef", 6);
      if (defending || settling) {
        g.strokeStyle = "#62fbd0";
        g.lineWidth = 9;
        g.beginPath();
        g.arc(x, Y - 6, 49, 0.08, Math.PI - 0.08);
        g.stroke();
        txt(g, "↓", x, Y, bold);
      } else {
        if (phase === "aim") bub(g, x, Y, wild >= 0 ? gray : loaded);
        txt(g, gold ? "oro" : wild >= 0 ? "?" : names[loaded], x, Y, small);
      }
      if (reload > 0) {
        g.beginPath();
        g.arc(x, Y, 47, -1.57, -1.57 + 6.28 * (1 - reload / 0.79));
        g.strokeStyle = "#fff";
        g.lineWidth = 4;
        g.stroke();
      }
      bub(g, 62, Y, spare, swapped ? 0.4 : 1);
      txt(g, swapped ? "✓" : "cambia", 62, 756, small);
      const info =
        mode === "local"
          ? "J" +
            (player + 1) +
            "   ·   " +
            points[0] +
            " : " +
            points[1] +
            "   / 12"
          : mode === "duelo"
            ? "VS " + rival + "/20"
            : mode === "cinco"
              ? "★ " + (5 - shots)
              : boss
                ? "portal " + core
                : mode === "torre"
                  ? "∞ " + minute + " m"
                  : Math.min(4, hits) + "/4 · " + shots + "/" + ctx.goal * 2;
      txt(g, info, 360, 753, bold);
      if (mode === "ruta" && !boss && !favor)
        txt(g, favorText, 360, 773, small);
      if (bannerTime > 0) txt(g, banner, 360, 569, goldText);
      else if (!shots) txt(g, "Junta 3  ·  " + (mode === "ruta" ? well.title : room), 360, 555, bold);
      if (wind) {
        const u = wind < 0 ? 108 : 612;
        g.fillStyle = "#ffbe48";
        g.beginPath();
        g.moveTo(u, 568);
        g.lineTo(u + Math.sign(wind) * 52, 557 + Math.sin(time * 11) * 5);
        g.lineTo(u, 543);
        g.fill();
      }
      if (wind)
        txt(
          g,
          (wind < 0 ? "◀ " : "") + "viento" + (wind > 0 ? " ▶" : ""),
          wind < 0 ? 76 : 644,
          585,
          small,
        );
      if (
        mode === "local" &&
        (settling || defending || passing || victoryTime > 0)
      ) {
        if (defending || settling) {
          card(g, 65, 785, 590, 129, { fill: "#0a263f", r: 23 });
          txt(
            g,
            defending
              ? "← Atrapa · " + incoming + " →"
              : drops.length
                ? "Atrapa · evita ϟ"
                : "J" + (player + 1) + "  →  J" + (2 - player),
            360,
            825,
            { ...bold, size: 32 },
          );
          txt(
            g,
            defending
              ? "Drag to block · misses score for your rival"
              : challenge
                ? "¡Avalancha!"
                : volley + " ↑",
            360,
            874,
            goldText,
          );
        }
      } else if (wild >= 0) {
        // Picture fallback for muted devices. Reveal the spelling only on help
        // or during the last two seconds, then show the correct word on a miss.
        bub(g, 175, 808, wild);
        txt(
          g,
          "comodín · " +
            (ctx.hintOn || wildTime < 2 ? names[wild] + " · " : "") +
            Math.ceil(wildTime),
          360,
          806,
          goldText,
        );
        for (let i = 0; i < palette(); i++) {
          const xx = ((i + 0.5) * 720) / palette();
          card(g, xx - 46, 842, 92, 70, { r: 20, fill: "#163454" });
          txt(g, names[i], xx, 877, small);
        }
      } else {
        if (!charge && ctx.progress < ctx.goal)
          for (let i = 0; i < 2; i++) {
            const w = rd.options[i],
              xx = i ? 570 : 150;
            card(g, xx - 80, 780, 160, 142, {
              r: 48,
              fill: "#fff",
              fill2: "#8cecfa",
              glow: w === rd.target && ctx.hintOn ? "#fb3" : undefined,
            });
            ctx.item(g, w, rd.mode, xx, 851, 81);
          }
        bub(g, 360, 843, next);
        txt(g, "sigue", 360, 793, small);
        txt(
          g,
          favorPower >= 0
            ? verbs[favorPower]
            : bonus >= 0
            ? verbs[bonus]
            : charge
              ? verbs[[0, 1, 2, 4, 3][Math.floor(shots / 2) % 5]] +
                " ×" +
                charge
              : "extra",
          360,
          902,
          goldText,
        );
      }
      if (mode === "local") {
        txt(
          g,
          defending
            ? "← Atrapa →"
            : wall >= 0
              ? "Cambia · centro"
              : "J" + (player + 1) + " · Junta 3",
          360,
          956,
          bold,
        );
        if (passing || victoryTime > 0) {
          g.fillStyle = "#021630ce";
          g.fillRect(0, 180, 720, 820);
          card(g, 66, 322, 588, 358, {
            r: 34,
            fill: "#12284a",
            fill2: "#184969",
          });
          const col = (passing ? player : winner) ? "#ffce63" : "#64fbd8";
          txt(
            g,
            "J1   " + points[0] + "     :     " + points[1] + "   J2",
            360,
            383,
            { ...bold, size: 35 },
          );
          txt(
            g,
            passing
              ? "Turno · J" + (player + 1)
              : winner === 2
                ? "Empate"
                : "★ J" + (winner + 1) + " gana",
            360,
            453,
            { ...bold, size: 46, color: col },
          );
          txt(
            g,
            passing
              ? challenge
                ? "Pared · rompe el centro"
                : reflect
                  ? "↙ Pared devuelta"
                  : volley
                    ? "← Atrapa " + volley + " →"
                    : "Junta 3 · 12 puntos"
              : "Juntos contra el guardián",
            360,
            519,
            goldText,
          );
          if (!passing) {
            for (let j = 0; j < 5; j++) {
              const u = 360 + (j - 2) * 82,
                v = 605 + 12 * Math.sin(ctx.t * 6 + j);
              bub(g, u, v, (j + Math.floor(ctx.t * 4)) % palette());
              txt(g, "★", u, v, bold);
            }
          } else {
            card(g, 159, 559, 402, 83, { r: 34, fill: col });
            txt(g, "Jugar ▶", 360, 601, { size: 32, color: "#092342" });
          }
        }
      } else if (!shots) {
        txt(g, "duelo", 90, 956, bold);
        txt(g, "torre ∞", 300, 956, bold);
        txt(g, "cinco ★", 494, 956, bold);
        card(g, 611, 932, 101, 47, { r: 18, fill: "#224672" });
        txt(g, "1 vs 1", 661, 956, goldText);
      } else if (
        mode === "torre" &&
        shots >= ctx.goal * 2 &&
        hits >= 4 &&
        !boss
      )
        txt(g, "salir ✓", 360, 956, bold);
      else
        txt(
          g,
          boss
            ? "↑ " + names[guard]
            : prisoner
              ? "libera · bajo rojo"
              : fuse === 1
                ? "2 azul"
                : room + " · " + free + "/8",
          360,
          956,
          small,
        );
    }
    function slide(p: Point) {
      x = Math.min(662, Math.max(151, p.x));
    }
    function choose() {
      let best = { x: 360, y: 340 },
        max = -Infinity;
      for (let i = 0; i < 161; i++) {
        const a = -3.02 + (i * 2.9) / 160,
          dist = Math.min(
            310,
            (Math.cos(a) < 0 ? x - 16 : 704 - x) /
              Math.max(0.01, Math.abs(Math.cos(a))),
          );
        const p = { x: x + dist * Math.cos(a), y: Y + dist * Math.sin(a) };
        if (p.y > 655 && p.x < 130) continue;
        trace(probe, p);
        const b = probe.impact;
        const value =
          prisoner && probe.x < 330
            ? -2000
            : probe.event === "core"
              ? core > 1 || probe.roof
                ? 10000
                : -100
              : probe.event === "wall"
                ? -Math.abs(probe.x - 360)
                : b
                  ? (b.prison ? -800 : 0) +
                    (b.k === loaded ? 300 : 0) +
                    (b.chain === fuse + 1 ? 50 : 0) +
                    b.y / 4 -
                    probe.bank * 10 -
                    (boss ? Math.abs(b.x - 360) : 0)
                  : 0;
        if (value > max) {
          max = value;
          best = p;
        }
      }
      return best;
    }
    return {
      draw,
      update,
      destroy() {
        for (const name of touchEvents) canvas?.removeEventListener(name, remember, true);
        if (typeof window !== "undefined") window.removeEventListener("resize", cancelTouch);
        offInput();
        winch.close();
      },
      down(p) {
        const id = pointer();
        if (id >= 0 && owner >= 0 && owner !== id) return;
        winch.arm();
        if (ctx.over || spark || victoryTime > 0) return;
        if (passing) {
          if (p.x >= 140 && p.x <= 580 && p.y >= 535 && p.y <= 665) ready();
          return;
        }
        if (settling || defending) {
          if (p.y >= 550) {
            owner = id;
            sliding = true;
            slide(p);
          }
          return;
        }
        if (p.y > 929) {
          if (!shots && mode !== "local" && phase === "aim") {
            drops.length = outbound.length = 0;
            incoming = turn = missed = rival = 0;
            attackIn = 8;
            minute = 0;
            wall = -1;
            returning = false;
            gold = false;
            step = 0;
            clock = 17;
            rescue = true;
            time = 0;
            gust = 0;
            mode =
              p.x < 240
                ? "duelo"
                : p.x < 410
                  ? "torre"
                  : p.x < 610
                    ? "cinco"
                    : "local";
            speech.length = 0;
            form();
            loaded = mode === "cinco" ? 0 : pick();
            next = mode === "cinco" ? 1 : pick();
            spare = pick();
            if (mode === "cinco") call(names[loaded]);
            else announce(names[loaded]);
            if (mode === "local") localStart();
            else flash(mode);
            ctx.sfx("flip");
          } else if (
            mode === "torre" &&
            shots >= ctx.goal * 2 &&
            hits >= 4 &&
            !boss &&
            Math.abs(p.x - 360) < 110
          )
            ctx.finish(true);
          return;
        }
        if (phase === "aim" && p.y >= 774) {
          if (wild >= 0) {
            if (p.y >= 831 && p.y <= 929) {
              const option = Math.floor((p.x * palette()) / 720);
              if (
                option >= 0 &&
                option < palette() &&
                Math.abs(p.x - ((option + 0.5) * 720) / palette()) <
                  Math.min(60, 360 / palette())
              )
                chooseWild(option);
            }
          } else if (
            !charge &&
            ctx.progress < ctx.goal &&
            Math.abs(p.x - 360) > 110
          ) {
            const i = p.x < 360 ? 0 : 1,
              ok = rd.options[i] === rd.target;
            ctx.answer(ok, i ? 570 : 150, 851, rd.target);
            if (ok) {
              pendingWord = false;
              charge = 2;
              clock = Math.min(22, clock + 3);
            }
          }
          return;
        }
        if (p.y > 655 && p.y < 774 && p.x < 130) {
          if (phase === "aim" && !swapped && wild < 0) {
            queued = undefined;
            [loaded, spare] = [spare, loaded];
            swapped = true;
            announce(names[loaded]);
            ctx.sfx("flip");
          }
          return;
        }
        if (p.y >= 687 && p.y < 774 && p.x >= 130) {
          owner = id;
          sliding = true;
          slide(p);
          return;
        }
        if (phase === "aim" && p.y < 687) {
          owner = id;
          aiming = true;
        }
      },
      move(p) {
        const id = pointer();
        if (id >= 0 && owner >= 0 && owner !== id) return;
        if (sliding) slide(p);
      },
      up(p) {
        const id = pointer();
        if (id >= 0 && owner >= 0 && owner !== id) return;
        if (id >= 0 && event?.type === "pointercancel") {
          cancelTouch();
          return;
        }
        owner = -1;
        if (sliding) {
          sliding = false;
          return;
        }
        if (aiming) {
          aiming = false;
          fire(p);
        }
      },
      hint() {
        guideTime = 4;
        ctx.sfx("flip");
      },
      dbg: () => ({
        player,
        passing,
        settling,
        defending,
        incoming,
        volley,
        points,
        winner,
        challenge,
        reflect,
        gapText:
          mode === "local"
            ? "J1 " + points[0] + " · J2 " + points[1] + " / 12"
            : boss
              ? "portal ×" + core
              : Math.max(0, 4 - hits) + " groups · " + shots + " shots used",
        phase,
        mode,
        shots,
        stage,
        reload,
        hits,
        rows: board.length,
        target: rd.target.es,
        answer: rd.options.indexOf(rd.target),
        x,
        loaded,
        next,
        spare,
        charge,
        favor,
        loose,
        trial: well.shot,
        score,
        bank: shot.bank,
        thread: shot.thread,
        through: shot.through,
        roof: shot.roof,
        wind,
        clock,
        step,
        depth,
        freeze,
        gold,
        wild,
        fuse,
        burning: spark?.next,
        prisoner,
        caught,
        damage,
        drops: drops.length,
        wall,
        rival,
        canceled,
        returned,
        boss,
        core,
        guard,
        minute,
        won,
        board,
        joint,
        guide: { x: guide.x, y: guide.y, bank: guide.bank },
        impact: { x: shot.x, y: shot.y },
      }),
      solve() {
        if (passing) return { x: 360, y: 601 };
        if (settling || defending || victoryTime > 0) return;
        if (wall >= 0 && loaded !== wall && spare === wall && !swapped)
          return { x: 62, y: Y };
        if (phase !== "aim") return;
        if (boss && loaded !== guard && spare === guard && !swapped)
          return { x: 62, y: Y };
        if (wild >= 0) return { x: ((wild + 0.5) * 720) / palette(), y: 875 };
        if (!charge && ctx.progress < ctx.goal)
          return { x: rd.options[0] === rd.target ? 150 : 570, y: 850 };
        if (reload <= 0) return choose();
      },
    };
  },
});
