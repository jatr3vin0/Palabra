import type { Game } from "./game";
import type { Dream } from "./dream";
import { gardenNames, voices11 as V } from "./gardenPlan";
import "./garden.css";

export function Watch({ v }: { v: Dream }) {
  return (
    <div
      className="sw-watch"
      role="timer"
      aria-label={"Sueño · " + v.seconds + " s"}
      data-low={v.seconds <= 7 || undefined}
      data-fog={v.foggy || undefined}
      data-awake={v.chant > 0 || undefined}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" strokeWidth="2" stroke="#4c557f" fill="none" />
        <circle
          cx="18"
          cy="18"
          r="15"
          strokeWidth="3"
          stroke="currentColor"
          fill="none"
          transform="rotate(-90 18 18)"
          strokeDasharray={(94.25 * v.remaining) / 26 + " 100"}
        />
        <path d={`M7 18 Q18 ${2 + v.night * 19} 29 18 Q18 32 7 18Z`} fill="currentColor" />
        <circle cx="18" cy="18" r={4 - v.night * 3.5} fill="#211936" />
      </svg>
      <strong>{v.seconds}s</strong>
      <i />
      {v.count}/{v.need}
    </div>
  );
}
const shapes = [
  "M4 41 1 12 14 24 24 5 34 24 47 12 43 41ZM6 36H42",
  "M5 36Q12 30 11 21Q11 6 24 6Q37 6 37 21Q36 30 43 36ZM20 40Q24 47 28 40M24 2V6",
  "M4 9 24 3 44 9Q44 36 24 45Q4 36 4 9ZM24 4V44M7 18H41",
];
const names = [V.crown, V.bell, V.shield];
export function Mirrors({ g }: { g: Game }) {
  return (
    <div className="sw-vision">
      <button onClick={() => g.repeat()} className="sw-dream-voice">
        ▶　{g.text}
      </button>
      <div>
        {g.mirrors.map((k, i) => (
          <button aria-label={names[k]} key={i} disabled={k < 0} onClick={() => g.dispel(i)}>
            {k >= 0 && (
              <svg viewBox="0 0 48 48">
                <path
                  d={shapes[k]}
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  stroke="#fff7b3"
                  fill="#df943b"
                />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
export function GardenGuide({ g, v }: { g: Game; v: Dream }) {
  if (v.foe || g.field?.open || v.trade || v.asleep > 0) return null;
  if (v.puzzle)
    return (
      <div className="sw-echo" data-echo={v.lights} data-listen={v.listening || undefined}>
        <div>
          {v.sequence.map((_, i) => (
            <i key={i} data-hit={i < v.lights || undefined} />
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            aria-label={"Campana " + (i + 1)}
            disabled={v.listening}
            data-tone={i}
            data-ring={v.cueBell === i || undefined}
            data-hint={(!v.listening && (v.assisted || v.miss) && i === v.pick) || undefined}
            onClick={() => v.learn(g, i)}
          >
            <svg viewBox="0 0 48 48">
              <path
                d={shapes[1]}
                stroke="currentColor"
                strokeLinejoin="round"
                fill="currentColor"
                strokeWidth="2"
              />
            </svg>
          </button>
        ))}
      </div>
    );
  if (v.atFire || v.target.length || v.exitTime) return null;
  const opening = v.clock < 6 && v.sector === 0;
  const message = opening
    ? "Avanza, pelea o resuelve un reto para no dormirte."
    : v.speaking
      ? "La voz de Esperanza aleja el sueño."
      : v.foggy
        ? "La niebla te da sueño."
        : v.seconds < 7
          ? "¡Avanza!"
          : v.chant > 0
            ? "¡Despierto!"
            : "";
  if (!message) return null;
  return (
    <div className="sw-isle">
      <b>{opening ? "El Terreno Encantado" : gardenNames[v.sector]}</b>
      {message}
    </div>
  );
}
