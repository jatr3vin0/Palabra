import type { GameCtx, Scene, Session } from "../engine";
import { pace } from "./playHelp";
import { stage } from "../stage";
import { art } from "./paint";
import { slab } from "./field";

/** The level and its timers are suspended, but the same controls keep working.
 * All scoring in this mode is local. A crash burns the current prize. */
export function installRun(c: Session, make: (c: GameCtx) => Scene) {
  const main = c.scene;
  let run: Scene | undefined,
    elapsed = 0,
    duration = 0,
    restart = false,
    prize = 0,
    work = 0,
    flash = 0;
  const saved = Object.create(c) as GameCtx;
  const take = () => {
    work = 0.46;
  };
  Object.assign(saved, {
    ungraded: true,
    over: false,
    t: 0,
    progress: 0,
    extraCoins: 0,
    lives: c.maxLives,
    say() {},
    setPrompt() {},
    finish() {
      restart = true;
    },
    round() {
      throw Error("Question inside arcade run: " + c.def.id);
    },
    answer() {
      throw Error("Answer inside arcade run: " + c.def.id);
    },
    hurt(x: number, y: number) {
      prize = 0;
      saved.extraCoins = 0;
      flash = 0.38;
      c.fx.burst(x, y, "#ff6748", 25);
      c.sfx("ouch");
    },
    held: (d: Parameters<GameCtx["held"]>[0]) => c.held(d),
    sfx: c.sfx.bind(c),
  });
  function paint(g: CanvasRenderingContext2D) {
    const m = g.getTransform();
    g.save();
    run!.draw(g);
    g.restore();
    g.setTransform(m);
    const y = Math.max(237, stage.free + 25);
    slab(g, 170, y - 18, 380, 36, "#102245dd", 18);
    slab(
      g,
      184,
      y - 7,
      352 * Math.max(0.01, 1 - elapsed / duration),
      14,
      flash > 0 ? "#ff6333" : "#ffc936",
      7,
    );
    for (let i = 0; i < 3; i++) {
      const earned = i < prize;
      if (!earned) g.globalAlpha = 0.34;
      art(g, "coin", 315 + i * 45, y + 31, earned ? 48 : 38);
      g.globalAlpha = 1;
    }
  }
  const base = { ...main };
  function reset() {
    run?.destroy?.();
    restart = false;
    saved.t = 0;
    saved.extraCoins = 0;
    saved.lives = c.maxLives;
    run = make(saved);
  }
  const active = () => !!main.runDraw;
  for (const key of [
    "dir",
    "down",
    "move",
    "up",
    "cancel",
    "typed",
    "act",
    "resume",
    "replay",
    "hint",
    "solve",
  ] as const) {
    const original = base[key];
    if (!original && key !== "down" && key !== "act" && key !== "dir") continue;
    Object.assign(main, {
      [key]: (...args: never[]) => {
        if (!active())
          return (original as ((...a: never[]) => unknown) | undefined)?.apply(
            main,
            args,
          );
        if (key === "dir" || key === "down" || key === "act") take();
        return (run?.[key] as ((...a: never[]) => unknown) | undefined)?.apply(
          run,
          args,
        );
      },
    });
  }
  if (base.listening) main.listening = () => !active() && base.listening!();
  main.update = (dt) => {
    if (!active()) {
      base.update.call(main, dt);
      return;
    }
    if (restart) reset();
    elapsed += dt;
    c.playSeconds += dt;
    flash -= dt;
    if (
      c.held("left") ||
      c.held("right") ||
      c.held("up") ||
      c.held("down") ||
      c.ptr.down
    )
      take();
    const step = dt * pace();
    saved.t += step;
    run!.update(step);
    if (work > 0) {
      work -= dt;
      if (flash <= 0) saved.extraCoins += dt * 0.62;
    }
    const n = Math.min(3, Math.floor(saved.extraCoins));
    if (n > prize) c.sfx("coin");
    prize = n;
    if (elapsed < duration) return;
    c.extraCoins += prize;
    if (prize > 0) {
      c.sfx("power");
      c.fx.burst(360, 365, "#ffd55d", 28);
    }
    run?.cancel?.(c.ptr);
    main.runDraw = undefined;
    c.resumeCalls();
  };
  main.destroy = () => {
    run?.destroy?.();
    base.destroy?.call(main);
  };
  return (natural: number) => {
    // Spend the time saved by dropping the late-level questions on movement.
    // The platformer still uses its authored number of gates.
    const pairs = c.def.id === "aventura" ? 0 : Math.min(4, Math.floor((c.level - 1) / 2));
    duration = Math.min(19.5, ((10.1 + pairs * 2.35) * 0.8) / pace()) - natural;
    if (duration <= 0) return;
    if (!run || restart) reset();
    elapsed = work = prize = flash = saved.extraCoins = 0;

    main.runDraw = paint;
    c.sfx("power");
  };
}
