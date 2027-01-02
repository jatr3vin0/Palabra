import { places } from "./places";
import { benefit, station } from "./encounters";
import { gameNames, interior } from "./chapters";
import { type Game } from "./game";
import { Frontier, mechanisms } from "./front";
import { marshWord, type MarshAction } from "./slough";
import { StreetMap } from "./CityHud";
import { picStyle } from "../pictos";
import { SPELLED } from "../words";
function available(
  v: Frontier,
  k: string,
): Partial<Record<MarshAction, string>> {
  const s = v.water;
  if (k === "a")
    return { step: s.full ? "Cruzar con el peso" : "Pisar la piedra" };
  if (k === "g" || k === "b" || k === "e")
    return {
      ...(s.barrel === "jetty"
        ? s.full
          ? { drain: "Vaciar" }
          : { fill: "Llenar" }
        : {}),
      ...(s.rope === "traveler"
        ? {}
        : {
            tie:
              s.rope === "pack"
                ? "Amarrar"
                : s.barrel === "jetty"
                  ? "Desamarrar"
                  : "Recuperar",
          }),
      ...(s.rope === "barrel" && s.barrel === "jetty"
        ? { release: "Soltar" }
        : {}),
      ...(s.bank !== "shore" ? { raise: "Volver a la orilla" } : {}),
    };
  if (k === "c") return { turn: "Cambiar el canal", pick: "Tomar la fruta" };
  if (k === "d")
    return s.bank === "lower"
      ? { lower: "Sacar la manija", raise: "Subir" }
      : {};
  if (k === "h")
    return s.rescued
      ? {}
      : { help: s.rope === "traveler" ? "Jalar" : "Ayudar" };
  if (k === "f") return s.causeway ? {} : { open: "Levantar el puente" };
  return {};
}
const powers = {
  heart: "Vida y escudo",
  shield: "Escudo",
  flame: "Tres golpes fuertes",
  walk: "Correr",
  key: "Mapa y dos monedas",
  bulb: "Mapa y escudo",
};
const secondary: Record<string, string[]> = {
  p: ["Tomar pan"],
  q: ["Comer", "Compartir"],
  s: ["Abrir"],
  u: ["Empujar"],
  v: ["Levantar"],
  r: ["Tocar"],
  w: ["Beber"],
};
export function PortalPanel({
  g,
  v,
  close,
  clear,
  update,
}: {
  g: Game;
  v: Frontier;
  close: () => void;
  clear: () => void;
  update: () => void;
}) {
  const k = v.panel,
    f = v.flags,
    r = v.region,
    t = v.trip,
    near = v.close?.kind ?? "";
  const word = v.glint > 0 ? SPELLED.get(v.foundTool) : undefined;
  const image = word && (
    <button className="front-card" onClick={() => g.audio.say(word.es)}>
      <i style={picStyle(word.emoji, 50)} />
      {word.es}
    </button>
  );
  if (!k)
    return (
      <>
        <button
          className="ci-help sw-round"
          aria-label="Pista"
          onClick={() => {
            clear();
            v.panel = "?";
            v.note = "";
            v.hint = false;
            update();
          }}
        >
          ?
        </button>
        {near === "D" && v.canExploreAgain && (
          <button
            className="ci-return-place"
            onClick={() => {
              clear();
              v.enterDistrict(g);
            }}
          >
            Explorar · {places[v.n].name}
          </button>
        )}
        {v.label(near) && (
          <button
            className="ci-interact"
            onClick={() => {
              clear();
              v.act(g);
              update();
            }}
          >
            {near === "D" &&
            !v.place &&
            places[v.n] &&
            !t.cleared &&
            !v.memory.done
              ? places[v.n].name
              : v.label(near)}{" "}
            ›
          </button>
        )}
        {image}
        {(t.warning || t.replay) && (
          <span className="ci-retry">{t.warning || "Falta una partida"}</span>
        )}
      </>
    );
  const water = v.marsh && "abcdefgh".includes(k),
    moves = water ? available(v, k) : {};
  const stop = v.place ? station(v.n, k, v.memory) : undefined;
  const machine = !stop && !v.marsh && v.machine && !v.already && !v.quiet;
  const hint = k === "?" || k === "D";
  const status = hint
    ? v.clue
    : v.note ||
      stop?.line ||
      (v.quiet
        ? v.clue
        : k === "h"
          ? r.story
          : v.gate && v.already
            ? gameNames[v.gate]
            : k === "g" && !v.marsh
              ? "Cada palabra enciende una luz. También hay palabras en las cajas."
              : water
                ? v.clue
                : k === "f"
                  ? v.done
                    ? "El paso está abierto."
                    : (f.d ? "✓ " : "○ ") +
                      r.part +
                      "   " +
                      (f.e ? "✓ " : "○ ") +
                      r.tool
                  : v.idx >= 0
                    ? r.gates[v.idx][2]
                    : f[k]
                      ? "✓ " + v.label(k)
                      : "");
  const buttons = hint
    ? []
    : stop
      ? stop.choices.map((c) => c.text)
      : v.quiet
        ? k === "g" && !f.torch
          ? ["Tomar la luz"]
          : k === "f" && !f.gift
            ? ["Compartir la luz"]
            : []
        : water
          ? []
          : machine
            ? mechanisms[v.machine]
            : v.already
              ? []
              : k === "h"
                ? f.spoken
                  ? []
                  : ["Preguntar", "Pedir protección"]
                : k === "g"
                  ? v.canLight
                    ? ["Encender"]
                    : []
                  : f[k]
                    ? []
                    : k === "d" || k === "e"
                      ? ["Recoger"]
                      : secondary[k] || [];
  const use = (i: number) => {
    v.use(g, i);
    update();
  };
  return (
    <div className="ci-shade" onPointerDown={(e) => e.stopPropagation()}>
      <div
        role="dialog"
        className={"ci-panel front-panel" + (v.hint ? " ci-map" : "")}
      >
        <div className="ci-head">
          <b>{k === "?" ? "Pista" : v.label(k)}</b>
          <button onClick={close} aria-label="Cerrar">
            ×
          </button>
        </div>
        {v.hint && <StreetMap v={v} sight={g.company.sight} />}
        {v.place && <div className="front-small">{v.place.name}</div>}
        {v.hint && g.company.sight > 0 && (
          <div className="front-small">▲ Peligro　✚ Ayuda</div>
        )}
        {status && <p>{status}</p>}
        {v.place && v.note && stop?.choices.length && k !== "?" ? (
          <div className="front-small">{stop.line}</div>
        ) : null}
        {v.place && benefit(v.n, v.memory) && !v.hint && (
          <div className="front-small">✦ {benefit(v.n, v.memory)}</div>
        )}
        {water && (
          <div className="front-small">
            {v.water.full ? "Barril lleno" : "Barril vacío"} ·{" "}
            {v.water.channel === "mill" ? "Molino" : "Manzano"}
            {v.water.rope === "traveler"
              ? " · Cuerda con el viajero"
              : v.water.rope === "barrel"
                ? " · Amarrado"
                : ""}
          </div>
        )}
        {machine && (
          <div className="front-wheel" aria-label="Mecanismo">
            {v.diagram}
          </div>
        )}
        {image && !v.hint && (
          <div className="front-offer">
            {image}
            {word && g.company.word === word.es && (
              <button
                className="front-invoke"
                data-power={g.company.power}
                onClick={() => {
                  const power = g.company.power;
                  clear();
                  v.closePanel(g);
                  g.company.invoke(g);
                  if (!g.company.word) {
                    v.glint = 0;
                    if (
                      g.company.sight > 0 &&
                      (power === "key" || power === "bulb")
                    ) {
                      v.panel = "?";
                      v.hint = true;
                    }
                    g.checkpoint?.();
                  }
                  update();
                }}
              >
                Usar · {powers[g.company.power]}
              </button>
            )}
          </div>
        )}
        <div className="ci-options">
          {hint && !v.hint && (
            <button
              className="ci-op"
              onClick={() => {
                v.hint = true;
                update();
              }}
            >
              Ver en el mapa
            </button>
          )}
          {(Object.keys(moves) as MarshAction[]).map((a) => (
            <button
              className="ci-op"
              key={a}
              data-action={a}
              onClick={() => {
                v.waterMove(g, a);
                update();
              }}
            >
              <i style={picStyle(marshWord(a).emoji, 30)} />
              {moves[a]}
            </button>
          ))}
          {buttons.map((txt, i) => (
            <button
              className="ci-op"
              disabled={stop?.choices[i]?.disabled}
              key={k + i}
              onClick={() => use(i)}
            >
              {txt}
            </button>
          ))}
          {v.gate && v.already && (
            <button className="ci-op" onClick={() => use(-1)}>
              {t.done.includes(v.gate) ? "Volver a jugar" : "Entrar"} ·{" "}
              {gameNames[v.gate]}
            </button>
          )}
          {!v.place && v.canLight && (k === "D" || (water && k === "g")) && (
            <button
              className="ci-op"
              onClick={() => {
                v.lightOnce(g);
                update();
              }}
            >
              Encender
            </button>
          )}
        </div>
        {!v.quiet && (
          <div className="ci-pouch">
            {t.assigned.length
              ? t.done.length + "/" + t.assigned.length + " partidas · "
              : ""}
            {t.deck.length - v.remaining}/{t.deck.length} luces
            {interior[v.n] && v.hasKey ? " · Paso abierto" : ""}
          </div>
        )}
      </div>
    </div>
  );
}
