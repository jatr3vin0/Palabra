import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import "./lesson.css";
import "./style.css";
import { Meet } from "~/quest/Meet";
import { GAME_BY_ID, GAMES } from "~/quest/games";
import { beginGame, finishGame, setGames } from "~/quest/engage/bridge";
import { Engine, Session, type Result } from "~/quest/engine";
import { lessonFor, type Lesson } from "~/quest/lesson";
import { checkedLesson } from "~/quest/roundPictures";
import { older } from "~/quest/older";
import { begin } from "~/quest/keep";
import { commit, flushMastery, introduceForm, S } from "~/quest/store";
import { primeVoice, notifyUserGesture, speakSpanish, stopSpeaking } from "~/lib/voice";
import { preload, warmSounds } from "~/quest/sound";
import { World } from "./world";
import { FlightLog } from "./performance";
import { Mission } from "./mission";
import { Yoke } from "./yoke";
import { Pic } from "~/quest/PicView";
import { releasePictures } from "~/quest/pictos";

import { key as profileKey } from "~/quest/players";
import { look, lay } from "~/quest/box";
import { paintObject } from "~/quest/objects";
import { routes, frames, airColors, maxFrame } from "./routes";

const badge = (n: number) => profileKey("pacifico.flight." + n);
const stars = (n: number) => Math.max(0, Math.min(3, Number(look(badge(n))) || 0));
const code = (n: number) => String(n).padStart(2, "0");
const tint = (hex: number) => "#" + hex.toString(16).padStart(6, "0");
function initialLevel() {
  const n = Number(query.get("level"));
  if (Number.isInteger(n) && n >= 1 && n <= routes.length) return n;
  const next = routes.findIndex((_, i) => !stars(i + 1));
  return next < 0 ? 1 : next + 1;
}

// Use the checked lesson's exact picture handles. Only prepare the shared
// renderer cache. No round is drawn from the engine until the radio calls.
async function prepare(l: Lesson) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d");
  if (!g) return;
  for (const word of l.pack?.words ?? []) {
    if (!word.emoji) continue;
    await new Promise(requestAnimationFrame);
    paintObject(g, word.emoji, "cargo", 48, 48, 84, 0, false);
  }
  canvas.width = canvas.height = 1;
}

