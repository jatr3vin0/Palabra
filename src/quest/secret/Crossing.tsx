import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Game, boxX, boxZ } from "./game";
import { lesson, locks } from "./lesson";
import { load, type Outfit } from "./load";
import { sceneFor } from "./scene";
import { S } from "../store";
import { begin } from "../keep";
import { tierOf } from "../armor";
import { picStyle } from "../pictos";
import { mixer } from "../sound";
import { crossing as L } from "../spoken";
import "./Crossing.css";

const icons = {
  play: "M8 4L21 12 8 20Z",
  pause: "M7 5h3v14H7zM14 5h3v14h-3z",
  voice: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16",
  shield: "M12 2L3 6q0 12 9 16 9-4 9-16zM12 3v18M4 9h16",
  blade: "M4 20l6-6M6 10l8 8M8 12L16 4l6-2-2 6-8 8M5 22l-3-3",
  jump: "M4 12l8-8 8 8M12 4v16",
  duck: "M4 12l8 8 8-8M12 4v16",
  dodge: "M7 6l-6 6 6 6M1 12h22M17 6l6 6-6 6",
  exit: "M7 8V3h13v18H7v-5M14 12H2l4-4M2 12l4 4",
  again: "M5 7a9 9 0 1 1-1.8 9M5 2v6h6",
  check: "M3 13l6 6L21 5",
  diamond: "M12 1L22 12 12 23 2 12Z",
  close: "M4 4l16 16M4 20L20 4",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={["play", "pause", "diamond"].includes(name) ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
function urlPick(p: Record<string, string>) {
  const url = new URL(location.href);
  for (const [k, v] of Object.entries(p)) url.searchParams.set(k, v);
  location.replace(url.href);
}
function setup(g: Game, tap: (x: number, y: number) => void, update: () => void) {
  const down = new Set<string>();
  const updateAxes = () => {
    const held = (...keys: string[]) => Number(keys.some((k) => down.has(k)));
    g.dx = held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA");
    g.dz = held("ArrowDown", "KeyS") - held("ArrowUp", "KeyW");
  };
  const press = (e: KeyboardEvent) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const k = e.code;
    if (k === "Tab") return;
    if (k === "Enter" && document.activeElement instanceof HTMLButtonElement) return;
    if (k === "Space" || k.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    down.add(k);
    updateAxes();
    if (k === "Escape" || k === "KeyP") {
      g.pause(!g.paused);
      update();
      return;
    }
    if (g.paused) return;
    if (k === "Space" || k === "Enter" || k === "KeyF") g.start();
    if (k === "ShiftLeft" || k === "ShiftRight" || k === "KeyG") g.guard = true;
    if (k === "KeyQ" || k === "KeyE") g.evade(k === "KeyQ" ? "left" : "right");
    if (k === "KeyJ" || k === "KeyC") g.evade(k === "KeyJ" ? "up" : "down");
    if (k === "KeyR") g.repeat();
    if (/^Digit[123]$/.test(k)) {
      const i = +k.slice(-1) - 1;
      if (g.phase === "hunt") g.route({ x: boxX[i], z: boxZ[g.round] + 1.24, box: i });
      else g.choose(i);
    }
  };
  const up = (e: KeyboardEvent) => {
    down.delete(e.code);
    updateAxes();
    if (e.code.startsWith("Shift") || e.code === "KeyG") g.guard = false;
  };
  const suspend = () => {
    down.clear();
    updateAxes();
    if (g.phase !== "portal" && !g.paused) {
      g.pause(true);
      update();
    }
  };
  const hidden = () => {
    if (document.hidden) suspend();
  };
  window.addEventListener("keydown", press);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", suspend);
  document.addEventListener("visibilitychange", hidden);
  return {
    tap,
    close() {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", suspend);
      document.removeEventListener("visibilitychange", hidden);
    },
  };
}

export default function Crossing() {
  const canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLSpanElement>(null);
  const ref = useRef<Game | null>(null),
    binding = useRef<ReturnType<typeof setup> | null>(null);
  const [progress, report] = useState(0),
    [, invalidate] = useState(0);
  const update = () => invalidate((i) => i + 1);
  const pointers = useRef(
    new Map<number, { x: number; y: number; kind: string; timer?: number; done?: boolean }>(),
  );
  const params = new URLSearchParams(location.search);
  useEffect(() => {
    document.body.dataset.screen = "play";
    begin();
    let active = true,
      release: (() => void) | undefined;
    // StrictMode mounts twice in development. Don't request or decode a second set.
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        const boy = params.get("hero"),
          tier = params.get("gear");
        const outfit: Outfit = {
          hero: boy === "girl" || boy === "boy" ? boy : (S().gender ?? "boy"),
          gear: tier !== null && /^[0-8]$/.test(tier) ? () => Number(tier) : tierOf,
        };
        const [art, pack] = await Promise.all([
          load(outfit, (p) => {
            if (active) report(p * 0.86);
          }),
          lesson(),
        ]);
        if (!active) return;
        const game = new Game(pack, outfit);
        const scene = sceneFor(canvas.current!, game, art, update);
        ref.current = game;
        binding.current = setup(game, scene.tap, update);
        release = () => {
          binding.current?.close();
          scene.dispose();
        };
        report(1);
        update();
      })
      .catch((e) => {
        if (active) {
          console.error(e);
          report(-1);
        }
      });
    return () => {
      active = false;
      for (const p of pointers.current.values()) clearTimeout(p.timer);
      release?.();
    };
  }, []);
  const g = ref.current;
  function start(e: PointerEvent, kind = "field") {
    if (!g || g.paused) return;
    e.preventDefault();
    void mixer()?.resume();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const a = { x: e.clientX, y: e.clientY, kind, timer: undefined as number | undefined, done: false };
    pointers.current.set(e.pointerId, a);
    if (kind === "stick") {
      const b = el.getBoundingClientRect();
      a.x = b.x + b.width / 2;
      a.y = b.y + b.height / 2;
      drag(e);
    } else if (kind === "guard" || e.button === 2) {
      a.done = true;
      g.guard = true;
      update();
    } else if (g.moving)
      a.timer = window.setTimeout(() => {
        if (!g.paused && g.moving) {
          a.done = true;
          g.guard = true;
          update();
        }
      }, 260);
  }
  function drag(e: PointerEvent) {
    const a = pointers.current.get(e.pointerId);
    if (!a || !g || a.done || g.paused) return;
    const x = e.clientX - a.x,
      y = e.clientY - a.y,
      d = Math.hypot(x, y);
    if (a.kind === "stick") {
      g.dx = x / Math.max(d, 23);
      g.dz = y / Math.max(d, 23);
      if (stick.current) stick.current.style.transform = "translate(" + g.dx * 23 + "px," + g.dz * 23 + "px)";
    } else if (d > 29) {
      clearTimeout(a.timer);
      a.done = true;
      g.evade(Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up");
    }
  }
  function end(e: PointerEvent) {
    const a = pointers.current.get(e.pointerId);
    if (!a || !g) return;
    pointers.current.delete(e.pointerId);
    clearTimeout(a.timer);
    if (a.kind === "stick") {
      g.dx = g.dz = 0;
      if (stick.current) stick.current.style.transform = "";
    } else {
      g.guard = false;
      if (!a.done && !g.paused && e.type === "pointerup") {
        if (a.kind === "attack") g.strike();
        else binding.current?.tap(a.x, a.y);
      }
      update();
    }
  }
  const handlers = { onPointerMove: drag, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };
  const play = () => {
    g?.start();
    update();
  };
  const p = g?.phase,
    modal = p === "door" || p === "question" || p === "scroll" || p === "retry";
  const prompt =
    g?.attack === "rest"
      ? "blade"
      : g?.attack === "tail"
        ? "jump"
        : g?.attack === "bite"
          ? "duck"
          : g?.attack === "bomb"
            ? "dodge"
            : "shield";
  return (
    <main className="sw" data-phase={p} onContextMenu={(e) => e.preventDefault()}>
      <canvas className="sw-world" ref={canvas} onPointerDown={(e) => start(e)} {...handlers} />
      <div className="sw-shade" />
      {params.has("fps") && <output id="secret-fps" />}
      {!g ? (
        <div className="sw-loading">
          <div className="sw-sigil">
            <Icon name="blade" />
          </div>
          {progress < 0 ? (
            <button className="sw-cta" onClick={() => location.reload()}>
              <Icon name="again" />
              {L.again}
            </button>
          ) : (
            <progress max="1" value={progress} />
          )}
        </div>
      ) : (
        <>
          {p === "portal" && (
            <div className="sw-intro">
              <div className="sw-select">
                <button
                  className="sw-round"
                  aria-label="Cambiar personaje"
                  onClick={() => urlPick({ hero: g.outfit.hero === "boy" ? "girl" : "boy" })}
                >
                  <Icon name="again" />
                </button>
                <button className="sw-cta" onClick={play}>
                  <Icon name="play" />
                  {L.play}
                </button>
                <button
                  className="sw-round"
                  aria-label="Cambiar armadura"
                  onClick={() => urlPick({ gear: g.outfit.gear("sword") ? "0" : "8" })}
                >
                  <Icon name="shield" />
                </button>
              </div>
            </div>
          )}
          {p !== "portal" && p !== "win" && p !== "lost" && p !== "pull" && (
            <>
              <div className="sw-top">
                {p !== "door" && (
                  <div className="sw-health" aria-label={String(g.hp)}>
                    {Array.from({ length: g.skills.lives + Number(g.bonus) }, (_, i) => (
                      <img key={i} className={i < g.hp ? "" : "sw-empty"} src="/hero/art/e-heart.webp" />
                    ))}
                  </div>
                )}
                {g.battle && (
                  <div className="sw-life">
                    <i style={{ width: g.dragon + "%" }} />
                  </div>
                )}
                <button
                  className="sw-round sw-pause"
                  aria-label={L.pause}
                  onClick={() => {
                    g.pause(true);
                    update();
                  }}
                >
                  <Icon name="pause" />
                </button>
              </div>
              {!modal && g.text && (
                <button
                  className={"sw-cue " + (p === "fight" ? "sw-" + g.attack : "")}
                  onClick={() => g.repeat()}
                  key={g.text}
                >
                  {p === "fight" && <Icon name={prompt} />}
                  {p === "flee" ? L.back + "… " + L.soon : g.text}
                  <Icon name="voice" />
                </button>
              )}
              {p === "hunt" && (
                <div className="sw-access" role="group" aria-label={L.break}>
                  {g.clue.choices.map((w, i) => (
                    <button
                      key={w.id}
                      aria-label={w.es}
                      onClick={() => g.route({ x: boxX[i], z: boxZ[g.round] + 1.24, box: i })}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
              {g.moving && (
                <>
                  <div className="sw-stick" onPointerDown={(e) => start(e, "stick")} {...handlers}>
                    <i />
                    <i />
                    <i />
                    <i />
                    <span ref={stick} />
                  </div>
                  <button
                    className={
                      "sw-round sw-strike " +
                      (p === "finish" || (p === "fight" && g.attack === "rest") ? "sw-hot" : "")
                    }
                    aria-label={L.hit}
                    onPointerDown={(e) => start(e, "attack")}
                    {...handlers}
                    onClick={(e) => {
                      if (e.detail === 0) g.strike();
                    }}
                  >
                    <Icon name={p === "gate" || p === "cache" ? "play" : g.guard ? "shield" : "blade"} />
                  </button>
                  {p === "fight" && (
                    <>
                      <button
                        className="sw-round sw-guard"
                        aria-label={L.block}
                        onPointerDown={(e) => start(e, "guard")}
                        {...handlers}
                      >
                        <Icon name="shield" />
                        <small>{g.blocks}</small>
                      </button>
                      <button
                        className="sw-round sw-skip"
                        aria-label={L.run}
                        onClick={() =>
                          g.evade(
                            prompt === "jump" ? "up" : prompt === "duck" ? "down" : g.x > 0 ? "left" : "right",
                          )
                        }
                      >
                        <Icon name={prompt === "jump" || prompt === "duck" ? prompt : "dodge"} />
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}
          {modal && (
            <section className={"sw-panel " + (p === "door" ? "sw-locks" : "sw-paper")}>
              {p === "door" ? (
                <>
                  <div className="sw-count">
                    {Array.from({ length: locks[0] }, (_, i) => (
                      <i key={i} className={i < g.unlocked ? "lit" : ""} />
                    ))}
                    <span>
                      <Icon name="shield" />
                      {Math.max(0, g.tries)}
                    </span>
                  </div>
                  <button className="sw-word" onClick={() => g.repeat()}>
                    <Icon name="voice" />
                    {g.clue.word.es}
                  </button>
                </>
              ) : (
                <>
                  <button className="sw-caption" onClick={() => g.repeat()}>
                    <Icon name="voice" />
                    {p === "question" ? L.question : g.pack.scripture.reference?.split(" (")[0]}
                  </button>
                  <p>{p === "question" ? g.pack.scripture.missing : g.pack.scripture.verse}</p>
                </>
              )}
              {p === "scroll" && (
                <button className="sw-cta" onClick={play}>
                  <Icon name="play" />
                  {L.go}
                </button>
              )}
              {(p === "question" || p === "door") && (
                <div className="sw-options">
                  {g.options.map((w, i) => (
                    <button
                      key={w.id}
                      aria-label={w.es}
                      className={i === g.miss ? "sw-good" : i === g.picked ? "sw-bad" : ""}
                      onClick={() => {
                        g.choose(i);
                        update();
                      }}
                    >
                      <span style={{ backgroundImage: picStyle(w.emoji, 128).backgroundImage as string }} />
                      {g.picked >= 0 && (i === g.miss || i === g.picked) && (
                        <Icon name={i === g.miss ? "check" : "close"} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {(g.paused || p === "win" || p === "lost") && (
            <section className={"sw-result " + (g.paused ? "sw-paused" : "")}>
              <h1>{g.paused ? L.pause : g.text}</h1>
              <div className="sw-select">
                <button className="sw-round" aria-label={L.leave} onClick={() => location.assign("/")}>
                  <Icon name="exit" />
                </button>
                <button
                  className="sw-cta"
                  disabled={g.lostContext}
                  onClick={() => {
                    if (g.paused) {
                      g.pause(false);
                      update();
                    } else play();
                  }}
                >
                  <Icon name={g.paused ? "play" : "again"} />
                  {g.paused ? L.go : L.again}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
