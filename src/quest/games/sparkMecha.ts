import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { sparkNeighbor, sparkRays } from "./sparkGrid";
import { wordCards } from "./wordCards";

export const mechaOrders = [
  "Take the named tool, then blast the first fuse from behind cover.",
  "Link a planted spark and a thrown spark to open the twin relays.",
  "Blast three exposed shutters, then outrun the collapsing gallery.",
] as const;

export type SparkKit = {
  range: number;
  capacity: number;
  shield: boolean;
  remote: boolean;
  glove: boolean;
};

type Spark = { cell: number; fuse: number; thrown: boolean };
type Result = "none" | "wrong" | "hurt" | "strike";
const count = 81;
const dirs = ["left", "up", "down", "right"] as const;
const keys = ["←", "↑", "↓", "→", "REMOTO", "CHISPA"];
const stepTime = 0.147;
const X = (cell: number) => 64 + (cell % 9) * 74;
const Y = (cell: number) => 298 + Math.floor(cell / 9) * 65;
const col = (cell: number) => cell % 9;
const row = (cell: number) => Math.floor(cell / 9);
const start = [76, 72, 80] as const;
const cards = [
  [64, 67, 70],
  [54, 67, 70],
  [64, 67, 70],
] as const;
const steel = [
  [10, 12, 14, 16, 28, 30, 32, 34, 46, 52, 62, 74, 78],
  [10, 14, 16, 28, 30, 32, 34, 46, 48, 62, 74, 78],
  [10, 12, 14, 16, 28, 34, 46, 52, 63, 71, 73, 77],
] as const;
const crates = [
  [21, 23, 29, 33, 38, 42],
  [18, 20, 24, 26, 38, 42],
  [18, 24, 26, 39, 43, 49, 57],
] as const;
const shutters = [29, 33, 22] as const;
const approach = [47, 51, 40] as const;
const retreat = [55, 61, 50] as const;
const exit = 80;
const flareColors = ["#ffd275", "#76e9ff", "#f690eb"] as const;
const foundryColors = ["#332342", "#193147", "#441f3b"] as const;
const beamLead = [1.29, 1.16, 1.04] as const;
const beamCycle = [5.4, 4.9, 4.42] as const;

function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  width = 680,
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.fillText(text, x, y, width);
}

