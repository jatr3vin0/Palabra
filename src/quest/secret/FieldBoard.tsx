import type { Game } from "./game";
import { tile } from "./vault";
import type { FieldRoute } from "./field";
import { mirrors, courses, dial, traceLight } from "./fieldPuzzles";
import "./FieldBoard.css";

const symbols = {
  jar: "M7 3H17M8 4Q10 7 6 10Q2 14 8 21H16Q22 14 18 10Q14 7 16 4M6 12H18M10 16L12 14L14 16L12 18Z",
  box: "M3 3H21V21H3ZM6 6L18 18M18 6L6 18",
  glass: "M3 9L8 3H16L21 9L12 21ZM3 9H21M8 3L12 9L16 3M12 9V21",
  ice: "M12 2C13 9 5 7 6 14Q3 13 4 10Q0 21 12 22Q24 21 18 9L17 12Q17 6 12 2ZM12 13Q5 22 12 22Q18 22 12 13Z",
  water: "M12 2Q-3 21 12 22Q27 21 12 2ZM8 14Q7 17 11 18",
  stone: "M3 8L12 3L21 8V17L12 22L3 17ZM3 8L12 13L21 8M12 13V22",
  wheel: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 3V21M3 12H21M6 6L18 18M6 18L18 6",
};
export function Part({ r }: { r: FieldRoute }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="sw-part">
      <path
        d={symbols[r.packed ? r.kind : r.box ? "box" : "jar"]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Pin({ r, night = false }: { r?: FieldRoute; night?: boolean }) {
  if (!r) return null;
  const { x, z } = r.target;
  return (
    <g transform={"translate(" + (x / tile + (night ? 0 : 0.5)) + " " + (z / tile + (night ? 0 : 0.5)) + ")"}>
      <path
        d="M0 -1.15L.96 0L0 1.15L-.96 0Z"
        fill={r.packed ? "#62fff7" : "#ffcc4d"}
        stroke="#2e1421"
        strokeWidth=".14"
      />
      <path d="M0 -.44L.36 0L0 .44L-.36 0Z" fill="#1d2437" />
    </g>
  );
}
export function FieldBoard({ g, r }: { g: Game; r: FieldRoute }) {
  const { kind, pattern: p, code } = r;
  const m = mirrors[p],
    c = courses[p],
    beam = traceLight(p, code);
  const press = (i: number) => ({ "data-tip": r.hint === i || undefined, onClick: () => r.turn(g, i) });
  const title =
    kind === "glass"
      ? "Guía la luz hasta la lámpara"
      : kind === "wheel"
        ? "Apunta las tres flechas hacia arriba"
        : "Desliza la piedra hasta la estrella";
  return (
    <section className="sw-board" role="dialog" aria-label={title}>
      <div className="sw-fieldcase" data-kind={kind}>
        <div className="sw-fieldinfo">
          <Part r={r} />
          <strong>{title}</strong>
          <span>
            {kind === "glass"
              ? "Toca los espejos para girarlos."
              : kind === "wheel"
                ? "Cada rueda mueve a su vecina."
                : "La piedra se detiene al chocar."}
          </span>
          <button className="sw-fieldhelp" onClick={() => r.help(g)}>
            ✧ Pista
          </button>
        </div>
        {kind === "glass" ? (
          <div className="sw-reflect">
            <svg viewBox="0 0 4 3">
              <path d="M1 0V3M2 0V3M3 0V3M0 1H4M0 2H4" stroke="#55758c" strokeWidth=".014" />
              <path d={"M-.46 " + (m.inlet + 0.5) + "l-.25 -.18v.36Z"} fill="#fff28b" />
              <polyline
                points={beam.path.map((x) => x.join(",")).join(" ")}
                fill="none"
                stroke="#faa21d"
                strokeWidth=".125"
                strokeLinejoin="round"
              />
              <polyline
                points={beam.path.map((x) => x.join(",")).join(" ")}
                fill="none"
                stroke="#fff9c5"
                strokeWidth=".053"
                strokeLinejoin="round"
              />
              <g
                transform={"translate(4.42 " + (m.exit + 0.5) + ")"}
                stroke="#ffce67"
                strokeWidth=".047"
                fill="#13253a"
              >
                <path d="M-.2 -.2H.2L.15 .18H-.15ZM-.23 -.22L0 -.37L.23 -.22M-.21 .22H.21" />
                <path d="M0 -.11L.08 .02L0 .12L-.08 .02Z" fill="#fff7ad" />
              </g>
            </svg>
            {m.cells.map((n, i) => (
              <button
                key={i}
                aria-label={"Espejo " + (i + 1)}
                {...press(i)}
                style={{ left: (n % 4) * 25 + "%", top: (Math.floor(n / 4) * 100) / 3 + "%" }}
              >
                <i
                  data-lit={beam.lit.has(i) || undefined}
                  style={{ transform: "rotate(" + (code & (1 << i) ? 45 : -45) + "deg)" }}
                />
              </button>
            ))}
          </div>
        ) : kind === "stone" ? (
          <div className="sw-frost">
            <div className="sw-iceboard">
              {Array.from({ length: 16 }, (_, i) => (
                <i key={i} data-post={c.walls.includes(i) || undefined}>
                  {c.end === i ? "★" : ""}
                </i>
              ))}
              <b
                style={{
                  transform: "translate(" + (code % 4) * 100 + "%," + Math.floor(code / 4) * 100 + "%)",
                }}
              >
                <Part r={r} />
              </b>
            </div>
            <div className="sw-icepad">
              {["↑", "→", "↓", "←"].map((a, i) => (
                <button key={i} {...press(i)} aria-label={["Arriba", "Derecha", "Abajo", "Izquierda"][i]}>
                  {a}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="sw-linked">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                aria-label={"Válvula " + (i + 1)}
                {...press(i)}
                data-aligned={!dial(code, i) || undefined}
              >
                <i style={{ transform: "rotate(" + 90 * dial(code, i) + "deg)" }}>↑</i>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
