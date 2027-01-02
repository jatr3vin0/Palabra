import { useEffect, useRef } from "react";
import { picStyle } from "../pictos";
import type { Game } from "./game";
import type { Icon } from "./Crossing";
import { S } from "../store";
import { lines } from "./directions";
import { prompts } from "./prompts";
import { fieldLines } from "./fieldPuzzles";
import "./ErrandPanel.css";

type Props = { g: Game; Mark: typeof Icon };

export function ErrandButton({
  g,
  Mark,
  clear,
}: Props & { clear: () => void }) {
  const a = g.errands;
  if (!a.available(g)) return null;
  const h = a.host(g);
  return (
    <button
      type="button"
      className="sw-request"
      data-ready={a.finds > 0 || undefined}
      aria-label={"Encargo de " + h.name}
      onClick={() => {
        clear();
        a.meet(g);
      }}
    >
      <img src={"/hero/cast/" + h.face + ".webp"} alt="" />
      <span>Encargo</span>
      <i>
        <Mark name={a.finds ? "chest" : "talk"} />
      </i>
    </button>
  );
}

export function ErrandPanel({ g, Mark }: Props) {
  const a = g.errands,
    h = a.host(g),
    won = a.page === "reward",
    choosing = a.page === "choose";
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.activeElement;
    page.current?.focus({ preventScroll: true });
    return () => {
      if (old instanceof HTMLElement && old.isConnected)
        old.focus({ preventScroll: true });
    };
  }, []);
  const b = a.deck[a.index - Number(won)];
  const prize = won ? a.reward : a.prize(g);
  const picture = (emoji: string) => (
    <i
      className="sw-token"
      aria-hidden="true"
      style={{
        backgroundImage: picStyle(emoji, 128).backgroundImage as string,
      }}
    />
  );
  const line = won
    ? h === prize
      ? h.line
      : "¡Gracias!"
    : choosing
      ? S().muted
        ? b.word.es
        : lines.choose
      : prompts.bring;
  return (
    <div
      ref={page}
      className="sw-errand"
      role="dialog"
      aria-modal="true"
      aria-label={"Encargo de " + h.name}
      data-step={a.page}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const list = e.currentTarget.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        );
        if (e.shiftKey && (e.target === list[0] || e.target === page.current)) {
          e.preventDefault();
          list[list.length - 1].focus();
        } else if (!e.shiftKey && e.target === list[list.length - 1]) {
          e.preventDefault();
          list[0].focus();
        }
      }}
    >
      <div className="sw-letter">
        <header>
          <img alt="" src={"/hero/cast/" + h.face + ".webp"} />
          <div>
            <small>
              Encargo {a.index + Number(!won)} de {a.deck.length}
            </small>
            <strong>{h.name}</strong>
          </div>
          <button aria-label="Cerrar" onClick={() => a.close(g)}>
            <Mark name="close" />
          </button>
        </header>
        <div className="sw-messenger">
          <button aria-label="Volver a escuchar" onClick={() => a.repeat(g)}>
            <Mark name="voice" />
            {line}
          </button>
          {choosing && (
            <button aria-label="Pista" onClick={() => a.hint(g)}>
              <Mark name="bulb" />
            </button>
          )}
        </div>
        {choosing ? (
          <div className="sw-satchel">
            {b.choices.map((w, i) => (
              <button
                type="button"
                key={w.id}
                aria-label={"Ficha " + (i + 1)}
                disabled={a.listening}
                onClick={() => a.pick(g, i)}
              >
                {picture(w.emoji)}
              </button>
            ))}
          </div>
        ) : (
          <div className="sw-sample">
            <button
              aria-label="Escuchar la palabra"
              onClick={() => g.audio.say(b.word.es)}
            >
              {picture(b.word.emoji)}
            </button>
            {(won || a.wrong >= 0 || a.hinted || S().muted) && (
              <strong>{b.word.es}</strong>
            )}
            {(a.wrong >= 0 || a.hinted) && (
              <span>
                <Mark name="bulb" />
              </span>
            )}
            {won && (
              <span>
                <Mark name="check" />
              </span>
            )}
          </div>
        )}
        <footer>
          <span>
            <Mark name={prize.icon} />
            {prize.gift}
          </span>
          {won ? (
            <button onClick={() => a.close(g)}>Seguir</button>
          ) : choosing ? (
            <small>{a.listening ? "Escucha…" : "Entrega la ficha"}</small>
          ) : (
            <button onClick={() => a.next(g)}>
              {a.finds ? "Elegir" : "Buscar"}
              <Mark name={a.finds ? "touch" : "walk"} />
            </button>
          )}
        </footer>
        {!won && !a.finds && (
          <button
            className="sw-where"
            onClick={() => g.audio.say(fieldLines.box)}
          >
            <Mark name="chest" />
            {fieldLines.box} También sirven vasijas y enemigos.
          </button>
        )}
      </div>
    </div>
  );
}
