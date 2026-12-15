import type { GameCtx, Pt, Scene, Session } from "../engine";
import type { LessonId } from "./lessons";
import { guardian, landscape, realms, setHorizon } from "./horizons";
import { line, oval, ring, tau, type G } from "./field";

// The order changes by route. Each row visits all nine outer regions once.
// Formation, gift and end sequence use separate indices so successive games
// don't always pair the same guardian with the same ability.
const routes: Record<LessonId, number> = {
  ladrillos: 0,
  calle: 1,
  serpiente: 2,
  empuja: 3,
  laberinto: 4,
  parejas: 5,
  conecta: 6,
  deletrea: 7,
  bandejas: 8,
  simon: 9,
  frases: 10,
  piedras: 11,
  escalada: 12,
  carriles: 13,
  invasores: 14,
  honda: 15,
  aventura: 16,
  comecocos: 17,
  vuelo: 18,
  ahorcado: 19,
  carrera: 20,
  escuadron: 21,
  meteoros: 22,
  neon: 23,
  bloques: 24,
  columnas: 25,
  pildoras: 26,
  gemas: 27,
  burbujas: 28,
  barriles: 29,
  tuberias: 30,
  comando: 31,
  aviones: 32,
  rayo: 33,
  campanas: 34,
  modulo: 35,
  capsulas: 36,
  defensor: 37,
  tunel: 38,
  ciempies: 39,
  justa: 40,
  piramide: 41,
  excava: 42,
  hamburguesa: 43,
  pompas: 44,
  arcoiris: 45,
  nieve: 46,
  selva: 47,
  zona: 48,
  misiles: 49,
  bombas: 50,
  buscaminas: 51,
  adivina: 52,
  crucigrama: 53,
  flipper: 54,
};
const strides = [1, 2, 4, 5, 7, 8];
const powers = [
  "Imán",
  "Doble golpe",
  "Oleaje",
  "Tiempo lento",
  "Rayo",
  "Espejo",
  "Escudo",
  "Portal",
  "Renacer",
  "Alas de luz",
];
const details = [
  "Wider pickup range",
  "First hit strikes twice",
  "Each hit pushes danger back",
  "Slow the guardian",
  "Chain a hit on every second catch",
  "A mirror catches on the opposite side",
  "Block a hit",
  "Dash across the arena",
  "Restore a lost heart or gain armor",
  "Fly faster with a shield",
];
const orders = [
  "Slide the paddle under the star",
  "Chase the ricochet",
  "Carry the pearl to the green reef",
  "Crack the ice, then catch the shard",
  "Connect the two relays",
  "Track the real sun with rays",
  "Hold the lit seal",
  "Intercept the orbit",
  "Remember where the star fades",
  "Steal the core and return to the gate",
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sin = Math.sin,
  cos = Math.cos;
function label(g: G, text: string, x: number, y: number, size: number, color: string, width = 620) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#080f26";
  g.fillText(text, x, y + 2, width);
  g.fillStyle = color;
  g.fillText(text, x, y, width);
}
function star(g: G, x: number, y: number, r: number, ink: string) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const d = i % 2 ? r * 0.49 : r,
      a = (i * tau) / 10 - tau / 4;
    g.lineTo(x + d * cos(a), y + d * sin(a));
  }
  g.closePath();
  g.fill();
}
export function expedition(
  c: GameCtx,
  id: LessonId,
  position: number,
  reduced: boolean,
  finish: (win: boolean) => void,
) {
  const route = routes[id],
    level = 1 + ((Math.max(1, position) - 1) % 10),
    final = level === 10;
  const order = (n: number) => (route + strides[Math.floor(route / 9) % 6] * n) % 9;
  // Every game has a distinct ordered pair of guardians for its gauntlet.
  // Use a non-coprime interval for the 55th route beyond the six full rows.
  const echoes = route === 54 ? [0, 3] : [order(1), order(2)];
  const crown = route % 5;
  const biome = final ? 9 : order(level - 1),
    gift = final ? 9 : (order(level - 1) + Math.floor(route / 3)) % 9;
  const seed = 937 * route + position * 239;
  const title = position + "  ·  " + realms[biome][0] + "   /   " + realms[biome][1];
  const banner = powers[gift] + "  ·  " + details[gift];
  const art = landscape(biome, seed);
  if (art) setHorizon(c, art, biome);
  let active = false,
    elapsed = 0,
    earned = false,
    notice = 0,
    clean = 0,
    armor = 0;
  let x = 360,
    y = 806,
    tx = x,
    ty = y,
    u = 360,
    v = 620,
    ox = u,
    oy = v,
    bx = 360,
    by = 380;
  let hit = 0,
    shock = 0,
    phase = 0,
    life = 0,
    max = 0,
    clock = 0,
    age = 0,
    index = 0,
    hold = 0,
    travel = 0,
    miss = 0;
  let kind = biome,
    barrier = 0,
    combo = 0,
    done = false,
    flash = 0,
    retreat = 0,
    fragment = 0,
    portal = 0;
  let carrying = false,
    dockX = 360,
    dockY = 810,
    drift = 0,
    lastHit = 0;
  const target = { x: u, y: v };
  const phaseTitles = [
    realms[echoes[0]][1] + "   I / III",
    realms[echoes[1]][1] + "   II / III",
    realms[9][1] + "   III / III",
  ];

  const spark = realms[biome][5] + "99";
  const night = realms[biome][5] + "2f";

  const autoCost = () => Math.max(1, Math.min(3, Math.ceil(c.goal * 0.24)));
  function gain() {
    if (active || c.over) return;
    clean++;
    // Different incentives during ordinary play. Clean runs, speed and
    // recovery can each supply a second charge, depending on the route.
    const interval = elapsed - lastHit;
    lastHit = elapsed;
    if (biome === 0 && clean === 2) c.extraCoins += 2;
    if (biome === 1 && clean > 1 && interval < 6) c.extraCoins++;
    if (biome === 2 && c.progress % 3 === 0) drift = 1.6;
    if (biome === 3 && clean === 2) drift = 3;
    if (biome === 4 && clean === 3) armor++;
    if (biome === 5 && clean > 1 && interval > 6) c.extraCoins += 2;
    if (biome === 6 && clean === 2 && c.lives === 1) armor++;
    if (biome === 7 && clean % 2 === 0) drift = 1;
    if (biome === 8 && clean === 1 && c.progress > 1) c.extraCoins += 3;
    if (biome === 9 && clean % 4 === 0) armor = Math.min(3, armor + 1);
    if (!earned && clean >= autoCost()) {
      earned = true;
      notice = 2.1;
      c.sfx("win");
      c.fx.burst(360, 330, realms[biome][5], 26);
      if (gift === 8 && c.lives < (c as Session).maxLives) {
        c.lives++;
        (c as Session).pushHud?.();
      } else if (gift === 6 || gift === 8 || gift === 9) armor++;
    }
  }
  function reset() {
    if (!active) clean = 0;
  }
  function prepare() {
    kind = final ? (phase === 2 ? 9 : echoes[phase]) : biome;
    max = life = final ? (phase === 2 ? 5 : 3) : 2 + Math.floor(level / 4);
    age = clock = hold = 0;
    miss = 0;
    flash = phase === 0 ? 1.3 : 0.94;
    choose();
  }
  function choose() {
    index++;
    carrying = false;
    clock = 0;
    hold = 0;
    fragment = kind === 3 ? 1 : 0;
    ox = 112 + ((index * 257 + seed + phase * 149) % 497);
    oy = 570 + ((index * 137 + seed) % 246);
    if (kind === 6) ox = 135 + 225 * ((index + route) % 3);
    if (kind === 9) ox = index % 2 ? 170 : 550;
    dockX = ox < 360 ? 575 : 145;
    dockY = kind === 4 ? (index % 2 ? 545 : 812) : kind === 9 ? 840 : 539;
    barrier = ox < 360 ? 560 : 160;
    u = ox;
    v = oy;
  }
  function begin() {
    if (active || c.over) return;
    active = true;
    c.ptr.down = false;

    prepare();
    if (typeof document !== "undefined") {
      const superButton = document.getElementById("pal-power");
      if (superButton) superButton.style.display = "none";
      const buttons = document.getElementById("pal-thumbs");
      if (buttons) buttons.hidden = true;
    }
    c.sfx("jump");
  }
  function aim(p: Pt) {
    tx = clamp(p.x, 55, 665);
    ty = clamp(p.y, 490, 895);
  }
  function damage() {
    if (shock > 0 || done || c.over) return;
    shock = 1.05;
    combo = 0;
    if (armor > 0) {
      armor--;
      c.sfx("flip");
      c.fx.burst(x, y, "#72fcff", 24);
    } else {
      c.hurt(x, y);
      c.fx.burst(x, y, "#ff7541", 36);
    }
  }
  function impact() {
    combo++;
    miss = 0;
    hit = 0.45;
    travel = 0.29;
    const multi = earned && ((gift === 1 && combo === 1) || (gift === 4 && combo % 2 === 0));
    life = Math.max(0, life - (multi ? 2 : 1));
    c.sfx("good");
    c.fx.burst(u, v, "#ffec73", 24);
    c.fx.burst(bx, by, realms[kind][5], 36);
    if (earned && gift === 2) retreat = 1.45;
    if (!life) {
      c.fx.burst(bx, by, "#ff963d", 64);
      c.sfx("win");
      c.extraCoins += final ? 3 : 1;
      if (final && phase < 2) {
        phase++;
        prepare();
        return;
      }
      done = true;
      return;
    }
    choose();
  }
  function tick(dt: number) {
    elapsed += dt;
    drift = Math.max(0, drift - dt);
    notice = Math.max(0, notice - dt);
    if (!active || c.over) return;
    dt *= Math.min(1.28, c.speed);
    hit = Math.max(0, hit - dt);
    travel = Math.max(0, travel - dt);
    shock = Math.max(0, shock - dt);
    if (done) {
      if (!hit) finish(true);
      return;
    }
    const dx = +c.held("right") - +c.held("left"),
      dy = +c.held("down") - +c.held("up");
    if (dx || dy) {
      tx = clamp(x + dx * 60, 55, 665);
      ty = clamp(y + dy * 60, 490, 895);
    }
    const dist = Math.hypot(tx - x, ty - y);
    portal = Math.max(0, portal - dt);
    if (earned && gift === 7 && dist > 330 && !portal) {
      x = tx;
      y = ty;
      portal = 1;
      c.fx.burst(x, y, "#a2eaff", 17);
    }
    const step = Math.min(1, (dt * (earned && gift === 9 ? 910 : 660)) / Math.max(dist, 0.01));
    x += (tx - x) * step;
    y += (ty - y) * step;
    if (kind === 0) y = ty = 801;
    flash = Math.max(0, flash - dt);
    if (flash > 0) return;
    age += dt;
    retreat = Math.max(0, retreat - dt);
    clock += dt * (earned && gift === 3 ? 0.73 : 1);
    bx = 360 + 94 * sin(age * 1.54 + seed);
    by = 363 + 18 * sin(age * 3.4);
    const f = clock;
    if (carrying) {
      u = dockX;
      v = dockY;
      if (kind === 9) {
        u += (38 + 5 * crown) * sin(age * (2.4 + crown * 0.28));
        if (crown % 2) v -= 70 * (1 + cos(age * 2));
      }
    } else
      switch (kind) {
        case 0:
          v = 505 + f * 172;
          u = ox + 45 * sin(4 * f);
          break;
        case 1:
          u = 360 + 262 * sin(f * 1.7 + index);
          v = 690 - 134 * Math.abs(sin(f * 4));
          break;
        case 2:
          u = 360 + 247 * cos(f * 1.45 + index);
          v = 699 + 109 * sin(f * 3 + index);
          break;
        case 3:
          u = fragment ? ox : 720 - ox;
          v = fragment ? oy : 1370 - oy;
          break;
        case 4:
          v = 560 + 240 * (index % 2);
          u = ox;
          break;
        case 5:
          u = ox + 55 * cos(f * 2);
          v = oy + 22 * sin(f * 4);
          break;
        case 6:
          v = 675;
          break;
        case 7:
          u = 360 + 226 * cos(f * 2 + index);
          v = 692 + 144 * sin(f * 2 + index);
          break;
        case 8:
          u = ox;
          v = oy;
          break;
        case 9:
          u = ox + (56 + 8 * crown) * cos((3 + crown * 0.4) * f);
          v = 670 + 124 * sin(f * (2 + crown * 0.4) + index);
          break;
      }
    const radius = earned && gift === 0 ? 105 : 65;
    const near = Math.hypot(x - u, y - v) < radius || (earned && gift === 5 && Math.hypot(720 - x - u, y - v) < radius);
    if (near) {
      if (!carrying && (kind === 2 || kind === 4 || kind === 9)) {
        carrying = true;
        hold = 0;
        clock = 0;
        barrier = ox;
        retreat = 0.52;
        c.sfx("jump");
        c.fx.burst(x, y, "#ffde57", 20);
        return;
      }
      hold += dt;
      if (fragment && hold > 0.16) {
        fragment = 0;
        hold = 0;
        c.sfx("pop");
        c.fx.burst(u, v, "#aefaff", 15);
      }
      if (!fragment && hold >= (kind === 6 ? 0.62 : kind === 3 ? 0.16 : 0.04)) {
        impact();
        return;
      }
    } else hold = 0;
    const strike = kind === 4 ? 1.43 : kind === 9 ? 1.8 : 2.14;
    if (!retreat && clock >= strike && clock < strike + 0.28 && Math.abs(x - barrier) < 84) damage();
    if (kind === 9 && clock > 1.05 && Math.abs(y - 685) < 28 && Math.abs(x - gapCenter()) > 103 && clock < 1.26)
      damage();
    if (kind === 5 && Math.hypot(x - (720 - u), y - (1370 - v)) < 37 && clock > 0.8 && !near) damage();
    if (clock > (kind === 0 ? 3 : kind === 4 ? 2.7 : 3.75)) {
      if (++miss >= 2) {
        damage();
        miss = 0;
      }
      choose();
    }
  }
  function gapCenter() {
    return 360 + (crown - 2) * 56 * sin(index * 1.75);
  }
  function paint(g: G) {
    const realm = realms[biome];
    g.save();
    if (!active) {
      if (!reduced)
        for (let i = 0; i < 19; i++) {
          const px = (seed + i * 199 + sin(elapsed + i) * 32) % 720,
            py = 200 + ((i * 107 + ((elapsed * (biome === 2 ? -38 : 43)) % 780) + 780) % 780);
          if (biome === 2) ring(g, px, py, 6, "#a0faff77");
          else if (biome === 4 || biome === 1) line(g, px, py, px - 4, py + 14, spark, 3);
          else oval(g, px, py, biome === 0 ? 7 : 3, 3, realm[5] + "ab");
        }
      if (elapsed < 2.6 || notice > 0) {
        g.globalAlpha = Math.min(1, Math.max(2.6 - elapsed, notice) * 3);
        g.fillStyle = "#051226eb";
        g.fillRect(87, 234, 546, 49);
        label(g, notice > 0 ? banner : title, 360, 258, 24, realm[5], 520);
      }
      g.restore();
      return;
    }
    if (art) g.drawImage(art, 0, 0);
    g.fillStyle = "#03092274";
    g.fillRect(0, 0, 720, 1000);
    if (final) {
      for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18 + (reduced ? 0 : elapsed * 0.2);
        line(g, 360 + 125 * cos(a), 360 + 125 * sin(a), 360 + 405 * cos(a), 360 + 405 * sin(a), night, 11);
      }
    }
    // Widen the arena in landscape without stretching its characters.
    const projection = g.getTransform();
    const aspect = Math.max(1, Math.abs(projection.a / projection.d));
    const fit = 1 / aspect;
    const ink = realms[kind][5];
    if (kind === 9) {
      // Two echoes guard the crown while it sweeps the sides of the arena.
      for (let i = 0; i < 2; i++) {
        g.save();
        const ex = i ? 601 : 119,
          ey = 370 + sin(age * 2 + i * 3) * 42;
        line(g, bx, by, ex, ey, ink, 4);
        g.translate(ex, ey);
        g.scale(0.48 * fit, 0.48);
        guardian(g, echoes[i], reduced ? 0 : age, seed, hit);
        g.restore();
      }
    }
    g.save();
    g.translate(bx, by);
    const scale = final && phase === 2 ? 1.24 : 0.94;
    g.scale(scale * fit, scale);
    guardian(g, kind, reduced ? 0 : age, seed, hit * 2);
    g.restore();
    g.fillStyle = "#070f27dc";
    g.fillRect(0, 175, 720, 66);
    label(g, final ? phaseTitles[phase] : realms[kind][1], 360, 198, 26, ink, 440);
    for (let i = 0; i < max; i++) {
      g.fillStyle = i < life ? ink : "#43475d";
      g.fillRect(160 + (400 * i) / max, 221, 400 / max - 5, 10);
    }
    g.fillStyle = "#05112e7a";
    g.fillRect(0, 483, 720, 424);
    const strike = kind === 4 ? 1.43 : kind === 9 ? 1.8 : 2.14;
    if (!retreat && clock < strike + 0.28) {
      g.fillStyle = clock >= strike ? "#ff3156b3" : "#ff496040";
      g.fillRect(barrier - 84, 483, 168, 424);
      line(g, barrier - 84, 489, barrier - 84 + 168 * Math.min(1, clock / strike), 489, "#ff7569", 8);
      label(g, "!", barrier, 850, 46, "#ff8875");
    }
    if (kind === 9 && clock < 1.26) {
      const beam = clock > 1.05 ? "#ff3641" : "#fc476680";
      line(g, 0, 685, gapCenter() - 103, 685, beam, clock > 1.05 ? 55 : 7);
      line(g, gapCenter() + 103, 685, 720, 685, beam, clock > 1.05 ? 55 : 7);
    }
    if (kind === 0) {
      line(g, 55, 811, 665, 811, "#95ffdf59", 6);
      line(g, x - 64, 805, x + 64, 805, "#8cfff0", 16);
    }
    if (kind === 2 || kind === 4 || kind === 9) {
      const gx = carrying ? u : dockX,
        gy = carrying ? v : dockY;
      ring(g, gx, gy, 54, "#63ffb5");
      ring(g, gx, gy, 63, "#c5fff5");
      if (carrying) line(g, x, y, gx, gy, "#70ffe8a5", 5);
      else label(g, "↳", gx, gy, 38, "#65ffad");
    }
    if (kind === 4 && clock > 1.1) {
      for (let i = 0; i < 7; i++)
        line(g, barrier + 25 * sin(i * 2), 491 + 57 * i, barrier + 25 * sin(i * 2 + 2), 548 + 57 * i, "#fff0a4", 5);
    }
    if (kind === 5) {
      oval(g, 720 - u, 1370 - v, 34, 34, "#ac5235");
      star(g, 720 - u, 1370 - v, 30, "#ff8570");
    }
    if (kind === 6) for (let i = 0; i < 3; i++) ring(g, 135 + 225 * i, 675, 76, "#acffcb85");
    if (kind === 7) {
      g.beginPath();
      g.ellipse(360, 692, 226, 144, 0, 0, tau);
      g.strokeStyle = "#ffffff60";
      g.lineWidth = 3;
      g.stroke();
    }
    if (!carrying && !done && (!flash || flash < 0.3) && (kind !== 8 || clock < 1.13 || clock > 2.7 || c.hintOn)) {
      g.save();
      g.translate(u, v);
      g.scale(fit, 1);
      g.translate(-u, -v);
      oval(g, u, v, 57, 57, "#fff18347");
      oval(g, u, v, 37, 37, "#53342a");
      star(g, u, v, 34, "#ffde56");
      g.restore();
      ring(g, u, v, 43 + 3 * sin(7 * elapsed), fragment ? "#7ffaff" : "#fff8bd");
      if (fragment) line(g, u - 18, v - 18, u + 18, v + 18, "#bfffff", 10);
      if (hold > 0) ring(g, u, v, 55, "#6bffce", Math.min(1, hold / (kind === 6 ? 0.62 : 0.36)));
    }
    if (travel > 0) line(g, x, y, bx, by, "#fff49e", travel * 45);
    if (earned && gift === 5) ring(g, 720 - x, y, 31, "#7bffff");
    g.save();
    g.translate(x, y);
    g.scale(fit, 1);
    oval(g, 0, 0, 29, 29, shock ? "#ff624c" : "#1a4674");
    star(g, 0, 0, 21, carrying ? "#ffe26d" : "white");
    g.restore();
    ring(g, x, y, 30, "#91fffd");
    if (armor) ring(g, x, y, 42, "#c3ff8d");

    if (carrying) ring(g, x, y, 39, "#ffc844");
    if (kind === 3 && fragment) {
      g.fillStyle = "#98ebffd4";
      g.fillRect(u - 31, v - 31, 62, 62);
      label(g, "✧", u, v, 42, "#fff");
    }
    if (kind === 9 && !done) {
      for (let i = 0; i < life; i++) {
        const a = age * 1.9 + (i * tau) / life;
        const xx = bx + 127 * cos(a),
          yy = by + 98 * sin(a);
        g.save();
        g.translate(xx, yy);
        g.scale(fit, 1);
        g.translate(-xx, -yy);
        oval(g, xx, yy, 15, 15, "#352140");
        star(g, xx, yy, 13, ink);
        g.restore();
      }
    }
    if (kind === 9 && life < 3) ring(g, bx, by, 108 + sin(age * 7) * 10, "#ffd66d");
    if (!retreat && clock > 1.1) label(g, realms[kind][2], barrier, 519, 19, "#ffc8bc", 157);
    g.fillStyle = "#030d24ea";
    g.fillRect(0, 907, 720, 93);
    label(g, done ? "¡Victoria!" : carrying ? "Return to the green ring" : orders[kind], 360, 932, 26, "white");
    label(
      g,
      miss ? "Catch the next star or lose a heart" : "Drag to gold  ·  Avoid red  ·  Arrow keys",
      360,
      973,
      23,
      miss ? "#ff907e" : "#9dffee",
    );
    if (flash > 0) {
      g.fillStyle = "#070f28c9";
      g.fillRect(0, 565, 720, 121);
      label(g, realm[0], 360, 601, 38, ink);
      label(g, earned ? banner : "Drag to the golden star", 360, 653, 26, "white");
    }
    g.restore();
  }
  function bind(scene: Scene) {
    const { down, up, move, act, dir, solve, hint } = scene;
    scene.down = (p) => (active ? aim(p) : down?.call(scene, p));
    scene.move = (p) => (active ? aim(p) : move?.call(scene, p));
    scene.up = (p) => {
      if (!active) up?.call(scene, p);
    };
    scene.dir = (d) => {
      if (!active) dir?.call(scene, d);
    };
    scene.act = () => {
      if (!active) act?.call(scene);
    };
    scene.hint = () => {
      if (active) aim({ x: u, y: v });
      else hint?.call(scene);
    };
    scene.solve = () => {
      if (!active) return solve?.call(scene);
      target.x = u;
      target.y = v;
      return target;
    };
    Object.assign(scene, {
      encounter: () => active && !flash,
      realm: () => ({ biome, kind, gift, phase, active, level, life, earned, echoes, crown }),
    });
  }
  return { begin, bind, tick, paint, gain, reset, active: () => active, rate: () => (drift > 0 ? 0.72 : 1) };
}
