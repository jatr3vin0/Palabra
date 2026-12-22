import { line, oval, ring, slab, type G } from "./field";

const windups = [1.58, 1.57, 1.74];
const discharge = [1.13, 1.32, 1.46];
const iron = "#315464", brass = "#ddb37a", teal = "#6de8e4", hot = "#ff7759";
const light = "#fff1be", shadow = "#092440";

export const drainOrders = [
  "Get beneath the plate, then hit the latch",
  "Open three valves along the pipe",
  "Catch the shell between the decks",
] as const;

const shaft = (lane: number) => 106 + 102 * lane;
const travel = (f: number, i: number) => f / 1.7 + (i % 6) * .43;
export function drainShellX(f: number, index: number) {
  const t = travel(f,index);
  return 102 + 516 * (1 - Math.abs(t % 2 - 1));
}
export function drainShellY(f: number, index: number) {
  const t = travel(f,index);
  const part = Math.floor(t);
  const level = 2 - Math.abs(part % 4 - 2);
  const next = 2 - Math.abs((part + 1) % 4 - 2);
  const jump = Math.max(0,(t-part-.82)/.18);
  return 590 + 114 * (level + (next - level) * jump);
}

export function drainShell(g: G, x: number, y: number, r: number, age: number, hostile: boolean) {
  g.save();
  g.translate(x,y);
  g.rotate(age);
  oval(g, 1, 3, 2.14*r, 1.92*r, shadow);
  oval(g, 0, 0, r*2, r*1.81, hostile ? "#aa4f44" : "#3c8688");
  oval(g, -r*.23, -r*.34, r*1.19, r*.81, hostile ? "#e98155" : "#89e6be");
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    line(g,Math.cos(a)*r*.34,Math.sin(a)*r*.30,Math.cos(a)*r*.84,Math.sin(a)*r*.75,shadow,3);
  }
  oval(g, 0, 0, r*.85, r*.72, hostile ? brass : teal);
  oval(g,-r*.17,-r*.16,r*.37,r*.25,light);
  g.restore();
}

