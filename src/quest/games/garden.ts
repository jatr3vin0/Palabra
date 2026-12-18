import { onInterrupt } from "./interrupt";
import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, actor, slab, line, oval, ring, type G } from "./field";
export const laberinto: GameDef = {
  id: "laberinto",
  mechanic: "maze",
  name: { es: "El Laberinto", en: "The Maze" },
  icon: "🌿",
  theme: "meadow",
  goal: 3,
  howto: {
    es: "Busca llaves en los cofres nombrados. Evita guardianes y alcanza la bandera.",
    en: "Find keys in named chests. Dodge guards and reach the flag.",
  },
  make: (c) => guided(c, "laberinto", () => garden(c, true)),
};
const soundTiles = [101, 58, 107, 62],
  mapTiles = [57, 63],
  sides = [-1, 1];
const dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -11, 11, 1, 0];
const row = (a: number) => Math.floor(a / 11),
  X = (a: number) => 60 + 60 * (a % 11),
  Y = (a: number) => 268 + 55 * row(a);
const start = 104,
  exit = 5;
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  col = "#fff7d8",
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
export function garden(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let floor = 1,
    me = start,
    from = start,
    t = 0,
    cool = 0,
    wait = 0,
    dead = false,
    cleared = false,
    keys = 0,
    hops = 0,
    shield = 0,
    queued = -1,
    hold = -1;
  const walls = new Set<number>(),
    seen = new Set<number>(),
    gates: number[] = [],
    tools: number[] = [];
  let call: Round | undefined,
    alarm = 0,
    wrong = -1;
  let torch = false,
    hammer = false,
    fragments = 0,
    age = 0,
    water = 0,
    quiet = true,
    duel = 0,
    lunging = 0,
    hum = 0;
  const colors = ["roja", "azul"],
    cracks = [82, 38];
  const keyNames = [T.redG, T.blueG],
    recalls: Round[] = [],
    ink = ["#ff826e", "#6cbfff"],
    patrols = [9, 5, 1];
  let inventory = 0,
    spent = 0,
    checkpoint = start,
    alt = 0,
    primary = 0,
    second = 1,
    firstDoor = -1,
    chaser = 5,
    chaseRow = 5,
    hiddenFor = 0,
    chased = false,
    evaded = false,
    lootCell = -1,
    watch = 0,
    wind = false,
    active = false,
    gold = -1,
    attack = -1,
    impact = 0,
    shard = 0,
    duelVoice = 0,
    shelterTime = 0,
    drop = 0,
    high = false;
  const nearCrack = (q: number) =>
    walls.has(q) && Math.abs(X(me) - X(q)) + Math.abs(Y(me) - Y(q)) <= 60;
  const destroy = onInterrupt(() => {
    hold = queued = -1;
  });
  const floodY = () => Math.max(Y(2) + 29, 846 - water * 55);
  const flooded = (n: number) => floor === 2 && row(n) > 2 && Y(n) >= floodY();
  const alcove = (a: number) =>
    a % 11 === 0 || a % 11 === 10 || a === 107 || a === 62;
  const reach = () =>
    wind && !alcove(me) ? (torch ? 144 : 93) : torch ? 290 : 165;
  const mapped = (a: number) => !!(fragments & (1 << (a % 11 <= 5 ? 0 : 1)));
  const hidden = (a: number) =>
    floor > 1 &&
    !mapped(a) &&
    !seen.has(a) &&
    Math.hypot(X(me) - X(a), Y(me) - Y(a)) > reach();
  const duelRound = () => recalls[duel % recalls.length];
  const pad = (i: number) => 11 + (i ? 9 : 1) + (i ? -1 : 1) * duel;
  function goal() {
    const r = duelRound();
    return pad(r ? r.options.indexOf(r.target) : duel % 2);
  }
  const dueling = () => floor === 3 && keys === 2 && duel < 3;
  function challenge() {
    attack = -1;
    lunging = 0;
    if (!dueling() || !radio) return;
    const r = duelRound();
    if (r) {
      c.say(r.target.es);
      c.setPrompt({
        say: r.target.es,
        es: r.target.es,
        en: r.target.en,
        emoji: r.target.emoji,
      });
    }
    duelVoice = 1.45;
  }
  function loot(n: number) {
    const bit = n % 11 <= 5 ? 1 : 2;
    if (fragments & bit) return;
    fragments |= bit;
    lootCell = n;
    shard = 1.2;
    if (n === gold) {
      shield += 6;
      c.extraCoins += 2;
    }
    c.fx.burst(X(n), Y(n), n === gold ? "#ffce53" : "#85ede4", 28);
    c.fx.popup(X(n), Y(n) - 24, n === gold ? "◈ +2   +6 s" : "▤", "#fff3ab");
    c.sfx("good");
  }
  function reveal() {
    wrong = -1;
    call = undefined;
    if (!radio || keys >= 2 || c.progress >= Math.floor((floor * c.goal) / 3))
      return;
    call = c.round(2);
    tools[keys] = (8 - keys * 4) * 11 + 10 * call.options.indexOf(call.target);
  }
  function open(a: number) {
    if (
      !call ||
      a === wrong ||
      row(a) !== 8 - keys * 4 ||
      (a % 11 !== 0 && a % 11 !== 10)
    )
      return;
    const ok = a === tools[keys],
      w = call.target;
    c.answer(ok, X(a), Y(a), w);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      recalls.push(call);
    } else {
      wrong = a;
      alarm = Math.max(alarm, 5);
      quiet = false;
      c.say(w.es);
      c.fx.burst(X(a), Y(a), "#ff515a", 30);
      // The wrong word already cost a life. Leave time to hear the
      // correction and escape a guard on the same tile.
      shield = 2;
    }
  }
  function home() {
    active = false;
    me = from = checkpoint;
    attack = -1;
    lunging = 0;
    cool = wait = 0;
    hold = queued = -1;
    shield = 2;
    dead = cleared = false;
  }
  function setup() {
    checkpoint = start;
    home();
    torch = hammer = wind = active = high = false;
    fragments =
      inventory =
      spent =
      alarm =
      shard =
      watch =
      impact =
      drop =
      shelterTime =
      duelVoice =
        0;
    primary = (level + floor) % 2;
    second = 1 - primary;
    firstDoor = -1;
    gold = primary ? 63 : 57;
    chaser = primary ? 2 : 8;
    chaseRow = 5;
    hiddenFor = 0;
    chased = evaded = false;
    lootCell = -1;
    quiet = true;
    duel = lunging = age = water = 0;
    seen.clear();
    walls.clear();
    keys = 0;
    for (let i = 0; i < 11; i++) {
      walls.add(77 + i);
      walls.add(33 + i);
    }
    // Keep the three guard corridors continuous and the hammer lane accessible.
    const seed = (level - 1) * 3 + floor - 1;
    for (let i = 0; i < 2; i++) {
      const left = (seed + i) % 2 === 0;
      gates[i] = (7 - i * 4) * 11 + (left ? 9 : 1);
      tools[i] = (8 - i * 4) * 11 + (left ? 0 : 10);
      const low = (10 - i * 4) * 11,
        high = (8 - i * 4) * 11;
      // Five banks of stones create alcoves without cutting either chest off.
      const obstacles = [2, 3, 4, 6, 7, 8];
      for (let j = 0; j < 6; j++) {
        if (j < 3) walls.add(high + obstacles[(seed + 2 * i + j * 5) % 6]);
        if (j < 2)
          walls.add(low + obstacles[(Math.floor(seed / 6) + i + j * 2) % 6]);
      }
    }
    for (let j = 0; j < 3; j++)
      walls.add(22 + [2, 3, 4, 6, 7, 8][(Math.floor(seed / 3) + j * 5) % 6]);
    for (const j of [2, 4, 6, 8]) walls.add(j);
    alt = gates[0] === 78 ? 86 : 78;
    seen.add(me);
    reveal();
  }
  setup();
  const chaseRate = () => 1.65 + 0.065 * level;
  // Row five is the only uninterrupted spine. Return to the junction
  // before turning so the tracker never cuts diagonally through a wall.
  const tracking = () =>
    row(me) >= 4 && row(me) <= 6 && me !== 62 && !hiddenFor;
  const chaseColumn = () => (tracking() ? me % 11 : chaser);
  function pursue(distance: number) {
    const col = chaseColumn();
    const target = tracking() ? row(me) : 5;
    if (chaseRow !== 5 && col !== chaser) {
      const turn = Math.min(distance, Math.abs(5 - chaseRow));
      chaseRow += Math.sign(5 - chaseRow) * turn;
      distance -= turn;
    }
    const run = Math.min(distance, Math.abs(col - chaser));
    chaser += Math.sign(col - chaser) * run;
    if (chaser === col)
      chaseRow +=
        Math.sign(target - chaseRow) *
        Math.min(distance - run, Math.abs(target - chaseRow));
    if (tracking() && Math.abs(chaser - col) < 3) chased = true;
  }
  const watchActive = (at: number) => at % 5 >= 3.3;
  function guard(r: number, at: number) {
    if (r === 1) return 0;
    if (r === 5) {
      const step = Math.max(0, (at - t) * chaseRate() - Math.abs(5 - chaseRow));
      return chaser + Math.max(-step, Math.min(step, chaseColumn() - chaser));
    }
    return (
      10 -
      Math.abs(
        10 -
          ((at * (1.36 + floor * 0.13 + level * 0.035) + floor * r + level) %
            20),
      )
    );
  }
  function danger(a: number, at: number) {
    const r = row(a);
    if (r === 1) return a % 11 === 0 || (watchActive(at) && a % 11 <= 5);
    if (r === 9) return Math.abs((a % 11) - guard(r, at)) < 0.69;
    if (r < 4 || r > 6 || a === 62 || hiddenFor > 0) return false;
    const col = guard(5, at),
      dx = (a % 11) - col;
    if (Math.abs(dx) >= 0.69) return false;
    const travel = Math.max(0, at - t) * chaseRate(),
      run = Math.abs(chaseColumn() - chaser);
    let y = chaseRow;
    if (run > 0) y += Math.sign(5 - y) * Math.min(Math.abs(5 - y), travel);
    const turn = run > 0 ? Math.abs(5 - chaseRow) : 0;
    if (travel > turn + run) {
      const dy = (tracking() ? row(me) : 5) - y;
      y += Math.sign(dy) * Math.min(Math.abs(dy), travel - turn - run);
    }
    return dx * dx + (r - y) * (r - y) < 0.69 * 0.69;
  }
  function unlockFirst() {
    walls.delete(gates[0]);
    if (floor > 1 && inventory === 3) walls.delete(alt);
  }
  function commitDoor(n: number) {
    const used = n === alt ? 1 - primary : primary;
    firstDoor = n;
    spent |= 1 << used;
    inventory &= ~(1 << used);
    second = 1 - used;
    if (floor > 1) {
      walls.add(gates[0]);
      walls.add(alt);
      walls.add(cracks[0]);
      checkpoint = me;
      gates[1] = used === 0 ? 42 : 34;
    }
    if (radio) c.say(T.chestG);
    if (inventory & (1 << second) && !call) {
      keys = 2;
      walls.delete(gates[1]);
      shield = Math.max(shield, 5);
    }
  }
  function neighbor(a: number, d: number) {
    const n = a + delta[d];
    return n < 0 ||
      n >= 121 ||
      Math.abs((n % 11) - (a % 11)) > 1 ||
      walls.has(n)
      ? -1
      : n;
  }
  function step(d: number) {
    if (c.over || wait || d < 0 || d > 3) return;
    if (cool) {
      queued = d;
      return;
    }

    const n = neighbor(me, d);
    if (n < 0) {
      if (
        hammer &&
        cracks.includes(me + delta[d]) &&
        keys > cracks.indexOf(me + delta[d]) &&
        row(me) > row(me + delta[d])
      ) {
        walls.delete(me + delta[d]);
        c.fx.burst(X(me + delta[d]), Y(me + delta[d]), "#ffc477", 28);
        c.sfx("good");
        c.extraCoins++;
      }
      return;
    }
    active = true;
    from = me;
    me = n;
    cool = 0.205;
    hops++;
    seen.add(n);
    if (n === 100 && !torch) {
      torch = true;
      if (radio) c.say(T.torchG);
    }
    if (n === 108 && !hammer) {
      hammer = true;
      if (radio) c.say(T.hammerG);
    }
    if (n === 57 || n === 63) loot(n);
    if (
      floor > 1 &&
      n === 115 &&
      firstDoor < 0 &&
      !(inventory & (1 << second))
    ) {
      inventory |= 1 << second;
      if (keys === 1) unlockFirst();
      if (radio) c.say(keyNames[second]);
      c.sfx("good");
      c.fx.burst(X(n), Y(n), "#8aefff", 20);
    }
    if (n === 101 || n === 58) {
      alarm = 10;
      drop = 0.6;
      quiet = false;
      c.sfx("tick");
      if (radio) c.say(T.bellG);
    }
    if (n === 62) {
      hiddenFor = 2.5;
      if (chased && !evaded) {
        evaded = true;
        c.extraCoins++;
        c.fx.popup(X(n), Y(n) - 35, "Silencio +1", "#84ffce");
        c.fx.burst(X(n), Y(n), "#7affc5", 30);
        c.sfx("good");
      }
    }
    if (n === 107 || n === 62) {
      alarm = 0;
      shelterTime = 1;
      shield = Math.max(shield, 2);
    }
    if (row(from) === 7 && row(n) === 6 && firstDoor < 0)
      commitDoor(from === cracks[0] ? gates[0] : from);
    if (row(from) === 3 && row(n) === 2) {
      inventory &= ~(1 << second);
      spent |= 1 << second;
      if (floor > 1) {
        walls.add(gates[1]);
        walls.add(cracks[1]);
        checkpoint = n;
        shield = Math.max(shield, 4);
      }
      if (floor === 2 && !high) {
        high = true;
        c.extraCoins += 2;
        c.fx.popup(X(n), Y(n), "↑ +2", "#9bfff4");
      }
      if (dueling()) challenge();
    }
    if (dueling() && n === goal()) {
      duel++;
      shield = Math.max(shield, 3.5);
      lunging = 0;
      attack = -1;
      c.sfx("good");
      c.fx.burst(X(n), Y(n), "#63ffef", 32);
      if (duel < 3) challenge();
      else {
        duelVoice = 0;
        c.fx.burst(X(exit), Y(exit), "#ffde63", 48);
      }
    }
    c.sfx("tick");
    open(n);
    if (n === tools[keys]) {
      shield = Math.max(shield, 7.5);
      const color = keys ? second : primary;
      inventory |= 1 << color;
      if (!keys) unlockFirst();
      else walls.delete(gates[1]);
      keys++;
      c.sfx("good");
      c.fx.burst(X(n), Y(n), "#ffda6f", 28);
      if (radio) c.say(keyNames[color]);
      reveal();
    }
    if (n === exit && (keys !== 2 || dueling())) {
      me = from;
      c.sfx("bad");
      return;
    }
    if (n === exit) {
      if (quiet) c.extraCoins += 2;
      if (hops < floor * 45) c.extraCoins++;
      cleared = true;
      wait = 1.1;
      c.sfx("good");
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    const pace = alarm > 0 ? 1.4 : 1;
    t += dt * pace;
    if (me !== 62) hiddenFor = Math.max(0, hiddenFor - dt);
    if (!wait) pursue(dt * pace * chaseRate());
    watch = t % 5;
    drop = Math.max(0, drop - dt);
    impact = Math.max(0, impact - dt);
    shard = Math.max(0, shard - dt);
    shelterTime = Math.max(0, shelterTime - dt);
    if (duelVoice > 0 && (duelVoice -= dt) <= 0 && dueling() && radio)
      c.say(goal() % 11 < 5 ? T.escapeLeft : T.escapeRight);
    alarm = Math.max(0, alarm - dt);
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (dead) {
          home();
          water = 0;
          if (dueling() && row(me) < 3) challenge();
        } else if (floor === 3) c.finish(true);
        else {
          floor++;
          setup();
        }
      }
      return;
    }
    age += dt;
    hum -= dt;
    if (floor === 2 && active && !high)
      water = Math.min(9, water + dt * (0.219 + level * 0.006));
    const gust = age % 10 >= 7;
    if (gust && !wind && radio && floor > 1) c.say(T.windF);
    wind = gust;
    if (hum <= 0 && cracks.some(nearCrack)) {
      hum = 1.45;
      c.sfx("flip");
    }
    if (dueling() && row(me) < 3) {
      lunging += dt;
      if (lunging >= 2.6 && attack < 0) {
        attack = me;
        c.sfx("flip");
      }
      if (lunging >= 3.6) {
        impact = 0.4;
        c.fx.burst(X(attack), Y(attack), "#ff5b45", 27);
        if (me === attack && !shield) {
          dead = true;
          wait = 1.1;
          c.hurt(X(me), Y(me));
        }
        attack = -1;
        lunging = 0;
        if (dead) return;
      }
    }
    if (active) shield = Math.max(0, shield - dt);
    if (!shield && (danger(me, t) || flooded(me))) {
      dead = true;
      wait = 1.1;
      c.fx.burst(X(me), Y(me), "#ff5f44", 30);
      c.hurt(X(me), Y(me));
      return;
    }
    cool = Math.max(0, cool - dt);
    if (!cool) {
      const d =
        queued >= 0
          ? queued
          : hold >= 0
            ? hold
            : dirs.findIndex((a) => c.held(a));
      queued = -1;
      if (d >= 0) step(d);
    }
  }
  function solve() {
    if (wait || cool || c.over) return;
    const target =
      keys === 1 && firstDoor < 0
        ? gates[0] - 11
        : keys === 2 && row(me) >= 3
          ? gates[1] - 11
          : (tools[keys] ?? (dueling() ? goal() : exit));
    let layer = [{ a: me, first: -1 }];
    const period = (Math.ceil(0.205 / ((8 * c.speed) / 60)) * 8 * c.speed) / 60;
    for (let i = 0; i < 55; i++) {
      const marked = new Set<number>(),
        next: typeof layer = [];
      for (const p of layer)
        for (const d of [1, 0, 3, 2, 4]) {
          const n = neighbor(p.a, d);
          if (n < 0 || marked.has(n)) continue;
          if (
            call &&
            row(n) === 8 - keys * 4 &&
            (n % 11 === 0 || n % 11 === 10) &&
            n !== target
          )
            continue;
          const now = t + i * period * (alarm > 0 ? 1.4 : 1);
          if (
            shield < (i + 1) * period &&
            (danger(n, now) ||
              danger(n, now + period / 2) ||
              danger(n, now + period + 0.05))
          )
            continue;
          const first = i ? p.first : d;
          if (n === target) {
            if (first !== 4) step(first);
            return;
          }
          marked.add(n);
          next.push({ a: n, first });
        }
      layer = next;
    }
  }
  function draw(g: G) {
    g.fillStyle = "#10292d";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    slab(g, 30, 183, 660, 48, "#081622ee", 13);
    label(g, "Piso " + floor + "/3", 100, 207, 21);
    label(
      g,
      cleared
        ? "✓"
        : dueling() && row(me) < 3
          ? "Guardián " + duel + "/3"
          : alarm
            ? "¡Ruido! " + Math.ceil(alarm)
            : shelterTime
              ? "Silencio"
              : shard
                ? "Mapa " + (fragments === 3 ? 2 : 1) + "/2"
                : floor > 1 && wind
                  ? "¡Viento!"
                  : floor === 2 && !high
                    ? "↑ Arriba"
                    : "→ " + hops,
      355,
      207,
      21,
      alarm ? "#ff9275" : "#a2fce1",
    );
    for (let j = 0; j < 2; j++)
      label(
        g,
        (spent & (1 << j) ? "✓ " : inventory & (1 << j) ? "◆ " : "◇ ") +
          colors[j],
        520 + 105 * j,
        207,
        20,
        ink[j],
      );
    for (let n = 0; n < 121; n++) {
      const x = X(n),
        y = Y(n);
      if (walls.has(n)) {
        const lock = gates.includes(n) || (floor > 1 && n === alt);
        slab(g, x - 30, y - 29, 60, 59, lock ? "#915933" : "#234d40", 7);
        slab(g, x - 29, y - 30, 58, 50, lock ? "#e19a45" : tone(c, 4), 9);
        if (lock) {
          ring(g, x, y - 9, 9, "#613e29");
          line(g, x, y - 2, x, y + 10, "#613e29", 7);
        } else {
          oval(g, x - 11, y - 14, 13, 8, "#75a961");
          oval(g, x + 9, y, 12, 9, "#5b9859");
        }
      } else {
        g.fillStyle = seen.has(n) ? "#6f6349ac" : "#0b13225e";
        g.fillRect(x - 30, y - 30, 60, 60);
        if (seen.has(n)) oval(g, x, y, 4, 4, "#e6bf82");
      }
    }
    if (floor > 1)
      for (let n = 0; n < 121; n++) {
        if (hidden(n)) slab(g, X(n) - 30, Y(n) - 30, 60, 60, "#111927ac");
      }

    if (!torch) {
      line(g, 120, 776, 120, 755, "#a46b43", 9);
      oval(g, 120, 754, 12, 15 + Math.sin(age * 12) * 3, "#ff7a31");
      oval(g, 120, 757, 6, 10, "#ffea68");
    }
    if (!hammer) {
      line(g, 590, 778, 605, 755, "#edbd78", 8);
      line(g, 593, 747, 618, 763, "#b1d7f2", 14);
    }
    for (const a of cracks)
      if (walls.has(a)) {
        line(g, X(a) + 5, Y(a) - 25, X(a) - 6, Y(a) - 12, "#102135", 6);
        line(g, X(a) - 6, Y(a) - 12, X(a) + 5, Y(a) - 4, "#102135", 6);
        label(g, "martillo", X(a), Y(a) + 9, 14, hammer ? "#ffda69" : "#fff");
      }
    for (const n of soundTiles) {
      const noisy = n === 101 || n === 58;
      slab(g, X(n) - 29, Y(n) - 16, 58, 32, noisy ? "#853926" : "#107568", 8);
      label(g, noisy ? "ruido" : "silencio", X(n), Y(n), 15);
      if (drop && noisy) ring(g, X(n), Y(n), 26 + 15 * (1 - drop), "#ff9f5a");
    }
    for (const n of mapTiles)
      if (!mapped(n)) {
        glass(
          g,
          X(n) - 23,
          Y(n) - 17,
          46,
          35,
          n === gold ? "#e19e29" : "#698aba",
          7,
        );
        line(g, X(n) - 22, Y(n) - 2, X(n) + 22, Y(n) - 2, "#442635", 4);
        slab(g, X(n) - 5, Y(n) - 5, 10, 12, "#fff3b9", 2);
        label(g, n === gold ? "oro" : "mapa", X(n), Y(n) + 21, 14);
      }
    if (floor > 1 && wind && !alcove(me))
      for (let i = 0; i < 8; i++) {
        const x = 35 + ((i * 151 + age * 290) % 590);
        line(g, x, 260 + 78 * i, x + 60, 255 + 78 * i, "#cef4ff70", 3);
      }
    if (floor === 2) {
      const y = floodY();
      g.fillStyle = "#158fff78";
      g.fillRect(30, y, 660, 846 - y);
      for (let i = 0; i < 22; i++)
        oval(g, 45 + i * 30, y + Math.sin(i + age * 4) * 3, 15, 3, "#a5f0ff");
      label(g, "↑ arriba", 360, 378, 17, "#a3fff8");
    }
    if (shard > 0 && lootCell >= 0) {
      const u = 1 - shard / 1.2,
        ax = X(lootCell),
        ay = Y(lootCell);
      const px = ax + (355 - ax) * u,
        py = ay + (212 - ay) * u - 105 * Math.sin(u * Math.PI);
      ring(
        g,
        ax,
        ay,
        27 + u * 125,
        lootCell === gold ? "#ffdf64" : "#72fff1",
        1 - u,
      );
      actor(g, px);
      g.translate(px, py);
      g.rotate(0.22 * Math.sin(u * 9));
      slab(g, -22, -16, 44, 32, "#f8dc95", 4);
      for (let i = -1; i < 2; i++)
        line(g, i * 13, -13, i * 13, 13, "#b08754", 2);
      line(g, -17, 10, 0, -7, "#bc4829", 4);
      line(g, 0, -7, 14, 4, "#bc4829", 4);
      oval(g, 14, 4, 4, 4, "#773921");
      g.restore();
    }
    if (floor > 1 && firstDoor < 0) {
      const col = 1 - primary;
      label(g, colors[col], X(alt), Y(alt) + 16, 16, ink[col]);
      if (!walls.has(alt)) label(g, "↑", X(alt), Y(alt) - 9, 29, "#72ebaf");
      if (!(inventory & (1 << col)))
        label(g, "◆ " + colors[col], 360, Y(115), 16, ink[col]);
    }
    if (watch > 2.25)
      line(
        g,
        60,
        Y(11),
        386,
        Y(11),
        watchActive(t) ? "#ff3d466f" : "#fdb84c88",
        watchActive(t) ? 29 : 4,
      );
    if (dueling() && row(me) < 3) {
      const r = duelRound();
      for (let i = 0; i < 2; i++) {
        const a = pad(i);
        if (r) {
          c.item(g, r.options[i], r.mode, X(a), Y(a), 49, {
            hl: +(c.hintOn && a === goal()),
          });
          g.save();
          g.translate(X(a), Y(a) + 30);
          g.scale(Math.min(1, 8 / r.options[i].es.length), 1);
          label(g, r.options[i].es, 0, 0, 16);
          g.restore();
        } else label(g, a === goal() ? "◆" : "×", X(a), Y(a), 26);
      }
      const k = attack < 0 ? 0 : Math.pow(lunging - 2.6, 3),
        x = 360 + (X(attack) - 360) * k,
        y = 268 + (Y(attack) - 268) * k;
      if (attack >= 0) {
        line(g, x, y, X(attack), Y(attack), "#ff615aac", 7);
        ring(g, X(attack), Y(attack), 33, "#ff524a");
      }
      for (const d of sides)
        line(
          g,
          x + d * 14,
          y,
          x + d * 31,
          y - 21 + Math.sin(t * 7) * 5,
          "#ffbd64",
          11,
        );
      oval(g, x, y, 24, 22, "#991e50");
      oval(g, x, y - 2, 16, 10, "#ffce76");
      oval(g, x, y - 2, 6, 10, "#241330");
      ring(g, x, y, 29, "#ff615a", lunging / 3.6);
    }
    if (impact) {
      g.fillStyle = "#ff683524";
      g.fillRect(30, 242, 660, 163);
    }
    for (let j = 0; j < 2; j++) {
      const x = X(gates[j]),
        y = Y(gates[j]);
      const color = j ? second : primary;
      label(g, colors[color], x, y + 16, 16, ink[color]);
      if (j >= keys && !(j === keys && call))
        label(g, colors[color], X(tools[j]), Y(tools[j]) + 21, 15, ink[color]);
      if (!walls.has(gates[j])) label(g, "↑", x, y - 9, 29, "#72ebaf");
      else if (j < keys) continue;
      else {
        if (j === keys && call) {
          call.options.forEach((w, i) => {
            const a = (8 - j * 4) * 11 + 10 * i;
            if (a === wrong) {
              label(g, "×", X(a), Y(a), 38, "#ffa374");
              return;
            }
            slab(g, X(a) - 30, Y(a) - 29, 60, 58, "#d89042");
            c.item(g, w, call!.mode, X(a), Y(a), 53, {
              hl: +((c.hintOn || wrong >= 0) && w === call!.target),
            });
          });
          continue;
        }
        const a = tools[j];
        ring(g, X(a) - 8, Y(a) - 5, 11, "#ffda62");
        line(g, X(a), Y(a), X(a) + 17, Y(a) + 15, "#ffda62", 7);
        line(g, X(a) + 17, Y(a) + 15, X(a) + 20, Y(a) + 8, "#ffda62", 6);
      }
    }
    if (!dueling() || row(me) >= 3)
      label(g, "⚑", X(exit), Y(exit), 46, "#89f8e4");
    for (const r of patrols) {
      const x = 60 + 60 * guard(r, t),
        y = r === 5 ? 268 + 55 * chaseRow : Y(11 * r);
      if (r === 5 && tracking()) {
        const dx = chaseColumn() - chaser;
        const vx = chaseRow !== 5 && dx ? 0 : Math.sign(dx);
        const vy = vx ? 0 : Math.sign((dx ? 5 : row(me)) - chaseRow);
        const tip = 36 + 6 * Math.sin(age * 10);
        line(
          g,
          x + vx * tip - vy * 8,
          y + vy * tip + vx * 8,
          x + vx * (tip + 10),
          y + vy * (tip + 10),
          "#ffbe54",
          5,
        );
        line(
          g,
          x + vx * tip + vy * 8,
          y + vy * tip - vx * 8,
          x + vx * (tip + 10),
          y + vy * (tip + 10),
          "#ffbe54",
          5,
        );
      }
      slab(g, x - 42, y - 43, 84, 21, "#0c182bed", 7);
      label(
        g,
        r === 1
          ? "vigila"
          : r === 5
            ? hiddenFor
              ? "…"
              : "persigue"
            : "patrulla",
        x,
        y - 33,
        16,
      );
      actor(g, x);
      if (r === 1) {
        for (const side of sides)
          line(g, x + side * 21, y + 18, x + side * 26, y + 24, "#6381a5", 10);
        slab(g, x - 30, y + 20, 60, 8, "#98b2c1", 4);
        line(
          g,
          x,
          y - 5,
          x + 30,
          y - 5,
          watchActive(t) ? "#ff5938" : "#97b1cf",
          12,
        );
      }
      if (r === 9) {
        const stride = Math.sin(11 * t) * 6;
        for (const side of sides)
          line(
            g,
            x + side * 11,
            y + 14,
            x + side * (16 + stride),
            y + 24,
            "#c48532",
            11,
          );
        slab(g, x - 29, y - 4, 58, 8, "#ffbd47", 3);
      }
      if (r === 5) {
        for (const side of sides) {
          line(g, x + side * 13, y - 7, x + side * 24, y - 21, "#ffce68", 8);
          line(
            g,
            x + side * 14,
            y + 9,
            x + side * 22,
            y + 18 + side * Math.sin(t * 15) * 6,
            "#8d4c79",
            10,
          );
        }
      }
      oval(
        g,
        x,
        y,
        27,
        24,
        hiddenFor && r === 5
          ? "#276878"
          : alarm
            ? "#ff3128"
            : r === 5
              ? "#902466"
              : "#b44855",
      );
      oval(
        g,
        x,
        y - 6,
        23,
        18,
        r === 1
          ? "#7298bc"
          : r === 9
            ? "#fa9139"
            : hiddenFor
              ? "#57aaa1"
              : "#de608e",
      );
      oval(g, x, y - 4, 14, 12, "#fff4d7");
      oval(
        g,
        x +
          (r === 5
            ? Math.sign(chaseColumn() - chaser) * 6
            : r === 1
              ? 7
              : Math.sign(guard(9, t + 0.01) - guard(9, t)) * 6),
        y - 4,
        6,
        hiddenFor && r === 5 ? 2 : 10,
        "#362239",
      );
      g.restore();
    }
    const k = cool / 0.205,
      x = X(me) * (1 - k) + X(from) * k,
      y = Y(me) * (1 - k) + Y(from) * k;
    if (shield) {
      ring(g, x, y, 28, "#89effe", Math.min(1, shield / 7.5));
      if (shield > 7.5)
        ring(g, x, y, 35, "#ffcf55", Math.min(1, (shield - 7.5) / 6));
    }
    if (dead) label(g, "✹", x, y, 49);
    else {
      actor(g, x);
      oval(g, x, y + 12, 22, 15, "#1ad1b8");
      oval(g, x, y - 6, 18, 16, "#ffe1a7");
      slab(g, x - 25, y - 24, 50, 12, "#51efd6");
      for (const d of sides) oval(g, x + d * 7, y - 5, 3, 4, "#19373c");
      g.restore();
    }
    if (cleared) label(g, "✓", 360, 510, 83);
    for (let i = 0; i < 4; i++) {
      glass(
        g,
        6 + i * 180,
        865,
        168,
        126,
        i === hold ? "#347b6c" : "#255356",
        22,
      );
      label(g, "←↑↓→"[i], 90 + i * 180, 929, 54);
    }
  }
  onSurge(c, () => {
    alarm = 0;
    shield = Math.max(shield, 6);
  });
  return {
    update,
    draw,
    solve,
    dir(d: Dir) {
      step(dirs.indexOf(d));
    },
    down(p: Pt) {
      if (p.y >= 859) {
        hold = Math.floor(p.x / 180);
        step(hold);
      }
    },
    up() {
      hold = -1;
    },
    destroy,
    hint() {
      c.hintOn = c.assisted = true;
      const w = call ?? (dueling() ? duelRound() : undefined);
      if (w) c.say(w.target.es);
    },
    dbg: () => ({
      primary,
      second,
      inventory,
      spent,
      checkpoint,
      firstDoor,
      alt,
      age,
      reach: reach(),
      wind,
      torch,
      hammer,
      high,
      water,
      flood: floodY(),
      duel,
      attack,
      lunging,
      pad: dueling() ? goal() : -1,
      gold,
      fragments,
      shield,
      chaser,
      chaseRow,
      hiddenFor,
      chased,
      evaded,
      watch,
      hold,
      queued,
      cool,
      word: call?.target.es,
      choice: call?.options.indexOf(call.target),
      floor,
      me,
      tools,
      alarm,
      wrong,
      gates,
      keys,
      hops,
      wait,
      dead,
      seen: seen.size,
      walls: [...walls],
    }),
  };
}
