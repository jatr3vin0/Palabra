import { story } from "./stories";
import { tile } from "./vault";
import { sites, type City } from "./city";
import { beginRound, type Trip } from "../immersive";
import type { Game } from "./game";
import { picStyle } from "../pictos";
import { S } from "../store";
import { SPELLED } from "../words";
import "./city.css";

export function Travel({ trip }: { trip: Trip }) {
  return (
    <div className="ci-landing">
      <small>CAMINO INMERSIVO · I</small>
      <h1>
        {trip.travelled
          ? "El Campo del Evangelista"
          : "La Ciudad de la Destrucción"}
      </h1>
      <p>{trip.travelled ? "La ciudad quedó atrás." : "Se abrió el camino."}</p>
      <button
        onClick={() => beginRound(trip, "camino-" + (trip.travelled ? 21 : 1))}
      >
        {trip.travelled ? "Volver · Camino 21" : "Salir · Camino 1"}
      </button>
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
function StreetMap({ v }: { v: City }) {
  const k = v.hintSite;
  const pin = v.marks.find((m) => m.kind === k);
  return (
    <svg
      className="ci-streets"
      viewBox="0 0 230 230"
      role="img"
      aria-label={sites[k][0]}
    >
      <rect width="230" height="230" fill="#193749" rx="12" />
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
  const near = v.close?.kind || "";
  const tool = SPELLED.get(v.foundTool);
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
