import { glassRatio } from "../speed";
import { useCallback, useEffect, useRef, useState } from "react";
import { notifyUserGesture, primeVoice, speakSpanish, stopSpeaking } from "~/lib/voice";
import { SKINS } from "../draw";
import { warmHero } from "../hero";
import { isPic, picHere, warmPics, releasePictures } from "../pictos";
import { warmSounds } from "../sound";
import { sfx } from "../engine";
import { ALL_WORDS } from "../words";
import { drawPilot, Radio } from "./Worlds";
import { readout } from "./readout";
import { Track } from "./Yoke";
import { View } from "./view";
import type { Deal } from "./checkpoint";
import { AutoPilot, Sample, tours, legMs, prompts, radioMs, type Row } from "./tour";
import "./phone-test.css";

const requested = Number(new URLSearchParams(location.search).get("serie"));
const series = Number.isInteger(requested) && requested > 0 && requested < tours.length ? requested : 0;
const tour = tours[series];
const checkTurns = tour[0][0] === "aviones";
const book = "palabra.phone-test.1" + (series ? "." + series : "");
const look = {
  who: "girl" as const,
  skin: SKINS[1],
  stage: 1 as const,
  gear: { helmet: 2, breastplate: 3, boots: 2 },
};
const deck = ALL_WORDS.filter((w) => isPic(w.emoji)).slice(0, 16);
const quiet = () => {};
const time = (ms: number) =>
  Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0");

function read(): Row[] {
  try {
    const rows = JSON.parse(sessionStorage.getItem(book) || "[]");
    if (
      Array.isArray(rows) &&
      rows.length <= tour.length &&
      rows.every((r) => typeof r?.fps === "string" && typeof r?.issue === "string")
    )
      return rows;
  } catch {
    /* Private browsing can disable storage. */
  }
  return [];
}
function remember(rows: Row[]) {
  try {
    sessionStorage.setItem(book, JSON.stringify(rows));
  } catch {
    /* The live report still works. */
  }
}

