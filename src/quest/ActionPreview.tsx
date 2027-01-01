import { useEffect, useState } from "react";
import { pilot } from "./actionWords";
import { orderWord } from "./gloss";
import { Pic } from "./PicView";

/** A label-free look at four actual lesson pictures. No player or save needed. */
export function ActionPreview() {
  const [page, change] = useState(0);
  const [shown, reveal] = useState(0);
  const groups = pilot.length / 4;
  const move = (n: number) => {
    change((page + n + groups) % groups);
    reveal(0);
  };
  const measure = () => Math.min(178, Math.floor(innerWidth * 0.36), Math.max(76, Math.floor((innerHeight - 296) / 2)));
  const [size, resize] = useState(measure);
  useEffect(() => {
    const update = () => resize(measure());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return (
    <main
      className="absolute inset-0 overflow-auto text-white"
      style={{ background: "radial-gradient(ellipse at top,#234683,#0d1940 72%)" }}
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-3 p-4 text-center">
        <div className="flex items-center justify-between font-black">
          <span className="text-xs tracking-widest text-teal-200">PALABRA</span>
          <a className="text-sm text-amber-200" href="./">
            Ir al juego ↗
          </a>
        </div>
        <header>
          <h1 className="text-2xl font-black">¿Qué acción es?</h1>
          <p className="text-sm text-blue-100">Toca cada tarjeta para ver la respuesta.</p>
        </header>
        <div className="grid grid-cols-2 gap-3">
          {pilot.slice(page * 4, page * 4 + 4).map((name, i) => {
            const w = orderWord(name)!,
              open = !!(shown & (1 << i));
            return (
              <button
                key={name}
                data-tile={i}
                aria-expanded={open}
                aria-label={open ? name : "Tarjeta " + (i + 1)}
                className="flex flex-col items-center overflow-hidden rounded-3xl bg-white pt-1 text-indigo-950 shadow-lg"
                onClick={() => reveal((n) => n ^ (1 << i))}
              >
                <Pic e={w.emoji} px={size} />
                <span
                  className={
                    "flex h-12 w-full flex-col items-center justify-center text-xl font-black leading-tight " +
                    (open ? "bg-teal-200" : "bg-amber-300")
                  }
                >
                  {open ? (
                    <>
                      {name}
                      <small className="text-xs font-semibold">{w.en.split(";").pop()?.trim()}</small>
                    </>
                  ) : (
                    "?"
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <nav className="flex items-center justify-center gap-7 font-bold">
          <button
            aria-label="Anterior"
            className="h-11 w-14 rounded-full bg-blue-800 text-2xl"
            onClick={() => move(-1)}
          >
            ←
          </button>
          <span aria-live="polite">
            {page + 1} / {groups}
          </span>
          <button
            aria-label="Siguiente"
            className="h-11 w-14 rounded-full bg-amber-300 text-2xl text-blue-950"
            onClick={() => move(1)}
          >
            →
          </button>
        </nav>
      </div>
    </main>
  );
}
