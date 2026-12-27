import { markSeen, noteBoard, rec } from "../store";
import { controls } from "./padStart";
import { impact } from "./impact";

import type { GameCtx, GameDef, Session } from "../engine";
import { guided, effect } from "./coach";
import { lessons, type LessonId } from "./lessons";
import { onSurge } from "./surge";
export const tier = (ctx: GameCtx) => Math.min(3, Math.floor((((ctx as Partial<Session>).level ?? 1) - 1) / 3));
export function mission(def: GameDef): GameDef {
  const id = def.id as LessonId;
  return {
    ...def,
    dpad: ["barriles", "tuberias", "comando", "aventura"].includes(id) ? false : def.dpad,
    make(c) {
      return guided(
        c,
        id,
        () => {
          const draw = c.round;
          c.round = (...args) => {
            const round = draw.apply(c, args);
            noteBoard(round.options);
            return round;
          };
          const grade = c.answer,
            blast = impact(c);
          c.answer = (ok, x, y, w, soft, choices) => {
            if (c.over) return;
            grade.call(c, ok, x, y, w, soft, choices);
            // A fixed board may ask another tile before the next lesson.
            if (!ok && w?.emoji && rec(w.id).refresh === "retry") {
              c.setPrompt({ say: w.es, emoji: w.emoji });
              c.say(w.es);
              markSeen(w.id);
            }
            blast.fire(ok, x, y);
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
          if (
            [
              "carrera",
              "barriles",
              "tuberias",
              "comando",
              "aventura",
              "columnas",
              "pildoras",
              "bloques",
              "gemas",
              "burbujas",
            ].includes(id)
          ) {
            const unmount = controls(
              c,
              id,
              id === "carrera"
                ? ["↻"]
                : id === "barriles"
                  ? ["↑", "↓"]
                  : id === "tuberias"
                    ? ["⤒", "✦"]
                    : id === "comando"
                      ? ["⤒", "◎"]
                      : id === "aventura"
                        ? ["⤒", "✋"]
                        : id === "burbujas"
                          ? ["◎"]
                          : ["↻", "⬇"],
            );
            const dispose = scene.destroy;
            scene.destroy = () => {
              unmount();
              dispose?.();
            };
            return scene;
          }
          return scene;
        },
      );
    },
  };
}
export { onSurge };
