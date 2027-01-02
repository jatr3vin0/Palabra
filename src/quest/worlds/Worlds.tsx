/** @jsxImportSource ~/quest/paint */
import { loadFlight, saveFlight, position, slot, type Deal } from "./checkpoint";
import { readout } from "./readout";
import { directive, opening, powers } from "./guidance";
import { Fit } from "../Fit";
import { BY_ID } from "../words";
import { ChestReveal } from "../EngageUI";
import { E } from "../engage/state";
import { openGrantedChest, leaveSession } from "../engage/director";
import { T, winLine } from "../spoken";
import { paintHero, warmHero, type HeroPose } from "../hero";
import { SKINS } from "../draw";
import { beginPractice } from "../store";
import { preparePics } from "../pictos";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { maps, ids, stamp, nextMission, type Launch, type Id } from "./chart";
import { Run, idle, type Input } from "./run";
import { RadioClock } from "./radio";
import { techniques } from "./duel";
import { View } from "./view";
import { Yoke } from "./Yoke";
import { FlightLog } from "./performance";
import { GAME_BY_ID, GAMES } from "../games";
import { Engine, Session, sfx, type Result, type Round, type Solution, type Prompt } from "../engine";
import { Meet } from "../Meet";
import { Pic, Art } from "../PicView";
import { beginGame, finishGame, setGames, onAnswer } from "../engage/bridge";
import { flushEngage } from "../engage/state";
import { comeback } from "../bag";
import { sided, shuffle, isNumber } from "../draw";
import { commit, flushMastery, introduceForm, route, S, stageOf, setNoNew } from "../store";
import { atomic } from "../keep";
import { warmSounds } from "../sound";
import { checkedLesson } from "../roundPictures";
import { lessonFor, type Lesson } from "../lesson";
import { releasePictures, picFailed } from "../pictos";
import { primeVoice, notifyUserGesture, speakSpanish, stopSpeaking } from "~/lib/voice";
import { gameOpen, countWin, nextLevel } from "../loop";
import { STATIONS } from "../stations";
import { reviewOnly, stationGames, stationLevelKey } from "../kits";
import "./worlds.css";

const query = new URLSearchParams(location.search);

const measure = query.get("fps") === "1";
const two = (n: number) => ("0" + n).slice(-2);

const stars = (id: Id, n: number) => S().cleared?.[stamp(id, n)] || 0;
const next = (id: Id) => nextMission(id, S().cleared);
function stationIndex(id: Id, launch?: Launch) {
  if (!launch) return -1;
  const i = launch.stop;
  return launch.id === id &&
    Number.isInteger(i) &&
    STATIONS[i] &&
    i <= route() &&
    stationGames(STATIONS[i]).includes(id) &&
    gameOpen(i, id)
    ? i
    : -1;
}

function settle(id: Id, n: number, r: Result, launch?: Launch) {
  flushMastery();
  atomic(() => {
    comeback(id, r.win);
    const save = S(),
      cl = (save.cleared ??= {});
    const i = stationIndex(id, launch),
      station = STATIONS[i];
    if (r.win) {
      const nextAtStop = n === nextMission(id, cl);
      cl[stamp(id, n)] = Math.max(cl[stamp(id, n)] ?? 0, r.stars);
      const short = station ? nextLevel(i, id) : 0;
      const credit = station && station.id + "|" + stamp(id, n);
      if (station && credit && !cl[credit] && (nextAtStop || short === n)) {
        const key = stationLevelKey(station.id, id, short);
        if (!cl[key]) {
          cl[credit] = 1;
          countWin(i);
        }
        cl[key] = Math.max(cl[key] ?? 0, r.stars);
        cl[station.id] = Math.max(cl[station.id] ?? 0, r.stars);
      }
    }
    save.plays[id] = (save.plays[id] || 0) + 1;
    save.last[id] = Date.now();
    save.coins += r.coins;
    save.stars[id] = Math.max(save.stars[id] || 0, r.stars);
    finishGame({ ...r, game: "worlds|" + id, level: n });
    flushEngage();
    commit();
  });
}

