import type { Game } from "./game";
import { travelers, counterOffer } from "./company";
import "./CompanyHud.css";
import type { Icon } from "./Crossing";

function Coin({ n }: { n: number }) {
  return (
    <span className="sw-wallet">
      <i />
      {n}
    </span>
  );
}

const gifts = {
  caridad: "Escudo para el camino y la batalla final",
  esperanza: "Un corazón y pasos más rápidos",
  interprete: "Peligros y tesoros en el mapa",
  piedad: "Dos corazones y protección",
  vigilante: "Cuatro golpes más fuertes",
  obstinado: "Regreso al campamento",
  mundano: "Atajo al otro lado",
  pasion: "Tesoro sorpresa",
};
export function CompanyHud({ g, Mark, clear }: { g: Game; Mark: typeof Icon; clear: () => void }) {
  const c = g.company,
    v = g.vault,
    s = c.open;
  if (
    !v ||
    g.suspended ||
    v.asleep > 0 ||
    v.exitTime ||
    g.harbor?.reveal ||
    g.fair?.trial ||
    g.fair?.flight ||
    g.fair?.mechanism ||
    g.field?.open
  )
    return null;
  if (s) {
    const [name, call, , glyph, price] = travelers[s.face];
    const liar = counterOffer(s.face);
    const exposed = liar && !!(c.cleared & s.id);
    const effect = exposed
      ? "Engaño descubierto · +2 monedas"
      : liar && c.reply
        ? "¡Trampa! El siguiente enemigo es más fuerte. Derrótalo y gana 4 monedas."
        : gifts[s.face];
    return (
      <section className="sw-traveler" role="dialog" aria-modal="true" aria-label={name}>
        <div className="sw-wayfarer">
          <div className="sw-host">
            <img src={"/hero/cast/" + s.face + ".webp"} alt="" />
          </div>
          <div className="sw-conversation">
            <header>
              <strong>{name}</strong>
              <Coin n={c.coins} />
              <button aria-label="Cerrar" onClick={() => c.close(g)}>
                <Mark name="close" />
              </button>
            </header>
            <button className="sw-take" onClick={() => c.speak(g)}>
              <Mark name="voice" />
              {c.reply || call}
            </button>
            <div className="sw-gift">
              <Mark name={exposed ? "bulb" : liar && c.reply ? "blade" : glyph} />
              {effect}
            </div>
            {c.reply && c.ally === s.face && (
              <div className="sw-bond">
                <Mark name="blade" /> {Math.min(3, c.victories)}/3 · Apoyo en el contraataque
              </div>
            )}
            <footer>
              {c.reply ? (
                <button onClick={() => c.close(g)}>
                  <Mark name="check" />
                  Seguir
                </button>
              ) : (
                <>
                  <button onClick={() => c.close(g)}>Ahora no</button>
                  {c.word && (
                    <button className="sw-unmask" aria-label={"Usar " + c.word} onClick={() => c.deal(g, true)}>
                      <Mark name={c.power} />
                      <span>{c.word}</span>
                    </button>
                  )}
                  <button disabled={price > c.coins} onClick={() => c.deal(g)}>
                    {price ? <Coin n={price} /> : <Mark name="check" />}Sí
                  </button>
                </>
              )}
            </footer>
          </div>
        </div>
      </section>
    );
  }
  const near = !v.foe && g.level < 8 && c.nearby;
  if (!near && !c.word) return null;
  return (
    <div className="sw-call" data-combat={v.foe?true:undefined}>
      {near && (
        <button
          className="sw-greet"
          data-face={near.face}
          aria-label={travelers[near.face][0]}
          onClick={() => {
            clear();
            c.meet(g);
          }}
        >
          <img src={"/hero/cast/" + near.face + ".webp"} alt="" />
          <Mark name={c.spent & near.id ? "check" : "talk"} />
        </button>
      )}
      {c.word && (
        <button className="sw-use" aria-label={c.word} onClick={() => c.invoke(g)}>
          <Mark name={c.power} />
          <span>{c.word}</span>
        </button>
      )}
    </div>
  );
}
