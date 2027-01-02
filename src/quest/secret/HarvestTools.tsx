import { useRef } from "react";
// The facade, the cart and the mosaic use the same visual language up
// close as in the street. Every moving part reads the saved puzzle state.
export function Shutter({ lit }: { lit: boolean }) {
  return (
    <svg
      viewBox="0 0 94 104"
      className="hw-pane"
      aria-hidden="true"
      data-open={lit}
    >
      <path
        d="M8 97V41a39 39 0 0 1 78 0v56Z"
        fill="#20243a"
        stroke="#ffe7ae"
        strokeWidth="3"
      />
      <path
        d="M15 93V41a32 32 0 0 1 64 0v52Z"
        fill="#ffbf42"
        stroke="#9b603a"
        strokeWidth="4"
      />
      <circle cx="47" cy="41" r="19" fill="#ffea79" />
      <circle cx="47" cy="41" r="12" fill="#fffcdc" />
      <path d="M15 89V72l14-14 9 10 16-10 10 7 9-7 6 9v24Z" fill="#ed7130" />
      <path
        d="M47 9v84M16 46h61M16 73h61M21 23l26 23 26-23"
        fill="none"
        stroke="#803a2c"
        strokeWidth="4"
      />
      {[-1, 1].map((d) => (
        <g key={d} transform={"translate(47 0) scale(" + d + " 1)"}>
          <g className="hw-leaf">
            <path
              d="M1 92V10Q31 13 31 43v49Z"
              stroke="#291d26"
              strokeWidth="2"
              fill="#935034"
            />
            <path
              d="M6 89V15m8 74V18m8 71V25"
              stroke="#cc7743"
              strokeWidth="4"
            />
            <path d="M4 38h27v7H4zm0 35h27v7H4z" fill="#32213a" />
            <circle
              cx="8"
              cy="57"
              r="4"
              fill="#ffcf66"
              stroke="#492631"
              strokeWidth="2"
            />
          </g>
        </g>
      ))}
      <path
        d="M4 92h86l-5 8H9Z"
        fill="#ad6539"
        stroke="#ffdd91"
        strokeWidth="2"
      />
      <path
        d="M47 2l6 9-6 8-6-8Z"
        fill="#52e5ee"
        stroke="#ffe8a3"
        strokeWidth="2"
      />
    </svg>
  );
}
export function Sunstone() {
  return (
    <svg className="hw-stone" viewBox="0 0 74 58" aria-hidden="true">
      <path
        d="M2 8 9 2h56l7 6v41l-8 7H10l-8-7Z"
        stroke="#d8b58b"
        strokeWidth="2"
        fill="#565770"
      />
      <path d="M5 49h64l-6 5H11Z" fill="#252039" />
      <path d="M3 28h68" stroke="#f4ae53" strokeWidth="3" />
      <circle
        cx="37"
        cy="28"
        r="18"
        stroke="#ffdd88"
        strokeWidth="3"
        fill="#202545"
      />
      <path d="m37 13 10 15-10 15-10-15Z" fill="#37ebf8" />
      <path d="M37 13v30L27 28Z" fill="#0286af" />
    </svg>
  );
}
export function Candle({ weak }: { weak: number }) {
  return (
    <svg className="hw-wick" viewBox="0 0 80 60" aria-hidden="true">
      <path d="M29 56V32q8-6 20 0v24Z" fill="#ffde94" />
      <ellipse cx="39" cy="54" rx="23" ry="4" fill="#ca7d2b" />
      <g
        style={{
          transformOrigin: "39px 34px",
          transform: "rotate(" + (weak - 1) * 58 + "deg)",
        }}
      >
        <path d="M39 34C15 23 40 14 40 0c6 9 20 31-1 34Z" fill="#ff8323" />
        <path d="M39 34Q25 29 40 12Q52 28 39 34Z" fill="#fff6a3" />
      </g>
    </svg>
  );
}
export function WindWheel({ turn }: { turn: number }) {
  // Crossing 0/3 is still a quarter turn, never a spin the long way round.
  const pointer = useRef(turn);
  const delta = (turn - (pointer.current % 4) + 4) % 4;
  pointer.current += delta === 3 ? -1 : delta;
  return (
    <svg className="hw-wheel" viewBox="0 0 180 94" aria-hidden="true">
      <path
        d="M20 66V27l-9 10m9-10 9 10m129 29V27l-9 10m9-10 9 10"
        stroke="#81ebe9"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <circle
        cx="90"
        cy="47"
        r="42"
        fill="#0c2235"
        stroke="#ffdb88"
        strokeWidth="3"
      />
      <g
        style={{
          transformOrigin: "90px 47px",
          transform: "rotate(" + 90 * pointer.current + "deg)",
          transition: "transform .32s ease",
        }}
      >
        {[0, 90, 180, 270].map((a) => (
          <path
            key={a}
            transform={"rotate(" + a + " 90 47)"}
            d="M90 47q-39-22-13-30 23-8 13 30Z"
            fill="#427889"
            stroke="#92d5d8"
          />
        ))}
        <path d="M84 47h12v14h8L90 80 76 61h8Z" fill="#ffce62" />
        <circle
          cx="90"
          cy="47"
          r="7"
          fill="#201a34"
          stroke="#ffdc89"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}
