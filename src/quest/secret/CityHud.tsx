import { story } from "./stories";
import { tile } from "./vault";
import { sites, type City } from "./city";
import { Frontier } from "./front";
import { PortalPanel } from "./PortalPanel";
import { titles } from "./chapters";
import {
  beginRound,
  enterNext,
  saveTrip,
  canVisit,
  type Trip,
} from "../immersive";
import type { Game } from "./game";
import { picStyle } from "../pictos";
import { S } from "../store";
import { SPELLED } from "../words";
import "./city.css";

export function Travel({ trip }: { trip: Trip }) {
  const n = trip.chapter,
    arriving = trip.travelled && n < 20;
  const visits = titles
    .map((title, i) => ({ title, i }))
    .filter(({ i }) => canVisit(trip, i));
  return (
    <div
      className="ci-landing"
      style={{
        backgroundImage:
          "linear-gradient(180deg,#0715313d,#070f25e8),url(/hero/bg/r" +
          String(n).padStart(2, "0") +
          ".webp)",
      }}
    >
      <small>CAMINO INMERSIVO · {n}/20</small>
      <h1>{titles[n]}</h1>
      <p>
        {trip.warning ||
          (trip.travelled
            ? n === 20
              ? "¡Llegaste a la Ciudad Celestial!"
              : "Terminaste el camino."
            : "Se abrió el camino.")}{" "}
        · ✦ {trip.rewards}
      </p>
      {arriving ? (
        <button
          onClick={() => {
            if (enterNext(trip) && saveTrip(trip)) location.reload();
          }}
        >
          Continuar · {titles[n + 1]} →
        </button>
      ) : (
        !trip.travelled && (
          <button onClick={() => beginRound(trip, "camino-" + n)}>
            Salir · Camino {n} →
          </button>
        )
      )}
      {visits.length > 0 && (
        <details>
          <summary>Volver a un lugar conocido</summary>
          {visits.map(({ title, i }) => (
            <button
              key={i}
              onClick={() => beginRound(trip, "camino-" + (20 + i))}
            >
              {title} · Camino {20 + i}
            </button>
          ))}
        </details>
      )}
      <button onClick={() => location.assign(location.pathname)}>
        Camino clásico
      </button>
    </div>
  );
}

