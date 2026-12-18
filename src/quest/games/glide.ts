import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { thumbs, axes } from "./thumbs";
import { T } from "../spoken";
import { S } from "../store";
let best = 0;
const counts = [T.chargeOne, T.chargeTwo, T.chargeThree, T.count4],
  sides = [-1, 1],
  glows = [{ hl: 0 }, { hl: 1 }];
// A single reusable kick envelope, armed by the first user gesture.
function percussion() {
  let bus: AudioContext | undefined,
    osc: OscillatorNode | undefined,
    amp: GainNode | undefined;
  return {
    arm() {
      if (typeof window === "undefined" || S().muted) return;
      try {
        if (!bus) {
          bus = new AudioContext();
          osc = bus.createOscillator();
          amp = bus.createGain();
          amp.gain.value = 0;
          osc.connect(amp).connect(bus.destination);
          osc.start();
        }
        if (bus.state === "suspended") void bus.resume().catch(() => {});
      } catch {}
    },
    hit(accent: boolean) {
      if (!bus || !osc || !amp || S().muted) return;
      const now = bus.currentTime;
      osc.frequency.setValueAtTime(accent ? 205 : 148, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.12);
      amp.gain.setValueAtTime(accent ? 0.2 : 0.13, now);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      amp.gain.setValueAtTime(0, now + 0.21);
    },
    close() {
      if (bus) {
        void bus.close().catch(() => {});
        bus = undefined;
      }
    },
  };
}
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, oval, ring, type G } from "./field";
export const vuelo: GameDef = {
  id: "vuelo",
  mechanic: "flappy",
  name: { es: "Vuelo del Ángel", en: "Angel Flight" },
  icon: "🕊️",
  goal: 3,
  theme: "sunset",
  howto: {
    es: "Toca para subir. La pluma nombrada te protege de un choque.",
    en: "Tap to rise. The named feather protects you from one crash.",
  },
  make: (c) => guided(c, "vuelo", () => thumbs(c, "vuelo", glide(c, true))),
};
const X = 166,
  total = 36;
