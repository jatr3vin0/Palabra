// A tap identifies the physical object in the rendered frame. Navigation receives
// only that object's index, never the solution, and the scene still owns collisions.
import type { GameCtx, GameDef, Round, Dir, Pt } from "../engine";
import { onStage, stageX, stageY } from "../stage";
import { isSide, ringBoard } from "../draw";
import { steer } from "../hero";
type Token = Round["target"];

// A stationary player cannot keep recharging one of three fixed stations.
// Only move the incoming objects, before rendering. A miss or a new wave
// does not reset a station. A successful visit elsewhere does.
export function threeStations() {
  let last = -1, streak = 0;
  return {
    place({ options, target, sides }: Round) {
      if (streak < 2 || options[last] !== target) return;
      const free = [1, 2].map((k) => (last + k) % 3).filter((k) => !sides || !isSide(options[k].es)); // "derecha" stays on the right, only the others change places
      if (!free.length || (sides && isSide(target.es))) return;
      const other = free[Math.floor(Math.random() * free.length)];
      [options[last], options[other]] = [options[other], options[last]];
    },
    powered(i: number) {
      streak = last === i ? streak + 1 : 1;
      last = i;
    },
  };
}
type Badge = { word: Token; x: number; y: number; radius: number };
type Intent = {
  waiting: boolean;
  reading: boolean;
  acted: boolean;
  choice?: Token;
  select?: (w: Token) => void;
  follow?: (w: Token) => void;
};
const intents = new WeakMap<GameCtx, Intent>();
export function navigate(c: GameCtx, follow: (w: Token) => void, select?: (w: Token) => void) {
  const state = intents.get(c);
  if (state) {
    state.follow = follow;
    state.select = select;
  }
}
export function reading(c: GameCtx, remaining: number) {
  const s = intents.get(c);
  if (s) {
    s.reading = remaining > 0;
    s.waiting = !s.reading && !s.acted;
  }
  return Math.max(0, remaining);
}
export function chosen(c: GameCtx) {
  return intents.get(c)?.choice;
}
const countdown = new Set(
  "barriles tuberias comando justa piramide excava hamburguesa pompas arcoiris nieve selva misiles bombas laberinto piedras flipper comecocos honda serpiente buscaminas empuja".split(
    " ",
  ),
);
const board = new Set(
  "deletrea frases bandejas conecta parejas adivina ahorcado crucigrama bloques columnas gemas pildoras burbujas".split(
    " ",
  ),
);
const live = new Set(
  "neon escuadron meteoros capsulas campanas modulo ciempies aviones rayo tunel defensor carrera carriles calle ladrillos vuelo escalada aventura".split(
    " ",
  ),
);
// These wait for the first touch of a run only. Freezing again at every word would stop a moving target mid-swing.
const flowing = new Set(["honda", "ladrillos", "flipper", "ahorcado", "adivina", "crucigrama", "frases"]);

