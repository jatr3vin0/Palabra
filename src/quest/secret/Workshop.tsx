import type { Game } from "./game";
import { angleOf, loadOn, signalFor } from "./mechanisms";
import type { Mark } from "./vault";

const objects: Record<string, string> = {
  V: "Vasija",
  H: "Caja",
  R: "Barril",
  J: "Carreta",
  L: "Lámpara",
  W: "Muro",
};
function Cog({ turn, lit }: { turn: number; lit: boolean }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="48" fill="#0c111d" stroke="#886345" strokeWidth="2" />
      <g style={{ transform: "rotate(" + turn * 90 + "deg)", transition: "transform .23s ease-out" }}>
        <circle r="38" stroke="#d6a254" strokeWidth="13" strokeDasharray="11 8.9" fill="#45303b" />
        <circle r="35" fill="#182637" stroke="#f9ce7c" strokeWidth="4" />
        {[45, 135, 225, 315].map((a) => (
          <path
            key={a}
            transform={"rotate(" + a + ")"}
            d="M-6 32L-3 13L3 13L6 32Z"
            fill="#996444"
            stroke="#edbb6d"
          />
        ))}
        <path
          d="M-44 0H44M-9 -22L0 -34L9 -22Z"
          stroke={lit ? "#7ffaff" : "#e88140"}
          strokeWidth="5"
          fill="#fff0c6"
        />
        <circle r="13" fill="#362432" stroke="#facb72" strokeWidth="3" />
        <path d="M0 -10L8 0L0 10L-8 0Z" fill={lit ? "#8bffff" : "#ff893f"} />
      </g>
    </svg>
  );
}
function Bell() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g stroke="#ffe59b" strokeWidth="2">
        <circle cx="40" cy="13" r="6" fill="none" />
        <circle cx="40" cy="62" r="8" fill="#b77638" />
        <path d="M10 59C29 44 12 16 40 16S51 44 70 59V63H10Z" fill="currentColor" />
        <path d="M21 46H59M15 56H65M27 24H53" />
        <path d="M40 29L46 36L40 43L34 36Z" fill="#402c24" />
      </g>
    </svg>
  );
}
export function Workshop({ g }: { g: Game }) {
  const v = g.castle!,
    b = v.bench!,
    values = b.values,
    code = v.code;
  const left = loadOn(b, code, false),
    right = loadOn(b, code, true);
  const tilt = Math.max(-12, Math.min(12, 2 * (right - left)));
  return (
    <section className="sw-bench" data-kind={b.kind} aria-label={b.title}>
      <article>
        <small>◆　{b.title}　◆</small>
        <button className="sw-rehear" onClick={() => g.repeat()}>
          {signalFor(b)} <span>◖))</span>
        </button>
        {b.kind === "scale" && (
          <svg className="sw-pans" viewBox="0 0 260 108">
            <path d="M103 81L130 14L157 81Z" stroke="#fac275" strokeWidth="3" fill="#302537" />
            <g transform={"translate(0 5) rotate(" + tilt + " 130 22)"}>
              <path d="M38 22H222" stroke="#fed58c" strokeWidth="5" />
              <circle cx="130" cy="22" r="8" fill="#19586b" stroke="#edc178" strokeWidth="4" />
              {[38, 222].map((x, i) => (
                <g key={x} transform={"translate(" + x + " 22) rotate(" + -tilt + ")"}>
                  <path d="M-33 34L0 0L33 34Q0 79 -33 34Z" stroke="#efc476" strokeWidth="2" fill="#392337" />
                  <text y="44" textAnchor="middle" fontSize="23" fontWeight="bold" fill="#ffefb6">
                    {i ? right : left}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        )}
        {b.kind === "echo" && (
          <div className="sw-answer-echo">
            {values.map((_, i) => (
              <i key={i} data-done={i < code || undefined} />
            ))}
          </div>
        )}
        <div className="sw-fittings">
          {Array.from({ length: b.kind === "echo" ? 3 : values.length }, (_, i) => (
            <button
              key={i}
              className="sw-fitting"
              data-tip={v.advice === i || undefined}
              data-rung={v.litNote === i || undefined}
              disabled={v.echo >= 0}
              onClick={() => v.turnPart(g, i)}
              aria-label={
                b.kind === "scale"
                  ? "Mover pesa " + values[i]
                  : b.kind === "wheel"
                    ? "Girar rueda " + (i + 1)
                    : "Campana " + (i + 1)
              }
            >
              {b.kind === "wheel" ? (
                <Cog turn={angleOf(b, code, i)} lit={angleOf(b, code, i) === 0} />
              ) : b.kind === "scale" ? (
                <>
                  <strong>{values[i]}</strong>
                  <span>{code & (1 << i) ? "→" : "←"}</span>
                </>
              ) : (
                <>
                  <Bell />
                  <strong>{i + 1}</strong>
                </>
              )}
            </button>
          ))}
        </div>
        <p>
          {b.kind === "wheel"
            ? "Las puntas van arriba. Une la línea azul."
            : b.kind === "scale"
              ? "Cada pesa cambia de lado al tocarla."
              : v.echo >= 0
                ? "Escucha a los cautivos…"
                : "Contesta con los mismos golpes."}
        </p>
        <footer>
          {b.kind === "echo" && <button onClick={() => v.replayKnocks(g)}>↻ Oír de nuevo</button>}
          <button className="sw-bench-help" onClick={() => v.guide(g)}>
            Pista
          </button>
        </footer>
      </article>
    </section>
  );
}
export function Finds({ g }: { g: Game }) {
  const v = g.castle!;
  if (v.showPart > 0) {
    return (
      <div className="sw-promise sw-found" role="status">
        <strong>✦ {v.foundPart < 0 ? "Metal recuperado" : v.bench?.pieces[v.foundPart]}</strong>
        <span>
          {v.foundPart < 0
            ? v.salvage >= 3
              ? "Cadena lista para el combate"
              : v.salvage + "/3 · Cadena para el combate"
            : v.parts.filter((m) => m.done).length + " / " + v.parts.length + " · " + v.bench?.title}
        </span>
      </div>
    );
  }
  const b = v.bench;
  if (!b || !v.sealed || v.ambush || v.charged) return null;
  const take = (m: Mark) => {
    if (g.suspended || m.done) return;
    if (v.close === m) g.strike();
    else if (v.travel(m)) {
      v.hintTime = 10;
      g.changed++;
    }
  };
  const near = v.close && v.isPart(v.close) ? v.close : undefined;
  return (
    <div className="sw-promise sw-parts sw-chapter">
      <strong>
        {v.count === 0 && !v.parts.some((m) => m.done) ? "El calabozo · La rueda está rota" : b.title}
      </strong>
      <div>
        {v.parts.map((m, i) => (
          <button key={i} disabled={m.done} onClick={() => take(m)} data-near={m === near || undefined}>
            {m.done ? "✓ " : m === near ? "⚔ " : "◇ "}
            {objects[m.kind]}
          </button>
        ))}
      </div>
    </div>
  );
}