function delivery(r: Round, echo: boolean) {
  const order = echo ? shuffle(r.options) : r.options;
  // These options always sit left to right, including the vertical classics.
  return { ...r, options: sided(order, (w) => w.es) };
}
// Short verified clips work offline even without a system voice. An ended
// instruction must never speak over a new question or a different page.
let voiceTurn = 0;
function coach(sounds: string[]) {
  const turn = ++voiceTurn;
  const next = (i: number) => {
    if (turn === voiceTurn && sounds[i]) speakSpanish(sounds[i], undefined, () => next(i + 1));
  };
  next(0);
}
function reasonFor(s: Run) {
  if (!s.lost) return { line: "♥ 0 · " + T.tapWord, sounds: ["sin", "vida", T.tapWord] };
  if (s.id === "carrera" && s.place > 3)
    return { line: s.place + ".º / 6 · Llega entre los tres primeros", sounds: opening.carrera.split(" ") };
  if (!s.hearts) return { line: "✚ 0 · " + T.shieldCh, sounds: [T.shieldCh, T.lose] };
  if (s.duel.active) {
    const clue = directive(s);
    return { line: "Sin tiempo · " + clue.line, sounds: ["sin", "tiempo", ...clue.sounds] };
  }
  return {
    line: "Sin tiempo · " + s.seals + "/3 ◆ · " + T.lose,
    sounds: ["sin", "tiempo", ...opening[s.id].split(" ")],
  };
}
function appearance() {
  const a = S();
  return { who: a.gender ?? "boy", skin: SKINS[a.skin] ?? SKINS[1], stage: a.stage, gear: a.gear ?? {} };
}
export function drawPilot(
  c: HTMLCanvasElement,
  t: number,
  moving = false,
  face = 1,
  look = appearance(),
  pose?: HeroPose,
) {
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.translate(c.width / 2, c.height * 0.865);
  const f = c.width / 228;
  g.scale(face * f, f);
  const ok = paintHero(
    g,
    pose ?? (moving ? { view: "side", f: Math.floor(t * 10) % 8 } : { view: "front", f: 1 }),
    look,
    t,
  );
  g.restore();
  return ok;
}
function Pilot() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let ticks = 0;
    const id = window.setInterval(() => {
      if (ref.current && drawPilot(ref.current, 0) && ++ticks > 12) clearInterval(id);
    }, 180);
    return () => clearInterval(id);
  }, []);
  return <canvas className="wPilot" width={144} height={144} ref={ref} aria-hidden />;
}
export function Radio({
  deal,
  choose,
  view,
  paused,
}: {
  view: View;
  deal: Deal;
  choose: (i: number) => void;
  paused: boolean;
}) {
  const laneChoice = deal.echo && deal.round.mode === "w2p" && !deal.round.ink;
  const [lane, steer] = useState(-1);
  const drag = useRef<number | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const columns = deal.round.options.length;
  useEffect(() => {
    if (paused || !laneChoice) {
      drag.current = null;
      return;
    }
    const key = (e: KeyboardEvent) => {
      if (e.repeat || document.activeElement?.tagName === "BUTTON") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        steer((i) =>
          i < 0
            ? e.key === "ArrowLeft"
              ? columns - 1
              : 0
            : (i + columns + (e.key === "ArrowLeft" ? -1 : 1)) % columns,
        );
      if ((e.key === "Enter" || e.code === "Space") && lane >= 0) choose(lane);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [lane, laneChoice, paused, choose]);
  const laneAt = (x: number) => {
    const r = zone.current!.getBoundingClientRect();
    return Math.min(columns - 1, Math.max(0, Math.floor(((x - r.left) * columns) / r.width)));
  };
  const { round: r, p } = deal;
  const pix = r.mode === "w2p" && !r.ink;
  const [size, resize] = useState(0);
  useEffect(() => {
    const f = () => resize((v) => v + 1);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  useLayoutEffect(() => {
    if (!laneChoice || paused || !zone.current || !rail.current) return;
    const boxes = Array.from(zone.current.children, (b) => b.getBoundingClientRect());
    const rack = rail.current.getBoundingClientRect();
    view.supply(
      boxes.map((b) => b.left + b.width / 2),
      Math.max(...boxes.map((b) => b.bottom)) + 12,
      rack.top + rack.height / 2,
      lane,
    );
  }, [view, laneChoice, paused, lane, size]);
  const px = Math.round(Math.min(112, (innerWidth - 24) / r.options.length - 13, innerHeight * 0.23));
  const order = r.options.map((word, i) => ({ word, i }));
  return (
    <section
      className="wRadio"
      data-turn={size}
      data-rig={laneChoice ? 0 : pix ? deal.rig : 0}
      data-lanes={laneChoice}
    >
      <button
        className="wBeacon"
        disabled={r.mode === "e2w"}
        aria-label="Escuchar otra vez"
        onClick={() => {
          if (r.mode !== "e2w") speakSpanish(r.target.es);
        }}
      >
        {p?.emoji ? <Pic e={p.emoji} px={42} /> : r.mode === "e2w" ? "◆" : "🔊"}
        <Fit own text={p?.sub || p?.es || p?.en || ""} min={16} />
      </button>
      <div ref={zone} className={"wChoices " + (pix ? "" : "wText")} data-echo={deal.echo}>
        {order.map(({ word: w, i }, pos) => (
          <button
            key={i}
            data-pick={i}
            data-steered={lane === i}
            onPointerUp={(ev) => {
              if (ev.pointerType !== "touch") return;
              const rect = ev.currentTarget.getBoundingClientRect();
              if (
                ev.clientX >= rect.left &&
                ev.clientX <= rect.right &&
                ev.clientY >= rect.top &&
                ev.clientY <= rect.bottom
              )
                choose(i);
            }}
            onClick={() => choose(i)}
          >
            {pix && w.emoji && !picFailed(w.emoji) ? (
              <Pic e={w.emoji} px={px} />
            ) : (
              <Fit own text={r.mode === "w2p" || r.mode === "w2e" ? w.en : w.es} min={14} className="w-full" />
            )}
            {!r.options.some(isNumber) && <small>{pos + 1}</small>}
          </button>
        ))}
      </div>
      {laneChoice && (
        <div
          ref={rail}
          className="wRail"
          style={{ width: Math.min(innerWidth * 0.96, (px + 21) * columns) }}
          onPointerDown={(ev) => {
            if (drag.current !== null || paused) return;
            drag.current = ev.pointerId;
            ev.currentTarget.setPointerCapture(ev.pointerId);
            steer(laneAt(ev.clientX));
          }}
          onPointerMove={(ev) => {
            if (drag.current === ev.pointerId) steer(laneAt(ev.clientX));
          }}
          onPointerUp={(ev) => {
            if (drag.current === ev.pointerId) {
              drag.current = null;
              const b = ev.currentTarget.getBoundingClientRect();
              if (ev.clientY < b.top + b.height + 16 && ev.clientX >= b.left - 8 && ev.clientX <= b.right + 8)
                choose(laneAt(ev.clientX));
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
            steer(-1);
          }}
        >
          <span>‹</span>
          <span>›</span>
        </div>
      )}
    </section>
  );
}
function Meter({ log }: { log: FlightLog }) {
  return (
    <div className="wMeter">
      <span>3D {Math.round(log.minScale * 100)}%</span>
      <table>
        <thead>
          <tr>
            {["", "s", "FPS", "P95", "MAX", ">50"].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {log.rows.map((r, i) =>
            r.frames ? (
              <tr key={i}>
                <td>{["Σ", "▶", "📻", "Ⅱ", "Ⅲ", "Ⅳ", "♛", "✦", "📻↗"][i]}</td>
                <td>{Math.round(r.ms / 1000)}</td>
                <td>{r.fps.toFixed(1)}</td>
                <td>{r.p95}</td>
                <td>{Math.round(r.worst)}</td>
                <td>{r.stalls}</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}
const conditions = ["⤒", "≋", "◉", "⇆", "⇄", "⟳", "⌛", "➠", "✹", "⚑", "🛡", "❄", "↑", "①", "♛"];
const directions = [
  "↔",
  "↔",
  "↔",
  "✥",
  "⟳",
  "✥",
  "↔",
  "✥",
  "☝",
  "➶",
  "↔",
  "✥",
  "✥",
  "↕",
  "✥",
  "↔",
  "⇆",
  "☝",
];
type At = "select" | "intro" | "lesson" | "busy" | "play" | "finish" | "error";
type Regular = {
  book: string;
  pack: NonNullable<Lesson["pack"]>;
  engine: { current: Engine | null };
  resume: (pack: NonNullable<Lesson["pack"]>) => void;
  finish: (r: Result, pack: NonNullable<Lesson["pack"]>) => void;
};
export default function Worlds({ launch, onBack, regular }: { launch?: Launch; onBack?: () => void; regular?: Regular }) {
  const requested = launch?.id ?? (query.get("mundos") as Id);
  const back = onBack ?? (() => location.assign(location.pathname));
  const initial = ids.includes(requested) ? requested : "aviones";
  const [id, pick] = useState<Id>(initial),
    [n, level] = useState(() => {
      const v = launch?.level ?? Number(query.get("level"));
      // Regular lessons have their own score slots and unlock order.
      if (regular && launch) return launch.level;
      const unlocked = next(initial);
      return Number.isInteger(v) && v > 0 && v <= unlocked ? v : unlocked;
    });
  const [at, set] = useState<At>(ids.includes(requested) ? "intro" : "select");
  const [easy, ease] = useState(true),
    [paused, pause] = useState(false);
  const [lesson, teach] = useState<Lesson>(),
    [result, end] = useState<Result>();
  const [deal, ask] = useState<Deal | null>(null),
    [mistake, correct] = useState<Solution | null>(null);
  const [hud, paint] = useState("0/0/0/0/0/5/3/0/8/0/0/0/0/0/0/0/1/0"),
    [pickPower, upgrade] = useState(false);
  const [confirm, leave] = useState(false);
  const book = regular?.book ?? slot(id, n, easy);
  const restored = useRef<ReturnType<typeof loadFlight>>(undefined);
  const saveNow = useRef<((retry?: boolean) => void) | null>(null);
  const [chests, showChests] = useState(() => regular ? 0 : E().pendingChests?.length ?? 0);
  const [reviewed, review] = useState(0);
  const gauge = useRef<HTMLSpanElement>(null);
  const guide = useRef<HTMLSpanElement>(null);
  const plane = useRef<HTMLCanvasElement>(null),
    pad = useRef<HTMLCanvasElement>(null);
  const scene = useRef<View | null>(null),
    pilot = useRef<Engine | null>(null);
  const [meter] = useState(() => new FlightLog());
  const log = useRef(meter),
    busy = useRef(false);
  const tapPoint = useRef<{ x: number; z: number } | null>(null);
  const aim = useRef<Input>(idle()),
    contact = useRef(-1),
    thumb = useRef(-1);
  const feedback = useRef(0);
  const repeat = useRef<string[]>([]);
  const waiting = useRef<Deal | null>(null),
    hold = useRef(false),
    power = useRef(false);
  const def = GAME_BY_ID[id];
  const reset = () => {
    // A drag can still own the next pointer-up when pause or a reward appears.
    const surface = plane.current;
    if (contact.current >= 0 && surface?.hasPointerCapture(contact.current))
      surface.releasePointerCapture(contact.current);
    tapPoint.current = null;
    aim.current = idle();
    contact.current = thumb.current = -1;
    pilot.current?.keys.clear();
  };
  const freeze = (yes: boolean) => {
    reset();
    hold.current = yes;
    pause(yes);
    scene.current?.quality.interrupt();
    if (yes) {
      scene.current?.run.releaseControls();
      pilot.current?.session?.flushFlight();
      voiceTurn++;
      stopSpeaking();
      saveNow.current?.();
    } else if (pilot.current?.session?.correcting) pilot.current.session.repeatAfterCall();
    else if (waiting.current && waiting.current.round.mode !== "e2w")
      speakSpanish(waiting.current.round.target.es);
  };
  useEffect(() => {
    setGames(GAMES.map((g) => g.id));
    primeVoice();
    return () => {
      voiceTurn++;
      if (!regular) stopSpeaking();
      releasePictures();
    };
  }, []);
  const active = at !== "select" && at !== "error";
  useLayoutEffect(() => {
    if (!active || !plane.current) return;
    let w: View;
    const c = plane.current;
    try {
      warmHero(appearance(), ["front", "side"]);
      w = new View(c, new Run(id, n, easy));
      w.dress = (c, t, m, f, p) => drawPilot(c, t, m, f, undefined, p);
      scene.current = w;
      w.showcase(0);
    } catch (err) {
      console.error(err);
      set("error");
      return;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      freeze(true);
      set("error");
    };
    c.addEventListener("webglcontextlost", lost);
    return () => {
      c.removeEventListener("webglcontextlost", lost);
      w.dispose();
      // A new canvas is mounted for a new WebGL context.
      if (!w.renderer.getContext().isContextLost()) w.renderer.forceContextLoss();
      scene.current = null;
    };
  }, [id, n, active, easy]);
  // Both frame loops must be cancelled in the same commit as the GL context.
  useLayoutEffect(() => {
    if (at !== "intro" || !scene.current) return;
    if (regular) { void start(); return; }
    const v = scene.current;
    let raf = 0,
      last = 0;
    const loop = (t: number) => {
      if (t - last > 34) {
        last = t;
        v.showcase(t * 0.001);
      }
      raf = requestAnimationFrame(loop);
    };
    loop(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [at, n, id, easy]);
  function home(menu = false) {
    if ((menu && launch) || (regular && at !== "error")) return back();
    feedback.current = 0;
    freeze(false);
    stopSpeaking();
    releasePictures();
    waiting.current = null;
    power.current = false;
    ask(null);
    correct(null);
    upgrade(false);
    leave(false);
    end(undefined);
    set(menu ? "select" : "intro");
  }
  async function start(retry = false) {
    if (chests || busy.current || !scene.current) return;
    if (!regular && n > next(id)) {
      level(next(id));
      home();
      return;
    }
    busy.current = true;
    set("busy");
    feedback.current = 0;
    repeat.current = [];
    notifyUserGesture();
    stopSpeaking();
    warmSounds();
    try {
      const i = stationIndex(id, launch);
      if (!regular) setNoNew(i >= 0 && reviewOnly(STATIONS[i]));
      restored.current = loadFlight(id, n, easy, book);
      const saved = restored.current;
      if (saved) {
        beginPractice(id, false);
        await preparePics(saved.log.pack.targets.map((w) => w.emoji));
        if (!scene.current) return;
        regular?.resume(saved.log.pack);
        scene.current.run = saved.run;
        scene.current.render();
        teach({ id, pack: saved.log.pack, basics: [], items: [], how: [], again: true });
        set("play");
        return;
      }
      const l: Lesson = regular ? { id, pack: regular.pack, basics: [], items: [], how: [], again: false } : await checkedLesson(lessonFor(id, { level: n, replay: retry ? lesson?.pack : undefined })!);
      scene.current.run = new Run(id, n, easy, (Math.random() * 4294967296) >>> 0);
      scene.current.render();
      teach(l);
      set(!regular && l.pack?.review.length ? "lesson" : "play");
    } catch (err) {
      console.error(err);
      set("error");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (at !== "play" || paused) return;
    if (pickPower) coach(powers);
    else if (scene.current && scene.current.run.t < 0.25) coach(opening[id].split(" "));
  }, [at, paused, pickPower]);
  const selectPower = (shield: boolean) => {
    const s = scene.current?.run;
    if (!s || !power.current) return;
    voiceTurn++;
    stopSpeaking();
    if (shield) {
      s.shield = 3;
      s.hearts = 5;
      s.damage = 0;
    } else {
      s.boost = 25;
      s.upgrade = 3;
    }
    power.current = false;
    upgrade(false);
    sfx("power");
    scene.current?.quality.interrupt();
  };
  const choose = (i: number) => {
    const d = waiting.current,
      e = pilot.current?.session,
      w = scene.current;
    if (
      !d ||
      !e ||
      !w ||
      hold.current ||
      e.correcting ||
      e.over ||
      performance.now() - d.when < 260 ||
      !d.round.options[i]
    )
      return;
    const r = d.round,
      ok = r.options[i] === r.target;
    waiting.current = null;
    ask(null);
    if (!d.echo) e.answer(ok, 360, 482, r.target, false, r.options.length);
    else {
      e.reviewAnswer(r, ok);
      speakSpanish(r.target.es);
    }
    if (ok) {
      w.run.power(d.last);
      w.run.impact(w.run.x, w.run.z, 12);
    }
    w.run.inv = Math.max(w.run.inv, 1.58);
    if (!ok && d.echo) {
      correct(r.target);
      feedback.current = 1.25;
      if (!repeat.current.includes(r.target.id)) repeat.current.push(r.target.id);
    }
  };
  useLayoutEffect(() => {
    if (at !== "play" || !scene.current || !lesson?.pack) return;
    const w = scene.current,
      s = w.run,
      pack = lesson.pack;
    w.quality.interrupt();
    // Use one resume control for blur, pagehide and hidden, in any order.
    const e = new Engine(pad.current!, () => {
      freeze(true);
      flushMastery();
    });
    pilot.current = e;
    e.setScale(0.08);
    const record = (log.current = new FlightLog());
    let prompt: Prompt | null = null,
      attempts = 0,
      echo = 0,
      done = false,
      last = "",
      was = -1,
      said = "";
    let helpAt = -10;
    const known: { r: Round; p: Prompt | null }[] = [];
    const recent: string[] = [];
    let anchor = position(s),
      savedAt = 0,
      anchorTime = s.t;
    const resumed = restored.current?.log;
    // Keep the remaining active interval on reload. A retry, an open
    // question or an old batch save gets a fresh interval.
    const radio = new RadioClock(s, resumed?.spaced && !resumed.retry && !resumed.deal ? resumed.delay : undefined);
    restored.current = undefined;
    if (regular) regular.engine.current = e;
    else beginGame(id, false);
    s.event = (name) => sfx(name, { vol: 0.4 });
    const update = (dt: number) => {
      if (hold.current || done || session.over || power.current || waiting.current) return;
      if (feedback.current > 0) {
        feedback.current = Math.max(0, feedback.current - dt);
        if (!feedback.current) correct(null);
        return;
      }
      if (s.ended) {
        session.finish(s.won && session.progress >= session.goal);
        return;
      }
      // Count shield play toward the radio interval. Only a call that
      // actually comes due during a block waits until the sequence ends.
      if (!session.cruising && radio.ready(s)) {
        const recap = session.progress >= session.goal;
        if (!recap || known.length) {
          // After the graded pack, recall only material actually dealt.
          // Successful practice gives a field power, never duplicate mastery.
          voiceTurn++;
          let r: Round;
          if (recap) {
            const due = repeat.current.findIndex((key) => !recent.includes(key));
            const retry = due < 0 ? undefined : repeat.current.splice(due, 1)[0];
            let item = known.find((a) => a.r.target.id === retry);
            if (!item) {
              for (let j = 0; j < known.length; j++) {
                item = known[echo++ % known.length];
                if (!recent.includes(item.r.target.id)) break;
              }
            }
            const board = item ?? known[0];
            r = board.r;
            prompt = board.p;
            if (r.mode !== "e2w") speakSpanish(r.target.es);
          } else {
            r = session.round(n >= 2 && session.combo >= 2 && session.pool().length >= 4 ? 4 : 3);
            if (!known.some((a) => a.r.target.id === r.target.id)) known.push({ r, p: prompt });
          }
          recent.push(r.target.id);
          if (recent.length > Math.min(2, known.length - 1)) recent.shift();
          if (++attempts >= (recap ? 2 : 3)) attempts = 0;
          // Attempts still determine power rewards, never how soon we interrupt.
          const d = {
            round: delivery(r, recap),
            when: performance.now(),
            p: prompt,
            echo: recap,
            last: !attempts,
            rig: (s.map.index + s.stage + attempts + echo) % 4,
          };
          // A control held through the spoken call must not act as a new tap.
          tapPoint.current = null;
          aim.current.down = false;
          // The action control unmounts now. Its pointer-up can be lost in
          // Safari, so release it here while leaving the steering hand alone.
          thumb.current = -1;
          aim.current.fire = false;
          waiting.current = d;
          ask(d);
          return;
        }
      }
      const u = aim.current;
      const kx = Number(e.held("right")) - Number(e.held("left")),
        kz = Number(e.held("down")) - Number(e.held("up"));
      const point = tapPoint.current;
      const input = kx || kz ? { ...u, aim: false, x: kx, z: kz } : point ? { ...u, ...point, aim: true } : u;
      if (u.down) {
        s.trigger(
          id === "flipper" && !point ? 0 : input.aim ? input.x : id === "honda" ? s.target.vx : s.x,
          input.aim ? input.z : id === "honda" ? s.target.vz : s.z,
        );
        u.down = false;
        tapPoint.current = null;
      }
      const prev = s.stage;
      const dueling = s.duel.active;
      s.step(dt, input);
      if (dueling && !s.duel.active) {
        // Keep the steering pointer captured on the way back. Its next
        // movement must work without making the player lift their thumb.
        thumb.current = -1;
        u.fire = u.down = false;
        tapPoint.current = null;
      }
      if (
        prev !== s.stage ||
        (!dueling && s.duel.active) ||
        (dueling && !s.duel.active) ||
        (!s.duel.active && s.t - anchorTime >= 20 && s.age < s.span - 8 && s.hearts >= 2 && s.points > 0)
      ) {
        anchor = position(s);
        anchorTime = s.t;
      }
      if (prev !== s.stage && (s.stage === 2 || s.stage === 4)) {
        power.current = true;
        reset();
        upgrade(true);
      }
      if (!s.ended && (prev !== s.stage || dueling !== s.duel.active || s.t - savedAt >= 15))
        saveNow.current?.();
    };
    const draw = () => {
      if (hold.current) return;
      const moving = !waiting.current && !power.current && !feedback.current && !session.correcting;
      const ms = w.quality.frame(performance.now(), moving);
      if (measure)
        record.record(
          ms,
          power.current
            ? "upgrade"
            : waiting.current
              ? "supply"
              : s.boss
                ? "boss"
                : s.stage
                  ? "chase"
                  : "sortie",
          s.stage,
          w.renderScale,
        );
      const dock = waiting.current;
      if (
        !(dock?.echo && dock.round.mode === "w2p" && !dock.round.ink) &&
        (moving || was !== w.w || w.w !== innerWidth || w.h !== innerHeight)
      ) {
        w.render();
        readout(gauge.current, s);
        was = w.w;
      }
      const duel = s.duel.active ? s.duel : null;
      const course = duel ? duel.target : s.course;
      const hand = guide.current;
      if (moving && course) {
        const key = duel ? "g" + s.stage + "-" + duel.part : "path" + s.stage;
        // Repeat only if the child is still stuck on the same step.
        if (s.t + s.duel.elapsed - helpAt > (key === said ? 12 : 3.2)) {
          said = key;
          helpAt = s.t + s.duel.elapsed;
          coach(directive(s).sounds);
        }
      }
      if (hand) {
        const cue = !!course || ((s.timeSincePoint > 4.5 || (s.map.level === 1 && s.t < 4)) && easy);
        if (cue) {
          const hint = s.hint();
          const pointAtButton =
            !duel?.blocking && hint.action && (course || !["carrera", "tunel", "neon", "capsulas"].includes(id));
          const row = duel?.blocking ? duel.z : hint.z;
          hand.style.left = pointAtButton ? "auto" : w.screenX(hint.x, row) * 100 + "%";
          hand.style.right = pointAtButton ? "6%" : "auto";
          hand.style.top = pointAtButton ? "auto" : (w.near + w.step * row) * 100 + "%";
          hand.style.bottom = pointAtButton ? "5%" : "auto";
        }
        hand.hidden = !cue || !!duel?.armed;
      }
      const label = [
        s.stage,
        Math.round(s.age),
        s.points,
        s.need,
        s.shield,
        s.hearts,
        session.lives,
        session.progress,
        session.goal,
        Math.ceil(s.boost),
        Math.ceil(s.cool),
        Math.ceil(s.heat * 5),
        s.rule,
        s.seals,
        s.phase,
        s.phasePoints,
        s.quota,
        s.overheat ? 1 : 0,
        duel ? duel.part + 1 : course ? s.marks + 1 : 0,
        (
          duel
            ? duel.hint().action
            : (course?.inside && course.action) ||
              (id === "selva" && s.releaseWindow) ||
              (id === "flipper" && s.flipCue)
        )
          ? 1
          : 0,
        course ? Math.min(10, Math.floor((10 * (duel ? duel.charge : s.heldFor)) / course.hold)) : 0,
        s.damage,
        s.hint().action ? 1 : 0,
        duel?.target.open ? 1 : 0,
        session.reviewHits,
        session.wrong,
        duel?.armed ? 1 : 0,
        duel?.blocking ? Math.ceil(duel.limit - duel.t) : 0,
      ].join("/");
      if (label !== last) {
        last = label;
        paint(label);
      }
    };
    const session: Session = new Session(
      e,
      {
        ...def,
        action: true,
        swipe: false,
        make: (c) => {
          c.manualEnd = true;
          return {
            update,
            draw,
            act: () => {
              if (!hold.current && !power.current && !waiting.current && !feedback.current)
                aim.current.down = true;
            },
            hint: () => {
              if (waiting.current) paint((h) => h + "/");
            },
          };
        },
      },
      {
        prompt: (p) => {
          prompt = p;
        },
        hud: () => {},
        correction: correct,
        finish: (r) => {
          if (done) return;
          if (r.win) delete S().flights?.[book];
          else saveNow.current?.(true);
          done = true;
          reset();
          voiceTurn++;
          // Practice retries never pay a second consolation for the same pack.
          if (!r.win && resumed) r.coins = 0;
          if (regular) return regular.finish(r, pack);
          settle(id, n, r, launch);
          review(session.reviewHits);
          showChests(E().pendingChests?.length ?? 0);
          stopSpeaking();
          if (r.win) speakSpanish(winLine(r.coins));
          else coach(reasonFor(s).sounds);
          end(r);
          set("finish");
        },
      },
      null,
      n,
      pack.targets,
      pack,
    );
    if (resumed) {
      session.restoreFlight(resumed.session, resumed.retry);
      anchor = resumed.anchor;
      known.push(...resumed.known);
      recent.push(...resumed.recent);
      repeat.current = resumed.repeat;
      echo = resumed.echo;
      attempts = resumed.attempts;
      if (resumed.retry) {
        s.hearts = 5;
        s.damage = 0;
        s.inv = 3;
      }
      if (resumed.power) {
        power.current = true;
        upgrade(true);
      }
      const d = resumed.deal;
      if (d) {
        d.when = performance.now();
        waiting.current = d;
        ask(d);
        if (d.round.mode !== "e2w") speakSpanish(d.round.target.es);
      }
    }
    saveNow.current = (retry = false) => {
      if (done || (!retry && (s.ended || session.over))) return;
      savedAt = s.t;
      saveFlight(book, {
        pack,
        session: session.flightState(),
        known,
        recent,
        repeat: repeat.current,
        echo,
        attempts,
        delay: radio.remaining(s),
        spaced: true,
        deal: retry ? null : waiting.current,
        power: !retry && power.current,
        retry,
        anchor,
        position: retry ? anchor : position(s),
      });
    };
    const down = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && !ev.repeat) {
        freeze(!hold.current);
        return;
      }
      if (hold.current || feedback.current || session.correcting) return;
      if (power.current && /^[12]$/.test(ev.key)) {
        selectPower(ev.key === "1");
        return;
      }
      if (waiting.current && /^[1234]$/.test(ev.key) && !ev.repeat) {
        choose(+ev.key - 1);
        return;
      }
      if (ev.code === "Space" && !waiting.current) {
        aim.current.fire = true;
        if (!ev.repeat) aim.current.down = true;
      }
    };
    const up = (ev: KeyboardEvent) => {
      if (ev.code === "Space") aim.current.fire = false;
    };
    const blur = () => freeze(true);
    const view = window as Window & { worldCheck?: () => unknown };
    if (query.has("inspect"))
      view.worldCheck = () => ({
        id,
        n,
        t: s.t + s.duel.elapsed,
        duel: s.duel.active ? s.duel.mode : null,
        stage: s.stage,
        age: s.age,
        x: s.x,
        z: s.z,
        points: s.points,
        need: s.need,
        seals: s.seals,
        phase: s.phase,
        hearts: s.hearts,
        shots: s.shots.length,
        controls: aim.current,
        hint: s.hint(),
        course: s.duel.active ? { ...s.duel.target, action: s.duel.hint().action } : s.course,
        marks: s.marks,
        raid: s.raid.active ? s.raid.kind : null,
        goal: session.goal,
        progress: session.progress,
        wrong: session.wrong,
        reviews: [session.reviewHits, session.reviewMisses],
        outside: pack.outside,
        mode: waiting.current?.round.mode,
        target: waiting.current?.round.target.es,
        options: waiting.current?.round.options.map((a) => a.es),
        echo: waiting.current?.echo,
        ready: e.ready,
        draws: w.renderer.info.render.calls,
        tri: w.renderer.info.render.triangles,
      });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    e.start();
    return () => {
      saveNow.current = null;
      if (regular) regular.engine.current = null;
      else if (!done) leaveSession();
      delete view.worldCheck;
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      reset();
      // The parent has already started speaking the result or the chest cue.
      e.stop(!!regular && done);
      pilot.current = null;
      flushMastery();
    };
  }, [at, lesson]);
  useEffect(() => {
    if (!paused) return;
    document.body.dataset.palHelp = "1";
    return () => {
      delete document.body.dataset.palHelp;
    };
  }, [paused]);
  const move = (ev: React.PointerEvent) => {
    const w = scene.current;
    if (!w || ev.pointerId !== contact.current) return;
    const p = w.input(ev.clientX, ev.clientY);
    Object.assign(aim.current, p, { aim: true });
  };
  const grip = (ev: React.PointerEvent) => {
    if (at !== "play" || paused || deal || mistake || power.current) return;
    const w = scene.current;
    if (w?.run.duel.blocking) {
      const p = w.input(ev.clientX, ev.clientY);
      // A second finger can select the ring while the first holds the yoke.
      if (w.run.duel.tapRing(p.x, p.z)) return;
    }
    if (contact.current !== -1) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    contact.current = ev.pointerId;
    move(ev);
    if (!scene.current?.run.duel.active && ["calle", "honda", "flipper", "selva", "piedras"].includes(id)) {
      aim.current.down = true;
      tapPoint.current = { x: aim.current.x, z: aim.current.z };
    }
  };
  const drop = (ev: React.PointerEvent) => {
    if (ev.pointerId === contact.current) {
      contact.current = -1;
      aim.current.aim = false;
      aim.current.x = aim.current.z = 0;
    }
    if (ev.pointerId === thumb.current) {
      thumb.current = -1;
      aim.current.fire = false;
    }
  };
  const [
    stage,
    age,
    ,
    ,
    shield,
    health,
    lives,
    progress,
    goal,
    boost,
    cool,
    heat,
    rule,
    seals,
    wave,
    part,
    quota,
    hot,
    waypoint,
    actionHint,
    charge,
    ,
    actionReady,
    ,
    recalls,
    errors,
    armed,
    seconds,
  ] = hud.split("/").map(Number);
  const [, , , tool] = maps[id];
  const unlocked = at === "intro" && !regular ? next(id) : 0;
  const compass = ["laberinto", "comando", "defensor", "meteoros", "neon"].includes(id);
  const withYoke = compass || directions[ids.indexOf(id)] === "↔";
  const run = scene.current?.run;
  const block = run?.duel.blocking ? run.duel : null;
  return (
    <main
      className="w3"
      data-world-round={regular && id}
      style={regular ? { zIndex: 1500 } : undefined}
      onKeyDown={(ev) => {
        // Give the focused button its native keyboard click before the
        // canvas engine consumes Enter and Space as sport actions.
        if (
          (ev.key === "Enter" || ev.key === " ") &&
          ev.target instanceof HTMLButtonElement &&
          ev.target.id !== "wAction"
        )
          ev.stopPropagation();
      }}
    >
      <canvas
        key={book + String(active)}
        ref={plane}
        className="wView"
        onPointerDown={grip}
        onPointerMove={move}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
        onPointerUp={drop}
      />
      <canvas ref={pad} hidden />
      {at === "select" && (
        <div className="wGallery">
          <div className="wList">
            <div className="wBar">
              <button onClick={back} aria-label="Salir">
                ↩
              </button>
              <b>3D</b>
              <small>18 × 15</small>
            </div>
            <section>
              {ids.map((k, i) => (
                <button
                  data-world={k}
                  key={k}
                  onClick={() => {
                    pick(k);
                    level(next(k));
                    set("intro");
                    speakSpanish(GAME_BY_ID[k].name.es);
                  }}
                >
                  <Art n={"icon-" + k} px={64} e={GAME_BY_ID[k].icon} />
                  <span>
                    <small>
                      {two(i + 1)}　·　{two(next(k))} / 15
                    </small>
                    <br />
                    {GAME_BY_ID[k].name.es}
                  </span>
                </button>
              ))}
            </section>
          </div>
        </div>
      )}
      {at === "intro" && !regular && (
        <>
          <div className="wSkyhead">
            <button className="wDisc" onClick={() => home(true)} aria-label="Juegos">
              {launch ? "↩" : "▦"}
            </button>
            <div>
              <small>3D　 /　{two(n)}　/　15</small>
              <h1 onClick={() => speakSpanish(def.name.es)}>{def.name.es}</h1>
            </div>
            <button className="wDisc" aria-label="Salir" onClick={back}>
              ×
            </button>
          </div>
          <div className="wHangar">
            <div className="wLevels">
              {Array.from({ length: 15 }, (_, i) => {
                const mission = i + 1;
                const locked = mission > unlocked;
                const won = stars(id, mission) > 0;
                return (
                  <button
                    key={mission}
                    data-level={mission}
                    disabled={locked}
                    aria-label={`Misión ${mission}${locked ? ", bloqueada" : won ? ", completada" : ""}`}
                    aria-pressed={n === mission}
                    onClick={() => {
                      level(mission);
                      sfx("tap");
                    }}
                  >
                    {locked && <svg aria-hidden="true" viewBox="0 0 16 18" width="14" height="16">
                      <path d="M4 8V6a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="2.2" />
                      <rect x="1" y="7" width="14" height="10" rx="2.5" fill="currentColor" />
                      <path d="M8 11v2" stroke="#243750" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>}
                    {two(mission)}
                    {won && <sup>★</sup>}
                  </button>
                );
              })}
            </div>
            <div className="wRow">
              <button className="wDisc" onClick={() => ease(!easy)} aria-label="Velocidad">
                {easy ? "🐢" : "⚡"}
              </button>
              <button
                id="wStart"
                data-resume={!!S().flights?.[book]}
                className="wLaunch"
                onClick={() => start()}
              >
                {S().flights?.[book] ? "▶ Seguir" : "▶"}
              </button>
              <button className="wDisc" onClick={() => coach(opening[id].split(" "))} aria-label="Escuchar">
                🔊
              </button>
            </div>
          </div>
        </>
      )}
      {at === "lesson" && lesson && (
        <Meet
          lesson={lesson}
          onMet={(word) => {
            const first = stageOf(word.id) === 0;
            introduceForm(word);
            if (first && !/^ord-/.test(word.id) && !(/[ ]/.test(word.es) && /^ph-/.test(word.id)))
              onAnswer(word.id, true, { game: id, meet: true });
            commit();
          }}
          onDone={() => set("play")}
          onExit={() => home()}
        />
      )}
      {at === "busy" && (
        <div className="wCurtain">
          <b className="wSpin">◔</b>
        </div>
      )}
      {at === "error" && (
        <div className="wCurtain">
          <div className="wRow">
            <button className="wDisc" onClick={back}>
              ↩
            </button>
            <button className="wLaunch" data-recover onClick={() => home()}>
              ↻
            </button>
          </div>
        </div>
      )}
      {at === "play" && (
        <>
          <div className="wStatus">
            <button className="wDisc" aria-label="Pausa" onClick={() => freeze(true)}>
              Ⅱ
            </button>
            <Pilot />
            <div className="wMission">
              {block ? (
                <>
                  <div data-block={block.part}>
                    <span>🛡 {block.part}/{block.count}</span>
                    <span>{seconds} s</span>
                  </div>
                  <progress value={block.part} max={block.count} />
                </>
              ) : (
                <>
                  <div>
                    <span>
                      {stage === 4 ? "♛" : conditions[rule]}{" "}
                      {[0, 1, 2].map((j) => (
                        <b key={j} className={j < seals ? "filled" : j === wave ? "lit" : ""}>
                          {j < seals ? "◆" : "◇"}
                        </b>
                      ))}{" "}
                      {seals <= wave ? (part || 0) + "/" + (quota || 1) : stage === 4 && seals === 3 ? "◎" : "✓"}
                    </span>
                    <span>
                      ♥ {lives || 0}　◆{" "}
                      {progress >= goal && goal
                        ? progress + (recalls || 0) + "/" + (progress + (recalls || 0) + (errors || 0))
                        : (progress || 0) + "/" + (goal || 8)}
                    </span>
                  </div>
                  <progress max={5} value={(stage || 0) + Math.min(1, (age || 0) / (run?.span || 49))} />
                </>
              )}
            </div>
            <div className="wGear">
              {shield ? "🛡" + shield : "✚" + (health ?? 5)}
              {!shield && !!run?.damage && (
                <progress value={run.resistance - run.damage} max={run.resistance} />
              )}
              <small>{heat > 0 ? "🔥" + heat : boost > 0 ? "⚡" + boost : " " + two(n)}</small>
            </div>
          </div>
          {withYoke && !paused && !pickPower && (
            <Yoke compass={compass} input={aim} contact={contact} covered={!!deal || !!mistake} />
          )}
          {!deal && !mistake && !pickPower && !paused && (
            <>
              <span ref={gauge} className="wReadout" />
              <span ref={guide} hidden className="wGuide" aria-hidden>
                ☝️
              </span>
              {!block && ((!withYoke && id !== "selva") || !!waypoint) && (
                <div className={withYoke ? "wGrip wMarker" : "wGrip"}>
                  {waypoint ? (
                    <div className="wStar">
                      {run?.duel.active ? techniques[run.duel.style] : "★"}
                      <br />
                      {waypoint}/{run?.duel.active ? run.duel.count : run?.routeLength}
                      <progress value={charge} max={10} />
                    </div>
                  ) : (
                    directions[ids.indexOf(id)]
                  )}
                </div>
              )}
              <button
                className="wAction"
                id="wAction"
                data-ready={!!armed || actionHint === 1 || actionReady === 1}
                aria-label={block ? "Escudo" : "Acción"}
                onPointerDown={(ev) => {
                  if (thumb.current !== -1) return;
                  ev.currentTarget.setPointerCapture(ev.pointerId);
                  thumb.current = ev.pointerId;
                  aim.current.fire = aim.current.down = true;
                }}
                onPointerUp={drop}
                onPointerCancel={drop}
                onLostPointerCapture={drop}
              >
                {run?.duel.active ? techniques[run.duel.mode] : cool ? cool : tool}
              </button>
              {!!hot && !run?.duel.active && (
                <div className="wCold" style={{ left: run?.side === 1 ? "75%" : "25%" }}>
                  ❄
                </div>
              )}
              {run && !!waypoint && (
                <button className="wCoach" onClick={() => coach(directive(run).sounds)}>
                  {directive(run).line}
                </button>
              )}
              {age < 3 && !run?.nativeCourse && !waypoint && !run?.duel.active && n !== 1 && (
                <div className="wCue">
                  {stage === 4 ? "♛" : two(stage + 1)}　·　{conditions[rule]}　{tool}
                </div>
              )}
            </>
          )}
          {measure && <output id="fps">– FPS</output>}
          {deal && scene.current && (
            <Radio key={deal.when} view={scene.current} paused={paused} deal={deal} choose={choose} />
          )}
          {mistake && (
            <div className="wCurtain">
              <div className="wFeedback">
                {mistake.emoji ? <Pic px={98} e={mistake.emoji} /> : mistake.en}
                <b>{mistake.es}</b>
              </div>
            </div>
          )}
          {pickPower && (
            <div className="wCurtain">
              <div className="wRow">
                <button className="wLaunch wOption" data-power="1" onClick={() => selectPower(true)}>
                  🛡 <small>Escudo · 3 bloqueos</small>
                </button>
                <button className="wLaunch wOption" data-power="2" onClick={() => selectPower(false)}>
                  ⚡ <small>Más potencia · 25 s</small>
                </button>
              </div>
            </div>
          )}
          {paused && (
            <div className="wCurtain">
              {measure && <Meter log={log.current} />}
              {run && !measure && !deal && !mistake && !pickPower && (
                <button
                  className="wPraise"
                  onClick={() =>
                    coach(run.duel.active || run.course ? directive(run).sounds : opening[id].split(" "))
                  }
                >
                  🔊 {run.duel.active || run.course ? directive(run).line : def.name.es}
                </button>
              )}
              <div className="wRow">
                <button className="wDisc" onClick={() => (confirm ? home() : leave(true))}>
                  {confirm ? "✓" : "×"}
                </button>
                <button
                  className="wLaunch"
                  aria-label="Seguir"
                  onPointerUp={(ev) => {
                    // WebKit can send the synthetic click back to a held
                    // steering surface. Use the touch that actually ended here.
                    if (ev.pointerType !== "touch") return;
                    const b = ev.currentTarget.getBoundingClientRect();
                    if (ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom)
                      ev.currentTarget.click();
                  }}
                  onClick={() => {
                    if (!hold.current) return;
                    leave(false);
                    freeze(false);
                  }}
                >
                  ▶
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {at === "finish" && result && (
        <div className="wCurtain" data-finish={result.win ? "win" : "loss"}>
          <div className="wStars">
            {result.win
              ? "★".repeat(result.stars)
              : !run?.hearts
                ? "✚ 0"
                : run.duel.active
                  ? techniques[run.duel.style] + " " + run.duel.part + "/" + run.duel.count
                  : result.correct < (result.goal ?? 8)
                    ? "♥ 0"
                    : "◇ " + run.seals + "/3"}
            　◆ {result.correct + reviewed} / {result.correct + reviewed + result.wrong}
          </div>
          <button
            className="wPraise"
            onClick={() =>
              result.win ? speakSpanish(winLine(result.coins)) : run && coach(reasonFor(run).sounds)
            }
          >
            {result.win ? winLine(result.coins) : run ? reasonFor(run).line : T.lose}
          </button>
          {measure && <Meter log={log.current} />}
          <div className="wRow" inert={chests > 0 ? true : undefined}>
            <button className="wDisc" onClick={() => home(true)}>
              {launch ? "↩" : "▦"}
            </button>
            <button
              className="wLaunch"
              onClick={() => {
                if (result.win && n < 15) {
                  level(next(id));
                  home();
                } else start(!result.win);
              }}
            >
              {result.win && n < 15 ? "▶" : !result.win ? "↻ Seguir" : "↻"}
            </button>
            <button className="wDisc" onClick={() => home()}>
              ×
            </button>
          </div>
        </div>
      )}
      {chests > 0 && E().pendingChests?.[0] && (
        <div className="wTreasure">
          <ChestReveal
            key={chests}
            grant={E().pendingChests![0]}
            revealed={E().revealed}
            onOpen={() => {
              const state = E();
              const contents = (state.revealed ??= openGrantedChest(state.pendingChests![0]));
              flushEngage();
              const card = contents.find((g) => g.type === "card");
              speakSpanish((card && BY_ID[card.id]?.es) || T.chestOpen);
              return contents;
            }}
            onClose={() => {
              const state = E();
              delete state.revealed;
              state.pendingChests?.shift();
              flushEngage();
              showChests(state.pendingChests?.length ?? 0);
              if (state.pendingChests?.length) speakSpanish(T.chestFound);
              else if (result) speakSpanish(result.win ? winLine(result.coins) : T.lose);
            }}
          />
        </div>
      )}
    </main>
  );
}