export function withListening(game: GameDef): GameDef {
  if (!countdown.has(game.id) && !live.has(game.id) && !board.has(game.id)) return game;
  return {
    ...game,
    make(c) {
      const s: Intent = { waiting: false, reading: false, acted: false };
      intents.set(c, s);
      let active: Round | undefined;
      let buffered: Dir | undefined;
      let action = false;
      let captured = false, sliding = false;
      let count = 0;
      let started = false;
      const badges: Badge[] = [];
      const { round, answer, item } = c;
      c.round = function (...args) {
        sliding = false;
        active = round.apply(c, args);
        action = false;
        s.choice = buffered = undefined;
        started ||= s.acted;
        s.acted = started && flowing.has(game.id);
        s.reading = countdown.has(game.id);
        s.waiting = board.has(game.id) && !s.acted;
        count = 0;
        return active;
      };
      c.answer = function (...args) {
        action = false;
        active = s.choice = buffered = undefined;
        captured = false;
        s.waiting = s.reading = false;
        count = 0;
        answer.apply(c, args);
      };
      c.item = function (g, w, mode, x, y, size, o) {
        item.call(c, g, w, mode, x, y, size, o);
        if (!active || !active.options.includes(w)) return;
        const m = g.getTransform();
        const badge = (badges[count++] ??= { word: w, x: 0, y: 0, radius: 0 });
        badge.word = w;
        badge.x = stageX(g, m.a * x + m.c * y + m.e);
        badge.y = stageY(g, m.b * x + m.d * y + m.f);
        badge.radius = Math.max(48, size * 0.68);
        if (s.choice === w) {
          g.save();
          g.strokeStyle = "#52fff0";
          g.lineWidth = 6;
          if (!ringBoard(g, x, y, size * 0.61)) { g.beginPath(); g.arc(x, y, size * 0.61, 0, 2 * Math.PI); g.stroke(); }
          g.restore();
        }
      };
      const scene = game.make(c);
      const held = c.held;
      let pulse: Dir | undefined,
        until = 0;
      c.held = (d) => held.call(c, d) || (pulse === d && until > c.t);
      const { update, draw, dir, act, down, move, up, cancel, destroy } = scene;
      function press(key: Dir | "act") {
        s.waiting = false;
        s.acted = true;
        s.choice = undefined;
        if (s.reading) {
          if (key === "act") action = true;
          else buffered = key;
          c.sfx("tick");
          return;
        }
        if (key === "act") act?.call(scene);
        else dir?.call(scene, key);
      }
      scene.listening = () => s.waiting;
      scene.resume = () => {
        s.waiting = false;
        s.acted = true;
        c.sfx("tick");
      };
      const typed = scene.typed;
      if (typed)
        scene.typed = (e) => {
          if (e.key !== "Enter") {
            s.waiting = false;
            s.acted = true;
          }
          typed.call(scene, e);
        };
      if (dir) scene.dir = (d) => press(d);
      if (act) scene.act = () => press("act");
      // In the lens and ledge games the pilot can slide below a row
      // to aim. Only releasing over a picture commits that drag.
      const slide = game.id === "rayo" || game.id === "escalada";
      function pictureAt(p: Pt) {
        if (!s.follow || !active) return;
        let best = Infinity, word: Token | undefined;
        for (let i = 0; i < count; i++) {
          const b = badges[i];
          const distance = Math.hypot(p.x - b.x, p.y - b.y);
          if (distance <= b.radius && distance < best) {
            best = distance;
            word = b.word;
          }
        }
        return word;
      }
      function select(word: Token, p: Pt) {
        s.choice = word;
        s.select?.(word);
        buffered = undefined;
        action = false;
        c.sfx("tick");
        c.fx.burst(p.x, p.y, "#58f4ff", 10);
      }
      scene.down = (p) => {
        s.waiting = false;
        s.acted = true;
        sliding = false;
        const word = pictureAt(p);
        captured = !!word;
        if (word) select(word, p);
        else {
          s.choice = undefined;
          down?.call(scene, p);
        }
      };
      scene.move = (p) => {
        // A continuing drag is input, even if the question arrived between
        // two moves. Mouse hover and an unmoving finger still allow listening.
        if (!captured && move && c.ptr.down) {
          sliding = slide && !!active;
          s.waiting = false;
          s.acted = true;
        }
        if (!captured) move?.call(scene, p);
      };
      scene.cancel = (p) => {
        sliding = false;
        if (captured) s.choice = undefined;
        if (!captured) (cancel ?? up)?.call(scene, p);
        captured = false;
      };
      scene.up = (p) => {
        // Letting go counts as playing, even when the finger went down before this word was called.
        s.waiting = false;
        s.acted = true;
        if (!captured) {
          const word = sliding && pictureAt(p);
          if (word) select(word, p);
          up?.call(scene, p);
        }
        sliding = false;
        captured = false;
      };
      scene.draw = (g) => {
        count = 0;
        steer.rest = s.waiting && !c.over;
        draw.call(scene, g);
        steer.rest = false;
        if (s.waiting && !board.has(game.id) && count > 1 && !c.over) {
          // Pulse all choices equally. Never disclose the answer.
          g.save();
          onStage(g);
          const m = g.getTransform();
          g.lineWidth = 4;
          g.strokeStyle = "#80eeff";
          g.globalAlpha = 0.55 + 0.28 * Math.sin(c.t * 5);
          for (let i = 0; i < count; i++) {
            const b = badges[i];
            if (ringBoard(g, b.x, b.y, b.radius)) continue;
            g.beginPath();
            const q = Math.hypot(m.a, m.b) / Math.hypot(m.c, m.d); // a circle on every glass, never an egg
            g.ellipse(b.x, b.y, q < 1 ? b.radius : (b.radius * Math.min(1.25, q)) / q, q < 1 ? b.radius * q : b.radius * Math.min(1.25, q), 0, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
      };
      scene.update = (dt) => {
        if (game.id !== "aviones" && active && !s.acted && !s.reading && (count >= 3 || board.has(game.id))) s.waiting = true;
        if (s.waiting && !c.over) {
          if (!c.held("left") && !c.held("right") && !c.held("up") && !c.held("down")) return;
          s.waiting = false;
          s.acted = true;
        }
        if (!s.reading) {
          if (buffered) {
            const key = buffered;
            buffered = undefined;
            // A press released during narration still drives held-axis games.
            if (game.id === "justa" || game.id === "barriles" || game.id === "tuberias" || game.id === "comando") {
              pulse = key;
              until = c.t + 0.115;
            }
            press(key);
          }
          if (action) {
            action = false;
            press("act");
          }
          if (s.choice) s.follow?.(s.choice);
        }
        update.call(scene, dt);
      };
      scene.destroy = () => {
        c.held = held;
        destroy?.call(scene);
        intents.delete(c);
        Object.assign(c, { round, item, answer });
      };
      return scene;
    },
  };
}
