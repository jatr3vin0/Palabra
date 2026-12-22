import type { Scene } from "../engine";

/** A connected controller can launch the run before its first timed obstacle. */
export function padStart(scene: Scene): Scene {
  if (typeof navigator === "undefined" || !Array.from(navigator.getGamepads?.() ?? []).some(p => p?.connected))
    return scene;
  const { update, draw, act, down, dir } = scene;
  let ready = true;
  function start() {
    ready = false;
    scene.update = update;
    scene.draw = draw;
    scene.act = act;
    scene.down = down;
    scene.dir = dir;
  }
  scene.update = () => {};
  scene.act = start;
  scene.down = start;
  scene.dir = start;
  scene.draw = g => {
    draw(g);
    if (!ready) return;
    g.save();
    g.fillStyle = "#071327e8";
    g.fillRect(0, 420, 720, 145);
    g.fillStyle = "#baffee";
    g.font = "bold 40px system-ui";
    g.textAlign = "center";
    g.fillText("▶  A / START", 360, 505);
    g.restore();
  };
  return scene;
}
