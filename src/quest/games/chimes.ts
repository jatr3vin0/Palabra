import { pitches, vocal } from "./choir";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import { S } from "../store";
import { chimeBus } from "./radio";
function instrument() {
  const voices: OscillatorNode[] = [];
  const levels: GainNode[] = [];
  const ratios = [1, 1.5, 2];
  function note(i: number, chord: boolean) {
    if (typeof window === "undefined" || S().muted) return;
    const audio = chimeBus();
    if (!audio) return;
    const t = audio.currentTime;
    for (let j = 0; j < (chord ? 3 : 1); j++) {
      if (!voices[j]) {
        const osc = audio.createOscillator(),
          level = audio.createGain();
        osc.type = "triangle";
        level.gain.value = 0;
        osc.connect(level).connect(audio.destination);
        osc.start();
        voices.push(osc);
        levels.push(level);
      }
      const amp = levels[j].gain;
      voices[j].frequency.setValueAtTime(pitches[i] * ratios[j], t);
      amp.cancelScheduledValues(t);
      amp.setValueAtTime(0.0001, t);
      amp.linearRampToValueAtTime(
        (chord ? 0.034 : 0.065) / ratios[j],
        t + 0.009,
      );
      amp.exponentialRampToValueAtTime(0.0001, t + 0.56);
    }
  }
  function stop() {
    for (const v of voices) {
      v.stop();
      v.disconnect();
    }
    for (const level of levels) level.disconnect();
    voices.length = levels.length = 0;
  }
  return { note, stop };
}
import type { GameCtx, GameDef, Dir, Pt } from "../engine";
import { line, slab, oval, ring, type G } from "./field";
export const simon: GameDef = {
  id: "simon",
  mechanic: "sequence-memory",
  name: { es: "Simón Dice", en: "Simon Says" },
  icon: "🧠",
  theme: "night",
  goal: 2,
  howto: {
    es: "Repite el ritmo. Algunas luces se convierten en palabras.",
    en: "Repeat the rhythm. Some lights turn into spoken words.",
  },
  make: (c) => guided(c, "simon", () => chimes(c, true)),
};
const tones = ["flip", "jump", "tick", "pop"] as const;
const dirs: Dir[] = ["up", "left", "right", "down"],
  colors = ["#ff8269", "#6cafff", "#ffc65b", "#54dfba"];

