import { useState, useRef, useLayoutEffect } from "react";
import type { Game } from "./game";
import { readJournal, journalKey, remember } from "./journey";
import { BY_ID } from "../words";
import { picStyle } from "../pictos";
import type { Icon } from "./Crossing";
import "./TravelBook.css";

const chapters = [
  "El camino de la luna",
  "Puerto de las Campanas",
  "El cañón del sol",
  "La torre de las luciérnagas",
  "El Valle de la Humillación",
  "La cuesta de la Dificultad",
  "El valle de las sombras",
  "La Feria de la Vanidad",
  "La garganta de las sombras",
  "El Castillo de la Duda",
  "El Terreno Encantado",
  "El Río de la Muerte",
];
export const emblems = [
  "shield",
  "bell",
  "mountain",
  "clock",
  "blade",
  "mill",
  "star",
  "diamond",
  "flame",
  "key",
  "bell",
  "crown",
] as const;
const notes = [
  "El dragón baja la guardia después de un bloqueo.",
  "Cada campana guarda el eco de una palabra.",
  "La luz del cañón esconde otro camino.",
  "Hay tres campanas escondidas en la torre.",
  "Las grietas doradas ocultan atajos.",
  "Las plumas te ayudan a devolver el viento.",
  "Los viajeros conocen distintos caminos por el valle.",
  "En la feria hasta una corona tiene un precio.",
  "Una palabra puede abrir una pared en la oscuridad.",
  "A veces la llave está más cerca de lo que crees.",
  "Una conversación con Esperanza aleja el sueño.",
  "Tres veces, tu palabra puede abrir un paso hacia una perla.",
];
const paints = [
  "#3d709f",
  "#287e8e",
  "#a25827",
  "#784e96",
  "#a54223",
  "#676922",
  "#317464",
  "#a3375d",
  "#744163",
  "#585894",
  "#258477",
  "#ba7317",
];

type Props = { g: Game; Mark: typeof Icon };

export function TravelBook({ g, Mark }: Props) {
  const [open, show] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const portal = g.phase === "portal";
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = opener.current;
    g.journalOpen = true;
    g.audio.stop();
    const cancel = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        show(false);
      }
    };
    window.addEventListener("keydown", cancel);
    return () => {
      g.journalOpen = false;
      window.removeEventListener("keydown", cancel);
      g.audio.stop();
      trigger?.focus({ preventScroll: true });
    };
  }, [g, open]);
  return (
    <>
      {portal && (
        <div className="sw-titleplate">
          <b>Capítulo {g.level}</b>
          {chapters[g.level - 1]}
        </div>
      )}
      <button
        ref={opener}
        type="button"
        className="sw-round sw-diary"
        aria-label="Mi viaje"
        aria-expanded={open}
        onClick={() => show(true)}
      >
        <Mark name="book" />
        {!portal && (
          <span>
            <Mark name="star" />
            {g.stars}/3
          </span>
        )}
      </button>
      {open && <Pages g={g} Mark={Mark} close={() => show(false)} />}
    </>
  );
}

function Pages({ g, Mark, close }: Props & { close: () => void }) {
  const [entries] = useState(() => {
    const book = readJournal(journalKey());
    if (g.phase === "win" || g.phase === "lost")
      book[g.level - 1] = remember(g, book[g.level - 1]);
    return book;
  });
  const [page, select] = useState(g.level - 1);
  const [problem, setProblem] = useState(false);
  const [spoken, hear] = useState("");

  const entry = entries[page];
  const playing = g.paused && page === g.level - 1;
  const stars = playing ? g.stars : entry.stars;
  const current = page === g.level - 1;
  const currentAudio = useRef(0);
  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Mi viaje"
      className="sw-book"
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const buttons = e.currentTarget.querySelectorAll("button");
        if (e.target === buttons[0] && e.shiftKey) {
          e.preventDefault();
          buttons[buttons.length - 1].focus();
        } else if (e.target === buttons[buttons.length - 1] && !e.shiftKey) {
          e.preventDefault();
          buttons[0].focus();
        }
      }}
    >
      <div className="sw-folio">
        <div className="sw-index">
          <header>
            <h2>Mi viaje</h2>
            <span>
              <Mark name="crown" />
              {entries.filter((e) => e.won).length}/12
            </span>
            <button
              autoFocus
              type="button"
              className="sw-round"
              aria-label="Cerrar"
              onClick={close}
            >
              <Mark name="close" />
            </button>
          </header>
          <nav aria-label="Capítulos">
            {entries.map((e, i) => (
              <button
                key={i}
                type="button"
                aria-label={chapters[i]}
                aria-pressed={i === page}
                aria-current={i === g.level - 1 ? "step" : undefined}
                style={{ "--seal": paints[i] } as React.CSSProperties}
                data-win={e.won}
                onClick={() => {
                  currentAudio.current++;
                  g.audio.stop();
                  select(i);
                  hear("");
                  setProblem(false);
                }}
              >
                <Mark name={emblems[i]} />
                <b>{i + 1}</b>
                {e.won && (
                  <i>
                    <Mark name={e.clean ? "crown" : "check"} />
                  </i>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="sw-leaf" aria-live="polite">
          <small>
            Capítulo {page + 1}
            {current ? " · Estás aquí" : ""}
          </small>
          <h3>{chapters[page]}</h3>
          <div className="sw-distinctions">
            <span data-earned={entry.won}>
              <Mark name="key" />
              {entry.clean
                ? "Sin fallas"
                : entry.won
                  ? "Puerta abierta"
                  : "Puerta cerrada"}
            </span>
            <span data-earned={stars === 3}>
              <Mark name="star" />
              {stars}/3
            </span>
          </div>
          <p>
            {playing && g.spentLight
              ? "Las tres estrellas salvaron tu último corazón."
              : stars === 3
                ? "Tres estrellas protegen tu último corazón una vez contra el jefe."
                : "Tres estrellas en cajas y vasijas pueden salvar tu último corazón."}
          </p>
          {!entry.words.length && (
            <div className="sw-margin-note">{playing&&g.company.ally?
              (g.company.joined?"Tu aliado ya te ayudó en el duelo.":g.company.ready?"Tu aliado refuerza tu primer contraataque contra el jefe.":`Vence a tres enemigos para recibir apoyo. Llevas ${g.company.victories}.`)
              :playing&&g.level<8?"Puedes ofrecer una palabra en vez de monedas.":notes[page]}</div>
          )}
          {entry.words.length > 0 && (
            <>
              <small>
                {problem ? "Audio no disponible" : "Palabras de la puerta"}
              </small>
              <div className="sw-doorwords">
                {entry.words.map((id) => {
                  const w = BY_ID[id];
                  return (
                    <button
                      type="button"
                      key={id}
                      aria-label={w.es}
                      data-heard={id === spoken}
                      onClick={() => {
                        const n = ++currentAudio.current;
                        hear(id);
                        setProblem(false);
                        void g.audio.review(w.es).then((ok) => {
                          if (n === currentAudio.current) setProblem(!ok);
                        });
                      }}
                    >
                      <span
                        style={{
                          backgroundImage: String(
                            picStyle(w.emoji, 96).backgroundImage,
                          ),
                        }}
                      />
                      <Mark name="voice" />
                      <strong>{w.es}</strong>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
