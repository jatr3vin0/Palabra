import { controls } from "./padStart";
import { impact } from "./impact";
import { thumbs } from "./thumbs";
import type { GameCtx, GameDef, Session } from "../engine";
import { guided, effect } from "./coach";
import { lessons, type LessonId } from "./lessons";
import { onSurge } from "./surge";
export const tier = (ctx: GameCtx) => Math.min(3, Math.floor((((ctx as Partial<Session>).level ?? 1) - 1) / 3));
export function mission(def: GameDef): GameDef {
  const id = def.id as LessonId;
  const pad = id === "aventura" || id === "barriles" || id === "comando" || id === "tuberias" ? id : null;
  return {
    ...def,
    dpad: pad ? false : def.dpad,
    make(c) {
      return guided(
        c,
        id,
        () => {
          const grade = c.answer,
            blast = impact(c);
          c.answer = (ok, x, y, w) => {
            if (c.over) return;
            grade.call(c, ok, x, y, w);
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
          if (["aventura", "columnas", "pildoras", "bloques", "gemas", "burbujas"].includes(id)) {
            const unmount = controls(c, id, id === "aventura" ? ["⤒", "✋"] : id === "burbujas" ? ["◎"] : ["↻", "⬇"]);
            const dispose = scene.destroy;
            scene.destroy = () => {
              unmount();
              dispose?.();
            };
            return scene;
          }
          return pad ? thumbs(c, pad, scene) : scene;
        },
        true,
      );
    },
  };
}
export { onSurge };