function Scene({ index, finish }: { index: number; finish: (r: Row) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    timer = useRef<HTMLElement>(null);
  const gauge = useRef<HTMLSpanElement>(null);
  const pad = useRef<HTMLDivElement>(null),
    action = useRef<HTMLDivElement>(null);
  const [radio, setRadio] = useState<{ view: View; deal: Deal }>();
  const [id, level, label] = tour[index];
  const compass = ["laberinto", "comando", "defensor", "meteoros", "neon"].includes(id);
  const slider = compass || ["aviones", "carrera", "carriles", "aventura", "escuadron", "zona"].includes(id);
  useEffect(() => {
    const el = canvas.current!,
      log = new Sample();
    let frame = 0,
      view: View | undefined,
      pilot: AutoPilot | undefined,
      done = false;
    let last = -1,
      remainder = 0,
      lastSecond = -1,
      lastPaint = -100,
      next = 0;
    let playing: Deal | undefined,
      since = 0,
      suspended = document.hidden;
    const complete = (issue = "") => {
      if (done) return;
      done = true;
      cancelAnimationFrame(frame);
      finish(log.summary(pilot?.turns ?? 0, issue));
    };
    const lost = (event: Event) => {
      event.preventDefault();
      complete("GPU");
    };
    const hide = () => {
      if (suspended || done) return;
      suspended = true;
      log.pauses++;
      cancelAnimationFrame(frame);
      stopSpeaking();
      view?.quality.interrupt();
    };
    const resume = () => {
      if (!suspended || document.hidden || done) return;
      suspended = false;
      last = -1;
      frame = requestAnimationFrame(tick);
    };
    const visibility = () => (document.hidden ? hide() : resume());
    const tick = () => {
      if (done || suspended || !view || !pilot) return;
      try {
        const now = performance.now(),
          ms = last < 0 ? 0 : now - last;
        last = now;
        const age = log.elapsed + ms;
        if (playing && age - since >= radioMs) {
          if (playing.round.options.some((w) => !picHere(w.emoji))) log.missing++;
          pilot.run.power(playing.last);
          pilot.run.impact(pilot.run.x, pilot.run.z, 12);
          playing = undefined;
          setRadio(undefined);
        }
        const ask = !playing && next < prompts.length && age >= prompts[next];
        const moving = !playing && !ask;
        log.frame(ms, moving, view.renderScale);
        view.quality.frame(now, moving);
        if (age >= legMs) {
          complete(log.questions !== prompts.length || !log.play.frames ? "GAP" : "");
          return;
        }
        if (ask) {
          const n = next++,
            size = n % 2 ? 4 : 3;
          const options = Array.from({ length: size }, (_, i) => deck[(index * 5 + n * 3 + i) % deck.length]);
          const target = options[(index + n) % size];
          since = age;
          log.questions++;
          log.opening = 500;
          playing = {
            round: { mode: "w2p", target, options },
            when: now,
            p: null,
            echo: n >= 3,
            rig: (index + n) % 4,
            last: n === 2 || n === 4 || n === 6,
          };
          setRadio({ view, deal: playing });
          speakSpanish(target.es);
        }
        if (moving) {
          // The simulator stays at a fixed step. FPS uses the full unclamped
          // wall interval, even on a frame where Safari paused for 500 ms.
          remainder += Math.min(150, ms);
          while (remainder >= 1000 / 60) {
            pilot.step();
            remainder -= 1000 / 60;
          }
          if (pilot.run.ended) {
            const event = pilot.run.event;
            pilot = new AutoPilot(index, tour);
            view.run = pilot.run;
            pilot.run.event = event;
            log.restarts++;
          }
          view.render();
          if (age - lastPaint >= 80) {
            lastPaint = age;
            readout(gauge.current, pilot.run);
            if (pad.current) {
              const x = pilot.axis;
              pad.current.style.setProperty("--travel", (x * 68).toFixed(1) + "%");
              if (compass) pad.current.style.setProperty("--rise", (pilot.depth * 68).toFixed(1) + "%");
              pad.current.dataset.turn = Math.abs(x) < 0.04 ? "" : x < 0 ? "left" : "right";
            }
            if (action.current) action.current.dataset.ready = String(pilot.action);
          }
        }
        const sec = Math.ceil((legMs - age) / 1000);
        if (sec !== lastSecond && timer.current) {
          lastSecond = sec;
          timer.current.textContent = time(legMs * (tour.length - index - 1) + sec * 1000);
        }
        frame = requestAnimationFrame(tick);
      } catch (err) {
        console.error(err);
        complete("ERR");
      }
    };
    el.addEventListener("webglcontextlost", lost);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", visibility);
    try {
      pilot = new AutoPilot(index, tour);
      pilot.run.event = (name) => sfx(name, { vol: 0.35 });
      view = new View(el, pilot.run);
      view.dress = (c, t, m, f, p) => drawPilot(c, t, m, f, look, p);
      view.render();
      if (!suspended) frame = requestAnimationFrame(tick);
    } catch (err) {
      console.error(err);
      complete("INIT");
    }
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      el.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", visibility);
      stopSpeaking();
      if (view) {
        view.dispose();
        if (!view.renderer.getContext().isContextLost()) view.renderer.forceContextLoss();
      }
    };
  }, [index, finish]);
  return (
    <>
      <canvas ref={canvas} className="wView" />
      <div className="testBar">
        <span>
          {index + 1} / {tour.length}
        </span>
        <b>
          {label} · {level}
        </b>
        <strong ref={timer}>{time((tour.length - index) * legMs)}</strong>
      </div>
      {!radio && (
        <>
          <span ref={gauge} className="wReadout" />
          {slider ? (
            <div ref={pad} id="yoke" data-compass={compass || undefined}>
              <Track compass={compass} />
            </div>
          ) : (
            ["flipper", "tunel", "calle", "capsulas"].includes(id) && (
              <div className="wGrip">
                {id === "capsulas" ? "↕" : id === "tunel" ? "⟳" : id === "calle" ? "✥" : "⇆"}
              </div>
            )
          )}
          <div className="wAction" ref={action}>
            ↑
          </div>
        </>
      )}
      {radio && <Radio key={radio.deal.when} {...radio} paused={false} choose={quiet} />}
    </>
  );
}

