import { impact } from "./impact";
import { thumbs } from "./thumbs";
import type { GameCtx, GameDef, Session } from "../engine";
import { guided, effect, type PanelScene } from "./coach";
import { lessons, type LessonId } from "./lessons";
import { onSurge } from "./surge";
export const stageIndex = (ctx: GameCtx) => Math.min(9, Math.max(0, ((ctx as Partial<Session>).level ?? 1) - 1));
export const tier = (ctx: GameCtx) => Math.min(3, Math.floor((((ctx as Partial<Session>).level ?? 1) - 1) / 3));
export function mission(def: GameDef, position?: () => number): GameDef {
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
          // The shared coach handles grading and the single hit for a miss.
          c.answer = (ok, x, y, w) => {
            if (c.over) return;
            grade.call(c, ok, x, y, w);
            if (ok) blast.fire(true, x, y);
          };
          const scene: PanelScene = def.make(c);
          const tick = scene.update,
            paint = scene.draw;
          scene.draw = (g) => {
            paint(g);
            if (!scene.panelOpen?.()) blast.draw(g);
          };
          scene.update = (dt) => {
            blast.tick(dt);
            if (!c.over) tick(dt * c.speed);
          };
          if (!scene.hint) scene.hint = () => c.sfx("flip");
          effect(c, "guide", 0, 0, lessons[id][1]);
          return pad ? thumbs(c, pad, scene) : scene;
        },
        true, position?.(),
      );
    },
  };
}
export { onSurge };
