import { padStart } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import { S } from "../store";
let audio: AudioContext | undefined;
function note(i: number, chord = false) {
  if (typeof window === "undefined" || S().muted) return;
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime;
    for (const ratio of chord ? [1, 1.5, 2] : [1]) {
      const o = audio.createOscillator(),
        v = audio.createGain();
      o.type = "triangle";
      o.frequency.value = [392, 262, 330, 440][i] * ratio;
      v.gain.setValueAtTime(0.065 / ratio, t);
      v.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(v).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.6);
    }
  } catch {}
}
import type { GameCtx, GameDef, Dir, Pt } from "../engine";
import { slab, oval, ring, type G } from "./field";
export const simon: GameDef = {
  id: "simon",
  mechanic: "sequence-memory",
  name: { es: "Simón Dice", en: "Simon Says" },
  icon: "🧠",
  theme: "night",
  goal: 8,
  howto: {
    es: "Repite el ritmo. Algunas luces se convierten en palabras.",
    en: "Repeat the rhythm. Some lights turn into spoken words.",
  },
  make: (c) => padStart(guided(c,"simon",()=>chimes(c, true))),
};
const tones = ["flip", "jump", "tick", "pop"] as const;
const dirs: Dir[] = ["up", "left", "right", "down"],
  colors = ["#ff8269", "#6cafff", "#ffc65b", "#54dfba"];
const x = [360, 164, 556, 360],
  y = [364, 574, 574, 784];