function Results({ rows, again }: { rows: Row[]; again: () => void }) {
  const total = (k: "missing" | "pauses" | "restarts" | "prompts" | "radioSlow") =>
    rows.reduce((n, r) => n + r[k], 0);
  const os = navigator.userAgent.match(/OS ([0-9_]+)/)?.[1]?.replace(/_/g, ".");
  const alerts = rows.filter(
    (r, i) => r.issue || r.missing || (checkTurns && i === 0 && r.turns !== 3),
  ).length;
  return (
    <div className="testCard testResults" data-report>
      <h1>{alerts ? "Test ended · " + alerts + " flagged" : "Test complete"}</h1>
      <p>Take a screenshot of this page.</p>
      <table>
        <thead>
          <tr>
            <th>Game</th>
            <th>FPS</th>
            <th>P95</th>
            <th>Max</th>
            <th>&gt;50</th>
            <th>3D%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th>
                {tour[i][2]} {tour[i][1]}
              </th>
              <td className={+r.fps < 27 || r.issue ? "warn" : ""}>{r.issue || r.fps}</td>
              <td>{r.p95}</td>
              <td>{r.worst}</td>
              <td>{r.stalls}</td>
              <td>{r.scale}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="testStats">
        <strong>
          {total("prompts")} questions · {Math.max(...rows.map((r) => r.radioPeak))} ms peak ·{" "}
          {total("radioSlow")} &gt;50
        </strong>
        <span>
          {checkTurns ? "Auto turns " + rows[0].turns + "/3" : "Set " + series + "/3"} · Pauses{" "}
          {total("pauses")} · Restarts {total("restarts")}
        </span>
        <span>
          Missing art {total("missing")} · {os ? "iOS " + os : "Web"} · {innerWidth}×{innerHeight} @
          {glassRatio()}
        </span>
      </div>
      <small>P95 and Max in ms · 3D% is the lowest scale</small>
      <button onClick={again}>Run again</button>
    </div>
  );
}

export default function PhoneTest() {
  const [rows, update] = useState(read),
    [running, start] = useState(false);
  const done = rows.length === tour.length;
  const active = running && !done;
  useEffect(() => {
    if (!active) return;
    let disposed = false,
      lock: WakeLockSentinel | undefined;
    const keep = async () => {
      if (!navigator.wakeLock || document.hidden || disposed || (lock && !lock.released)) return;
      try {
        const requested = await navigator.wakeLock.request("screen");
        if (disposed) void requested.release();
        else lock = requested;
      } catch {
        /* iOS 15 needs the phone to stay awake manually. */
      }
    };
    void keep();
    document.addEventListener("visibilitychange", keep);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", keep);
      void lock?.release();
      releasePictures();
    };
  }, [active]);
  function begin() {
    if (done) {
      remember([]);
      update([]);
    }
    primeVoice();
    notifyUserGesture();
    warmSounds();
    warmHero(look, ["front", "side"]);
    warmPics(deck.map((w) => w.emoji));
    start(true);
  }
  const finish = useCallback(
    (row: Row) => {
      const ready = [...rows, row];
      remember(ready);
      update(ready);
    },
    [rows],
  );
  return (
    <main className="w3 wTest">
      {done ? (
        <Results rows={rows} again={begin} />
      ) : active ? (
        <Scene key={rows.length} index={rows.length} finish={finish} />
      ) : (
        <div className="testCard">
          <small>PALABRA &nbsp; / &nbsp; 3D</small>
          <h1>Phone test{series ? " · " + series + "/3" : ""}</h1>
          <p>
            {series
              ? tour.map(([, n, title]) => title + " " + n).join(" · ")
              : "Six one-minute scenes with Spanish, from takeoff to the last boss."}
          </p>
          <div className="testStats">
            <strong>The game plays itself.</strong>
            <span>Keep this page open and the screen awake. If it dims, tap the timer.</span>
            <span>No progress or scores are saved to a player.</span>
          </div>
          <button onClick={begin} data-begin>
            {rows.length ? "Resume · " + (tour.length - rows.length) + " min" : "Start 6-minute test"}
          </button>
        </div>
      )}
    </main>
  );
}