export function sparkMecha(c: GameCtx) {
  const stock = arenaWords(c);
  const drawCard = wordCards(c);
  const words: Word[] = [];
  const walls = new Uint8Array(count);
  const flame = new Float32Array(count);
  const sparks: Spark[] = Array.from({ length: 4 }, () => ({
    cell: -1,
    fuse: 0,
    thrown: false,
  }));
  const flood = new Int16Array(count);
  const first = new Int8Array(count);
  const point = { x: X(start[0]), y: Y(start[0]) };
  let kit: SparkKit | undefined;
  let phase = 0,
    index = 0,
    time = 0,
    pos = start[0] as number,
    from = pos,
    walk = 0;
  let range = 2,
    capacity = 2,
    shield = 0,
    remote = false,
    glove = false,
    safety = 0;
  let face = 3,
    steer = -1,
    request = -1,
    destination = -1,
    touchSteer = -1,
    touchSpark = -1;
  let charged = false,
    objective = 0,
    wrongTile = -1,
    call = false,
    callVersion = 0,
    callWait = 0;
  let word = 0,
    ringTime = 0,
    prompt = "",
    promptTime = 0;
  let heat = 0,
    shots = 0,
    wave = 0,
    waveMask = 0,
    waveThrown = false,
    recovering = 0;
  let nextBeam = 0,
    beamTime = 0,
    beamLine = 0,
    beamAxis = 0,
    beamStep = 0;
  let escapeStart = -1,
    done = false,
    doneResult: Result = "none";
  let broken = 0,
    chains = 0,
    thrown = 0,
    bad = 0,
    hits = 0,
    gates = 0;
  let refill = 0,
    inputLock = 0,
    hintOn = 0;
  const currentTool = () => words[word];
  const currentCards = (): readonly number[] => cards[phase];
  const waitFuse = () => (phase === 1 ? 2.66 : 1.86);
  const opened = (at: number) => (at + objective * 1.14) % 5.8 < 3.35;
  const onBeam = (p: number) => (beamAxis ? row(p) : col(p)) === beamLine;
  const collapse = () =>
    escapeStart < 0 ? -1 : Math.floor((time - escapeStart - 1.3) / 0.85);
  const inCollapse = (p: number) => escapeStart >= 0 && col(p) <= collapse();
  function sparkAt(p: number) {
    for (let i = 0; i < sparks.length; i++) if (sparks[i].cell === p) return i;
    return -1;
  }
  const blocked = (p: number) => p < 0 || walls[p] > 0 || sparkAt(p) >= 0;
  const toolAt = (p: number) =>
    !charged && refill <= 0 && currentCards().indexOf(p) >= 0;
  const dangerous = (p: number) =>
    flame[p] > 0 || inCollapse(p) || (beamTime < 0 && onBeam(p));

  function tell(text: string, seconds = 1.35) {
    prompt = text;
    promptTime = seconds;
  }

  function ask(change: boolean) {
    if (change) {
      const size = stock.deal(words, index + objective * 2);
      word = (index + objective + phase) % Math.max(1, size);
    }
    callVersion++;
    call = !!currentTool();
    callWait = 2.5;
  }

  function closeCall(token: number) {
    if (token === callVersion) callWait = Math.min(callWait, 0.36);
  }

  function reset(chapter: number, next: number, earned: boolean) {
    phase = chapter;
    index = next;
    time = walk = recovering = objective = inputLock = ringTime = 0;
    escapeStart = -1;
    wrongTile = -1;
    done = charged = false;
    doneResult = "none";
    face = 1;
    from = pos = start[phase];
    walls.fill(0);
    flame.fill(0);
    for (const p of steel[phase]) walls[p] = 1;
    for (const p of crates[phase]) walls[p] = 2;
    for (const s of sparks) s.cell = -1;
    range = phase ? 3 : Math.max(2, Math.min(4, kit?.range ?? 2));
    capacity = Math.max(2, Math.min(4, kit?.capacity ?? 2));
    remote = !!kit?.remote;
    glove = phase > 0 || !!kit?.glove;
    if (!phase) shield = Number(earned || !!kit?.shield);
    nextBeam = phase === 0 ? 5.3 : 5.9;
    beamTime = beamStep = 0;
    safety = 1.25;
    refill = 0;
    cancel();
    ask(true);
    promptTime = 0;
  }

  function queueStep(direction: number) {
    destination = -1;
    request = direction;
  }

  function cancel() {
    steer = request = destination = touchSteer = touchSpark = -1;
  }

  function dir(direction: Dir) {
    queueStep(dirs.indexOf(direction));
  }

  function aim(p: Pt) {
    if (p.y >= 875) {
      if (p.x >= 560) fire();
      else if (p.x >= 440) trigger();
      else {
        queueStep(Math.floor(p.x / 110));
        steer = request;
      }
      return;
    }
    const x = Math.round((p.x - X(0)) / 74);
    const y = Math.round((p.y - Y(0)) / 65);
    if (x >= 0 && x < 9 && y >= 0 && y < 9) {
      destination = y * 9 + x;
      steer = request = -1;
    }
  }

  function up() {
    steer = -1;
  }

  function nextStep(goal: number) {
    // The route preview and the bot use the same walkable, safe tiles as tap-to-move.
    if (pos === goal) return -1;
    first.fill(-1);
    first[pos] = 4;
    flood[0] = pos;
    let n = 1;
    for (let i = 0; i < n; i++) {
      const cell = flood[i];
      for (let d = 0; d < dirs.length; d++) {
        const tile = sparkNeighbor(cell, d);
        if (
          blocked(tile) ||
          first[tile] >= 0 ||
          dangerous(tile) ||
          (tile !== goal && toolAt(tile))
        )
          continue;
        const move = i === 0 ? d : first[cell];
        if (tile === goal) return move;
        first[tile] = move;
        flood[n++] = tile;
      }
    }
    return -1;
  }

  function navigate() {
    let direction = request;
    for (let i = 0; i < dirs.length; i++)
      if (c.held(dirs[i])) {
        direction = i;
        break;
      }
    if (direction < 0)
      direction =
        steer >= 0 ? steer : destination >= 0 ? nextStep(destination) : -1;
    request = -1;
    if (direction < 0) return;
    face = direction;
    const tile = sparkNeighbor(pos, direction);
    if (blocked(tile)) return;
    from = pos;
    pos = tile;
    walk = stepTime;
    if (pos !== wrongTile) wrongTile = -1;
  }

  function throwSpark(seed: Spark) {
    if (!glove || (phase === 1 && !charged)) return;
    const near = sparkNeighbor(pos, face);
    const end = near < 0 ? -1 : sparkNeighbor(near, face);
    if (blocked(end)) {
      tell("Find a clear landing", 0.9);
      return;
    }
    seed.cell = end;
    seed.thrown = true;
    seed.fuse = Math.max(0.75, seed.fuse);
    thrown++;
    inputLock = 0.18;
    c.fx.burst(X(end), Y(end), "#ffdc82", 21);
    c.sfx("jump");
  }

  function fire() {
    if (done || recovering > 0 || walk > 0.09 || inputLock) return;
    const present = sparkAt(pos);
    if (present >= 0) {
      throwSpark(sparks[present]);
      return;
    }
    let live = 0,
      empty: Spark | undefined;
    for (const s of sparks) {
      if (s.cell >= 0) live++;
      else empty ??= s;
    }
    if (!empty || live >= capacity) return;
    empty.cell = pos;
    empty.fuse = waitFuse();
    empty.thrown = false;
    inputLock = 0.16;
    c.sfx("tick");
  }

  function trigger() {
    if (!remote || done || inputLock > 0) return;
    for (const s of sparks) if (s.cell >= 0 && s.cell !== pos) s.fuse = 0;
    inputLock = 0.2;
  }

  function collect() {
    if (charged || refill > 0 || pos === wrongTile || callWait > 0) return;
    const slot = currentCards().indexOf(pos);
    if (slot < 0) return;
    if (slot !== word) {
      wrongTile = pos;
      bad++;
      ask(false);
      tell("Era " + (currentTool()?.es ?? ""), 1.35);
      damage(true);
      return;
    }
    charged = true;
    range = Math.max(range, phase ? 3 : 2);
    if (phase > 0) remote = true;
    if (phase === 2 && objective === 0) range = Math.min(4, range + 1);
    ringTime = 0.75;
    if (phase === 0) shield = Math.max(1, shield);
    c.extraCoins++;
    c.fx.burst(X(pos), Y(pos), "#83ffe7", 76);
    c.fx.burst(X(pos), Y(pos), "#fff1a1", 32);
    c.sfx("win");
    tell(
      phase === 1
        ? "Guante · Lanzamiento ×2"
        : phase === 2
          ? "Detonador activo"
          : "Escudo +1",
    );
  }

  function damage(wrong = false) {
    if (done || (!wrong && safety > 0)) return;
    const x = X(pos),
      y = Y(pos);
    point.x = x;
    point.y = y;
    safety = 1.2;
    c.fx.burst(x, y, "#ff747d", wrong ? 53 : 62);
    c.sfx("bad");
    if (!wrong && shield > 0) {
      shield--;
      tell("Escudo roto");
      return;
    }
    doneResult = wrong ? "wrong" : "hurt";
    if (!wrong) {
      recovering = 0.42;
      from = pos = escapeStart < 0 ? start[phase] : 68;
      if (escapeStart >= 0) escapeStart = time;
      cancel();
      walk = 0;
    }
  }

  function finish(at: number) {
    point.x = X(at);
    point.y = Y(at);
    doneResult = "strike";
    done = true;
  }

  function burst(s: Spark) {
    const p = s.cell;
    const flying = s.thrown;
    s.cell = -1;
    wave++;
    waveThrown ||= flying;
    shots++;
    c.fx.burst(X(p), Y(p), "#ffc658", 50);
    c.fx.burst(X(p), Y(p), "#fff3ad", 20);
    sparkRays(walls, p, range, ignite);
  }

  function ignite(tile: number) {
    flame[tile] = 0.54;
    if (walls[tile] === 2) {
      walls[tile] = 0;
      broken++;
      c.fx.burst(X(tile), Y(tile), "#b46d51", 18);
    }
    if (tile === 40) waveMask |= 1;
    if (tile === 43) waveMask |= 2;
    if (phase === 2 && tile === shutters[objective]) waveMask |= 4;
    for (const next of sparks) if (next.cell === tile) burst(next);
  }

  function igniteSeeds(dt: number) {
    for (const s of sparks) {
      if (s.cell < 0 || (s.fuse -= dt) > 0) continue;
      wave = waveMask = 0;
      waveThrown = false;
      burst(s);
      c.sfx("pop");
      heat = 0.42;
      if (wave > 1) {
        chains++;
        c.extraCoins += wave;
        tell("Reacción en cadena  ×" + wave);
        c.fx.confetti(560);
      }
      if (!charged || escapeStart >= 0) continue;
      if (phase === 0 && waveMask & 1) {
        gates++;
        finish(40);
        return;
      }
      if (phase === 1 && wave > 1 && waveThrown && (waveMask & 3) === 3) {
        gates++;
        finish(43);
        return;
      }
      if (phase !== 2 || !(waveMask & 4)) continue;
      if (!opened(time)) {
        c.fx.burst(
          X(shutters[objective]),
          Y(shutters[objective]),
          "#6ad3ff",
          32,
        );
        tell("Blindaje cerrado · espera la abertura");
        continue;
      }
      const p = shutters[objective++];
      hits++;
      c.fx.burst(X(p), Y(p), "#faff9a", 87);
      c.fx.burst(X(p), Y(p), "#fc7edc", 65);
      c.fx.confetti(650);
      c.sfx("win");
      safety = Math.max(safety, 0.75);
      if (objective === shutters.length) {
        gates++;
        escapeStart = time;
        charged = false;
        callVersion++;
        call = false;
        beamTime = 0;
        flame.fill(0);
        for (const spark of sparks) spark.cell = -1;
        tell("¡Corre!  ·  Sal por la compuerta", 2.8);
        return;
      }
      charged = false;
      refill = 0.45;
      tell("Placa destruida  " + objective + "/3");
    }
  }

  function aimBeam(dt: number) {
    if (escapeStart >= 0) return;
    if (beamTime > 0) {
      beamTime -= dt;
      if (beamTime <= 0) {
        beamTime = -0.47;
        heat = 0.26;
        c.sfx("pop");
      }
      return;
    }
    if (beamTime < 0) {
      beamTime = Math.min(0, beamTime + dt);
      return;
    }
    if (time < nextBeam || !charged) return;
    beamAxis = (beamStep++ + phase) & 1;
    beamLine = beamAxis ? row(pos) : col(pos);
    beamTime = beamLead[phase];
    nextBeam = time + beamCycle[phase];
    c.sfx("tick");
  }

  function step(dt: number): Result {
    doneResult = "none";
    if (done) return "none";
    time += dt;
    walk = Math.max(0, walk - dt);
    safety = Math.max(0, safety - dt);
    inputLock = Math.max(0, inputLock - dt);
    callWait = Math.max(0, callWait - dt);
    heat = Math.max(0, heat - dt);
    ringTime = Math.max(0, ringTime - dt);
    hintOn = Math.max(0, hintOn - dt);
    promptTime = Math.max(0, promptTime - dt);
    if (refill > 0 && (refill -= dt) <= 0) ask(true);
    if (recovering > 0) recovering = Math.max(0, recovering - dt);
    for (let i = 0; i < count; i++) if (flame[i] > 0) flame[i] -= dt;
    igniteSeeds(dt);
    if (done) return "strike";
    aimBeam(dt);
    if (recovering > 0) return "none";
    if (dangerous(pos)) damage();
    if (doneResult !== "none") return doneResult;
    if (escapeStart >= 0) {
      if (pos === exit) {
        finish(exit);
        return "strike";
      }
    } else collect();
    if (doneResult === "none" && walk === 0) navigate();
    return doneResult;
  }

  function guide() {
    if (done || recovering || walk || inputLock) return;
    if (escapeStart >= 0) {
      destination = exit;
      return;
    }
    if (beamTime > 0 && beamTime < 0.5 && onBeam(pos)) {
      for (let d = 0; d < dirs.length; d++) {
        const next = sparkNeighbor(pos, d);
        if (
          !blocked(next) &&
          !onBeam(next) &&
          !toolAt(next) &&
          !dangerous(next)
        ) {
          queueStep(d);
          return;
        }
      }
    }
    if (!charged) {
      if (refill <= 0) destination = currentCards()[word];
      return;
    }
    const live = sparks.some((s) => s.cell >= 0);
    if (phase === 1) {
      if (sparkAt(49) >= 0) destination = 55;
      else if (sparkAt(52) < 0) {
        if (live) destination = 55;
        else if (pos !== 52) destination = 52;
        else fire();
      } else if (pos !== 47) destination = 47;
      else if (sparkAt(47) < 0) fire();
      else if (face !== 3) queueStep(3);
      else fire();
      return;
    }
    const spot = phase === 0 ? 58 : approach[objective];
    const refuge = phase === 0 ? 68 : retreat[objective];
    if (live) destination = refuge;
    else if (pos !== spot) destination = spot;
    else if (phase === 0 || opened(time + waitFuse() + 0.07)) fire();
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
      const owned = id === touchSteer || id === touchSpark;
      if (!live() && !owned) return;
      if (event.type === "pointerdown" || event.type === "pointermove") {
        const box = surface.getBoundingClientRect();
        const x = ((event.clientX - box.left) * 720) / box.width;
        const y = ((event.clientY - box.top) * 1000) / box.height;
        if (event.type === "pointerdown" && live()) {
          if (y >= 875 && x >= 440 && touchSpark < 0) {
            touchSpark = id;
            surface.setPointerCapture(id);
            aim({ x, y });
          } else if (touchSteer < 0 && (x < 440 || y < 875)) {
            touchSteer = id;
            surface.setPointerCapture(id);
            aim({ x, y });
          }
        } else if (id === touchSteer && y >= 875 && x < 440) {
          aim({ x, y });
        }
      } else {
        if (id === touchSteer) {
          touchSteer = -1;
          up();
        }
        if (id === touchSpark) touchSpark = -1;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    for (const name of events) surface.addEventListener(name, touch, true);
    return () => {
      for (const name of events) surface.removeEventListener(name, touch, true);
      cancel();
    };
  }

  function furnace(g: G, reduced: boolean) {
    const cowl = flareColors[phase];
    const travel = reduced ? 0 : Math.sin(time * 1.7);
    const x = 360 + travel * 50;
    const y = 270 + travel * 8;
    const tremor = heat ? Math.sin(time * 74) * heat * 9 : 0;
    oval(g, x, y + 56, 118, 26, "#07091cbf");
    for (let direction = -1; direction <= 1; direction += 2) {
      const elbow = x + direction * (81 + travel * 10);
      const end = x + direction * (132 + travel * 26);
      line(g, x + direction * 47, y - 5, elbow, y + 29, "#492046", 31);
      line(g, elbow, y + 29, end, y + 51, "#751d52", 24);
      line(g, elbow, y + 21, end, y + 44, cowl, 4);
      oval(g, elbow, y + 30, 12, 11, "#351334");
      ring(g, elbow, y + 30, 8, "#ffcb7a", 3);
      line(g, end - 9, y + 48, end, y + 36, "#ffc478", 6);
      line(g, end + 9, y + 48, end, y + 36, "#ffc478", 6);
    }
    g.save();
    g.translate(x + tremor, y);
    g.fillStyle = "#a13b62";
    g.beginPath();
    g.moveTo(-58, -25);
    g.lineTo(-33, -55);
    g.lineTo(36, -55);
    g.lineTo(66, -16);
    g.lineTo(49, 38);
    g.lineTo(0, 59);
    g.lineTo(-49, 38);
    g.closePath();
    g.fill();
    slab(g, -44, -32, 88, 69, "#28203a", 18);
    oval(g, 0, 5, 27, 27, escapeStart >= 0 ? "#45263c" : "#fa7653");
    ring(g, 0, 5, 28 + travel * 3, cowl, 4);
    oval(
      g,
      0,
      5,
      16 + travel * 4,
      21,
      escapeStart >= 0 ? "#fa725c" : "#ffd288",
    );
    line(g, -24, -44, -19, -66, "#ff784e", 6);
    line(g, 24, -44, 19, -66, "#ff784e", 6);
    g.restore();
  }

  function plate(
    g: G,
    cell: number,
    lit: boolean,
    exposed: boolean,
    tint: string,
  ) {
    const x = X(cell),
      y = Y(cell);
    slab(g, x - 24, y - 24, 48, 49, "#20192f", 8);
    ring(g, x, y, 20 + Math.sin(time * 7) * 2, lit ? tint : "#947490", 4);
    line(g, x - 13, y + 12, x + 13, y - 12, lit ? tint : "#706682", 4);
    if (!exposed) slab(g, x - 18, y - 9, 36, 18, "#533d62", 5);
    else oval(g, x, y, 8, 8, lit ? "#fff3c4" : "#cc8d87");
  }

  function markPad(g: G, cell: number, caption: string, tint: string) {
    const x = X(cell),
      y = Y(cell);
    slab(g, x - 29, y - 22, 58, 45, "#0f142caf", 7);
    ring(g, x, y, 18, tint, 3);
    label(g, caption, x, y + 1, 17, tint, 51);
  }

  function paint(
    g: G,
    title: string,
    opening: boolean,
    won: boolean,
    reduced: boolean,
  ) {
    const tint = flareColors[phase];
    g.fillStyle = "#140c24";
    g.fillRect(0, 184, 720, 816);
    g.fillStyle = foundryColors[phase];
    g.fillRect(0, 245, 720, 626);
    for (let k = 0; k < count; k++) {
      const x = X(k),
        y = Y(k);
      slab(
        g,
        x - 36,
        y - 31,
        72,
        62,
        (col(k) + row(k)) % 2 ? "#241930" : "#2d1e39",
        5,
      );
      if (escapeStart >= 0 && inCollapse(k)) {
        slab(g, x - 36, y - 31, 72, 62, "#0d0817", 5);
        line(g, x - 28, y - 17, x + 22, y + 20, "#d45453", 4);
      } else if (beamTime && onBeam(k)) {
        slab(
          g,
          x - 35,
          y - 30,
          70,
          60,
          beamTime > 0 ? "#eda45049" : "#ff6b4abd",
          7,
        );
        if (beamTime > 0) line(g, x - 17, y + 16, x + 17, y - 16, "#ffc983", 3);
      }
      if (walls[k] === 1) {
        slab(g, x - 31, y - 25, 62, 60, "#110e24", 9);
        slab(g, x - 29, y - 28, 58, 42, "#53405e", 8);
        slab(g, x - 27, y - 28, 54, 16, "#846581", 7);
        line(g, x - 22, y + 9, x + 24, y + 9, "#392942", 4);
        oval(g, x - 19, y - 12, 3, 3, "#fdbb86");
        oval(g, x + 19, y - 12, 3, 3, "#fdbb86");
      } else if (walls[k] === 2) {
        slab(g, x - 28, y - 26, 56, 53, "#563228", 9);
        slab(g, x - 24, y - 26, 48, 36, "#a7613f", 7);
        line(g, x - 22, y + 13, x + 22, y - 20, "#e8a664", 7);
        line(g, x - 15, y - 24, x - 15, y + 22, "#523144", 3);
      }
      if (flame[k] > 0) {
        const opacity = Math.min(1, flame[k] * 2.8);
        g.globalAlpha = opacity;
        slab(g, x - 34, y - 29, 68, 56, "#ff6e3c", 11);
        oval(g, x, y, 28, 21, "#ffba54");
        oval(g, x - 5, y - 4, 16, 15, "#fff5b9");
        g.globalAlpha = 1;
      }
    }
    if (phase === 0) plate(g, 40, charged, charged, tint);
    if (phase === 1) {
      line(g, X(40), Y(40) - 18, X(43), Y(43) - 18, "#754d8c", 4);
      plate(g, 40, charged, charged, tint);
      plate(g, 43, charged, charged, tint);
    }
    if (phase === 2)
      for (let i = objective; i < shutters.length; i++)
        plate(
          g,
          shutters[i],
          i === objective && charged,
          i === objective && opened(time),
          tint,
        );
    if (charged && escapeStart < 0) {
      const color = "#ffdb90";
      if (phase === 1) {
        markPad(g, 52, "A", color);
        markPad(g, 47, "B →", "#8ff4ff");
        line(g, X(47) + 31, Y(47) - 12, X(49) - 10, Y(49) - 12, "#8ff4ff", 3);
      } else markPad(g, phase === 0 ? 58 : approach[objective], "✦", color);
    }
    if (escapeStart >= 0) {
      slab(g, X(exit) - 28, Y(exit) - 28, 56, 56, "#207f73", 9);
      ring(g, X(exit), Y(exit), 21, "#aaffd1", 4);
      label(g, "SAL", X(exit), Y(exit), 15, "#ebfff0");
    }
    for (const spark of sparks)
      if (spark.cell >= 0) {
        const x = X(spark.cell),
          y = Y(spark.cell);
        oval(g, x, y + 15, 21, 9, "#090618");
        oval(g, x, y, 20, 18, "#502949");
        oval(g, x - 6, y - 6, 8, 6, "#91566a");
        ring(
          g,
          x,
          y,
          21 + Math.sin(spark.fuse * 23) * 2,
          spark.thrown ? "#69f5ff" : "#ffc96d",
          3,
        );
        line(g, x, y - 14, x + 11, y - 23, "#ffdb93", 4);
        oval(g, x + 11, y - 23, 4, 4, "#fff5b2");
      }
    if (!charged && refill <= 0 && escapeStart < 0)
      for (let i = 0; i < currentCards().length; i++) {
        const p = currentCards()[i],
          x = X(p),
          y = Y(p);
        slab(
          g,
          x - 27,
          y - 24,
          54,
          54,
          wrongTile === p ? "#ad4150" : "#322147",
          8,
        );
        if (hintOn > 0 && i === word) ring(g, x, y, 27, "#f9df83", 3);
        if (words[i]) drawCard(g, words[i], "w2p", x, y - 1, 37, 0);
      }
    const progress = 1 - walk / stepTime;
    const px = X(from) + (X(pos) - X(from)) * progress;
    const py = Y(from) + (Y(pos) - Y(from)) * progress;
    oval(g, px, py + 17, 23, 8, "#0a071b9c");
    runner(g, px, py + 18, time * 2, "#42d6bb");
    if (shield || ringTime > 0)
      ring(g, px, py - 3, 24 + ringTime * 7, "#8bffea", 3);
    furnace(g, reduced);
    glass(g, 24, 185, 672, 66, tint);
    label(
      g,
      "MECHA DE CONTIENDA  ·  " + (phase + 1) + "/3",
      360,
      208,
      23,
      tint,
    );
    label(
      g,
      "Escudo " +
        shield +
        "   ·   Chispas " +
        capacity +
        "   ·   Alcance " +
        range,
      360,
      238,
      17,
      "#ffebbd",
    );
    if (escapeStart >= 0)
      label(g, "¡CORRE!  →  SALIDA", 360, 848, 24, "#afffe1");
    else if (promptTime > 0) label(g, prompt, 360, 848, 21, "#fff0bc");
    else if (!charged)
      label(g, "Busca  ·  " + (currentTool()?.es ?? ""), 360, 848, 24, tint);
    else if (beamTime > 0)
      label(g, "¡FUEGO!  ·  Sal de la línea", 360, 848, 23, "#ffd998");
    else if (phase === 1)
      label(
        g,
        "Planta en A · lanza desde B hacia el pilar",
        360,
        848,
        20,
        "#ebf8ff",
      );
    else if (phase === 2)
      label(
        g,
        "Blindaje  ·  " +
          objective +
          "/3  ·  " +
          (opened(time) ? "Abierto" : "Cerrado"),
        360,
        848,
        22,
        tint,
      );
    else label(g, "Rompe el fusible dorado", 360, 848, 22, tint);
    for (let i = 0; i < keys.length; i++) {
      const x = i < 4 ? i * 110 + 5 : i === 4 ? 445 : 565;
      const width = i < 4 ? 100 : i === 4 ? 110 : 150;
      glass(g, x, 890, width, 64, i === 5 ? "#ffa66c" : "#a4b4f2");
      label(
        g,
        keys[i],
        x + width / 2,
        922,
        i < 4 ? 32 : 18,
        i === 4 && !remote ? "#8b829b" : "#fff3d8",
      );
    }
    if (opening || won) {
      slab(g, 55, 453, 610, 79, "#130d2bed", 17);
      label(g, won ? "¡GALERÍA DESPEJADA!" : title, 360, 492, 31, tint, 575);
    }
  }

  return {
    reset,
    carry(value: SparkKit | undefined) {
      kit = value;
    },
    remember: stock.remember,
    paint,
    step,
    listen,
    cancel,
    dir,
    down: aim,
    up,
    act: fire,
    guide,
    hint() {
      hintOn = 4;
      ask(false);
    },
    takeCall() {
      const asked = call;
      call = false;
      return asked;
    },
    word() {
      return currentTool()?.es ?? "";
    },
    version() {
      return callVersion;
    },
    acknowledge: closeCall,
    mark() {
      return point;
    },
    gap() {
      return escapeStart >= 0
        ? "¡Corre!"
        : phase === 2
          ? objective + "/3 placas"
          : charged
            ? "Fusible armado"
            : "Busca la herramienta";
    },
    debug: () => ({
      phase,
      time,
      pos,
      face,
      walls: Array.from(walls),
      sparks: sparks.map((s) => ({ ...s })),
      cards: currentCards(),
      words: words.map((w) => w.es),
      word,
      charged,
      objective,
      wrongTile,
      shield,
      remote,
      glove,
      range,
      capacity,
      shots,
      wave,
      broken,
      chains,
      thrown,
      bad,
      hits,
      gates,
      beamTime,
      beamLine,
      beamAxis,
      escapeStart,
      collapse: collapse(),
      blocked: beamTime < 0,
      callWait,
      callVersion,
      refill,
      done,
      point: { ...point },
    }),
  };
}