function text(g: G, t: string, u: number, v: number, size = 28, col = "#fff5de") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, u, v);
}
type Phase = "listen" | "echo" | "retry" | "extend" | "coda";
export function chimes(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const limit = 9;
  let perfect = 0,
    shield = false,
    clean = true,
    reverse = false,
    boss = false,
    duet = false,
    beat = 0,
    remix = 0;
  const step = () => (rounds === 2 ? 0.94 : Math.max(0.31, 0.69 - rounds * 0.029));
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
  // One concealed beat per phrase. Its position is fresh, even when
  // the player already knows every lit beat of the earlier melody.
  const finale = 5;
  const phrases = c.goal - finale + 1;
  let set: ReturnType<GameCtx["round"]> | undefined;
  let solo = -1, spoken = "", credited = false;
  function cue() {
    if (set) c.setPrompt({ say: "", sub: "♫   " + seq.length + " / " + limit });
  }
  function tune() {
    if (!radio) return;
    set = c.round(4, { speak: false, mode: "w2e" });
    solo = boss ? index : duet ? 2 : seq.length - 1;
    seq[solo] = set.options.indexOf(set.target);
    credited = false;
    cue();
  }
  function mark(ok: boolean, pad: number) {
    if (!set || score() !== solo || credited) return false;
    c.answer(ok, x[pad], y[pad], set.target);
    if (ok) { credited = true; shield = true; }
    note(pad, ok);
    c.sfx(ok ? "flip" : "bad");
    for (let i = 0; i < 4; i++)
      c.fx.burst(x[i], y[i], ok ? colors[i] : "#e45199", ok ? 15 + c.combo * 2 : 24);
    return true;
  }
  function append() {
    let pad = Math.floor(Math.random() * 4);
    if (pad === seq[seq.length - 1] && pad === seq[seq.length - 2]) pad = (pad + 1) % 4;
    if (seq.length < 4) while (seq.includes(pad)) pad = (pad + 1) % 4;
    seq.push(pad);
  }
  for (let i = 0; i < 3; i++) append();
  tune();
  function signal(i: number) {
    flash = i;
    lit = 0.35;
    if (radio) note(i);
    else c.sfx(tones[i]);
  }
  function fail(pad = -1) {
    clean = false;
    perfect = 0;
    if (pad >= 0 && mark(false, pad)) {
      phase = "retry";
      failed = index;
      timer = 1.75;
      flash = pad;
      lit = 0.75;
      shield = false;
      return;
    }
    if (shield) {
      shield = false;
      timer = 2.6;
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
    c.hurt(x[flash], y[flash]);
  }
  function strike(i: number) {
    if (c.over || phase !== "echo" || lock > 0 || i < 0) return;
    if (i !== seq[score()]) {
      fail(i);
      return;
    }
    mark(true, i);
    signal(i);
    index++;
    lock = 0.11;
    timer = rounds >= 10 ? 2.2 : 3.8;
    if (index < seq.length && boss) {
      tune();
      phase = "listen";
      timer = 0.42;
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
    if (phase === "echo" && rounds >= 10) {
      beat -= dt;
      if (beat <= 0) {
        beat = 0.42;
        c.sfx("tick");
      }
    }
    if (timer > 0) return;
    if (phase === "echo") {
      fail();
      return;
    }
    if (phase === "coda") {
      if (remix < seq.length) {
        const p = seq[remix++];
        signal(p);
        if (radio && set) {
          note(p, true);
          spoken = set.options[p].es;
          c.say(spoken);
        }
        timer = 1.02 * c.speed;
        return;
      }
      c.finish(c.progress >= c.goal);
      return;
    }
    if (phase === "retry" || phase === "extend") {
      if (phase === "extend") {
        if (rounds % 5 === 0 && set) {
          seq.splice(0, seq.length);
          for (let j = 0; j < 4; j++) append();
        }
        append();
        boss = rounds === phrases - 1;
        reverse = !boss && (rounds === 1 || rounds === 8);
        duet = !boss && (rounds === 2 || rounds === 7);
        if (boss) seq.length = finale;
      }
      spoken = "";
      if (radio) {
        const msg = boss
          ? ""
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
      if (phase === "retry" && credited) {
        phase = "echo";
        timer = 4.4;
        return;
      }
      if (!boss || phase === "extend") index = 0;
      if (phase === "extend" || !credited) tune();
      cue();
      phase = "listen";
      timer = 1.1 * c.speed;
      return;
    }

    if (boss && set) {
      spoken = set.options[seq[index]].es;
      c.say(spoken);
      phase = "echo";
      timer = Math.max(1.55, 2.45 - 0.08 * level) * c.speed;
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
    if (duet && set && index === 1) {
      signal(seq[index++]);
      spoken = set.options[seq[index++]].es;
      c.say(spoken);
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
    for (let j = 0; j < 6; j++) ring(g, 360, 574, 112 + 55 * j, "#22294c");
    const live = phase === "echo";
    text(
      g,
      (shield ? "🛡 " : "") +
        "♫ " +
        Math.min(rounds + 1, 12) +
        "/" + phrases + "   " +
        (boss
          ? "🎤  AL COMPÁS"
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
      live ? "✋  REPEAT" : phase === "retry" ? "↶  " + (failed + 1) : phase === "listen" ? "♫  LISTEN" : "✓",
      360,
      201,
      37,
      live ? "#81ffe2" : "#ffcf76",
    );
    for (let i = 0; i < 4; i++) {
      const on = flash === i && lit > 0;
      oval(g, x[i], y[i] + 12, 126, 126, "#090e25");
      oval(g, x[i], y[i], 123, 123, colors[i]);
      oval(g, x[i], y[i], 111, 111, on ? (phase === "retry" ? "#f55b61" : "#fffbe8") : "#20274c");
      if (on) ring(g, x[i], y[i], 130 + 8 * lit, "#fff");
      if (set)
        c.item(g, set.options[i], set.mode, x[i], y[i] - 10, 94, { hl: +(c.hintOn && live && seq[score()] === i) });
      text(g, "↑←→↓"[i], x[i], y[i] + (set ? 74 : 0), set ? 39 : 72, on ? "#182344" : colors[i]);
    }
    if (spoken) {
      slab(g, 48, 155, 624, 85, "#243351");
      g.save();
      g.translate(360, 198);
      g.scale(Math.min(1, 24 / spoken.length), 1);
      text(g, spoken, 0, 0, 36);
      g.restore();
    }
    if (live) ring(g, 360, 574, 56, "#70ffdd", timer / 4.4);
    text(g, seq.length + " / " + limit, 360, 574, 24);
    for (let i = 0; i < limit; i++) {
      const u = 360 + (i - (limit - 1) / 2) * 52;
      slab(
        g,
        u - 18,
        939,
        36,
        23,
        i >= seq.length ? "#303957" : phase === "retry" && i === failed ? "#ff7766" : i < index ? "#5be1c4" : "#fff3dd",
        8,
      );
    }
  }
  onSurge(c, () => { shield=true; if(phase==="echo") timer+=3; });
  return {
    draw,
    update,
    solve() {
      if (phase === "echo" && timer <= (boss ? 1.3 : 4.28)) strike(seq[score()]);
    },
    dir(d: Dir) {
      strike(dirs.indexOf(d));
    },
    down(p: Pt) {
      for (let i = 0; i < 4; i++) if (Math.hypot(p.x - x[i], p.y - y[i]) < 127) strike(i);
    },
    dbg: () => ({ seq, reverse, shield, boss, duet, solo, spoken, phase, index, limit, flash, rounds, failed, timer }),
  };
}