export function drainAssault() {
  let age = 0, turn = 0, warning = windups[0], lane = 2;
  function reset() {
    age = turn = 0;
    warning = windups[0];
    lane = 2;
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    warning = windups[phase];
    if (age === 0) lane = Math.max(1, Math.min(4, Math.round((x - 106) / 102)));
    age += dt;
    if (age > warning + discharge[phase] + .64) {
      turn++;
      age = 0;
    }
  }
  const wind = () => Math.min(1, age / warning);
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + discharge[phase]) return false;
    const live = age >= warning;
    const t = live ? (age - warning) / discharge[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // The guardian pressurizes two sluices. The closest open lanes
      // remain neutral, and the jets match their warning columns.
      for (let n = 0; n < 2; n++) {
        const col = n === 0 ? lane : (lane + (turn % 2 ? 2 : 4)) % 6;
        const u = shaft(col);
        const top = 886 - 398 * Math.min(1, t * 2.35);
        if (live && Math.abs(x - u) < 42 && y >= top && y <= 902) hit = true;
        if (g) {
          slab(g, u - 33, 877, 66, 24, iron, 7);
          line(g, u - 27, 882, u + 27, 882, brass, 5);
          if (live) {
            slab(g, u - 41, top, 82, 884 - top, "#f67d65b6", 9);
            line(g, u - 19, top, u - 19, 881, light, 7);
            line(g, u + 17, top + 8, u + 17, 881, "#ffb69c", 6);
            for (let p = 0; p < 5; p++)
              oval(g, u + Math.sin(p * 3.3 + age * 21) * 22,
                881 - ((p * 63 + t * 710) % Math.max(4, 879 - top)), 12, 19, "#fff3cc");
          } else {
            line(g, u, 528, u, 878, "#f777599a", 7);
            ring(g, u, 879, 30, hot, wind());
          }
        }
      }
    } else if (phase === 1) {
      // The counter shells bank off the ends of two pipe decks. There
      // is always room to step up or down between the tracks.
      const direction = turn % 2 ? -1 : 1;
      const slide = 1 - Math.abs(t * 1.89 - 1);
      for (let deck = 0; deck < 2; deck++) {
        const sign = deck === 0 ? direction : -direction;
        const u = 360 + sign * 292 * slide;
        const v = 598 + deck * 188 - Math.sin(t * Math.PI) * 16;
        if (live && Math.hypot(x - u, y - v) <= 37) hit = true;
        if (g) {
          line(g, 60, v + 26, 662, v + 26, live ? "#ffa57a85" : "#e87e638a", 5);
          ring(g, 360 + sign * 292, v, 23, live ? light : hot, live ? .8 : wind());
          drainShell(g, u, v, 27, t * 8 * sign, true);
        }
      }
    } else {
      // Alternating gates push heavy water upward. The advancing crests
      // come in staggered bursts with two lit bypasses.
      for (let n = 0; n < 6; n++) {
        const u = shaft(n);
        if (n === lane || n === (lane + 3) % 6) {
          if (g) {
            line(g, u, 538, u, 898, "#86ffe768", 5);
            ring(g, u, 892, 19, teal, 1);
          }
          continue;
        }
        const z = t * 1.46 - ((n + turn) % 3) * .15;
        if (g) {
          slab(g, u - 34, 884, 68, 20, iron, 9);
          if (!live) line(g, u, 536, u, 885, "#ff8d727d", 5);
        }
        if (!live || z < 0 || z > 1) continue;
        const crest = 891 - 387 * z;
        const drift = Math.sin(z * Math.PI * 2 + n) * 13;
        if (Math.abs(x - u - drift) < 45 && Math.abs(y - crest) < 29) hit = true;
        if (g) {
          line(g, u, Math.min(890, crest + 112), u + drift, crest, "#68dcea9a", 29);
          oval(g, u + drift, crest, 88, 50, "#fd855fdb");
          line(g, u - 28 + drift, crest - 13, u + 28 + drift, crest - 13, light, 4);
        }
      }
    }
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawDrain(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 8 * Math.sin(age * 2.3) - hit * 18);
  for (let side = -1; side <= 1; side += 2) {
    const x = side * (82 + phase * 17);
    const sway = side * (.1 + wind * .31 + .08 * Math.sin(age * 4));
    g.save();
    g.translate(x, 20);
    g.rotate(sway);
    slab(g, -34, -43, 68, 124, iron, 17);
    slab(g, -39, -52, 78, 27, brass, 7);
    line(g, -31, -42, 31, -42, light, 4);
    oval(g, 0, 69, 57, 24, shadow);
    oval(g, 0, 69, 42, 13, wind > .65 ? hot : teal);
    g.restore();
  }
  slab(g, -67, -103, 134, 180, iron, 29);
  slab(g, -76, -86, 152, 128, "#587783", 21);
  oval(g, 0, -29, 113, 105, "#9b8568");
  oval(g, 0, -29, 86, 85, shadow);
  ring(g, 0, -29, 46, brass);
  for (let n = 0; n < 5; n++) {
    const a = age * (1.05 + .4 * phase) + n * Math.PI * .4;
    line(g, 0, -29, 39 * Math.cos(a), -29 + 39 * Math.sin(a), brass, 7);
  }
  oval(g, 0, -29, 30, 30, hit > 0 ? light : teal);
  slab(g, -32, 39, 64, 23, shadow, 5);
  for (let n = 0; n < 4; n++) line(g, -23 + 15*n, 45, -23 + 15*n, 56, light, 3);
  for (let n = 0; n <= phase; n++) {
    const z = (age * .72 + n * .31) % 1;
    oval(g, 65 + 20 * Math.sin(z * Math.PI + n), 75 - z * 113, 10, 15, "#c0fff087");
  }
  g.restore();
}