const rewards: Record<string, string> = {
  r: "La campana despertó al guardia. +3 monedas",
  s: "Un refugio para los peregrinos. +1 escudo",
  u: "Se abrió un atajo a la plaza.",
  v: "Tras el retrato había una hoja de acero. +5 golpes",
  w: "Agua fresca. +1 corazón",
  h: story.evangelista,
  p: "Pan para el camino.",
  q: "La mesa está servida.",
  d: "Manivela en la mochila",
  e: "Fuelles en la mochila",
  g: "La llama se inclina cuando hay una corriente de aire.",
};
const actions: Record<string, string[]> = {
  b: ["Empuja", "Jala"],
  d: ["Recoger"],
  e: ["Recoger"],
  g: ["Encender"],
  p: ["Tomar pan"],
  q: ["Comer", "Compartir"],
  s: ["Abrir"],
  r: ["Tocar"],
  u: ["Empujar"],
  v: ["Levantar"],
  w: ["Beber"],
  h: ["Aceptar la ayuda"],
};
// Fold out a local map only on a second request. Use the same grid as collision.
export function StreetMap({ v }: { v: City }) {
  const k = v.hintSite;
  const pin = v.marks.find((m) => m.kind === k);
  return (
    <svg
      className="ci-streets"
      viewBox={"0 0 " + v.width * 10 + " " + v.map.length * 10}
      role="img"
      aria-label={v instanceof Frontier ? v.label(k) : sites[k][0]}
    >
      <rect
        width={v.width * 10}
        height={v.map.length * 10}
        fill="#193749"
        rx="12"
      />
      <path
        fill="#ebcc8c"
        d={v.map
          .map((row, j) =>
            row
              .split("")
              .map((c, i) =>
                c === "#" ? "" : "M" + i * 10 + " " + j * 10 + "h10v10h-10z",
              )
              .join(""),
          )
          .join("")}
      />
      {pin && (
        <circle
          cx={(pin.x / tile) * 10 + 5}
          cy={(pin.z / tile) * 10 + 5}
          r="8"
          fill="#fd7e29"
          stroke="#672e21"
          strokeWidth="2"
        />
      )}
      <path
        d="M0 -10 L7 8 L0 5 L-7 8Z"
        stroke="#fff"
        strokeWidth="2"
        fill="#016edd"
        transform={
          "translate(" +
          ((v.x / tile) * 10 + 5) +
          " " +
          ((v.z / tile) * 10 + 5) +
          ") rotate(" +
          (-v.yaw * 180) / Math.PI +
          ")"
        }
      />
    </svg>
  );
}
export function CityHud({
  g,
  clear,
  update,
}: {
  g: Game;
  clear: () => void;
  update: () => void;
}) {
  const v = g.city!,
    k = v.panel,
    f = v.flags,
    t = v.trip;
  if (g.paused || v.foe || g.errands.open || g.company.open || g.journalOpen)
    return null;
  const close = () => {
    v.closePanel(g);
    clear();
    update();
  };
  if (v instanceof Frontier)
    return (
      <PortalPanel g={g} v={v} close={close} clear={clear} update={update} />
    );
  const near = v.close?.kind || "";
  const tool = SPELLED.get(v.foundTool);
  if (v.below) {
    const dock = f.canal === 4;
    const lever = (i: number) => (
      <button
        className="ci-listen"
        onClick={() => {
          v.steerBoat(g, i);
          update();
        }}
      >
        {i ? "Derecha →" : "← Izquierda"}
      </button>
    );
    return (
      <div className="ci-canal" onPointerDown={(e) => e.stopPropagation()}>
        <button
          className="ci-listen"
          onClick={() => {
            clear();
            v.land(g, false);
            update();
          }}
        >
          ↶ Regresar
        </button>
        {!dock && !v.sailing && (
          <div className="ci-cords">
            <span>
              {f.misdirect
                ? v.crossed
                  ? "Las cuerdas se cruzan. Prueba del otro lado."
                  : "La luz señala la compuerta."
                : v.crossed
                  ? "Sigue las cuerdas."
                  : "Jala una cuerda."}
            </span>
            <div>
              {lever(0)}
              <button className="ci-listen" onClick={() => v.listen(g)}>
                Oír · {f.canal}/3
              </button>
              {lever(1)}
            </div>
          </div>
        )}
        {dock && (
          <div className="ci-cords">
            <img src="/hero/cast/abuela.webp" alt="Una vecina" />
            <span>
              {f.neighbor
                ? "¡Gracias! Conozco un atajo al campo."
                : f.cuerda || f.martillo
                  ? "¡Aquí! Se atoró la reja."
                  : "Trae una cuerda o un martillo. Rompe las cajas de la ciudad."}
            </span>
            {f.neighbor ? (
              <button
                className="ci-listen"
                onClick={() => {
                  clear();
                  v.land(g, true);
                  update();
                }}
              >
                Salir al campo ↑
              </button>
            ) : f.cuerda || f.martillo ? (
              <button
                className="ci-listen"
                onClick={() => {
                  v.saveNeighbor(g);
                  update();
                }}
              >
                {f.cuerda ? "Jalar con la cuerda" : "Golpear con el martillo"}
              </button>
            ) : null}
          </div>
        )}
      </div>
    );
  }
  if (v.above) {
    const lamp = v.beacon;
    return (
      <>
        <button
          className="ci-down"
          onClick={() => {
            clear();
            v.descend(g);
            update();
          }}
        >
          ↓ Bajar
        </button>
        <span className="ci-retry">Azoteas · {v.fireCount}/3</span>
        {lamp && (
          <button
            className="ci-interact"
            onClick={() => {
              clear();
              v.light(g);
              update();
            }}
          >
            {f["fire" + lamp]
              ? "✦ " + sites[lamp][0]
              : f[lamp]
                ? "Encender"
                : "Falta · " + sites[lamp][0]}
          </button>
        )}
      </>
    );
  }
  if (!k && !v.hint)
    return (
      <>
        <button
          className="ci-help sw-round"
          aria-label="Pista"
          onClick={() => {
            clear();
            v.hint = false;
            v.panel = "?";
            v.note = "";
            update();
          }}
        >
          ?
        </button>
        {sites[near] && (
          <button
            className="ci-interact"
            onClick={() => {
              clear();
              v.act(g);
              update();
            }}
          >
            {sites[near][0]} <span>›</span>
          </button>
        )}
        {tool && (
          <div className="ci-found">
            <i style={picStyle(tool.emoji, 52)} /> + {tool.es}
            {tool.es === "la campana" ? " · " + v.shards + "/4" : ""}
          </div>
        )}
        {(t.warning || t.replay) && (
          <span className="ci-retry">{t.warning || "Falta una partida"}</span>
        )}
      </>
    );
  const b = v.boardEnabled ? v.board(g) : null;
  const found = !!v.gate && t.discovered.includes(v.gate);
  const wind = f.wind || 0;
  const status =
    v.note ||
    (k === "?" && !v.hint
      ? v.observation
      : k === "?" || k === "D"
        ? v.clue
        : found
          ? [
              "Parejas de la Memoria",
              "Empuja la Palabra",
              "Ladrillos de Palabras",
            ][v.indexOfSite]
          : f[k]
            ? rewards[k]
            : k === "f"
              ? f.vent
                ? "Ya salió el humo."
                : (f.d ? "✓ " : "○ ") +
                  "Manivela   " +
                  (f.e ? "✓ " : "○ ") +
                  "Fuelles"
              : k === "a"
                ? "La luz necesita dos ventanas."
                : k === "b"
                  ? "Los rieles llevan a la pared."
                  : k === "c"
                    ? "El aire mueve la llama."
                    : k === "q"
                      ? "Piedad espera junto al horno."
                      : k === "h"
                        ? story.evangelista
                        : "");
  const buttons = found
    ? ["Entrar"]
    : k === "r" && v.shards === 4 && !f.alarm
      ? ["Reparar la campana"]
      : k === "h" && f.q === 2 && !f.meal
        ? ["Comer pan"]
        : f[k] || (f.vent && k === "f")
          ? []
          : k === "a"
            ? [0, 1].map((i) => (f.shutters & (1 << i) ? "☀" : "▥"))
            : k === "c"
              ? ["▰", "▰", "▰"]
              : k === "f"
                ? ["↶", "↷"]
                : actions[k] || [];
  return (
    <div className="ci-shade" onPointerDown={(e) => e.stopPropagation()}>
      <div
        role="dialog"
        className={
          "ci-panel" +
          (b ? " ci-seals" : "") +
          (k === "c" ? " ci-bricks" : "") +
          (v.hint ? " ci-map" : "")
        }
      >
        <div className="ci-head">
          <b>{k === "?" ? "Pista" : b ? "Sello de voz" : sites[k][0]}</b>
          <button onClick={close} aria-label="Cerrar">
            ×
          </button>
        </div>
        {b ? (
          <>
            <button
              className="ci-listen"
              onClick={() => g.audio.say(b.word.es)}
            >
              ◖)) {v.help || S().muted ? b.word.es : "Escuchar"}
            </button>
            <div className="ci-options">
              {b.choices.map((w, i) => (
                <button
                  key={w.id}
                  aria-label={w.es}
                  onClick={() => {
                    v.answer(g, i);
                    update();
                  }}
                  data-help={(v.help && w === b.word) || undefined}
                >
                  <i
                    className="sw-token"
                    style={{
                      backgroundImage: picStyle(w.emoji, 128)
                        .backgroundImage as string,
                    }}
                  />
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            {k === "?" && v.hint ? <StreetMap v={v} /> : null}
            {k === "h" && (
              <img
                className="ci-portrait"
                alt="Evangelista"
                src="/hero/cast/evangelista.webp"
              />
            )}
            {k === "q" && (
              <img
                className="ci-portrait"
                alt="Piedad"
                src="/hero/cast/piedad.webp"
              />
            )}
            {status && <p>{status}</p>}
            {k === "r" && !f.alarm && (
              <p>
                Bronce · {v.shards}/4. Hay una pieza escondida en cada esquina
                de la ciudad.
              </p>
            )}
            {k === "h" && f.q === 2 && !f.meal && !v.note ? (
              <p>Piedad te guardó pan.</p>
            ) : null}
            {k === "?" && !v.hint ? (
              <button
                className="ci-listen"
                onClick={() => {
                  v.hint = true;
                  g.audio.say(sites[v.hintSite][1]);
                  update();
                }}
              >
                Ver en el mapa
              </button>
            ) : null}
            {k === "c" && !found && f.g ? (
              <div
                className="ci-draft"
                style={{ transform: "rotate(" + (v.weak - 1) * 40 + "deg)" }}
              >
                ♨
              </div>
            ) : null}
            {k === "b" && !found && (
              <div className="ci-rail">
                <b style={{ left: (f.crate || 0) * 40 + "%" }}>▣</b>
              </div>
            )}
            {k === "f" && !f.vent && (
              <div className="ci-fan">
                ↑ <b>{"↓←↑→"[wind]}</b> ↑
              </div>
            )}
            <div className="ci-options">
              {buttons.map((txt, i) => (
                <button
                  key={k + i}
                  className="ci-op"
                  aria-label={k === "c" ? "Piedra " + (i + 1) : txt + " " + i}
                  data-lit={(k === "c" && f.g && i === v.weak) || undefined}
                  onClick={() => {
                    v.use(g, i);
                    update();
                  }}
                >
                  {txt}
                </button>
              ))}
            </div>
            {v.hatch && (
              <button
                className="ci-roof"
                onClick={() => {
                  clear();
                  v.embark(g);
                  update();
                }}
              >
                ↓ {f.ferried ? "Volver al muelle" : "Bajar al canal"}
              </button>
            )}
            {v.stair ? (
              <button
                className="ci-roof"
                onClick={() => {
                  clear();
                  v.climb(g);
                  update();
                }}
              >
                ↑ Subir a las azoteas
              </button>
            ) : null}
            {k === "?" && (
              <div className="ci-pouch">
                {" "}
                {t.done.length}/3 · {f.d ? "✓" : "○"} Manivela ·{" "}
                {f.e ? "✓" : "○"} Fuelles · {f.g ? "✓" : "○"} Vela
                {v.shards > 0 ? " · Campana " + v.shards + "/4" : ""}
                {f.cuerda ? " · Cuerda" : ""}
                {f.martillo ? " · Martillo" : ""}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