const game = GAME_BY_ID.aviones;
const query = new URLSearchParams(location.search);
const measure = query.get("fps") === "1";
older();
begin();
primeVoice();
setGames(GAMES.map((g) => g.id));
// Small shapes reflect the wing geometry of each aircraft. Keep these local
// to the hangar, apart from the shared lesson's inline speaker.
function Jet({ index }: { index: number }) {
  const wings = [
    "M20 3L24 15L38 23V27L24 25L23 31L28 35V37L20 35L12 37V35L17 31L16 25L2 27V23L16 15Z",
    "M20 2L26 19L38 32L24 28L27 37L20 34L13 37L16 28L2 32L14 19Z",
    "M20 3L24 16L35 10L38 16L25 24L25 29L31 36L20 33L9 36L15 29L15 24L2 16L5 10L16 16Z",
    "M20 3L25 15L32 13L39 20L34 29L25 26L26 36L20 33L14 36L15 26L6 29L1 20L8 13L15 15Z",
    "M20 2L25 15L29 10L32 19L38 17L38 29L26 26L29 37L20 34L11 37L14 26L2 29L2 17L8 19L11 10L15 15Z",
  ];
  return (
    <svg viewBox="0 0 40 40" width="30" height="30" aria-hidden>
      <path d={wings[index]} fill={tint(airColors[index])} stroke="#ecffff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M20 11L22 22L20 26L18 22Z" fill="#fff7cc" />
    </svg>
  );
}
const path = {
  play: "M7 4L21 12L7 20Z",
  pause: "M6 5H10V19H6ZM14 5H18V19H14Z",
  exit: "M5 3H14V6H8V18H14V21H5ZM11 10H17V6L23 12L17 18V14H11Z",
  replay: "M4 4L7 7A9 9 0 1 1 4 15L7 14A6 6 0 1 0 9 9L12 12H4Z",
  speaker: "M2 9H6L12 4V20L6 15H2ZM14 8Q20 12 14 16V13Q16 12 14 11ZM16 4Q28 12 16 20V17Q24 12 16 7Z",
  roll: "M3 15C0 2 23 1 23 12H19C19 5 5 6 6 14L9 12 8 20 1 17ZM11 14L16 9 21 14 17 13 17 19 15 19 15 13Z",
  star: "M12 1L15 8L23 9L17 15L19 23L12 19L5 23L7 15L1 9L9 8Z",
};
function Icon({ id }: { id: keyof typeof path }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path fill="currentColor" d={path[id]} />
    </svg>
  );
}
function Readings({ log, level }: { log: FlightLog; level: number }) {
  const icons = ["Σ", "✈︎", "📻", "◎", "⚔︎", "⛈", "🚢", "⚓", "📻↗"];
  return (
    <section className="readings" id="readings">
      <header>
        <strong>✈︎ {code(level)}</strong>
        <span>
          {innerWidth} × {innerHeight} @{devicePixelRatio}
        </span>
        <span>3D ↓ {Math.round(100 * log.minScale)}%</span>
      </header>
      <table>
        <thead>
          <tr>
            <th></th>
            <th>s</th>
            <th>FPS</th>
            <th>P95 ms</th>
            <th>MAX ms</th>
            <th>&gt;50 ms</th>
          </tr>
        </thead>
        <tbody>
          {log.rows.map((row, i) => (
            <tr key={i}>
              <th>{icons[i]}</th>
              {row.frames ? (
                <>
                  <td>{Math.round(row.ms / 1000)}</td>
                  <td className={row.fps < 29.5 ? "low" : row.fps >= 50 ? "fast" : "fair"}>{row.fps.toFixed(1)}</td>
                  <td>{row.p95}</td>
                  <td>{Math.round(row.worst)}</td>
                  <td>{row.stalls}</td>
                </>
              ) : (
                <td colSpan={5}>—</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function App() {
  const [level, select] = useState(initialLevel);
  const [hangar, openHangar] = useState(false);
  const [frame, equip] = useState(() => maxFrame(level));
  function selectRoute(n: number) {
    select(n);
    equip(maxFrame(n));
    openHangar(false);
  }
  const world = useRef<World | null>(null),
    sky = useRef<HTMLCanvasElement>(null),
    glass = useRef<HTMLCanvasElement>(null),
    controls = useRef<HTMLCanvasElement>(null);
  const [at, set] = useState<"intro" | "wait" | "lesson" | "play" | "result" | "lost">("intro"),
    [paused, pause] = useState(false);
  const [lesson, teach] = useState<Lesson>(),
    [result, end] = useState<Result>(),
    [radio, call] = useState(false);
  const [showStats, displayStats] = useState(false);
  const report = useRef<FlightLog | undefined>(undefined);
  const mission = useRef<Mission | null>(null),
    busy = useRef(false);
  useEffect(() => {
    const c = sky.current!;
    try {
      world.current = new World(c);
    } catch {
      set("lost");
      return;
    }
    const lost = (ev: Event) => {
      ev.preventDefault();
      set("lost");
    };
    c.addEventListener("webglcontextlost", lost);
    const size = () => world.current?.resize(c.clientWidth, c.clientHeight);
    size();
    window.addEventListener("resize", size);
    return () => {
      world.current?.dispose();
      window.removeEventListener("resize", size);
      c.removeEventListener("webglcontextlost", lost);
    };
  }, []);
  useEffect(() => {
    const w = world.current;
    if (!w || at !== "intro") return;
    w.configure(level, frame);
    w.reset();
    let id = 0;
    const renderIntro = (t: number) => {
      w.attract(t);
      id = requestAnimationFrame(renderIntro);
    };
    id = requestAnimationFrame(renderIntro);
    return () => cancelAnimationFrame(id);
  }, [at, level, frame]);
  function back() {
    releasePictures();
    busy.current = false;
    pause(false);
    stopSpeaking();
    set("intro");
  }
  async function launch(n = level) {
    if (busy.current) return;
    busy.current = true;
    displayStats(false);
    if (n !== level) selectRoute(n);
    if (at === "result") releasePictures();
    notifyUserGesture();
    warmSounds();
    preload([
      "jet",
      "warp",
      "boombig",
      "swoop",
      "zap",
      "power",
      "boom",
      "bell",
      "guard",
      "cloth",
      "coins",
      "thunder",
      "servo",
      "zapbig",
      "wave",
      "land",
    ]);
    set("wait");
    try {
      const l = await checkedLesson(
        lessonFor(game.id, { level: n, replay: at === "result" && !result?.win ? lesson?.pack : undefined })!,
      );
      world.current!.configure(n, n === level ? frame : maxFrame(n));
      world.current!.warm();
      await prepare(l);
      teach(l);
      set(l.pack?.review.length ? "lesson" : "play");
    } catch {
      set("lost");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (at !== "play" || !lesson?.pack) return;
    const w = world.current!,
      pack = lesson.pack;
    const e = new Engine(controls.current!);
    report.current = measure ? new FlightLog() : undefined;
    const m = (mission.current = new Mission(w, glass.current!, report.current));
    beginGame(game.id, false);
    const s = new Session(
      e,
      { ...game, action: true, make: (c) => m.open(c) },
      {
        correction: (w) => (m.correction = w),
        prompt: (p) => {
          m.prompt = p;
          call(!!p?.say);
        },
        hud: (h) => (m.hud = h),
        finish: (r) => {
          flushMastery();
          finishGame({ ...r, game: game.id, level });
          if (r.win) lay(badge(level), String(Math.max(1, stars(level), r.stars)));
          const save = S();
          save.last.aviones = Date.now();
          save.plays.aviones = (save.plays.aviones || 0) + 1;
          save.stars.aviones = Math.max(r.stars, save.stars.aviones || 0);
          save.coins += r.coins;
          commit();
          end(r);
          set("result");
        },
      },
      null,
      level,
      pack.targets,
      pack,
    );
    m.session = s;
    // Read-only, opt-in snapshots for testing this standalone build. No controls,
    // answer injection or shortcuts into the learning session.
    const view = window as Window & { flightCheck?: () => unknown };
    if (query.has("inspect"))
      view.flightCheck = () => ({
        words: pack.words.map((w) => w.es),
        outside: [...pack.outside],
        asked: [...pack.asked],
        echo: m.echo?.es,
        upgrades: m.upgrades,
        level,
        frame,
        task: m.task,
        sector: m.sector,
        objectiveX: m.objectiveX,
        successes: m.successes,
        arsenal: m.rank,
        pattern: m.pattern,
        points: m.round?.options.map((_, i) => [m.px(i), m.py(i)]),
        leg: m.leg,
        hits: m.stageHits,
        hoop: m.hoopX,
        gap: m.gap,
        phase: m.phase,
        cruising: s.cruising,
        active: s.t,
        scale: w.quality.scale,
        t: m.clock,
        age: m.age,
        call: m.callNo,
        selected: m.selected,
        correction: !!m.correction,
        target: m.round?.target.es,
        options: m.round?.options.map((w) => w.es),
        mode: m.round?.mode,
        progress: s.progress,
        lives: s.lives,
        goal: s.goal,
        wrong: s.wrong,
        x: m.x,
        planeX: w.project(w.plane, 0, 0, 0).x / w.w,
        y: m.y,
        span: m.span,
        roll: m.rolling,
        deck: m.deckX,
        boss: m.bossX,
        port: m.port,
        left: m.left,
        right: m.right,
        core: m.core,
      });
    e.start();
    const away = () => {
      if (document.hidden) pause(true);
    };
    document.addEventListener("visibilitychange", away);
    return () => {
      delete view.flightCheck;
      e.stop();
      mission.current = null;
      document.removeEventListener("visibilitychange", away);
      call(false);
      flushMastery();
    };
  }, [at, lesson]);
  useEffect(() => {
    if (at === "play") world.current?.quality.interrupt();
    if (paused) {
      document.body.dataset.palHelp = "1";
      window.dispatchEvent(new Event("palabra:pause"));
      stopSpeaking();
    } else if (at === "play") mission.current?.repeat();
    return () => {
      delete document.body.dataset.palHelp;
    };
  }, [paused, at]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented) return;
      if (at === "intro" && e.key === "Escape") openHangar(false);
      if (at === "intro" && !hangar && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
        selectRoute(((level - 1 + (e.key === "ArrowLeft" ? 14 : 1)) % 15) + 1);
      if (e.key === "Escape" && at === "play") pause((x) => !x);
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        if (at === "intro" || at === "result") {
          openHangar(false);
          void launch();
        } else if (paused) pause(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main className="flight">
      <canvas id="sea" ref={sky} />
      {at === "intro" && !hangar && (
        <section className="poster">
          <button
            className="emblem"
            onClick={() => {
              notifyUserGesture();
              speakSpanish(game.name.es);
            }}
          >
            <span className="wings">
              <i />
              <Icon id="star" />
              <i />
            </span>
            <span>{game.name.es.split(" Pac")[0]}</span>
            <strong>{game.name.es.split(" ").at(-1)}</strong>
          </button>
          <div className="launchBar">
            <button className="mapKey" aria-label="Mapa" onClick={() => openHangar(true)}>
              <svg width="21" height="21" viewBox="0 0 18 18" fill="#90ffff" aria-hidden>
                {Array.from({ length: 9 }, (_, i) => (
                  <rect key={i} x={(i % 3) * 6} y={Math.floor(i / 3) * 6} width="4.5" height="4.5" rx="1.4" />
                ))}
              </svg>{" "}
              {code(level)}
            </button>
            <button id="start" className="fly" aria-label="Jugar" onClick={() => void launch()}>
              <Icon id="play" />
            </button>
            <button className="mapKey" aria-label="Avión" onClick={() => openHangar(true)}>
              <Jet index={frame} /> {code(frame + 1)}
            </button>
          </div>
        </section>
      )}
      {at === "intro" && hangar && (
        <section className="shade hangar">
          <div className="routeChart">
            {routes.map((route, i) => (
              <button
                key={route.boss}
                className="route"
                aria-label={String(i + 1)}
                aria-pressed={i + 1 === level}
                style={{
                  borderColor: tint(route.trim),
                  background: "linear-gradient(155deg," + tint(route.sky) + "88,#042247 75%)",
                }}
                onClick={() => selectRoute(i + 1)}
              >
                <span aria-hidden className="biome">
                  {["🌴", "⛰️", "❄️", "⚓", "🌙", "🌋", "🌃", "🌊", "🧊", "🐚", "🌿", "🔥", "☀️", "🏰", "🌘"][i]}
                </span>
                {code(i + 1)}
                <small>{"★".repeat(stars(i + 1)) || "·"}</small>
              </button>
            ))}
          </div>
          <div className="fleet">
            {frames.map((name, i) => (
              <button
                key={name}
                aria-pressed={frame === i}
                disabled={i > maxFrame(level)}
                onClick={() => {
                  equip(i);
                  openHangar(false);
                }}
                style={{ color: tint(airColors[i]) }}
              >
                <Jet index={i} />
                <small>{code(i * 3 + 1)}</small>
              </button>
            ))}
          </div>
          <button className="metal" aria-label="Salir" onClick={() => openHangar(false)}>
            ×
          </button>
        </section>
      )}
      {at === "wait" && <div className="loading" />}
      {at === "lesson" && lesson && (
        <Meet
          lesson={lesson}
          onMet={(w) => {
            introduceForm(w);
            commit();
          }}
          onExit={back}
          onDone={() => set("play")}
        />
      )}
      <canvas id="hud" hidden={at !== "play"} ref={glass} />
      <canvas id="controls" hidden={at !== "play"} ref={controls} />
      {at === "play" && !paused && (
        <>
          <Yoke mission={mission} />
          {measure && <output id="fps">– FPS</output>}
          <button className="metal pause" aria-label="Pausa" onClick={() => pause(true)}>
            <Icon id="pause" />
          </button>
          {radio && (
            <button className="radio" aria-label="Escuchar otra vez" onClick={() => mission.current?.repeat()}>
              <Icon id="speaker" />
            </button>
          )}
          <button
            className="metal roll"
            id="roll"
            aria-label="Gira"
            onPointerDown={(e) => {
              e.preventDefault();
              mission.current?.roll();
            }}
            onClick={(e) => {
              if (!e.detail) mission.current?.roll();
            }}
          >
            <Icon id="roll" />
          </button>
        </>
      )}
      {(paused || at === "result" || at === "lost") && (
        <section className="shade">
          {(paused || showStats) && report.current && <Readings level={level} log={report.current} />}
          {at === "result" && result && !showStats && (
            <>
              <div className="stars">
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{ color: i < result.stars ? "#ffdc4f" : "#7094ae" }}>
                    <Icon id="star" />
                  </span>
                ))}
              </div>
              <strong className="tally">
                {result.progress} / {result.goal}
              </strong>
              <div className="recap">
                {result.practiced.map((w) => (
                  <button
                    key={w.id}
                    className={w.wrong ? "miss" : ""}
                    onClick={() => {
                      notifyUserGesture();
                      speakSpanish(w.es);
                    }}
                  >
                    {w.emoji ? <Pic e={w.emoji} px={Math.min(66, innerWidth * 0.15, innerHeight * 0.14)} /> : w.es}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="actions">
            {measure && at === "result" && (
              <button className="metal chart" aria-pressed={showStats} onClick={() => displayStats(!showStats)}>
                {showStats ? "★" : "FPS"}
              </button>
            )}
            {at !== "lost" && (
              <button className="metal" onClick={back} aria-label="Salir">
                <Icon id="exit" />
              </button>
            )}
            {at === "result" && result?.win && level < routes.length && (
              <button className="metal next" aria-label="Siguiente" onClick={() => void launch(level + 1)}>
                ▶{code(level + 1)}
              </button>
            )}
            <button
              className="fly"
              aria-label={paused ? "Continuar" : "Otra vez"}
              onClick={() => {
                if (at === "lost") location.reload();
                else if (paused) pause(false);
                else void launch();
              }}
            >
              <Icon id={paused ? "play" : "replay"} />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
