import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { maps, ids, stamp, nextMission, type Launch, type Id } from "./chart";
import { Run, idle, type Input } from "./run";
import { techniques } from "./duel";
import { View } from "./view";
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
    finishGame({ ...r, game: id, level: n });
    flushEngage();
    commit();
  });
}
type Deal = {
  round: Round;
  p: Prompt | null;
  when: number;
  echo: boolean;
  rig: number;
  last: boolean;
};
function delivery(r: Round, echo: boolean) {
  const order = echo ? shuffle(r.options) : r.options;
  // These options always sit left to right, including the vertical classics.
  return { ...r, options: sided(order, (w) => w.es) };
}
function Radio({ deal, choose }: { deal: Deal; choose: (i: number) => void }) {
  const { round: r, p } = deal;
  const pix = r.mode === "w2p" && !r.ink;
  const [size, resize] = useState(0);
  useEffect(() => {
    const f = () => resize((v) => v + 1);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const px = Math.round(Math.min(112, (innerWidth - 24) / r.options.length - 13, innerHeight * 0.23));
  const order = r.options.map((word, i) => ({ word, i }));
  return (
    <section className="wRadio" data-turn={size} data-rig={pix ? deal.rig : 0}>
      <button
        className="wBeacon"
        disabled={r.mode === "e2w"}
        aria-label="Escuchar otra vez"
        onClick={() => {
          if (r.mode !== "e2w") speakSpanish(r.target.es);
        }}
      >
        {p?.emoji ? <Pic e={p.emoji} px={42} /> : r.mode === "e2w" ? "◆" : "🔊"} {p?.sub || p?.es || p?.en}
      </button>
      <div className={"wChoices " + (pix ? "" : "wText")} data-echo={deal.echo}>
        {order.map(({ word: w, i }, pos) => (
          <button
            key={i}
            data-pick={i}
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
              <span>{r.mode === "w2p" || r.mode === "w2e" ? w.en : w.es}</span>
            )}
            {!r.options.some(isNumber) && <small>{pos + 1}</small>}
          </button>
        ))}
      </div>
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
const directions = ["↔", "↔", "↔", "✥", "⟳", "✥", "↔", "✥", "☝", "➶", "↔", "✥", "✥", "↕", "✥", "↔", "⇆", "☝"];
type At = "select" | "intro" | "lesson" | "busy" | "play" | "finish" | "error";
export default function Worlds({ launch, onBack }: { launch?: Launch; onBack?: () => void }) {
  const requested = launch?.id ?? (query.get("mundos") as Id);
  const back = onBack ?? (() => location.assign(location.pathname));
  const initial = ids.includes(requested) ? requested : "aviones";
  const [id, pick] = useState<Id>(initial),
    [n, level] = useState(() => {
      const v = launch?.level ?? Number(query.get("level"));
      return Number.isInteger(v) && v > 0 && v < 16 ? v : next(initial);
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
    if (yes) stopSpeaking();
    else if (waiting.current && waiting.current.round.mode !== "e2w")
      speakSpanish(waiting.current.round.target.es);
  };
  useEffect(() => {
    setGames(GAMES.map((g) => g.id));
    primeVoice();
    return () => {
      stopSpeaking();
      releasePictures();
    };
  }, []);
  const active = at !== "select" && at !== "error";
  useLayoutEffect(() => {
    if (!active || !plane.current) return;
    let w: View;
    const c = plane.current;
    try {
      w = new View(c, new Run(id, n, easy));
      scene.current = w;
      w.showcase(0);
    } catch (err) {
      console.error(err);
      set("error");
      return;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      set("error");
    };
    c.addEventListener("webglcontextlost", lost);
    return () => {
      c.removeEventListener("webglcontextlost", lost);
      w.dispose();
      scene.current = null;
    };
  }, [id, n, active, easy]);
  useEffect(() => {
    if (at !== "intro" || !scene.current) return;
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
    if (menu && launch) return back();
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
    if (busy.current || !scene.current) return;
    busy.current = true;
    set("busy");
    feedback.current = 0;
    repeat.current = [];
    notifyUserGesture();
    stopSpeaking();
    warmSounds();
    try {
      const i = stationIndex(id, launch);
      setNoNew(i >= 0 && reviewOnly(STATIONS[i]));
      const l = await checkedLesson(lessonFor(id, { level: n, replay: retry ? lesson?.pack : undefined })!);
      scene.current.run = new Run(id, n, easy, (Math.random() * 4294967296) >>> 0);
      scene.current.render();
      teach(l);
      set(l.pack?.review.length ? "lesson" : "play");
    } catch (err) {
      console.error(err);
      set("error");
    } finally {
      busy.current = false;
    }
  }
  const selectPower = (shield: boolean) => {
    const s = scene.current?.run;
    if (!s || !power.current) return;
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
      sfx(ok ? "good" : "bad");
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
  useEffect(() => {
    if (at !== "play" || !scene.current || !lesson?.pack) return;
    const w = scene.current,
      s = w.run,
      pack = lesson.pack;
    w.quality.interrupt();
    const e = new Engine(pad.current!);
    pilot.current = e;
    e.setScale(0.08);
    const record = (log.current = new FlightLog());
    let prompt: Prompt | null = null,
      delay = 7,
      attempts = 0,
      echo = 0,
      done = false,
      last = "",
      was = -1;
    const known: { r: Round; p: Prompt | null }[] = [];
    const recent: string[] = [];
    beginGame(id, false);
    s.event = (name) => sfx(name, { vol: 0.4 });
    const update = (dt: number) => {
      if (hold.current || done || session.over || power.current || waiting.current) return;
      if (feedback.current > 0) {
        feedback.current = Math.max(0, feedback.current - dt);
        if (!feedback.current) correct(null);
        return;
      }
      // An early guardian defeat must not cut an open recall pair in half.
      if (s.ended && !(s.won && attempts === 1 && session.progress >= session.goal)) {
        session.finish(s.won && session.progress >= session.goal);
        return;
      }
      if ((delay -= dt) <= 0 && !session.cruising) {
        const recap = session.progress >= session.goal;
        if (!recap || known.length) {
          // After the graded pack, recall only material actually dealt.
          // Never add mastery, lives, stars or words to the engine on review.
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
          delay = attempts ? 1.3 : 18;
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
        delay = 1;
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
      if (prev !== s.stage && (s.stage === 2 || s.stage === 4)) {
        power.current = true;
        reset();
        upgrade(true);
      }
    };
    const draw = () => {
      if (hold.current) return;
      const moving = !waiting.current && !power.current && !feedback.current && !session.correcting;
      const ms = w.quality.frame(performance.now(), moving);
      if (measure)
        record.record(
          ms,
          power.current ? "upgrade" : waiting.current ? "supply" : s.boss ? "boss" : s.stage ? "chase" : "sortie",
          s.stage,
          w.renderScale,
        );
      if (moving || was !== w.w || w.w !== innerWidth || w.h !== innerHeight) {
        w.render();
        was = w.w;
      }
      const duel = s.duel.active ? s.duel : null;
      const course = duel ? duel.target : s.course;
      const hand = guide.current;
      if (hand) {
        const cue = !!course || (s.timeSincePoint > 4.5 && easy);
        if (cue) {
          const hint = s.hint();
          hand.style.left = hint.action ? "auto" : w.screenX(hint.x, hint.z) * 100 + "%";
          hand.style.right = hint.action ? "6%" : "auto";
          hand.style.top = hint.action ? "auto" : (w.near + w.step * hint.z) * 100 + "%";
          hand.style.bottom = hint.action ? "5%" : "auto";
        }
        hand.hidden = !cue;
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
          done = true;
          settle(id, n, r, launch);
          end(r);
          set("finish");
        },
      },
      null,
      n,
      pack.targets,
      pack,
    );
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
    const away = () => {
      if (document.hidden) {
        freeze(true);
        session.flushWin();
        flushMastery();
      }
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
        course: s.duel.active ? { ...s.duel.target, action: s.duel.hint().action } : s.course,
        marks: s.marks,
        raid: s.raid.active ? s.raid.kind : null,
        goal: session.goal,
        progress: session.progress,
        wrong: session.wrong,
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
    document.addEventListener("visibilitychange", away);
    e.start();
    return () => {
      delete view.worldCheck;
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("blur", blur);
      reset();
      e.stop();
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
    if (at !== "play" || paused || deal || mistake || power.current || contact.current !== -1) return;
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
  ] = hud.split("/").map(Number);
  const [, , , tool] = maps[id];
  const run = scene.current?.run;
  return (
    <main
      className="w3"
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
      {at === "intro" && (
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
              {Array.from({ length: 15 }, (_, i) => (
                <button
                  key={i}
                  data-level={i + 1}
                  aria-pressed={n === i + 1}
                  onClick={() => {
                    level(i + 1);
                    sfx("tap");
                  }}
                >
                  {two(i + 1)}
                  {stars(id, i + 1) > 0 && <sup>★</sup>}
                </button>
              ))}
            </div>
            <div className="wRow">
              <button className="wDisc" onClick={() => ease(!easy)} aria-label="Velocidad">
                {easy ? "🐢" : "⚡"}
              </button>
              <button id="wStart" className="wLaunch" onClick={() => start()}>
                ▶
              </button>
              <button className="wDisc" onClick={() => speakSpanish(def.name.es)} aria-label="Escuchar">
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
            <button className="wLaunch" onClick={() => home()}>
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
            <div className="wMission">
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
                  ♥ {lives || 0}　◆ {progress || 0}/{goal || 8}
                </span>
              </div>
              <progress max={5} value={(stage || 0) + Math.min(1, (age || 0) / (run?.span || 49))} />
            </div>
            <div className="wGear">
              {shield ? "🛡" + shield : "✚" + (health ?? 5)}
              {!shield && !!run?.damage && <progress value={run.resistance - run.damage} max={run.resistance} />}
              <small>{heat > 0 ? "🔥" + heat : boost > 0 ? "⚡" + boost : " " + two(n)}</small>
            </div>
          </div>
          {!deal && !mistake && !pickPower && !paused && (
            <>
              <span ref={guide} hidden className="wGuide" aria-hidden>
                ☝️
              </span>
              <div className="wGrip">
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
              <button
                className="wAction"
                id="wAction"
                data-ready={actionHint === 1}
                aria-label="Acción"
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
              {age < 3 && !run?.duel.active && (
                <div className="wCue">
                  {stage === 4 ? "♛" : two(stage + 1)}　·　{conditions[rule]}　{tool}
                </div>
              )}
            </>
          )}
          {measure && <output id="fps">– FPS</output>}
          {deal && <Radio deal={deal} choose={choose} />}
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
                <button className="wLaunch" data-power="1" onClick={() => selectPower(true)}>
                  🛡
                </button>
                <button className="wLaunch" data-power="2" onClick={() => selectPower(false)}>
                  ⚡
                </button>
              </div>
            </div>
          )}
          {paused && (
            <div className="wCurtain">
              {measure && <Meter log={log.current} />}
              <div className="wRow">
                <button className="wDisc" onClick={() => (confirm ? home() : leave(true))}>
                  {confirm ? "✓" : "×"}
                </button>
                <button
                  className="wLaunch"
                  onClick={() => {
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
            　◆ {result.correct} / {result.goal}
          </div>
          {measure && <Meter log={log.current} />}
          <div className="wRow">
            <button className="wDisc" onClick={() => home(true)}>
              {launch ? "↩" : "▦"}
            </button>
            <button
              className="wLaunch"
              onClick={() => {
                if (result.win && n < 15) {
                  level(launch ? next(id) : n + 1);
                  home();
                } else start(!result.win);
              }}
            >
              {result.win && n < 15 ? "▶" : "↻"}
            </button>
            <button className="wDisc" onClick={() => home()}>
              ×
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
