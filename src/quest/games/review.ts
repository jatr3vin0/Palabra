import { impact } from "./impact";
import { thumbs } from "./thumbs";
import type { GameCtx, GameDef, Session } from "../engine";
import { guided, effect } from "./coach";
import { lessons, type LessonId } from "./lessons";
import { onSurge } from "./surge";
export const tier = (ctx: GameCtx) =>
  Math.min(3, Math.floor((((ctx as Partial<Session>).level ?? 1) - 1) / 3));
export function mission(def: GameDef): GameDef {
  const id = def.id as LessonId;
  const pad =
    id === "aventura" ||
    id === "barriles" ||
    id === "comando" ||
    id === "tuberias"
      ? id
      : null;
  return {
    ...def,
    dpad: pad ? false : def.dpad,
    make(c) {
      return guided(c, id, () => {
        const grade = c.answer,
          blast = impact(c);
        // markSeen can waive an introductory penalty. Debit the hit exactly once via hurt.
        c.answer = (ok, x, y, w) => {
          if (c.over) return;
          grade.call(c, ok, x, y, w, !ok);
          if (!ok) c.hurt(x, y);
          else blast.fire(true, x, y);
        };
        const scene = def.make(c);
        const tick = scene.update,
          paint = scene.draw;
        scene.draw = (g) => {
          paint(g);
          blast.draw(g);
        };
        scene.update = (dt) => {
          blast.tick(dt);
          if (!c.over) tick(dt * c.speed);
        };
        if (!scene.hint) scene.hint = () => c.sfx("flip");
        effect(c, "guide", 0, 0, lessons[id][1]);
        return pad ? thumbs(c, pad, scene) : scene;
      });
    },
  };
}
// Shared pressure gauge for games in which the board itself has no natural clock.
export function fuse(c: GameCtx, seconds: number) {
  let left = seconds,
    freeze = 0;
  return {
    tick(dt: number) {
      if (freeze > 0) {
        freeze -= dt;
        return;
      }
      const before = left;
      left -= dt;
      if (before > 3 && left <= 3) c.sfx("tick");
      if (left <= 0) {
        left = seconds;
        c.hurt(360, 965);
      }
    },
    reset() {
      left = seconds;
    },
    bonus(n: number) {
      left = Math.min(seconds, left + n);
    },
    stop() {
      freeze = 7;
      left = seconds;
    },
    draw(g: CanvasRenderingContext2D) {
      g.fillStyle = "#102037";
      g.fillRect(40, 961, 640, 14);
      g.fillStyle = freeze > 0 ? "#9cdeff" : left < 3 ? "#ff684e" : "#55efc4";
      g.fillRect(40, 961, (640 * left) / seconds, 14);
    },
  };
}
export { onSurge };