function text(
  g: G,
  t: string,
  u: number,
  v: number,
  size = 28,
  col = "#fff5de",
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, u, v);
}
type Phase = "listen" | "echo" | "retry" | "extend" | "coda";
export function chimes(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const keys = instrument();
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const limit = 9;
  const movements = level === 1 ? 8 : level === 2 ? 10 : 12;
  const angle = ((level - 1) * Math.PI) / 5;
  const x = [0, -1, 1, 0].map(
    (d, i) =>
      360 +
      207 *
        (d * Math.cos(angle) -
          (i === 0 ? -1 : i === 3 ? 1 : 0) * Math.sin(angle)),
  );
  const y = [0, -1, 1, 0].map(
    (d, i) =>
      574 +
      207 *
        (d * Math.sin(angle) +
          (i === 0 ? -1 : i === 3 ? 1 : 0) * Math.cos(angle)),
  );
  let perfect = 0,
    shield = false,
    clean = true,
    reverse = false,
    boss = false,
    duet = false,
    beat = 0,
    remix = 0;
  const step = () =>
    rounds === 2
      ? 0.94
      : rounds >= 10
        ? Math.max(0.29, 0.36 - (rounds - 10) * 0.065)
        : 0.69 - rounds * 0.029;
  let windowLength = 0,
    opening = 0,
    thump = 0,
    response = 0;
  const live = () =>
    phase === "echo" && (!boss || (timer <= opening && timer > 0));
  const pulse = () =>
    Math.max(0.24, 0.47 - Math.max(0, rounds - 9) * 0.055 - index * 0.015);
  function callBeat() {
    if (set) {
      spoken = set.options[seq[index]].es;
      c.say(spoken);
    } else signal(seq[index]);
    phase = "echo";
    beat = 0;
    opening = 1.03 - level * 0.026 - index * 0.036;
    windowLength = opening + Math.max(0.82, 0.99 - index * 0.035);
    timer = windowLength;
  }
  const score = () => (reverse ? seq.length - index - 1 : index);
  const seq: number[] = [];
  let phase: Phase = "listen",
    index = 0,
    timer = 0.92,
    flash = -1,
    lit = 0,
    lock = 0,
    failed = -1,
    rounds = 0;
  // Four fixed instrument names. Play a solo inside the prefix, once per instrument.
  const set = radio ? c.round(4, { speak: false, mode: "w2p" }) : undefined;
  function cue() {
    if (set) c.setPrompt({ say: "", sub: "♫   " + seq.length + " / " + limit });
  }
  const credited = new Set<number>();
  let solo = -1,
    spoken = "";
  function soloAt() {
    if (!set || rounds === 0 || rounds > c.goal) return -1;
    const lead = set.options.indexOf(set.target);
    return seq.indexOf((lead + rounds - 1) % 4);
  }
  function mark(ok: boolean) {
    if (!set || score() !== solo || credited.has(rounds)) return;
    const i = seq[score()],
      w = set.options[i];
    c.answer(ok, x[i], y[i], w, true);
    if (ok) {
      credited.add(rounds);
      shield = true;
    } else c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
  }
  function append() {
    let pad = Math.floor(Math.random() * 4);
    if (pad === seq[seq.length - 1] && pad === seq[seq.length - 2])
      pad = (pad + 1) % 4;
    if (seq.length < 4) while (seq.includes(pad)) pad = (pad + 1) % 4;
    seq.push(pad);
  }
  for (let i = 0; i < 3; i++) append();
  cue();
  function signal(i: number, chord = false) {
    flash = i;
    lit = 0.35;
    if (radio) keys.note(i, chord);
    else c.sfx(tones[i]);
  }
  // Never cover a spoken solo with the visual half of a duet.
  const voiceIndex = () => (solo === 1 ? 3 : 2);
  function fail(timing = false) {
    clean = false;
    perfect = 0;
    const language =
      !timing &&
      !!set &&
      (boss ||
        (duet && score() === voiceIndex()) ||
        (score() === solo && !credited.has(rounds)));
    const expected = seq[score()];
    if (language && set) {
      if (boss || (duet && score() === voiceIndex()))
        c.answer(false, x[expected], y[expected], set.options[expected], true);
      else mark(false);
    }
    response = -0.62;
    if (!language && shield) {
      shield = false;
      timer = 2.6;
      if (boss) {
        phase = "listen";
        timer = 0.95;
        spoken = "";
      }
      flash = seq[score()];
      lit = 0.65;
      if (radio) c.say(T.shieldCh);
      c.fx.popup(360, 532, T.shieldCh, "#fc8");
      return;
    }
    failed = index;
    phase = "retry";
    timer = 1.75;
    flash = seq[score()];
    lit = 1.35;
    if (!language) c.hurt(x[flash], y[flash]);
  }
  function strike(i: number) {
    if (c.over || phase !== "echo" || lock > 0 || i < 0) return;
    if (boss && !live()) {
      fail(true);
      return;
    }
    if (i !== seq[score()]) {
      fail();
      return;
    }
    if (boss) {
      response = 0.48;
      c.fx.burst(x[i], y[i], colors[i], 24);
      const center = opening * 0.5;
      if (Math.abs(timer - center) < 0.16) {
        c.extraCoins++;
        c.fx.popup(360, 450, "♪ +1", "#ffed8b");
      }
    }
    mark(true);
    signal(i);
    index++;
    lock = 0.11;
    timer = rounds >= 10 ? 2.2 : 3.8;
    if (index < seq.length && boss) {
      phase = "listen";
      timer = Math.max(0.32, 0.52 - index * 0.04);
      spoken = "";
      return;
    }
    if (index === seq.length) {
      if (clean && ++perfect === 3) {
        shield = true;
        perfect = 0;
        if (radio) c.say(T.slotShield);
      }
      if (clean && reverse) c.extraCoins += 2;
      if (clean && boss) c.extraCoins += 4;
      clean = true;
      rounds++;
      phase = boss ? "coda" : "extend";
      timer = 1.05;
      c.fx.burst(x[i], y[i], colors[i], 13);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    lit = Math.max(0, lit - dt);
    lock = Math.max(0, lock - dt);
    timer -= dt;
    thump = Math.max(0, thump - dt);
    response = Math.sign(response) * Math.max(0, Math.abs(response) - dt);
    if (phase === "echo" && (boss || rounds >= 10)) {
      beat -= dt;
      if (beat <= 0) {
        beat = pulse();
        thump = 0.16;
        c.sfx("tick");
      }
    }
    if (timer > 0) return;
    if (phase === "echo") {
      fail(true);
      return;
    }
    if (phase === "coda") {
      if (remix < seq.length) {
        const p = seq[remix++];
        signal(p, true);
        if (radio && set) {
          spoken = set.options[p].es;
          vocal(c, spoken, pitches[p]);
        }
        timer =
          (radio && typeof window !== "undefined" && S().slow ? 1.34 : 1.09) *
          c.speed;
        return;
      }
      c.finish(true);
      return;
    }
    if (phase === "retry" || phase === "extend") {
      if (phase === "extend") {
        if (rounds % 5 === 0 && set) {
          set.options = [...set.options.slice(1), set.options[0]];
          seq.splice(0, seq.length);
          for (let j = 0; j < 4; j++) append();
        }
        append();
        reverse =
          rounds === 3 ||
          rounds === 8 ||
          (level >= 4 && rounds === 5 + (level % 2));
        boss = rounds === movements - 1;
        duet =
          rounds === 4 ||
          rounds === 7 ||
          (level >= 7 && rounds === 9 + (level % 2));
        if (boss) {
          seq.length = 5;
          index = 0;
          reverse = duet = false;
        }
      }
      spoken = "";
      if (radio) {
        const msg = boss
          ? rounds >= 10
            ? T.hurryCh
            : ""
          : reverse
            ? T.reverseCh
            : rounds === 2
              ? T.slowCh
              : rounds === 10
                ? T.hurryCh
                : rounds === 5
                  ? T.flyFast
                  : "";
        if (msg) c.say(msg);
      }
      solo = soloAt();
      cue();
      phase = "listen";
      if (!boss) index = 0;
      timer = 1.1 * c.speed;
      return;
    }

    if (boss) {
      callBeat();
      return;
    }
    if (spoken) cue();
    spoken = "";
    if (index === seq.length) {
      phase = "echo";
      index = 0;
      timer = 4.4;
      return;
    }
    if (duet && set && index === voiceIndex() - 1) {
      signal(seq[index++]);
      spoken = set.options[seq[index++]].es;
      vocal(c, spoken, -1);
      timer = 1.45 * c.speed;
      return;
    }
    if (set && index === solo) {
      const w = set.options[seq[index++]];
      spoken = w.es;
      c.setPrompt({ say: w.es, es: w.es });
      flash = -1;
      c.say(w.es);
      timer = 1.42 * c.speed;
      return;
    }
    signal(seq[index++]);
    timer = step();
  }
  function draw(g: G) {
    g.fillStyle = "#131835";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let j = 0; j < 6; j++) ring(g, 360, 574, 112 + 55 * j, "#22294c");
    const live = phase === "echo";
    text(
      g,
      (shield ? "🛡 " : "") +
        "♫ " +
        Math.min(rounds + 1, movements) +
        "/" +
        movements +
        "   " +
        (boss
          ? rounds >= 10
            ? T.hurryCh
            : "AL COMPÁS"
          : reverse
            ? "↶ AL REVÉS"
            : duet
              ? "LUZ → VOZ"
              : rounds === 2
                ? "LENTO"
                : rounds >= 10
                  ? "¡DEPRISA!"
                  : rounds === 5
                    ? "RÁPIDO"
                    : "★".repeat(perfect)),
      360,
      888,
      30,
      "#fc8",
    );
    text(
      g,
      live
        ? boss
          ? timer <= opening
            ? "TAP"
            : "LISTEN"
          : "REPEAT"
        : phase === "retry"
          ? "↶  " + (failed + 1)
          : phase === "listen"
            ? "♫  LISTEN"
            : "✓",
      360,
      201,
      37,
      live ? "#81ffe2" : "#ffcf76",
    );
    for (let i = 0; i < 4; i++) {
      const on = flash === i && lit > 0;
      oval(g, x[i], y[i] + 12, 126, 126, "#090e25");
      g.save();
      if (on) g.translate(0, 5);
      oval(g, x[i], y[i] + 6, 124, 124, "#374360");
      oval(g, x[i], y[i], 123, 123, colors[i]);
      oval(
        g,
        x[i],
        y[i],
        111,
        111,
        on ? (phase === "retry" ? "#f55b61" : "#fffbe8") : "#20274c",
      );
      g.lineCap = "round";
      g.beginPath();
      g.arc(x[i], y[i], 117, 3.61, 4.98);
      g.lineWidth = 5;
      g.strokeStyle = "#ffffffa1";
      g.stroke();
      if (on) {
        const halo = 1 - Math.min(lit / 0.35, 1);
        ring(g, x[i], y[i], 126, "#ffffff");
        g.globalAlpha = 1 - halo;
        ring(g, x[i], y[i], 131 + halo * 42, colors[i]);
        g.globalAlpha = 1;
      }
      if (!on) oval(g, x[i], y[i] - 61, 76, 31, "#ffffff0d");

      if (set)
        c.item(g, set.options[i], set.mode, x[i], y[i] - 10, 120, {
          hl: +(c.hintOn && live && seq[score()] === i),
        });
      text(
        g,
        "↑←→↓"[i],
        x[i],
        y[i] + (set ? 74 : 0),
        set ? 39 : 72,
        on ? "#182344" : colors[i],
      );
      g.restore();
    }
    if (spoken) {
      slab(g, 48, 155, 624, 85, "#243351");
      g.save();
      g.translate(360, 198);
      g.scale(Math.min(1, 24 / spoken.length), 1);
      text(g, spoken, 0, 0, 36);
      g.restore();
    }
    if (boss && phase !== "coda") {
      const ready = live && timer <= opening;
      const hue = response < 0 ? "#ff6764" : ready ? "#68fbd0" : "#ffd266";
      const cy = 574 + Math.sin(index + timer * 6) * 4;
      oval(g, 360, cy, 59, 59, "#151d37");
      oval(g, 360, cy - 5, 38, 41, "#834736");
      slab(g, 326, cy - 33, 68, 11, hue);
      for (const k of [-1, 1]) {
        oval(g, 360 + 14 * k, cy - 10, 6, 7, "#fff");
        oval(g, 360 + 14 * k, cy - 9, 3, 4, "#192137");
        line(
          g,
          360 + 27 * k,
          cy + 28,
          360 + 51 * k,
          cy + (ready ? -18 : 14),
          hue,
          8,
        );
      }
      oval(
        g,
        360,
        cy + 12,
        10,
        ready ? 3 : 6 + 4 * Math.sin(timer * 22),
        "#211323",
      );
      ring(g, 360, 574, 64 + thump * 39, hue, live ? timer / windowLength : 1);
      text(g, ready ? "●  TAP" : "♫  LISTEN", 360, 646, 18, hue);
    } else if (phase === "coda") {
      for (let j = 0; j < seq.length; j++) {
        const pad = seq[j],
          beat = j === remix - 1;
        const yy = 604 - (pitches[pad] - 260) * 0.29;
        const xx = 302 + j * 29;
        if (beat) ring(g, xx, yy, 14 + lit * 23, colors[pad]);
        oval(g, xx, yy, 10, 8, j < remix ? colors[pad] : "#495279");
        line(g, xx + 8, yy, xx + 8, yy - 29, colors[pad], 3);
      }
    } else {
      if (live)
        ring(g, 360, 574, 56 + thump * 42, "#70ffdd", Math.min(1, timer / 4.4));
      text(g, seq.length + " / " + limit, 360, 574, 24);
    }
    for (let i = 0; i < limit; i++) {
      const u = 360 + (i - (limit - 1) / 2) * 52;
      slab(
        g,
        u - 18,
        939,
        36,
        23,
        i >= seq.length
          ? "#303957"
          : phase === "retry" && i === failed
            ? "#ff7766"
            : i < index
              ? "#5be1c4"
              : "#fff3dd",
        8,
      );
    }
  }
  onSurge(c, () => {
    shield = true;
    if (phase === "echo") {
      timer += 3;
      // Preserve the cue's start and add all three seconds to playable time.
      if (boss) {
        opening += 3;
        windowLength += 3;
      }
    }
  });
  return {
    draw,
    update,
    destroy: keys.stop,
    solve() {
      if (live() && timer <= (boss ? opening * 0.6 : 4.28))
        strike(seq[score()]);
    },
    dir(d: Dir) {
      strike(dirs.indexOf(d));
    },
    down(p: Pt) {
      for (let i = 0; i < 4; i++)
        if (Math.hypot(p.x - x[i], p.y - y[i]) < 127) strike(i);
    },
    dbg: () => ({
      x,
      y,
      lock,
      live: live(),
      pace: step(),
      opening,
      beat,
      seq,
      reverse,
      shield,
      boss,
      duet,
      remix,
      voiceIndex: voiceIndex(),
      solo,
      spoken,
      phase,
      index,
      limit,
      flash,
      rounds,
      failed,
      timer,
    }),
  };
}