type Gate = { x: number; y: number; r: number };
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 28,
  col = "#fff3ce",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function glide(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const gates: Gate[] = [];
  const featherSlot = (i: number) => {
    const slot = i % 12;
    return slot === 2 || slot === 5 || slot === 8 || slot === 10;
  };

  let dist = 405;
  for (let i = 0; i < total; i++) {
    const part = Math.floor(i / 12);
    if (featherSlot(i) && part !== 1) dist += 56;
    // The finish can rise more than 200 units immediately after a low
    // feather. Allow a second wing stroke to clear that climb.
    if (i === total - 1) dist += 98;
    gates.push({
      x: dist,
      y:
        559 +
        112 * Math.sin(i * 0.91 + level) +
        51 * Math.cos(1.62 * i + level),
      r: 145 - 2.8 * level - 6 * part + (featherSlot(i) ? 22 : 0),
    });
    // Leave room to reach either feather from the previous opening.
    if (featherSlot(i)) {
      const center = gates[i - 1].y;
      gates[i].y = center + Math.max(-52, Math.min(52, gates[i].y - center));
    }
    dist +=
      i === 11
        ? 307
        : i >= 12 && i < 24
          ? 252
          : 267 + Math.round(31 * Math.sin(i + level)) - part * 11;
  }
  const finish = dist;
  let y = 565,
    v = 0,
    z = 0,
    ready = true,
    dead = 0,
    passed = 0,
    home = 0,
    flaps = 0,
    lock = 0,
    perfect = 0,
    combo = 0,
    air = 0;
  // Give the four recorded counts room before the faster instrumental bars.
  const speed = () =>
    rhythm() ? (beatPosition() < 4 ? 107 : 210) : 184 + z * 0.004;
  const drum = percussion();
  const widened = new Uint8Array(total);
  const centerPaid = new Uint8Array(total),
    cleanPaid = new Uint8Array(total);
  let missed: Round | undefined,
    assistedGate = -1,
    unsteered = -1,
    cracks = 0,
    flash = 0,
    flashGate = -1,
    shatterSide = 1,
    evening = 0,
    transition = 0,
    clap = 0,
    beatsWon = 0,
    wordSafe = 0,
    returns = 0,
    failedQuota = false,
    streakTime = 0;
  const quota = () => (radio ? Math.ceil(((home / 12 + 1) * c.goal) / 3) : 0);
  const beatPosition = () => (z - gates[12].x + 252) / 126;
  const breathing = (i: number) => i % 4 === 1;
  const fragile = (i: number) => i % 7 === 4;
  const breathAngle = (i: number) =>
    i >= 12 && i < 24
      ? Math.PI * (beatPosition() + 0.5)
      : air * (1.95 + 0.04 * level) + i;
  const opening = (i: number) => Math.cos(breathAngle(i)) >= 0;
  const wind = (i: number) => (i % 5 === 3 ? (i % 2 ? 1 : -1) : 0);
  const night = () => Math.floor(passed / 10) % 2 === 1;
  const pathZ = new Float64Array(96),
    pathY = new Float64Array(96);
  let head = 0,
    samples = 0;
  function trail() {
    if (samples && z - pathZ[(head + 95) % 96] < 4) return;
    pathZ[head] = z;
    pathY[head] = y;
    head = (head + 1) % 96;
    samples = Math.min(96, samples + 1);
  }
  function echo() {
    const i = Math.min(total - 1, Math.max(1, passed)),
      at = z - (gates[i].x - gates[i - 1].x);
    let b = (head + 95) % 96;
    for (let j = 1; j < samples; j++) {
      const a = (b + 95) % 96;
      if (pathZ[a] <= at)
        return (
          pathY[a] +
          ((pathY[b] - pathY[a]) * (at - pathZ[a])) / (pathZ[b] - pathZ[a])
        );
      b = a;
    }
    return pathY[b];
  }
  let call: Round | undefined,
    shield = false,
    saves = 0,
    last = -1;
  let friend = -1,
    beat = -1,
    bonusGate = -1,
    wide = -1,
    brushed = -1,
    announced = -1,
    ringed = -1,
    perfectRow = true;

  const remainingFlight = () => Math.max(0, Math.min(5, friend - passed + 1));
  const rhythm = () => passed >= 12 && passed < 24;
  function radius(i: number) {
    // A breathing gate uses a single oscillator, peaking as the bird crosses
    // the drum gate. Lift its baseline instead of clamping motion mid-cycle.
    const min = featherSlot(i) ? 132 : 96;
    const breath = breathing(i);
    const amplitude = breath ? 22 + level * 0.55 : i >= 12 && i < 24 ? 7 : 0;
    const wave = breath
      ? Math.sin(breathAngle(i))
      : Math.cos(beatPosition() * Math.PI * 2);
    return (
      Math.max(min + amplitude, gates[i].r) +
      amplitude * wave +
      (widened[i] ? 19 : 0) +
      (bonusGate === i ? 19 : 0)
    );
  }
  const medal = () =>
    passed >= 30
      ? T.powerGold
      : passed >= 20
        ? T.silverG
        : passed >= 10
          ? T.bronzeG
          : "";
  function feather(gate: Gate, dx: number) {
    if (!radio) return;

    if (
      !call &&
      last !== passed &&
      featherSlot(passed) &&
      c.progress < quota()
    ) {
      if (missed) {
        call = missed;
        missed = undefined;
        c.say(call.target.es);
      } else call = c.round(2);
      last = passed;
    }
    if (!call || dx > 15) return;
    const r = call,
      w = r.target,
      offset = y - gate.y;
    call = undefined;
    // A center line miss keeps the feather in circulation without a grade.
    if (
      unsteered === passed ||
      Math.abs(offset) < 8 ||
      Math.abs(offset) > 106
    ) {
      missed = r;
      c.fx.popup(X, y - 52, "↻ " + w.es, "#ffe4a5");
      return;
    }
    const ok = r.options[offset > 0 ? 1 : 0] === w;
    c.answer(ok, X, y, w);
    if (ok) {
      shield = true;
      bonusGate = passed + 1;
      friend = passed + 5;
      c.fx.burst(X, y, "#85ffed", 32);
      c.fx.popup(X, y - 40, "+ ◈", "#bbffff");
      c.say(T.friendG);
    } else {
      missed = r;
      shield = false;
      combo = 0;
      perfectRow = false;
      friend = -1;
      wordSafe = 0.53;
      c.fx.burst(X, y, "#ff6755", 38);
    }
  }
  function flap() {
    if (dead || c.over || lock > 0) return;
    unsteered = -1;
    drum.arm();
    if (
      rhythm() &&
      Math.abs(beatPosition() - Math.round(beatPosition())) < 0.17
    ) {
      const next = gates[passed].x - z > 55 ? passed : passed + 1;
      if (!widened[next]) {
        widened[next] = 1;
        wide = next;
        beatsWon++;
        clap = 0.4;
        c.fx.popup(X, y - 33, "+19", "#fc7");
      }
    }
    ready = false;
    v = -306;
    lock = 0.105;
    flaps++;
    c.sfx("flip");
  }
  function rescue() {
    assistedGate = unsteered = passed;
    combo = 0;
    perfectRow = false;
    y = gates[passed]?.y ?? 540;
    v = 0;
  }
  function crash() {
    if (shield) {
      shield = false;
      saves++;
      rescue();
      c.fx.burst(X, y, "#9cfcff", 32);
      return;
    }
    perfectRow = false;
    head = samples = 0;
    beat = -1;
    wordSafe = 0;
    if (call) missed = call;
    widened.fill(0);
    friend = wide = bonusGate = -1;
    best = Math.max(best, passed);
    if (radio && medal()) c.say(medal());
    call = undefined;
    last = -1;
    dead = 1.05;
    combo = 0;
    c.fx.burst(X, y, "#ff6651", 48);
    c.hurt(X, y);
  }
  function tick(dt: number) {
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        passed = home;
        z = home ? gates[home - 1].x + 55 : 0;
        transition = 0;
        evening = night() ? 1 : 0;
        brushed = announced = assistedGate = unsteered = flashGate = -1;
        flash = clap = streakTime = 0;
        failedQuota = false;
        ready = true;
        v = lock = 0;
        y = gates[home].y + 22;
      }
      return;
    }
    if (ready) return;
    air += dt;
    trail();
    wordSafe = Math.max(0, wordSafe - dt);
    transition = Math.max(0, transition - dt);
    evening = Math.min(1, Math.max(0, evening + dt * (night() ? 1 : -1)));
    flash = Math.max(0, flash - dt);
    clap = Math.max(0, clap - dt);
    streakTime = Math.max(0, streakTime - dt);
    if (rhythm() && Math.floor(beatPosition()) !== beat) {
      beat = Math.floor(beatPosition());
      drum.hit(beat % 4 === 0);
      if (radio && !call && beat >= 0 && beat < 4) c.say(counts[beat % 4]);
    }
    z += dt * speed();
    lock = Math.max(0, lock - dt);
    y += dt * v + dt * dt * 510;
    v += 1020 * dt;
    if (y < 194 || y > 939) {
      crash();
      return;
    }
    const a = gates[passed];
    if (a) {
      const dx = a.x - z;

      if (dx > 90 && dx < 172) v += dt * wind(passed) * 155;
      if (passed % 4 === 0 && dx < 255 && announced !== passed && !call) {
        announced = passed;
        if (radio && !rhythm()) c.say(T.centerG);
      }
      if (
        passed % 4 === 0 &&
        Math.abs(dx) < 5 &&
        Math.abs(y - a.y) < 22 &&
        assistedGate !== passed &&
        ringed !== passed &&
        !centerPaid[passed]
      ) {
        ringed = passed;
        centerPaid[passed] = 1;
        c.fx.burst(X, y, "#ffdf5f", 18);
        c.extraCoins += 2;
        c.fx.popup(X, y - 39, "+2", "#ffe083");
      }
      if (
        !wordSafe &&
        Math.abs(dx) < 55 &&
        Math.abs(a.y - y) > radius(passed) - 21
      ) {
        if (
          fragile(passed) &&
          brushed !== passed &&
          Math.abs(a.y - y) < radius(passed) + 15
        ) {
          brushed = flashGate = passed;
          flash = 0.65;
          cracks++;
          shatterSide = y < a.y ? -1 : 1;
          c.fx.burst(X, y, "#ffc383", 23);
          rescue();
          c.sfx("pop");
          return;
        }
        crash();
        return;
      }
      feather(a, dx);
      if (c.over) return;
      if (dx < -55) {
        if ((passed + 1) % 12 === 0 && c.progress < quota()) {
          // Loop the same stretch without scoring, losing health or opening the guardian.
          returns++;
          dead = 1.25;
          failedQuota = true;
          last = -1;
          head = samples = 0;
          widened.fill(0);
          friend = wide = bonusGate = -1;
          beat = -1;
          perfectRow = false;
          combo = 0;
          return;
        }
        passed++;
        best = Math.max(best, passed);
        if (passed % 10 === 0) {
          transition = 2;
          if (radio) c.say(night() ? T.nightG : T.dayG);
        }
        if (passed === 12) beat = -1;
        if (assistedGate !== passed - 1 && Math.abs(y - a.y) < 44) {
          combo++;
          if (combo % 5 === 0) shield = true;
          if (!cleanPaid[passed - 1]) {
            perfect++;
            cleanPaid[passed - 1] = 1;
          }
          c.sfx("tick");
        } else combo = 0;
        if (passed % 12 === 0 && passed < total) {
          if (perfectRow) {
            c.extraCoins += 4;
            streakTime = 1.45;
          }
          perfectRow = true;
          home = passed;
          c.sfx("good");
        }
      }
    }
    if (z >= finish) {
      if (radio) c.say(medal());
      c.extraCoins += Math.floor(perfect / 3);
      c.finish(true);
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 125);
    for (let i = 0; i < n && !c.over; i++) tick((dt * c.speed) / n);
  }
  let lastInput = 0,
    step = 0.12;
  function solve() {
    if (dead || c.over) return;
    const a = gates[passed];
    const target = a
      ? a.y + (call ? (call.target === call.options[0] ? -57 : 57) : 0)
      : 545;
    const elapsed = air - lastInput;
    lastInput = air;
    if (elapsed > 0) step = step * 0.6 + elapsed * 0.4;
    const dt = Math.max(0.09, Math.min(0.2, step));
    if (call && a && a.x - z > 15) {
      // Decide against the predicted contact height. Let gravity carry a low pickup.
      const remaining = (a.x - z - 15) / speed();
      if (remaining < 0.58) {
        // Sample possible future taps. Only the next input is committed.
        let cost = Infinity,
          now = false;
        const steps = Math.ceil(remaining / dt);
        for (let mask = 0; mask < 1 << steps; mask++) {
          let altitude = y,
            velocity = v,
            risk = 0;
          for (let k = 0; k < steps; k++) {
            const seconds = Math.min(dt, remaining - k * dt);
            if (mask & (1 << k)) velocity = -306;
            altitude += velocity * seconds + 510 * seconds * seconds;
            velocity += 1020 * seconds;
            if (remaining - k * dt < 0.32)
              risk += Math.max(0, Math.abs(altitude - a.y) - 97) * 4;
          }
          const distance =
            Math.abs(altitude - target) + risk + 0.03 * Math.abs(velocity);
          if (distance < cost) {
            cost = distance;
            now = !!(mask & 1);
          }
        }
        if (now) flap();
        return;
      }
    }
    if (ready || (v > -185 && y + v * dt + 510 * dt * dt > target + 45)) flap();
  }
  function bird(g: G, x: number, y: number, ghost: boolean) {
    g.save();
    g.translate(x, y);
    g.rotate(Math.max(-0.42, Math.min(0.73, v / 751)));
    if (ghost) g.globalAlpha = 0.58;
    line(g, -12, 3, -41, -7, "#8bc8ee", 12);
    oval(g, 0, 0, 27, 19, "#f7feff");
    oval(g, 19, -8, 14, 15, "#fff");
    line(g, 31, -6, 42, -4, "#ffb039", 7);
    oval(g, 22, -12, 4, 4, "#1c355a");
    g.rotate(0.9 * Math.sin(air * 19));
    oval(g, -13, -7, 19, 11, ghost ? "#b4f4ff" : "#82baf7");
    line(g, -26, -8, -10, -6, "#d7faff", 4);
    g.restore();
  }
  function draw(g: G) {
    g.fillStyle = "#6095ce";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    if (evening > 0) {
      g.save();
      g.globalAlpha = evening;
      g.fillStyle = "#0b0d39c9";
      g.fillRect(0, 0, 720, 1000);
      for (let i = 0; i < 90; i++)
        oval(
          g,
          (((i * 193 - z * 0.08) % 720) + 720) % 720,
          208 + ((i * 133) % 740),
          2,
          2,
          "#fff2be",
        );
      g.restore();
    }
    const view = axes(c).wide;
    g.save();
    g.translate(508, 0);
    g.scale(1 / view, 1);
    g.translate(-508, 0);
    // Set the sun below the horizon before the moon rises, and reverse at dawn.
    const moon = evening >= 0.5;
    const skyY = 345 + Math.sin(evening * Math.PI) * 780;
    oval(
      g,
      508,
      skyY,
      moon ? 59 : 100,
      moon ? 59 : 100,
      moon ? "#d7eaf9" : "#ffe0a2",
    );
    if (moon) oval(g, 529, skyY - 16, 51, 51, "#242554");
    g.restore();
    if (evening > 0) {
      g.save();
      g.globalAlpha = evening;
      for (let j = 0; j < 3; j++) {
        const u = (air * 0.47 + j * 0.36) % 2.6;
        if (u > 1) continue;
        const x = 780 - u * 900,
          h = 220 + j * 115 + u * 240;
        line(g, x, h, x + 88, h - 24, "#acf6ff52", 4);
        oval(g, x, h, 4, 4, "#ffefb9");
      }
      g.restore();
    }
    for (let i = 0; i < 13; i++) {
      const x = 903 - ((z * 0.19 + i * 391) % 1120),
        v = 297 + i * 57;
      oval(g, x, v, 140, 29, "#fff4");
      oval(g, x - 39, v - 27, 57, 42, "#fff3");
    }
    for (let i = 0; i < 7; i++) {
      const x = 918 - ((z * 0.39 + 183 * i) % 1230);
      oval(g, x, 992, 195, 247 + 113 * Math.cos(i * 4), "#33356470");
    }

    g.save();
    g.scale(1 / view, 1);
    for (
      let i = Math.max(0, passed - 1);
      i < Math.min(total, passed + 6);
      i++
    ) {
      const a = gates[i],
        x = X + a.x - z,
        col =
          (i + 1) % 12 === 0
            ? "#ffcf67"
            : fragile(i)
              ? "#ffb77a"
              : breathing(i)
                ? "#bb9dff"
                : "#7ee0d5";
      for (const j of sides) {
        const v = a.y + j * radius(i);
        if (j === 1) {
          if (i % 4 === 0) ring(g, x, a.y, 29, "#ffdc45");
          if (i % 5 === 3) {
            slab(g, x - 172, 237, 82, 659, "#b3fbea40");
            text(g, i % 2 ? "baja" : "sube", x - 131, 390, 20);
            for (let k = 0; k < 4; k++) {
              const yy =
                  278 + ((((k * 144 + air * wind(i) * 124) % 580) + 580) % 580),
                xx = x - 131 + 8 * Math.sin(air * 4 + k);
              g.save();
              g.translate(xx, yy);
              g.rotate(wind(i) * 0.45);
              oval(g, 0, 0, 6, 13, "#cafcf6");
              line(g, 0, -14, 0, 16, "#558eac", 2);
              g.restore();
            }
          }
        }
        slab(
          g,
          x - 31,
          j === 1 ? v : 127,
          62,
          j === 1 ? 992 - v : v - 127,
          "#304466",
          9,
        );
        line(
          g,
          x - 15,
          j === 1 ? v + 19 : 156,
          x - 15,
          j === 1 ? 949 : v - 19,
          "#537698",
          10,
        );
        slab(g, x - 39, j === 1 ? v : v - 24, 78, 24, col, 10);
        if (evening > 0.1) {
          g.save();
          g.globalAlpha = evening;
          line(g, x - 37, v, x + 37, v, "#9efaff4b", 16);
          line(g, x - 37, v, x + 37, v, "#eaffff", 4);
          g.restore();
        }
        if (fragile(i)) {
          line(g, x - 14, v + j * 3, x + 7, v + j * 27, "#472343", 5);
          line(g, x + 7, v + j * 27, x - 6, v + j * 40, "#472343", 4);
          if (flashGate === i && shatterSide === j) {
            slab(g, x - 36, v + (j === 1 ? 0 : -23), 72, 23, "#643c45", 7);
            if (flash > 0)
              for (let k = 0; k < 9; k++) {
                const u = 1 - flash / 0.65;
                oval(
                  g,
                  x + Math.sin(k * 31) * u * 95,
                  v - j * u * 72 + u * u * 147,
                  5,
                  6,
                  col,
                );
              }
          }
        }
        if (j === 1) {
          const yy = Math.min(912, v + 64);
          slab(g, x - 47, yy - 16, 94, 32, "#172642", 9);
          text(g, fragile(i) ? "frágil" : "piedra", x, yy, 20, col);
        }
        if (j === -1 && breathing(i)) {
          const yy = Math.max(270, v - 57);
          slab(g, x - 57, yy - 17, 114, 34, "#261c45", 9);
          const expanding = opening(i);
          text(g, expanding ? "↑ abre" : "↓ cierra", x, yy, 21, "#ebddff");
          for (const side of sides) {
            const tip = a.y + side * (radius(i) - 18);
            const tail = tip - side * (expanding ? 11 : -11);
            line(g, x - 51, tail, x - 43, tip, "#fff0a3", 4);
            line(g, x - 35, tail, x - 43, tip, "#fff0a3", 4);
          }
        }
        if (widened[i] || i === bonusGate)
          line(g, x - 32, v + j * 10, x + 32, v + j * 10, "#fff474", 5);
      }
    }
    if (call) {
      const a = gates[passed];
      for (let i = 0; i < 2; i++) {
        const w = call.options[i];
        c.item(
          g,
          w,
          call.mode,
          X + a.x - z,
          a.y + (i ? 57 : -57),
          80,
          glows[+(c.hintOn && w === call.target)],
        );
      }
    }
    if (remainingFlight() && samples) {
      const shadow = echo();
      bird(g, 56, shadow, true);
      text(g, "× " + remainingFlight(), 55, shadow + 39, 19, "#e1ffff");
    }
    if (shield) ring(g, X, y, 42, "#a1feff");
    if (finish - z < 600) {
      const u = X + finish - z;
      oval(g, u, 644, 83, 25, "#b67547");
      line(g, u, 634, u, 455, "#fff9d8", 6);
      text(g, "⚑", u + 20, 454, 57);
    }
    g.fillStyle = "#273857";
    g.fillRect(0, 963, 720 * view, 37);
    for (let i = 0; i < 10; i++)
      oval(g, 799 - ((i * 91 + z) % 910), 971, 60, 19, "#4a7588");
    if (!dead) bird(g, X, y, false);
    g.restore();
    slab(g, 20, 152, 680, 57, "#192f52", 18);
    text(g, passed + " / " + total, 117, 180, 24);
    text(g, "⚑ " + home, 355, 180, 24);
    text(g, "× " + combo, 584, 180, 24);
    slab(g, 40, 232, 640, 40, "#132342e6", 15);
    text(
      g,
      (night() ? T.nightG : T.dayG) +
        "   ·   " +
        passed +
        " / " +
        total +
        "    " +
        medal() +
        "  ★ " +
        best,
      360,
      252,
      22,
    );
    if (transition > 0 || streakTime > 0) {
      slab(g, 225, 280, 270, 44, "#10203cee", 16);
      text(g, streakTime ? "◆  +4" : night() ? T.nightG : T.dayG, 360, 302, 25);
    }
    if (rhythm()) {
      const pos = beatPosition();
      const nearest = Math.round(pos);
      const windowOpen = Math.abs(pos - nearest) < 0.17;
      slab(g, 175, 888, 370, 62, "#101635ec", 22);
      for (let i = 0; i < 4; i++) {
        const cx = 235 + 82 * i,
          on = nearest % 4 === i;
        oval(
          g,
          cx,
          920,
          on ? 27 : 21,
          on ? 27 : 21,
          on
            ? clap
              ? "#7effda"
              : windowOpen
                ? "#ffe06d"
                : "#b3bef5"
            : "#435074",
        );
        text(g, String(i + 1), cx, 920, 22, on ? "#132342" : "#fff");
      }
      const marker = 360 + (pos - nearest) * 310;
      line(g, 207, 888, 513, 888, "#4b6488", 6);
      line(g, 307, 888, 413, 888, "#ffce60", 7);
      oval(g, marker, 888, 9, 9, windowOpen ? "#78ffcf" : "#fff");
      if (clap > 0)
        ring(
          g,
          235 + 82 * (nearest % 4),
          920,
          27 + (1 - clap / 0.4) * 28,
          "#7effda",
          clap / 0.4,
        );
    }
    if (ready || dead) {
      slab(g, 122, 718, 476, 112, "#111c3be8", 23);
      text(
        g,
        failedQuota
          ? "↻ " +
              c.progress +
              " / " +
              quota() +
              "  ·  " +
              (missed?.target.es ?? "")
          : dead
            ? "↶  ⚑ " + home
            : "↑   TAP",
        360,
        752,
        29,
      );
      text(g, medal() + "   ★ " + best, 360, 797, 23, "#ffe492");
    }
  }
  onSurge(c, () => {
    widened[passed] = 1;
    wide = passed;
    bonusGate = passed + 1;
    shield = true;
  });
  return {
    draw,
    update,
    solve,
    act: flap,
    dir(d: Dir) {
      if (d === "up") flap();
    },
    down(_: Pt) {
      flap();
    },
    destroy: drum.close,
    hint() {
      c.assisted = c.hintOn = true;
      if (call) c.say(call.target.es);
    },
    dbg: () => ({
      gates,
      word: call?.target.es,
      choice: call?.options.indexOf(call.target),
      pending: missed?.target.es,
      beat,
      flash,
      cracks,
      brushed,
      evening,
      beatsWon,
      transition,
      friend,
      remainingFlight: remainingFlight(),
      wide,
      bonusGate,
      returns,
      failedQuota,
      quota: quota(),
      medal: medal(),
      best,
      samples,
      echo: echo(),
      gap: passed < total ? radius(passed) : 0,
      gapText: Math.max(0, total - passed) + " gates left",
      y,
      v,
      z,
      shield,
      saves,
      ready,
      passed,
      home,
      dead,
      flaps,
      perfect,
      combo,
      air,
    }),
  };
}
