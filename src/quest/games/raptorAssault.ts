import { line, oval, ring, slab, type G } from "./field";

const windups = [1.62, 1.55, 1.83];
const liveTimes = [1.39, 1.42, 1.52];
const copper = "#c3806d", shell = "#3e4567", core = "#ffc576", hot = "#ff685b";
const night = "#141c38", green = "#78f9ce", blue = "#8de4ff";

export const raptorOrders = [
  "Carry the rescue up through the high ring",
  "Cross the live nets to fire at the wing",
  "Meet the moving rescue dock between swoops",
] as const;

function bird(g: G, x: number, y: number, side: number, beat: number) {
  g.save();
  g.translate(x, y);
  g.scale(side, 1);
  const wing = Math.sin(beat * 20) * 16;
  oval(g, -7, 5, 64, 37, night);
  line(g, -24, -6, -67, -27 - wing, copper, 15);
  line(g, -24, 13, -67, 22 + wing, shell, 12);
  line(g, -61, -25 - wing, -37, -5, hot, 5);
  oval(g, 12, -4, 28, 18, shell);
  line(g, 17, -10, 37, 0, core, 7);
  oval(g, 14, -8, 9, 7, green);
  g.restore();
}

export function raptorAssault() {
  let age = 0, volley = 0, lane = 1, warning = windups[0];
  function reset() {
    volley = age = 0;
    lane = 1;
    warning = windups[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    warning = windups[phase];
    if (!age) lane = Math.max(0, Math.min(3, Math.floor(x / 180)));
    age += dt;
    if (age > warning + liveTimes[phase] + .71) {
      volley++;
      age = 0;
    }
  }
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + liveTimes[phase]) return false;
    const live = age >= warning;
    const f = live ? (age - warning) / liveTimes[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // Two raptors braid their flight paths. The top edge remains a
      // clear crossing to the high rescue ring.
      for (let n = 0; n < 2; n++) {
        const side = (volley + n) % 2 ? -1 : 1;
        const head = 360 - side * 336;
        const u = head + side * 672 * f;
        const v = 705 + (n ? -1 : 1) * 100 * Math.cos(f * Math.PI);
        if (g && !live) {
          ring(g, head, v, 28, core);
          line(g, head, v, head + side * 340, 705, "#ff875675", 4);
        }
        if (live && Math.abs(x - u) < 47 && Math.abs(y - v) < 34) hit = true;
        if (g && live) bird(g, u, v, side, f);
      }
    } else if (phase === 1) {
      // Three nets drop across the firing rail. A white pole on the
      // fourth column marks clear air for this volley.
      for (let n = 0; n < 4; n++) {
        const u = 90 + 180 * n;
        if (n === (lane + 2) % 4) {
          if (g) line(g, u, 523, u, 866, "#9affdf70", 6);
          continue;
        }
        const fall = f * 1.42 - ((n + volley) % 3) * .12;
        if (g && !live) line(g, u, 533, u, 859, "#fa9f7e8c", 9);
        if (!live || fall < 0 || fall > 1) continue;
        const v = 491 + 403 * fall;
        if (Math.abs(x - u) < 54 && Math.abs(y - v) < 29) hit = true;
        if (g) {
          line(g, u - 52, v, u + 52, v, hot, 7);
          for (let i = -2; i <= 2; i++)
            line(g, u + i * 20, v - 48, u + i * 23 + 10, v + 8, "#ffb379a0", 3);
          oval(g, u - 49, v, 16, 14, core);
          oval(g, u + 49, v, 16, 14, core);
        }
      }
    } else {
      // A pair of diving guards crosses behind the dock. Each follows
      // the shown arc with a short offset between sorties.
      for (let n = 0; n < 2; n++) {
        const side = (volley + n) % 2 ? 1 : -1;
        const sweep = f * 1.25 - .22 * n;
        if (g && !live) {
          for (let step = 0; step < 7; step++) {
            const t = step / 6;
            const py = 551 + 303 * Math.sin(t * Math.PI);
            oval(g, 360 + side * (310 - 620 * t), py, 9, 6, "#ff8c745e");
          }
        }
        if (!live || sweep < 0 || sweep > 1) continue;
        const u = 360 + side * (310 - 620 * sweep);
        const v = 551 + 303 * Math.sin(sweep * Math.PI);
        if (Math.hypot(x - u, y - v) < 49) hit = true;
        if (g) bird(g, u, v, -side, sweep);
      }
    }
    return hit;
  }
  return { reset, update, cast, wind: () => Math.min(1, age / warning) };
}

export function drawRaptor(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 7 * Math.sin(age * 4) - 20 * hit);
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(.06 + .14 * Math.sin(age * 6) - wind * .25);
    g.fillStyle = shell;
    g.beginPath();
    g.moveTo(23, -47);
    g.lineTo(166, -97);
    g.lineTo(137, -8);
    g.lineTo(111, 68);
    g.lineTo(37, 37);
    g.closePath();
    g.fill();
    for (let n = 0; n < 4; n++) {
      const x = 76 + n * 23;
      line(g, x - 23, -29 + n * 6, x, -71 - n * 8, copper, 8);
      line(g, x - 23, -34 + n * 6, x - 3, -53 - n * 9, phase === 2 ? hot : blue, 4);
    }
    line(g, 61, 39, 88, 82, copper, 10);
    line(g, 86, 82, 111, 63, core, 5);
    g.restore();
  }
  oval(g, 0, 3, 121, 112, night);
  slab(g, -42, -78, 84, 69, shell, 18);
  oval(g, 0, -41, 67, 23, hit > 0 ? core : green);
  line(g, 2, -21, 2, 0, core, 10);
  ring(g, 0, 41, 30, wind > .7 ? hot : blue, Math.max(.3, wind));
  oval(g, 0, 41, 34, 29, wind > .7 ? core : copper);
  g.restore();
}
